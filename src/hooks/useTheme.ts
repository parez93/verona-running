"use client";

import {useCallback, useEffect, useState} from "react";
import {THEME_STORAGE_KEY} from "@/lib/theme";

export type Theme = "light" | "dark";

export function useTheme() {
    const [theme, setThemeState] = useState<Theme>("light");

    useEffect(() => {
        setThemeState(document.documentElement.classList.contains("dark") ? "dark" : "light");
    }, []);

    const setTheme = useCallback((next: Theme) => {
        document.documentElement.classList.toggle("dark", next === "dark");
        try {
            localStorage.setItem(THEME_STORAGE_KEY, next);
        } catch {
            // storage unavailable: theme still applies for this session
        }
        setThemeState(next);
    }, []);

    const toggle = useCallback(() => setTheme(theme === "dark" ? "light" : "dark"), [theme, setTheme]);

    return {theme, setTheme, toggle};
}
