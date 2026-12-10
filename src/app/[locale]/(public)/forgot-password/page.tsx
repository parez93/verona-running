import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import AuthLayout from '@/components/layout/AuthLayout';
import { ForgotPasswordForm } from '@/components/forgot-password/ForgotPasswordForm';
import { getTranslations } from 'next-intl/server';

interface PageProps {
    params: { locale: string };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: 'meta.forgot_password' });

    return {
        title: t('title'),
        description: t('description'),
        openGraph: {
            title: t('title'),
            description: t('description'),
            type: 'website',
            locale,
        },
        twitter: {
            card: 'summary',
            title: t('title'),
            description: t('description'),
        },
        alternates: {
            languages: {
                en: '/en/forgot-password',
                it: '/it/forgot-password',
            },
        },
    };
}

export default async function ForgotPasswordPage({ params }: PageProps) {
    const { locale } = await params;
    setRequestLocale(locale);
    const t = await getTranslations('uiPublic.auth');

    return (
        <AuthLayout title={t('forgotTitle')} subtitle={t('forgotSubtitle')}>
            <ForgotPasswordForm locale={locale} />
        </AuthLayout>
    );
}
