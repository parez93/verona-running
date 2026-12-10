"use client";

import {useEffect, useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {useLocale, useTranslations} from "next-intl";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import {ArrowLeft, Clock, Map, Route} from "lucide-react";
import type {EventDetailData} from "@/app/api/eventApi";
import {ROUTES} from "@/lib/kRoutes";
import {useLocalePath} from "@/hooks/useLocalePath";
import {Avatar, GradientStrip, Surface} from "@/components/vr/primitives";
import SafeImg from "@/components/vr/SafeImg";
import {countdown, eventDateLong, eventImage, eventTime, isPast} from "@/components/vr/eventFormat";
import {RegisterButton} from "@/components/vr/RegisterButton";

const VISIBLE_RUNNERS = 10;

export default function EventDetailView({event}: { event: EventDetailData }) {
    const t = useTranslations("ui.eventDetail");
    const td = useTranslations("ui.dashboard");
    const locale = useLocale();
    const router = useRouter();
    const {href} = useLocalePath();
    const [now, setNow] = useState<number | null>(null);

    useEffect(() => {
        setNow(Date.now());
        const id = setInterval(() => setNow(Date.now()), 60_000);
        return () => clearInterval(id);
    }, []);

    const img = eventImage(event.img, event.id);
    const past = isPast(event.datetime);
    const cd = now ? countdown(event.datetime, locale, now) : null;
    const d = new Date(event.datetime);
    // Current user first, so "(Tu)" is always visible.
    const runners = [...event.registrants].sort((a, b) => Number(b.id === event.current_user_id) - Number(a.id === event.current_user_id));
    const hasInfo = !!event.info?.trim();

    return (
        <div className="flex flex-col gap-6 animate-surface-enter">
            <Link href={href(ROUTES.event())} className="inline-flex min-h-11 w-fit items-center gap-2 rounded-md pr-3 text-label-lg text-on-surface-variant hover:text-on-surface">
                <ArrowLeft className="size-5"/>{t("back")}
            </Link>

            <div className="relative h-[240px] w-full overflow-hidden rounded-xl border border-outline-variant bg-gradient-to-br from-primary to-brand-violet shadow-sm sm:h-[300px]">
                <GradientStrip className="absolute inset-x-0 top-0 z-10"/>
                {img && (
                    <SafeImg src={img} alt="" className="h-full w-full object-cover"/>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#100D15]/95 via-[#100D15]/50 to-[#100D15]/20"/>
                <div className="absolute inset-x-5 top-5 flex items-center justify-between gap-2 sm:inset-x-6 sm:top-6">
                    {cd ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-lowest px-3 py-1.5 font-mono text-mono-sm font-bold tabular-nums text-on-surface shadow-sm">
                            <Clock className="size-4 text-primary"/>{cd}
                        </span>
                    ) : <span/>}
                    <span className="inline-flex items-center rounded-full bg-brand-coral px-3 py-1.5 text-label-sm font-bold text-white shadow-sm">
                        {event.distance} km · {td("free")}
                    </span>
                </div>
                <div className="absolute inset-x-5 bottom-5 text-white sm:inset-x-6 sm:bottom-6">
                    <p className="text-label-sm uppercase tracking-wide text-white/80">{eventDateLong(event.datetime, locale)}</p>
                    <h1 className="mt-1 font-display text-headline-lg text-balance sm:text-display-lg">{event.title}</h1>
                </div>
            </div>

            <div className="grid grid-cols-12 items-start gap-6 lg:gap-8">
                <aside className="order-1 col-span-12 flex flex-col gap-4 lg:sticky lg:top-24 lg:order-2 lg:col-span-5">
                    <Surface tone="low" className="flex flex-col gap-4 p-5 sm:p-6">
                        <div className="grid grid-cols-2 gap-3">
                            <Fact label={t("date")} value={d.toLocaleDateString(locale, {weekday: "short", day: "numeric", month: "short"})}/>
                            <Fact label={t("time")} value={eventTime(event.datetime, locale)} mono/>
                            <div className="col-span-2 rounded-md border border-outline-variant bg-surface-container-lowest p-3">
                                <span className="text-label-sm text-on-surface-variant">{t("place")}</span>
                                <p className="text-label-lg text-on-surface">{event.location_label}</p>
                            </div>
                        </div>
                        {(event.location_url || event.route_url) && (
                            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                                {event.location_url && (
                                    <a href={event.location_url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1.5 text-label-sm text-primary hover:underline">
                                        <Map className="size-4"/>{t("maps")}
                                    </a>
                                )}
                                {event.route_url && (
                                    <a href={event.route_url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1.5 text-label-sm text-primary hover:underline">
                                        <Route className="size-4"/>{t("route")}
                                    </a>
                                )}
                            </div>
                        )}
                        <div className="border-t border-outline-variant pt-4">
                            <RegisterButton
                                eventId={event.id}
                                registered={!!event.is_registered}
                                past={past}
                                fullWidth
                                onChange={() => router.refresh()}
                            />
                        </div>
                    </Surface>
                </aside>

                <div className="order-2 col-span-12 flex flex-col gap-6 lg:order-1 lg:col-span-7">
                    {hasInfo && (
                        <Surface className="flex flex-col gap-3 p-5 sm:p-8">
                            <h2 className="font-display text-headline-md text-on-surface">{t("about")}</h2>
                            <div className="markdown-content text-body-md text-on-surface-variant">
                                <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>{event.info}</ReactMarkdown>
                            </div>
                        </Surface>
                    )}

                    <Surface className="flex flex-col gap-4 p-5 sm:p-8">
                        <div className="flex items-center justify-between gap-3">
                            <h2 className="font-display text-title-md text-on-surface">{t("runners", {count: runners.length})}</h2>
                            <span className="text-label-sm text-on-surface-variant">{t("free")}</span>
                        </div>
                        {runners.length === 0 ? (
                            <p className="text-body-md text-on-surface-variant">{t("noRunners")}</p>
                        ) : (
                            <>
                                <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                    {runners.slice(0, VISIBLE_RUNNERS).map(r => {
                                        const isMe = r.id === event.current_user_id;
                                        return (
                                            <li key={r.id} className={`flex items-center gap-3 rounded-md p-2 ${isMe ? "bg-surface-container" : ""}`}>
                                                <Avatar name={r.name} surname={r.surname} src={r.avatar} size={36} className={isMe ? "ring-2 ring-primary" : undefined}/>
                                                <span className={`min-w-0 truncate text-on-surface ${isMe ? "text-label-lg" : "text-body-md"}`}>{r.name} {r.surname}</span>
                                                {isMe && <span className="ml-auto shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-label-sm text-primary">{t("you")}</span>}
                                            </li>
                                        );
                                    })}
                                </ul>
                                {runners.length > VISIBLE_RUNNERS && (
                                    <p className="text-body-sm text-on-surface-variant">{t("more", {count: runners.length - VISIBLE_RUNNERS})}</p>
                                )}
                            </>
                        )}
                    </Surface>
                </div>
            </div>
        </div>
    );
}

function Fact({label, value, mono}: { label: string; value: string; mono?: boolean }) {
    return (
        <div className="rounded-md border border-outline-variant bg-surface-container-lowest p-3">
            <span className="text-label-sm text-on-surface-variant">{label}</span>
            <p className={`font-display text-headline-sm text-on-surface ${mono ? "font-extrabold tabular-nums" : ""}`}>{value}</p>
        </div>
    );
}
