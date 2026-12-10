"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Cookie } from "lucide-react"
import { useTranslations } from "next-intl"
import { ROUTES } from "@/lib/kRoutes"
import { useLocalePath } from "@/hooks/useLocalePath"

/**
 * Banner informativo GDPR "light" per cookie tecnici.
 * Mostra l'informativa solo al primo accesso e permette di chiuderla.
 * Lo stato viene salvato in localStorage senza utilizzare cookie.
 */
export default function CookieBanner() {
    const t = useTranslations("uiPublic.cookieBanner")
    const { href } = useLocalePath()
    const [isVisible, setIsVisible] = useState<boolean>(false)

    useEffect(() => {
        if (!localStorage.getItem("cookieBannerClosed")) {
            setIsVisible(true)
        }
    }, [])

    const handleClose = (): void => {
        setIsVisible(false)
        localStorage.setItem("cookieBannerClosed", "true")
    }

    if (!isVisible) {
        return null
    }

    return (
        <aside
            aria-label={t("aria")}
            className="fixed inset-x-3 bottom-3 z-50 animate-in slide-in-from-bottom-5 duration-500 sm:inset-x-4 sm:bottom-4"
        >
            <div className="mx-auto flex max-w-[640px] flex-col gap-3 rounded-xl bg-inverse-surface p-4 text-inverse-on-surface shadow-lg sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <div className="flex items-start gap-3">
                    <Cookie className="mt-0.5 size-5 shrink-0 text-inverse-primary" aria-hidden />
                    <p className="text-body-sm text-pretty">
                        {t("text")}{" "}
                        <Link href={href(ROUTES.cookiepolicy())} className="font-semibold text-inverse-primary underline underline-offset-2 hover:no-underline">
                            {t("more")}
                        </Link>
                    </p>
                </div>
                <button
                    type="button"
                    onClick={handleClose}
                    className="min-h-11 shrink-0 rounded-md bg-inverse-primary px-4 text-label-lg text-inverse-surface transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-inverse-primary"
                >
                    {t("accept")}
                </button>
            </div>
        </aside>
    )
}
