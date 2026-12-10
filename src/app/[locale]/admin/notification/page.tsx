"use client";

import {useCallback, useEffect, useMemo, useState} from "react";
import {useLocale, useTranslations} from "next-intl";
import {
    ArrowDownWideNarrow,
    ArrowUpNarrowWide,
    Bell,
    BellPlus,
    BellRing,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Eye,
    ListFilter,
    Mail,
    MailOpen,
    Pencil,
    Plus,
    RotateCcw,
    Search,
    Trash2,
    Users,
    X,
} from "lucide-react";
import {toast} from "sonner";
import {cn} from "@/lib/utils";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Textarea} from "@/components/ui/textarea";
import {Checkbox} from "@/components/ui/checkbox";
import {Label} from "@/components/ui/label";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";
import {Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle} from "@/components/ui/dialog";
import {Avatar, Chip, EmptyState, ErrorState, ProgressBar, Surface} from "@/components/vr/primitives";
import {notificationVisual} from "@/components/vr/notificationVisual";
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

interface User {
    id: string;
    name: string;
    surname: string;
    email?: string;
    img_base64?: string | null;
}

interface Notification {
    id: number;
    type: NotificationType;
    title: string;
    message: string;
    timestamp: string;
    icon?: string | null;
    actionUrl?: string | null;
    assignedTo: "all" | string[];
    assignedUsers?: User[];
    viewedBy: { psn_id?: string; userId?: string; is_read?: boolean; viewed_at?: string; psn_data?: User }[];
    meta?: Record<string, unknown> & { admin_read?: boolean };
}

type Viewer = { userId: string; viewedAt: string | null; user?: User };
type ViewingNotification = Notification & { viewers: Viewer[] };

type DialogMode = "create" | "edit" | null;
type SortField = "date" | "title" | "type" | "views" | "status";
type SortDirection = "asc" | "desc";

const notificationTypes = ["event", "badge", "achievement", "challenge", "leaderboard", "software"] as const;
type NotificationType = typeof notificationTypes[number];

const EMPTY_FORM = {
    type: "event" as NotificationType,
    title: "",
    message: "",
    icon: "",
    actionUrl: "",
    read: false,
    assignToAll: true,
    selectedUsers: [] as string[],
};

const isRead = (n: Notification) => !!(n.meta?.admin_read ?? (n.viewedBy && n.viewedBy.length > 0));
const viewsCount = (n: Notification) => (Array.isArray(n.viewedBy) ? n.viewedBy.length : 0);

function TypeIcon({type, icon, size = "md"}: { type?: string; icon?: string | null; size?: "md" | "lg" }) {
    const {Icon, tone} = notificationVisual(type);
    return (
        <span className={cn("grid shrink-0 place-items-center rounded-full", tone, size === "md" ? "size-10" : "size-12")}>
            {icon ? <span className={size === "md" ? "text-xl" : "text-2xl"} aria-hidden>{icon}</span> : <Icon className="size-5"/>}
        </span>
    );
}

export default function AdminNotifichePage() {
    const t = useTranslations("uiAdmin.notifications");
    const tc = useTranslations("uiAdmin.common");
    const locale = useLocale();

    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [totalCount, setTotalCount] = useState(0);

    const [searchQuery, setSearchQuery] = useState("");
    const [debouncedQ, setDebouncedQ] = useState("");
    const [filterType, setFilterType] = useState<string>("all");
    const [filterStatus, setFilterStatus] = useState<string>("all");
    const [filterUser, setFilterUser] = useState<string>("all");
    const [sortField, setSortField] = useState<SortField>("date");
    const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);

    const [dialogMode, setDialogMode] = useState<DialogMode>(null);
    const [editingNotification, setEditingNotification] = useState<Notification | null>(null);
    const [notificationForm, setNotificationForm] = useState(EMPTY_FORM);
    const [recipientQuery, setRecipientQuery] = useState("");
    const [saving, setSaving] = useState(false);

    const [viewingNotification, setViewingNotification] = useState<ViewingNotification | null>(null);
    const [deleting, setDeleting] = useState<Notification | null>(null);
    const [busy, setBusy] = useState(false);

    const formatDate = (iso?: string | null) => {
        if (!iso) return "—";
        const d = new Date(iso);
        return Number.isNaN(d.getTime())
            ? "—"
            : d.toLocaleString(locale, {day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"});
    };
    const formatDay = (iso: string) => {
        const d = new Date(iso);
        return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString(locale, {day: "2-digit", month: "short", year: "numeric"});
    };
    const formatTime = (iso: string) => {
        const d = new Date(iso);
        return Number.isNaN(d.getTime()) ? "" : d.toLocaleTimeString(locale, {hour: "2-digit", minute: "2-digit"});
    };
    const typeLabel = (type: string) => (notificationTypes as readonly string[]).includes(type) ? t(`types.${type as NotificationType}`) : type;
    const getUserById = (userId: string) => users.find(u => u.id === userId);
    const assignedCount = (n: Notification) => (n.assignedTo === "all" ? users.length : n.assignedTo.length);

    const fetchUsers = useCallback(async () => {
        try {
            const res = await fetch(`/api/user/admin`);
            if (!res.ok) throw new Error("users");
            const json = await res.json();
            setUsers(json?.data ?? json ?? []);
        } catch (err) {
            console.error("fetchUsers", err);
            toast.error(t("toast.usersError"));
        }
    }, [t]);

    const fetchNotifications = useCallback(async () => {
        setLoading(true);
        setError(false);
        try {
            const params = new URLSearchParams();
            params.set("page", String(currentPage));
            params.set("perPage", String(itemsPerPage));
            if (debouncedQ) params.set("q", debouncedQ);
            if (filterType !== "all") params.set("type", filterType);
            if (filterUser !== "all") params.set("assignedTo", filterUser);
            if (filterStatus !== "all") params.set("read", filterStatus);

            const res = await fetch(`/api/notifications/admin?${params.toString()}`);
            if (!res.ok) throw new Error((await res.text()) || "notifications");
            const json = await res.json();
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const mapped = (json?.data ?? []).map((n: any) => ({
                ...n,
                timestamp: n.created_at ?? n.timestamp ?? new Date().toISOString(),
                icon: n.icon ?? null,
                actionUrl: n.action_url ?? n.actionUrl ?? null,
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                assignedTo: n.assign_to_all ? "all" : (Array.isArray(n.psn_ntf) ? n.psn_ntf.map((r: any) => r.psn_id) : (n.assignedUsers ? n.assignedUsers.map((u: any) => u.id) : "all")),
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                assignedUsers: Array.isArray(n.psn_ntf) ? n.psn_ntf.map((r: any) => r.psn_data).filter(Boolean) : (n.assignedUsers ?? []),
                viewedBy: Array.isArray(n.ntf_view) ? n.ntf_view : (n.viewedBy ?? []),
                meta: n.meta ?? {},
            })) as Notification[];
            setNotifications(mapped);
            setTotalCount(json?.totalCount ?? mapped.length);
        } catch (err) {
            console.error("fetchNotifications", err);
            setError(true);
        } finally {
            setLoading(false);
        }
    }, [currentPage, itemsPerPage, debouncedQ, filterType, filterUser, filterStatus]);

    useEffect(() => {
        fetchUsers();
    }, [fetchUsers]);

    useEffect(() => {
        fetchNotifications();
    }, [fetchNotifications]);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedQ(searchQuery.trim());
            setCurrentPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    const setFilter = (setter: (v: string) => void) => (v: string) => {
        setter(v);
        setCurrentPage(1);
    };

    const visibleNotifications = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        const list = notifications.filter(n => {
            const matchesSearch = !q || [n.title, n.message, n.type].some(v => v?.toLowerCase().includes(q));
            const matchesType = filterType === "all" || n.type === filterType;
            const read = isRead(n);
            const matchesStatus = filterStatus === "all" || (filterStatus === "read" && read) || (filterStatus === "unread" && !read);
            const matchesUser = filterUser === "all" || n.assignedTo === "all" || n.assignedTo.includes(filterUser);
            return matchesSearch && matchesType && matchesStatus && matchesUser;
        });
        return list.sort((a, b) => {
            let cmp = 0;
            switch (sortField) {
                case "date":
                    cmp = new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
                    break;
                case "title":
                    cmp = (a.title || "").localeCompare(b.title || "");
                    break;
                case "type":
                    cmp = (a.type || "").localeCompare(b.type || "");
                    break;
                case "views":
                    cmp = viewsCount(a) - viewsCount(b);
                    break;
                case "status":
                    cmp = Number(isRead(a)) - Number(isRead(b));
                    break;
            }
            return sortDirection === "asc" ? cmp : -cmp;
        });
    }, [notifications, searchQuery, filterType, filterStatus, filterUser, sortField, sortDirection]);

    const totalPages = Math.max(1, Math.ceil(totalCount / itemsPerPage));
    const unreadCount = notifications.filter(n => !isRead(n)).length;

    const activeFilters: { key: string; label: string; clear: () => void }[] = [];
    if (searchQuery.trim()) activeFilters.push({key: "q", label: `“${searchQuery.trim()}”`, clear: () => setSearchQuery("")});
    if (filterType !== "all") activeFilters.push({key: "type", label: typeLabel(filterType), clear: () => setFilter(setFilterType)("all")});
    if (filterStatus !== "all") activeFilters.push({key: "status", label: t(`filters.${filterStatus as "read" | "unread"}`), clear: () => setFilter(setFilterStatus)("all")});
    if (filterUser !== "all") {
        const u = getUserById(filterUser);
        activeFilters.push({key: "user", label: u ? `${u.name} ${u.surname}` : filterUser, clear: () => setFilter(setFilterUser)("all")});
    }

    const resetFilters = () => {
        setSearchQuery("");
        setFilterType("all");
        setFilterStatus("all");
        setFilterUser("all");
        setSortField("date");
        setSortDirection("desc");
        setCurrentPage(1);
    };

    // ---------- CRUD ----------
    const openCreate = () => {
        setDialogMode("create");
        setEditingNotification(null);
        setNotificationForm(EMPTY_FORM);
        setRecipientQuery("");
    };

    const openEdit = (n: Notification) => {
        setDialogMode("edit");
        setEditingNotification(n);
        setRecipientQuery("");
        setNotificationForm({
            type: n.type,
            title: n.title,
            message: n.message,
            icon: n.icon || "",
            actionUrl: n.actionUrl || "",
            read: n.meta?.admin_read ?? false,
            assignToAll: n.assignedTo === "all",
            selectedUsers: n.assignedTo === "all" ? [] : n.assignedTo,
        });
    };

    const closeComposer = () => {
        if (saving) return;
        setDialogMode(null);
        setEditingNotification(null);
    };

    const openDetail = async (n: Notification) => {
        try {
            const res = await fetch(`/api/notifications/admin/${n.id}`);
            if (!res.ok) throw new Error("detail");
            const json = await res.json();
            const ntf = json?.notification ?? {};
            const assigned: User[] = (json?.assignedUsers ?? []).filter(Boolean);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const viewers: Viewer[] = (json?.viewedBy ?? []).map((v: any) => ({
                userId: v.id ?? v.psn_id,
                viewedAt: v.viewedAt ?? v.viewed_at ?? null,
                user: v.id ? v : undefined,
            }));
            setViewingNotification({
                ...n,
                title: ntf.title ?? n.title,
                message: ntf.message ?? n.message,
                icon: ntf.icon ?? n.icon,
                assignedTo: ntf.assign_to_all ? "all" : (assigned.length ? assigned.map(u => u.id) : n.assignedTo),
                assignedUsers: assigned.length ? assigned : n.assignedUsers,
                viewers,
            });
        } catch (err) {
            console.error("openDetail", err);
            toast.error(t("toast.detailError"));
        }
    };

    const handleSave = async () => {
        if (!notificationForm.title.trim() || !notificationForm.message.trim()) {
            toast.error(t("toast.required"));
            return;
        }
        if (!notificationForm.assignToAll && notificationForm.selectedUsers.length === 0) {
            toast.error(t("toast.recipientsRequired"));
            return;
        }
        const payload = {
            type: notificationForm.type,
            title: notificationForm.title.trim(),
            message: notificationForm.message.trim(),
            icon: notificationForm.icon.trim() || null,
            actionUrl: notificationForm.actionUrl.trim() || null,
            assignToAll: notificationForm.assignToAll,
            assignedUsers: notificationForm.assignToAll ? [] : notificationForm.selectedUsers,
        };
        setSaving(true);
        try {
            if (dialogMode === "create") {
                const res = await fetch(`/api/notifications/admin`, {
                    method: "POST",
                    headers: {"Content-Type": "application/json"},
                    body: JSON.stringify({...payload, meta: {admin_read: !!notificationForm.read}}),
                });
                if (!res.ok) throw new Error("create");
                if (currentPage === 1) await fetchNotifications();
                else setCurrentPage(1);
                toast.success(t("toast.created"));
            } else if (dialogMode === "edit" && editingNotification) {
                const res = await fetch(`/api/notifications/admin/${editingNotification.id}`, {
                    method: "PUT",
                    headers: {"Content-Type": "application/json"},
                    body: JSON.stringify({...payload, meta: {...(editingNotification.meta ?? {}), admin_read: !!notificationForm.read}}),
                });
                if (!res.ok) throw new Error("update");
                await fetchNotifications();
                toast.success(t("toast.updated"));
            }
            setDialogMode(null);
            setEditingNotification(null);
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
            const res = await fetch(`/api/notifications/admin/${deleting.id}`, {method: "DELETE"});
            if (!res.ok) throw new Error("delete");
            await fetchNotifications();
            toast.success(t("toast.deleted"));
            setDeleting(null);
        } catch (err) {
            console.error("delete", err);
            toast.error(t("toast.deleteError"));
        } finally {
            setBusy(false);
        }
    };

    const handleToggleRead = async (n: Notification) => {
        try {
            const current = !!n.meta?.admin_read;
            const res = await fetch(`/api/notifications/admin/${n.id}`, {
                method: "PUT",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({meta: {...(n.meta ?? {}), admin_read: !current}}),
            });
            if (!res.ok) throw new Error("toggle");
            setNotifications(prev => prev.map(x => (x.id === n.id ? {...x, meta: {...(x.meta ?? {}), admin_read: !current}} : x)));
        } catch (err) {
            console.error("toggleRead", err);
            toast.error(t("toast.readError"));
        }
    };

    const toggleRecipient = (id: string) =>
        setNotificationForm(f => ({
            ...f,
            selectedUsers: f.selectedUsers.includes(id) ? f.selectedUsers.filter(x => x !== id) : [...f.selectedUsers, id],
        }));

    const recipientList = useMemo(() => {
        const q = recipientQuery.trim().toLowerCase();
        if (!q) return users;
        return users.filter(u => [u.name, u.surname, `${u.name} ${u.surname}`, u.email].some(v => v?.toLowerCase().includes(q)));
    }, [users, recipientQuery]);

    // ---------- UI pieces ----------
    const viewsButton = (n: Notification) => {
        const total = assignedCount(n);
        const views = viewsCount(n);
        return (
            <button
                type="button"
                onClick={() => openDetail(n)}
                className="group flex min-h-11 w-full min-w-24 flex-col justify-center gap-1.5 rounded-md px-2 text-left transition hover:bg-surface-container"
                aria-label={t("viewsAria", {views, total})}
            >
                <span className="flex items-center gap-1.5 font-mono text-mono-sm text-on-surface">
                    <Eye className="size-4 text-on-surface-variant group-hover:text-primary"/>{views}<span className="text-on-surface-variant">/ {total}</span>
                </span>
                <ProgressBar value={total ? (views / total) * 100 : 0} className="h-1.5" tone="primary"/>
            </button>
        );
    };

    const recipientsLabel = (n: Notification) =>
        n.assignedTo === "all" ? (
            <Chip tone="primary"><Users className="size-3.5"/>{t("recipients.all")}</Chip>
        ) : (
            <Chip>{t("recipients.count", {count: n.assignedTo.length})}</Chip>
        );

    const rowActions = (n: Notification) => {
        const read = !!n.meta?.admin_read;
        return (
            <>
                <IconAction label={read ? t("actions.markUnread") : t("actions.markRead")} Icon={read ? MailOpen : Mail} onClick={() => handleToggleRead(n)}/>
                <IconAction label={t("actions.edit")} Icon={Pencil} onClick={() => openEdit(n)}/>
                <IconAction label={t("actions.delete")} Icon={Trash2} tone="danger" onClick={() => setDeleting(n)}/>
            </>
        );
    };

    const unreadDot = (n: Notification) =>
        !isRead(n) && <span className="size-2 shrink-0 rounded-full bg-brand-coral" title={t("filters.unread")}/>;

    const pagination = (
        <div className="flex flex-col gap-3 border-t border-outline-variant px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
                <Label htmlFor="per-page" className="text-label-sm text-on-surface-variant">{t("pagination.perPage")}</Label>
                <Select value={String(itemsPerPage)} onValueChange={v => {
                    setItemsPerPage(parseInt(v, 10));
                    setCurrentPage(1);
                }}>
                    <SelectTrigger id="per-page" size="sm" className="w-20"><SelectValue/></SelectTrigger>
                    <SelectContent>
                        {["5", "10", "25", "50"].map(v => <SelectItem key={v} value={v}>{v}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>
            <div className="flex items-center justify-between gap-2 sm:justify-end">
                <Button variant="outline" size="sm" className="h-11 sm:h-9" disabled={currentPage <= 1 || loading}
                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}>
                    <ChevronLeft/><span className="sr-only sm:not-sr-only">{t("pagination.prev")}</span>
                </Button>
                <span className="whitespace-nowrap px-2 font-mono text-mono-sm text-on-surface-variant">{t("pagination.page", {page: currentPage, total: totalPages})}</span>
                <Button variant="outline" size="sm" className="h-11 sm:h-9" disabled={currentPage >= totalPages || loading}
                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}>
                    <span className="sr-only sm:not-sr-only">{t("pagination.next")}</span><ChevronRight/>
                </Button>
            </div>
        </div>
    );

    const previewVisual = notificationVisual(notificationForm.type);

    const viewerRow = (key: string, user: User | undefined, subtitle: string, seen: boolean) => (
        <li key={key} className="flex items-center gap-3 px-3 py-2.5">
            <Avatar name={user?.name} surname={user?.surname} src={user?.img_base64} size={36}/>
            <div className="min-w-0 flex-1">
                <p className="truncate text-body-md font-semibold text-on-surface">{user ? `${user.name} ${user.surname}` : key}</p>
                <p className="text-body-sm text-on-surface-variant">{subtitle}</p>
            </div>
            {seen ? <CheckCircle2 className="size-5 shrink-0 text-tertiary"/> : <span className="size-2 shrink-0 rounded-full bg-brand-coral"/>}
        </li>
    );

    const detail = viewingNotification;
    const detailAssignedIds = detail ? (detail.assignedTo === "all" ? users.map(u => u.id) : detail.assignedTo) : [];
    const detailNotSeen = detail ? detailAssignedIds.filter(id => !detail.viewers.some(v => v.userId === id)) : [];
    const detailTotal = detail ? detailAssignedIds.length : 0;

    return (
        <div className="flex min-w-0 flex-col gap-5">
            <AdminHeader
                title={t("title")}
                description={t("subtitle")}
                actions={<Button onClick={openCreate} className="w-full sm:w-auto"><Plus/>{t("new")}</Button>}
            />

            <section aria-label={t("kpiAria")} className="grid grid-cols-3 gap-3 sm:gap-4">
                <AdminKpi label={t("kpi.total")} value={totalCount} Icon={Bell} loading={loading && !notifications.length}/>
                <AdminKpi label={t("kpi.unread")} value={unreadCount} Icon={BellRing} tone="coral" loading={loading && !notifications.length}/>
                <AdminKpi label={t("kpi.filtered")} value={visibleNotifications.length} Icon={ListFilter} tone="primary" loading={loading && !notifications.length}/>
            </section>

            <Surface className="flex flex-col gap-3 p-3 sm:p-4">
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))_auto]">
                    <AdminSearch value={searchQuery} onChange={setSearchQuery} placeholder={t("search")} clearLabel={tc("clearSearch")}
                                 className="col-span-2 lg:col-span-1"/>
                    <Select value={filterType} onValueChange={setFilter(setFilterType)}>
                        <SelectTrigger aria-label={t("filters.type")} className="w-full"><SelectValue/></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">{t("filters.allTypes")}</SelectItem>
                            {notificationTypes.map(type => <SelectItem key={type} value={type}>{t(`types.${type}`)}</SelectItem>)}
                        </SelectContent>
                    </Select>
                    <Select value={filterStatus} onValueChange={setFilter(setFilterStatus)}>
                        <SelectTrigger aria-label={t("filters.status")} className="w-full"><SelectValue/></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">{t("filters.allStatus")}</SelectItem>
                            <SelectItem value="unread">{t("filters.unread")}</SelectItem>
                            <SelectItem value="read">{t("filters.read")}</SelectItem>
                        </SelectContent>
                    </Select>
                    <Select value={filterUser} onValueChange={setFilter(setFilterUser)}>
                        <SelectTrigger aria-label={t("filters.user")} className="w-full"><SelectValue/></SelectTrigger>
                        <SelectContent className="max-h-72">
                            <SelectItem value="all">{t("filters.allUsers")}</SelectItem>
                            {users.map(u => <SelectItem key={u.id} value={u.id}>{u.name} {u.surname}</SelectItem>)}
                        </SelectContent>
                    </Select>
                    <div className="flex gap-1">
                        <Select value={sortField} onValueChange={v => setSortField(v as SortField)}>
                            <SelectTrigger aria-label={t("sort.label")} className="w-full min-w-0 lg:w-44"><SelectValue/></SelectTrigger>
                            <SelectContent>
                                {(["date", "title", "type", "views", "status"] as const).map(f => (
                                    <SelectItem key={f} value={f}>{t(`sort.${f}`)}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <IconAction
                            label={sortDirection === "asc" ? t("sort.asc") : t("sort.desc")}
                            Icon={sortDirection === "asc" ? ArrowUpNarrowWide : ArrowDownWideNarrow}
                            onClick={() => setSortDirection(d => (d === "asc" ? "desc" : "asc"))}
                            className="rounded-md border border-outline-variant"
                        />
                    </div>
                </div>
                {activeFilters.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant pt-3">
                        <div className="flex flex-wrap gap-2">
                            {activeFilters.map(f => (
                                <button key={f.key} type="button" onClick={f.clear}
                                        className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-primary/10 px-3 text-label-sm text-primary hover:bg-primary/20"
                                        aria-label={t("filters.remove", {label: f.label})}>
                                    {f.label}<X className="size-3.5"/>
                                </button>
                            ))}
                        </div>
                        <Button variant="ghost" size="sm" onClick={resetFilters}><RotateCcw/>{t("filters.reset")}</Button>
                    </div>
                )}
            </Surface>

            {error ? (
                <ErrorState title={t("error.title")} description={t("error.description")}
                            action={<Button variant="outline" onClick={fetchNotifications}>{tc("retry")}</Button>}/>
            ) : loading && !notifications.length ? (
                <Surface className="overflow-hidden"><TableSkeleton/></Surface>
            ) : visibleNotifications.length === 0 ? (
                activeFilters.length ? (
                    <EmptyState Icon={Search} title={t("noResults.title")} description={t("noResults.description")}
                                action={<Button variant="outline" onClick={resetFilters}><RotateCcw/>{t("filters.reset")}</Button>}/>
                ) : (
                    <EmptyState Icon={BellPlus} title={t("empty.title")} description={t("empty.description")}
                                action={<Button onClick={openCreate}><Plus/>{t("new")}</Button>}/>
                )
            ) : (
                <Surface className={cn("overflow-hidden transition-opacity", loading && "opacity-60")}>
                    <div className="hidden overflow-x-auto md:block">
                        <table className="w-full border-collapse text-left">
                            <thead>
                            <tr className="border-b border-outline-variant bg-surface-container-low">
                                <th className={thClass}>{t("table.notification")}</th>
                                <th className={thClass}>{t("table.type")}</th>
                                <th className={thClass}>{t("table.date")}</th>
                                <th className={thClass}>{t("table.recipients")}</th>
                                <th className={thClass}>{t("table.views")}</th>
                                <th className={`${thClass} text-right`}>{t("table.actions")}</th>
                            </tr>
                            </thead>
                            <tbody className="divide-y divide-outline-variant text-body-sm text-on-surface">
                            {visibleNotifications.map(n => (
                                <tr key={n.id} className="transition-colors hover:bg-surface-container-low">
                                    <td className={`${tdClass} max-w-[300px]`}>
                                        <div className="flex min-w-0 items-center gap-3">
                                            <TypeIcon type={n.type} icon={n.icon}/>
                                            <div className="min-w-0">
                                                <p className="flex items-center gap-2 font-semibold">
                                                    <span className="truncate">{n.title}</span>{unreadDot(n)}
                                                </p>
                                                <p className="truncate text-on-surface-variant">{n.message}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className={tdClass}><Chip className="whitespace-nowrap">{typeLabel(n.type)}</Chip></td>
                                    <td className={`${tdClass} whitespace-nowrap`}>
                                        <p>{formatDay(n.timestamp)}</p>
                                        <p className="font-mono text-mono-sm text-on-surface-variant">{formatTime(n.timestamp)}</p>
                                    </td>
                                    <td className={tdClass}>{recipientsLabel(n)}</td>
                                    <td className={`${tdClass} w-32`}>{viewsButton(n)}</td>
                                    <td className={tdClass}><div className="flex justify-end">{rowActions(n)}</div></td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>

                    <ul className="divide-y divide-outline-variant md:hidden">
                        {visibleNotifications.map(n => (
                            <li key={n.id} className="flex flex-col gap-3 p-4">
                                <div className="flex items-start gap-3">
                                    <TypeIcon type={n.type} icon={n.icon}/>
                                    <div className="min-w-0 flex-1">
                                        <p className="flex items-center gap-2 font-display text-title-md text-on-surface">
                                            <span className="line-clamp-1">{n.title}</span>{unreadDot(n)}
                                        </p>
                                        <p className="line-clamp-2 text-body-sm text-on-surface-variant">{n.message}</p>
                                        <div className="mt-2 flex flex-wrap items-center gap-2">
                                            <Chip>{typeLabel(n.type)}</Chip>
                                            {recipientsLabel(n)}
                                            <span className="text-body-sm text-on-surface-variant">{formatDate(n.timestamp)}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                    <div className="w-36">{viewsButton(n)}</div>
                                    <div className="flex">{rowActions(n)}</div>
                                </div>
                            </li>
                        ))}
                    </ul>
                    {pagination}
                </Surface>
            )}

            {/* Composer */}
            <Dialog open={dialogMode !== null} onOpenChange={open => !open && closeComposer()}>
                <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-4xl sm:p-8">
                    <DialogHeader className="border-b border-outline-variant pb-4">
                        <DialogTitle className="font-display text-headline-md text-on-surface">
                            {dialogMode === "edit" ? t("form.editTitle") : t("form.createTitle")}
                        </DialogTitle>
                        <DialogDescription>{dialogMode === "edit" ? t("form.editDescription") : t("form.createDescription")}</DialogDescription>
                    </DialogHeader>

                    <form id="ntf-form" className="grid grid-cols-12 gap-6" onSubmit={e => {
                        e.preventDefault();
                        handleSave();
                    }}>
                        <div className="col-span-12 flex flex-col gap-4 md:col-span-7">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_140px]">
                                <Field label={t("form.type")} htmlFor="c-type">
                                    <Select value={notificationForm.type}
                                            onValueChange={v => setNotificationForm({...notificationForm, type: v as NotificationType})}>
                                        <SelectTrigger id="c-type" className="w-full"><SelectValue/></SelectTrigger>
                                        <SelectContent>
                                            {notificationTypes.map(type => <SelectItem key={type} value={type}>{t(`types.${type}`)}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </Field>
                                <Field label={t("form.icon")} htmlFor="c-icon">
                                    <Input id="c-icon" value={notificationForm.icon} maxLength={8} placeholder="🏃" className="text-center text-xl"
                                           onChange={e => setNotificationForm({...notificationForm, icon: e.target.value})}/>
                                </Field>
                            </div>
                            <Field label={t("form.title")} htmlFor="c-title">
                                <Input id="c-title" value={notificationForm.title} placeholder={t("form.titlePlaceholder")}
                                       onChange={e => setNotificationForm({...notificationForm, title: e.target.value})}/>
                            </Field>
                            <Field label={t("form.message")} htmlFor="c-msg">
                                <Textarea id="c-msg" rows={3} value={notificationForm.message} placeholder={t("form.messagePlaceholder")}
                                          onChange={e => setNotificationForm({...notificationForm, message: e.target.value})}/>
                            </Field>
                            <Field label={t("form.link")} htmlFor="c-link" hint={t("form.linkHint")}>
                                <Input id="c-link" value={notificationForm.actionUrl} placeholder="/event" className="font-mono text-mono-sm"
                                       onChange={e => setNotificationForm({...notificationForm, actionUrl: e.target.value})}/>
                            </Field>

                            <fieldset className="flex flex-col gap-3 border-t border-outline-variant pt-4">
                                <legend className="sr-only">{t("form.recipients")}</legend>
                                <span className="text-label-sm text-on-surface">{t("form.recipients")}</span>
                                <Segmented
                                    label={t("form.recipients")}
                                    value={notificationForm.assignToAll ? "all" : "selected"}
                                    onChange={v => setNotificationForm(f => ({...f, assignToAll: v === "all", selectedUsers: v === "all" ? [] : f.selectedUsers}))}
                                    options={[
                                        {value: "all", label: t("form.allRunners", {count: users.length})},
                                        {value: "selected", label: t("form.selectedRunners")},
                                    ]}
                                />
                                {!notificationForm.assignToAll && (
                                    <div className="flex flex-col gap-2 rounded-lg border border-outline-variant bg-surface-container-low p-3">
                                        <div className="flex items-center justify-between gap-2">
                                            <AdminSearch value={recipientQuery} onChange={setRecipientQuery} placeholder={t("form.searchUser")}
                                                         clearLabel={tc("clearSearch")}/>
                                            <Chip tone="primary" className="shrink-0">{t("form.selectedCount", {count: notificationForm.selectedUsers.length})}</Chip>
                                        </div>
                                        <ul className="max-h-56 overflow-y-auto">
                                            {recipientList.map(user => {
                                                const checked = notificationForm.selectedUsers.includes(user.id);
                                                return (
                                                    <li key={user.id}>
                                                        <label htmlFor={`rec-${user.id}`}
                                                               className={cn("flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-2 py-1.5 hover:bg-surface-container", checked && "bg-primary/5")}>
                                                            <Checkbox id={`rec-${user.id}`} checked={checked} onCheckedChange={() => toggleRecipient(user.id)}
                                                                      className="border-outline-variant"/>
                                                            <Avatar name={user.name} surname={user.surname} src={user.img_base64} size={28}/>
                                                            <span className="min-w-0 flex-1 truncate text-body-md text-on-surface">{user.name} {user.surname}</span>
                                                        </label>
                                                    </li>
                                                );
                                            })}
                                            {recipientList.length === 0 && <li className="px-2 py-4 text-center text-body-sm text-on-surface-variant">{t("form.noUsers")}</li>}
                                        </ul>
                                    </div>
                                )}
                            </fieldset>

                            <label htmlFor="c-read" className="flex min-h-11 cursor-pointer items-center gap-3 border-t border-outline-variant pt-4 text-body-md text-on-surface">
                                <Checkbox id="c-read" checked={notificationForm.read} className="border-outline-variant"
                                          onCheckedChange={c => setNotificationForm({...notificationForm, read: c === true})}/>
                                {t("form.markRead")}
                            </label>
                        </div>

                        <div className="col-span-12 flex flex-col gap-2 md:col-span-5">
                            <span className="text-label-sm text-on-surface-variant">{t("form.preview")}</span>
                            <div className="mx-auto w-full max-w-[300px] rounded-[2rem] border-[6px] border-surface-container-highest bg-gradient-to-b from-brand-violet/25 via-surface-container to-primary/20 p-3 pb-16 pt-10 shadow-lg">
                                <div className="rounded-xl border border-outline-variant bg-surface-container-lowest/95 p-3 shadow-sm backdrop-blur">
                                    <div className="mb-2 flex items-center justify-between text-label-sm text-on-surface-variant">
                                        <span className="font-semibold">Verona Running</span>
                                        <span>{t("form.now")}</span>
                                    </div>
                                    <div className="flex items-start gap-3">
                                        <span className={cn("grid size-10 shrink-0 place-items-center rounded-full", previewVisual.tone)}>
                                            {notificationForm.icon.trim()
                                                ? <span className="text-xl">{notificationForm.icon.trim()}</span>
                                                : <previewVisual.Icon className="size-5"/>}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="break-words text-body-md font-semibold text-on-surface">{notificationForm.title.trim() || t("form.previewTitle")}</p>
                                            <p className="break-words text-body-sm text-on-surface-variant">{notificationForm.message.trim() || t("form.previewMessage")}</p>
                                            {notificationForm.actionUrl.trim() && (
                                                <p className="mt-1 truncate font-mono text-mono-sm text-primary">{notificationForm.actionUrl.trim()}</p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </form>

                    <DialogFooter className="border-t border-outline-variant pt-4">
                        <Button variant="outline" onClick={closeComposer} disabled={saving}>{tc("cancel")}</Button>
                        <Button type="submit" form="ntf-form" disabled={saving}>
                            {saving ? tc("saving") : dialogMode === "edit" ? tc("saveChanges") : t("form.send")}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Views detail */}
            <Dialog open={!!detail} onOpenChange={open => !open && setViewingNotification(null)}>
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
                    <DialogHeader className="pr-8">
                        <DialogTitle className="font-display text-headline-md text-on-surface">{t("detail.title")}</DialogTitle>
                        <DialogDescription>{t("detail.description")}</DialogDescription>
                    </DialogHeader>
                    {detail && (
                        <div className="flex flex-col gap-4">
                            <div className="flex items-start gap-3 rounded-lg border border-outline-variant bg-surface-container-low p-4">
                                <TypeIcon type={detail.type} icon={detail.icon} size="lg"/>
                                <div className="min-w-0 flex-1">
                                    <p className="break-words font-semibold text-on-surface">{detail.title}</p>
                                    <p className="break-words text-body-sm text-on-surface-variant">{detail.message}</p>
                                    <div className="mt-2 flex flex-wrap gap-2">
                                        <Chip>{typeLabel(detail.type)}</Chip>
                                        <span className="text-body-sm text-on-surface-variant">{formatDate(detail.timestamp)}</span>
                                    </div>
                                </div>
                            </div>
                            <div className="grid grid-cols-3 gap-3">
                                <AdminKpi label={t("detail.assigned")} value={detailTotal} Icon={Users}/>
                                <AdminKpi label={t("detail.views")} value={detail.viewers.length} Icon={Eye} tone="tertiary"/>
                                <AdminKpi label={t("detail.rate")} value={`${detailTotal ? Math.round((detail.viewers.length / detailTotal) * 100) : 0}%`}
                                          Icon={CheckCircle2} tone="primary"/>
                            </div>

                            <section className="flex flex-col gap-2">
                                <h3 className="text-label-lg text-on-surface">{t("detail.seenBy", {count: detail.viewers.length})}</h3>
                                {detail.viewers.length === 0 ? (
                                    <p className="rounded-lg border border-dashed border-outline-variant p-6 text-center text-body-sm text-on-surface-variant">{t("detail.noViews")}</p>
                                ) : (
                                    <ul className="max-h-60 divide-y divide-outline-variant overflow-y-auto rounded-lg border border-outline-variant">
                                        {detail.viewers.map(v => viewerRow(v.userId, v.user ?? getUserById(v.userId),
                                            t("detail.seenAt", {date: formatDate(v.viewedAt)}), true))}
                                    </ul>
                                )}
                            </section>

                            <section className="flex flex-col gap-2">
                                <h3 className="text-label-lg text-on-surface">{t("detail.notSeen", {count: detailNotSeen.length})}</h3>
                                {detailNotSeen.length === 0 ? (
                                    <p className="rounded-lg border border-dashed border-outline-variant p-6 text-center text-body-sm text-on-surface-variant">{t("detail.allSeen")}</p>
                                ) : (
                                    <ul className="max-h-60 divide-y divide-outline-variant overflow-y-auto rounded-lg border border-outline-variant">
                                        {detailNotSeen.map(id => viewerRow(id, getUserById(id) ?? detail.assignedUsers?.find(u => u.id === id),
                                            t("detail.notSeenYet"), false))}
                                    </ul>
                                )}
                            </section>
                        </div>
                    )}
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setViewingNotification(null)}>{tc("close")}</Button>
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
        </div>
    );
}
