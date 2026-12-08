import { NextRequest } from "next/server";

export function jsonRequest(url: string, body: unknown, method = "POST") {
    return new NextRequest(new URL(url, "http://localhost:3000"), {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
}

export function getRequest(url: string, headers?: Record<string, string>) {
    return new NextRequest(new URL(url, "http://localhost:3000"), { headers });
}
