"use client";

import {ComponentProps, useState} from "react";

/** <img> that removes itself when the source fails (e.g. expired external event covers). */
export default function SafeImg({alt = "", ...props}: ComponentProps<"img">) {
    const [failed, setFailed] = useState(false);
    if (failed) return null;
    // eslint-disable-next-line @next/next/no-img-element
    return <img alt={alt} {...props} onError={() => setFailed(true)}/>;
}
