"use client";

import {useTranslations} from "next-intl";
import {Button} from "@/components/ui/button";
import {ErrorState} from "@/components/vr/primitives";

export default function Error({reset}: { error: Error; reset: () => void }) {
    const t = useTranslations("ui.events");
    return (
        <ErrorState
            title={t("errorTitle")}
            description={t("errorText")}
            action={<Button variant="outline" onClick={() => reset()}>{t("retry")}</Button>}
        />
    );
}
