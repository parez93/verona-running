'use client';

import {ReactNode, useCallback, useEffect, useMemo, useState} from "react";
import {useLocale, useTranslations} from "next-intl";
import {PartyPopper, RotateCcw, Trophy} from "lucide-react";
import BadgeCelebration from "@/components/badge/BadgeCelebration";
import {Dialog, DialogContent, DialogDescription, DialogTitle} from "@/components/ui/dialog";
import {Chip, EmptyState, ErrorState, GradientStrip, ProgressBar, Skeleton, Surface} from "@/components/vr/primitives";
import {ProgressTabs} from "@/components/vr/progress/ProgressTabs";
import {BadgeMedal} from "@/components/vr/progress/BadgeMedal";
import {getJson, isTier, sortBadges, TIERS, xpFromBadges, type Tier} from "@/components/vr/progress/progressData";
import {levelProgress} from "@/lib/gamification";
import {cn} from "@/lib/utils";
import {UserBadges} from "@/types/models/badge";

type StatusFilter = "all" | "unlocked" | "locked";
const SEEN_KEY = "vr-seen-badges";

const rich = {b: (chunks: ReactNode) => <strong className="font-bold text-on-surface">{chunks}</strong>};

export default function BadgeAlbumPage() {
    const t = useTranslations("uiProgress.badge");
    const tc = useTranslations("uiProgress.common");
    const locale = useLocale();
    const [badges, setBadges] = useState<UserBadges[] | null>(null);
    const [error, setError] = useState(false);
    const [status, setStatus] = useState<StatusFilter>("all");
    const [tier, setTier] = useState<Tier | "all">("all");
    const [selected, setSelected] = useState<UserBadges | null>(null);
    const [celebrating, setCelebrating] = useState<UserBadges | null>(null);

    const load = useCallback(async () => {
        setError(false);
        try {
            const data = await getJson<UserBadges[]>("/api/badge");
            setBadges(Array.isArray(data) ? data : []);
        } catch {
            setError(true);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    // Celebrate badges unlocked since the last visit (first visit only records the baseline).
    useEffect(() => {
        if (!badges) return;
        const unlocked = badges.filter(b => b.unlocked && b.id != null);
        try {
            const raw = localStorage.getItem(SEEN_KEY);
            const seen = new Set<number>(raw ? JSON.parse(raw) : []);
            const fresh = raw ? sortBadges(unlocked.filter(b => !seen.has(b.id!))) : [];
            localStorage.setItem(SEEN_KEY, JSON.stringify(unlocked.map(b => b.id)));
            if (fresh.length) setCelebrating(fresh[0]);
        } catch {
            // localStorage unavailable: skip the celebration
        }
    }, [badges]);

    const sorted = useMemo(() => sortBadges(badges ?? []), [badges]);

    if (error) {
        return (
            <div className="flex flex-col gap-6">
                <ProgressTabs className="self-start"/>
                <ErrorState
                    title={tc("loadError")}
                    action={
                        <button onClick={load} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-surface-container px-4 text-label-lg text-on-surface hover:bg-surface-container-high">
                            <RotateCcw className="size-4"/>{tc("retry")}
                        </button>
                    }
                />
            </div>
        );
    }

    if (!badges) return <BadgeSkeleton/>;

    const total = badges.length;
    const unlockedCount = badges.filter(b => b.unlocked).length;
    const lp = levelProgress(xpFromBadges(badges));
    const byTier = tier === "all" ? sorted : sorted.filter(b => b.tier === tier);
    const counts = {
        all: byTier.length,
        unlocked: byTier.filter(b => b.unlocked).length,
        locked: byTier.filter(b => !b.unlocked).length,
    };
    const visible = byTier.filter(b => status === "all" || (status === "unlocked" ? b.unlocked : !b.unlocked));
    const tiersPresent = TIERS.filter(tr => badges.some(b => b.tier === tr));
    const fmtDate = (d: string, long = false) =>
        new Date(d).toLocaleDateString(locale, long ? {day: "numeric", month: "long", year: "numeric"} : {day: "numeric", month: "short"});
    const tierLabel = (tr: string | null) => (isTier(tr) ? tc(`tier.${tr}`) : tr ?? "");

    return (
        <div className="flex flex-col gap-6 animate-surface-enter">
            <ProgressTabs badges={{unlocked: unlockedCount, total}} className="self-start"/>

            <section aria-label={t("levelProgress")} className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-low">
                <GradientStrip/>
                <div className="grid grid-cols-12 items-center gap-6 p-5 sm:p-8">
                    <div className="col-span-12 flex flex-col gap-2 lg:col-span-7">
                        <p className="text-label-sm uppercase tracking-wider text-primary">{t("eyebrow", {total})}</p>
                        <h1 className="font-display text-headline-lg text-balance text-on-surface sm:text-display-sm lg:text-display-lg">
                            {t("title", {unlocked: unlockedCount, total})}
                        </h1>
                        <p className="max-w-xl text-body-md text-pretty text-on-surface-variant">{t("subtitle", {tiers: tiersPresent.length})}</p>
                    </div>
                    <div className="col-span-12 flex flex-col gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-5 lg:col-span-5">
                        <div className="flex items-center justify-between gap-3">
                            <Chip tone="solid">{lp.current.icon} {tc("level", {level: lp.current.level})}</Chip>
                            <span className="font-mono text-mono-sm tabular-nums text-primary">
                                {lp.xp}{lp.next ? ` / ${lp.next.minPoints}` : ""} XP
                            </span>
                        </div>
                        <ProgressBar value={lp.percent} label={t("levelProgress")}/>
                        <p className="text-body-sm text-on-surface-variant">
                            {lp.next ? tc.rich("toNext", {...rich, xp: lp.toNext, level: lp.next.level}) : tc("maxLevel")}
                        </p>
                    </div>
                </div>
            </section>

            {total === 0 ? (
                <EmptyState Icon={Trophy} title={t("emptyTitle")} description={t("emptyText")}/>
            ) : (
                <>
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:pb-0" role="group" aria-label={t("tierAria")}>
                            {(["all", ...tiersPresent] as const).map(tr => (
                                <button
                                    key={tr}
                                    type="button"
                                    aria-pressed={tier === tr}
                                    onClick={() => setTier(tr)}
                                    className={cn(
                                        "inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-label-lg transition-colors",
                                        tier === tr ? "bg-primary text-on-primary" : "bg-surface-container text-on-surface-variant hover:bg-surface-container-high",
                                    )}
                                >
                                    {tr === "all" ? t("allTiers") : tierLabel(tr)}
                                </button>
                            ))}
                        </div>
                        <div role="tablist" aria-label={t("statusAria")} className="grid grid-cols-3 rounded-md border border-outline-variant bg-surface-container p-1 sm:inline-flex">
                            {(["all", "unlocked", "locked"] as const).map(s => (
                                <button
                                    key={s}
                                    type="button"
                                    role="tab"
                                    aria-selected={status === s}
                                    onClick={() => setStatus(s)}
                                    className={cn(
                                        "min-h-11 rounded-sm px-2 text-label-sm whitespace-nowrap transition-colors sm:px-4",
                                        status === s ? "bg-surface-container-lowest text-on-surface shadow-sm" : "text-on-surface-variant hover:text-on-surface",
                                    )}
                                >
                                    {t(s, {count: counts[s]})}
                                </button>
                            ))}
                        </div>
                    </div>

                    {visible.length === 0 ? (
                        <EmptyState Icon={Trophy} title={t("emptyFilterTitle")} description={t("emptyFilterText")}/>
                    ) : (
                        <section aria-label={t("gridAria")} className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
                            {visible.map(b => (
                                <button
                                    key={b.id}
                                    type="button"
                                    onClick={() => setSelected(b)}
                                    className={cn(
                                        "flex min-h-44 flex-col gap-3 rounded-xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-primary",
                                        b.unlocked
                                            ? "border-primary/40 bg-surface-container-lowest hover:bg-surface-container-low"
                                            : "border-outline-variant bg-surface-container-low hover:bg-surface-container",
                                    )}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <BadgeMedal icon={b.icon} tier={b.tier} unlocked={!!b.unlocked} size={52}/>
                                        <span
                                            className={cn(
                                                "shrink-0 rounded-full px-2 py-0.5 text-label-sm whitespace-nowrap",
                                                b.unlocked ? "bg-tertiary/12 text-tertiary" : "bg-surface-container-highest text-on-surface-variant",
                                            )}
                                        >
                                            <span className="hidden sm:inline">{tierLabel(b.tier)} · </span>{t("points", {points: b.points ?? 0})}
                                        </span>
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <h2 className="font-display text-title-md text-balance text-on-surface">{b.name}</h2>
                                        <p className="mt-0.5 line-clamp-2 text-body-sm text-on-surface-variant">{b.description}</p>
                                    </div>
                                    {b.unlocked ? (
                                        b.unlocked_at && <span className="font-mono text-mono-sm text-tertiary">{t("unlockedOn", {date: fmtDate(b.unlocked_at)})}</span>
                                    ) : (b.progress ?? 0) > 0 ? (
                                        <div className="flex flex-col gap-1.5">
                                            <ProgressBar value={b.progress ?? 0} tone="primary" className="h-1.5" label={t("progress", {value: b.progress ?? 0})}/>
                                            <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">{t("progress", {value: b.progress ?? 0})}</span>
                                        </div>
                                    ) : (
                                        <span className="text-label-sm text-outline">{t("notStarted")}</span>
                                    )}
                                </button>
                            ))}
                        </section>
                    )}
                </>
            )}

            <Dialog open={!!selected} onOpenChange={open => !open && setSelected(null)}>
                <DialogContent className="max-w-[min(440px,calc(100%-2rem))] gap-5 sm:max-w-[440px] sm:p-8">
                    {selected && (
                        <>
                            <div className="flex items-center gap-4 pr-8">
                                <BadgeMedal icon={selected.icon} tier={selected.tier} unlocked={!!selected.unlocked} size={64}/>
                                <div className="min-w-0">
                                    <p className="text-label-sm uppercase tracking-wider text-primary">
                                        {t("detailMeta", {tier: tierLabel(selected.tier), points: selected.points ?? 0})}
                                    </p>
                                    <DialogTitle className="font-display text-headline-md text-balance text-on-surface">{selected.name}</DialogTitle>
                                </div>
                            </div>
                            <DialogDescription className="text-body-md text-on-surface-variant">{selected.description}</DialogDescription>
                            <div className="flex flex-col gap-2 rounded-md bg-surface-container-low p-4">
                                <div className="flex items-center justify-between gap-3">
                                    <span className={cn("text-label-lg", selected.unlocked ? "text-tertiary" : "text-on-surface-variant")}>
                                        {selected.unlocked
                                            ? selected.unlocked_at ? t("statusUnlocked", {date: fmtDate(selected.unlocked_at, true)}) : t("statusUnlockedNoDate")
                                            : (selected.progress ?? 0) > 0 ? t("statusInProgress") : t("statusLocked")}
                                    </span>
                                    <span className="font-mono text-mono-sm tabular-nums text-primary">{selected.unlocked ? 100 : selected.progress ?? 0}%</span>
                                </div>
                                <ProgressBar value={selected.unlocked ? 100 : selected.progress ?? 0} tone={selected.unlocked ? "tertiary" : "gradient"} className="h-2"/>
                            </div>
                            <div className="flex flex-col-reverse gap-3 sm:flex-row">
                                <button
                                    type="button"
                                    onClick={() => setSelected(null)}
                                    className="inline-flex min-h-12 flex-1 items-center justify-center rounded-md border border-outline-variant px-4 text-label-lg text-on-surface hover:bg-surface-container"
                                >
                                    {tc("close")}
                                </button>
                                {selected.unlocked && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setCelebrating(selected);
                                            setSelected(null);
                                        }}
                                        className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-md bg-gradient-to-r from-primary to-brand-violet px-4 text-label-lg text-on-primary hover:opacity-90"
                                    >
                                        <PartyPopper className="size-4"/>{t("celebrate")}
                                    </button>
                                )}
                            </div>
                        </>
                    )}
                </DialogContent>
            </Dialog>

            <BadgeCelebration achievement={celebrating} onClose={() => setCelebrating(null)}/>
        </div>
    );
}

function BadgeSkeleton() {
    return (
        <div className="flex flex-col gap-6" aria-busy="true">
            <Skeleton className="h-12 w-72"/>
            <Surface tone="low" className="grid grid-cols-12 gap-6 p-8">
                <div className="col-span-12 space-y-3 lg:col-span-7">
                    <Skeleton className="h-4 w-48"/>
                    <Skeleton className="h-12 w-full max-w-md"/>
                    <Skeleton className="h-4 w-full max-w-lg"/>
                </div>
                <Skeleton className="col-span-12 h-32 rounded-xl lg:col-span-5"/>
            </Surface>
            <div className="flex justify-between gap-3"><Skeleton className="h-11 w-80 rounded-full"/><Skeleton className="hidden h-11 w-96 sm:block"/></div>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
                {Array.from({length: 8}).map((_, i) => <Skeleton key={i} className="h-44 rounded-xl"/>)}
            </div>
        </div>
    );
}
