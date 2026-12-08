import { useMemo, useState } from "react";
import {
  CalendarDays,
  Check,
  ChevronDown,
  Filter,
  Search,
  SlidersHorizontal,
  X,
  Zap,
} from "lucide-react";

import type {
  NotificationCategory,
  NotificationFilters,
  NotificationSeverity,
  NotificationStatus,
} from "../hooks/useNotificationsCenter";

interface NotificationFiltersBarProps {
  filters: NotificationFilters;
  onChange: (filters: Partial<NotificationFilters>) => void;
  onReset: () => void;
  availableSources?: string[];
  className?: string;
}

const CATEGORY_OPTIONS: Array<{
  value: NotificationCategory;
  label: string;
}> = [
  { value: "fleet", label: "Fleet" },
  { value: "vehicle", label: "Vehicles" },
  { value: "driver", label: "Drivers" },
  { value: "safety", label: "Safety" },
  { value: "maintenance", label: "Maintenance" },
  { value: "compliance", label: "Compliance" },
  { value: "dispatch", label: "Dispatch" },
  { value: "logistics", label: "Logistics" },
  { value: "shipment", label: "Shipments" },
  { value: "route", label: "Routes" },
  { value: "telematics", label: "Telematics" },
  { value: "finance", label: "Finance" },
  { value: "system", label: "System" },
  { value: "security", label: "Security" },
  { value: "integration", label: "Integrations" },
  { value: "subscription", label: "Subscription" },
  { value: "other", label: "Other" },
];

const SEVERITY_OPTIONS: Array<{
  value: NotificationSeverity;
  label: string;
  color: string;
}> = [
  {
    value: "critical",
    label: "Critical",
    color: "bg-red-500",
  },
  {
    value: "high",
    label: "High",
    color: "bg-orange-500",
  },
  {
    value: "medium",
    label: "Medium",
    color: "bg-amber-500",
  },
  {
    value: "low",
    label: "Low",
    color: "bg-blue-500",
  },
  {
    value: "info",
    label: "Informational",
    color: "bg-slate-400",
  },
];

const STATUS_OPTIONS: Array<{
  value: NotificationStatus;
  label: string;
}> = [
  { value: "unread", label: "Unread" },
  { value: "read", label: "Read" },
  { value: "acknowledged", label: "Acknowledged" },
  { value: "resolved", label: "Resolved" },
  { value: "archived", label: "Archived" },
  { value: "dismissed", label: "Dismissed" },
];

function countActiveFilters(filters: NotificationFilters): number {
  return (
    Number(Boolean(filters.search.trim())) +
    filters.categories.length +
    filters.severities.length +
    filters.statuses.length +
    filters.sources.length +
    Number(Boolean(filters.dateFrom)) +
    Number(Boolean(filters.dateTo)) +
    Number(filters.priorityOnly)
  );
}

function formatDate(value: string): string {
  if (!value) return "";

  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function MultiSelectDropdown<T extends string>({
  label,
  options,
  selected,
  onChange,
  renderOption,
}: {
  label: string;
  options: Array<{ value: T; label: string }>;
  selected: T[];
  onChange: (values: T[]) => void;
  renderOption?: (option: { value: T; label: string }) => React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  const toggle = (value: T) => {
    const next = selected.includes(value)
      ? selected.filter((item) => item !== value)
      : [...selected, value];

    onChange(next);
  };

  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={`inline-flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
          selected.length
            ? "border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-500/10 dark:text-blue-300"
            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
        }`}
      >
        <span className="truncate">
          {label}
          {selected.length > 0 && (
            <span className="ml-1.5 rounded-full bg-blue-600 px-1.5 py-0.5 text-xs text-white">
              {selected.length}
            </span>
          )}
        </span>
        <ChevronDown
          size={15}
          className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label={`Close ${label} filter`}
            className="fixed inset-0 z-20 cursor-default"
            onClick={() => setOpen(false)}
          />

          <div className="absolute left-0 top-full z-30 mt-2 max-h-72 w-64 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 px-2 pb-2 dark:border-slate-800">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {label}
              </span>

              {selected.length > 0 && (
                <button
                  type="button"
                  onClick={() => onChange([])}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="mt-1 space-y-0.5">
              {options.map((option) => {
                const active = selected.includes(option.value);

                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => toggle(option.value)}
                    className="flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-sm text-slate-700 transition hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      {renderOption
                        ? renderOption(option)
                        : <span className="truncate">{option.label}</span>}
                    </span>

                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        active
                          ? "border-blue-600 bg-blue-600 text-white"
                          : "border-slate-300 dark:border-slate-600"
                      }`}
                    >
                      {active && <Check size={11} />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function ActiveFilter({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 py-1 pl-2.5 pr-1.5 text-xs font-medium text-blue-700 dark:border-blue-900 dark:bg-blue-500/10 dark:text-blue-300">
      <span className="max-w-48 truncate">{label}</span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${label} filter`}
        className="rounded-full p-0.5 transition hover:bg-blue-200 dark:hover:bg-blue-900"
      >
        <X size={12} />
      </button>
    </span>
  );
}

export default function NotificationFiltersBar({
  filters,
  onChange,
  onReset,
  availableSources = [],
  className = "",
}: NotificationFiltersBarProps) {
  const [expanded, setExpanded] = useState(false);

  const activeCount = countActiveFilters(filters);

  const sourceOptions = useMemo(
    () =>
      availableSources.map((source) => ({
        value: source,
        label: source,
      })),
    [availableSources],
  );

  const activeFilterLabels = useMemo(() => {
    const labels: Array<{
      key: string;
      label: string;
      remove: () => void;
    }> = [];

    if (filters.search.trim()) {
      labels.push({
        key: "search",
        label: `Search: ${filters.search}`,
        remove: () => onChange({ search: "" }),
      });
    }

    filters.categories.forEach((category) => {
      const option = CATEGORY_OPTIONS.find(
        (item) => item.value === category,
      );

      labels.push({
        key: `category-${category}`,
        label: option?.label ?? category,
        remove: () =>
          onChange({
            categories: filters.categories.filter(
              (item) => item !== category,
            ),
          }),
      });
    });

    filters.severities.forEach((severity) => {
      const option = SEVERITY_OPTIONS.find(
        (item) => item.value === severity,
      );

      labels.push({
        key: `severity-${severity}`,
        label: option?.label ?? severity,
        remove: () =>
          onChange({
            severities: filters.severities.filter(
              (item) => item !== severity,
            ),
          }),
      });
    });

    filters.statuses.forEach((status) => {
      const option = STATUS_OPTIONS.find(
        (item) => item.value === status,
      );

      labels.push({
        key: `status-${status}`,
        label: option?.label ?? status,
        remove: () =>
          onChange({
            statuses: filters.statuses.filter((item) => item !== status),
          }),
      });
    });

    filters.sources.forEach((source) => {
      labels.push({
        key: `source-${source}`,
        label: `Source: ${source}`,
        remove: () =>
          onChange({
            sources: filters.sources.filter((item) => item !== source),
          }),
      });
    });

    if (filters.dateFrom) {
      labels.push({
        key: "date-from",
        label: `From: ${formatDate(filters.dateFrom)}`,
        remove: () => onChange({ dateFrom: null }),
      });
    }

    if (filters.dateTo) {
      labels.push({
        key: "date-to",
        label: `To: ${formatDate(filters.dateTo)}`,
        remove: () => onChange({ dateTo: null }),
      });
    }

    if (filters.priorityOnly) {
      labels.push({
        key: "priority",
        label: "Priority only",
        remove: () => onChange({ priorityOnly: false }),
      });
    }

    return labels;
  }, [filters, onChange]);

  return (
    <section
      className={`rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm sm:p-4 dark:border-slate-800 dark:bg-slate-900 ${className}`}
      aria-label="Notification filters"
    >
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
        <div className="relative min-w-0 flex-1">
          <Search
            size={17}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="search"
            value={filters.search}
            onChange={(event) =>
              onChange({ search: event.target.value })
            }
            placeholder="Search notifications, resources or sources..."
            aria-label="Search notifications"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-10 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:bg-slate-950"
          />

          {filters.search && (
            <button
              type="button"
              onClick={() => onChange({ search: "" })}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:flex">
          <MultiSelectDropdown
            label="Category"
            options={CATEGORY_OPTIONS}
            selected={filters.categories}
            onChange={(categories) => onChange({ categories })}
          />

          <MultiSelectDropdown
            label="Severity"
            options={SEVERITY_OPTIONS}
            selected={filters.severities}
            onChange={(severities) => onChange({ severities })}
            renderOption={(option) => (
              <>
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    SEVERITY_OPTIONS.find(
                      (item) => item.value === option.value,
                    )?.color
                  }`}
                />
                <span className="truncate">{option.label}</span>
              </>
            )}
          />

          <MultiSelectDropdown
            label="Status"
            options={STATUS_OPTIONS}
            selected={filters.statuses}
            onChange={(statuses) => onChange({ statuses })}
          />

          {sourceOptions.length > 0 && (
            <MultiSelectDropdown
              label="Source"
              options={sourceOptions}
              selected={filters.sources}
              onChange={(sources) => onChange({ sources })}
            />
          )}

          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            aria-expanded={expanded}
            className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
              expanded || filters.dateFrom || filters.dateTo
                ? "border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-500/10 dark:text-blue-300"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            <CalendarDays size={15} />
            Dates
          </button>

          <button
            type="button"
            onClick={() =>
              onChange({ priorityOnly: !filters.priorityOnly })
            }
            aria-pressed={filters.priorityOnly}
            className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
              filters.priorityOnly
                ? "border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-500/10 dark:text-amber-300"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            <Zap size={15} />
            Priority
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 dark:border-slate-800">
          <div>
            <label
              htmlFor="notification-date-from"
              className="mb-1.5 block text-xs font-semibold text-slate-500 dark:text-slate-400"
            >
              From date
            </label>

            <input
              id="notification-date-from"
              type="date"
              value={filters.dateFrom ?? ""}
              max={filters.dateTo ?? undefined}
              onChange={(event) =>
                onChange({
                  dateFrom: event.target.value || null,
                })
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            />
          </div>

          <div>
            <label
              htmlFor="notification-date-to"
              className="mb-1.5 block text-xs font-semibold text-slate-500 dark:text-slate-400"
            >
              To date
            </label>

            <input
              id="notification-date-to"
              type="date"
              value={filters.dateTo ?? ""}
              min={filters.dateFrom ?? undefined}
              onChange={(event) =>
                onChange({
                  dateTo: event.target.value || null,
                })
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            />
          </div>
        </div>
      )}

      {activeFilterLabels.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <SlidersHorizontal size={13} />
            Active filters
            <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] dark:bg-slate-800">
              {activeCount}
            </span>
          </span>

          {activeFilterLabels.map((filter) => (
            <ActiveFilter
              key={filter.key}
              label={filter.label}
              onRemove={filter.remove}
            />
          ))}

          <button
            type="button"
            onClick={onReset}
            className="ml-auto text-xs font-semibold text-red-600 transition hover:text-red-700 dark:text-red-400"
          >
            Clear all
          </button>
        </div>
      )}

      {activeFilterLabels.length === 0 && (
        <div className="mt-3 flex items-center gap-2 text-xs text-slate-400">
          <Filter size={13} />
          <span>No additional filters applied</span>
        </div>
      )}
    </section>
  );
}
