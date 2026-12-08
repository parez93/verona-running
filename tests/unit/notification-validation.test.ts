import { describe, expect, it } from "vitest";
import { NotificationCreateSchema, NotificationUpdateSchema } from "@/lib/validation/notification";

const valid = {
    type: "event",
    title: "Nuovo evento",
    message: "Corsa domenica mattina",
};

describe("NotificationCreateSchema", () => {
    it("accepts a minimal payload and defaults assignToAll to false", () => {
        const parsed = NotificationCreateSchema.parse(valid);
        expect(parsed.assignToAll).toBe(false);
    });

    it("accepts a full payload", () => {
        const result = NotificationCreateSchema.safeParse({
            ...valid,
            icon: null,
            actionUrl: "https://example.com/event/1",
            assignToAll: true,
            assignedUsers: ["3f2504e0-4f89-41d3-9a0c-0305e82c3301"],
            meta: { eventId: 1 },
        });
        expect(result.success).toBe(true);
    });

    it.each([
        ["unknown type", { ...valid, type: "spam" }],
        ["empty title", { ...valid, title: "" }],
        ["empty message", { ...valid, message: "" }],
        ["invalid actionUrl", { ...valid, actionUrl: "not-a-url" }],
        ["non-uuid assigned user", { ...valid, assignedUsers: ["123"] }],
    ])("rejects %s", (_label, payload) => {
        expect(NotificationCreateSchema.safeParse(payload).success).toBe(false);
    });
});

describe("NotificationUpdateSchema", () => {
    it("accepts partial updates with an id", () => {
        expect(NotificationUpdateSchema.safeParse({ id: 4, title: "Titolo" }).success).toBe(true);
    });

    it("still validates provided fields", () => {
        expect(NotificationUpdateSchema.safeParse({ type: "spam" }).success).toBe(false);
    });
});
