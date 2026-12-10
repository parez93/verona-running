"use client";

import {useCallback, useEffect, useMemo, useState} from "react";
import {useLocale, useTranslations} from "next-intl";
import {format} from "date-fns";
import {Copy, History, ListFilter, Pencil, Trash2, UserRoundX, Users} from "lucide-react";
import {toast} from "sonner";
import type {User, UserUpdate} from "@/types/models/user";
import {deleteUserAct, updateUserAct, userListAct} from "@/app/[locale]/admin/user/actions";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle} from "@/components/ui/dialog";
import {Avatar, Chip, EmptyState, ErrorState, Surface} from "@/components/vr/primitives";
import {
    AdminHeader,
    AdminKpi,
    AdminSearch,
    ConfirmDialog,
    Field,
    IconAction,
    TableSkeleton,
    tdClass,
    thClass,
} from "@/components/vr/admin/AdminUi";

const shortId = (id: string) => (id.length > 14 ? `${id.slice(0, 8)}…${id.slice(-4)}` : id);

const toDateInput = (value: string | null | undefined) => {
    if (!value) return "";
    try {
        return format(new Date(value), "yyyy-MM-dd");
    } catch {
        return "";
    }
};

export default function AdminUserPage() {
    const t = useTranslations("uiAdmin.users");
    const tc = useTranslations("uiAdmin.common");
    const locale = useLocale();

    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");

    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [editForm, setEditForm] = useState({name: "", surname: "", date_of_birth: ""});
    const [saving, setSaving] = useState(false);

    const [deleting, setDeleting] = useState<User | null>(null);
    const [busy, setBusy] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        setError(false);
        try {
            setUsers(await userListAct());
        } catch (err) {
            console.error("Error fetching users", err);
            setError(true);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const fmtDate = (value?: string | null) => {
        if (!value) return null;
        const d = new Date(value);
        return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString(locale, {day: "2-digit", month: "2-digit", year: "numeric"});
    };
    const fmtDateTime = (value?: string | null) => {
        if (!value) return null;
        const d = new Date(value);
        return Number.isNaN(d.getTime())
            ? null
            : d.toLocaleString(locale, {day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"});
    };

    const filteredUsers = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return users;
        return users.filter(u =>
            [u.name, u.surname, `${u.name} ${u.surname}`, u.id, u.email].some(v => v?.toLowerCase().includes(q)),
        );
    }, [users, searchQuery]);

    const lastEdit = useMemo(() => {
        const times = users.map(u => (u.edited_at ? new Date(u.edited_at).getTime() : NaN)).filter(n => !Number.isNaN(n));
        return times.length ? new Date(Math.max(...times)).toISOString() : null;
    }, [users]);

    const lastEditLabel = lastEdit
        ? new Date(lastEdit).toLocaleString(locale, {day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit"})
        : "—";

    const copyId = async (id: string) => {
        try {
            await navigator.clipboard.writeText(id);
            toast.success(t("toast.idCopied"));
        } catch {
            toast.error(t("toast.copyError"));
        }
    };

    const openEdit = (user: User) => {
        setEditingUser(user);
        setEditForm({name: user.name ?? "", surname: user.surname ?? "", date_of_birth: toDateInput(user.date_of_birth)});
    };

    const handleSaveEdit = async () => {
        if (!editingUser) return;
        if (!editForm.name.trim() || !editForm.surname.trim()) {
            toast.error(t("form.required"));
            return;
        }
        setSaving(true);
        try {
            const user = users.find(u => u.id === editingUser.id);
            const updatedUser: UserUpdate = {
                ...user,
                name: editForm.name.trim(),
                surname: editForm.surname.trim(),
                date_of_birth: editForm.date_of_birth || null,
                edited_at: new Date().toISOString(),
            };
            const updated = await updateUserAct(updatedUser);
            setUsers(prev => prev.map(u => (u.id === updated.id ? updated : u)));
            toast.success(t("toast.updated"));
            setEditingUser(null);
        } catch (err) {
            console.error("updateUser", err);
            toast.error(t("toast.saveError"));
        } finally {
            setSaving(false);
        }
    };

    const confirmDelete = async () => {
        if (!deleting) return;
        setBusy(true);
        try {
            const data = await deleteUserAct(deleting.id);
            if (data.success) {
                setUsers(prev => prev.filter(u => u.id !== deleting.id));
                toast.success(t("toast.deleted"));
            }
            setDeleting(null);
        } catch (err) {
            console.error("deleteUser", err);
            toast.error(t("toast.deleteError"));
        } finally {
            setBusy(false);
        }
    };

    const roleChip = (user: User) =>
        user.is_admin ? <Chip tone="primary">{t("role.admin")}</Chip> : <Chip>{t("role.runner")}</Chip>;

    const idButton = (user: User) => (
        <button
            type="button"
            onClick={() => copyId(user.id)}
            title={t("copyId")}
            aria-label={t("copyIdAria", {id: user.id})}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-surface-container px-2.5 font-mono text-mono-sm text-on-surface-variant transition hover:bg-surface-container-high hover:text-on-surface"
        >
            {shortId(user.id)}<Copy className="size-3.5"/>
        </button>
    );

    const rowActions = (user: User) => (
        <>
            <IconAction label={t("actions.edit")} Icon={Pencil} onClick={() => openEdit(user)}/>
            <IconAction label={t("actions.delete")} Icon={Trash2} tone="danger" onClick={() => setDeleting(user)}/>
        </>
    );

    const notSet = <span className="text-on-surface-variant italic">{t("notSet")}</span>;

    return (
        <div className="flex min-w-0 flex-col gap-5">
            <AdminHeader title={t("title")} description={t("subtitle")}/>

            <section aria-label={t("kpiAria")} className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
                <AdminKpi label={t("kpi.total")} value={users.length} Icon={Users} loading={loading}/>
                <AdminKpi label={t("kpi.results")} value={filteredUsers.length} Icon={ListFilter} tone="primary" loading={loading}/>
                <AdminKpi label={t("kpi.lastEdit")} value={<span className="text-title-md sm:text-headline-sm">{lastEditLabel}</span>} Icon={History} loading={loading} className="col-span-2 sm:col-span-1"/>
            </section>

            <AdminSearch
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder={t("search")}
                clearLabel={tc("clearSearch")}
                className="sm:max-w-md"
            />

            {error ? (
                <ErrorState
                    title={t("error.title")}
                    description={t("error.description")}
                    action={<Button variant="outline" onClick={load}>{tc("retry")}</Button>}
                />
            ) : loading ? (
                <Surface className="overflow-hidden"><TableSkeleton/></Surface>
            ) : users.length === 0 ? (
                <EmptyState Icon={Users} title={t("empty.title")} description={t("empty.description")}/>
            ) : filteredUsers.length === 0 ? (
                <EmptyState Icon={UserRoundX} title={t("noResults.title")} description={t("noResults.description")}/>
            ) : (
                <>
                    <Surface className="hidden overflow-hidden md:block">
                        <div className="overflow-x-auto">
                            <table className="w-full border-collapse text-left">
                                <thead>
                                <tr className="border-b border-outline-variant bg-surface-container-low">
                                    <th className={thClass}>{t("table.user")}</th>
                                    <th className={thClass}>{t("table.birth")}</th>
                                    <th className={thClass}>{t("table.lastEdit")}</th>
                                    <th className={thClass}>{t("table.id")}</th>
                                    <th className={thClass}>{t("table.role")}</th>
                                    <th className={`${thClass} text-right`}>{t("table.actions")}</th>
                                </tr>
                                </thead>
                                <tbody className="divide-y divide-outline-variant text-body-sm text-on-surface">
                                {filteredUsers.map(user => (
                                    <tr key={user.id} className="transition-colors hover:bg-surface-container-low">
                                        <td className={tdClass}>
                                            <div className="flex min-w-0 items-center gap-3">
                                                <Avatar name={user.name} surname={user.surname} src={user.img_base64} size={40}/>
                                                <div className="min-w-0">
                                                    <p className="truncate font-semibold">{user.name} {user.surname}</p>
                                                    <p className="max-w-[240px] truncate text-on-surface-variant">{user.email}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className={`${tdClass} whitespace-nowrap font-mono text-mono-sm`}>{fmtDate(user.date_of_birth) ?? notSet}</td>
                                        <td className={`${tdClass} whitespace-nowrap text-on-surface-variant`}>{fmtDateTime(user.edited_at) ?? "—"}</td>
                                        <td className={tdClass}>{idButton(user)}</td>
                                        <td className={tdClass}>{roleChip(user)}</td>
                                        <td className={tdClass}>
                                            <div className="flex justify-end">{rowActions(user)}</div>
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                    </Surface>

                    <ul className="flex flex-col gap-3 md:hidden">
                        {filteredUsers.map(user => (
                            <li key={user.id}>
                                <Surface className="overflow-hidden">
                                    <div className="flex items-start gap-3 p-4">
                                        <Avatar name={user.name} surname={user.surname} src={user.img_base64} size={48}/>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-start justify-between gap-2">
                                                <p className="truncate font-display text-title-md text-on-surface">{user.name} {user.surname}</p>
                                                {roleChip(user)}
                                            </div>
                                            <p className="truncate text-body-sm text-on-surface-variant">{user.email}</p>
                                        </div>
                                    </div>
                                    <dl className="grid grid-cols-2 gap-3 px-4 pb-3 text-body-sm">
                                        <div>
                                            <dt className="text-label-sm text-on-surface-variant">{t("table.birth")}</dt>
                                            <dd className="font-mono text-on-surface">{fmtDate(user.date_of_birth) ?? notSet}</dd>
                                        </div>
                                        <div>
                                            <dt className="text-label-sm text-on-surface-variant">{t("table.lastEdit")}</dt>
                                            <dd className="text-on-surface">{fmtDateTime(user.edited_at) ?? "—"}</dd>
                                        </div>
                                    </dl>
                                    <div className="flex items-center justify-between gap-2 border-t border-outline-variant px-2 py-1 pl-4">
                                        {idButton(user)}
                                        <div className="flex">{rowActions(user)}</div>
                                    </div>
                                </Surface>
                            </li>
                        ))}
                    </ul>
                </>
            )}

            <Dialog open={!!editingUser} onOpenChange={open => !open && !saving && setEditingUser(null)}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader className="border-b border-outline-variant pb-4">
                        <DialogTitle className="font-display text-headline-md text-on-surface">{t("form.title")}</DialogTitle>
                        <DialogDescription>{editingUser?.email}</DialogDescription>
                    </DialogHeader>
                    <form
                        id="user-form"
                        className="flex flex-col gap-4"
                        onSubmit={e => {
                            e.preventDefault();
                            handleSaveEdit();
                        }}
                    >
                        <Field label={t("form.name")} htmlFor="u-name">
                            <Input id="u-name" value={editForm.name} autoComplete="off"
                                   onChange={e => setEditForm({...editForm, name: e.target.value})}/>
                        </Field>
                        <Field label={t("form.surname")} htmlFor="u-surname">
                            <Input id="u-surname" value={editForm.surname} autoComplete="off"
                                   onChange={e => setEditForm({...editForm, surname: e.target.value})}/>
                        </Field>
                        <Field label={t("form.birth")} htmlFor="u-dob">
                            <Input id="u-dob" type="date" className="font-mono text-mono-sm" value={editForm.date_of_birth}
                                   onChange={e => setEditForm({...editForm, date_of_birth: e.target.value})}/>
                        </Field>
                    </form>
                    <DialogFooter className="border-t border-outline-variant pt-4">
                        <Button variant="outline" onClick={() => setEditingUser(null)} disabled={saving}>{tc("cancel")}</Button>
                        <Button type="submit" form="user-form" disabled={saving}>{saving ? tc("saving") : tc("saveChanges")}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <ConfirmDialog
                open={!!deleting}
                onOpenChange={open => !open && !busy && setDeleting(null)}
                Icon={UserRoundX}
                title={t("delete.title")}
                description={deleting ? t("delete.description", {name: `${deleting.name} ${deleting.surname}`}) : undefined}
                confirmLabel={t("delete.confirm")}
                cancelLabel={tc("cancel")}
                onConfirm={confirmDelete}
                busy={busy}
            />
        </div>
    );
}
