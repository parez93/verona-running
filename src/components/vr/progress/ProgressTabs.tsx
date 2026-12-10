"use client";

import Link from "next/link";
import {useTranslations} from "next-intl";
import {BarChart3, Trophy} from "lucide-react";
import {ROUTES} from "@/lib/kRoutes";
import {useLocalePath} from "@/hooks/useLocalePath";
import {cn} from "@/lib/utils";

/** Segmented switch between the personal statistics and the badge album. */
export function ProgressTabs({badges, className}: { badges?: { unlocked: number; total: number } | null; className?: string }) {
    const t = useTranslations("uiProgress.common");
    const {href, isActive} = useLocalePath();
    const items = [
        {path: ROUTES.stats(), label: t("tabStats"), Icon: BarChart3},
        {
            path: ROUTES.badge(),
            label: badges ? t("tabBadges", badges) : t("tabBadges", {unlocked: "–", total: "–"}),
            Icon: Trophy,
        },
    ];
    return (
        <nav aria-label={t("tabsAria")} className={cn("inline-flex max-w-full rounded-md border border-outline-variant bg-surface-container p-1", className)}>
            {items.map(({path, label, Icon}) => {
                const active = isActive(path);
                return (
                    <Link
                        key={path}
                        href={href(path)}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                            "inline-flex min-h-10 items-center gap-2 rounded-sm px-3 text-label-lg whitespace-nowrap transition-colors sm:px-4",
                            active ? "bg-surface-container-lowest text-on-surface shadow-sm" : "text-on-surface-variant hover:text-on-surface",
                        )}
                    >
                        <Icon className="size-4" aria-hidden/>
                        {label}
                    </Link>
                );
            })}
        </nav>
    );
}
