import {redirect} from "next/navigation";
import {ReactNode} from "react";
import {ROUTES} from "@/lib/kRoutes";
import AppShell from "@/components/shell/AppShell";
import {userSummaryAct} from "@/app/[locale]/(private)/actions";

export default async function PrivateRouteLayout({children}: { children: ReactNode }) {
    let summary;
    try {
        summary = await userSummaryAct();
    } catch {
        redirect(ROUTES.signin());
    }

    return <AppShell summary={summary}>{children}</AppShell>;
}
