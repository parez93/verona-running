import Link from "next/link";
import {Compass} from "lucide-react";

const COPY = {
    it: {title: "Hai sbagliato percorso", text: "La pagina che cerchi non esiste o è stata spostata. Nessun problema: si torna al ritrovo e si riparte insieme.", cta: "Torna alla home"},
    en: {title: "Wrong turn", text: "The page you're looking for doesn't exist or has moved. No worries: head back to the meeting point and we'll start again together.", cta: "Back to home"},
};

export default function NotFoundView({locale = "it"}: { locale?: string }) {
    const c = COPY[locale === "en" ? "en" : "it"];
    return (
        <main className="relative grid min-h-dvh place-items-center overflow-hidden bg-surface px-4 py-16">
            <div aria-hidden className="pointer-events-none absolute -left-24 -top-24 size-80 rounded-full bg-brand-violet/15 blur-3xl"/>
            <div aria-hidden className="pointer-events-none absolute -bottom-24 -right-24 size-80 rounded-full bg-brand-coral/15 blur-3xl"/>
            <div className="relative w-full max-w-lg overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest text-center shadow-sm">
                <div className="h-1 w-full bg-gradient-to-r from-brand-coral via-brand-violet to-primary"/>
                <div className="flex flex-col items-center gap-4 px-6 py-12 sm:px-10">
                    <p className="bg-gradient-to-r from-brand-coral via-brand-violet to-primary bg-clip-text font-display text-[96px] font-extrabold leading-none text-transparent">404</p>
                    <span className="grid size-14 place-items-center rounded-full bg-surface-container text-primary"><Compass className="size-7"/></span>
                    <h1 className="font-display text-headline-lg text-on-surface">{c.title}</h1>
                    <p className="max-w-sm text-body-md text-pretty text-on-surface-variant">{c.text}</p>
                    <Link href={`/${locale}`} className="mt-2 inline-flex min-h-12 items-center rounded-md bg-gradient-to-r from-primary to-brand-violet px-6 text-label-lg text-on-primary shadow-sm hover:opacity-95">
                        {c.cta}
                    </Link>
                </div>
            </div>
        </main>
    );
}
