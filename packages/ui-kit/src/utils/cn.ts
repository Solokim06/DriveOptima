import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Combines conditional class names and resolves conflicting Tailwind classes.
 *
 * Examples:
 * cn("px-2 py-1", isActive && "bg-primary")
 * cn(["flex", "items-center"], { hidden: isHidden })
 * cn("px-2 px-4") // resolves to px-4
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export type { ClassValue };
