"use client";

import {ComponentProps, ReactNode} from "react";
import type {LucideIcon} from "lucide-react";
import {Search, X} from "lucide-react";
import {cn} from "@/lib/utils";
import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";
import {Skeleton} from "@/components/vr/primitives";
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {Button} from "@/components/ui/button";

export function AdminHeader({title, description, actions}: { title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
    return (
        <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0 space-y-1">
                <h1 className="font-display text-headline-lg text-balance text-on-surface">{title}</h1>
                {description && <p className="max-w-2xl text-body-md text-on-surface-variant">{description}</p>}
            </div>
            {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
        </header>
    );
}

export function AdminKpi({label, value, Icon, tone = "neutral", loading, className}: {
    label: ReactNode;
    value: ReactNode;
    Icon: LucideIcon;
    tone?: "neutral" | "primary" | "tertiary" | "coral";
    loading?: boolean;
    className?: string;
}) {
    return (
        <div className={cn("flex min-w-0 items-center justify-between gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-3 sm:p-5", className)}>
            <div className="min-w-0">
                <p className="line-clamp-2 text-label-sm text-on-surface-variant">{label}</p>
                {loading ? (
                    <Skeleton className="mt-2 h-8 w-14"/>
                ) : (
                    <p className={cn(
                        "mt-1 truncate font-mono text-mono-kpi tabular-nums",
                        tone === "neutral" && "text-on-surface",
                        tone === "primary" && "text-primary",
                        tone === "tertiary" && "text-tertiary",
                        tone === "coral" && "text-brand-coral",
                    )}>{value}</p>
                )}
            </div>
            <span className={cn(
                "hidden size-10 shrink-0 place-items-center rounded-full sm:grid",
                tone === "neutral" && "bg-surface-container text-on-surface-variant",
                tone === "primary" && "bg-primary/10 text-primary",
                tone === "tertiary" && "bg-tertiary/15 text-tertiary",
                tone === "coral" && "bg-brand-coral/15 text-brand-coral",
            )}>
                <Icon className="size-5"/>
            </span>
        </div>
    );
}

export function AdminSearch({value, onChange, placeholder, clearLabel, className}: {
    value: string;
    onChange: (v: string) => void;
    placeholder: string;
    clearLabel: string;
    className?: string;
}) {
    return (
        <div className={cn("relative min-w-0 flex-1", className)}>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-on-surface-variant"/>
            <Input
                type="search"
                value={value}
                onChange={e => onChange(e.target.value)}
                placeholder={placeholder}
                aria-label={placeholder}
                className="pl-10 pr-10 [&::-webkit-search-cancel-button]:hidden"
            />
            {value && (
                <button
                    type="button"
                    onClick={() => onChange("")}
                    aria-label={clearLabel}
                    className="absolute right-1 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-on-surface-variant hover:bg-surface-container"
                >
                    <X className="size-4"/>
                </button>
            )}
        </div>
    );
}

export function Segmented<T extends string>({value, onChange, options, label}: {
    value: T;
    onChange: (v: T) => void;
    options: { value: T; label: ReactNode }[];
    label: string;
}) {
    return (
        <div role="tablist" aria-label={label} className="inline-flex w-full rounded-md border border-outline-variant bg-surface-container p-1 sm:w-auto">
            {options.map(o => (
                <button
                    key={o.value}
                    type="button"
                    role="tab"
                    aria-selected={value === o.value}
                    onClick={() => onChange(o.value)}
                    className={cn(
                        "min-h-9 flex-1 rounded-sm px-4 text-label-sm transition sm:flex-none",
                        value === o.value
                            ? "bg-surface-container-lowest text-on-surface shadow-sm"
                            : "text-on-surface-variant hover:text-on-surface",
                    )}
                >
                    {o.label}
                </button>
            ))}
        </div>
    );
}

export function Field({label, htmlFor, hint, children, className}: {
    label: ReactNode;
    htmlFor?: string;
    hint?: ReactNode;
    children: ReactNode;
    className?: string;
}) {
    return (
        <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
            <Label htmlFor={htmlFor} className="text-label-sm text-on-surface">{label}</Label>
            {children}
            {hint && <p className="text-body-sm text-on-surface-variant">{hint}</p>}
        </div>
    );
}

export function IconAction({label, Icon, tone = "neutral", className, ...props}: ComponentProps<"button"> & {
    label: string;
    Icon: LucideIcon;
    tone?: "neutral" | "danger";
}) {
    return (
        <button
            type="button"
            title={label}
            aria-label={label}
            className={cn(
                "grid size-11 shrink-0 place-items-center rounded-full transition disabled:opacity-50",
                tone === "neutral" && "text-on-surface-variant hover:bg-surface-container hover:text-primary",
                tone === "danger" && "text-on-surface-variant hover:bg-error/10 hover:text-error",
                className,
            )}
            {...props}
        >
            <Icon className="size-5"/>
        </button>
    );
}

export function ConfirmDialog({open, onOpenChange, title, description, confirmLabel, cancelLabel, onConfirm, busy, Icon}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: ReactNode;
    description?: ReactNode;
    confirmLabel: ReactNode;
    cancelLabel: ReactNode;
    onConfirm: () => void;
    busy?: boolean;
    Icon: LucideIcon;
}) {
    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            <AlertDialogContent>
                <AlertDialogHeader className="flex-row items-start gap-4 text-left sm:text-left">
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-error/10 text-error">
                        <Icon className="size-5"/>
                    </span>
                    <div className="min-w-0 space-y-1.5">
                        <AlertDialogTitle>{title}</AlertDialogTitle>
                        {description && <AlertDialogDescription className="break-words">{description}</AlertDialogDescription>}
                    </div>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={busy}>{cancelLabel}</AlertDialogCancel>
                    <Button variant="destructive" disabled={busy} onClick={onConfirm}>{confirmLabel}</Button>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}

export function TableSkeleton({rows = 5}: { rows?: number }) {
    return (
        <div className="divide-y divide-outline-variant" aria-busy="true">
            {Array.from({length: rows}, (_, i) => (
                <div key={i} className="flex items-center gap-4 px-4 py-4">
                    <Skeleton className="size-12 rounded-md"/>
                    <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-1/3"/>
                        <Skeleton className="h-3 w-1/5"/>
                    </div>
                    <Skeleton className="hidden h-8 w-24 rounded-full sm:block"/>
                </div>
            ))}
        </div>
    );
}

export const thClass = "px-4 py-3 text-left text-label-sm font-semibold text-on-surface-variant";
export const tdClass = "px-4 py-3 align-middle";
