type Cookie = { name: string; value: string };

/** Minimal in-memory replacement for the store returned by `cookies()` from `next/headers`. */
export function createCookieStore() {
    const jar = new Map<string, string>();
    return {
        getAll: (): Cookie[] => Array.from(jar, ([name, value]) => ({ name, value })),
        get: (name: string): Cookie | undefined =>
            jar.has(name) ? { name, value: jar.get(name)! } : undefined,
        set: (name: string, value: string, options?: { maxAge?: number }) => {
            if (value === "" || options?.maxAge === 0) jar.delete(name);
            else jar.set(name, value);
        },
        delete: (name: string) => jar.delete(name),
        clear: () => jar.clear(),
    };
}

export type CookieStore = ReturnType<typeof createCookieStore>;
