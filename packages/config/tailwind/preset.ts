import type { Config } from "tailwindcss";

const driveOptimaPreset = {
  darkMode: "class",

  theme: {
    screens: {
      xs: "480px",
      sm: "640px",
      md: "768px",
      lg: "1024px",
      xl: "1280px",
      "2xl": "1536px",
      "3xl": "1920px",
    },

    container: {
      center: true,
      padding: {
        DEFAULT: "1rem",
        sm: "1.5rem",
        lg: "2rem",
        "2xl": "2.5rem",
      },
      screens: {
        "2xl": "1600px",
        "3xl": "1840px",
      },
    },

    extend: {
      colors: {
        brand: {
          DEFAULT: "#2563EB",
          50: "#EFF6FF",
          100: "#DBEAFE",
          200: "#BFDBFE",
          300: "#93C5FD",
          400: "#60A5FA",
          500: "#3B82F6",
          600: "#2563EB",
          700: "#1D4ED8",
          800: "#1E40AF",
          900: "#1E3A8A",
          950: "#172554",
        },

        accent: {
          DEFAULT: "#06B6D4",
          50: "#ECFEFF",
          100: "#CFFAFE",
          200: "#A5F3FC",
          300: "#67E8F9",
          400: "#22D3EE",
          500: "#06B6D4",
          600: "#0891B2",
          700: "#0E7490",
          800: "#155E75",
          900: "#164E63",
        },

        success: {
          DEFAULT: "#16A34A",
          light: "#DCFCE7",
          dark: "#166534",
        },

        warning: {
          DEFAULT: "#D97706",
          light: "#FEF3C7",
          dark: "#92400E",
        },

        danger: {
          DEFAULT: "#DC2626",
          light: "#FEE2E2",
          dark: "#991B1B",
        },

        info: {
          DEFAULT: "#0284C7",
          light: "#E0F2FE",
          dark: "#075985",
        },

        surface: {
          DEFAULT: "#FFFFFF",
          muted: "#F8FAFC",
          subtle: "#F1F5F9",
          elevated: "#FFFFFF",
          inverse: "#0F172A",
        },

        slate: {
          25: "#FCFDFE",
          150: "#E8EDF3",
          850: "#172235",
          925: "#0B1220",
        },

        border: {
          DEFAULT: "#E2E8F0",
          subtle: "#F1F5F9",
          strong: "#CBD5E1",
        },

        foreground: {
          DEFAULT: "#0F172A",
          secondary: "#475569",
          muted: "#64748B",
          subtle: "#94A3B8",
          inverse: "#F8FAFC",
        },

        chart: {
          blue: "#3B82F6",
          cyan: "#06B6D4",
          green: "#22C55E",
          amber: "#F59E0B",
          red: "#EF4444",
          violet: "#8B5CF6",
          pink: "#EC4899",
          teal: "#14B8A6",
        },

        fleet: {
          active: "#16A34A",
          idle: "#64748B",
          maintenance: "#D97706",
          offline: "#DC2626",
          dispatched: "#2563EB",
          delayed: "#EA580C",
        },
      },

      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "sans-serif",
        ],
        display: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
        mono: [
          "JetBrains Mono",
          "ui-monospace",
          "SFMono-Regular",
          "Consolas",
          "monospace",
        ],
      },

      fontSize: {
        "2xs": ["0.625rem", { lineHeight: "0.875rem" }],
        "3xs": ["0.5625rem", { lineHeight: "0.75rem" }],
      },

      letterSpacing: {
        tighter: "-0.04em",
        tight: "-0.025em",
        normal: "0",
        wide: "0.025em",
        wider: "0.05em",
        widest: "0.1em",
      },

      spacing: {
        4.5: "1.125rem",
        5.5: "1.375rem",
        13: "3.25rem",
        15: "3.75rem",
        18: "4.5rem",
        22: "5.5rem",
        26: "6.5rem",
        30: "7.5rem",
        34: "8.5rem",
        100: "25rem",
        112: "28rem",
        128: "32rem",
      },

      borderRadius: {
        xs: "0.25rem",
        sm: "0.375rem",
        DEFAULT: "0.5rem",
        md: "0.625rem",
        lg: "0.75rem",
        xl: "1rem",
        "2xl": "1.25rem",
        "3xl": "1.5rem",
        "4xl": "2rem",
        panel: "1rem",
        control: "0.625rem",
      },

      boxShadow: {
        soft: "0 2px 8px rgb(15 23 42 / 0.04)",
        card: "0 4px 16px rgb(15 23 42 / 0.06)",
        elevated: "0 12px 32px rgb(15 23 42 / 0.10)",
        floating: "0 20px 48px rgb(15 23 42 / 0.14)",
        brand: "0 8px 24px rgb(37 99 235 / 0.20)",
        "brand-lg": "0 12px 36px rgb(37 99 235 / 0.24)",
        inner: "inset 0 1px 2px rgb(15 23 42 / 0.06)",
        glass: "0 8px 32px rgb(15 23 42 / 0.08)",
        "glass-dark": "0 8px 32px rgb(0 0 0 / 0.24)",
      },

      backdropBlur: {
        xs: "2px",
        glass: "12px",
        "glass-lg": "20px",
      },

      opacity: {
        2: "0.02",
        4: "0.04",
        8: "0.08",
        12: "0.12",
        88: "0.88",
        92: "0.92",
        96: "0.96",
      },

      zIndex: {
        60: "60",
        70: "70",
        80: "80",
        90: "90",
        100: "100",
        toast: "110",
        modal: "120",
        overlay: "130",
        tooltip: "140",
      },

      transitionDuration: {
        0: "0ms",
        250: "250ms",
        350: "350ms",
        400: "400ms",
        600: "600ms",
      },

      transitionTimingFunction: {
        "out-expo": "cubic-bezier(0.16, 1, 0.3, 1)",
        "in-out-expo": "cubic-bezier(0.87, 0, 0.13, 1)",
      },

      keyframes: {
        "fade-in": {
          from: {
            opacity: "0",
          },
          to: {
            opacity: "1",
          },
        },

        "fade-up": {
          from: {
            opacity: "0",
            transform: "translateY(8px)",
          },
          to: {
            opacity: "1",
            transform: "translateY(0)",
          },
        },

        "fade-down": {
          from: {
            opacity: "0",
            transform: "translateY(-8px)",
          },
          to: {
            opacity: "1",
            transform: "translateY(0)",
          },
        },

        "scale-in": {
          from: {
            opacity: "0",
            transform: "scale(0.96)",
          },
          to: {
            opacity: "1",
            transform: "scale(1)",
          },
        },

        shimmer: {
          "0%": {
            backgroundPosition: "-200% 0",
          },
          "100%": {
            backgroundPosition: "200% 0",
          },
        },

        "pulse-soft": {
          "0%, 100%": {
            opacity: "1",
          },
          "50%": {
            opacity: "0.65",
          },
        },

        "slide-in-right": {
          from: {
            opacity: "0",
            transform: "translateX(12px)",
          },
          to: {
            opacity: "1",
            transform: "translateX(0)",
          },
        },

        "slide-in-left": {
          from: {
            opacity: "0",
            transform: "translateX(-12px)",
          },
          to: {
            opacity: "1",
            transform: "translateX(0)",
          },
        },
      },

      animation: {
        "fade-in": "fade-in 200ms ease-out both",
        "fade-up": "fade-up 300ms ease-out both",
        "fade-down": "fade-down 300ms ease-out both",
        "scale-in": "scale-in 200ms ease-out both",
        shimmer: "shimmer 1.8s linear infinite",
        "pulse-soft": "pulse-soft 2s ease-in-out infinite",
        "slide-in-right": "slide-in-right 250ms ease-out both",
        "slide-in-left": "slide-in-left 250ms ease-out both",
      },
    },
  },

  plugins: [],
} satisfies Config;

export default driveOptimaPreset;
