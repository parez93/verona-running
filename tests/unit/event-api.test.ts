import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import type {EventInsert} from "@/types/models/event";

const query = {
    insert: vi.fn(),
    update: vi.fn(),
    eq: vi.fn(),
    select: vi.fn(),
    single: vi.fn(),
};

vi.mock("@/lib/supabase/server", () => ({
    createSupabaseServerClient: async () => ({from: () => query}),
}));

const {makeEvent, updateEvent} = await import("@/app/api/eventApi");

const event: EventInsert = {
    title: "Club run",
    datetime: "2026-12-20 09:00:00",
    distance: 5,
    info: "",
    location_label: "Verona",
    location_url: "",
    route_url: "",
};

beforeEach(() => {
    vi.resetAllMocks();
    query.insert.mockReturnValue(query);
    query.update.mockReturnValue(query);
    query.eq.mockReturnValue(query);
    query.select.mockReturnValue(query);
    query.single.mockResolvedValue({data: {id: 42}, error: null});
    vi.spyOn(Math, "random").mockReturnValue(0);
});

afterEach(() => vi.restoreAllMocks());

describe("saving event covers", () => {
    it.each([undefined, null, "", "   "])("persists a random local photo when creating with img=%s", async img => {
        await makeEvent({...event, img});

        expect(query.insert).toHaveBeenCalledWith({...event, img: "/images/running/run-01.webp"});
    });

    it("keeps a custom cover on create and update", async () => {
        const img = "https://example.com/run.jpg";
        await makeEvent({...event, img});
        await updateEvent({id: 42, img});

        expect(query.insert).toHaveBeenCalledWith({...event, img});
        expect(query.update).toHaveBeenCalledWith({id: 42, img});
        expect(Math.random).not.toHaveBeenCalled();
    });

    it.each([null, "", "  "])("persists a random photo when clearing the cover (%s)", async img => {
        await updateEvent({id: 42, img});

        expect(query.update).toHaveBeenCalledWith({id: 42, img: "/images/running/run-01.webp"});
        expect(query.eq).toHaveBeenCalledWith("id", 42);
    });

    it("preserves the stored cover when a partial update omits img", async () => {
        await updateEvent({id: 42, title: "Renamed"});

        expect(query.update).toHaveBeenCalledWith({id: 42, title: "Renamed"});
        expect(Math.random).not.toHaveBeenCalled();
    });

    it("returns insert errors instead of reporting a successful save", async () => {
        query.single.mockResolvedValue({data: null, error: {message: "Permission denied"}});

        expect(await makeEvent(event)).toEqual({error: "Permission denied"});
    });
});
