"use client";

import Link from "next/link";
import {useTranslations} from "next-intl";
import {ROUTES} from "@/lib/kRoutes";
import {useLocalePath} from "@/hooks/useLocalePath";

export function PublicFooter() {
    const t = useTranslations("uiPublic.landing");
    const {href} = useLocalePath();
    const links = [
        {path: ROUTES.privacypolicy(), label: t("privacy")},
        {path: ROUTES.cookiepolicy(), label: t("cookie")},
        {path: ROUTES.termsconditions(), label: t("terms")},
    ];
    return (
        <footer className="border-t border-outline-variant bg-surface-container-low">
            <div className="mx-auto flex max-w-[1200px] flex-col gap-2 px-4 py-6 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
                <p className="text-body-sm text-on-surface-variant">{t("footerCopy", {year: new Date().getFullYear()})}</p>
                <nav aria-label={t("legalAria")} className="flex flex-wrap items-center gap-x-6">
                    {links.map((l) => (
                        <Link key={l.path} href={href(l.path)} className="inline-flex min-h-11 items-center text-label-sm text-on-surface-variant transition-colors hover:text-primary">
                            {l.label}
                        </Link>
                    ))}
                </nav>
            </div>
        </footer>
    );
}
