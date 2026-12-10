import {cn} from "@/lib/utils";

/** Server-safe brand lockup: gradient "VR" badge + wordmark. */
export function BrandMark({className, inverted = false, compact = false}: {
    className?: string;
    inverted?: boolean;
    compact?: boolean;
}) {
    return (
        <span className={cn("inline-flex items-center gap-2.5", className)}>
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-brand-violet font-display text-[13px] font-extrabold tracking-tight text-on-primary shadow-sm">
                VR
            </span>
            {!compact && (
                <span className={cn("font-display text-title-md font-bold tracking-tight whitespace-nowrap", inverted ? "text-white" : "text-on-surface")}>
                    Verona Running
                </span>
            )}
        </span>
    );
}
