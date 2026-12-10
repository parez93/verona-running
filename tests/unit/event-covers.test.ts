import {afterEach, describe, expect, it, vi} from "vitest";
import {eventImage} from "@/components/vr/eventFormat";
import {randomEventCover} from "@/lib/eventCovers";
import {fillMissingEventImages} from "@/lib/supabase/fillEventImages";

afterEach(() => vi.restoreAllMocks());

describe("event covers", () => {
    it("can select the first and last local photos", () => {
        const random = vi.spyOn(Math, "random");
        random.mockReturnValueOnce(0).mockReturnValueOnce(0.999999);

        expect(randomEventCover()).toBe("/images/running/run-01.webp");
        expect(randomEventCover()).toBe("/images/running/run-60.webp");
    });

    it.each([null, undefined, "", "   "])("shows a stable fallback for a missing cover (%s)", img => {
        const random = vi.spyOn(Math, "random");
        const cover = eventImage(img, 42);

        expect(cover).toMatch(/^\/images\/running\/run-\d{2}\.webp$/);
        expect(eventImage(img, 42)).toBe(cover);
        expect(random).not.toHaveBeenCalled();
    });

    it("does not show an unrelated fallback in the unsaved image preview", () => {
        expect(eventImage(" ")).toBeNull();
        expect(eventImage("https://example.com/run.jpg", 42)).toBe("https://example.com/run.jpg");
        expect(eventImage("/images/running/run-01.webp", 42)).toBe("/images/running/run-01.webp");
        expect(eventImage("YWJj", 42)).toBe("data:image/jpeg;base64,YWJj");
    });

    it("assigns and persists a random cover only for events without an image", async () => {
        vi.spyOn(Math, "random").mockReturnValue(0.5);
        const updates: { id: unknown; img: unknown }[] = [];
        const supabase = {
            from: () => ({
                update: (values: { img: string }) => ({
                    eq: (_col: string, id: number) => ({
                        or: async () => {
                            updates.push({id, img: values.img});
                            return {error: null};
                        },
                    }),
                }),
            }),
        };

        const result = await fillMissingEventImages(supabase as never, [
            {id: 1, img: "https://example.com/a.jpg"},
            {id: 2, img: null},
            {id: 3, img: "  "},
        ]);

        expect(result.map(e => e.img)).toEqual([
            "https://example.com/a.jpg",
            "/images/running/run-31.webp",
            "/images/running/run-31.webp",
        ]);
        expect(updates).toEqual([
            {id: 2, img: "/images/running/run-31.webp"},
            {id: 3, img: "/images/running/run-31.webp"},
        ]);
    });
});
