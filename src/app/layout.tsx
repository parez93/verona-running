import type {Metadata, Viewport} from "next";
import "./globals.css";

export const metadata: Metadata = {
    title: "Verona Running",
    description: "La community di corsa gratuita di Verona: iscriviti alle corse, sblocca badge e segui i tuoi progressi.",
};

export const viewport: Viewport = {
    themeColor: [
        {media: "(prefers-color-scheme: light)", color: "#FEF7FF"},
        {media: "(prefers-color-scheme: dark)", color: "#15121A"},
    ],
};

// The <html>/<body> document lives in app/[locale]/layout.tsx (next-intl pattern),
// so the root layout only passes children through.
export default function RootLayout({children}: Readonly<{ children: React.ReactNode }>) {
    return children;
}
