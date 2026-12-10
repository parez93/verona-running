import {createSupabaseServerClient} from "@/lib/supabase/server";
import {getNotificationsForUser} from "@/app/api/notificationApi";

export type UserSummary = {
    id: string;
    name: string;
    surname: string;
    email: string;
    avatar: string | null;
    isAdmin: boolean;
    xp: number;
    unlockedBadges: number;
    eventsRun: number;
    kmRun: number;
    unreadNotifications: number;
};

/** Lightweight per-user summary used by the app shell (header, sidebar). */
export async function userSummary(): Promise<UserSummary | { error: string }> {
    const supabase = await createSupabaseServerClient();
    const {data: {user}} = await supabase.auth.getUser();
    if (!user) return {error: "Missing user id"};

    const [profileRes, gamRes, regsRes] = await Promise.all([
        supabase.from("psn_data").select("id, name, surname, email, img_base64, is_admin").eq("id", user.id).single(),
        supabase.from("vw_user_gamification").select("total_xp, unlocked_badges").eq("id_user", user.id).maybeSingle(),
        supabase.from("evt_registration").select("evt_data(datetime, distance)").eq("id_user", user.id),
    ]);

    if (profileRes.error) return {error: profileRes.error.message};

    const now = Date.now();
    const past = (regsRes.data ?? [])
        .map(r => r.evt_data as unknown as { datetime: string; distance: number } | null)
        .filter((e): e is { datetime: string; distance: number } => !!e && new Date(e.datetime).getTime() < now);

    let unread = 0;
    try {
        const notifications = await getNotificationsForUser(user.id, 100);
        if (Array.isArray(notifications)) unread = notifications.filter(n => !n.isRead).length;
    } catch {
        unread = 0;
    }

    const p = profileRes.data;
    return {
        id: p.id,
        name: p.name ?? "",
        surname: p.surname ?? "",
        email: p.email ?? "",
        avatar: p.img_base64 ?? null,
        isAdmin: !!p.is_admin,
        xp: gamRes.data?.total_xp ?? 0,
        unlockedBadges: gamRes.data?.unlocked_badges ?? 0,
        eventsRun: past.length,
        kmRun: past.reduce((s, e) => s + (e.distance ?? 0), 0),
        unreadNotifications: unread,
    };
}
