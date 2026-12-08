import { afterEach, describe, expect, it, vi } from "vitest";
import { formatDateLong, formatTimeShort, timeRemaining } from "@/lib/datetime_utils";

describe("timeRemaining", () => {
    afterEach(() => vi.useRealTimers());

    it("returns zero-padded days, hours and minutes until the target date", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));

        expect(timeRemaining("2026-01-03T05:07:30Z")).toEqual(["02g", "05h", "07m"]);
    });

    it("clamps to zero when the target date is in the past", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-01-10T00:00:00Z"));

        expect(timeRemaining(new Date("2026-01-01T00:00:00Z"))).toEqual(["00g", "00h", "00m"]);
    });

    it("does not pad values with more than two digits", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));

        expect(timeRemaining("2026-05-11T00:00:00Z")[0]).toBe("130g");
    });
});

describe("formatters (it-IT)", () => {
    it("formatTimeShort returns HH:MM", () => {
        const date = new Date(2026, 0, 1, 9, 5);
        expect(formatTimeShort(date)).toBe("09:05");
    });

    it("formatDateLong returns weekday, day and month in Italian", () => {
        vi.spyOn(console, "log").mockImplementation(() => {});
        const date = new Date(2026, 0, 1, 12, 0);
        expect(formatDateLong(date)).toBe("giovedì 1 gennaio");
    });

    it("formatDateLong accepts ISO strings", () => {
        vi.spyOn(console, "log").mockImplementation(() => {});
        expect(formatDateLong("2026-08-15T12:00:00")).toBe("sabato 15 agosto");
    });
});
