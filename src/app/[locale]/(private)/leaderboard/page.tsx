'use client';

import {useCallback, useEffect, useState} from "react";
import Link from "next/link";
import {useLocale, useTranslations} from "next-intl";
import {ArrowRight, Crown, Footprints, Info, RotateCcw, Star, Trophy} from "lucide-react";
import {Avatar, EmptyState, ErrorState, GradientStrip, Skeleton, Surface} from "@/components/vr/primitives";
import {formatKm, getJson} from "@/components/vr/progress/progressData";
import {ROUTES} from "@/lib/kRoutes";
import {useLocalePath} from "@/hooks/useLocalePath";
import {cn} from "@/lib/utils";
import type {LeaderboardData} from "@/types/models/leaderboard";

type Metric = "points" | "runs";
type Period = "month" | "year" | "alltime";
type Entry = LeaderboardData["points"]["alltime"][number];
type Row = Entry & { xp: number; badgeCount: number; runs: number; km: number };

export default function LeaderboardPage() {
    const t = useTranslations("uiProgress.leaderboard");
    const tc = useTranslations("uiProgress.common");
    const locale = useLocale();
    const {href} = useLocalePath();
    const [data, setData] = useState<LeaderboardData | null>(null);
    const [error, setError] = useState(false);
    const [metric, setMetric] = useState<Metric>("points");
    const [period, setPeriod] = useState<Period>("month");

    const load = useCallback(async () => {
        setError(false);
        try {
            setData(await getJson<LeaderboardData>("/api/leaderboard"));
        } catch {
            setError(true);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const header = (
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-1.5">
                <h1 className="font-display text-headline-lg text-balance text-on-surface sm:text-display-sm">{t("title")}</h1>
                <p className="max-w-2xl text-body-md text-pretty text-on-surface-variant">{t("subtitle")}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
                <div role="tablist" aria-label={t("metricAria")} className="inline-flex rounded-md border border-outline-variant bg-surface-container p-1">
                    {([["points", Star], ["runs", Footprints]] as const).map(([m, Icon]) => (
                        <button
                            key={m}
                            type="button"
                            role="tab"
                            aria-selected={metric === m}
                            onClick={() => setMetric(m)}
                            className={cn(
                                "inline-flex min-h-11 items-center gap-1.5 rounded-sm px-4 text-label-lg transition-colors",
                                metric === m ? "bg-surface-container-lowest text-on-surface shadow-sm" : "text-on-surface-variant hover:text-on-surface",
                            )}
                        >
                            <Icon className="size-4" aria-hidden/>{t(m)}
                        </button>
                    ))}
                </div>
                {metric === "runs" && (
                    <div role="tablist" aria-label={t("periodAria")} className="inline-flex items-center gap-2">
                        {(["month", "year", "alltime"] as const).map(p => (
                            <button
                                key={p}
                                type="button"
                                role="tab"
                                aria-selected={period === p}
                                onClick={() => setPeriod(p)}
                                className={cn(
                                    "inline-flex min-h-11 items-center rounded-full px-4 text-label-lg transition-colors",
                                    period === p
                                        ? "bg-primary text-on-primary"
                                        : "border border-outline-variant bg-surface-container-low text-on-surface-variant hover:bg-surface-container",
                                )}
                            >
                                {t(p)}
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );

    if (error) {
        return (
            <div className="flex flex-col gap-6">
                {header}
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

    if (!data) {
        return (
            <div className="flex flex-col gap-6" aria-busy="true">
                {header}
                <Surface tone="low" className="grid grid-cols-3 items-end gap-4 p-6 sm:p-8">
                    <Skeleton className="h-44"/><Skeleton className="h-52"/><Skeleton className="h-40"/>
                </Surface>
                <Surface className="flex flex-col gap-3 p-5">
                    {Array.from({length: 4}).map((_, i) => <Skeleton key={i} className="h-12"/>)}
                </Surface>
            </div>
        );
    }

    // XP has no timestamp, so the points ranking is always all-time; enrich each row with the other metric.
    const pointsById = new Map(data.points.alltime.map(e => [e.id, e]));
    const runsById = new Map(data.runs.alltime.map(e => [e.id, e]));
    const source = metric === "points" ? data.points.alltime : data.runs[period];
    const rows: Row[] = source.map(e => {
        const p = pointsById.get(e.id);
        const r = metric === "points" ? runsById.get(e.id) : e;
        return {...e, xp: p?.points ?? 0, badgeCount: p?.badges ?? 0, runs: r?.totalRuns ?? 0, km: formatKm(r?.totalDistance ?? 0)};
    });

    const now = new Date();
    const monthName = now.toLocaleDateString(locale, {month: "long", year: "numeric"});
    const caption = metric === "points" || period === "alltime"
        ? t("captionAll")
        : period === "year" ? t("captionYear", {year: now.getFullYear()}) : t("captionMonth", {month: monthName.charAt(0).toUpperCase() + monthName.slice(1)});

    const value = (r: Row) => (metric === "points" ? t("xp", {xp: r.xp}) : t("runsValue", {runs: r.runs}));
    const me = rows.find(r => r.isCurrentUser);
    const podium = [rows[1], rows[0], rows[2]];

    return (
        <div className="flex flex-col gap-6 animate-surface-enter">
            {header}

            {metric === "points" && (
                <p className="flex items-start gap-2 text-body-sm text-on-surface-variant">
                    <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden/>{t("pointsNote")}
                </p>
            )}

            {rows.length === 0 ? (
                <EmptyState
                    Icon={Trophy}
                    title={t("emptyTitle")}
                    description={t("emptyText")}
                    action={
                        <Link href={href(ROUTES.event())} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-gradient-to-r from-primary to-brand-violet px-5 text-label-lg text-on-primary">
                            {t("emptyCta")}<ArrowRight className="size-4"/>
                        </Link>
                    }
                />
            ) : (
                <>
                    <section aria-label={t("podium")} className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-low">
                        <GradientStrip/>
                        <div className="p-4 sm:p-8">
                            <div className="mb-4 flex items-center justify-between gap-3">
                                <span className="text-label-sm uppercase tracking-wider text-primary">{t("podium")}</span>
                                <span className="text-label-sm text-on-surface-variant">{caption}</span>
                            </div>
                            <div className="mx-auto grid max-w-4xl grid-cols-3 items-end gap-2 sm:gap-6">
                                {podium.map((r, i) => r ? (
                                    <PodiumCard key={r.id} row={r} value={value(r)} place={t("place", {rank: r.rank})} you={t("you")}
                                                detail={t("runsKm", {runs: r.runs, km: r.km})} badges={t("badges", {count: r.badgeCount})}/>
                                ) : <div key={`empty-${i}`}/>)}
                            </div>
                        </div>
                    </section>

                    {rows.length > 3 && (
                        <section aria-label={t("listAria")} className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest">
                            <div className="hidden grid-cols-12 gap-4 border-b border-outline-variant bg-surface-container-low px-6 py-3 text-label-sm text-on-surface-variant md:grid">
                                <span className="col-span-1">{t("colPos")}</span>
                                <span className="col-span-5">{t("colRunner")}</span>
                                <span className="col-span-2 text-right">{t("colBadges")}</span>
                                <span className="col-span-2 text-right">{t("colRuns")}</span>
                                <span className="col-span-2 text-right">{metric === "points" ? t("colXp") : t("colRunsMetric")}</span>
                            </div>
                            <ul className="divide-y divide-outline-variant">
                                {rows.slice(3).map(r => (
                                    <li key={r.id}>
                                        <RankRow row={r} value={value(r)} you={t("you")} detail={t("runsKm", {runs: r.runs, km: r.km})} badges={t("badges", {count: r.badgeCount})}/>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                </>
            )}

            {me && me.rank > 3 && (
                <div className="sticky bottom-20 z-20 lg:bottom-4">
                    <div className="rounded-md border-2 border-primary bg-surface-container-lowest shadow-lg">
                        <RankRow row={me} value={value(me)} you={t("you")} detail={t("runsKm", {runs: me.runs, km: me.km})} badges={t("badges", {count: me.badgeCount})} sticky/>
                    </div>
                </div>
            )}
            {!me && rows.length > 0 && (
                <p className="rounded-md border border-dashed border-outline-variant px-4 py-3 text-center text-body-sm text-on-surface-variant">{t("notRanked")}</p>
            )}
        </div>
    );
}

function PodiumCard({row, value, place, you, detail, badges}: { row: Row; value: string; place: string; you: string; detail: string; badges: string }) {
    const first = row.rank === 1;
    return (
        <div
            className={cn(
                "flex min-w-0 flex-col items-center gap-2 rounded-xl bg-surface-container-lowest text-center sm:gap-3",
                first ? "border-2 border-primary px-2 py-5 sm:p-6" : "border border-outline-variant px-2 py-4 sm:p-5",
                row.isCurrentUser && !first && "border-primary/60",
            )}
        >
            <span
                className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-mono-sm font-bold whitespace-nowrap",
                    first ? "bg-primary text-on-primary" : "bg-surface-container text-on-surface",
                )}
            >
                {first && <Crown className="size-3.5" aria-hidden/>}{place}
            </span>
            <Avatar name={row.name} surname={row.surname} src={row.avatar} size={first ? 64 : 48}
                    className={cn(first && "ring-2 ring-primary ring-offset-2 ring-offset-surface-container-lowest")}/>
            <div className="min-w-0 max-w-full">
                <p className="truncate font-display text-label-lg text-on-surface sm:text-title-md">
                    {row.name} {row.surname}.{row.isCurrentUser && <span className="text-primary"> {you}</span>}
                </p>
                <p className="hidden text-body-sm tabular-nums text-on-surface-variant sm:block">{detail}</p>
            </div>
            <div className="flex flex-col items-center gap-1.5 sm:flex-row sm:gap-2">
                <span className="font-mono text-label-lg font-bold tabular-nums text-primary sm:text-title-md">{value}</span>
                <span className="hidden rounded-full bg-surface-container px-2 py-0.5 text-label-sm tabular-nums text-on-surface-variant sm:inline">{badges}</span>
            </div>
        </div>
    );
}

function RankRow({row, value, you, detail, badges, sticky}: { row: Row; value: string; you: string; detail: string; badges: string; sticky?: boolean }) {
    return (
        <div
            className={cn(
                "grid grid-cols-[2.5rem_1fr_auto] items-center gap-3 px-4 py-3 md:grid-cols-12 md:gap-4 md:px-6",
                row.isCurrentUser && !sticky && "bg-primary/5",
            )}
        >
            <span className={cn("font-mono tabular-nums md:col-span-1", row.isCurrentUser ? "text-title-md font-bold text-primary" : "text-mono-sm text-on-surface-variant")}>
                #{row.rank}
            </span>
            <div className="flex min-w-0 items-center gap-3 md:col-span-5">
                <Avatar name={row.name} surname={row.surname} src={row.avatar} size={40} className={cn(row.isCurrentUser && "ring-2 ring-primary")}/>
                <div className="min-w-0">
                    <p className="truncate text-label-lg text-on-surface">
                        {row.name} {row.surname}.{row.isCurrentUser && <span className="text-primary"> {you}</span>}
                    </p>
                    <p className="truncate text-body-sm tabular-nums text-on-surface-variant md:hidden">{detail} · {badges}</p>
                </div>
            </div>
            <span className="hidden text-right font-mono text-mono-sm tabular-nums text-on-surface-variant md:col-span-2 md:block">{badges}</span>
            <span className="hidden text-right font-mono text-mono-sm tabular-nums text-on-surface-variant md:col-span-2 md:block">{detail}</span>
            <span className={cn("text-right font-mono tabular-nums md:col-span-2", row.isCurrentUser ? "text-title-md font-bold text-primary" : "text-mono-sm text-on-surface")}>
                {value}
            </span>
        </div>
    );
}
