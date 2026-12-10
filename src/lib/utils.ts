import { type ClassValue, clsx } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// Register the design-system type scale so `text-label-sm` is treated as a
// font size and is not dropped when combined with a `text-<color>` class.
const twMerge = extendTailwindMerge({
    extend: {
        theme: {
            text: [
                "display-lg", "display-sm", "headline-lg", "headline-md", "headline-sm",
                "title-md", "body-md", "body-sm", "label-lg", "label-sm", "mono-kpi", "mono-sm",
            ],
        },
    },
})

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}
