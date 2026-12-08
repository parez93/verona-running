import { beforeEach, describe, expect, it, vi } from "vitest";
import { middleware } from "@/middleware";
import { getRequest } from "../helpers/request";

function run(path: string, headers?: Record<string, string>) {
    return middleware(getRequest(path, headers));
}

describe("locale middleware", () => {
    beforeEach(() => {
        vi.spyOn(console, "log").mockImplementation(() => {});
    });

    it.each(["/api/health", "/_next/static/chunk.js", "/favicon.ico", "/it/dashboard", "/en"])(
        "passes through %s",
        (path) => {
            const res = run(path);
            expect(res.headers.get("location")).toBeNull();
            expect(res.headers.get("x-middleware-next")).toBe("1");
        },
    );

    it("redirects to the default locale (it) when nothing is specified", () => {
        const res = run("/dashboard");
        expect(res.status).toBe(307);
        expect(res.headers.get("location")).toBe("http://localhost:3000/it/dashboard");
    });

    it("uses the browser language when supported", () => {
        const res = run("/event", { "accept-language": "en-US,en;q=0.9" });
        expect(res.headers.get("location")).toBe("http://localhost:3000/en/event");
    });

    it("falls back to default locale for unsupported browser languages", () => {
        const res = run("/event", { "accept-language": "fr-FR" });
        expect(res.headers.get("location")).toBe("http://localhost:3000/it/event");
    });

    it("prefers the lang cookie over the browser language", () => {
        const res = run("/event", { "accept-language": "it-IT", cookie: "lang=en" });
        expect(res.headers.get("location")).toBe("http://localhost:3000/en/event");
    });

    it("does not treat paths that merely start with a locale prefix as localized", () => {
        const res = run("/items");
        expect(res.headers.get("location")).toBe("http://localhost:3000/it/items");
    });
});
