import {
  forwardRef,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import { cn } from "../utils/cn";

export interface EmptyStateAction {
  label: string;
  onClick: () => void;
  variant?: "primary" | "secondary" | "outline";
  disabled?: boolean;
}

export interface EmptyStateProps
  extends HTMLAttributes<HTMLDivElement> {
  icon?: ReactNode;
  illustration?: ReactNode;

  title: string;
  description?: string;

  primaryAction?: EmptyStateAction;
  secondaryAction?: EmptyStateAction;

  size?: "sm" | "md" | "lg";
  bordered?: boolean;
}

const sizeClasses = {
  sm: {
    container: "gap-3 py-8 px-4",
    icon: "h-10 w-10",
    title: "text-sm",
    description: "text-xs max-w-sm",
  },
  md: {
    container: "gap-4 py-12 px-6",
    icon: "h-14 w-14",
    title: "text-base",
    description: "text-sm max-w-md",
  },
  lg: {
    container: "gap-5 py-16 px-8",
    icon: "h-20 w-20",
    title: "text-lg",
    description: "text-sm max-w-lg",
  },
} as const;

const actionClasses = {
  primary:
    "bg-primary text-primary-foreground hover:bg-primary/90",
  secondary:
    "bg-secondary text-secondary-foreground hover:bg-secondary/80",
  outline:
    "border border-border bg-background text-foreground hover:bg-accent",
} as const;

export const EmptyState = forwardRef<HTMLDivElement, EmptyStateProps>(
  (
    {
      icon,
      illustration,
      title,
      description,
      primaryAction,
      secondaryAction,
      size = "md",
      bordered = false,
      className,
      ...props
    },
    ref,
  ) => {
    const styles = sizeClasses[size];

    return (
      <div
        ref={ref}
        role="status"
        className={cn(
          "flex w-full flex-col items-center justify-center text-center",
          styles.container,
          bordered && "rounded-xl border border-dashed border-border",
          className,
        )}
        {...props}
      >
        {illustration ? (
          <div className="flex items-center justify-center">
            {illustration}
          </div>
        ) : (
          <div
            aria-hidden="true"
            className={cn(
              "flex shrink-0 items-center justify-center rounded-2xl",
              "bg-muted text-muted-foreground",
              styles.icon,
            )}
          >
            {icon ?? (
              <svg
                viewBox="0 0 24 24"
                width="28"
                height="28"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="4" width="18" height="16" rx="2" />
                <path d="M8 9h8M8 13h5" />
                <path d="m9 17 2 2 4-4" />
              </svg>
            )}
          </div>
        )}

        <div className="flex max-w-full flex-col items-center gap-1.5">
          <h3 className={cn("font-semibold text-foreground", styles.title)}>
            {title}
          </h3>

          {description && (
            <p
              className={cn(
                "leading-relaxed text-muted-foreground",
                styles.description,
              )}
            >
              {description}
            </p>
          )}
        </div>

        {(primaryAction || secondaryAction) && (
          <div className="flex flex-wrap items-center justify-center gap-3">
            {primaryAction && (
              <button
                type="button"
                onClick={primaryAction.onClick}
                disabled={primaryAction.disabled}
                className={cn(
                  "inline-flex h-9 items-center justify-center rounded-lg px-4",
                  "text-sm font-medium transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  "disabled:pointer-events-none disabled:opacity-50",
                  actionClasses[primaryAction.variant ?? "primary"],
                )}
              >
                {primaryAction.label}
              </button>
            )}

            {secondaryAction && (
              <button
                type="button"
                onClick={secondaryAction.onClick}
                disabled={secondaryAction.disabled}
                className={cn(
                  "inline-flex h-9 items-center justify-center rounded-lg px-4",
                  "text-sm font-medium transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  "disabled:pointer-events-none disabled:opacity-50",
                  actionClasses[secondaryAction.variant ?? "outline"],
                )}
              >
                {secondaryAction.label}
              </button>
            )}
          </div>
        )}
      </div>
    );
  },
);

EmptyState.displayName = "EmptyState";
