"use client";

import {ReactNode, useCallback, useEffect, useMemo, useState} from "react";
import Link from "next/link";
import {useLocale, useTranslations} from "next-intl";
import {ArrowRight, BellOff, CheckCheck, MailCheck, SearchX} from "lucide-react";
import {toast} from "sonner";
import type {Notification} from "@/types/models/notification";
import {cn} from "@/lib/utils";
import {ROUTES} from "@/lib/kRoutes";
import {useLocalePath} from "@/hooks/useLocalePath";
import {Button} from "@/components/ui/button";
import {EmptyState, ErrorState, PageHeader, Skeleton, Surface} from "@/components/vr/primitives";
import {NOTIFICATIONS_CHANGED, notificationVisual, relativeTime} from "@/components/vr/notificationVisual";

const KNOWN_TYPES = ["event", "badge", "achievement", "challenge", "leaderboard", "software"] as const;
type TypeKey = typeof KNOWN_TYPES[number] | "other";

const TYPE_DOT: Record<TypeKey, string> = {
    event: "bg-primary",
    badge: "bg-coral",
    achievement: "bg-brand-coral",
    challenge: "bg-tertiary",
    leaderboard: "bg-brand-violet",
    software: "bg-outline",
    other: "bg-outline-variant",
};

type GroupKey = "groupToday" | "groupYesterday" | "groupWeek" | "groupEarlier";
const GROUP_ORDER: GroupKey[] = ["groupToday", "groupYesterday", "groupWeek", "groupEarlier"];

function typeKey(type?: string): TypeKey {
    return (KNOWN_TYPES as readonly string[]).includes(type ?? "") ? type as TypeKey : "other";
}

function groupOf(iso: string): GroupKey {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const day = 86400000;
    const time = new Date(iso).getTime();
    if (time >= start.getTime()) return "groupToday";
    if (time >= start.getTime() - day) return "groupYesterday";
    if (time >= start.getTime() - 6 * day) return "groupWeek";
    return "groupEarlier";
}

export function NotificationsCenter() {
    const t = useTranslations("uiPersonal.notifications");
    const locale = useLocale();
    const {href} = useLocalePath();
    const [items, setItems] = useState<Notification[] | null>(null);
    const [error, setError] = useState(false);
    const [filter, setFilter] = useState<"all" | "unread">("all");
    const [type, setType] = useState<TypeKey | null>(null);
    const [markingAll, setMarkingAll] = useState(false);

    const load = useCallback(async () => {
        setError(false);
        try {
            const res = await fetch("/api/notifications?limit=100", {cache: "no-store"});
            const json = await res.json();
            if (!res.ok || !Array.isArray(json?.data)) throw new Error(json?.error ?? "load failed");
            setItems(json.data);
        } catch {
            setError(true);
        }
    }, []);

    useEffect(() => {
        load();
        const onChange = () => load();
        window.addEventListener(NOTIFICATIONS_CHANGED, onChange);
        return () => window.removeEventListener(NOTIFICATIONS_CHANGED, onChange);
    }, [load]);

    const markRead = async (n: Notification) => {
        if (n.isRead) return;
        setItems(prev => prev?.map(x => x.id === n.id ? {...x, isRead: true} : x) ?? prev);
        try {
            const res = await fetch(`/api/notifications/${n.id}`, {method: "PATCH", headers: {"Content-Type": "application/json"}, body: "{}"});
            if (!res.ok) throw new Error();
            window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED));
        } catch {
            setItems(prev => prev?.map(x => x.id === n.id ? {...x, isRead: false} : x) ?? prev);
            toast.error(t("markError"));
        }
    };

    const markAll = async () => {
        setMarkingAll(true);
        try {
            const res = await fetch("/api/notifications", {method: "PATCH"});
            if (!res.ok) throw new Error();
            setItems(prev => prev?.map(n => ({...n, isRead: true})) ?? prev);
            window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED));
            toast.success(t("markAllSuccess"));
        } catch {
            toast.error(t("markError"));
        } finally {
            setMarkingAll(false);
        }
    };

    const unread = items?.filter(n => !n.isRead).length ?? 0;

    const presentTypes = useMemo(() => {
        const set = new Set((items ?? []).map(n => typeKey(n.type)));
        return ([...KNOWN_TYPES, "other"] as TypeKey[]).filter(k => set.has(k));
    }, [items]);

    const groups = useMemo(() => {
        const map = new Map<GroupKey, Notification[]>();
        for (const n of items ?? []) {
            if (filter === "unread" && n.isRead) continue;
            if (type && typeKey(n.type) !== type) continue;
            const g = groupOf(n.createdAt);
            map.set(g, [...(map.get(g) ?? []), n]);
        }
        return GROUP_ORDER.filter(g => map.has(g)).map(g => ({key: g, items: map.get(g)!}));
    }, [items, filter, type]);

    const resetFilters = () => {
        setFilter("all");
        setType(null);
    };

    return (
        <div className="mx-auto w-full max-w-4xl">
            <PageHeader
                eyebrow={t("eyebrow")}
                title={t("title")}
                description={items ? t("summary", {count: unread}) : t("description")}
                actions={unread > 0 && (
                    <Button variant="outline" onClick={markAll} disabled={markingAll} className="rounded-full text-primary">
                        <CheckCheck className="size-4"/>{t("markAll")}
                    </Button>
                )}
            />

            {error ? (
                <ErrorState
                    title={t("errorTitle")}
                    description={t("errorDesc")}
                    action={<Button variant="outline" onClick={() => {
                        setItems(null);
                        load();
                    }}>{t("retry")}</Button>}
                />
            ) : items === null ? (
                <div className="space-y-3" aria-busy="true">
                    <Skeleton className="h-11 w-56 rounded-md"/>
                    {[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-24 w-full rounded-xl"/>)}
                </div>
            ) : items.length === 0 ? (
                <EmptyState
                    Icon={BellOff}
                    title={t("emptyTitle")}
                    description={t("emptyDesc")}
                    action={
                        <Link href={href(ROUTES.event())} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-gradient-to-r from-primary to-brand-violet px-5 text-label-lg text-on-primary shadow-sm hover:opacity-95">
                            {t("emptyCta")}<ArrowRight className="size-4"/>
                        </Link>
                    }
                />
            ) : (
                <div className="flex flex-col gap-6">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <div role="group" aria-label={t("filterAria")} className="inline-flex w-fit rounded-md border border-outline-variant bg-surface-container p-1">
                            {(["all", "unread"] as const).map(f => (
                                <button
                                    key={f}
                                    type="button"
                                    aria-pressed={filter === f}
                                    onClick={() => setFilter(f)}
                                    className={cn(
                                        "inline-flex min-h-10 items-center gap-2 rounded-sm px-4 text-label-sm transition-colors",
                                        filter === f ? "bg-surface-container-lowest text-on-surface shadow-sm" : "text-on-surface-variant hover:text-on-surface",
                                    )}
                                >
                                    {t(f)}
                                    <span className={cn(
                                        "min-w-5 rounded-full px-1.5 text-center font-mono text-mono-sm tabular-nums",
                                        f === "unread" && unread > 0 ? "bg-brand-coral text-white" : "bg-surface-container-high text-on-surface-variant",
                                    )}>
                                        {f === "all" ? items.length : unread}
                                    </span>
                                </button>
                            ))}
                        </div>
                        {presentTypes.length > 1 && (
                            <div role="group" aria-label={t("typesAria")} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:flex-wrap lg:justify-end lg:overflow-visible lg:pb-0">
                                <TypeChip active={type === null} onClick={() => setType(null)}>{t("allTypes")}</TypeChip>
                                {presentTypes.map(k => (
                                    <TypeChip key={k} active={type === k} onClick={() => setType(type === k ? null : k)}>
                                        <span className={cn("size-2.5 rounded-full", TYPE_DOT[k])}/>
                                        {t(`types.${k}`)}
                                    </TypeChip>
                                ))}
                            </div>
                        )}
                    </div>

                    {groups.length === 0 ? (
                        filter === "unread" && !type ? (
                            <EmptyState
                                Icon={MailCheck}
                                title={t("emptyUnreadTitle")}
                                description={t("emptyUnreadDesc")}
                                action={<Button variant="outline" onClick={resetFilters}>{t("showAll")}</Button>}
                            />
                        ) : (
                            <EmptyState
                                Icon={SearchX}
                                title={t("emptyFilteredTitle")}
                                description={t("emptyFilteredDesc")}
                                action={<Button variant="outline" onClick={resetFilters}>{t("showAll")}</Button>}
                            />
                        )
                    ) : groups.map(g => (
                        <section key={g.key} aria-label={t(g.key)} className="flex flex-col gap-3">
                            <h2 className="px-1 text-label-sm uppercase tracking-wider text-on-surface-variant">{t(g.key)}</h2>
                            <ul className="flex flex-col gap-3">
                                {g.items.map(n => (
                                    <NotificationRow
                                        key={n.id}
                                        n={n}
                                        locale={locale}
                                        typeLabel={t(`types.${typeKey(n.type)}`)}
                                        onRead={() => markRead(n)}
                                        labels={{open: t("open"), mark: t("markRead"), unread: t("unreadDot")}}
                                    />
                                ))}
                            </ul>
                        </section>
                    ))}
                </div>
            )}
        </div>
    );
}

function TypeChip({active, onClick, children}: { active: boolean; onClick: () => void; children: ReactNode }) {
    return (
        <button
            type="button"
            aria-pressed={active}
            onClick={onClick}
            className={cn(
                "inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-label-sm transition-colors",
                active ? "border-primary bg-primary/10 text-primary" : "border-outline-variant bg-surface-container-low text-on-surface hover:bg-surface-container",
            )}
        >
            {children}
        </button>
    );
}

function NotificationRow({n, locale, typeLabel, onRead, labels}: {
    n: Notification;
    locale: string;
    typeLabel: string;
    onRead: () => void;
    labels: { open: string; mark: string; unread: string };
}) {
    const {Icon, tone} = notificationVisual(n.type);
    const actionClass = "inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full border border-outline-variant bg-surface-container-lowest px-4 text-label-sm text-primary hover:bg-surface-container";
    const external = !!n.actionUrl && /^https?:\/\//i.test(n.actionUrl);

    return (
        <li>
            <Surface
                tone={n.isRead ? "lowest" : "low"}
                className={cn(
                    "flex flex-col gap-3 p-4 transition-colors sm:flex-row sm:items-center sm:gap-4 sm:px-5",
                    !n.isRead && "border-primary/60 ring-1 ring-primary/40",
                )}
            >
                <div className="flex min-w-0 flex-1 items-start gap-4">
                    <span className={cn("grid size-11 shrink-0 place-items-center rounded-full", tone)}>
                        <Icon className="size-5"/>
                    </span>
                    <div className="min-w-0 flex-1 space-y-0.5">
                        <p className="flex flex-wrap items-center gap-x-2 text-body-sm text-on-surface-variant">
                            <span className="text-label-sm">{typeLabel}</span>
                            <span aria-hidden="true">·</span>
                            <time dateTime={n.createdAt} className="font-mono text-mono-sm">{relativeTime(n.createdAt, locale)}</time>
                            {!n.isRead && <span className="size-2.5 rounded-full bg-brand-coral" role="img" aria-label={labels.unread}/>}
                        </p>
                        <h3 className={cn("break-words font-display text-title-md", n.isRead ? "text-on-surface-variant" : "text-on-surface")}>{n.title}</h3>
                        <p className="whitespace-pre-line break-words text-body-md text-pretty text-on-surface-variant">{n.message}</p>
                    </div>
                </div>
                {(n.actionUrl || !n.isRead) && (
                    <div className="flex shrink-0 flex-wrap items-center gap-2 pl-15 sm:pl-0">
                        {!n.isRead && (
                            <Button variant="ghost" onClick={onRead} className="rounded-full text-label-sm" aria-label={`${labels.mark}: ${n.title}`}>
                                <CheckCheck className="size-4"/>{labels.mark}
                            </Button>
                        )}
                        {n.actionUrl && (external ? (
                            <a href={n.actionUrl} onClick={onRead} className={actionClass}>{labels.open}<ArrowRight className="size-4"/></a>
                        ) : (
                            <Link href={n.actionUrl} onClick={onRead} className={actionClass}>{labels.open}<ArrowRight className="size-4"/></Link>
                        ))}
                    </div>
                )}
            </Surface>
        </li>
    );
}
