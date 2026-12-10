import {ReactNode} from 'react'
import {redirect} from "next/navigation";
import {ROUTES} from "@/lib/kRoutes";
import AppShell from "@/components/shell/AppShell";
import AdminSubNav from "@/components/shell/AdminSubNav";
import {userSummaryAct} from "@/app/[locale]/(private)/actions";

export default async function AdminRouteLayout({children}: { children: ReactNode }) {
    let summary;
    try {
        summary = await userSummaryAct();
    } catch {
        redirect(ROUTES.signin());
    }

    if (!summary.isAdmin) {
        redirect(ROUTES.dashboard());
    }

    return (
        <AppShell summary={summary}>
            <AdminSubNav/>
            {children}
        </AppShell>
    );
}
