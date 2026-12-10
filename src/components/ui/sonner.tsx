"use client"

import {Toaster as Sonner, ToasterProps} from "sonner"

const Toaster = ({...props}: ToasterProps) => {
    return (
        <Sonner
            className="toaster group"
            position="bottom-center"
            toastOptions={{
                classNames: {
                    toast: "!rounded-md !border-0 !font-sans !text-label-sm !shadow-lg !px-4 !py-3 !bg-inverse-surface !text-inverse-on-surface",
                    success: "!bg-tertiary !text-on-tertiary",
                    error: "!bg-error !text-on-error",
                    description: "!text-current/80",
                },
            }}
            {...props}
        />
    )
}

export {Toaster}
