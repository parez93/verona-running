import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api/apiClient";
import { apiRoutes } from "@/lib/api/apiRoutes";
import { cn } from "@/lib/utils";

describe("api client", () => {
    const fetchMock = vi.fn();

    beforeEach(() => {
        vi.stubGlobal("fetch", fetchMock);
        vi.spyOn(console, "log").mockImplementation(() => {});
    });

    afterEach(() => {
        fetchMock.mockReset();
        vi.unstubAllGlobals();
    });

    const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });
    const fail = () => new Response("nope", { status: 500, statusText: "Server Error" });

    it("GET returns parsed JSON", async () => {
        fetchMock.mockResolvedValue(ok({ id: 1 }));
        await expect(api.get("/api/x")).resolves.toEqual({ id: 1 });
        expect(fetchMock).toHaveBeenCalledWith("/api/x");
    });

    it("POST and PUT send a JSON body", async () => {
        fetchMock.mockImplementation(async () => ok({ ok: true }));

        await api.post("/api/x", { a: 1 });
        await api.put("/api/x", { b: 2 });

        expect(fetchMock).toHaveBeenNthCalledWith(1, "/api/x", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: '{"a":1}',
        });
        expect(fetchMock).toHaveBeenNthCalledWith(2, "/api/x", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: '{"b":2}',
        });
    });

    it("POST without body sends undefined body", async () => {
        fetchMock.mockResolvedValue(ok({}));
        await api.post("/api/x");
        expect(fetchMock.mock.calls[0][1].body).toBeUndefined();
    });

    it("DELETE uses the DELETE method", async () => {
        fetchMock.mockResolvedValue(ok({ deleted: true }));
        await expect(api.delete("/api/x/1")).resolves.toEqual({ deleted: true });
        expect(fetchMock).toHaveBeenCalledWith("/api/x/1", { method: "DELETE" });
    });

    it.each([
        ["get", "API GET error: 500 Server Error"],
        ["post", "API POST error: 500 Server Error"],
        ["put", "API PUT error: 500 Server Error"],
        ["delete", "API DELETE error: 500 Server Error"],
    ] as const)("%s throws on non-2xx responses", async (method, message) => {
        fetchMock.mockResolvedValue(fail());
        await expect((api[method] as (url: string) => Promise<unknown>)("/api/x")).rejects.toThrow(message);
    });
});

describe("apiRoutes", () => {
    it("encodes user-provided path and query segments", () => {
        expect(apiRoutes.events.search("5 km & più")).toBe("/api/events/search?query=5%20km%20%26%20pi%C3%B9");
        expect(apiRoutes.events.byLocation("Piazza Bra/Arena")).toBe("/api/events/location/Piazza%20Bra%2FArena");
        expect(apiRoutes.bugReports.byCategory("UI/UX")).toBe("/api/bugreports/category/UI%2FUX");
    });
});

describe("cn", () => {
    it("merges conditional classes and resolves Tailwind conflicts", () => {
        expect(cn("px-2 py-1", false && "hidden", "px-4")).toBe("py-1 px-4");
    });
});
