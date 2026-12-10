import {Metadata} from "next";
import Link from "next/link";
import {redirect} from "next/navigation";
import {getTranslations, setRequestLocale} from "next-intl/server";
import {ArrowRight, Award, CalendarClock, CalendarPlus, Footprints, MapPin, Medal, Sparkles, Trophy, UserPlus} from "lucide-react";
import type {LucideIcon} from "lucide-react";
import {ROUTES} from "@/lib/kRoutes";
import {TIER_RING} from "@/lib/gamification";
import {getSupabaseUser} from "@/lib/supabase/server";
import {Chip, GradientStrip, Surface} from "@/components/vr/primitives";
import SafeImg from "@/components/vr/SafeImg";
import {countdown, eventDateLong, eventImage} from "@/components/vr/eventFormat";
import {BrandMark} from "@/components/vr/public/BrandMark";
import {PublicFooter} from "@/components/vr/public/PublicFooter";
import {getPublicStats} from "@/components/vr/public/publicStats";
import CookieBanner from "@/components/cookie-policy/CookieBanner";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({params}: Props): Promise<Metadata> {
    const {locale} = await params;
    const t = await getTranslations({locale, namespace: "uiPublic.landing"});
    return {
        title: "Verona Running",
        description: t("heroText"),
        alternates: {languages: {en: "/en", it: "/it"}},
    };
}

const primaryCta =
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-gradient-to-r from-primary to-brand-violet px-6 text-label-lg text-on-primary shadow-sm transition-all hover:opacity-95 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export default async function Home({params}: Props) {
    const {locale} = await params;
    setRequestLocale(locale);

    const user = await getSupabaseUser().catch(() => null);
    if (user) redirect(`/${locale}${ROUTES.dashboard()}`);

    const t = await getTranslations("uiPublic.landing");
    const stats = await getPublicStats();
    const href = (path: string) => `/${locale}${path}`;
    const nf = new Intl.NumberFormat(locale);

    const kpis = stats
        ? [
            {value: stats.pastRuns, label: t("statRuns"), tone: "text-primary"},
            {value: stats.pastKm, label: t("statKm"), tone: "text-on-surface"},
            {value: stats.upcomingRuns, label: t("statUpcoming"), tone: "text-brand-coral"},
        ].filter((k) => k.value > 0)
        : [];

    const next = stats?.next ?? null;
    const nextIn = next ? countdown(next.datetime, locale) : null;
    const nextImg = next ? eventImage(next.img, next.id) : null;

    const steps: { Icon: LucideIcon; tone: string; title: string; text: string }[] = [
        {Icon: UserPlus, tone: "bg-primary text-on-primary", title: t("step1Title"), text: t("step1Text")},
        {Icon: Footprints, tone: "bg-brand-coral text-white", title: t("step2Title"), text: t("step2Text")},
        {Icon: Medal, tone: "bg-tertiary text-on-tertiary", title: t("step3Title"), text: t("step3Text")},
    ];

    return (
        <div className="flex min-h-dvh flex-col bg-surface">
            <header className="sticky top-0 z-30 border-b border-outline-variant bg-surface/90 backdrop-blur">
                <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
                    <Link href={href("")} className="inline-flex min-h-11 items-center rounded-md" aria-label="Verona Running">
                        <BrandMark className="sm:hidden" compact/>
                        <BrandMark className="hidden sm:inline-flex"/>
                    </Link>
                    <div className="flex items-center gap-2">
                        <Link
                            href={href(ROUTES.signin())}
                            className="inline-flex min-h-11 items-center justify-center rounded-md border border-outline-variant bg-surface-container-low px-4 text-label-lg text-on-surface transition-colors hover:bg-surface-container"
                        >
                            {t("signin")}
                        </Link>
                        <Link
                            href={href(ROUTES.signup())}
                            className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-4 text-label-lg text-on-primary transition-opacity hover:opacity-90"
                        >
                            {t("signup")}
                        </Link>
                    </div>
                </div>
            </header>

            <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-14 px-4 py-10 sm:px-6 lg:gap-20 lg:px-8 lg:py-16">
                {/* Hero */}
                <section className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
                    <div className="flex flex-col gap-5 lg:col-span-6">
                        <Chip className="self-start">{t("heroBadge")}</Chip>
                        <h1 className="font-display text-display-sm text-balance text-on-surface lg:text-display-lg">{t("heroTitle")}</h1>
                        <p className="max-w-prose text-body-md text-pretty text-on-surface-variant">{t("heroText")}</p>
                        <div className="flex flex-wrap items-center gap-3 pt-1">
                            <Link href={href(ROUTES.signup())} className={primaryCta}>
                                {t("heroCta")}
                                <ArrowRight className="size-5"/>
                            </Link>
                            <a href="#prossima-corsa" className="inline-flex min-h-11 items-center px-3 text-label-lg text-primary hover:underline">
                                {t("heroSecondary")}
                            </a>
                        </div>
                    </div>
                    <div className="lg:col-span-6">
                        <div className="relative isolate h-64 overflow-hidden rounded-xl border border-outline-variant bg-scrim shadow-sm sm:h-[360px]">
                            <GradientStrip className="absolute inset-x-0 top-0 z-10"/>
                            <div aria-hidden className="absolute inset-0 -z-10">
                                <div className="absolute -left-16 -top-20 size-80 rounded-full bg-brand-violet/50 blur-3xl"/>
                                <div className="absolute -bottom-24 -right-10 size-80 rounded-full bg-brand-coral/35 blur-3xl"/>
                                <svg className="absolute inset-0 h-full w-full" viewBox="0 0 600 360" preserveAspectRatio="none" fill="none">
                                    <path d="M-10 300 C 90 250, 120 180, 220 190 S 380 260, 430 170 S 520 40, 620 60" stroke="white" strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 12"/>
                                    <circle cx="220" cy="190" r="7" fill="var(--brand-coral)"/>
                                    <circle cx="430" cy="170" r="7" fill="var(--brand-violet)"/>
                                </svg>
                            </div>
                            <div className="absolute inset-0 flex flex-col justify-between p-5 text-white sm:p-6">
                                <span className="inline-flex items-center gap-2 self-end rounded-full bg-white/12 px-3 py-1 text-label-sm ring-1 ring-white/20 backdrop-blur">
                                    <MapPin className="size-4"/> Verona
                                </span>
                                <div className="flex items-end justify-between gap-4">
                                    <p className="max-w-xs text-label-sm text-white/85">{t("heroVisualCaption")}</p>
                                    <Footprints className="size-14 shrink-0 text-white/80"/>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Real community numbers (omitted when unavailable) */}
                {kpis.length > 0 && (
                    <section aria-label={t("statsAria")} className={`grid gap-3 sm:gap-4 ${kpis.length === 3 ? "sm:grid-cols-3" : kpis.length === 2 ? "sm:grid-cols-2" : ""}`}>
                        {kpis.map((k) => (
                            <Surface key={k.label} tone="low" className="flex flex-col gap-1.5 p-5 lg:p-6">
                                <span className={`font-mono text-mono-kpi tabular-nums leading-none lg:text-display-sm ${k.tone}`}>{nf.format(k.value)}</span>
                                <span className="text-body-md text-on-surface-variant">{k.label}</span>
                            </Surface>
                        ))}
                    </section>
                )}

                {/* Next run */}
                <section id="prossima-corsa" className="flex scroll-mt-24 flex-col gap-4">
                    <div className="flex items-center justify-between gap-3">
                        <h2 className="font-display text-headline-md text-on-surface lg:text-headline-lg">{t("nextTitle")}</h2>
                        {nextIn && <span className="shrink-0 font-mono text-mono-sm tabular-nums text-primary">{t("nextIn", {time: nextIn})}</span>}
                    </div>
                    {next ? (
                        <Surface className="grid overflow-hidden shadow-sm md:grid-cols-12">
                            <div className="relative min-h-48 bg-gradient-to-br from-primary/25 via-brand-violet/20 to-brand-coral/25 md:col-span-5 md:min-h-60">
                                <GradientStrip className="absolute inset-x-0 top-0 z-10"/>
                                {nextImg && <SafeImg src={nextImg} alt="" className="absolute inset-0 h-full w-full object-cover"/>}
                                {next.distance != null && (
                                    <Chip tone="coral" className="absolute left-4 top-4 font-bold shadow-sm">{nf.format(next.distance)} km</Chip>
                                )}
                            </div>
                            <div className="flex flex-col justify-between gap-5 p-5 md:col-span-7 lg:p-8">
                                <div className="flex flex-col gap-1.5">
                                    <p className="text-label-sm uppercase tracking-wider text-brand-coral">{eventDateLong(next.datetime, locale)}</p>
                                    <h3 className="font-display text-headline-md text-balance text-on-surface">{next.title}</h3>
                                    {next.location_label && (
                                        <p className="mt-1 flex items-center gap-1.5 text-body-md text-on-surface-variant">
                                            <MapPin className="size-4 shrink-0 text-primary"/>
                                            {next.location_label}
                                        </p>
                                    )}
                                </div>
                                <div className="flex justify-end border-t border-outline-variant pt-5">
                                    <Link href={href(ROUTES.signup())} className={primaryCta}>{t("nextCta")}</Link>
                                </div>
                            </div>
                        </Surface>
                    ) : (
                        <Surface className="overflow-hidden border-dashed">
                            <div className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center lg:p-8">
                                <span className="grid size-14 shrink-0 place-items-center rounded-full bg-surface-container text-primary">
                                    <CalendarClock className="size-7"/>
                                </span>
                                <div className="flex-1 space-y-1">
                                    <h3 className="font-display text-title-md text-on-surface">{t("nextEmptyTitle")}</h3>
                                    <p className="text-body-md text-pretty text-on-surface-variant">{t("nextEmptyText")}</p>
                                </div>
                                <Link href={href(ROUTES.signup())} className={primaryCta}>
                                    <CalendarPlus className="size-5"/>
                                    {t("heroCta")}
                                </Link>
                            </div>
                        </Surface>
                    )}
                </section>

                {/* How it works */}
                <section className="flex flex-col gap-4">
                    <h2 className="font-display text-headline-md text-on-surface lg:text-headline-lg">{t("howTitle")}</h2>
                    <div className="grid gap-3 md:grid-cols-3 md:gap-4">
                        {steps.map(({Icon, tone, title, text}) => (
                            <Surface key={title} tone="low" className="flex flex-col gap-3 p-5 lg:p-6">
                                <span className={`grid size-10 place-items-center rounded-full ${tone}`}>
                                    <Icon className="size-5"/>
                                </span>
                                <h3 className="font-display text-title-md text-on-surface">{title}</h3>
                                <p className="text-body-sm text-pretty text-on-surface-variant">{text}</p>
                            </Surface>
                        ))}
                    </div>
                </section>

                {/* Values */}
                <section aria-label={t("valuesAria")} className="grid gap-3 md:grid-cols-2 md:gap-4">
                    <Surface className="flex flex-col justify-between gap-6 p-5 lg:p-6">
                        <div className="space-y-1.5">
                            <p className="text-label-sm uppercase tracking-wider text-primary">{t("badgesEyebrow")}</p>
                            <h2 className="font-display text-headline-md text-on-surface">{t("badgesTitle")}</h2>
                            <p className="text-body-sm text-pretty text-on-surface-variant">{t("badgesText")}</p>
                        </div>
                        <div className="flex items-center gap-3" aria-hidden>
                            {[
                                {Icon: Footprints, ring: TIER_RING.bronze},
                                {Icon: Sparkles, ring: TIER_RING.silver},
                                {Icon: Award, ring: TIER_RING.gold},
                                {Icon: Trophy, ring: TIER_RING.platinum},
                            ].map(({Icon, ring}, i) => (
                                <span key={i} className={`grid size-14 place-items-center rounded-full bg-surface-container-low text-primary ring-4 ${ring}`}>
                                    <Icon className="size-6"/>
                                </span>
                            ))}
                        </div>
                    </Surface>
                    <Surface className="flex flex-col justify-between gap-6 p-5 lg:p-6">
                        <div className="space-y-1.5">
                            <p className="text-label-sm uppercase tracking-wider text-brand-coral">{t("leaderEyebrow")}</p>
                            <h2 className="font-display text-headline-md text-on-surface">{t("leaderTitle")}</h2>
                            <p className="text-body-sm text-pretty text-on-surface-variant">{t("leaderText")}</p>
                        </div>
                        <div className="flex h-24 items-end justify-center gap-2" aria-hidden>
                            {[
                                {h: "h-16", tone: "bg-brand-violet/70", n: 2},
                                {h: "h-24", tone: "bg-gradient-to-t from-primary to-brand-violet", n: 1},
                                {h: "h-12", tone: "bg-brand-coral/70", n: 3},
                            ].map((p) => (
                                <span key={p.n} className={`grid w-16 place-items-start justify-center rounded-t-md pt-2 font-mono text-mono-sm text-white ${p.h} ${p.tone}`}>
                                    {p.n}
                                </span>
                            ))}
                        </div>
                    </Surface>
                </section>

                {/* Closing CTA */}
                <section className="relative isolate overflow-hidden rounded-xl bg-scrim px-6 py-10 text-white sm:px-10">
                    <div aria-hidden className="absolute inset-0 -z-10">
                        <div className="absolute -right-10 -top-24 size-72 rounded-full bg-brand-violet/50 blur-3xl"/>
                        <div className="absolute -bottom-24 left-10 size-72 rounded-full bg-brand-coral/30 blur-3xl"/>
                    </div>
                    <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                        <div className="space-y-1.5">
                            <h2 className="font-display text-headline-md text-balance lg:text-headline-lg">{t("ctaTitle")}</h2>
                            <p className="text-body-md text-white/75">{t("ctaText")}</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                            <Link href={href(ROUTES.signup())} className={primaryCta}>
                                {t("heroCta")}
                                <ArrowRight className="size-5"/>
                            </Link>
                            <Link href={href(ROUTES.signin())} className="inline-flex min-h-12 items-center rounded-md px-4 text-label-lg text-white ring-1 ring-white/30 transition-colors hover:bg-white/10">
                                {t("signin")}
                            </Link>
                        </div>
                    </div>
                </section>
            </main>

            <PublicFooter/>
            <CookieBanner/>
        </div>
    );
}
