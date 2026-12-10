import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-label-sm font-semibold transition-all duration-150 active:scale-[0.985] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
    {
        variants: {
            variant: {
                default:
                    "bg-gradient-to-r from-primary to-brand-violet text-on-primary shadow-sm hover:opacity-95 dark:from-primary-container dark:to-brand-violet dark:text-white",
                destructive:
                    "bg-error text-on-error shadow-xs hover:bg-error/90 focus-visible:ring-error/20",
                outline:
                    "border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container",
                secondary:
                    "bg-surface-container text-on-surface hover:bg-surface-container-high",
                ghost:
                    "text-on-surface-variant hover:bg-surface-container hover:text-on-surface",
                link: "text-primary underline-offset-4 hover:underline",
            },
            size: {
                default: "h-11 px-5 py-2 has-[>svg]:px-4",
                sm: "h-9 rounded-md gap-1.5 px-3 has-[>svg]:px-2.5",
                lg: "h-12 rounded-md px-8 text-label-lg has-[>svg]:px-6",
                icon: "size-11",
            },
        },
        defaultVariants: {
            variant: "default",
            size: "default",
        },
    }
)

function Button({
                    className,
                    variant,
                    size,
                    asChild = false,
                    ...props
                }: React.ComponentProps<"button"> &
    VariantProps<typeof buttonVariants> & {
    asChild?: boolean
}) {
    const Comp = asChild ? Slot : "button"

    return (
        <Comp
            data-slot="button"
            className={cn(buttonVariants({ variant, size, className }))}
            {...props}
        />
    )
}

export { Button, buttonVariants }
