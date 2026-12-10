import {Lock} from "lucide-react";
import {TIER_RING} from "@/lib/gamification";
import {cn} from "@/lib/utils";

/** Emoji badge inside a circle ringed with the tier color; greyed out when locked. */
export function BadgeMedal({icon, tier, unlocked, size = 56, className}: {
    icon: string | null;
    tier: string | null;
    unlocked: boolean;
    size?: number;
    className?: string;
}) {
    return (
        <span
            className={cn(
                "relative grid shrink-0 place-items-center rounded-full ring-[3px] ring-offset-2 ring-offset-surface-container-lowest",
                TIER_RING[tier ?? ""] ?? "ring-outline-variant",
                unlocked ? "bg-surface-container" : "bg-surface-container-high",
                className,
            )}
            style={{width: size, height: size, fontSize: Math.round(size * 0.5)}}
            aria-hidden
        >
            <span className={cn("leading-none", !unlocked && "opacity-60 grayscale")}>{icon ?? "🏅"}</span>
            {!unlocked && (
                <span className="absolute -right-1 -bottom-1 grid size-6 place-items-center rounded-full border border-outline-variant bg-surface-container-lowest text-on-surface-variant">
                    <Lock className="size-3.5"/>
                </span>
            )}
        </span>
    );
}
