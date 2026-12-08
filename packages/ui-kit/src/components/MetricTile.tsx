import {
  forwardRef,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import { cn } from "../utils/cn";

export type MetricTrend = "positive" | "negative" | "neutral";

export type MetricTileVariant =
  | "default"
  | "outlined"
  | "elevated"
  | "glass";

export interface MetricTileProps
  extends HTMLAttributes<HTMLDivElement> {
  title: string;
  value?: string | number;

  description?: string;
  icon?: ReactNode;

  change?: number;
  changeLabel?: string;
  trend?: MetricTrend;

  prefix?: string;
  suffix?: string;

  loading?: boolean;
  unavailable?: boolean;

  variant?: MetricTileVariant;
  footer?: ReactNode;

  sparkline?: number[];
  sparklineLabel?: string;

  formatValue?: (value: number) => string;
}

const variantClasses: Record<MetricTileVariant, string> = {
  default: "border border-border bg-card shadow-sm",
  outlined: "border border-border bg-transparent",
  elevated: "border border-border/60 bg-card shadow-md",
  glass: "border border-white/20 bg-card/70 shadow-lg backdrop-blur-xl",
};

const trendClasses: Record<MetricTrend, string> = {
  positive: "text-emerald-600 dark:text-emerald-400",
  negative: "text-red-600 dark:text-red-400",
  neutral: "text-muted-foreground",
};

function TrendIndicator({
  change,
  trend,
  label,
}: {
  change: number;
  trend: MetricTrend;
  label?: string;
}) {
  const direction =
    change > 0 ? "up" : change < 0 ? "down" : "unchanged";

  const symbol =
    change > 0 ? "↑" : change < 0 ? "↓" : "→";

  const accessibleLabel =
    label ??
    `${Math.abs(change)} percent ${direction}`;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-xs font-semibold",
        trendClasses[trend],
      )}
      aria-label={accessibleLabel}
      title={accessibleLabel}
    >
      <span aria-hidden="true">{symbol}</span>
      {Math.abs(change).toFixed(1)}%
    </span>
  );
}

function Sparkline({
  values,
  label,
}: {
  values: number[];
  label?: string;
}) {
  const validValues = values.filter(Number.isFinite);

  if (validValues.length < 2) return null;

  const min = Math.min(...validValues);
  const max = Math.max(...validValues);
  const range = max - min || 1;

  const points = validValues
    .map((value, index) => {
      const x = (index / (validValues.length - 1)) * 100;
      const y = 28 - ((value - min) / range) * 24;

      return `${x},${y}`;
    })
    .join(" ");

  return (
    <svg
      viewBox="0 0 100 32"
      className="h-8 w-24 shrink-0 overflow-visible text-primary"
      role="img"
      aria-label={label ?? "Metric trend"}
    >
      <polyline
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function MetricSkeleton() {
  return (
    <div className="space-y-3 animate-pulse" aria-hidden="true">
      <div className="h-3 w-28 rounded bg-muted" />
      <div className="h-8 w-36 rounded bg-muted" />
      <div className="h-3 w-24 rounded bg-muted" />
    </div>
  );
}

export const MetricTile = forwardRef<HTMLDivElement, MetricTileProps>(
  (
    {
      title,
      value,
      description,
      icon,
      change,
      changeLabel,
      trend,
      prefix,
      suffix,
      loading = false,
      unavailable = false,
      variant = "default",
      footer,
      sparkline,
      sparklineLabel,
      formatValue,
      className,
      ...props
    },
    ref,
  ) => {
    const effectiveTrend =
      trend ??
      (change === undefined || change === 0
        ? "neutral"
        : change > 0
          ? "positive"
          : "negative");

    const formattedValue =
      typeof value === "number"
        ? formatValue?.(value) ?? value.toLocaleString()
        : value;

    return (
      <div
        ref={ref}
        className={cn(
          "flex min-w-0 flex-col rounded-xl p-5",
          variantClasses[variant],
          className,
        )}
        {...props}
      >
        {loading ? (
          <MetricSkeleton />
        ) : (
          <>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-muted-foreground">
                  {title}
                </p>
              </div>

              {icon && (
                <div
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"
                >
                  {icon}
                </div>
              )}
            </div>

            <div className="mt-4 flex min-w-0 items-end justify-between gap-3">
              <div className="min-w-0">
                {unavailable || value === undefined ? (
                  <p className="text-2xl font-semibold text-muted-foreground">
                    —
                  </p>
                ) : (
                  <p className="break-words text-2xl font-bold tracking-tight text-foreground">
                    {prefix}
                    {formattedValue}
                    {suffix && (
                      <span className="ml-1 text-sm font-medium text-muted-foreground">
                        {suffix}
                      </span>
                    )}
                  </p>
                )}

                {description && (
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {description}
                  </p>
                )}
              </div>

              {sparkline && (
                <Sparkline
                  values={sparkline}
                  label={sparklineLabel}
                />
              )}
            </div>

            {(change !== undefined || footer) && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
                {change !== undefined && (
                  <TrendIndicator
                    change={change}
                    trend={effectiveTrend}
                    label={changeLabel}
                  />
                )}

                {footer && (
                  <div className="text-xs text-muted-foreground">
                    {footer}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    );
  },
);

MetricTile.displayName = "MetricTile";
