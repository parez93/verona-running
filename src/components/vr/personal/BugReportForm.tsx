"use client";

import {ChangeEvent, DragEvent, FormEvent, ReactNode, useState} from "react";
import Link from "next/link";
import {useTranslations} from "next-intl";
import {CheckCircle2, ImageUp, Lightbulb, Loader2, Send, X} from "lucide-react";
import {toast} from "sonner";
import {makeBugReportAct} from "@/app/[locale]/(private)/bug_report/actions";
import {ROUTES} from "@/lib/kRoutes";
import {cn} from "@/lib/utils";
import {useLocalePath} from "@/hooks/useLocalePath";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";
import {Textarea} from "@/components/ui/textarea";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";
import {PageHeader, Surface} from "@/components/vr/primitives";

const CATEGORIES = ["ui", "functionality", "performance", "security", "other"] as const;
const PRIORITIES = ["low", "medium", "high", "critical"] as const;
const MAX_DESC = 3500;
const MAX_FILE = 800 * 1024;

type FormState = { title: string; description: string; category: string; priority: string; url: string };
const EMPTY: FormState = {title: "", description: "", category: "", priority: "", url: ""};

export function BugReportForm() {
    const t = useTranslations("uiPersonal.bug");
    const {href} = useLocalePath();
    const [formData, setFormData] = useState<FormState>(EMPTY);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [screenshot, setScreenshot] = useState<File | null>(null);
    const [attachment, setAttachment] = useState<string | null>(null);
    const [fileError, setFileError] = useState<string | null>(null);
    const [dragging, setDragging] = useState(false);
    const [showErrors, setShowErrors] = useState(false);
    const [sent, setSent] = useState(false);

    const handleChange = (field: keyof FormState, value: string) => setFormData(prev => ({...prev, [field]: value}));

    const handleFile = (file?: File) => {
        if (!file) return;
        setFileError(null);
        if (!file.type.startsWith("image/")) {
            setFileError(t("fileType"));
            toast.error(t("fileType"));
            return;
        }
        if (file.size > MAX_FILE) {
            setFileError(t("fileSize"));
            toast.error(t("fileSize"));
            return;
        }
        setScreenshot(file);
        const reader = new FileReader();
        reader.onloadend = () => setAttachment(reader.result as string);
        reader.readAsDataURL(file);
    };

    const removeScreenshot = () => {
        setScreenshot(null);
        setAttachment(null);
        setFileError(null);
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!formData.title || !formData.description || !formData.category || !formData.priority) {
            setShowErrors(true);
            toast.error(t("required"));
            return;
        }
        setIsSubmitting(true);
        try {
            await makeBugReportAct({
                title: formData.title,
                description: formData.description,
                category: formData.category,
                priority: formData.priority,
                attachment: attachment,
                url: formData.url,
            });
            toast.success(t("success"), {description: t("successDesc")});
            setFormData(EMPTY);
            removeScreenshot();
            setShowErrors(false);
            setSent(true);
        } catch {
            toast.error(t("error"));
        } finally {
            setIsSubmitting(false);
        }
    };

    const err = (cond: boolean) => showErrors && cond;

    if (sent) {
        return (
            <div className="mx-auto w-full max-w-6xl">
                <PageHeader eyebrow={t("eyebrow")} title={t("title")}/>
                <Surface tone="low" className="mx-auto flex w-full max-w-2xl flex-col items-center gap-5 px-6 py-12 text-center sm:px-10">
                    <span className="grid size-16 place-items-center rounded-full bg-tertiary text-white">
                        <CheckCircle2 className="size-8"/>
                    </span>
                    <div className="space-y-2">
                        <h2 className="font-display text-headline-md text-balance text-on-surface">{t("thanksTitle")}</h2>
                        <p className="text-body-md text-pretty text-on-surface-variant">{t("thanksDesc")}</p>
                    </div>
                    <div className="flex flex-col gap-3 sm:flex-row">
                        <Link href={href(ROUTES.dashboard())} className="inline-flex min-h-11 items-center justify-center rounded-md bg-gradient-to-r from-primary to-brand-violet px-6 text-label-lg text-on-primary shadow-sm hover:opacity-95">
                            {t("backHome")}
                        </Link>
                        <Button variant="outline" onClick={() => setSent(false)}>{t("another")}</Button>
                    </div>
                </Surface>
            </div>
        );
    }

    return (
        <div className="mx-auto w-full max-w-6xl">
            <PageHeader eyebrow={t("eyebrow")} title={t("title")} description={t("description")}/>

            <div className="grid items-start gap-6 lg:grid-cols-12">
                <Surface className="p-5 sm:p-8 lg:col-span-8">
                    <form onSubmit={handleSubmit} aria-label={t("formAria")} className="grid gap-5 sm:grid-cols-2" noValidate>
                        <Field id="bug-title" label={t("titleLabel")} required error={err(!formData.title) ? t("titleError") : null} className="sm:col-span-2">
                            <Input id="bug-title" value={formData.title} placeholder={t("titlePlaceholder")} required
                                   aria-invalid={err(!formData.title) || undefined}
                                   onChange={e => handleChange("title", e.target.value)}/>
                        </Field>

                        <Field id="bug-category" label={t("category")} required error={err(!formData.category) ? t("categoryError") : null}>
                            <Select value={formData.category} onValueChange={v => handleChange("category", v)}>
                                <SelectTrigger id="bug-category" className="w-full" aria-invalid={err(!formData.category) || undefined}>
                                    <SelectValue placeholder={t("categoryPlaceholder")}/>
                                </SelectTrigger>
                                <SelectContent>
                                    {CATEGORIES.map(c => <SelectItem key={c} value={c}>{t(`categories.${c}`)}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </Field>

                        <Field id="bug-url" label={t("url")} muted>
                            <Input id="bug-url" type="url" inputMode="url" value={formData.url} placeholder={t("urlPlaceholder")} className="font-mono"
                                   onChange={e => handleChange("url", e.target.value)}/>
                        </Field>

                        <div className="flex flex-col gap-1.5 sm:col-span-2">
                            <span id="bug-priority-label" className="flex items-center gap-2 text-label-sm text-on-surface">
                                {t("priority")} <span className="text-error" aria-hidden="true">*</span>
                            </span>
                            <div role="radiogroup" aria-labelledby="bug-priority-label" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                {PRIORITIES.map(p => {
                                    const active = formData.priority === p;
                                    return (
                                        <button
                                            key={p}
                                            type="button"
                                            role="radio"
                                            aria-checked={active}
                                            onClick={() => handleChange("priority", p)}
                                            className={cn(
                                                "min-h-11 rounded-md bg-surface-container-low text-label-sm transition-colors",
                                                active ? "border-2 border-primary text-primary" : "border border-outline-variant text-on-surface-variant hover:bg-surface-container",
                                                p === "critical" && active && "border-error text-error",
                                            )}
                                        >
                                            {t(`priorities.${p}`)}
                                        </button>
                                    );
                                })}
                            </div>
                            {err(!formData.priority) && <p className="text-body-sm text-error">{t("priorityError")}</p>}
                        </div>

                        <Field id="bug-desc" label={t("descLabel")} required error={err(!formData.description) ? t("descError") : null} className="sm:col-span-2">
                            <Textarea id="bug-desc" rows={6} value={formData.description} placeholder={t("descPlaceholder")} required className="resize-y"
                                      aria-invalid={err(!formData.description) || undefined}
                                      onChange={e => {
                                          if (e.target.value.length <= MAX_DESC) handleChange("description", e.target.value);
                                      }}/>
                            <div className="flex items-start justify-between gap-3">
                                <p className="text-body-sm text-on-surface-variant">{t("descHint")}</p>
                                <p className={cn("shrink-0 font-mono text-mono-sm tabular-nums", formData.description.length > MAX_DESC - 100 ? "text-error" : "text-on-surface-variant")}>
                                    {formData.description.length}/{MAX_DESC}
                                </p>
                            </div>
                        </Field>

                        <div className="flex flex-col gap-1.5 sm:col-span-2">
                            <span className="text-label-sm text-on-surface">{t("screenshot")}</span>
                            {!screenshot ? (
                                <label
                                    htmlFor="bug-file"
                                    onDragOver={(e: DragEvent) => {
                                        e.preventDefault();
                                        setDragging(true);
                                    }}
                                    onDragLeave={() => setDragging(false)}
                                    onDrop={(e: DragEvent) => {
                                        e.preventDefault();
                                        setDragging(false);
                                        handleFile(e.dataTransfer.files?.[0]);
                                    }}
                                    className={cn(
                                        "flex cursor-pointer flex-col items-center gap-1.5 rounded-md border-2 border-dashed bg-surface-container-low p-6 text-center transition-colors hover:border-primary focus-within:border-primary",
                                        dragging ? "border-primary bg-primary/5" : "border-outline-variant",
                                    )}
                                >
                                    <ImageUp className="size-7 text-primary" aria-hidden="true"/>
                                    <span className="text-label-lg text-on-surface">{t("dropzone")}</span>
                                    <span className="text-body-sm text-on-surface-variant">{t("dropzoneHint")}</span>
                                    <input id="bug-file" type="file" accept="image/png,image/jpeg,image/gif" className="sr-only"
                                           onChange={(e: ChangeEvent<HTMLInputElement>) => {
                                               handleFile(e.target.files?.[0]);
                                               e.target.value = "";
                                           }}/>
                                </label>
                            ) : (
                                <div className="flex items-center gap-3 rounded-md border border-outline-variant bg-surface-container p-2 pr-3">
                                    {attachment && (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img src={attachment} alt={t("previewAlt")} className="size-16 shrink-0 rounded-sm object-cover"/>
                                    )}
                                    <span className="min-w-0 flex-1 truncate font-mono text-mono-sm text-on-surface">
                                        {screenshot.name} ({(screenshot.size / 1024).toFixed(1)} KB)
                                    </span>
                                    <button type="button" onClick={removeScreenshot} aria-label={t("removeFile")}
                                            className="grid size-11 shrink-0 place-items-center rounded-full text-on-surface-variant hover:bg-surface-container-high">
                                        <X className="size-4"/>
                                    </button>
                                </div>
                            )}
                            {fileError && <p className="text-body-sm text-error">{fileError}</p>}
                        </div>

                        <div className="flex justify-end pt-1 sm:col-span-2">
                            <Button type="submit" disabled={isSubmitting} className="h-12 w-full bg-gradient-to-r from-primary to-brand-violet px-8 text-on-primary sm:w-auto">
                                {isSubmitting ? <Loader2 className="size-4 animate-spin"/> : <Send className="size-4"/>}
                                {isSubmitting ? t("submitting") : t("submit")}
                            </Button>
                        </div>
                    </form>
                    <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
                        {isSubmitting ? t("submitting") : ""}
                    </div>
                </Surface>

                <aside className="lg:col-span-4 lg:sticky lg:top-24">
                    <Surface tone="low" className="flex flex-col gap-3 p-5 sm:p-6">
                        <div className="flex items-center gap-2">
                            <span className="grid size-10 place-items-center rounded-full bg-primary/10 text-primary">
                                <Lightbulb className="size-5"/>
                            </span>
                            <h2 className="font-display text-title-md text-on-surface">{t("tipsTitle")}</h2>
                        </div>
                        <ul className="flex list-disc flex-col gap-2 pl-5 text-body-md text-on-surface-variant marker:text-primary">
                            <li>{t("tip1")}</li>
                            <li>{t("tip2")}</li>
                            <li>{t("tip3")}</li>
                            <li>{t("tip4")}</li>
                        </ul>
                    </Surface>
                </aside>
            </div>
        </div>
    );
}

function Field({id, label, required, muted, error, className, children}: {
    id: string;
    label: string;
    required?: boolean;
    muted?: boolean;
    error?: string | null;
    className?: string;
    children: ReactNode;
}) {
    return (
        <div className={cn("flex flex-col gap-1.5", className)}>
            <Label htmlFor={id} className={cn("text-label-sm", muted ? "text-on-surface-variant" : "text-on-surface")}>
                {label}{required && <span className="text-error" aria-hidden="true">*</span>}
            </Label>
            {children}
            {error && <p className="text-body-sm text-error">{error}</p>}
        </div>
    );
}
