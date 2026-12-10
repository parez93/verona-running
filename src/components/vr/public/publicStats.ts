import {createSupabaseServerClient} from "@/lib/supabase/server";
import {fillMissingEventImages} from "@/lib/supabase/fillEventImages";

export type PublicNextEvent = {
    id: number;
    title: string;
    datetime: string;
    img: string | null;
    location_label: string | null;
    distance: number | null;
};

export type PublicStats = {
    pastRuns: number;
    pastKm: number;
    upcomingRuns: number;
    next: PublicNextEvent | null;
};

/** Read-only aggregate of the public event catalogue for the marketing home. Returns null when events can't be read. */
export async function getPublicStats(): Promise<PublicStats | null> {
    try {
        const supabase = await createSupabaseServerClient();
        const {data, error} = await supabase
            .from("evt_data")
            .select("id, title, datetime, img, location_label, distance")
            .order("datetime", {ascending: true});
        if (error || !data) return null;

        const now = Date.now();
        let pastRuns = 0;
        let pastKm = 0;
        const upcoming: PublicNextEvent[] = [];
        for (const e of await fillMissingEventImages(supabase, data)) {
            if (!e.datetime) continue;
            const distance = e.distance != null ? parseFloat(String(e.distance)) : NaN;
            if (new Date(e.datetime).getTime() < now) {
                pastRuns++;
                if (Number.isFinite(distance)) pastKm += distance;
            } else {
                upcoming.push({
                    id: e.id,
                    title: e.title ?? "",
                    datetime: e.datetime,
                    img: e.img ?? null,
                    location_label: e.location_label ?? null,
                    distance: Number.isFinite(distance) ? distance : null,
                });
            }
        }
        return {pastRuns, pastKm: Math.round(pastKm), upcomingRuns: upcoming.length, next: upcoming[0] ?? null};
    } catch {
        return null;
    }
}
