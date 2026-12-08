import { useMemo } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Gauge,
  Info,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";

interface DriverRiskWeightSliderProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
  showGuidance?: boolean;
  className?: string;
}

type RiskLevel = "minimal" | "low" | "balanced" | "high" | "maximum";

interface RiskProfile {
  level: RiskLevel;
  label: string;
  description: string;
  guidance: string;
  icon: typeof ShieldCheck;
}

const DEFAULT_MIN = 0;
const DEFAULT_MAX = 10;

const PROFILES: Record<RiskLevel, RiskProfile> = {
  minimal: {
    level: "minimal",
    label: "Minimal",
    description: "Safety preference has minimal influence on route scoring.",
    guidance:
      "Use only when safety rules are already enforced independently and this weight is intentionally configured for a controlled planning scenario.",
    icon: Gauge,
  },
  low: {
    level: "low",
    label: "Low",
    description: "Safety contributes modestly to optimization decisions.",
    guidance:
      "Provides some risk sensitivity while allowing operational efficiency objectives to dominate the scoring preference.",
    icon: ShieldCheck,
  },
  balanced: {
    level: "balanced",
    label: "Balanced",
    description: "Safety and operational efficiency receive balanced consideration.",
    guidance:
      "A practical starting point for general fleet planning. Mandatory safety and legal constraints must still be enforced separately.",
    icon: CheckCircle2,
  },
  high: {
    level: "high",
    label: "High",
    description: "Risk exposure has a strong influence on route and driver selection.",
    guidance:
      "Useful for operations with elevated exposure, demanding schedules or sensitive cargo. Review assignments for fairness and data quality.",
    icon: ShieldAlert,
  },
  maximum: {
    level: "maximum",
    label: "Maximum",
    description: "Risk-related optimization penalties receive the strongest configured preference.",
    guidance:
      "Use for carefully governed high-risk operations. This setting does not automatically prohibit unsafe assignments or replace mandatory controls.",
    icon: AlertTriangle,
  },
};

function getRiskLevel(value: number, min: number, max: number): RiskLevel {
  const range = max - min;

  if (range <= 0) return "balanced";

  const ratio = (value - min) / range;

  if (ratio <= 0.1) return "minimal";
  if (ratio <= 0.3) return "low";
  if (ratio <= 0.7) return "balanced";
  if (ratio <= 0.9) return "high";

  return "maximum";
}

export default function DriverRiskWeightSlider({
  value,
  onChange,
  min = DEFAULT_MIN,
  max = DEFAULT_MAX,
  disabled = false,
  showGuidance = true,
  className = "",
}: DriverRiskWeightSliderProps) {
  const safeMin = Number.isFinite(min) ? min : DEFAULT_MIN;
  const safeMax =
    Number.isFinite(max) && max > safeMin ? max : DEFAULT_MAX;

  const safeValue = useMemo(() => {
    const numericValue = Number.isFinite(value) ? value : safeMin;
    return Math.min(safeMax, Math.max(safeMin, numericValue));
  }, [safeMax, safeMin, value]);

  const level = getRiskLevel(safeValue, safeMin, safeMax);
  const profile = PROFILES[level];
  const ProfileIcon = profile.icon;

  const percentage =
    ((safeValue - safeMin) / (safeMax - safeMin)) * 100;

  const marks = [
    { value: safeMin, label: "Minimal" },
    { value: safeMin + (safeMax - safeMin) * 0.25, label: "Low" },
    { value: safeMin + (safeMax - safeMin) * 0.5, label: "Balanced" },
    { value: safeMin + (safeMax - safeMin) * 0.75, label: "High" },
    { value: safeMax, label: "Maximum" },
  ];

  return (
    <section className={`space-y-5 ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="rounded-xl bg-blue-50 p-2.5 text-blue-700">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Driver risk influence
            </h3>
            <p className="mt-1 max-w-xl text-xs leading-5 text-slate-500">
              Adjust the relative penalty assigned to risk exposure during
              route and driver optimization.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-right">
          <p className="text-xs text-slate-500">Current weight</p>
          <p className="mt-0.5 text-xl font-semibold tabular-nums text-slate-950">
            {safeValue.toFixed(1)}
            <span className="ml-1 text-xs font-normal text-slate-400">
              / {safeMax}
            </span>
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-slate-900">
              {profile.label} safety weighting
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {profile.description}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
            <ProfileIcon className="h-3.5 w-3.5" />
            {profile.label}
          </span>
        </div>

        <input
          type="range"
          min={safeMin}
          max={safeMax}
          step="0.1"
          value={safeValue}
          disabled={disabled}
          onChange={(event) => onChange(Number(event.target.value))}
          aria-label="Driver risk optimization weight"
          aria-valuetext={`${safeValue.toFixed(1)} out of ${safeMax}, ${profile.label} weighting`}
          className="h-2 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
          style={{
            background: `linear-gradient(to right, #2563eb 0%, #2563eb ${percentage}%, #e2e8f0 ${percentage}%, #e2e8f0 100%)`,
          }}
        />

        <div className="mt-3 flex justify-between text-[11px] text-slate-400">
          <span>Lower influence</span>
          <span>Higher influence</span>
        </div>

        <div className="mt-5 grid grid-cols-5 gap-1">
          {marks.map((mark, index) => {
            const selected = level === getRiskLevel(mark.value, safeMin, safeMax);

            return (
              <button
                key={`${mark.label}-${index}`}
                type="button"
                disabled={disabled}
                onClick={() => onChange(Number(mark.value.toFixed(1)))}
                className={`rounded-lg px-1 py-2 text-center text-[10px] font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  selected
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                }`}
              >
                {mark.label}
              </button>
            );
          })}
        </div>
      </div>

      {showGuidance && (
        <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
            <div>
              <p className="text-sm font-semibold text-blue-950">
                Configuration guidance
              </p>
              <p className="mt-1 text-xs leading-5 text-blue-900">
                {profile.guidance}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex items-start gap-3 rounded-xl border border-slate-200 p-3">
          <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
          <div>
            <p className="text-xs font-semibold text-slate-800">
              Optimization influence
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              This value influences the solver's scoring preference when
              supported by the configured optimization model.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/50 p-3">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <div>
            <p className="text-xs font-semibold text-amber-900">
              Safety control boundary
            </p>
            <p className="mt-1 text-xs leading-5 text-amber-800">
              Driver fatigue, incident history and risk indicators must not be
              treated as diagnoses or automatic proof of unsafe conduct.
              Enforce legal limits and mandatory safety policies independently.
            </p>
          </div>
        </div>
      </div>

      {disabled && (
        <p className="text-xs text-slate-400">
          Driver risk weighting is currently locked.
        </p>
      )}
    </section>
  );
}
