import {ArrowUpCircle, Award, Bell, Calendar, Target, TrendingUp, Trophy} from "lucide-react";
import type {LucideIcon} from "lucide-react";

type Visual = { Icon: LucideIcon; tone: string };

const VISUALS: Record<string, Visual> = {
    badge: {Icon: Trophy, tone: "bg-coral/10 text-coral"},
    achievement: {Icon: Award, tone: "bg-coral/10 text-coral"},
    event: {Icon: Calendar, tone: "bg-primary/10 text-primary"},
    challenge: {Icon: Target, tone: "bg-tertiary/10 text-tertiary"},
    leaderboard: {Icon: TrendingUp, tone: "bg-primary/10 text-primary"},
    software: {Icon: ArrowUpCircle, tone: "bg-surface-container-highest text-on-surface"},
};

export function notificationVisual(type?: string): Visual {
    return VISUALS[type ?? ""] ?? {Icon: Bell, tone: "bg-surface-container-highest text-on-surface"};
}

export function relativeTime(iso: string, locale: string) {
    const diff = (new Date(iso).getTime() - Date.now()) / 1000;
    const rtf = new Intl.RelativeTimeFormat(locale, {numeric: "auto"});
    const abs = Math.abs(diff);
    if (abs < 60) return rtf.format(Math.round(diff), "second");
    if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
    if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
    if (abs < 86400 * 7) return rtf.format(Math.round(diff / 86400), "day");
    return new Date(iso).toLocaleDateString(locale, {day: "numeric", month: "short", year: "numeric"});
}

export const NOTIFICATIONS_CHANGED = "vr:notifications-changed";
