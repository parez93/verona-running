import {getTranslations} from "next-intl/server";
import CookiePolicyHeader from '@/components/cookie-policy/cookie-policy-header';
import TrackingToolsUsage from '@/components/cookie-policy/tracking-tools-usage';
import PreferenceManagement from '@/components/cookie-policy/preference-management';
import DataControllerInfo from '@/components/cookie-policy/data-controller-info';
import DefinitionsLegalReferences from '@/components/cookie-policy/definitions-legal-references';
import LegalReferencesFooter from '@/components/cookie-policy/legal-references-footer';
import LegalLayout from "@/components/vr/public/LegalLayout";

export default async function CookiePolicyPage() {
    const t = await getTranslations("cookiePolicy");

    return (
        <LegalLayout doc="cookie" title={t("cookiePolicyHeader.title")}>
            <CookiePolicyHeader/>
            <TrackingToolsUsage/>
            <PreferenceManagement/>
            <DataControllerInfo/>
            <DefinitionsLegalReferences/>
            <LegalReferencesFooter/>
        </LegalLayout>
    );
}
