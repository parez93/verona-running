import path from "node:path";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

// Loads .env, .env.local, .env.test and .env.test.local (all prefixes, not only VITE_).
const env = loadEnv("test", process.cwd(), "");

export default defineConfig({
    resolve: {
        alias: {
            "@": path.resolve(import.meta.dirname, "src"),
        },
    },
    test: {
        env,
        environment: "node",
        projects: [
            {
                extends: true,
                test: {
                    name: "unit",
                    include: ["tests/unit/**/*.test.ts"],
                },
            },
            {
                extends: true,
                test: {
                    name: "integration",
                    include: ["tests/integration/**/*.test.ts"],
                    testTimeout: 30_000,
                    hookTimeout: 30_000,
                    // Keep auth requests sequential to avoid Supabase rate limits.
                    fileParallelism: false,
                },
            },
        ],
    },
});
