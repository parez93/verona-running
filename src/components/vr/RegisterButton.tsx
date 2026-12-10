"use client";

import {useState, useTransition} from "react";
import {CheckCircle2, Footprints, Loader2} from "lucide-react";
import {useTranslations} from "next-intl";
import {toast} from "sonner";
import {cn} from "@/lib/utils";
import {deleteRegistrationAct, makeRegistrationAct} from "@/app/[locale]/(private)/event/actions";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type Props = {
    eventId: number;
    registered: boolean;
    past?: boolean;
    onChange?: (registered: boolean) => void;
    className?: string;
    size?: "md" | "lg";
    fullWidth?: boolean;
};

export function RegisterButton({eventId, registered, past = false, onChange, className, size = "lg", fullWidth}: Props) {
    const t = useTranslations("ui.register");
    const [pending, startTransition] = useTransition();
    const [confirmOpen, setConfirmOpen] = useState(false);

    const register = () => startTransition(async () => {
        try {
            await makeRegistrationAct(eventId);
            toast.success(t("success"));
            onChange?.(true);
        } catch {
            toast.error(t("error"));
        }
    });

    const unregister = () => startTransition(async () => {
        try {
            await deleteRegistrationAct(eventId);
            toast(t("undoSuccess"));
            onChange?.(false);
        } catch {
            toast.error(t("undoError"));
        }
    });

    const base = cn(
        "inline-flex shrink-0 items-center justify-center gap-2 rounded-md px-6 text-label-lg transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60",
        size === "lg" ? "min-h-12" : "min-h-11",
        fullWidth && "w-full",
    );

    if (past) {
        return (
            <span className={cn(base, "bg-surface-container text-on-surface-variant", className)}>
                {registered && <CheckCircle2 className="size-5 text-tertiary"/>}
                {t("closed")}
            </span>
        );
    }

    return (
        <div className={cn("flex flex-wrap items-center gap-2", fullWidth && "w-full flex-col items-stretch sm:flex-row sm:items-center", className)}>
            {registered ? (
                <span className={cn(base, "bg-tertiary text-on-tertiary")} aria-live="polite">
                    <CheckCircle2 className="size-5"/>{t("registered")}
                </span>
            ) : (
                <button
                    type="button"
                    disabled={pending}
                    onClick={register}
                    className={cn(base, "bg-gradient-to-r from-primary to-brand-violet text-on-primary shadow-sm hover:opacity-95 active:scale-[0.985]")}
                >
                    {pending ? <Loader2 className="size-5 animate-spin"/> : <Footprints className="size-5"/>}
                    {t("cta")}
                </button>
            )}
            {registered && (
                <button
                    type="button"
                    disabled={pending}
                    onClick={() => setConfirmOpen(true)}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-3 text-label-sm text-on-surface-variant transition-colors hover:text-error"
                >
                    {pending && <Loader2 className="size-4 animate-spin"/>}
                    {t("cancel")}
                </button>
            )}
            <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader className="items-center text-center sm:items-start sm:text-left">
                        <AlertDialogTitle>{t("confirmTitle")}</AlertDialogTitle>
                        <AlertDialogDescription>{t("confirmText")}</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="min-h-11">{t("confirmNo")}</AlertDialogCancel>
                        <AlertDialogAction className="min-h-11 bg-error bg-none text-on-error hover:bg-error/90" onClick={unregister}>
                            {t("confirmYes")}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
