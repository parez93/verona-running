import {ComponentProps, ReactNode} from "react";
import type {LucideIcon} from "lucide-react";
import {AlertTriangle} from "lucide-react";
import {cn} from "@/lib/utils";

export function Surface({className, tone = "lowest", ...props}: ComponentProps<"div"> & { tone?: "lowest" | "low" | "base" }) {
    return (
        <div
            className={cn(
                "rounded-xl border border-outline-variant",
                tone === "lowest" && "bg-surface-container-lowest",
                tone === "low" && "bg-surface-container-low",
                tone === "base" && "bg-surface-container",
                className,
            )}
            {...props}
        />
    );
}

export function GradientStrip({className}: { className?: string }) {
    return <div className={cn("h-1 w-full bg-gradient-to-r from-brand-coral via-brand-violet to-primary", className)}/>;
}

export function PageHeader({eyebrow, title, description, actions, className}: {
    eyebrow?: ReactNode;
    title: ReactNode;
    description?: ReactNode;
    actions?: ReactNode;
    className?: string;
}) {
    return (
        <header className={cn("mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between lg:mb-8", className)}>
            <div className="min-w-0 space-y-1.5">
                {eyebrow && <p className="text-label-sm uppercase tracking-wider text-primary">{eyebrow}</p>}
                <h1 className="font-display text-headline-lg text-balance text-on-surface sm:text-display-sm">{title}</h1>
                {description && <p className="max-w-2xl text-body-md text-pretty text-on-surface-variant">{description}</p>}
            </div>
            {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
        </header>
    );
}

export function ProgressBar({value, className, tone = "gradient", label}: {
    value: number;
    className?: string;
    tone?: "gradient" | "coral" | "tertiary" | "primary";
    label?: string;
}) {
    const v = Math.max(0, Math.min(100, value));
    return (
        <div
            role="progressbar"
            aria-valuenow={Math.round(v)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={label}
            className={cn("h-3 w-full overflow-hidden rounded-full bg-surface-container-highest", className)}
        >
            <div
                className={cn(
                    "h-full rounded-full transition-[width] duration-700 ease-out",
                    tone === "gradient" && "bg-gradient-to-r from-brand-coral via-brand-violet to-primary",
                    tone === "coral" && "bg-brand-coral",
                    tone === "tertiary" && "bg-tertiary",
                    tone === "primary" && "bg-primary",
                )}
                style={{width: `${v}%`}}
            />
        </div>
    );
}

export function Ring({value, size = 112, stroke = 10, children, label}: {
    value: number;
    size?: number;
    stroke?: number;
    children?: ReactNode;
    label?: string;
}) {
    const r = (size - stroke) / 2;
    const c = 2 * Math.PI * r;
    const v = Math.max(0, Math.min(100, value));
    const id = `ring-${size}-${stroke}`;
    return (
        <div className="relative grid place-items-center" style={{width: size, height: size}} role="img" aria-label={label}>
            <svg width={size} height={size} className="-rotate-90">
                <defs>
                    <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="var(--brand-coral)"/>
                        <stop offset="55%" stopColor="var(--brand-violet)"/>
                        <stop offset="100%" stopColor="var(--primary)"/>
                    </linearGradient>
                </defs>
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-container-highest)" strokeWidth={stroke}/>
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={r}
                    fill="none"
                    stroke={`url(#${id})`}
                    strokeWidth={stroke}
                    strokeLinecap="round"
                    strokeDasharray={c}
                    strokeDashoffset={c - (v / 100) * c}
                    className="transition-[stroke-dashoffset] duration-700 ease-out"
                />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
        </div>
    );
}

export function Chip({children, className, tone = "neutral"}: {
    children: ReactNode;
    className?: string;
    tone?: "neutral" | "primary" | "coral" | "tertiary" | "solid" | "error";
}) {
    return (
        <span
            className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-label-sm",
                tone === "neutral" && "bg-surface-container text-on-surface-variant",
                tone === "primary" && "bg-primary/10 text-primary",
                tone === "coral" && "bg-brand-coral text-white",
                tone === "tertiary" && "bg-tertiary/12 text-tertiary",
                tone === "solid" && "bg-primary text-on-primary",
                tone === "error" && "bg-error/10 text-error",
                className,
            )}
        >
            {children}
        </span>
    );
}

export function Skeleton({className}: { className?: string }) {
    return <div className={cn("animate-pulse rounded-md bg-surface-container", className)}/>;
}

export function EmptyState({Icon, title, description, action, className, badge}: {
    Icon: LucideIcon;
    title: ReactNode;
    description?: ReactNode;
    action?: ReactNode;
    badge?: ReactNode;
    className?: string;
}) {
    return (
        <Surface className={cn("overflow-hidden border-dashed", className)}>
            <GradientStrip/>
            <div className="flex flex-col items-center gap-4 px-6 py-10 text-center sm:px-10">
                <span className="grid size-16 place-items-center rounded-full bg-surface-container text-primary">
                    <Icon className="size-8"/>
                </span>
                {badge}
                <h2 className="font-display text-headline-md text-balance text-on-surface">{title}</h2>
                {description && <p className="max-w-md text-body-md text-pretty text-on-surface-variant">{description}</p>}
                {action}
            </div>
        </Surface>
    );
}

export function ErrorState({title, description, action}: { title: ReactNode; description?: ReactNode; action?: ReactNode }) {
    return (
        <Surface className="flex flex-col items-center gap-3 px-6 py-10 text-center">
            <span className="grid size-14 place-items-center rounded-full bg-error/10 text-error">
                <AlertTriangle className="size-7"/>
            </span>
            <h2 className="font-display text-title-md text-on-surface">{title}</h2>
            {description && <p className="max-w-md text-body-md text-on-surface-variant">{description}</p>}
            {action}
        </Surface>
    );
}

export function Kpi({value, unit, label, className}: { value: ReactNode; unit?: ReactNode; label: ReactNode; className?: string }) {
    return (
        <div className={cn("min-w-0", className)}>
            <p className="font-mono text-mono-kpi tabular-nums leading-none text-on-surface">
                {value}
                {unit && <span className="ml-1 font-sans text-body-sm font-normal text-on-surface-variant">{unit}</span>}
            </p>
            <p className="mt-1.5 text-label-sm text-on-surface-variant">{label}</p>
        </div>
    );
}

export function SectionTitle({children, action, className}: { children: ReactNode; action?: ReactNode; className?: string }) {
    return (
        <div className={cn("flex items-center justify-between gap-3", className)}>
            <h2 className="font-display text-title-md text-on-surface">{children}</h2>
            {action}
        </div>
    );
}

export function Avatar({name, surname, src, size = 36, className}: {
    name?: string | null;
    surname?: string | null;
    src?: string | null;
    size?: number;
    className?: string;
}) {
    const initials = `${(name ?? "").trim().charAt(0)}${(surname ?? "").trim().charAt(0)}`.toUpperCase() || "?";
    const url = src ? (src.startsWith("data:") || src.startsWith("http") ? src : `data:image/jpeg;base64,${src}`) : null;
    return url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className={cn("shrink-0 rounded-full object-cover", className)} style={{width: size, height: size}}/>
    ) : (
        <span
            className={cn("grid shrink-0 place-items-center rounded-full bg-primary/15 font-display font-bold text-primary", className)}
            style={{width: size, height: size, fontSize: Math.max(11, size * 0.36)}}
        >
            {initials}
        </span>
    );
}
