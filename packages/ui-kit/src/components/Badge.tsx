import {
  forwardRef,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import { cn } from "../utils/cn";

export type BadgeVariant =
  | "default"
  | "primary"
  | "secondary"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "outline"
  | "neutral";

export type BadgeSize = "sm" | "md" | "lg";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: BadgeSize;
  icon?: ReactNode;
  dot?: boolean;
  pulse?: boolean;
  removable?: boolean;
  onRemove?: () => void;
}

const variantClasses: Record<BadgeVariant, string> = {
  default:
    "border border-border bg-muted text-foreground",
  primary:
    "border border-primary/20 bg-primary/10 text-primary",
  secondary:
    "border border-secondary/20 bg-secondary/10 text-secondary-foreground",
  success:
    "border border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  warning:
    "border border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  danger:
    "border border-red-500/20 bg-red-500/10 text-red-700 dark:text-red-400",
  info:
    "border border-sky-500/20 bg-sky-500/10 text-sky-700 dark:text-sky-400",
  outline:
    "border border-border bg-transparent text-foreground",
  neutral:
    "border border-gray-500/20 bg-gray-500/10 text-gray-600 dark:text-gray-300",
};

const sizeClasses: Record<BadgeSize, string> = {
  sm: "min-h-5 px-1.5 text-[10px] gap-1",
  md: "min-h-6 px-2 text-xs gap-1.5",
  lg: "min-h-7 px-2.5 text-sm gap-2",
};

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  (
    {
      variant = "default",
      size = "md",
      icon,
      dot = false,
      pulse = false,
      removable = false,
      onRemove,
      className,
      children,
      ...props
    },
    ref,
  ) => {
    const showDot = dot || pulse;

    return (
      <span
        ref={ref}
        className={cn(
          "inline-flex w-fit max-w-full items-center rounded-full font-medium leading-none",
          "whitespace-nowrap transition-colors",
          "focus-within:outline-none focus-within:ring-2 focus-within:ring-ring",
          variantClasses[variant],
          sizeClasses[size],
          className,
        )}
        {...props}
      >
        {showDot && (
          <span className="relative flex h-1.5 w-1.5 shrink-0">
            {pulse && (
              <span
                aria-hidden="true"
                className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-50"
              />
            )}

            <span
              aria-hidden="true"
              className="relative inline-flex h-1.5 w-1.5 rounded-full bg-current"
            />
          </span>
        )}

        {icon && (
          <span
            aria-hidden="true"
            className="inline-flex shrink-0 items-center"
          >
            {icon}
          </span>
        )}

        <span className="min-w-0 truncate">{children}</span>

        {removable && (
          <button
            type="button"
            aria-label="Remove badge"
            onClick={onRemove}
            className={cn(
              "ml-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center",
              "rounded-full opacity-70 transition-opacity hover:opacity-100",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            )}
          >
            <svg
              viewBox="0 0 16 16"
              width="12"
              height="12"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="m4 4 8 8M12 4l-8 8" />
            </svg>
          </button>
        )}
      </span>
    );
  },
);

Badge.displayName = "Badge";
