import {Instrument_Sans, Spline_Sans_Mono, Wix_Madefor_Display} from "next/font/google";

export const fontDisplay = Wix_Madefor_Display({
    subsets: ["latin"],
    weight: ["600", "700", "800"],
    variable: "--font-wix-madefor",
    display: "swap",
});

export const fontSans = Instrument_Sans({
    subsets: ["latin"],
    weight: ["400", "500", "600", "700"],
    variable: "--font-instrument-sans",
    display: "swap",
});

export const fontMono = Spline_Sans_Mono({
    subsets: ["latin"],
    weight: ["500", "600", "700"],
    variable: "--font-spline-mono",
    display: "swap",
});

export const fontVariables = `${fontDisplay.variable} ${fontSans.variable} ${fontMono.variable}`;

export {THEME_STORAGE_KEY, themeBootstrapScript} from "./theme";
