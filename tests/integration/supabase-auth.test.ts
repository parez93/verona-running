import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hasIntegrationEnv, SUPABASE_ANON_KEY, SUPABASE_URL, TEST_USER } from "../helpers/env";

function newClient() {
    return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: { persistSession: false, autoRefreshToken: false },
    });
}

describe.skipIf(!hasIntegrationEnv)("Supabase auth & RLS (test account)", () => {
    let client: SupabaseClient;
    let userId: string;

    beforeAll(async () => {
        client = newClient();
        const { data, error } = await client.auth.signInWithPassword(TEST_USER);
        if (error) throw new Error(`Test account sign-in failed: ${error.message}`);
        userId = data.user.id;
    });

    afterAll(async () => {
        // "local" revokes only this test session, not the account's other sessions.
        await client?.auth.signOut({ scope: "local" });
    });

    it("signs in the test account and returns a valid session", async () => {
        const { data, error } = await client.auth.getUser();
        expect(error).toBeNull();
        expect(data.user?.id).toBe(userId);
        expect(data.user?.email).toBe(TEST_USER.email.toLowerCase());
    });

    it("rejects a wrong password", async () => {
        const { data, error } = await newClient().auth.signInWithPassword({
            email: TEST_USER.email,
            password: `${TEST_USER.password}-wrong`,
        });
        expect(error).not.toBeNull();
        expect(data.session).toBeNull();
    });

    it("has a psn_data profile linked to the auth user", async () => {
        const { data, error } = await client.from("psn_data").select("id, email, name, surname").eq("id", userId).single();
        expect(error).toBeNull();
        expect(data?.id).toBe(userId);
        expect(data?.name).toBeTruthy();
    });

    it("can read events", async () => {
        const { data, error } = await client.from("evt_data").select("id, datetime, distance").limit(5);
        expect(error).toBeNull();
        expect(Array.isArray(data)).toBe(true);
    });

    it("can read its own badges from vw_user_badges", async () => {
        const { data, error } = await client.from("vw_user_badges").select("*").eq("id_user", userId);
        expect(error).toBeNull();
        expect(data!.every((b: { id_user: string }) => b.id_user === userId)).toBe(true);
    });

    it("an anonymous client gets no user", async () => {
        const { data } = await newClient().auth.getUser();
        expect(data.user).toBeNull();
    });
});
