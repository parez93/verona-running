"use client";
import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { ROUTES } from "@/lib/kRoutes";
import { cn } from "@/lib/utils";
import { useLocalePath } from "@/hooks/useLocalePath";
import { AuthField, AuthSubmit, LegalConsent, PasswordInput, authInputClass } from "@/components/vr/public/AuthFields";

// Action lato client per creare account (può chiamare la tua API /api/auth/signup)
async function signUpAction(email: string, password: string, surname: string, name: string) {
    try {
        const res = await fetch("/api/auth/signup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password, name, surname }),
        });

        console.log('.....', res);
        if (!res.ok) {
            const result = await res.json();
            return { success: false, message: result?.error || "Errore imprevisto" };
        }

        return await res.json(); // { success: true, needsConfirmation: boolean }
    } catch (err: any) {
        return { success: false, message: err.message };
    }
}

export default function SignUpForm() {
    const t = useTranslations("auth.signup");
    const tp = useTranslations("uiPublic.auth");
    const { href } = useLocalePath();
    const router = useRouter();
    const { locale } = useParams() as { locale: string };

    const [formData, setFormData] = useState({ name: "", surname: "", email: "", password: "", confirmPassword: "" });
    const [errors, setErrors] = useState({ name: "", surname: "", email: "", password: "", confirmPassword: "" });
    const [isLoading, setIsLoading] = useState(false);

    const validateField = (name: string, value: string) => {
        switch (name) {
            case "name": return value.trim() === "" ? t("validation.name_required") : "";
            case "surname": return value.trim() === "" ? t("validation.surname_required") : "";
            case "email":
                if (value.trim() === "") return t("validation.email_required");
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return t("validation.email_invalid");
                return "";
            case "password":
                if (value === "") return t("validation.password_required");
                if (value.length < 8) return t("validation.password_min_length");
                return "";
            case "confirmPassword":
                if (value === "") return t("validation.confirm_password_required");
                if (value !== formData.password) return t("validation.passwords_dont_match");
                return "";
            default: return "";
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));

        if (errors[name as keyof typeof errors]) setErrors(prev => ({ ...prev, [name]: "" }));
        if (name === "password" && errors.confirmPassword) setErrors(prev => ({ ...prev, confirmPassword: "" }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        const newErrors = Object.keys(formData).reduce((acc, key) => {
            acc[key as keyof typeof acc] = validateField(key, formData[key as keyof typeof formData]);
            return acc;
        }, {} as typeof errors);

        setErrors(newErrors);
        if (Object.values(newErrors).some(e => e)) return;

        try {
            setIsLoading(true);
            const result = await signUpAction(formData.email.trim(), formData.password, formData.surname, formData.name);

            //console.log(result)
            if (result?.success == false) {
                toast.error(t("errors.registration_failed"), { description: result.message });
                return;
            }

            if (result.needsConfirmation) {
                toast.success(t("success.verification_sent"), { description: t("success.account_created") });
            } else {
                toast.success(t("success.account_created"));
            }

            router.push(ROUTES.signin());
        } catch {
            toast.error(t("errors.registration_failed"));
        } finally {
            setIsLoading(false);
        }
    };

    type Field = keyof typeof formData;
    const autoComplete: Record<Field, string> = {
        name: "given-name",
        surname: "family-name",
        email: "email",
        password: "new-password",
        confirmPassword: "new-password",
    };

    const renderField = (field: Field) => {
        const error = errors[field];
        const common = {
            id: field,
            name: field,
            value: formData[field],
            onChange: handleInputChange,
            placeholder: t(`fields.${field}.placeholder`),
            autoComplete: autoComplete[field],
            "aria-invalid": !!error,
            "aria-describedby": error ? `${field}-error` : undefined,
        };
        return (
            <AuthField key={field} id={field} label={t(`fields.${field}.label`)} error={error}>
                {field === "password" || field === "confirmPassword" ? (
                    <PasswordInput {...common} invalid={!!error}/>
                ) : (
                    <input {...common} type="text" inputMode={field === "email" ? "email" : undefined} className={authInputClass(!!error)}/>
                )}
                {field === "password" && <PasswordStrength value={formData.password}/>}
            </AuthField>
        );
    };

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-3">
                {renderField("name")}
                {renderField("surname")}
            </div>
            {renderField("email")}
            {renderField("password")}
            {renderField("confirmPassword")}

            <AuthSubmit loading={isLoading} loadingLabel={t("buttons.creating")}>
                {tp("signupCta")}
            </AuthSubmit>

            <p className="text-center text-body-sm text-on-surface-variant">
                {t("loginPrompt")}{" "}
                <Link href={href(ROUTES.signin())} className="inline-flex min-h-11 items-center px-1 text-label-sm text-primary hover:underline">
                    {t("loginLink")}
                </Link>
            </p>

            <LegalConsent kind="signup"/>
        </form>
    );
}

function PasswordStrength({value}: { value: string }) {
    const tp = useTranslations("uiPublic.auth");
    const level = value.length === 0 ? 0 : value.length < 8 ? 1 : value.length < 12 ? 2 : 3;
    const label = [tp("passwordHint"), tp("strengthWeak"), tp("strengthMedium"), tp("strengthStrong")][level];
    const tone = ["", "bg-error", "bg-brand-coral", "bg-tertiary"][level];
    return (
        <div className="flex items-center gap-3 pt-1" aria-live="polite">
            <div className="grid flex-1 grid-cols-3 gap-1">
                {[1, 2, 3].map((i) => (
                    <span key={i} className={cn("h-1.5 rounded-full", i <= level ? tone : "bg-surface-container-highest")}/>
                ))}
            </div>
            <span className="text-label-sm text-on-surface-variant">{label}</span>
        </div>
    );
}
