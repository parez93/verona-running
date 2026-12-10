'use client';
import React, { useState } from 'react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { toast } from 'sonner';
import { ROUTES } from '@/lib/kRoutes';
import { useLocalePath } from '@/hooks/useLocalePath';
import { AuthField, AuthSubmit, LegalConsent, PasswordInput, authInputClass } from '@/components/vr/public/AuthFields';

export default function SignInForm() {
    const t = useTranslations('auth');
    const tp = useTranslations('uiPublic.auth');
    const { href } = useLocalePath();
    const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
    const [isLoading, setIsLoading] = useState(false);

    const validateForm = (formData: FormData) => {
        const newErrors: typeof errors = {};
        const email = formData.get('email') as string;
        const password = formData.get('password') as string;

        if (!email) newErrors.email = t('validation.invalid_email');
        if (!password) newErrors.password = t('validation.required');

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (formData: FormData) => {
        setIsLoading(true);
        if (!validateForm(formData)) return setIsLoading(false);

        try {
            const res = await fetch('/api/auth/signin', {
                method: 'POST',
                body: JSON.stringify({
                    email: formData.get('email'),
                    password: formData.get('password'),
                    rememberMe: formData.get('rememberMe') === 'on',
                }),
                headers: { 'Content-Type': 'application/json' },
            });
            const result = await res.json();

            if (!res.ok) throw new Error(result.error || t('login_failed'));

            //toast.success(t('login_success'));
            window.location.href = ROUTES.dashboard();
        } catch (err) {
            toast.error(t('login_failed'), { description: err instanceof Error ? err.message : String(err) });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                handleSubmit(new FormData(e.currentTarget));
            }}
            className="flex flex-col gap-5"
        >
            <AuthField id="email" label={t("login.email_label")} error={errors.email}>
                <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder={t("login.email_placeholder")}
                    className={authInputClass(!!errors.email)}
                    aria-invalid={!!errors.email}
                    aria-describedby={errors.email ? "email-error" : undefined}
                />
            </AuthField>

            <AuthField
                id="password"
                label={t("login.password_label")}
                error={errors.password}
                aside={
                    <Link href={href(ROUTES.forgotPassword())} className="inline-flex min-h-6 items-center text-label-sm text-primary hover:underline">
                        {t("login.forgot_password_link")}
                    </Link>
                }
            >
                <PasswordInput
                    id="password"
                    name="password"
                    autoComplete="current-password"
                    placeholder={t("login.password_placeholder")}
                    invalid={!!errors.password}
                    aria-invalid={!!errors.password}
                    aria-describedby={errors.password ? "password-error" : undefined}
                />
            </AuthField>

            <label className="inline-flex min-h-11 cursor-pointer items-center gap-3">
                <input type="checkbox" name="rememberMe" className="size-5 rounded-sm border-outline accent-primary"/>
                <span className="text-body-sm text-on-surface">{tp("rememberMe")}</span>
            </label>

            <AuthSubmit loading={isLoading} loadingLabel={t("login.signing_in")}>
                {tp("signinCta")}
            </AuthSubmit>

            <p className="text-center text-body-sm text-on-surface-variant">
                {tp("noAccount")}{" "}
                <Link href={href(ROUTES.signup())} className="inline-flex min-h-11 items-center px-1 text-label-sm text-primary hover:underline">
                    {tp("signupFree")}
                </Link>
            </p>

            <LegalConsent kind="signin"/>
        </form>
    );
}
