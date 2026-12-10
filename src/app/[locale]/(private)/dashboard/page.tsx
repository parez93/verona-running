"use client";

import {ReactNode, useCallback, useEffect, useState} from "react";
import Link from "next/link";
import {useLocale, useTranslations} from "next-intl";
import {CalendarCheck2, ChevronRight, Clock, Map, MapPin, RotateCcw} from "lucide-react";
import {dashboardDataAct} from "@/app/[locale]/(private)/dashboard/actions";
import type {DashboardData} from "@/types/models/dashboard";
import type {Notification} from "@/types/models/notification";
import {ROUTES} from "@/lib/kRoutes";
import {levelProgress, TIER_LABEL} from "@/lib/gamification";
import {useLocalePath} from "@/hooks/useLocalePath";
import {Avatar, Chip, EmptyState, ErrorState, GradientStrip, ProgressBar, Ring, Skeleton, Surface} from "@/components/vr/primitives";
import {countdown, eventDateLong, eventImage, eventTime} from "@/components/vr/eventFormat";
import {notificationVisual, relativeTime} from "@/components/vr/notificationVisual";
import {RegisterButton} from "@/components/vr/RegisterButton";

type LeaderboardEntry = { id: string; name: string; surname: string; avatar: string | null; points: number; rank: number; isCurrentUser: boolean };
type Stats = { monthlyKm: { month: string; year: number; km: number }[]; currentStreak: number; longestStreak: number };
type BadgeRow = { id: number; name: string; icon: string; tier: string; points: number; unlocked: boolean; progress: number | null };

type Extra = {
    leaderboard: LeaderboardEntry[] | null;
    stats: Stats | null;
    notification: Notification | null;
    badges: BadgeRow[] | null;
};

async function getJson<T>(url: string): Promise<T | null> {
    try {
        const res = await fetch(url, {cache: "no-store"});
        if (!res.ok) return null;
        return await res.json() as T;
    } catch {
        return null;
    }
}

const rich = {b: (chunks: ReactNode) => <strong className="font-bold text-on-surface">{chunks}</strong>};

export default function DashboardPage() {
    const t = useTranslations("ui.dashboard");
    const ts = useTranslations("ui.shell");
    const locale = useLocale();
    const {href} = useLocalePath();
    const [data, setData] = useState<DashboardData | null>(null);
    const [extra, setExtra] = useState<Extra | null>(null);
    const [error, setError] = useState(false);
    const [now, setNow] = useState(() => Date.now());

    const load = useCallback(async () => {
        setError(false);
        try {
            const [d, lb, st, nt, bd] = await Promise.all([
                dashboardDataAct(),
                getJson<{ points: { alltime: LeaderboardEntry[] } }>("/api/leaderboard"),
                getJson<Stats>("/api/statistics"),
                getJson<{ data: Notification[] }>("/api/notifications?limit=1"),
                getJson<BadgeRow[]>("/api/badge"),
            ]);
            setData(d);
            setExtra({
                leaderboard: lb?.points?.alltime ?? null,
                stats: st,
                notification: nt?.data?.[0] ?? null,
                badges: Array.isArray(bd) ? bd : null,
            });
        } catch {
            setError(true);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    useEffect(() => {
        const id = setInterval(() => setNow(Date.now()), 60_000);
        return () => clearInterval(id);
    }, []);

    if (error) {
        return (
            <ErrorState
                title={t("loadError")}
                action={
                    <button onClick={load} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-surface-container px-4 text-label-lg text-on-surface hover:bg-surface-container-high">
                        <RotateCcw className="size-4"/>{t("retry")}
                    </button>
                }
            />
        );
    }

    if (!data || !extra) return <DashboardSkeleton/>;

    const {user, nextEvent, stats} = data;
    const xp = extra.badges ? extra.badges.filter(b => b.unlocked).reduce((s, b) => s + (b.points ?? 0), 0) : 0;
    const lp = levelProgress(xp);

    const thisMonthLabel = new Date().toLocaleString("it", {month: "short"});
    const thisYear = new Date().getFullYear();
    const monthKm = extra.stats?.monthlyKm?.find(m => m.month === thisMonthLabel && m.year === thisYear)?.km ?? 0;
    const bestMonth = Math.max(0, ...(extra.stats?.monthlyKm?.map(m => m.km) ?? [0]));

    const nearest = extra.badges
        ?.filter(b => !b.unlocked)
        .sort((a, b) => (b.progress ?? 0) - (a.progress ?? 0) || a.points - b.points)[0];

    return (
        <div className="grid grid-cols-12 items-start gap-6 animate-surface-enter">
            {/* Identity first on mobile, right column on desktop */}
            <div className="order-1 col-span-12 flex flex-col gap-4 lg:order-2 lg:col-span-5">
                <section aria-label={t("levelProgress")} className="flex flex-col gap-4 rounded-xl border border-outline-variant bg-surface-container-low p-6">
                    <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                            <h1 className="font-display text-headline-lg text-balance text-on-surface">{t("welcome", {name: user.name ?? ""})}</h1>
                            <div className="mt-2 flex items-baseline gap-3">
                                <span className="font-mono text-mono-kpi tabular-nums leading-none text-on-surface">
                                    {stats.eventsRun} <span className="font-sans text-body-sm font-normal text-on-surface-variant">{t("runs")}</span>
                                </span>
                                <span className="text-outline-variant" aria-hidden>·</span>
                                <span className="font-mono text-mono-kpi tabular-nums leading-none text-on-surface">
                                    {Math.round(stats.kmRun * 10) / 10} <span className="font-sans text-body-sm font-normal text-on-surface-variant">{t("kmTotal")}</span>
                                </span>
                            </div>
                        </div>
                        <Chip tone="solid" className="shrink-0">{lp.current.icon} {ts("level", {level: lp.current.level})}</Chip>
                    </div>
                    <div className="flex flex-col gap-2">
                        <div className="flex items-baseline justify-between text-label-sm">
                            <span className="text-on-surface-variant">{t("levelProgress")}</span>
                            <span className="font-mono text-title-md font-bold tabular-nums text-primary">
                                {lp.xp}{lp.next && <span className="text-body-sm font-normal text-on-surface-variant"> / {lp.next.minPoints} XP</span>}
                            </span>
                        </div>
                        <ProgressBar value={lp.percent} label={t("levelProgress")}/>
                        <p className="text-body-sm text-on-surface-variant">
                            {lp.next ? t.rich("toNext", {...rich, xp: lp.toNext, level: lp.next.level}) : t("maxLevel")}
                        </p>
                    </div>
                </section>

                <div className="grid grid-cols-2 gap-4">
                    <Surface className="flex flex-col items-center justify-between gap-3 p-4 text-center sm:p-5">
                        <span className="self-start text-label-sm text-on-surface-variant">{t("monthKm")}</span>
                        <Ring value={bestMonth > 0 ? (monthKm / bestMonth) * 100 : 0} size={104} label={t("monthKm")}>
                            <span className="font-display text-[32px] font-extrabold leading-none tabular-nums text-on-surface">{Math.round(monthKm * 10) / 10}</span>
                            <span className="mt-0.5 font-mono text-mono-sm tabular-nums text-on-surface-variant">km</span>
                        </Ring>
                        <p className="text-body-sm text-on-surface-variant">
                            {bestMonth > 0 ? t("monthBest", {km: Math.round(bestMonth * 10) / 10}) : t("monthFirst")}
                        </p>
                    </Surface>
                    <Surface className="flex flex-col justify-between gap-3 p-4 sm:p-5">
                        <div className="flex items-center justify-between">
                            <span className="text-label-sm text-on-surface-variant">{t("streak")}</span>
                            <span className="text-title-md" aria-hidden>🔥</span>
                        </div>
                        <div>
                            <p className="font-display text-display-sm font-extrabold leading-none tabular-nums text-on-surface">
                                {extra.stats?.currentStreak ?? 0}
                                <span className="ml-1 font-sans text-body-md font-semibold text-on-surface-variant">{t("weeks")}</span>
                            </p>
                            <p className="mt-2 text-label-sm text-coral">{t("streakRecord", {weeks: extra.stats?.longestStreak ?? 0})}</p>
                        </div>
                        <p className="text-body-sm text-on-surface-variant">
                            {(extra.stats?.currentStreak ?? 0) > 0
                                ? t("streakHintActive", {next: (extra.stats?.currentStreak ?? 0) + 1})
                                : t("streakHintZero")}
                        </p>
                    </Surface>
                </div>

                <Link
                    href={href(ROUTES.badge())}
                    className="flex flex-col gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-5 transition hover:bg-surface-container-low active:scale-[0.99]"
                >
                    {nearest ? (
                        <>
                            <div className="flex items-center justify-between gap-3">
                                <div className="flex min-w-0 items-center gap-3">
                                    <span className="grid size-12 shrink-0 place-items-center rounded-md bg-surface-container text-[24px]" aria-hidden>{nearest.icon}</span>
                                    <div className="min-w-0">
                                        <p className="text-label-sm uppercase text-primary">{t("nearestBadge", {tier: TIER_LABEL[nearest.tier] ?? nearest.tier})}</p>
                                        <h3 className="truncate font-display text-title-md text-on-surface">
                                            {nearest.name}
                                            <span className="ml-1.5 font-mono text-mono-sm text-on-surface-variant">{nearest.progress ?? 0}%</span>
                                        </h3>
                                    </div>
                                </div>
                                <ChevronRight className="size-5 shrink-0 text-on-surface-variant"/>
                            </div>
                            <ProgressBar value={nearest.progress ?? 0} tone="coral" className="h-2.5"/>
                        </>
                    ) : (
                        <div className="flex items-center justify-between gap-3">
                            <p className="font-display text-title-md text-on-surface">🏆 {t("allBadgesDone")}</p>
                            <ChevronRight className="size-5 text-on-surface-variant"/>
                        </div>
                    )}
                </Link>
            </div>

            <div className="order-2 col-span-12 flex flex-col gap-6 lg:order-1 lg:col-span-7">
                {nextEvent ? (
                    <NextEventCard event={nextEvent} now={now} locale={locale} onChange={load}/>
                ) : (
                    <EmptyState
                        Icon={CalendarCheck2}
                        badge={<Chip>{t("emptyChip")}</Chip>}
                        title={t("emptyTitle")}
                        description={t("emptyText")}
                        action={
                            <Link href={href(ROUTES.event())} className="inline-flex min-h-12 items-center gap-2 rounded-md bg-gradient-to-r from-primary to-brand-violet px-6 text-label-lg text-on-primary shadow-sm hover:opacity-95">
                                {t("emptyCta")}
                            </Link>
                        }
                    />
                )}

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <LeaderboardMini entries={extra.leaderboard}/>
                    <LastNotification notification={extra.notification} locale={locale}/>
                </div>
            </div>
        </div>
    );
}

function NextEventCard({event, now, locale, onChange}: {
    event: NonNullable<DashboardData["nextEvent"]>;
    now: number;
    locale: string;
    onChange: () => void;
}) {
    const t = useTranslations("ui.dashboard");
    const {href} = useLocalePath();
    const img = eventImage(event.img, event.id);
    const cd = countdown(event.datetime, locale, now);
    const registrants = event.registrants ?? [];
    const count = registrants.length;

    return (
        <article aria-label={t("nextRun")} className="flex flex-col overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest shadow-sm">
            <GradientStrip/>
            <div className="relative h-[220px] w-full overflow-hidden bg-gradient-to-br from-primary to-brand-violet sm:h-[268px]">
                {img && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={img} alt="" className="h-full w-full object-cover"/>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#100D15]/95 via-[#100D15]/45 to-[#100D15]/20"/>
                <div className="absolute inset-x-5 top-5 flex items-center justify-between gap-2">
                    {cd ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-lowest px-3 py-1.5 font-mono text-mono-sm font-bold tabular-nums text-on-surface shadow-sm">
                            <Clock className="size-4 text-primary"/>{cd}
                        </span>
                    ) : <span/>}
                    <span className="inline-flex items-center rounded-full bg-brand-coral px-3 py-1.5 text-label-sm font-bold text-white shadow-sm">
                        {event.distance} km · {t("free")}
                    </span>
                </div>
                <div className="absolute inset-x-5 bottom-5 text-white">
                    <p className="text-label-sm uppercase tracking-wide text-white/80">{eventDateLong(event.datetime, locale)}</p>
                    <h2 className="mt-1 font-display text-headline-lg text-balance">{event.title}</h2>
                </div>
            </div>
            <div className="flex flex-col gap-4 p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2 text-on-surface">
                        <MapPin className="size-5 shrink-0 text-coral"/>
                        <span className="truncate text-body-md font-semibold">{event.location_label}</span>
                    </div>
                    <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">{t("meeting", {time: eventTime(event.datetime, locale)})}</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-outline-variant pt-4">
                    <div className="flex items-center gap-3">
                        {count > 0 && (
                            <div className="flex shrink-0 -space-x-2" aria-hidden>
                                {registrants.slice(0, 3).map((r, i) => (
                                    <Avatar key={i} name={r.name} surname={r.surname} size={36} className="border-2 border-surface-container-lowest"/>
                                ))}
                                {count > 3 && (
                                    <span className="grid size-9 place-items-center rounded-full border-2 border-surface-container-lowest bg-surface-container-high font-mono text-mono-sm text-on-surface">
                                        +{count - 3}
                                    </span>
                                )}
                            </div>
                        )}
                        <span className="text-body-md tabular-nums text-on-surface-variant">
                            {event.is_registered ? t.rich("registrantsWithYou", {...rich, count}) : t.rich("registrants", {...rich, count})}
                        </span>
                    </div>
                    <RegisterButton eventId={event.id} registered={!!event.is_registered} onChange={onChange}/>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Link href={href(`${ROUTES.event()}/${event.id}`)} className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-outline-variant px-4 text-label-lg text-on-surface hover:bg-surface-container">
                        {t("details")}<ChevronRight className="size-4"/>
                    </Link>
                    {event.location_url && (
                        <a href={event.location_url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-4 text-label-lg text-primary hover:bg-primary/10">
                            <Map className="size-4"/>{t("openMap")}
                        </a>
                    )}
                </div>
            </div>
        </article>
    );
}

function LeaderboardMini({entries}: { entries: LeaderboardEntry[] | null }) {
    const t = useTranslations("ui.dashboard");
    const {href} = useLocalePath();
    const list = entries ?? [];
    const meIdx = list.findIndex(e => e.isCurrentUser);
    const start = Math.max(0, Math.min(meIdx - 1, list.length - 3));
    const rows = meIdx >= 0 ? list.slice(start, start + 3) : list.slice(0, 3);

    return (
        <Surface className="flex flex-col gap-2 p-5">
            <div className="flex items-center justify-between">
                <h3 className="font-display text-title-md text-on-surface">{t("leaderboard")}</h3>
                <Link href={href(ROUTES.leaderboard())} className="inline-flex min-h-11 items-center text-label-sm text-primary hover:underline">{t("seeAll")}</Link>
            </div>
            <div className="flex flex-col gap-1">
                {rows.map(e => (
                    <div
                        key={e.id}
                        className={e.isCurrentUser
                            ? "flex items-center justify-between rounded-sm border border-primary/40 bg-surface-container px-3 py-2 text-label-sm text-on-surface"
                            : "flex items-center justify-between px-3 py-1.5 text-body-sm text-on-surface-variant"}
                    >
                        <div className="flex min-w-0 items-center gap-2">
                            <span className={`w-8 font-mono text-mono-sm tabular-nums ${e.isCurrentUser ? "font-bold text-primary" : ""}`}>#{e.rank}</span>
                            <span className={`truncate ${e.isCurrentUser ? "font-bold" : ""}`}>{e.name} {e.surname}.{e.isCurrentUser && ` ${t("you")}`}</span>
                        </div>
                        <span className={`font-mono text-mono-sm tabular-nums ${e.isCurrentUser ? "font-bold text-primary" : ""}`}>{e.points} XP</span>
                    </div>
                ))}
            </div>
        </Surface>
    );
}

function LastNotification({notification, locale}: { notification: Notification | null; locale: string }) {
    const t = useTranslations("ui.dashboard");
    const {href} = useLocalePath();
    const visual = notificationVisual(notification?.type);
    return (
        <Surface tone="low" className="flex flex-col justify-between gap-3 p-5">
            {notification ? (
                <div className="flex items-start gap-3">
                    <span className={`relative grid size-10 shrink-0 place-items-center rounded-full ${visual.tone}`} aria-hidden>
                        {notification.icon ? <span className="text-[18px]">{notification.icon}</span> : <visual.Icon className="size-5"/>}
                        {!notification.isRead && <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-brand-coral"/>}
                    </span>
                    <div className="flex min-w-0 flex-col gap-1">
                        <span className="text-label-sm uppercase text-primary">{t("lastNotification", {when: relativeTime(notification.createdAt, locale)})}</span>
                        <h3 className="text-label-lg text-on-surface">{notification.title}</h3>
                        <p className="line-clamp-2 text-body-sm text-on-surface-variant">{notification.message}</p>
                    </div>
                </div>
            ) : (
                <p className="text-body-md text-on-surface-variant">{t("noNotification")}</p>
            )}
            <Link href={href(ROUTES.notification())} className="inline-flex min-h-11 items-center self-end text-label-sm text-primary hover:underline">
                {t("allNotifications")}
            </Link>
        </Surface>
    );
}

function DashboardSkeleton() {
    return (
        <div className="grid grid-cols-12 gap-6" aria-busy="true">
            <div className="col-span-12 flex flex-col gap-4 lg:order-2 lg:col-span-5">
                <Skeleton className="h-48 rounded-xl"/>
                <div className="grid grid-cols-2 gap-4"><Skeleton className="h-52 rounded-xl"/><Skeleton className="h-52 rounded-xl"/></div>
                <Skeleton className="h-24 rounded-xl"/>
            </div>
            <div className="col-span-12 flex flex-col gap-6 lg:order-1 lg:col-span-7">
                <Skeleton className="h-[440px] rounded-xl"/>
                <div className="grid gap-4 md:grid-cols-2"><Skeleton className="h-40 rounded-xl"/><Skeleton className="h-40 rounded-xl"/></div>
            </div>
        </div>
    );
}
