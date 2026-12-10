'use client';

import {useCallback, useEffect, useState} from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {useLocale, useTranslations} from "next-intl";
import {getISOWeek, getISOWeekYear} from "date-fns";
import {ArrowRight, Footprints, MapPin, RotateCcw} from "lucide-react";
import {EmptyState, ErrorState, GradientStrip, ProgressBar, Ring, Skeleton, Surface} from "@/components/vr/primitives";
import {ProgressTabs} from "@/components/vr/progress/ProgressTabs";
import {formatKm, getJson, xpFromBadges} from "@/components/vr/progress/progressData";
import type {ChartPoint} from "@/components/vr/progress/StatsCharts";
import {ROUTES} from "@/lib/kRoutes";
import {useLocalePath} from "@/hooks/useLocalePath";
import {cn} from "@/lib/utils";
import type {Stats} from "@/types/models/statistics";
import type {UserBadges} from "@/types/models/badge";

const KmBarChart = dynamic(() => import("@/components/vr/progress/StatsCharts").then(m => m.KmBarChart), {
    ssr: false,
    loading: () => <Skeleton className="h-full w-full"/>,
});
const XpAreaChart = dynamic(() => import("@/components/vr/progress/StatsCharts").then(m => m.XpAreaChart), {
    ssr: false,
    loading: () => <Skeleton className="h-full w-full"/>,
});

/** Approximate road distances from Verona, used to give the total kilometres a familiar scale. */
const PLACES = [
    {key: "peschiera", km: 25},
    {key: "mantova", km: 40},
    {key: "vicenza", km: 52},
    {key: "brescia", km: 70},
    {key: "padova", km: 85},
    {key: "venezia", km: 120},
    {key: "bologna", km: 145},
    {key: "milano", km: 160},
    {key: "roma", km: 505},
] as const;

/** The statistics API labels months with Italian short names ("set", "ott"…): map them back to an index. */
const IT_MONTHS = Array.from({length: 12}, (_, i) => new Date(2000, i, 1).toLocaleString("it", {month: "short"}));

export default function StatisticsPage() {
    const t = useTranslations("uiProgress.stats");
    const tc = useTranslations("uiProgress.common");
    const locale = useLocale();
    const {href} = useLocalePath();
    const [data, setData] = useState<{ stats: Stats; badges: UserBadges[] | null } | null>(null);
    const [error, setError] = useState(false);

    const load = useCallback(async () => {
        setError(false);
        try {
            const [stats, badges] = await Promise.all([
                getJson<Stats>("/api/statistics"),
                getJson<UserBadges[]>("/api/badge").catch(() => null),
            ]);
            setData({stats, badges: Array.isArray(badges) ? badges : null});
        } catch {
            setError(true);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const badgeCounts = data?.badges ? {unlocked: data.badges.filter(b => b.unlocked).length, total: data.badges.length} : null;

    if (error) {
        return (
            <div className="flex flex-col gap-6">
                <ProgressTabs className="self-start"/>
                <ErrorState
                    title={tc("loadError")}
                    action={
                        <button onClick={load} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-surface-container px-4 text-label-lg text-on-surface hover:bg-surface-container-high">
                            <RotateCcw className="size-4"/>{tc("retry")}
                        </button>
                    }
                />
            </div>
        );
    }

    if (!data) return <StatsSkeleton/>;

    const {stats, badges} = data;

    if (!stats.totalRuns) {
        return (
            <div className="flex flex-col gap-6 animate-surface-enter">
                <ProgressTabs badges={badgeCounts} className="self-start"/>
                <EmptyState
                    Icon={Footprints}
                    title={t("emptyTitle")}
                    description={t("emptyText")}
                    action={
                        <Link href={href(ROUTES.event())} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-gradient-to-r from-primary to-brand-violet px-5 text-label-lg text-on-primary">
                            {t("emptyCta")}<ArrowRight className="size-4"/>
                        </Link>
                    }
                />
            </div>
        );
    }

    const totalKm = formatKm(stats.totalDistance);
    const passed = [...PLACES].reverse().find(p => p.km <= stats.totalDistance) ?? null;
    const next = PLACES.find(p => p.km > stats.totalDistance) ?? null;
    const place = (key: string) => t(`places.${key}`);

    const now = new Date();
    const monthDate = (m: { month: string; year: number }) => new Date(m.year, Math.max(0, IT_MONTHS.indexOf(m.month)), 1);
    const monthLabel = (d: Date) => d.toLocaleString(locale, {month: "short"}).replace(".", "");
    const kmData: ChartPoint[] = stats.monthlyKm.map(m => {
        const d = monthDate(m);
        return {
            label: monthLabel(d),
            value: formatKm(m.km),
            highlight: d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(),
        };
    });
    const thisMonthKm = formatKm(stats.monthlyKm.find(m => {
        const d = monthDate(m);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    })?.km ?? 0);
    const bestMonthKm = formatKm(Math.max(0, ...stats.monthlyKm.map(m => m.km)));

    const xpData = buildXpTimeline(badges ?? [], now, monthLabel);
    const totalXp = badges ? xpFromBadges(badges) : 0;
    const unlockedBadges = badges?.filter(b => b.unlocked).length ?? 0;

    const isoYear = getISOWeekYear(now);
    const isoWeek = getISOWeek(now);
    const activeWeeks = stats.streakWeeks.filter(w => w.active).length;

    return (
        <div className="flex flex-col gap-6 animate-surface-enter">
            <ProgressTabs badges={badgeCounts} className="self-start"/>

            <section aria-label={t("journeyAria")} className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-low">
                <GradientStrip/>
                <div className="grid grid-cols-12 items-center gap-6 p-5 sm:p-8">
                    <div className="col-span-12 flex flex-col gap-4 lg:col-span-8">
                        <span className="self-start rounded-full bg-primary px-3 py-1 text-label-sm text-on-primary">
                            {t("pill", {runs: stats.totalRuns, km: totalKm})}
                        </span>
                        <h1 className="font-display text-headline-lg text-balance text-on-surface sm:text-display-sm lg:text-display-lg">
                            {passed ? t("heroTitle", {km: totalKm, place: place(passed.key)}) : t("heroTitleStart", {km: totalKm, place: place(PLACES[0].key)})}
                        </h1>
                        <div className="flex max-w-xl flex-col gap-2 rounded-md border border-outline-variant bg-surface-container-lowest p-4">
                            {next ? (
                                <>
                                    <div className="flex items-center justify-between gap-3 text-label-sm text-on-surface">
                                        <span>🏛️ Verona</span>
                                        <span className="inline-flex items-center gap-1"><MapPin className="size-3.5 text-brand-coral"/>{place(next.key)}</span>
                                    </div>
                                    <ProgressBar value={(stats.totalDistance / next.km) * 100} className="h-2.5" label={t("journeyAria")}/>
                                    <div className="flex flex-wrap items-center justify-between gap-x-3 font-mono text-mono-sm tabular-nums text-on-surface-variant">
                                        <span className="font-bold text-primary">{t("reached", {km: totalKm})}</span>
                                        <span>{t("nextGoal", {left: formatKm(next.km - stats.totalDistance), place: place(next.key)})}</span>
                                    </div>
                                </>
                            ) : (
                                <p className="text-body-md text-on-surface">{t("allReached")}</p>
                            )}
                            <p className="text-body-sm text-outline">{t("distanceNote")}</p>
                        </div>
                    </div>
                    <div className="col-span-12 grid grid-cols-2 gap-4 lg:col-span-4">
                        <article className="flex flex-col items-center justify-between gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-4 text-center">
                            <span className="self-start text-label-sm text-on-surface-variant">{t("thisMonth")}</span>
                            <Ring value={bestMonthKm ? (thisMonthKm / bestMonthKm) * 100 : 0} size={96} stroke={9} label={t("thisMonth")}>
                                <span className="font-mono text-title-md font-bold leading-none tabular-nums text-on-surface">{thisMonthKm}</span>
                                <span className="text-body-sm tabular-nums text-on-surface-variant">km</span>
                            </Ring>
                            <p className="text-body-sm text-on-surface-variant">{bestMonthKm ? t("ofBest", {km: bestMonthKm}) : t("noBest")}</p>
                        </article>
                        <article className="flex flex-col justify-between gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
                            <div className="flex items-center justify-between">
                                <span className="text-label-sm text-on-surface-variant">{t("streak")}</span>
                                <span className="text-title-md" aria-hidden>🔥</span>
                            </div>
                            <div>
                                <p className="font-mono text-mono-kpi leading-none tabular-nums text-on-surface">
                                    {stats.currentStreak} <span className="font-sans text-body-sm font-normal text-on-surface-variant">{t("weeksUnit")}</span>
                                </p>
                                <p className="mt-1.5 text-label-sm text-brand-coral">{t("record", {weeks: stats.longestStreak})}</p>
                            </div>
                            <p className="text-body-sm text-on-surface-variant">{stats.currentStreak > 0 ? t("streakActive") : t("streakIdle")}</p>
                        </article>
                    </div>
                </div>
            </section>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <Surface className="flex flex-col gap-4 p-5 sm:p-6">
                    <div>
                        <h2 className="font-display text-title-md text-on-surface">{t("kmTitle")}</h2>
                        <p className="text-body-sm text-on-surface-variant">
                            {t("kmSubtitle", {km: totalKm, runs: stats.totalRuns})} · {t("kmRange")}
                        </p>
                    </div>
                    <div className="h-56">
                        <KmBarChart data={kmData} unit={t("chartKm")}/>
                    </div>
                </Surface>
                <Surface className="flex flex-col gap-4 p-5 sm:p-6">
                    <div>
                        <h2 className="font-display text-title-md text-on-surface">{t("xpTitle")}</h2>
                        <p className="text-body-sm text-on-surface-variant">{t("xpSubtitle", {xp: totalXp, badges: unlockedBadges})}</p>
                    </div>
                    <div className="h-56">
                        {xpData.length ? (
                            <XpAreaChart data={xpData} unit={t("chartXp")}/>
                        ) : (
                            <p className="grid h-full place-items-center rounded-md bg-surface-container-low px-6 text-center text-body-md text-on-surface-variant">{t("xpEmpty")}</p>
                        )}
                    </div>
                </Surface>
            </div>

            <Surface className="flex flex-col gap-4 p-5 sm:p-6">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <h2 className="font-display text-title-md text-on-surface">{t("heatTitle", {year: isoYear})}</h2>
                        <p className="text-body-sm text-on-surface-variant">{t("heatSubtitle")}</p>
                    </div>
                    <span className="font-mono text-mono-sm tabular-nums text-primary">{t("heatCount", {active: activeWeeks, total: stats.streakWeeks.length})}</span>
                </div>
                <ol className="grid grid-cols-[repeat(14,minmax(0,1fr))] gap-1.5 md:grid-cols-[repeat(27,minmax(0,1fr))]">
                    {stats.streakWeeks.map(w => (
                        <li
                            key={w.week}
                            title={`${t("weekLabel", {week: w.week})} · ${w.active ? t("activeWeek") : t("rest")}`}
                            aria-label={`${t("weekLabel", {week: w.week})}: ${w.active ? t("activeWeek") : t("rest")}`}
                            className={cn(
                                "h-5 rounded-sm",
                                w.active ? "bg-primary" : w.week > isoWeek ? "bg-surface-container" : "bg-surface-container-highest",
                                w.week === isoWeek && "ring-2 ring-brand-coral ring-offset-1 ring-offset-surface-container-lowest",
                            )}
                        />
                    ))}
                </ol>
                <div className="flex flex-wrap items-center justify-end gap-4 text-label-sm text-on-surface-variant">
                    <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-sm bg-surface-container-highest"/>{t("rest")}</span>
                    <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-sm bg-primary"/>{t("activeWeek")}</span>
                    <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-sm ring-2 ring-brand-coral"/>{t("currentWeek")}</span>
                </div>
            </Surface>
        </div>
    );
}

/** Cumulative XP by month, based on the unlock date of each badge (last 12 months at most). */
function buildXpTimeline(badges: UserBadges[], now: Date, label: (d: Date) => string): ChartPoint[] {
    const unlocked = badges.filter(b => b.unlocked && b.unlocked_at);
    if (!unlocked.length) return [];
    const key = (d: Date) => d.getFullYear() * 12 + d.getMonth();
    const byMonth = new Map<number, number>();
    for (const b of unlocked) {
        const k = key(new Date(b.unlocked_at!));
        byMonth.set(k, (byMonth.get(k) ?? 0) + (b.points ?? 0));
    }
    const first = Math.min(...byMonth.keys());
    const last = Math.max(key(now), ...byMonth.keys());
    const start = Math.max(first, last - 11);
    let running = 0;
    for (const [k, v] of byMonth) if (k < start) running += v;
    const out: ChartPoint[] = [];
    for (let k = start; k <= last; k++) {
        running += byMonth.get(k) ?? 0;
        const d = new Date(Math.floor(k / 12), k % 12, 1);
        out.push({label: `${label(d)}${d.getMonth() === 0 || k === start ? ` ${String(d.getFullYear()).slice(2)}` : ""}`, value: running});
    }
    return out;
}

function StatsSkeleton() {
    return (
        <div className="flex flex-col gap-6" aria-busy="true">
            <Skeleton className="h-12 w-72"/>
            <Skeleton className="h-72 rounded-xl"/>
            <div className="grid gap-6 lg:grid-cols-2"><Skeleton className="h-80 rounded-xl"/><Skeleton className="h-80 rounded-xl"/></div>
            <Skeleton className="h-40 rounded-xl"/>
        </div>
    );
}
