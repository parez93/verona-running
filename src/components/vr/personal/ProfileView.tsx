"use client";

import {ChangeEvent, FormEvent, ReactNode, useCallback, useEffect, useRef, useState, useTransition} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {useTranslations} from "next-intl";
import {ArrowRight, Bug, Loader2, Lock, LogOut, Moon, Sun, Trash2, Upload} from "lucide-react";
import {toast} from "sonner";
import type {User} from "@/types/models/user";
import type {UserSummary} from "@/app/api/summaryApi";
import {updateUserAct, userByIdAct} from "@/app/[locale]/(private)/account/actions";
import {userSummaryAct} from "@/app/[locale]/(private)/actions";
import {levelProgress} from "@/lib/gamification";
import {ROUTES} from "@/lib/kRoutes";
import {cn} from "@/lib/utils";
import {useLocalePath} from "@/hooks/useLocalePath";
import {useTheme} from "@/hooks/useTheme";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";
import {Avatar, ErrorState, GradientStrip, PageHeader, Skeleton, Surface} from "@/components/vr/primitives";

type BadgeRow = { id: number; name: string; icon: string; tier: string; unlocked: boolean; unlocked_at: string | null };

const MAX_AVATAR = 800 * 1024;
const AVATAR_TYPES = ["image/jpeg", "image/png", "image/gif"];

export function ProfileView() {
    const t = useTranslations("uiPersonal.profile");
    const router = useRouter();
    const [account, setAccount] = useState<User | null>(null);
    const [summary, setSummary] = useState<UserSummary | null>(null);
    const [badges, setBadges] = useState<BadgeRow[] | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [saving, setSaving] = useState(false);
    const [avatarBusy, setAvatarBusy] = useState(false);
    const fileRef = useRef<HTMLInputElement>(null);

    const load = useCallback(async () => {
        setLoading(true);
        setError(false);
        try {
            const [user, sum, bd] = await Promise.all([
                userByIdAct(),
                userSummaryAct().catch(() => null),
                fetch("/api/badge", {cache: "no-store"}).then(r => r.ok ? r.json() : null).catch(() => null),
            ]);
            setAccount(user);
            setSummary(sum);
            setBadges(Array.isArray(bd) ? bd : null);
        } catch (err) {
            console.error("Error fetching account", err);
            setError(true);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const persistAvatar = async (img: string, previous: string | null, successMsg: string) => {
        if (!account) return;
        setAvatarBusy(true);
        setAccount(prev => prev ? {...prev, img_base64: img} : prev);
        try {
            await updateUserAct({...account, img_base64: img});
            toast.success(successMsg);
            router.refresh();
        } catch (err) {
            setAccount(prev => prev ? {...prev, img_base64: previous} : prev);
            toast.error(t("avatarError"), {description: err instanceof Error ? err.message : undefined});
        } finally {
            setAvatarBusy(false);
        }
    };

    const handleUpload = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file || !account) return;
        if (!AVATAR_TYPES.includes(file.type)) {
            toast.error(t("avatarType"));
            return;
        }
        if (file.size > MAX_AVATAR) {
            toast.error(t("avatarTooLarge"));
            return;
        }
        const previous = account.img_base64;
        const reader = new FileReader();
        reader.onloadend = () => persistAvatar(reader.result as string, previous, t("avatarSaved"));
        reader.readAsDataURL(file);
    };

    const handleSave = async (e: FormEvent) => {
        e.preventDefault();
        if (!account) return;
        if (!account.name?.trim() || !account.surname?.trim()) {
            toast.error(t("requiredNames"));
            return;
        }
        setSaving(true);
        try {
            const updated = await updateUserAct(account);
            if (updated) setAccount(updated);
            toast.success(t("saved"));
            router.refresh();
        } catch (err) {
            console.error("Error updating account:", err);
            toast.error(t("saveError"), {description: err instanceof Error ? err.message : undefined});
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <ProfileSkeleton/>;
    if (error || !account) {
        return (
            <div className="mx-auto w-full max-w-6xl">
                <PageHeader title={t("title")}/>
                <ErrorState title={t("errorTitle")} description={t("errorDesc")} action={<Button variant="outline" onClick={load}>{t("retry")}</Button>}/>
            </div>
        );
    }

    const birthday = account.date_of_birth ? account.date_of_birth.slice(0, 10) : "";

    return (
        <div className="mx-auto w-full max-w-6xl">
            <PageHeader eyebrow={t("eyebrow")} title={t("title")} description={t("description")}/>

            <div className="grid items-start gap-6 lg:grid-cols-12">
                <div className="order-first lg:order-none lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:sticky lg:top-24">
                    <ClubCard account={account} summary={summary} badges={badges}/>
                </div>

                <div className="flex flex-col gap-6 lg:col-span-7 lg:row-start-1">
                    <Surface className="flex flex-col gap-6 p-5 sm:p-8">
                        <h2 className="font-display text-title-md text-on-surface">{t("personalTitle")}</h2>

                        <div className="flex flex-col gap-4 border-b border-outline-variant pb-6 sm:flex-row sm:items-center sm:gap-6">
                            <div className="relative w-fit">
                                <Avatar name={account.name} surname={account.surname} src={account.img_base64} size={80} className="ring-2 ring-primary ring-offset-2 ring-offset-surface-container-lowest"/>
                                {avatarBusy && (
                                    <span className="absolute inset-0 grid place-items-center rounded-full bg-scrim/50 text-white">
                                        <Loader2 className="size-6 animate-spin"/>
                                    </span>
                                )}
                            </div>
                            <div className="flex min-w-0 flex-1 flex-col gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                    <input ref={fileRef} type="file" accept="image/png, image/jpeg, image/gif" className="sr-only" onChange={handleUpload} tabIndex={-1} aria-hidden="true"/>
                                    <Button type="button" variant="outline" className="text-primary" disabled={avatarBusy} onClick={() => fileRef.current?.click()}>
                                        <Upload className="size-4"/>{avatarBusy ? t("uploading") : t("uploadPhoto")}
                                    </Button>
                                    {account.img_base64 && (
                                        <Button type="button" variant="ghost" disabled={avatarBusy} onClick={() => persistAvatar("", account.img_base64, t("avatarRemoved"))}>
                                            <Trash2 className="size-4"/>{t("removePhoto")}
                                        </Button>
                                    )}
                                </div>
                                <p className="text-body-sm text-on-surface-variant">{t("photoHint")}</p>
                            </div>
                        </div>

                        <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2" noValidate>
                            <Field id="name" label={t("name")}>
                                <Input id="name" required autoComplete="given-name" placeholder={t("namePlaceholder")} value={account.name ?? ""}
                                       onChange={e => setAccount(prev => prev ? {...prev, name: e.target.value} : prev)}/>
                            </Field>
                            <Field id="surname" label={t("surname")}>
                                <Input id="surname" required autoComplete="family-name" placeholder={t("surnamePlaceholder")} value={account.surname ?? ""}
                                       onChange={e => setAccount(prev => prev ? {...prev, surname: e.target.value} : prev)}/>
                            </Field>
                            <Field id="birthday" label={t("birthday")}>
                                <Input id="birthday" type="date" autoComplete="bday" className="font-mono" value={birthday}
                                       onChange={e => setAccount(prev => prev ? {...prev, date_of_birth: e.target.value || null} : prev)}/>
                            </Field>
                            <Field id="email" label={t("email")} muted>
                                <div className="relative">
                                    <Input id="email" type="email" readOnly aria-readonly="true" value={account.email ?? ""} title={account.email ?? undefined}
                                           className="cursor-not-allowed bg-surface-container pr-10 text-on-surface-variant"/>
                                    <Lock className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-on-surface-variant" aria-hidden="true"/>
                                </div>
                            </Field>
                            <div className="flex justify-end pt-2 sm:col-span-2">
                                <Button type="submit" disabled={saving} className="h-12 w-full bg-gradient-to-r from-primary to-brand-violet px-8 text-on-primary sm:w-auto">
                                    {saving && <Loader2 className="size-4 animate-spin"/>}
                                    {saving ? t("saving") : t("save")}
                                </Button>
                            </div>
                        </form>
                    </Surface>

                    <Preferences/>
                </div>
            </div>
        </div>
    );
}

function Field({id, label, muted, children}: { id: string; label: string; muted?: boolean; children: ReactNode }) {
    return (
        <div className="flex flex-col gap-1.5">
            <Label htmlFor={id} className={cn("text-label-sm", muted ? "text-on-surface-variant" : "text-on-surface")}>{label}</Label>
            {children}
        </div>
    );
}

function Segmented<T extends string>({value, options, onChange, label}: {
    value: T;
    options: { value: T; label: ReactNode }[];
    onChange: (v: T) => void;
    label: string;
}) {
    return (
        <div role="group" aria-label={label} className="inline-flex w-fit shrink-0 rounded-md border border-outline-variant bg-surface-container p-1">
            {options.map(o => (
                <button
                    key={o.value}
                    type="button"
                    aria-pressed={value === o.value}
                    onClick={() => value !== o.value && onChange(o.value)}
                    className={cn(
                        "inline-flex min-h-10 items-center gap-1.5 rounded-sm px-4 text-label-sm transition-colors",
                        value === o.value ? "bg-surface-container-lowest text-on-surface shadow-sm" : "text-on-surface-variant hover:text-on-surface",
                    )}
                >
                    {o.label}
                </button>
            ))}
        </div>
    );
}

function Preferences() {
    const t = useTranslations("uiPersonal.profile");
    const {href, locale, changeLanguage} = useLocalePath();
    const {theme, setTheme} = useTheme();
    const router = useRouter();
    const [loggingOut, startLogout] = useTransition();

    const logout = () => startLogout(async () => {
        const res = await fetch("/api/auth/logout", {method: "POST", headers: {"Content-Type": "application/json"}});
        if (res.ok) router.push(href(ROUTES.signin()));
        else toast.error(t("logoutError"));
    });

    const linkClass = "inline-flex min-h-11 items-center text-body-sm text-on-surface-variant hover:text-on-surface hover:underline";

    return (
        <Surface className="flex flex-col gap-5 p-5 sm:p-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="font-display text-title-md text-on-surface">{t("languageTitle")}</h2>
                    <p className="text-body-sm text-on-surface-variant">{t("languageDesc")}</p>
                </div>
                <Segmented
                    label={t("languageAria")}
                    value={locale}
                    onChange={changeLanguage}
                    options={[{value: "it", label: "Italiano"}, {value: "en", label: "English"}]}
                />
            </div>
            <div className="flex flex-col gap-3 border-t border-outline-variant pt-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="font-display text-title-md text-on-surface">{t("themeTitle")}</h2>
                    <p className="text-body-sm text-on-surface-variant">{t("themeDesc")}</p>
                </div>
                <Segmented
                    label={t("themeTitle")}
                    value={theme}
                    onChange={setTheme}
                    options={[
                        {value: "light", label: <><Sun className="size-4"/>{t("themeLight")}</>},
                        {value: "dark", label: <><Moon className="size-4"/>{t("themeDark")}</>},
                    ]}
                />
            </div>
            <div className="flex flex-col gap-4 border-t border-outline-variant pt-5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                <nav className="flex flex-wrap items-center gap-x-5">
                    <Link href={href("/bug_report")} className="inline-flex min-h-11 items-center gap-1.5 text-label-sm text-primary hover:underline">
                        <Bug className="size-4"/>{t("reportBug")}
                    </Link>
                    <Link href={href(ROUTES.privacypolicy())} className={linkClass}>{t("privacy")}</Link>
                    <Link href={href(ROUTES.cookiepolicy())} className={linkClass}>{t("cookie")}</Link>
                    <Link href={href(ROUTES.termsconditions())} className={linkClass}>{t("terms")}</Link>
                </nav>
                <Button type="button" variant="outline" onClick={logout} disabled={loggingOut} className="border-error text-error hover:bg-error/10 hover:text-error">
                    {loggingOut ? <Loader2 className="size-4 animate-spin"/> : <LogOut className="size-4"/>}{t("logout")}
                </Button>
            </div>
        </Surface>
    );
}

function ClubCard({account, summary, badges}: { account: User; summary: UserSummary | null; badges: BadgeRow[] | null }) {
    const t = useTranslations("uiPersonal.profile");
    const {href, locale} = useLocalePath();
    const fullName = `${account.name ?? ""} ${account.surname ?? ""}`.trim();
    const lp = summary ? levelProgress(summary.xp) : null;
    const unlocked = badges?.filter(b => b.unlocked) ?? [];
    const latest = [...unlocked]
        .sort((a, b) => new Date(b.unlocked_at ?? 0).getTime() - new Date(a.unlocked_at ?? 0).getTime())
        .slice(0, 3);
    const unlockedCount = badges ? unlocked.length : summary?.unlockedBadges ?? 0;
    const km = new Intl.NumberFormat(locale, {maximumFractionDigits: 1}).format(summary?.kmRun ?? 0);

    return (
        <section aria-label={t("cardEyebrow")} className="overflow-hidden rounded-xl bg-primary text-on-primary shadow-lg">
            <GradientStrip className="h-1.5"/>
            <div className="flex flex-col gap-6 p-5 sm:p-8">
                <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <span className="grid size-9 place-items-center rounded-full bg-on-primary font-display text-body-md font-bold text-primary">VR</span>
                        <div>
                            <p className="text-label-sm uppercase tracking-wider opacity-80">{t("cardEyebrow")}</p>
                            <p className="font-display text-title-md">{t("cardClub")}</p>
                        </div>
                    </div>
                    {lp && (
                        <span className="rounded-full bg-on-primary/15 px-3 py-1 font-mono text-mono-sm font-bold tabular-nums">
                            {lp.current.icon} {t("level", {level: lp.current.level})}
                        </span>
                    )}
                </div>

                <div className="flex items-center gap-4">
                    <Avatar name={account.name} surname={account.surname} src={account.img_base64} size={80}
                            className="bg-on-primary text-primary ring-2 ring-on-primary"/>
                    <div className="min-w-0 flex-1">
                        <h2 className="truncate font-display text-headline-md">{fullName}</h2>
                        <p className="text-body-md opacity-80">{account.is_admin ? t("adminRole") : t("memberRole")}</p>
                        {(summary || badges) && (
                            <p className="mt-1 font-mono text-mono-sm tabular-nums">
                                {badges
                                    ? t("badgesOf", {unlocked: unlockedCount, total: badges.length})
                                    : t("badgesOnly", {unlocked: unlockedCount})}
                            </p>
                        )}
                    </div>
                </div>

                {summary && (
                    <div className="grid grid-cols-3 gap-2">
                        <CardKpi value={summary.eventsRun} label={t("eventsRun")}/>
                        <CardKpi value={km} label={t("kmRun")}/>
                        <CardKpi value={summary.xp} label={t("xp")}/>
                    </div>
                )}

                {lp && (
                    <div className="flex flex-col gap-2">
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-on-primary/20" role="progressbar" aria-valuenow={Math.round(lp.percent)} aria-valuemin={0} aria-valuemax={100}>
                            <div className="h-full rounded-full bg-gradient-to-r from-brand-coral via-brand-violet to-on-primary" style={{width: `${lp.percent}%`}}/>
                        </div>
                        <p className="text-body-sm opacity-80">
                            {lp.next ? t("toNext", {xp: lp.toNext, level: lp.next.level}) : t("maxLevel")}
                        </p>
                    </div>
                )}

                {badges && (
                    <div className="flex flex-col gap-2">
                        <span className="text-label-sm opacity-80">{t("featured")}</span>
                        {latest.length === 0 ? (
                            <p className="rounded-md bg-on-primary/10 p-3 text-body-sm">{t("noBadges")}</p>
                        ) : (
                            <ul className="grid grid-cols-3 gap-2">
                                {latest.map(b => (
                                    <li key={b.id} className="flex min-w-0 flex-col items-center gap-1 rounded-md bg-on-primary/15 p-3 text-center">
                                        <span className="text-2xl leading-none" aria-hidden="true">{b.icon}</span>
                                        <span className="w-full truncate text-label-sm" title={b.name}>{b.name}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                )}

                <Link href={href(ROUTES.badge())} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-on-primary text-label-lg text-primary transition-opacity hover:opacity-90">
                    {t("seeBadges")}<ArrowRight className="size-4"/>
                </Link>
            </div>
        </section>
    );
}

function CardKpi({value, label}: { value: ReactNode; label: string }) {
    return (
        <div className="min-w-0 rounded-md bg-on-primary/10 px-3 py-2.5">
            <p className="font-mono text-mono-kpi leading-none tabular-nums">{value}</p>
            <p className="mt-1 truncate text-label-sm opacity-80">{label}</p>
        </div>
    );
}

function ProfileSkeleton() {
    return (
        <div className="mx-auto w-full max-w-6xl" aria-busy="true">
            <div className="mb-8 space-y-2">
                <Skeleton className="h-4 w-24"/>
                <Skeleton className="h-10 w-64"/>
                <Skeleton className="h-5 w-96 max-w-full"/>
            </div>
            <div className="grid gap-6 lg:grid-cols-12">
                <Skeleton className="h-96 rounded-xl lg:col-span-5 lg:col-start-8 lg:row-start-1"/>
                <div className="flex flex-col gap-6 lg:col-span-7 lg:row-start-1">
                    <Skeleton className="h-[420px] rounded-xl"/>
                    <Skeleton className="h-48 rounded-xl"/>
                </div>
            </div>
        </div>
    );
}
