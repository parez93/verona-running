import { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import SignInForm from "@/components/signin/SignInForm";
import AuthLayout from "@/components/layout/AuthLayout";

type Props = {
    params: { locale: string };
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "meta.login" });

    return {
        title: t("title"),
        description: t("description"),
        openGraph: {
            title: t("title"),
            description: t("description"),
            locale: locale,
        },
        twitter: {
            title: t("title"),
            description: t("description"),
        },
        alternates: {
            languages: {
                en: "/en",
                it: "/it",
            },
        },
    };
}

export default async function LoginPage() {
    const t = await getTranslations("uiPublic.auth");

    return (
        <AuthLayout active="signin" title={t("signinTitle")} subtitle={t("signinSubtitle")}>
            <SignInForm />
        </AuthLayout>
    );
}
