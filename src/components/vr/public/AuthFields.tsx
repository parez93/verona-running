"use client";

import {ComponentProps, ReactNode, useState} from "react";
import Link from "next/link";
import {Eye, EyeOff, Loader2} from "lucide-react";
import {useTranslations} from "next-intl";
import {cn} from "@/lib/utils";
import {ROUTES} from "@/lib/kRoutes";
import {useLocalePath} from "@/hooks/useLocalePath";

export const authInputClass = (invalid?: boolean) => cn(
    "min-h-11 w-full rounded-md border bg-surface-container-lowest px-4 text-body-md text-on-surface placeholder:text-outline",
    "outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-primary disabled:opacity-60",
    invalid ? "border-error focus:border-error focus:ring-error" : "border-outline",
);

export function AuthField({id, label, error, aside, children}: {
    id: string;
    label: ReactNode;
    error?: ReactNode;
    aside?: ReactNode;
    children: ReactNode;
}) {
    return (
        <div className="flex flex-col gap-1.5">
            <div className="flex min-h-6 items-center justify-between gap-2">
                <label htmlFor={id} className="text-label-sm text-on-surface">{label}</label>
                {aside}
            </div>
            {children}
            {error && <p id={`${id}-error`} role="alert" className="text-body-sm text-error">{error}</p>}
        </div>
    );
}

export function PasswordInput({invalid, className, ...props}: Omit<ComponentProps<"input">, "type"> & { invalid?: boolean }) {
    const t = useTranslations("uiPublic.auth");
    const [show, setShow] = useState(false);
    return (
        <div className="relative">
            <input {...props} type={show ? "text" : "password"} className={cn(authInputClass(invalid), "pr-12", className)}/>
            <button
                type="button"
                onClick={() => setShow((s) => !s)}
                aria-label={show ? t("hidePassword") : t("showPassword")}
                className="absolute right-0 top-0 grid size-11 place-items-center rounded-md text-on-surface-variant transition-colors hover:text-on-surface"
            >
                {show ? <EyeOff className="size-5"/> : <Eye className="size-5"/>}
            </button>
        </div>
    );
}

export function AuthSubmit({loading, loadingLabel, children, variant = "gradient"}: {
    loading?: boolean;
    loadingLabel?: ReactNode;
    children: ReactNode;
    variant?: "gradient" | "solid";
}) {
    return (
        <button
            type="submit"
            disabled={loading}
            className={cn(
                "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md px-6 text-label-lg text-on-primary shadow-sm transition-all",
                "hover:opacity-95 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-70",
                variant === "gradient" ? "bg-gradient-to-r from-primary to-brand-violet" : "bg-primary",
            )}
        >
            {loading && <Loader2 className="size-4 animate-spin"/>}
            <span>{loading && loadingLabel ? loadingLabel : children}</span>
        </button>
    );
}

export function LegalConsent({kind}: { kind: "signin" | "signup" }) {
    const t = useTranslations("uiPublic.auth");
    const {href} = useLocalePath();
    const link = (path: string) => function LegalLink(chunks: ReactNode) {
        return <Link href={href(path)} className="text-primary underline underline-offset-2">{chunks}</Link>;
    };
    return (
        <p className="text-center text-body-sm text-pretty text-on-surface-variant">
            {t.rich(kind === "signin" ? "legalSignin" : "legalSignup", {
                terms: link(ROUTES.termsconditions()),
                privacy: link(ROUTES.privacypolicy()),
                cookie: link(ROUTES.cookiepolicy()),
            })}
        </p>
    );
}
