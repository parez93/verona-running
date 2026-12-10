"use client";

import {useCallback, useEffect, useMemo, useState} from "react";
import {useLocale, useTranslations} from "next-intl";
import {format} from "date-fns";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {CalendarClock, CalendarDays, CalendarPlus, Copy, ImageOff, ListFilter, MapPin, Pencil, Plus, Trash2, UserMinus, Users} from "lucide-react";
import {toast} from "sonner";
import {
    deleteEventAct,
    deleteRegistrationByIdAct,
    eventListWithRegistrationsAct,
    makeEventAct,
    updateEventAct,
} from "@/app/[locale]/admin/event/actions";
import type {Event, EventInsert, EventUpdate} from "@/types/models/event";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Textarea} from "@/components/ui/textarea";
import {Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle} from "@/components/ui/dialog";
import {Avatar, Chip, EmptyState, ErrorState, Surface} from "@/components/vr/primitives";
import SafeImg from "@/components/vr/SafeImg";
import {eventImage, isPast} from "@/components/vr/eventFormat";
import {
    AdminHeader,
    AdminKpi,
    AdminSearch,
    ConfirmDialog,
    Field,
    IconAction,
    Segmented,
    TableSkeleton,
    tdClass,
    thClass,
} from "@/components/vr/admin/AdminUi";

type RegistrationWithUser = {
    id: number;
    id_event: number;
    id_user: string;
    created_at: string;
    updated_at: string;
    psn_data?: {
        id: string;
        name: string;
        surname: string;
        email: string;
        date_of_birth?: string | null;
        img_base64?: string | null;
        is_admin?: boolean;
    };
};

type EventWithRegs = Event & {
    registrations?: RegistrationWithUser[];
    registrations_count?: number;
};

type DialogMode = "create" | "edit" | null;
type StatusFilter = "all" | "upcoming" | "past";

const EMPTY_FORM = {
    title: "",
    img: "",
    datetime: "",
    info: "",
    route_url: "",
    location_url: "",
    location_label: "",
    distance: 0,
};

const regCount = (e: EventWithRegs) => e.registrations_count ?? e.registrations?.length ?? 0;

const toDateTimeLocal = (value: string) => {
    try {
        return format(new Date(value), "yyyy-MM-dd'T'HH:mm");
    } catch {
        return "";
    }
};

function Thumb({event, className}: { event: Event; className: string }) {
    const src = eventImage(event.img, event.id);
    return (
        <div className={`relative shrink-0 overflow-hidden bg-surface-container ${className}`}>
            <ImageOff className="absolute left-1/2 top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 text-outline"/>
            {src && <SafeImg src={src} alt="" className="relative size-full object-cover"/>}
        </div>
    );
}

export default function AdminEventPage() {
    const t = useTranslations("uiAdmin.events");
    const tc = useTranslations("uiAdmin.common");
    const locale = useLocale();

    const [events, setEvents] = useState<EventWithRegs[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [status, setStatus] = useState<StatusFilter>("all");

    const [dialogMode, setDialogMode] = useState<DialogMode>(null);
    const [editingEvent, setEditingEvent] = useState<Event | null>(null);
    const [eventForm, setEventForm] = useState(EMPTY_FORM);
    const [saving, setSaving] = useState(false);

    const [deleting, setDeleting] = useState<EventWithRegs | null>(null);
    const [busy, setBusy] = useState(false);

    const [regsEvent, setRegsEvent] = useState<EventWithRegs | null>(null);
    const [removingReg, setRemovingReg] = useState<RegistrationWithUser | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        setError(false);
        try {
            setEvents(await eventListWithRegistrationsAct());
        } catch (err) {
            console.error("Error fetching events", err);
            setError(true);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const fmtDate = (iso: string) => {
        const d = new Date(iso);
        if (Number.isNaN(d.getTime())) return "—";
        return d.toLocaleDateString(locale, {weekday: "short", day: "numeric", month: "short", year: "numeric"});
    };
    const fmtTime = (iso: string) => {
        const d = new Date(iso);
        return Number.isNaN(d.getTime()) ? "" : d.toLocaleTimeString(locale, {hour: "2-digit", minute: "2-digit"});
    };
    const fmtDateTime = (iso: string) => `${fmtDate(iso)} · ${fmtTime(iso)}`;

    const upcomingCount = useMemo(() => events.filter(e => !isPast(e.datetime)).length, [events]);

    const filteredEvents = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return events.filter(e => {
            const past = isPast(e.datetime);
            if (status === "upcoming" && past) return false;
            if (status === "past" && !past) return false;
            if (!q) return true;
            return [e.title, e.location_label, e.info].some(v => v?.toLowerCase().includes(q));
        });
    }, [events, searchQuery, status]);

    const openCreate = () => {
        setDialogMode("create");
        setEditingEvent(null);
        setEventForm(EMPTY_FORM);
    };

    const openEdit = (event: Event) => {
        setDialogMode("edit");
        setEditingEvent(event);
        setEventForm({
            title: event.title,
            img: event.img ?? "",
            datetime: toDateTimeLocal(event.datetime),
            info: event.info,
            route_url: event.route_url,
            location_url: event.location_url,
            location_label: event.location_label,
            distance: event.distance,
        });
    };

    const openDuplicate = (event: Event) => {
        setDialogMode("create");
        setEditingEvent(null);
        setEventForm({
            title: event.title,
            img: event.img ?? "",
            datetime: toDateTimeLocal(event.datetime),
            info: event.info,
            route_url: event.route_url,
            location_url: event.location_url,
            location_label: event.location_label,
            distance: event.distance,
        });
    };

    const closeDialog = () => {
        if (saving) return;
        setDialogMode(null);
        setEditingEvent(null);
    };

    const handleSave = async () => {
        if (!eventForm.title.trim() || !eventForm.datetime || !eventForm.location_label.trim()) {
            toast.error(t("form.required"));
            return;
        }
        setSaving(true);
        try {
            if (dialogMode === "create") {
                const now = new Date().toISOString();
                const newEvent: EventInsert = {
                    title: eventForm.title.trim(),
                    img: eventForm.img.trim(),
                    datetime: eventForm.datetime.replace("T", " "),
                    info: eventForm.info.trim(),
                    route_url: eventForm.route_url.trim(),
                    location_url: eventForm.location_url.trim(),
                    location_label: eventForm.location_label.trim(),
                    created_at: now,
                    updated_at: now,
                    distance: eventForm.distance,
                };
                const created = await makeEventAct(newEvent);
                setEvents(prev => [{...created, registrations: [], registrations_count: 0}, ...prev]);
                toast.success(t("toast.created"));
            } else if (dialogMode === "edit" && editingEvent) {
                const current = events.find(e => e.id === editingEvent.id);
                const updatedEvent: EventUpdate = {
                    title: eventForm.title.trim(),
                    img: eventForm.img.trim(),
                    datetime: eventForm.datetime.replace("T", " "),
                    info: eventForm.info.trim(),
                    route_url: eventForm.route_url.trim(),
                    location_url: eventForm.location_url.trim(),
                    location_label: eventForm.location_label.trim(),
                    updated_at: new Date().toISOString(),
                    distance: eventForm.distance,
                    created_at: current?.created_at,
                    id: current?.id,
                };
                const updated = await updateEventAct(updatedEvent);
                setEvents(prev => prev.map(e => (e.id === updated.id ? {...e, ...updated} : e)));
                toast.success(t("toast.updated"));
            }
            setDialogMode(null);
            setEditingEvent(null);
        } catch (err) {
            console.error("handleSave", err);
            toast.error(t("toast.saveError"));
        } finally {
            setSaving(false);
        }
    };

    const confirmDelete = async () => {
        if (!deleting) return;
        setBusy(true);
        try {
            const result = await deleteEventAct(deleting.id);
            if (result.success) {
                setEvents(prev => prev.filter(e => e.id !== deleting.id));
                toast.success(t("toast.deleted"));
            }
            setDeleting(null);
        } catch (err) {
            console.error("deleteEvent", err);
            toast.error(t("toast.deleteError"));
        } finally {
            setBusy(false);
        }
    };

    const confirmRemoveRegistration = async () => {
        if (!removingReg || !regsEvent) return;
        setBusy(true);
        try {
            const res = await deleteRegistrationByIdAct(removingReg.id);
            if (res.success) {
                const regs = (regsEvent.registrations ?? []).filter(r => r.id !== removingReg.id);
                const next = {...regsEvent, registrations: regs, registrations_count: regs.length};
                setRegsEvent(next);
                setEvents(prev => prev.map(e => (e.id === next.id ? next : e)));
                toast.success(t("toast.registrationRemoved"));
            } else {
                toast.error(t("toast.registrationError"));
            }
            setRemovingReg(null);
        } catch (err) {
            console.error(err);
            toast.error(t("toast.registrationError"));
        } finally {
            setBusy(false);
        }
    };

    const statusChip = (iso: string) =>
        isPast(iso) ? <Chip>{t("status.past")}</Chip> : <Chip tone="tertiary">{t("status.upcoming")}</Chip>;

    const regsButton = (event: EventWithRegs) => (
        <button
            type="button"
            onClick={() => setRegsEvent(event)}
            className="inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-full bg-primary/10 px-3 text-label-sm text-primary transition hover:bg-primary/20"
        >
            <Users className="size-4"/>
            {t("registrationsCount", {count: regCount(event)})}
        </button>
    );

    const rowActions = (event: EventWithRegs) => (
        <>
            <IconAction label={t("actions.duplicate")} Icon={Copy} onClick={() => openDuplicate(event)}/>
            <IconAction label={t("actions.edit")} Icon={Pencil} onClick={() => openEdit(event)}/>
            <IconAction label={t("actions.delete")} Icon={Trash2} tone="danger" onClick={() => setDeleting(event)}/>
        </>
    );

    const previewSrc = eventImage(eventForm.img.trim());

    return (
        <div className="flex min-w-0 flex-col gap-5">
            <AdminHeader
                title={t("title")}
                description={t("subtitle")}
                actions={
                    <Button onClick={openCreate} className="w-full sm:w-auto">
                        <Plus/>{t("new")}
                    </Button>
                }
            />

            <section aria-label={t("kpiAria")} className="grid grid-cols-3 gap-3 sm:gap-4">
                <AdminKpi label={t("kpi.total")} value={events.length} Icon={CalendarDays} loading={loading}/>
                <AdminKpi label={t("kpi.upcoming")} value={upcomingCount} Icon={CalendarClock} tone="tertiary" loading={loading}/>
                <AdminKpi label={t("kpi.results")} value={filteredEvents.length} Icon={ListFilter} tone="primary" loading={loading}/>
            </section>

            <section aria-label={t("filtersAria")} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <AdminSearch
                    value={searchQuery}
                    onChange={setSearchQuery}
                    placeholder={t("search")}
                    clearLabel={tc("clearSearch")}
                    className="sm:max-w-md"
                />
                <Segmented
                    label={t("filters.label")}
                    value={status}
                    onChange={setStatus}
                    options={[
                        {value: "all", label: t("filters.all")},
                        {value: "upcoming", label: t("filters.upcoming")},
                        {value: "past", label: t("filters.past")},
                    ]}
                />
            </section>

            {error ? (
                <ErrorState
                    title={t("error.title")}
                    description={t("error.description")}
                    action={<Button variant="outline" onClick={load}>{tc("retry")}</Button>}
                />
            ) : loading ? (
                <Surface className="overflow-hidden"><TableSkeleton/></Surface>
            ) : events.length === 0 ? (
                <EmptyState
                    Icon={CalendarPlus}
                    title={t("empty.title")}
                    description={t("empty.description")}
                    action={<Button onClick={openCreate}><Plus/>{t("new")}</Button>}
                />
            ) : filteredEvents.length === 0 ? (
                <EmptyState Icon={ListFilter} title={t("noResults.title")} description={t("noResults.description")}/>
            ) : (
                <>
                    <Surface className="hidden overflow-hidden md:block">
                        <div className="overflow-x-auto">
                            <table className="w-full border-collapse text-left">
                                <thead>
                                <tr className="border-b border-outline-variant bg-surface-container-low">
                                    <th className={thClass}>{t("table.event")}</th>
                                    <th className={thClass}>{t("table.datetime")}</th>
                                    <th className={thClass}>{t("table.location")}</th>
                                    <th className={thClass}>{t("table.registrations")}</th>
                                    <th className={thClass}>{t("table.status")}</th>
                                    <th className={`${thClass} text-right`}>{t("table.actions")}</th>
                                </tr>
                                </thead>
                                <tbody className="divide-y divide-outline-variant text-body-sm text-on-surface">
                                {filteredEvents.map(event => (
                                    <tr key={event.id} className="transition-colors hover:bg-surface-container-low">
                                        <td className={tdClass}>
                                            <div className="flex min-w-0 items-center gap-3">
                                                <Thumb event={event} className="size-12 rounded-md"/>
                                                <div className="min-w-0">
                                                    <p className="line-clamp-2 font-semibold text-on-surface">{event.title}</p>
                                                    <p className="font-mono text-mono-sm text-on-surface-variant">{t("km", {km: event.distance})}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className={`${tdClass} whitespace-nowrap`}>
                                            <p>{fmtDate(event.datetime)}</p>
                                            <p className="font-mono text-mono-sm text-on-surface-variant">{fmtTime(event.datetime)}</p>
                                        </td>
                                        <td className={`${tdClass} max-w-[220px]`}>
                                            <span className="flex items-center gap-1.5 text-on-surface-variant">
                                                <MapPin className="size-4 shrink-0"/>
                                                <span className="truncate">{event.location_label}</span>
                                            </span>
                                        </td>
                                        <td className={tdClass}>{regsButton(event)}</td>
                                        <td className={tdClass}>{statusChip(event.datetime)}</td>
                                        <td className={tdClass}>
                                            <div className="flex justify-end">{rowActions(event)}</div>
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                    </Surface>

                    <ul className="flex flex-col gap-3 md:hidden">
                        {filteredEvents.map(event => (
                            <li key={event.id}>
                                <Surface className="overflow-hidden">
                                    <div className="flex gap-3 p-4">
                                        <Thumb event={event} className="size-16 rounded-lg"/>
                                        <div className="min-w-0 flex-1 space-y-1">
                                            <div className="flex items-start justify-between gap-2">
                                                <p className="line-clamp-2 font-display text-title-md text-on-surface">{event.title}</p>
                                                {statusChip(event.datetime)}
                                            </div>
                                            <p className="text-body-sm text-on-surface-variant">
                                                {fmtDateTime(event.datetime)} · <span className="font-mono">{t("km", {km: event.distance})}</span>
                                            </p>
                                            <p className="flex items-center gap-1 text-body-sm text-on-surface-variant">
                                                <MapPin className="size-3.5 shrink-0"/>
                                                <span className="truncate">{event.location_label}</span>
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between gap-2 border-t border-outline-variant px-2 py-1 pl-4">
                                        {regsButton(event)}
                                        <div className="flex">{rowActions(event)}</div>
                                    </div>
                                </Surface>
                            </li>
                        ))}
                    </ul>
                </>
            )}

            {/* Create / edit */}
            <Dialog open={dialogMode !== null} onOpenChange={open => !open && closeDialog()}>
                <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-4xl sm:p-8">
                    <DialogHeader className="border-b border-outline-variant pb-4">
                        <DialogTitle className="font-display text-headline-md text-on-surface">
                            {dialogMode === "edit" ? t("form.editTitle") : t("form.createTitle")}
                        </DialogTitle>
                        <DialogDescription>
                            {dialogMode === "edit" ? t("form.editDescription") : t("form.createDescription")}
                        </DialogDescription>
                    </DialogHeader>

                    <form
                        id="event-form"
                        className="grid grid-cols-12 gap-5"
                        onSubmit={e => {
                            e.preventDefault();
                            handleSave();
                        }}
                    >
                        <div className="col-span-12 flex flex-col gap-4 md:col-span-7">
                            <Field label={t("form.title")} htmlFor="ev-title">
                                <Input id="ev-title" value={eventForm.title} placeholder={t("form.titlePlaceholder")}
                                       onChange={e => setEventForm({...eventForm, title: e.target.value})}/>
                            </Field>
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <Field label={t("form.datetime")} htmlFor="ev-datetime">
                                    <Input id="ev-datetime" type="datetime-local" className="font-mono text-mono-sm"
                                           value={eventForm.datetime}
                                           onChange={e => setEventForm({...eventForm, datetime: e.target.value})}/>
                                </Field>
                                <Field label={t("form.distance")} htmlFor="ev-distance">
                                    <Input id="ev-distance" type="number" min={0} step="0.1" className="font-mono text-mono-sm"
                                           value={eventForm.distance}
                                           onChange={e => setEventForm({...eventForm, distance: Number(e.target.value)})}/>
                                </Field>
                            </div>
                            <Field label={t("form.location")} htmlFor="ev-place">
                                <Input id="ev-place" value={eventForm.location_label} placeholder={t("form.locationPlaceholder")}
                                       onChange={e => setEventForm({...eventForm, location_label: e.target.value})}/>
                            </Field>
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <Field label={t("form.maps")} htmlFor="ev-maps">
                                    <Input id="ev-maps" type="url" inputMode="url" className="font-mono text-mono-sm"
                                           placeholder="https://maps.app.goo.gl/…" value={eventForm.location_url}
                                           onChange={e => setEventForm({...eventForm, location_url: e.target.value})}/>
                                </Field>
                                <Field label={t("form.route")} htmlFor="ev-route">
                                    <Input id="ev-route" type="url" inputMode="url" className="font-mono text-mono-sm"
                                           placeholder="https://connect.garmin.com/…" value={eventForm.route_url}
                                           onChange={e => setEventForm({...eventForm, route_url: e.target.value})}/>
                                </Field>
                            </div>
                            <Field label={t("form.image")} htmlFor="ev-image" hint={t("form.imageHint")}>
                                <Input id="ev-image" className="font-mono text-mono-sm" placeholder="https://…"
                                       value={eventForm.img}
                                       onChange={e => setEventForm({...eventForm, img: e.target.value})}/>
                            </Field>
                            <Field label={t("form.description")} htmlFor="ev-md" hint={t("form.descriptionHint")}>
                                <Textarea id="ev-md" rows={7} className="max-h-80 font-mono text-mono-sm"
                                          placeholder={t("form.descriptionPlaceholder")} value={eventForm.info}
                                          onChange={e => setEventForm({...eventForm, info: e.target.value})}/>
                            </Field>
                        </div>

                        <div className="col-span-12 flex flex-col gap-4 md:col-span-5">
                            <div className="flex flex-col gap-1.5">
                                <span className="text-label-sm text-on-surface-variant">{t("form.coverPreview")}</span>
                                <div className="relative aspect-video overflow-hidden rounded-lg border border-outline-variant bg-surface-container">
                                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-body-sm text-on-surface-variant">
                                        <ImageOff className="size-6"/>{t("form.noCover")}
                                    </div>
                                    {previewSrc && <SafeImg key={previewSrc} src={previewSrc} alt="" className="relative size-full object-cover"/>}
                                </div>
                            </div>
                            <div className="flex min-h-0 flex-1 flex-col gap-1.5">
                                <span className="text-label-sm text-on-surface-variant">{t("form.markdownPreview")}</span>
                                <div className="markdown-content max-h-72 min-h-32 flex-1 overflow-y-auto rounded-lg border border-outline-variant bg-surface-container-low p-4 text-body-sm text-on-surface-variant">
                                    {eventForm.info.trim()
                                        ? <ReactMarkdown remarkPlugins={[remarkGfm]}>{eventForm.info}</ReactMarkdown>
                                        : <p className="italic">{t("form.noDescription")}</p>}
                                </div>
                            </div>
                        </div>
                    </form>

                    <DialogFooter className="border-t border-outline-variant pt-4">
                        <Button variant="outline" onClick={closeDialog} disabled={saving}>{tc("cancel")}</Button>
                        <Button type="submit" form="event-form" disabled={saving}>
                            {saving ? tc("saving") : dialogMode === "edit" ? tc("saveChanges") : t("form.create")}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Registrations */}
            <Dialog open={!!regsEvent} onOpenChange={open => !open && setRegsEvent(null)}>
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                    <DialogHeader className="pr-8">
                        <DialogTitle className="font-display text-headline-md text-on-surface">{t("regs.title")}</DialogTitle>
                        <DialogDescription>
                            {regsEvent && `${regsEvent.title} · ${fmtDateTime(regsEvent.datetime)} · ${t("registrationsCount", {count: regCount(regsEvent)})}`}
                        </DialogDescription>
                    </DialogHeader>
                    {regsEvent && ((regsEvent.registrations ?? []).length === 0 ? (
                        <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-outline-variant px-4 py-10 text-center text-body-md text-on-surface-variant">
                            <Users className="size-8 text-outline"/>{t("regs.empty")}
                        </div>
                    ) : (
                        <ul className="divide-y divide-outline-variant rounded-lg border border-outline-variant">
                            {(regsEvent.registrations ?? []).map(reg => (
                                <li key={reg.id} className="flex items-center gap-3 px-3 py-3 sm:px-4">
                                    <Avatar name={reg.psn_data?.name} surname={reg.psn_data?.surname} src={reg.psn_data?.img_base64} size={40}/>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-body-md font-semibold text-on-surface">
                                            {reg.psn_data ? `${reg.psn_data.name} ${reg.psn_data.surname}` : reg.id_user}
                                        </p>
                                        <p className="truncate text-body-sm text-on-surface-variant">{reg.psn_data?.email}</p>
                                        {reg.created_at && (
                                            <p className="text-body-sm text-on-surface-variant">{t("regs.registeredOn", {date: fmtDateTime(reg.created_at)})}</p>
                                        )}
                                    </div>
                                    <IconAction label={t("regs.remove")} Icon={UserMinus} tone="danger" onClick={() => setRemovingReg(reg)}/>
                                </li>
                            ))}
                        </ul>
                    ))}
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setRegsEvent(null)}>{tc("close")}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <ConfirmDialog
                open={!!deleting}
                onOpenChange={open => !open && !busy && setDeleting(null)}
                Icon={Trash2}
                title={t("delete.title")}
                description={deleting ? t("delete.description", {title: deleting.title}) : undefined}
                confirmLabel={t("delete.confirm")}
                cancelLabel={tc("cancel")}
                onConfirm={confirmDelete}
                busy={busy}
            />

            <ConfirmDialog
                open={!!removingReg}
                onOpenChange={open => !open && !busy && setRemovingReg(null)}
                Icon={UserMinus}
                title={t("regs.removeTitle")}
                description={removingReg?.psn_data ? t("regs.removeDescription", {name: `${removingReg.psn_data.name} ${removingReg.psn_data.surname}`}) : undefined}
                confirmLabel={t("regs.remove")}
                cancelLabel={tc("cancel")}
                onConfirm={confirmRemoveRegistration}
                busy={busy}
            />
        </div>
    );
}
