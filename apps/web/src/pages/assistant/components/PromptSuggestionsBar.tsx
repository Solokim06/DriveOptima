import { useMemo, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  BatteryCharging,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  ClipboardCheck,
  Gauge,
  MapPinned,
  ShieldCheck,
  Sparkles,
  Truck,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export type AssistantPromptMode =
  | "fleet"
  | "logistics"
  | "maintenance"
  | "safety"
  | "analytics"
  | "general";

export interface PromptSuggestionsBarProps {
  onSelect: (prompt: string) => void;
  disabled?: boolean;
  mode?: AssistantPromptMode;
  title?: string;
  maxVisible?: number;
  compact?: boolean;
}

interface PromptSuggestion {
  id: string;
  label: string;
  prompt: string;
  category: string;
  icon: LucideIcon;
}

const PROMPTS: Record<
  AssistantPromptMode,
  PromptSuggestion[]
> = {
  fleet: [
    {
      id: "fleet-utilization",
      label: "Fleet utilization",
      prompt:
        "Analyze fleet utilization across the organization. Identify underutilized vehicles, explain the available evidence, and recommend practical improvements.",
      category: "Optimization",
      icon: Truck,
    },
    {
      id: "vehicle-health",
      label: "Vehicle health",
      prompt:
        "Review the available vehicle health indicators and identify vehicles that may require attention. Separate confirmed faults from predictive warnings.",
      category: "Monitoring",
      icon: Activity,
    },
    {
      id: "fleet-costs",
      label: "Operating costs",
      prompt:
        "Analyze fleet operating costs by vehicle and cost category. Highlight unusual changes and identify opportunities to reduce expenditure.",
      category: "Finance",
      icon: BarChart3,
    },
    {
      id: "idle-vehicles",
      label: "Idle vehicles",
      prompt:
        "Identify vehicles with unusually high idle time and explain the potential operational and fuel-cost implications.",
      category: "Optimization",
      icon: Gauge,
    },
    {
      id: "ev-readiness",
      label: "EV readiness",
      prompt:
        "Assess the available fleet data for electric vehicle transition readiness, including utilization patterns, charging requirements and operational constraints.",
      category: "Sustainability",
      icon: BatteryCharging,
    },
  ],

  logistics: [
    {
      id: "route-efficiency",
      label: "Route efficiency",
      prompt:
        "Evaluate current route performance. Identify avoidable distance, excessive travel time and opportunities to improve route planning.",
      category: "Optimization",
      icon: MapPinned,
    },
    {
      id: "delivery-delays",
      label: "Delivery delays",
      prompt:
        "Investigate delayed deliveries, identify recurring causes and distinguish verified operational events from estimated explanations.",
      category: "Performance",
      icon: CalendarClock,
    },
    {
      id: "capacity-planning",
      label: "Capacity planning",
      prompt:
        "Review fleet and shipment capacity utilization. Identify capacity bottlenecks and suggest practical allocation improvements.",
      category: "Planning",
      icon: Truck,
    },
    {
      id: "route-risk",
      label: "Route risk",
      prompt:
        "Assess operational risks affecting planned routes, including congestion, vehicle constraints and delivery-window conflicts where data is available.",
      category: "Risk",
      icon: CircleAlert,
    },
    {
      id: "dispatch-review",
      label: "Dispatch review",
      prompt:
        "Review dispatch performance and identify opportunities to improve assignment decisions, vehicle availability and departure coordination.",
      category: "Operations",
      icon: ClipboardCheck,
    },
  ],

  maintenance: [
    {
      id: "maintenance-due",
      label: "Upcoming maintenance",
      prompt:
        "Identify vehicles approaching scheduled maintenance and summarize their due dates, current status and operational priorities.",
      category: "Planning",
      icon: Wrench,
    },
    {
      id: "fault-investigation",
      label: "Fault investigation",
      prompt:
        "Analyze recorded vehicle faults and maintenance history. Group recurring problems and identify cases that need further inspection.",
      category: "Diagnostics",
      icon: CircleAlert,
    },
    {
      id: "downtime-analysis",
      label: "Downtime analysis",
      prompt:
        "Analyze vehicle downtime and workshop turnaround times. Identify recurring delays and their impact on fleet availability.",
      category: "Performance",
      icon: Activity,
    },
    {
      id: "maintenance-cost",
      label: "Maintenance costs",
      prompt:
        "Break down maintenance expenditure by vehicle, repair category and period. Flag unusual costs and possible repeat repairs.",
      category: "Finance",
      icon: BarChart3,
    },
    {
      id: "preventive-maintenance",
      label: "Preventive strategy",
      prompt:
        "Review the current preventive maintenance schedule and recommend evidence-based improvements to reduce unplanned downtime.",
      category: "Optimization",
      icon: ClipboardCheck,
    },
  ],

  safety: [
    {
      id: "safety-incidents",
      label: "Incident overview",
      prompt:
        "Summarize recorded safety incidents by severity, location, vehicle and period. Highlight trends supported by the available records.",
      category: "Monitoring",
      icon: ShieldCheck,
    },
    {
      id: "driver-risk",
      label: "Driver risk patterns",
      prompt:
        "Review available driver safety indicators and identify patterns that may require coaching or further investigation. Avoid unsupported conclusions.",
      category: "Driver safety",
      icon: Activity,
    },
    {
      id: "compliance-gaps",
      label: "Compliance gaps",
      prompt:
        "Identify outstanding vehicle and driver compliance requirements, approaching expirations and unresolved documentation issues.",
      category: "Compliance",
      icon: ClipboardCheck,
    },
    {
      id: "incident-investigation",
      label: "Investigate an incident",
      prompt:
        "Help investigate a recorded safety incident by organizing its timeline, available evidence, contributing factors and outstanding questions.",
      category: "Investigation",
      icon: CircleAlert,
    },
    {
      id: "safety-actions",
      label: "Corrective actions",
      prompt:
        "Review open safety corrective actions, identify overdue items and suggest a prioritized follow-up plan.",
      category: "Operations",
      icon: CalendarClock,
    },
  ],

  analytics: [
    {
      id: "performance-summary",
      label: "Performance summary",
      prompt:
        "Prepare an executive summary of fleet and logistics performance for the selected reporting period, including data coverage and important exceptions.",
      category: "Reporting",
      icon: BarChart3,
    },
    {
      id: "fuel-analysis",
      label: "Fuel performance",
      prompt:
        "Analyze fuel consumption and expenditure trends. Identify unusual changes and distinguish measured savings from estimated opportunities.",
      category: "Finance",
      icon: Gauge,
    },
    {
      id: "delivery-performance",
      label: "Delivery performance",
      prompt:
        "Evaluate on-time delivery performance by route, region and reporting period. Identify recurring service gaps and possible causes.",
      category: "Logistics",
      icon: CalendarClock,
    },
    {
      id: "safety-trends",
      label: "Safety trends",
      prompt:
        "Analyze safety incident trends over time, including severity distribution and changes in reporting patterns.",
      category: "Safety",
      icon: ShieldCheck,
    },
    {
      id: "data-quality",
      label: "Data quality review",
      prompt:
        "Assess the completeness, freshness and consistency of the operational data used in current analytics. Identify limitations that could affect decisions.",
      category: "Data governance",
      icon: ClipboardCheck,
    },
  ],

  general: [
    {
      id: "daily-briefing",
      label: "Daily operations briefing",
      prompt:
        "Prepare a concise operational briefing covering fleet availability, delivery performance, maintenance priorities, safety exceptions and outstanding actions.",
      category: "Operations",
      icon: ClipboardCheck,
    },
    {
      id: "operational-risks",
      label: "Operational risks",
      prompt:
        "Identify the most important current operational risks using available records. Rank them by impact and urgency, and explain the supporting evidence.",
      category: "Risk",
      icon: ShieldCheck,
    },
    {
      id: "improvement-plan",
      label: "Improvement plan",
      prompt:
        "Identify three practical opportunities to improve operational efficiency. Explain the expected impact, required information and implementation considerations.",
      category: "Strategy",
      icon: Sparkles,
    },
    {
      id: "exception-review",
      label: "Exception review",
      prompt:
        "Summarize unresolved operational exceptions and recommend a prioritized action list with responsible teams where ownership information is available.",
      category: "Monitoring",
      icon: CircleAlert,
    },
    {
      id: "weekly-review",
      label: "Weekly review",
      prompt:
        "Prepare a weekly review of fleet, logistics, maintenance and safety performance. Highlight changes, exceptions and recommended follow-up actions.",
      category: "Reporting",
      icon: BarChart3,
    },
  ],
};

const MODE_LABELS: Record<AssistantPromptMode, string> = {
  fleet: "Fleet intelligence",
  logistics: "Logistics intelligence",
  maintenance: "Maintenance intelligence",
  safety: "Safety intelligence",
  analytics: "Analytics intelligence",
  general: "Operational intelligence",
};

export default function PromptSuggestionsBar({
  onSelect,
  disabled = false,
  mode = "general",
  title = "Suggested questions",
  maxVisible = 3,
  compact = false,
}: PromptSuggestionsBarProps) {
  const [activeCategory, setActiveCategory] =
    useState<string>("All");

  const [startIndex, setStartIndex] = useState(0);

  const suggestions = useMemo(
    () => PROMPTS[mode] ?? PROMPTS.general,
    [mode],
  );

  const categories = useMemo(
    () => [
      "All",
      ...new Set(
        suggestions.map((suggestion) => suggestion.category),
      ),
    ],
    [suggestions],
  );

  const filteredSuggestions = useMemo(
    () =>
      activeCategory === "All"
        ? suggestions
        : suggestions.filter(
            (suggestion) =>
              suggestion.category === activeCategory,
          ),
    [activeCategory, suggestions],
  );

  const visibleSuggestions = useMemo(() => {
    const limit = Math.max(1, maxVisible);

    return Array.from(
      { length: Math.min(limit, filteredSuggestions.length) },
      (_, index) =>
        filteredSuggestions[
          (startIndex + index) % filteredSuggestions.length
        ],
    ).filter(Boolean);
  }, [
    filteredSuggestions,
    maxVisible,
    startIndex,
  ]);

  const handleCategoryChange = (category: string) => {
    setActiveCategory(category);
    setStartIndex(0);
  };

  const handleNext = () => {
    setStartIndex((current) =>
      filteredSuggestions.length > 0
        ? (current + 1) % filteredSuggestions.length
        : 0,
    );
  };

  const handlePrevious = () => {
    setStartIndex((current) =>
      filteredSuggestions.length > 0
        ? (
            current -
            1 +
            filteredSuggestions.length
          ) % filteredSuggestions.length
        : 0,
    );
  };

  return (
    <section
      className={[
        "assistant-prompt-suggestions",
        compact ? "is-compact" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label="Assistant prompt suggestions"
    >
      <div className="assistant-prompt-heading">
        <div>
          <span className="assistant-prompt-eyebrow">
            <Sparkles size={13} />
            {MODE_LABELS[mode]}
          </span>
          <h3>{title}</h3>
        </div>

        {filteredSuggestions.length > maxVisible && (
          <div className="assistant-prompt-navigation">
            <button
              type="button"
              onClick={handlePrevious}
              disabled={disabled}
              aria-label="Previous suggestions"
            >
              <ChevronLeft size={16} />
            </button>

            <button
              type="button"
              onClick={handleNext}
              disabled={disabled}
              aria-label="Next suggestions"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      <div
        className="assistant-prompt-categories"
        role="group"
        aria-label="Filter suggestions by category"
      >
        {categories.map((category) => (
          <button
            key={category}
            type="button"
            className={
              activeCategory === category
                ? "assistant-prompt-category is-active"
                : "assistant-prompt-category"
            }
            onClick={() => handleCategoryChange(category)}
            disabled={disabled}
            aria-pressed={activeCategory === category}
          >
            {category}
          </button>
        ))}
      </div>

      <div className="assistant-prompt-grid">
        {visibleSuggestions.map((suggestion) => {
          const Icon = suggestion.icon;

          return (
            <button
              key={suggestion.id}
              type="button"
              className="assistant-prompt-card"
              onClick={() => onSelect(suggestion.prompt)}
              disabled={disabled}
              title={suggestion.prompt}
            >
              <span className="assistant-prompt-card-icon">
                <Icon size={17} />
              </span>

              <span className="assistant-prompt-card-content">
                <strong>{suggestion.label}</strong>
                <span>{suggestion.category}</span>
              </span>

              <ArrowUpRight
                size={15}
                className="assistant-prompt-card-arrow"
              />
            </button>
          );
        })}
      </div>

      <p className="assistant-prompt-disclaimer">
        Suggestions use the selected workspace context. Data
        access and permissions are still enforced by the server.
      </p>
    </section>
  );
}
