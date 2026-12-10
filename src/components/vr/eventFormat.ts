import {defaultEventCover} from "@/lib/eventCovers";

export function eventDateLong(iso: string, locale: string) {
    const d = new Date(iso);
    const date = d.toLocaleDateString(locale, {weekday: "long", day: "numeric", month: "long", year: "numeric"});
    return `${date} · ${eventTime(iso, locale)}`;
}

export function eventTime(iso: string, locale: string) {
    return new Date(iso).toLocaleTimeString(locale, {hour: "2-digit", minute: "2-digit"});
}

export function eventDayParts(iso: string, locale: string) {
    const d = new Date(iso);
    return {
        weekday: d.toLocaleDateString(locale, {weekday: "short"}),
        day: d.getDate(),
        month: d.toLocaleDateString(locale, {month: "short"}),
    };
}

/** Compact countdown such as "5g 14h 22m" (it) or "5d 14h 22m" (en); null when the date is past. */
export function countdown(iso: string, locale: string, now = Date.now()) {
    let minutes = Math.floor((new Date(iso).getTime() - now) / 60000);
    if (minutes <= 0) return null;
    const d = Math.floor(minutes / 1440);
    minutes -= d * 1440;
    const h = Math.floor(minutes / 60);
    const m = minutes - h * 60;
    const dayUnit = locale === "it" ? "g" : "d";
    return d > 0 ? `${d}${dayUnit} ${h}h ${m}m` : `${h}h ${m}m`;
}

export function isPast(iso: string) {
    return new Date(iso).getTime() < Date.now();
}

export function eventImage(img?: string | null, eventId?: number) {
    const source = img?.trim();
    if (!source) return eventId === undefined ? null : defaultEventCover(eventId);
    return source.startsWith("data:") || source.startsWith("http") || source.startsWith("/") ? source : `data:image/jpeg;base64,${source}`;
}
