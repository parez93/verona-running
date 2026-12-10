"use client";

import {useMemo, useState} from "react";
import Link from "next/link";
import {useLocale, useTranslations} from "next-intl";
import {CalendarX2, History, MapPin, UserCheck} from "lucide-react";
import type {EventCatalogItem} from "@/app/api/eventApi";
import {ROUTES} from "@/lib/kRoutes";
import {cn} from "@/lib/utils";
import {useLocalePath} from "@/hooks/useLocalePath";
import {EmptyState, GradientStrip, PageHeader} from "@/components/vr/primitives";
import SafeImg from "@/components/vr/SafeImg";
import {eventImage, eventTime} from "@/components/vr/eventFormat";

type Tab = "upcoming" | "past" | "mine";

export default function EventsBrowser({events}: { events: EventCatalogItem[] }) {
    const t = useTranslations("ui.events");
    const [tab, setTab] = useState<Tab>("upcoming");
    // Evaluated once per render on the client; good enough for upcoming/past split.
    const now = Date.now();

    const groups = useMemo(() => {
        const upcoming = events.filter(e => new Date(e.datetime).getTime() >= now);
        const past = events.filter(e => new Date(e.datetime).getTime() < now).reverse();
        const mine = [...upcoming.filter(e => e.is_registered), ...past.filter(e => e.is_registered)];
        return {upcoming, past, mine};
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [events]);

    const list = groups[tab];

    const tabs: { id: Tab; label: string }[] = [
        {id: "upcoming", label: t("upcoming", {count: groups.upcoming.length})},
        {id: "past", label: t("past", {count: groups.past.length})},
        {id: "mine", label: t("mine", {count: groups.mine.length})},
    ];

    return (
        <div className="animate-surface-enter">
            <PageHeader
                title={t("title")}
                description={t("subtitle")}
                actions={
                    <div role="tablist" aria-label={t("filter")} className="inline-flex max-w-full overflow-x-auto rounded-md border border-outline-variant bg-surface-container p-1">
                        {tabs.map(tb => (
                            <button
                                key={tb.id}
                                role="tab"
                                type="button"
                                aria-selected={tab === tb.id}
                                onClick={() => setTab(tb.id)}
                                className={cn(
                                    "min-h-11 shrink-0 whitespace-nowrap rounded-sm px-4 text-label-sm transition",
                                    tab === tb.id ? "bg-surface-container-lowest text-on-surface shadow-sm" : "text-on-surface-variant hover:text-on-surface",
                                )}
                            >
                                {tb.label}
                            </button>
                        ))}
                    </div>
                }
            />

            {list.length === 0 ? (
                <EmptyForTab tab={tab} onSwitch={setTab}/>
            ) : (
                <section aria-label={t("title")} className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {list.map((e, i) => <RunCard key={e.id} event={e} now={now} highlight={tab === "upcoming" && i === 0}/>)}
                </section>
            )}
        </div>
    );
}

function EmptyForTab({tab, onSwitch}: { tab: Tab; onSwitch: (t: Tab) => void }) {
    const t = useTranslations("ui.events");
    const btn = "inline-flex min-h-11 items-center rounded-md border border-outline-variant bg-surface-container-low px-5 text-label-lg text-primary hover:bg-surface-container";
    if (tab === "upcoming") {
        return <EmptyState Icon={CalendarX2} title={t("emptyUpcomingTitle")} description={t("emptyUpcomingText")}
                           action={<button className={btn} onClick={() => onSwitch("past")}>{t("emptyUpcomingCta")}</button>}/>;
    }
    if (tab === "past") {
        return <EmptyState Icon={History} title={t("emptyPastTitle")} description={t("emptyPastText")}/>;
    }
    return <EmptyState Icon={UserCheck} title={t("emptyMineTitle")} description={t("emptyMineText")}
                       action={<button className={btn} onClick={() => onSwitch("upcoming")}>{t("emptyMineCta")}</button>}/>;
}

function RunCard({event, now, highlight}: { event: EventCatalogItem; now: number; highlight: boolean }) {
    const t = useTranslations("ui.events");
    const locale = useLocale();
    const {href} = useLocalePath();
    const past = new Date(event.datetime).getTime() < now;
    const img = eventImage(event.img, event.id);
    const d = new Date(event.datetime);
    const dateLabel = `${d.toLocaleDateString(locale, {weekday: "short", day: "numeric", month: "short"})} · ${eventTime(event.datetime, locale)}`;

    const status = past
        ? event.is_registered
            ? <span className="rounded-full bg-tertiary px-3 py-1 text-label-sm text-on-tertiary">{t("completed")}</span>
            : <span className="rounded-full bg-surface-container-highest px-3 py-1 text-label-sm text-on-surface-variant">{t("ended")}</span>
        : event.is_registered
            ? <span className="rounded-full bg-tertiary px-3 py-1 text-label-sm text-on-tertiary">{t("registered")}</span>
            : <span className="rounded-full bg-primary px-3 py-1 text-label-sm text-on-primary">{t("open")}</span>;

    return (
        <Link
            href={href(`${ROUTES.event()}/${event.id}`)}
            className={cn(
                "group flex flex-col overflow-hidden rounded-xl border border-outline-variant transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-primary",
                past ? "bg-surface-container-low" : "bg-surface-container-lowest",
            )}
        >
            {highlight && <GradientStrip/>}
            <div className={cn("relative w-full overflow-hidden bg-gradient-to-br from-primary to-brand-violet", past ? "h-[160px]" : "h-[180px]")}>
                {img && (
                    <SafeImg src={img} alt="" loading="lazy" className={cn("h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]", past && "opacity-85 grayscale-[30%]")}/>
                )}
                <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
                    {status}
                    <span className="rounded-full bg-surface-container-lowest px-3 py-1 font-mono text-mono-sm tabular-nums text-on-surface">{event.distance} km</span>
                </div>
            </div>
            <div className="flex flex-1 flex-col justify-between gap-3 p-5">
                <div>
                    <p className={cn("text-label-sm uppercase", past ? "text-on-surface-variant" : "text-primary")}>{dateLabel}</p>
                    <h2 className="mt-1 font-display text-title-md text-on-surface">{event.title}</h2>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-outline-variant pt-3 text-body-sm text-on-surface-variant">
                    <span className="inline-flex min-w-0 items-center gap-1">
                        <MapPin className="size-4 shrink-0 text-coral"/>
                        <span className="truncate">{event.location_label}</span>
                    </span>
                    <span className="shrink-0 font-mono text-mono-sm tabular-nums">
                        {past ? t("runnersShort", {count: event.registrations_count}) : t("registrantsShort", {count: event.registrations_count})}
                    </span>
                </div>
            </div>
        </Link>
    );
}
