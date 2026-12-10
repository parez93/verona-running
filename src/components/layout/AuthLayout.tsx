import {ReactNode} from "react";
import Link from "next/link";
import {getLocale, getTranslations} from "next-intl/server";
import {ArrowLeft, Award, CalendarCheck, Sparkles} from "lucide-react";
import {cn} from "@/lib/utils";
import {ROUTES} from "@/lib/kRoutes";
import {GradientStrip} from "@/components/vr/primitives";
import {BrandMark} from "@/components/vr/public/BrandMark";

interface AuthLayoutProps {
    children: ReactNode;
    /** Highlights the matching tab; omit to hide the sign in / sign up switcher (e.g. password recovery). */
    active?: "signin" | "signup";
    title: ReactNode;
    subtitle?: ReactNode;
}

export default async function AuthLayout({children, active, title, subtitle}: AuthLayoutProps) {
    const locale = await getLocale();
    const t = await getTranslations("uiPublic.auth");
    const href = (path: string) => `/${locale}${path === "/" ? "" : path}`;

    const points = [
        {Icon: CalendarCheck, label: t("panelPoint1")},
        {Icon: Sparkles, label: t("panelPoint2")},
        {Icon: Award, label: t("panelPoint3")},
    ];

    return (
        <div className="grid min-h-dvh bg-surface lg:grid-cols-12">
            <aside className="relative hidden overflow-hidden bg-scrim p-10 text-white lg:col-span-5 lg:flex lg:flex-col lg:justify-between xl:p-12">
                <div aria-hidden className="pointer-events-none absolute inset-0">
                    <div className="absolute -left-24 -top-24 size-[28rem] rounded-full bg-brand-violet/45 blur-3xl"/>
                    <div className="absolute -bottom-32 -right-20 size-[26rem] rounded-full bg-brand-coral/30 blur-3xl"/>
                    <svg className="absolute inset-0 h-full w-full opacity-30" viewBox="0 0 400 800" preserveAspectRatio="none" fill="none">
                        <path d="M-20 650 C 80 560, 40 470, 150 430 S 320 380, 260 260 S 200 90, 420 40" stroke="url(#vr-route)" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 10"/>
                        <defs>
                            <linearGradient id="vr-route" x1="0" y1="1" x2="1" y2="0">
                                <stop offset="0" stopColor="var(--brand-coral)"/>
                                <stop offset="1" stopColor="var(--brand-violet)"/>
                            </linearGradient>
                        </defs>
                    </svg>
                </div>

                <Link href={href(ROUTES.home())} className="relative z-10 inline-flex min-h-11 items-center self-start rounded-md focus-visible:outline-2 focus-visible:outline-white">
                    <BrandMark inverted/>
                </Link>

                <div className="relative z-10 flex max-w-md flex-col gap-5">
                    <span className="inline-flex self-start rounded-full bg-white/12 px-3 py-1 text-label-sm text-white ring-1 ring-white/20 backdrop-blur">
                        {t("panelBadge")}
                    </span>
                    <h2 className="font-display text-headline-lg text-balance xl:text-display-sm">{t("panelTitle")}</h2>
                    <p className="text-body-md text-pretty text-white/75">{t("panelText")}</p>
                    <ul className="mt-2 flex flex-col gap-3">
                        {points.map(({Icon, label}) => (
                            <li key={label} className="flex items-center gap-3 text-body-sm text-white/90">
                                <span className="grid size-9 place-items-center rounded-full bg-white/10 ring-1 ring-white/15">
                                    <Icon className="size-4"/>
                                </span>
                                {label}
                            </li>
                        ))}
                    </ul>
                </div>
            </aside>

            <main className="flex flex-col items-center px-4 py-6 sm:px-6 lg:col-span-7 lg:justify-center lg:p-10">
                <div className="flex w-full max-w-[440px] flex-col gap-5">
                    <div className="flex items-center justify-between">
                        <Link href={href(ROUTES.home())} className="lg:hidden" aria-label="Verona Running">
                            <BrandMark/>
                        </Link>
                        <Link
                            href={href(ROUTES.home())}
                            className="inline-flex min-h-11 items-center gap-1.5 rounded-md text-label-sm text-on-surface-variant transition-colors hover:text-primary"
                        >
                            <ArrowLeft className="size-4"/>
                            <span>{t("backToSite")}</span>
                        </Link>
                    </div>

                    <div className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest shadow-sm">
                        <GradientStrip/>
                        <div className="flex flex-col gap-6 p-5 sm:p-8">
                            {active && (
                                <nav aria-label={t("tabsAria")} className="grid grid-cols-2 gap-1 rounded-md border border-outline-variant bg-surface-container p-1">
                                    {([["signin", ROUTES.signin(), t("tabSignin")], ["signup", ROUTES.signup(), t("tabSignup")]] as const).map(([key, path, label]) => (
                                        <Link
                                            key={key}
                                            href={href(path)}
                                            aria-current={active === key ? "page" : undefined}
                                            className={cn(
                                                "grid min-h-11 place-items-center rounded-sm text-label-lg transition-colors",
                                                active === key
                                                    ? "bg-surface-container-lowest text-on-surface shadow-sm"
                                                    : "text-on-surface-variant hover:text-on-surface",
                                            )}
                                        >
                                            {label}
                                        </Link>
                                    ))}
                                </nav>
                            )}
                            <header className="space-y-1.5">
                                <h1 className="font-display text-headline-md text-balance text-on-surface">{title}</h1>
                                {subtitle && <p className="text-body-sm text-pretty text-on-surface-variant">{subtitle}</p>}
                            </header>
                            {children}
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
