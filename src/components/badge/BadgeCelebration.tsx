'use client';

import {useTranslations} from "next-intl";
import {toast} from "sonner";
import {Share2} from "lucide-react";
import {Dialog, DialogContent, DialogDescription, DialogTitle} from "@/components/ui/dialog";
import {GradientStrip} from "@/components/vr/primitives";
import {TIER_RING} from "@/lib/gamification";
import {isTier} from "@/components/vr/progress/progressData";
import {cn} from "@/lib/utils";
import {UserBadges} from "@/types/models/badge";

interface BadgeCelebrationProps {
    achievement: UserBadges | null;
    onClose: () => void;
}

const CONFETTI = [
    {l: 6, t: 10, c: "bg-brand-coral", r: 12, d: 0},
    {l: 18, t: 30, c: "bg-primary", r: -20, d: 0.3},
    {l: 30, t: 6, c: "bg-brand-violet", r: 35, d: 0.6},
    {l: 44, t: 20, c: "bg-tertiary", r: -8, d: 0.2},
    {l: 58, t: 4, c: "bg-brand-coral", r: 50, d: 0.9},
    {l: 70, t: 26, c: "bg-primary", r: -40, d: 0.4},
    {l: 82, t: 8, c: "bg-brand-violet", r: 18, d: 0.7},
    {l: 92, t: 34, c: "bg-tertiary", r: -25, d: 0.1},
    {l: 10, t: 52, c: "bg-brand-violet", r: 30, d: 0.5},
    {l: 88, t: 56, c: "bg-brand-coral", r: -12, d: 0.8},
    {l: 4, t: 78, c: "bg-primary", r: 42, d: 1.1},
    {l: 94, t: 80, c: "bg-brand-violet", r: -30, d: 1.3},
];

export default function BadgeCelebration({achievement, onClose}: BadgeCelebrationProps) {
    const t = useTranslations("uiProgress.celebration");
    const tc = useTranslations("uiProgress.common");

    const share = async () => {
        if (!achievement) return;
        const text = t("shareText", {icon: achievement.icon ?? "🏅", name: achievement.name ?? ""});
        try {
            if (typeof navigator.share === "function") {
                await navigator.share({title: "Verona Running", text, url: window.location.origin});
            } else {
                await navigator.clipboard.writeText(text);
                toast.success(t("copied"));
            }
        } catch (e) {
            if ((e as Error)?.name !== "AbortError") toast.error(t("shareError"));
        }
    };

    return (
        <Dialog open={!!achievement} onOpenChange={open => !open && onClose()}>
            <DialogContent showCloseButton={false} className="max-w-[min(440px,calc(100%-2rem))] gap-0 overflow-hidden p-0 sm:max-w-[440px]">
                {achievement && (
                    <>
                        <GradientStrip/>
                        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
                            {CONFETTI.map((p, i) => (
                                <span
                                    key={i}
                                    className={cn("absolute h-3 w-1.5 rounded-xs opacity-80 motion-safe:animate-confetti", p.c)}
                                    style={{left: `${p.l}%`, top: `${p.t}%`, rotate: `${p.r}deg`, animationDelay: `${p.d}s`}}
                                />
                            ))}
                        </div>
                        <div className="relative flex flex-col items-center gap-4 px-6 pt-8 pb-6 text-center sm:px-8">
                            <p className="rounded-full bg-primary/10 px-3 py-1 text-label-sm uppercase tracking-wider text-primary">{t("eyebrow")}</p>
                            <span
                                className={cn(
                                    "grid size-40 place-items-center rounded-full bg-gradient-to-br from-brand-coral/15 via-brand-violet/15 to-primary/20 text-[80px] leading-none ring-4 ring-offset-4 ring-offset-surface-container-lowest motion-safe:animate-pop",
                                    TIER_RING[achievement.tier ?? ""] ?? "ring-primary",
                                )}
                                aria-hidden
                            >
                                {achievement.icon ?? "🏅"}
                            </span>
                            <div className="space-y-1.5">
                                <DialogTitle className="font-display text-headline-md text-balance text-on-surface">{achievement.name}</DialogTitle>
                                <DialogDescription className="text-body-md text-pretty text-on-surface-variant">{achievement.description}</DialogDescription>
                            </div>
                            <div className="flex flex-wrap items-center justify-center gap-2">
                                {isTier(achievement.tier) && (
                                    <span className="rounded-full bg-surface-container px-3 py-1 text-label-sm text-on-surface">{tc(`tier.${achievement.tier}`)}</span>
                                )}
                                <span className="font-mono text-title-md font-bold tabular-nums text-primary">{t("xp", {points: achievement.points ?? 0})}</span>
                            </div>
                            <div className="mt-2 grid w-full grid-cols-2 gap-3">
                                <button
                                    type="button"
                                    onClick={share}
                                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-outline-variant bg-surface-container-lowest px-4 text-label-lg text-on-surface transition-colors hover:bg-surface-container"
                                >
                                    <Share2 className="size-4"/>{t("share")}
                                </button>
                                <button
                                    type="button"
                                    onClick={onClose}
                                    autoFocus
                                    className="inline-flex min-h-12 items-center justify-center rounded-md bg-gradient-to-r from-primary to-brand-violet px-4 text-label-lg text-on-primary transition-opacity hover:opacity-90"
                                >
                                    {t("continue")}
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}
