import { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import SignUpForm from "@/components/signup/SignUpForm";
import AuthLayout from "@/components/layout/AuthLayout";

type Props = { params: { locale: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "meta.signup" });

    return {
        title: t("title"),
        description: t("description"),
        openGraph: {
            title: t("title"),
            description: t("description"),
            locale,
        },
        twitter: {
            title: t("title"),
            description: t("description"),
        },
        alternates: {
            languages: { en: "/en/signup", it: "/it/signup" },
        },
    };
}

export default async function SignUpPage({ params }: Props) {
    const { locale } = await params;
    setRequestLocale(locale);
    const t = await getTranslations("uiPublic.auth");

    return (
        <AuthLayout active="signup" title={t("signupTitle")} subtitle={t("signupSubtitle")}>
            <SignUpForm />
        </AuthLayout>
    );
}
