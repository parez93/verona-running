"use client";

import {ReactNode, startTransition, useEffect, useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {useTranslations} from "next-intl";
import {
    BarChart3,
    Bug,
    CalendarDays,
    ChevronDown,
    House,
    Languages,
    LineChart,
    LogOut,
    Medal,
    Moon,
    Settings2,
    ShieldCheck,
    Sun,
    Trophy,
    User,
    Users,
    BellRing,
    CalendarCog,
} from "lucide-react";
import type {LucideIcon} from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {cn} from "@/lib/utils";
import {ROUTES} from "@/lib/kRoutes";
import {avatarSrc, initials, levelProgress} from "@/lib/gamification";
import {useLocalePath} from "@/hooks/useLocalePath";
import {useTheme} from "@/hooks/useTheme";
import {NotificationBell} from "./NotificationBell";
import type {UserSummary} from "@/app/api/summaryApi";

type NavItem = { path: string; key: string; Icon: LucideIcon };

const MAIN_NAV: NavItem[] = [
    {path: ROUTES.dashboard(), key: "today", Icon: House},
    {path: ROUTES.event(), key: "runs", Icon: CalendarDays},
    {path: ROUTES.badge(), key: "progress", Icon: Trophy},
    {path: ROUTES.leaderboard(), key: "leaderboard", Icon: Medal},
];

const SECONDARY_NAV: NavItem[] = [
    {path: ROUTES.stats(), key: "stats", Icon: LineChart},
    {path: "/account", key: "profile", Icon: User},
    {path: "/bug_report", key: "bugReport", Icon: Bug},
];

export const ADMIN_NAV: NavItem[] = [
    {path: ROUTES.adminEvent(), key: "adminEvents", Icon: CalendarCog},
    {path: ROUTES.adminUser(), key: "adminUsers", Icon: Users},
    {path: ROUTES.adminNotification(), key: "adminNotifications", Icon: BellRing},
];

export function Logo({compact = false}: { compact?: boolean }) {
    return (
        <span className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-primary to-brand-violet font-display text-[13px] font-extrabold tracking-tight text-on-primary shadow-sm">
                VR
            </span>
            {!compact && <span className="font-display text-title-md font-bold text-on-surface">Verona Running</span>}
        </span>
    );
}

function UserAvatar({summary, size = 36}: { summary: Pick<UserSummary, "name" | "surname" | "avatar">; size?: number }) {
    const src = avatarSrc(summary.avatar);
    return src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{width: size, height: size}}/>
    ) : (
        <span className="grid shrink-0 place-items-center rounded-full bg-primary/15 font-display text-label-sm font-bold text-primary" style={{width: size, height: size}}>
            {initials(summary.name, summary.surname)}
        </span>
    );
}

function NavLink({item, active, onClick}: { item: NavItem; active: boolean; onClick?: () => void }) {
    const t = useTranslations("ui.shell");
    const {href} = useLocalePath();
    return (
        <Link
            href={href(item.path)}
            onClick={onClick}
            aria-current={active ? "page" : undefined}
            className={cn(
                "flex min-h-11 items-center gap-3 rounded-md px-3 text-label-lg transition-colors",
                active
                    ? "bg-primary text-on-primary shadow-sm"
                    : "text-on-surface-variant hover:bg-surface-container hover:text-on-surface",
            )}
        >
            <item.Icon className="size-5 shrink-0"/>
            {t(item.key)}
        </Link>
    );
}

function useLogout() {
    const router = useRouter();
    return () => startTransition(async () => {
        const res = await fetch("/api/auth/logout", {method: "POST", headers: {"Content-Type": "application/json"}});
        if (res.ok) router.push(ROUTES.signin());
    });
}

function UserMenu({summary, compact = false}: { summary: UserSummary; compact?: boolean }) {
    const t = useTranslations("ui.shell");
    const {href, locale, changeLanguage} = useLocalePath();
    const {theme, toggle} = useTheme();
    const router = useRouter();
    const logout = useLogout();
    const fullName = `${summary.name} ${summary.surname}`.trim();

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button
                    type="button"
                    aria-label={t("profileAria", {name: fullName})}
                    className={cn(
                        "flex min-h-11 items-center gap-2 rounded-full bg-surface-container-low p-1 text-on-surface transition hover:bg-surface-container-high",
                        !compact && "pr-3",
                    )}
                >
                    <UserAvatar summary={summary}/>
                    {!compact && <span className="max-w-[140px] truncate text-label-lg">{summary.name}</span>}
                    {!compact && <ChevronDown className="size-4 text-on-surface-variant"/>}
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={10} className="w-64 rounded-xl border-outline-variant bg-surface-container-lowest p-2">
                <DropdownMenuLabel className="flex items-center gap-3 p-2">
                    <UserAvatar summary={summary} size={40}/>
                    <span className="min-w-0">
                        <span className="block truncate text-label-lg text-on-surface">{fullName}</span>
                        <span className="block truncate text-body-sm font-normal text-on-surface-variant">{summary.email}</span>
                    </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator/>
                <DropdownMenuItem className="min-h-11 rounded-md" onSelect={() => router.push(href("/account"))}>
                    <User className="size-4"/>{t("profile")}
                </DropdownMenuItem>
                <DropdownMenuItem className="min-h-11 rounded-md" onSelect={() => router.push(href(ROUTES.stats()))}>
                    <BarChart3 className="size-4"/>{t("stats")}
                </DropdownMenuItem>
                {summary.isAdmin && (
                    <DropdownMenuItem className="min-h-11 rounded-md" onSelect={() => router.push(href(ROUTES.adminEvent()))}>
                        <ShieldCheck className="size-4"/>{t("admin")}
                    </DropdownMenuItem>
                )}
                <DropdownMenuSeparator/>
                <DropdownMenuItem className="min-h-11 rounded-md" onSelect={(e) => { e.preventDefault(); toggle(); }}>
                    {theme === "dark" ? <Sun className="size-4"/> : <Moon className="size-4"/>}
                    {t("theme")}: {theme === "dark" ? t("dark") : t("light")}
                </DropdownMenuItem>
                <DropdownMenuItem className="min-h-11 rounded-md" onSelect={() => changeLanguage(locale === "it" ? "en" : "it")}>
                    <Languages className="size-4"/>{t("language")}: {locale.toUpperCase()} → {(locale === "it" ? "en" : "it").toUpperCase()}
                </DropdownMenuItem>
                <DropdownMenuSeparator/>
                <DropdownMenuItem variant="destructive" className="min-h-11 rounded-md" onSelect={logout}>
                    <LogOut className="size-4"/>{t("logout")}
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

function SidebarFooter() {
    const t = useTranslations("ui.shell");
    const {locale, changeLanguage} = useLocalePath();
    const {theme, toggle} = useTheme();
    const [version, setVersion] = useState<string | null>(null);

    useEffect(() => {
        fetch("/api/version").then(r => r.json()).then(j => setVersion(j?.version ?? null)).catch(() => null);
    }, []);

    return (
        <div className="space-y-3 border-t border-outline-variant pt-4">
            <div className="flex items-center justify-between gap-2">
                <span className="text-label-sm uppercase text-on-surface-variant">{t("language")}</span>
                <div className="flex rounded-full bg-surface-container p-1" role="group" aria-label={t("language")}>
                    {["it", "en"].map(l => (
                        <button
                            key={l}
                            type="button"
                            onClick={() => l !== locale && changeLanguage(l)}
                            aria-pressed={l === locale}
                            className={cn(
                                "min-h-8 rounded-full px-3 text-label-sm uppercase transition",
                                l === locale ? "bg-surface-container-lowest text-primary shadow-sm" : "text-on-surface-variant hover:text-on-surface",
                            )}
                        >
                            {l}
                        </button>
                    ))}
                </div>
            </div>
            <div className="flex items-center justify-between gap-2">
                <span className="text-label-sm uppercase text-on-surface-variant">{t("theme")}</span>
                <button
                    type="button"
                    onClick={toggle}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-surface-container px-3 text-label-sm text-on-surface hover:bg-surface-container-high"
                >
                    {theme === "dark" ? <Moon className="size-3.5"/> : <Sun className="size-3.5"/>}
                    {theme === "dark" ? t("dark") : t("light")}
                </button>
            </div>
            {version && <p className="font-mono text-mono-sm text-outline">{t("version", {version})}</p>}
        </div>
    );
}

function Sidebar({summary}: { summary: UserSummary }) {
    const t = useTranslations("ui.shell");
    const {href, isActive} = useLocalePath();

    return (
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-[240px] flex-col border-r border-outline-variant bg-surface-container-low px-4 py-6 lg:flex">
            <Link href={href(ROUTES.dashboard())} className="mb-8 px-2"><Logo/></Link>
            <nav aria-label={t("mainNav")} className="flex flex-1 flex-col gap-1 overflow-y-auto">
                {MAIN_NAV.map(item => <NavLink key={item.path} item={item} active={isActive(item.path)}/>)}
                <div className="my-4 h-px bg-outline-variant"/>
                {SECONDARY_NAV.map(item => <NavLink key={item.path} item={item} active={isActive(item.path)}/>)}
                {summary.isAdmin && (
                    <>
                        <div className="my-4 h-px bg-outline-variant"/>
                        <p className="flex items-center gap-2 px-3 pb-1 text-label-sm uppercase tracking-wider text-primary">
                            <Settings2 className="size-4"/>{t("admin")}
                        </p>
                        {ADMIN_NAV.map(item => <NavLink key={item.path} item={item} active={isActive(item.path)}/>)}
                    </>
                )}
            </nav>
            <SidebarFooter/>
        </aside>
    );
}

function LevelChip({summary}: { summary: UserSummary }) {
    const t = useTranslations("ui.shell");
    const {href} = useLocalePath();
    const lp = levelProgress(summary.xp);
    return (
        <Link
            href={href(ROUTES.badge())}
            className="inline-flex min-h-9 items-center gap-2 rounded-full bg-primary/10 px-3 text-label-sm text-primary transition hover:bg-primary/15"
        >
            <span aria-hidden>{lp.current.icon}</span>
            {lp.next
                ? t("levelXp", {level: lp.current.level, xp: lp.xp, max: lp.next.minPoints})
                : t("levelMax", {level: lp.current.level, xp: lp.xp})}
        </Link>
    );
}

function TopBar({summary}: { summary: UserSummary }) {
    const t = useTranslations("ui.shell");
    return (
        <header className="sticky top-0 z-20 hidden h-16 items-center justify-between gap-4 border-b border-outline-variant bg-surface/85 px-8 backdrop-blur-md lg:flex">
            <div className="flex min-w-0 items-center gap-4">
                <LevelChip summary={summary}/>
                <span className="truncate font-mono text-mono-sm text-on-surface-variant">
                    {t("runsKm", {runs: summary.eventsRun, km: Math.round(summary.kmRun * 10) / 10})}
                </span>
            </div>
            <div className="flex items-center gap-3">
                <NotificationBell initialUnread={summary.unreadNotifications}/>
                <UserMenu summary={summary}/>
            </div>
        </header>
    );
}

function MobileTopBar({summary}: { summary: UserSummary }) {
    const {href} = useLocalePath();
    return (
        <header className="sticky top-0 z-30 flex h-[60px] items-center justify-between border-b border-outline-variant bg-surface/90 px-4 backdrop-blur-md lg:hidden">
            <Link href={href(ROUTES.dashboard())}><Logo/></Link>
            <div className="flex items-center gap-2">
                <NotificationBell initialUnread={summary.unreadNotifications}/>
                <UserMenu summary={summary} compact/>
            </div>
        </header>
    );
}

function BottomNav() {
    const t = useTranslations("ui.shell");
    const {href, isActive} = useLocalePath();
    return (
        <nav
            aria-label={t("mainNav")}
            className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-outline-variant bg-surface-container-lowest/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
        >
            {MAIN_NAV.map(item => {
                const active = isActive(item.path);
                return (
                    <Link
                        key={item.path}
                        href={href(item.path)}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                            "flex min-h-16 flex-col items-center justify-center gap-1 text-label-sm transition-colors",
                            active ? "text-primary" : "text-on-surface-variant",
                        )}
                    >
                        <span className={cn("grid h-8 w-14 place-items-center rounded-full transition", active && "bg-primary/12")}>
                            <item.Icon className="size-5"/>
                        </span>
                        {t(item.key)}
                    </Link>
                );
            })}
        </nav>
    );
}

export default function AppShell({summary, children}: { summary: UserSummary; children: ReactNode }) {
    return (
        <div className="min-h-dvh bg-surface text-on-surface">
            <Sidebar summary={summary}/>
            <div className="flex min-h-dvh flex-col lg:pl-[240px]">
                <MobileTopBar summary={summary}/>
                <TopBar summary={summary}/>
                <main id="main" className="mx-auto w-full max-w-[1200px] flex-1 px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:py-8">
                    {children}
                </main>
            </div>
            <BottomNav/>
        </div>
    );
}
