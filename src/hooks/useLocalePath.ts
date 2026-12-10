"use client";

import {useCallback} from "react";
import {useLocale} from "next-intl";
import {usePathname, useRouter} from "next/navigation";
import {SUPPORTED_LOCALES} from "@/lib/kLocale";

/** Builds locale-prefixed links and exposes a language switcher. */
export function useLocalePath() {
    const locale = useLocale();
    const pathname = usePathname() ?? "/";
    const router = useRouter();

    const href = useCallback((path: string) => `/${locale}${path === "/" ? "" : path}`, [locale]);

    const stripped = (() => {
        const segments = pathname.split("/");
        if ((SUPPORTED_LOCALES as readonly string[]).includes(segments[1])) segments.splice(1, 1);
        return segments.join("/") || "/";
    })();

    const isActive = useCallback(
        (path: string) => stripped === path || stripped.startsWith(`${path}/`),
        [stripped],
    );

    const changeLanguage = useCallback((next: string) => {
        document.cookie = `lang=${next}; path=/; max-age=31536000`;
        router.push(`/${next}${stripped === "/" ? "" : stripped}`);
    }, [router, stripped]);

    return {locale, pathname: stripped, href, isActive, changeLanguage};
}
