"use client";

import {useState} from "react";
import {useForm} from "react-hook-form";
import {z} from "zod";
import {zodResolver} from "@hookform/resolvers/zod";
import {useTranslations} from "next-intl";
import Link from "next/link";
import {toast} from "sonner";
import {ArrowLeft, MailCheck} from "lucide-react";
import {ROUTES} from "@/lib/kRoutes";
import {useLocalePath} from "@/hooks/useLocalePath";
import {AuthField, AuthSubmit, authInputClass} from "@/components/vr/public/AuthFields";

interface ForgotPasswordFormProps {
    locale: string;
}

// Definiamo lo schema Zod per la validazione
const forgotSchema = (t: any) =>
    z.object({
        email: z.string().nonempty(t("validation.email_required")).email(t("validation.email_invalid")),
    });

type ForgotPasswordFormData = z.infer<ReturnType<typeof forgotSchema>>;

export const ForgotPasswordForm = ({locale}: ForgotPasswordFormProps) => {
    const t = useTranslations("auth.forgot_password");
    const tp = useTranslations("uiPublic.auth");
    const {href} = useLocalePath();
    const [isLoading, setIsLoading] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);

    const {
        register,
        handleSubmit,
        formState: {errors},
    } = useForm<ForgotPasswordFormData>({
        resolver: zodResolver(forgotSchema(t)),
    });

    const onSubmit = async (data: ForgotPasswordFormData) => {
        setIsLoading(true);
        try {
            const res = await fetch("/api/forgot-password", {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify(data),
            });

            if (!res.ok) throw await res.json();
            setIsSuccess(true);
            toast.success(t("messages.success"));
        } catch (err: any) {
            toast.error(err?.error || t("messages.error"));
        } finally {
            setIsLoading(false);
        }
    };

    if (isSuccess) {
        return (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-outline-variant bg-surface-container-low p-6 text-center" role="status">
                <span className="grid size-12 place-items-center rounded-full bg-tertiary text-on-tertiary">
                    <MailCheck className="size-6"/>
                </span>
                <h2 className="font-display text-headline-sm text-on-surface">{tp("checkEmailTitle")}</h2>
                <p className="text-body-sm text-pretty text-on-surface-variant">{tp("checkEmailText")}</p>
                <Link
                    href={href(ROUTES.signin())}
                    className="mt-1 inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-6 text-label-lg text-on-primary transition-opacity hover:opacity-95"
                >
                    {tp("backToSignin")}
                </Link>
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
            <AuthField id="email" label={t("fields.email.label")} error={errors.email?.message}>
                <input
                    type="email"
                    id="email"
                    autoComplete="email"
                    {...register("email")}
                    placeholder={t("fields.email.placeholder")}
                    className={authInputClass(!!errors.email)}
                    disabled={isLoading}
                    aria-invalid={!!errors.email}
                    aria-describedby={errors.email ? "email-error" : undefined}
                />
            </AuthField>

            <AuthSubmit loading={isLoading} loadingLabel={t("actions.sending")} variant="solid">
                {tp("sendLink")}
            </AuthSubmit>

            <Link
                href={href(ROUTES.signin())}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 self-center rounded-md px-2 text-label-sm text-primary hover:underline"
            >
                <ArrowLeft className="size-4"/>
                {tp("backToSignin")}
            </Link>
        </form>
    );
};
