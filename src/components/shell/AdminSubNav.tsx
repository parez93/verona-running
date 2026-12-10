"use client";

import Link from "next/link";
import {useTranslations} from "next-intl";
import {ShieldCheck} from "lucide-react";
import {cn} from "@/lib/utils";
import {useLocalePath} from "@/hooks/useLocalePath";
import {ADMIN_NAV} from "./AppShell";

export default function AdminSubNav() {
    const t = useTranslations("ui.shell");
    const {href, isActive} = useLocalePath();
    return (
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="inline-flex w-fit items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-label-sm uppercase tracking-wider text-primary">
                <ShieldCheck className="size-4"/>{t("admin")}
            </span>
            <nav aria-label={t("admin")} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                {ADMIN_NAV.map(item => {
                    const active = isActive(item.path);
                    return (
                        <Link
                            key={item.path}
                            href={href(item.path)}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                                "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-label-lg transition",
                                active
                                    ? "border-primary bg-primary text-on-primary"
                                    : "border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container",
                            )}
                        >
                            <item.Icon className="size-4"/>{t(item.key)}
                        </Link>
                    );
                })}
            </nav>
        </div>
    );
}
