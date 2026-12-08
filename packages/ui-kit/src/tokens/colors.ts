/**
 * DriveOptima Global — Color Design Tokens
 *
 * Semantic color references are mapped to CSS custom properties.
 * Define the corresponding variables in the consuming application's
 * global stylesheet for light and dark themes.
 */

export const colors = {
  background: {
    DEFAULT: "hsl(var(--background))",
    foreground: "hsl(var(--foreground))",
    muted: "hsl(var(--muted))",
    mutedForeground: "hsl(var(--muted-foreground))",
    subtle: "hsl(var(--surface-subtle))",
    elevated: "hsl(var(--surface-elevated))",
    overlay: "hsl(var(--overlay))",
  },

  primary: {
    DEFAULT: "hsl(var(--primary))",
    foreground: "hsl(var(--primary-foreground))",
    hover: "hsl(var(--primary-hover))",
    subtle: "hsl(var(--primary-subtle))",
    border: "hsl(var(--primary-border))",
  },

  secondary: {
    DEFAULT: "hsl(var(--secondary))",
    foreground: "hsl(var(--secondary-foreground))",
    hover: "hsl(var(--secondary-hover))",
  },

  accent: {
    DEFAULT: "hsl(var(--accent))",
    foreground: "hsl(var(--accent-foreground))",
    hover: "hsl(var(--accent-hover))",
  },

  destructive: {
    DEFAULT: "hsl(var(--destructive))",
    foreground: "hsl(var(--destructive-foreground))",
    subtle: "hsl(var(--destructive-subtle))",
    border: "hsl(var(--destructive-border))",
  },

  success: {
    DEFAULT: "hsl(var(--success))",
    foreground: "hsl(var(--success-foreground))",
    subtle: "hsl(var(--success-subtle))",
    border: "hsl(var(--success-border))",
  },

  warning: {
    DEFAULT: "hsl(var(--warning))",
    foreground: "hsl(var(--warning-foreground))",
    subtle: "hsl(var(--warning-subtle))",
    border: "hsl(var(--warning-border))",
  },

  info: {
    DEFAULT: "hsl(var(--info))",
    foreground: "hsl(var(--info-foreground))",
    subtle: "hsl(var(--info-subtle))",
    border: "hsl(var(--info-border))",
  },

  border: {
    DEFAULT: "hsl(var(--border))",
    input: "hsl(var(--input))",
    strong: "hsl(var(--border-strong))",
    focus: "hsl(var(--ring))",
  },

  fleet: {
    active: "hsl(var(--fleet-active))",
    idle: "hsl(var(--fleet-idle))",
    moving: "hsl(var(--fleet-moving))",
    maintenance: "hsl(var(--fleet-maintenance))",
    offline: "hsl(var(--fleet-offline))",
    delayed: "hsl(var(--fleet-delayed))",
    critical: "hsl(var(--fleet-critical))",
  },

  logistics: {
    pending: "hsl(var(--logistics-pending))",
    assigned: "hsl(var(--logistics-assigned))",
    inTransit: "hsl(var(--logistics-in-transit))",
    delivered: "hsl(var(--logistics-delivered))",
    failed: "hsl(var(--logistics-failed))",
  },

  safety: {
    safe: "hsl(var(--safety-safe))",
    caution: "hsl(var(--safety-caution))",
    highRisk: "hsl(var(--safety-high-risk))",
    critical: "hsl(var(--safety-critical))",
  },

  chart: {
    series1: "hsl(var(--chart-1))",
    series2: "hsl(var(--chart-2))",
    series3: "hsl(var(--chart-3))",
    series4: "hsl(var(--chart-4))",
    series5: "hsl(var(--chart-5))",
    grid: "hsl(var(--chart-grid))",
    axis: "hsl(var(--chart-axis))",
    tooltip: "hsl(var(--chart-tooltip))",
  },

  map: {
    background: "hsl(var(--map-background))",
    road: "hsl(var(--map-road))",
    route: "hsl(var(--map-route))",
    geofence: "hsl(var(--map-geofence))",
    selected: "hsl(var(--map-selected))",
    cluster: "hsl(var(--map-cluster))",
  },
} as const;

/**
 * Concrete fallback palette for applications that need fixed values
 * for non-theme-aware contexts, exported assets or external systems.
 *
 * Prefer semantic CSS-variable tokens for application components.
 */
export const palette = {
  slate: {
    50: "#f8fafc",
    100: "#f1f5f9",
    200: "#e2e8f0",
    300: "#cbd5e1",
    400: "#94a3b8",
    500: "#64748b",
    600: "#475569",
    700: "#334155",
    800: "#1e293b",
    900: "#0f172a",
    950: "#020617",
  },

  blue: {
    50: "#eff6ff",
    100: "#dbeafe",
    200: "#bfdbfe",
    300: "#93c5fd",
    400: "#60a5fa",
    500: "#3b82f6",
    600: "#2563eb",
    700: "#1d4ed8",
    800: "#1e40af",
    900: "#1e3a8a",
  },

  green: {
    50: "#f0fdf4",
    100: "#dcfce7",
    200: "#bbf7d0",
    300: "#86efac",
    400: "#4ade80",
    500: "#22c55e",
    600: "#16a34a",
    700: "#15803d",
    800: "#166534",
    900: "#14532d",
  },

  amber: {
    50: "#fffbeb",
    100: "#fef3c7",
    200: "#fde68a",
    300: "#fcd34d",
    400: "#fbbf24",
    500: "#f59e0b",
    600: "#d97706",
    700: "#b45309",
    800: "#92400e",
    900: "#78350f",
  },

  red: {
    50: "#fef2f2",
    100: "#fee2e2",
    200: "#fecaca",
    300: "#fca5a5",
    400: "#f87171",
    500: "#ef4444",
    600: "#dc2626",
    700: "#b91c1c",
    800: "#991b1b",
    900: "#7f1d1d",
  },

  emerald: {
    50: "#ecfdf5",
    100: "#d1fae5",
    200: "#a7f3d0",
    300: "#6ee7b7",
    400: "#34d399",
    500: "#10b981",
    600: "#059669",
    700: "#047857",
    800: "#065f46",
    900: "#064e3b",
  },
} as const;

export type SemanticColorGroup = keyof typeof colors;
export type PaletteName = keyof typeof palette;
