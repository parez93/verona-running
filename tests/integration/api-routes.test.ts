import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createCookieStore } from "../helpers/cookieStore";
import { hasIntegrationEnv, TEST_USER } from "../helpers/env";
import { getRequest, jsonRequest } from "../helpers/request";

// Route handlers read the session from `cookies()`; back it with an in-memory jar so the
// real Supabase client can persist the session set by /api/auth/signin across requests.
const cookieStore = createCookieStore();
vi.mock("next/headers", () => ({ cookies: async () => cookieStore }));

const { POST: signin } = await import("@/app/api/auth/signin/route");
const { GET: badges } = await import("@/app/api/badge/route");
const { GET: notifications } = await import("@/app/api/notifications/route");
const { GET: leaderboard } = await import("@/app/api/leaderboard/route");
const { GET: statistics } = await import("@/app/api/statistics/route");
const { dashboardData } = await import("@/app/api/dashboardApi");
const { userById } = await import("@/app/api/userApi");
const { createSupabaseServerClient } = await import("@/lib/supabase/server");

describe.skipIf(!hasIntegrationEnv)("API routes with the real Supabase backend", () => {
    let userId: string;

    beforeAll(() => {
        vi.spyOn(console, "log").mockImplementation(() => {});
    });

    afterAll(async () => {
        const supabase = await createSupabaseServerClient();
        await supabase.auth.signOut({ scope: "local" });
        vi.restoreAllMocks();
    });

    describe("unauthenticated", () => {
        it("leaderboard returns 401", async () => {
            expect((await leaderboard()).status).toBe(401);
        });

        it("statistics returns 401", async () => {
            const res = await statistics(getRequest("/api/statistics"), { params: {} });
            expect(res.status).toBe(401);
        });

        it("badge returns 400", async () => {
            expect((await badges(getRequest("/api/badge"))).status).toBe(400);
        });

        it("notifications returns 400", async () => {
            expect((await notifications(getRequest("/api/notifications"))).status).toBe(400);
        });

        it("signin rejects wrong credentials with 401 and sets no session", async () => {
            const res = await signin(
                jsonRequest("/api/auth/signin", { email: TEST_USER.email, password: `${TEST_USER.password}-wrong` }),
            );
            expect(res.status).toBe(401);
            expect(cookieStore.getAll()).toHaveLength(0);
        });
    });

    describe("authenticated as the test account", () => {
        beforeAll(async () => {
            const res = await signin(jsonRequest("/api/auth/signin", TEST_USER));
            const body = await res.json();
            if (res.status !== 200) throw new Error(`Sign-in failed: ${JSON.stringify(body)}`);
            userId = body.data.user.id;
        });

        it("signin stores the Supabase session in cookies", () => {
            expect(cookieStore.getAll().some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"))).toBe(true);
        });

        it("userById returns the logged-in profile", async () => {
            const user = await userById();
            expect(user).not.toHaveProperty("error");
            expect("id" in user && user.id).toBe(userId);
        });

        it("dashboardData returns user, next event and stats", async () => {
            const data = await dashboardData();
            expect(data).not.toHaveProperty("error");
            if ("error" in data) return;
            expect(data.user.id).toBe(userId);
            expect(data.stats.eventsRun).toBeGreaterThanOrEqual(0);
            expect(data.stats.kmRun).toBeGreaterThanOrEqual(0);
        });

        it("GET /api/badge returns only the user's badges", async () => {
            const res = await badges(getRequest("/api/badge"));
            expect(res.status).toBe(200);
            const body = await res.json();
            expect(Array.isArray(body)).toBe(true);
            expect(body.every((b: { id_user: string }) => b.id_user === userId)).toBe(true);
        });

        it("GET /api/notifications returns mapped notifications respecting the limit", async () => {
            const res = await notifications(getRequest("/api/notifications?limit=3"));
            expect(res.status).toBe(200);
            const { data } = await res.json();
            expect(Array.isArray(data)).toBe(true);
            expect(data.length).toBeLessThanOrEqual(3);
            for (const n of data) {
                expect(n).toEqual(expect.objectContaining({ id: expect.any(Number), isRead: expect.any(Boolean) }));
            }
        });

        it("GET /api/leaderboard returns ranked lists including the current user", async () => {
            const res = await leaderboard();
            expect(res.status).toBe(200);
            const { points, runs } = await res.json();
            for (const list of [points.month, points.year, points.alltime, runs.month, runs.year, runs.alltime]) {
                expect(Array.isArray(list)).toBe(true);
                list.forEach((entry: { rank: number }, i: number) => expect(entry.rank).toBe(i + 1));
            }
            expect(points.alltime.filter((u: { isCurrentUser: boolean }) => u.isCurrentUser)).toHaveLength(1);
        });

        it("GET /api/statistics returns the user's running stats", async () => {
            const res = await statistics(getRequest("/api/statistics"), { params: {} });
            expect(res.status).toBe(200);
            const body = await res.json();
            expect(body.totalRuns).toBeGreaterThanOrEqual(0);
            expect(body.totalDistance).toBeGreaterThanOrEqual(0);
            expect(Array.isArray(body.monthlyKm)).toBe(true);
            expect(body.longestStreak).toBeGreaterThanOrEqual(body.currentStreak);
        });
    });
});
