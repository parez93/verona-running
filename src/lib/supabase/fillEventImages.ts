import type {SupabaseClient} from "@supabase/supabase-js";
import type {Database} from "@/types/database";
import {randomEventCover} from "@/lib/eventCovers";

type EventImageRow = { id: number; img?: string | null };

/**
 * Assigns a random local running cover to events whose `img` is null/empty and persists it on `evt_data`.
 * Persisting is best-effort: if RLS forbids the update (e.g. anonymous visitors) the returned rows still carry the image.
 */
export async function fillMissingEventImages<T extends EventImageRow>(
    supabase: SupabaseClient<Database>,
    events: T[],
): Promise<T[]> {
    const missing = events.filter(e => !e.img?.trim());
    if (missing.length === 0) return events;

    const assigned = new Map(missing.map(e => [e.id, randomEventCover()]));
    await Promise.all([...assigned].map(async ([id, img]) => {
        const {error} = await supabase.from("evt_data").update({img}).eq("id", id).or("img.is.null,img.eq.");
        if (error) console.warn(`Unable to persist cover for event ${id}: ${error.message}`);
    }));

    return events.map(e => (assigned.has(e.id) ? {...e, img: assigned.get(e.id)!} : e));
}
