import {NextIntlClientProvider} from "next-intl";
import {ReactNode} from "react";
import {en} from "@/messages/locales/en";
import {it} from "@/messages/locales/it";
import {Toaster} from "@/components/ui/sonner";
import {fontVariables, themeBootstrapScript} from "@/lib/fonts";

type Locale = 'it' | 'en';
const allMessages: Record<Locale, typeof it> = {it, en};

interface LocaleLayoutProps {
    children: ReactNode;
    params: Promise<{ locale: Locale }>;
}

export default async function LocaleLayout(props: any) {
    const {children, params} = props as LocaleLayoutProps;
    const {locale} = await params;

    const messages = allMessages[locale] ?? it;

    return (
        <html lang={locale} className={fontVariables} suppressHydrationWarning>
        <head>
            <script dangerouslySetInnerHTML={{__html: themeBootstrapScript}}/>
        </head>
        <body className="font-sans antialiased bg-surface text-on-surface">
        <NextIntlClientProvider locale={locale} messages={messages}>
            {children}
            <Toaster/>
        </NextIntlClientProvider>
        </body>
        </html>
    );
}
