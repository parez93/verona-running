import NotFoundView from "@/components/vr/NotFoundView";
import {fontVariables, themeBootstrapScript} from "@/lib/fonts";

// Rendered outside app/[locale], so it must provide its own document.
export default function NotFound() {
    return (
        <html lang="it" className={fontVariables} suppressHydrationWarning>
        <head>
            <script dangerouslySetInnerHTML={{__html: themeBootstrapScript}}/>
        </head>
        <body className="font-sans antialiased bg-surface text-on-surface">
        <NotFoundView/>
        </body>
        </html>
    );
}
