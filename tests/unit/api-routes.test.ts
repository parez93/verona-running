import { beforeEach, describe, expect, it, vi } from "vitest";
import { getRequest, jsonRequest } from "../helpers/request";

const auth = {
    signInWithPassword: vi.fn(),
    signUp: vi.fn(),
    signOut: vi.fn(),
    resetPasswordForEmail: vi.fn(),
    getUser: vi.fn(),
};
const makeUser = vi.fn();
const getNotificationsForUser = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
    createSupabaseServerClient: async () => ({ auth }),
}));
vi.mock("@/app/api/userApi", () => ({ makeUser }));
vi.mock("@/app/api/notificationApi", () => ({ getNotificationsForUser }));

const { POST: signin } = await import("@/app/api/auth/signin/route");
const { POST: signup } = await import("@/app/api/auth/signup/route");
const { POST: logout } = await import("@/app/api/auth/logout/route");
const { POST: forgotPassword } = await import("@/app/api/auth/forgot-password/route");
const { GET: notifications } = await import("@/app/api/notifications/route");
const { GET: health } = await import("@/app/api/health/route");
const { GET: version } = await import("@/app/api/version/route");

beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("POST /api/auth/signin", () => {
    const url = "/api/auth/signin";

    it.each([
        ["missing body fields", {}],
        ["invalid email", { email: "not-an-email", password: "secret123" }],
        ["short password", { email: "a@b.it", password: "123" }],
    ])("returns 400 for %s without calling Supabase", async (_label, body) => {
        const res = await signin(jsonRequest(url, body));
        expect(res.status).toBe(400);
        expect(auth.signInWithPassword).not.toHaveBeenCalled();
    });

    it("returns 401 with the Supabase error message on bad credentials", async () => {
        auth.signInWithPassword.mockResolvedValue({ data: null, error: { message: "Invalid login credentials" } });

        const res = await signin(jsonRequest(url, { email: "a@b.it", password: "wrongpass" }));

        expect(res.status).toBe(401);
        expect(await res.json()).toEqual({ error: "Invalid login credentials" });
    });

    it("returns the session data on success, ignoring rememberMe", async () => {
        const data = { user: { id: "u1" }, session: { access_token: "t" } };
        auth.signInWithPassword.mockResolvedValue({ data, error: null });

        const res = await signin(jsonRequest(url, { email: "a@b.it", password: "secret123", rememberMe: true }));

        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ data });
        expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: "a@b.it", password: "secret123" });
    });
});

describe("POST /api/auth/signup", () => {
    const url = "/api/auth/signup";
    const body = { email: "mario@rossi.it", password: "password1", name: "Mario", surname: "Rossi" };

    it.each([
        ["password shorter than 8", { ...body, password: "short" }],
        ["name shorter than 2", { ...body, name: "M" }],
        ["missing surname", { email: body.email, password: body.password, name: body.name }],
    ])("returns 400 for %s", async (_label, payload) => {
        const res = await signup(jsonRequest(url, payload));
        expect(res.status).toBe(400);
        expect(auth.signUp).not.toHaveBeenCalled();
        expect(makeUser).not.toHaveBeenCalled();
    });

    it("returns 400 and does not create the profile when Supabase signUp fails", async () => {
        auth.signUp.mockResolvedValue({ data: { user: null }, error: { message: "User already registered" } });

        const res = await signup(jsonRequest(url, body));

        expect(res.status).toBe(400);
        expect(await res.json()).toEqual({ error: "User already registered" });
        expect(makeUser).not.toHaveBeenCalled();
    });

    it("signs up with metadata and creates the psn_data profile", async () => {
        const data = { user: { id: "new-user-id" }, session: null };
        auth.signUp.mockResolvedValue({ data, error: null });

        const res = await signup(jsonRequest(url, body));

        expect(res.status).toBe(200);
        expect(auth.signUp).toHaveBeenCalledWith({
            email: body.email,
            password: body.password,
            options: { data: { display_name: "Mario Rossi", name: "Mario", surname: "Rossi" } },
        });
        expect(makeUser).toHaveBeenCalledWith({
            id: "new-user-id",
            name: "Mario",
            surname: "Rossi",
            img_base64: null,
            email: body.email,
        });
    });
});

describe("POST /api/auth/forgot-password", () => {
    const url = "/api/auth/forgot-password";

    it("returns 400 for an invalid email", async () => {
        const res = await forgotPassword(jsonRequest(url, { email: "nope" }));
        expect(res.status).toBe(400);
        expect(auth.resetPasswordForEmail).not.toHaveBeenCalled();
    });

    it("sends the reset email with a redirect to /reset-password", async () => {
        vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://app.example.com");
        auth.resetPasswordForEmail.mockResolvedValue({ data: {}, error: null });

        const res = await forgotPassword(jsonRequest(url, { email: "a@b.it" }));

        expect(res.status).toBe(200);
        expect(auth.resetPasswordForEmail).toHaveBeenCalledWith("a@b.it", {
            redirectTo: "https://app.example.com/reset-password",
        });
        vi.unstubAllEnvs();
    });

    it("returns 400 when Supabase fails", async () => {
        auth.resetPasswordForEmail.mockResolvedValue({ data: null, error: { message: "rate limited" } });
        const res = await forgotPassword(jsonRequest(url, { email: "a@b.it" }));
        expect(res.status).toBe(400);
        expect(await res.json()).toEqual({ error: "rate limited" });
    });
});

describe("POST /api/auth/logout", () => {
    it("signs out through Supabase", async () => {
        auth.signOut.mockResolvedValue({ error: null });
        const res = await logout(jsonRequest("/api/auth/logout", {}));
        expect(res.status).toBe(200);
        expect(auth.signOut).toHaveBeenCalledOnce();
    });
});

describe("GET /api/notifications", () => {
    it("returns 400 when the user is not authenticated", async () => {
        auth.getUser.mockResolvedValue({ data: { user: null } });
        const res = await notifications(getRequest("/api/notifications"));
        expect(res.status).toBe(400);
        expect(getNotificationsForUser).not.toHaveBeenCalled();
    });

    it("forwards the user id and limit query param", async () => {
        auth.getUser.mockResolvedValue({ data: { user: { id: "u1" } } });
        getNotificationsForUser.mockResolvedValue([{ id: 1 }]);

        const res = await notifications(getRequest("/api/notifications?limit=5"));

        expect(await res.json()).toEqual({ data: [{ id: 1 }] });
        expect(getNotificationsForUser).toHaveBeenCalledWith("u1", 5);
    });

    it("defaults the limit to 100", async () => {
        auth.getUser.mockResolvedValue({ data: { user: { id: "u1" } } });
        getNotificationsForUser.mockResolvedValue([]);
        await notifications(getRequest("/api/notifications"));
        expect(getNotificationsForUser).toHaveBeenCalledWith("u1", 100);
    });

    it("returns 500 when loading notifications throws", async () => {
        auth.getUser.mockResolvedValue({ data: { user: { id: "u1" } } });
        getNotificationsForUser.mockRejectedValue(new Error("db down"));
        const res = await notifications(getRequest("/api/notifications"));
        expect(res.status).toBe(500);
        expect(await res.json()).toEqual({ error: "db down" });
    });
});

describe("public endpoints", () => {
    it("GET /api/health reports ok with an ISO timestamp", async () => {
        const body = await (await health()).json();
        expect(body.status).toBe("ok");
        expect(new Date(body.timestamp).toISOString()).toBe(body.timestamp);
    });

    it("GET /api/version returns the package.json version", async () => {
        const pkg = await import("../../package.json");
        expect(await (await version()).json()).toEqual({ version: pkg.version });
    });
});
