"use client";

import {useCallback, useEffect, useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {Bell, CheckCheck} from "lucide-react";
import {useTranslations} from "next-intl";
import {Popover, PopoverContent, PopoverTrigger} from "@/components/ui/popover";
import {ScrollArea} from "@/components/ui/scroll-area";
import {cn} from "@/lib/utils";
import {Notification} from "@/types/models/notification";
import {NOTIFICATIONS_CHANGED, notificationVisual, relativeTime} from "@/components/vr/notificationVisual";
import {useLocalePath} from "@/hooks/useLocalePath";
import {ROUTES} from "@/lib/kRoutes";

export function NotificationBell({initialUnread = 0, className}: { initialUnread?: number; className?: string }) {
    const t = useTranslations("ui.shell");
    const {href, locale} = useLocalePath();
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [items, setItems] = useState<Notification[] | null>(null);
    const [unread, setUnread] = useState(initialUnread);

    const load = useCallback(async () => {
        try {
            const res = await fetch("/api/notifications?limit=30", {cache: "no-store"});
            const json = await res.json();
            if (Array.isArray(json?.data)) {
                setItems(json.data);
                setUnread(json.data.filter((n: Notification) => !n.isRead).length);
            }
        } catch {
            setItems(prev => prev ?? []);
        }
    }, []);

    useEffect(() => {
        load();
        const onChange = () => load();
        window.addEventListener(NOTIFICATIONS_CHANGED, onChange);
        return () => window.removeEventListener(NOTIFICATIONS_CHANGED, onChange);
    }, [load]);

    const markAll = async () => {
        await fetch("/api/notifications", {method: "PATCH"});
        setItems(prev => prev?.map(n => ({...n, isRead: true})) ?? prev);
        setUnread(0);
        window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED));
    };

    const openItem = async (n: Notification) => {
        if (!n.isRead) {
            await fetch(`/api/notifications/${n.id}`, {method: "PATCH", headers: {"Content-Type": "application/json"}, body: "{}"});
            setItems(prev => prev?.map(x => x.id === n.id ? {...x, isRead: true} : x) ?? prev);
            setUnread(u => Math.max(0, u - 1));
        }
        if (n.actionUrl) {
            setOpen(false);
            router.push(n.actionUrl);
        }
    };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <button
                    type="button"
                    aria-label={t("notificationsAria", {count: unread})}
                    className={cn("relative grid size-11 place-items-center rounded-full bg-surface-container-low text-on-surface transition hover:bg-surface-container-high focus-visible:outline-2 focus-visible:outline-primary", className)}
                >
                    <Bell className="size-5"/>
                    {unread > 0 && (
                        <span className="absolute -right-0.5 -top-0.5 grid min-w-5 h-5 place-items-center rounded-full bg-brand-coral px-1 text-[11px] font-bold text-white ring-2 ring-surface">
                            {unread > 9 ? "9+" : unread}
                        </span>
                    )}
                </button>
            </PopoverTrigger>
            <PopoverContent align="end" sideOffset={10} className="w-[min(92vw,400px)] rounded-xl border-outline-variant bg-surface-container-lowest p-0 shadow-xl">
                <div className="flex items-center justify-between border-b border-outline-variant px-5 py-4">
                    <div>
                        <p className="font-display text-title-md text-on-surface">{t("notifications")}</p>
                        <p className="text-body-sm text-on-surface-variant">{t("unreadCount", {count: unread})}</p>
                    </div>
                    {unread > 0 && (
                        <button onClick={markAll} className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 text-label-sm text-primary hover:bg-primary/10">
                            <CheckCheck className="size-4"/>{t("markAllRead")}
                        </button>
                    )}
                </div>
                {items === null ? (
                    <div className="space-y-3 p-4">{[0, 1, 2].map(i => <div key={i} className="h-14 animate-pulse rounded-md bg-surface-container"/>)}</div>
                ) : items.length === 0 ? (
                    <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
                        <Bell className="size-10 text-outline"/>
                        <p className="text-body-md text-on-surface-variant">{t("noNotifications")}</p>
                    </div>
                ) : (
                    <ScrollArea className="max-h-[420px]">
                        <ul className="p-2">
                            {items.slice(0, 8).map(n => {
                                const {Icon, tone} = notificationVisual(n.type);
                                return (
                                    <li key={n.id}>
                                        <button onClick={() => openItem(n)} className={cn("flex w-full gap-3 rounded-md p-3 text-left transition hover:bg-surface-container", !n.isRead && "bg-primary/5")}>
                                            <span className={cn("grid size-10 shrink-0 place-items-center rounded-full", tone)}><Icon className="size-5"/></span>
                                            <span className="min-w-0 flex-1">
                                                <span className="flex items-start justify-between gap-2">
                                                    <span className={cn("line-clamp-1 text-label-lg", n.isRead ? "text-on-surface-variant" : "text-on-surface")}>{n.title}</span>
                                                    {!n.isRead && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-brand-coral"/>}
                                                </span>
                                                <span className="line-clamp-2 text-body-sm text-on-surface-variant">{n.message}</span>
                                                <span className="font-mono text-mono-sm text-outline">{relativeTime(n.createdAt, locale)}</span>
                                            </span>
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </ScrollArea>
                )}
                <div className="border-t border-outline-variant p-2">
                    <Link href={href(ROUTES.notification())} onClick={() => setOpen(false)} className="flex min-h-11 items-center justify-center rounded-md text-label-lg text-primary hover:bg-primary/10">
                        {t("seeAll")}
                    </Link>
                </div>
            </PopoverContent>
        </Popover>
    );
}
