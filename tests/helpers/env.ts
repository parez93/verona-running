export const TEST_USER = {
    email: process.env.TEST_USER_EMAIL ?? "",
    password: process.env.TEST_USER_PASSWORD ?? "",
};

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** Integration tests run only when Supabase and the test account are configured (see .env.test.example). */
export const hasIntegrationEnv = Boolean(
    TEST_USER.email && TEST_USER.password && SUPABASE_URL && SUPABASE_ANON_KEY,
);
