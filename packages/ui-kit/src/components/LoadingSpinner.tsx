import {
  forwardRef,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import { cn } from "../utils/cn";

export type LoadingSpinnerSize = "xs" | "sm" | "md" | "lg" | "xl";

export type LoadingSpinnerVariant =
  | "default"
  | "primary"
  | "muted"
  | "white";

export interface LoadingSpinnerProps
  extends HTMLAttributes<HTMLDivElement> {
  size?: LoadingSpinnerSize;
  variant?: LoadingSpinnerVariant;

  label?: string;
  showLabel?: boolean;

  inline?: boolean;
  overlay?: boolean;
  fullscreen?: boolean;

  children?: ReactNode;
}

const sizeClasses: Record<LoadingSpinnerSize, string> = {
  xs: "h-3 w-3 border-[1.5px]",
  sm: "h-4 w-4 border-2",
  md: "h-6 w-6 border-2",
  lg: "h-9 w-9 border-[3px]",
  xl: "h-12 w-12 border-4",
};

const variantClasses: Record<LoadingSpinnerVariant, string> = {
  default: "border-muted-foreground/25 border-t-muted-foreground",
  primary: "border-primary/20 border-t-primary",
  muted: "border-muted border-t-muted-foreground",
  white: "border-white/30 border-t-white",
};

export const LoadingSpinner = forwardRef<
  HTMLDivElement,
  LoadingSpinnerProps
>(
  (
    {
      size = "md",
      variant = "primary",
      label = "Loading",
      showLabel = false,
      inline = false,
      overlay = false,
      fullscreen = false,
      children,
      className,
      ...props
    },
    ref,
  ) => {
    const spinner = (
      <span
        className={cn(
          "inline-block shrink-0 animate-spin rounded-full border-solid",
          sizeClasses[size],
          variantClasses[variant],
        )}
        aria-hidden="true"
      />
    );

    const content = (
      <>
        {spinner}

        {(showLabel || children) && (
          <span className="text-sm text-muted-foreground">
            {children ?? label}
          </span>
        )}
      </>
    );

    return (
      <div
        ref={ref}
        role="status"
        aria-label={label}
        aria-live="polite"
        className={cn(
          "flex items-center justify-center gap-3",
          inline && "inline-flex",
          fullscreen &&
            "fixed inset-0 z-[100] min-h-screen bg-background/80 backdrop-blur-sm",
          overlay &&
            !fullscreen &&
            "absolute inset-0 z-20 min-h-full bg-background/70 backdrop-blur-sm",
          !inline && !fullscreen && !overlay && "min-h-16 w-full",
          className,
        )}
        {...props}
      >
        {content}
      </div>
    );
  },
);

LoadingSpinner.displayName = "LoadingSpinner";

export interface LoadingOverlayProps
  extends Omit<LoadingSpinnerProps, "overlay" | "fullscreen"> {
  fullscreen?: boolean;
}

export function LoadingOverlay({
  fullscreen = false,
  ...props
}: LoadingOverlayProps) {
  return (
    <LoadingSpinner
      {...props}
      overlay={!fullscreen}
      fullscreen={fullscreen}
    />
  );
}
