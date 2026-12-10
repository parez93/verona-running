"use client";

import {ReactNode, useEffect, useRef, useState} from "react";
import Link from "next/link";
import {useTranslations} from "next-intl";
import {ArrowUp, Info} from "lucide-react";
import {cn} from "@/lib/utils";
import {ROUTES} from "@/lib/kRoutes";
import {useLocalePath} from "@/hooks/useLocalePath";
import {BrandMark} from "./BrandMark";
import {PublicFooter} from "./PublicFooter";

export type LegalDoc = "privacy" | "cookie" | "terms";

const DOCS: { key: LegalDoc; path: string }[] = [
    {key: "privacy", path: ROUTES.privacypolicy()},
    {key: "cookie", path: ROUTES.cookiepolicy()},
    {key: "terms", path: ROUTES.termsconditions()},
];

const SUMMARY_KEY = {privacy: "summaryPrivacy", cookie: "summaryCookie", terms: "summaryTerms"} as const;

type TocItem = { id: string; label: string };

function slugify(text: string, used: Set<string>) {
    const base = text
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 60) || "sezione";
    let id = base;
    for (let i = 2; used.has(id); i++) id = `${base}-${i}`;
    used.add(id);
    return id;
}

/** Shared chrome for legal documents: sticky doc switcher, sticky table of contents and a ~700px reading column. */
export default function LegalLayout({doc, title, children}: { doc: LegalDoc; title: ReactNode; children: ReactNode }) {
    const t = useTranslations("uiPublic.legal");
    const {href} = useLocalePath();
    const articleRef = useRef<HTMLDivElement>(null);
    const [toc, setToc] = useState<TocItem[]>([]);
    const [activeId, setActiveId] = useState<string | null>(null);

    useEffect(() => {
        const root = articleRef.current;
        if (!root) return;
        const used = new Set<string>();
        const headings = Array.from(root.querySelectorAll("h2")).filter((h) => h.textContent?.trim());
        const items = headings.map((h) => {
            if (!h.id) h.id = slugify(h.textContent ?? "", used);
            else used.add(h.id);
            return {id: h.id, label: h.textContent!.trim()};
        });
        setToc(items);

        const onScroll = () => {
            let current: string | null = null;
            for (const h of headings) {
                if (h.getBoundingClientRect().top <= 120) current = h.id;
                else break;
            }
            setActiveId(current ?? headings[0]?.id ?? null);
        };
        onScroll();
        window.addEventListener("scroll", onScroll, {passive: true});
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    return (
        <div className="flex min-h-dvh flex-col bg-surface">
            <header className="sticky top-0 z-30 border-b border-outline-variant bg-surface/90 backdrop-blur">
                <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
                    <Link href={href(ROUTES.home())} className="inline-flex min-h-11 items-center rounded-md" aria-label={t("backHome")}>
                        <BrandMark className="sm:hidden" compact/>
                        <BrandMark className="hidden sm:inline-flex"/>
                    </Link>
                    <nav aria-label={t("switcherAria")} className="flex gap-1 rounded-md border border-outline-variant bg-surface-container p-1">
                        {DOCS.map(({key, path}) => (
                            <Link
                                key={key}
                                href={href(path)}
                                aria-current={doc === key ? "page" : undefined}
                                className={cn(
                                    "grid min-h-9 place-items-center rounded-sm px-3 text-label-sm transition-colors sm:px-4",
                                    doc === key
                                        ? "bg-surface-container-lowest text-on-surface shadow-sm"
                                        : "text-on-surface-variant hover:text-on-surface",
                                )}
                            >
                                {t(key)}
                            </Link>
                        ))}
                    </nav>
                </div>
            </header>

            <div className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-8 sm:px-6 lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-12 lg:px-8 lg:py-12">
                <aside className="hidden lg:block">
                    {toc.length > 0 && (
                        <nav aria-label={t("tocTitle")} className="sticky top-24 max-h-[calc(100dvh-8rem)] overflow-y-auto pr-2">
                            <p className="mb-3 text-label-sm uppercase tracking-wider text-on-surface-variant">{t("tocTitle")}</p>
                            <ul className="flex flex-col border-l border-outline-variant">
                                {toc.map((item) => (
                                    <li key={item.id}>
                                        <a
                                            href={`#${item.id}`}
                                            className={cn(
                                                "-ml-px block border-l-2 py-1.5 pl-3 text-body-sm transition-colors",
                                                activeId === item.id
                                                    ? "border-primary font-semibold text-primary"
                                                    : "border-transparent text-on-surface-variant hover:text-on-surface",
                                            )}
                                        >
                                            {item.label}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </nav>
                    )}
                </aside>

                <main className="mx-auto w-full max-w-[700px] lg:mx-0">
                    <h1 className="font-display text-headline-lg text-balance text-on-surface sm:text-display-sm">{title}</h1>
                    <div className="mt-6 flex gap-3 rounded-xl border border-primary/25 bg-primary/8 p-4 sm:p-5">
                        <Info className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden/>
                        <div className="space-y-1">
                            <p className="text-label-lg text-on-surface">{t("summaryTitle")}</p>
                            <p className="text-body-md text-pretty text-on-surface-variant">{t(SUMMARY_KEY[doc])}</p>
                        </div>
                    </div>
                    <div
                        ref={articleRef}
                        className={cn(
                            "mt-8 text-body-md leading-relaxed text-on-surface-variant",
                            "[&_h2]:scroll-mt-24 [&_h2]:font-display [&_h2]:text-on-surface",
                            "[&_h3]:text-on-surface [&_h4]:text-on-surface [&_strong]:text-on-surface",
                            "[&_a]:text-primary [&_a]:underline-offset-2 [&_a:hover]:underline",
                        )}
                    >
                        {children}
                    </div>
                    <a href="#" className="mt-10 inline-flex min-h-11 items-center gap-1.5 text-label-sm text-primary hover:underline">
                        <ArrowUp className="size-4"/>
                        {t("backToTop")}
                    </a>
                </main>
            </div>

            <PublicFooter/>
        </div>
    );
}
