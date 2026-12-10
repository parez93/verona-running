import {getLocale} from "next-intl/server";
import NotFoundView from "@/components/vr/NotFoundView";

export default async function LocaleNotFound() {
    const locale = await getLocale().catch(() => "it");
    return <NotFoundView locale={locale}/>;
}
