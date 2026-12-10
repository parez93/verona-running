export type LevelDef = {
    level: number;
    minPoints: number;
    maxPoints: number;
    icon: string;
};

export const LEVELS: LevelDef[] = [
    {level: 1, minPoints: 0, maxPoints: 19, icon: '🏃'},
    {level: 2, minPoints: 20, maxPoints: 39, icon: '⭐'},
    {level: 3, minPoints: 40, maxPoints: 79, icon: '💪'},
    {level: 4, minPoints: 80, maxPoints: 159, icon: '🔥'},
    {level: 5, minPoints: 160, maxPoints: 319, icon: '🏆'},
    {level: 6, minPoints: 320, maxPoints: Infinity, icon: '👑'},
];

export type LevelProgress = {
    current: LevelDef;
    next: LevelDef | null;
    xp: number;
    /** XP needed to reach the next level (0 when max level) */
    toNext: number;
    /** 0..100 progress inside the current level */
    percent: number;
};

export function levelProgress(xp: number): LevelProgress {
    const points = Math.max(0, xp || 0);
    const current = LEVELS.find(l => points >= l.minPoints && points <= l.maxPoints) ?? LEVELS[0];
    const next = LEVELS.find(l => l.level === current.level + 1) ?? null;
    const toNext = next ? next.minPoints - points : 0;
    const percent = next
        ? Math.min(100, Math.max(0, ((points - current.minPoints) / (next.minPoints - current.minPoints)) * 100))
        : 100;
    return {current, next, xp: points, toNext, percent};
}

export type BadgeTier = 'bronze' | 'silver' | 'gold' | 'platinum' | string;

export const TIER_LABEL: Record<string, string> = {
    bronze: 'Bronzo',
    silver: 'Argento',
    gold: 'Oro',
    platinum: 'Platino',
};

export const TIER_RING: Record<string, string> = {
    bronze: 'ring-[#B87333]',
    silver: 'ring-[#9CA3AF]',
    gold: 'ring-[#E0A100]',
    platinum: 'ring-brand-violet',
};

export function initials(name?: string | null, surname?: string | null) {
    return `${(name ?? '').trim().charAt(0)}${(surname ?? '').trim().charAt(0)}`.toUpperCase() || 'VR';
}

export function avatarSrc(img?: string | null) {
    if (!img) return undefined;
    return img.startsWith('data:') || img.startsWith('http') ? img : `data:image/jpeg;base64,${img}`;
}
