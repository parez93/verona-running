import type {UserBadges} from "@/types/models/badge";

export const TIERS = ["bronze", "silver", "gold", "platinum"] as const;
export type Tier = typeof TIERS[number];

export function isTier(tier: string | null | undefined): tier is Tier {
    return !!tier && (TIERS as readonly string[]).includes(tier);
}

export async function getJson<T>(url: string): Promise<T> {
    const res = await fetch(url, {cache: "no-store"});
    if (!res.ok) throw new Error(`${url} → ${res.status}`);
    return await res.json() as T;
}

/** XP is the sum of the points of the unlocked badges (same source as vw_user_gamification.total_xp). */
export function xpFromBadges(badges: Pick<UserBadges, "unlocked" | "points">[]) {
    return badges.filter(b => b.unlocked).reduce((s, b) => s + (b.points ?? 0), 0);
}

export function sortBadges<T extends Pick<UserBadges, "unlocked" | "progress" | "tier" | "unlocked_at" | "id">>(badges: T[]) {
    const tierIdx = (t: string | null) => (isTier(t) ? TIERS.indexOf(t) : 99);
    return [...badges].sort((a, b) => {
        if (!!a.unlocked !== !!b.unlocked) return a.unlocked ? -1 : 1;
        if (a.unlocked) return (b.unlocked_at ?? "").localeCompare(a.unlocked_at ?? "") || tierIdx(a.tier) - tierIdx(b.tier);
        return (b.progress ?? 0) - (a.progress ?? 0) || tierIdx(a.tier) - tierIdx(b.tier) || (a.id ?? 0) - (b.id ?? 0);
    });
}

export function formatKm(km: number) {
    return Math.round(km * 10) / 10;
}
