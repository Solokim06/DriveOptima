import { useCallback } from "react";
import {
  Activity,
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  Fingerprint,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
  XCircle,
} from "lucide-react";

import BiometricAuditTable from "./components/BiometricAuditTable";
import { useBiometricsFlow } from "./hooks/useBiometricsFlow";

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "success", label: "Successful" },
  { value: "failed", label: "Failed" },
  { value: "pending_review", label: "Pending review" },
  { value: "cancelled", label: "Cancelled" },
] as const;

const EVENT_OPTIONS = [
  { value: "all", label: "All events" },
  { value: "identity_verification", label: "Identity verification" },
  { value: "liveness_check", label: "Liveness check" },
  { value: "consent_granted", label: "Consent granted" },
  { value: "consent_withdrawn", label: "Consent withdrawn" },
  { value: "manual_review", label: "Manual review" },
  { value: "access_denied", label: "Access denied" },
] as const;

function formatMetric(value: number | undefined): string {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "—";
  }

  return new Intl.NumberFormat().format(value);
}

function MetricCard({
  label,
  value,
  description,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number | undefined;
  description: string;
  icon: typeof Activity;
  tone: "blue" | "green" | "red" | "amber";
}) {
  const toneClasses = {
    blue: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    green: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    red: "bg-red-500/10 text-red-600 dark:text-red-400",
    amber: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  };

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
            {label}
          </p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">
            {formatMetric(value)}
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {description}
          </p>
        </div>

        <span className={`rounded-xl p-3 ${toneClasses[tone]}`}>
          <Icon size={21} aria-hidden="true" />
        </span>
      </div>
    </article>
  );
}

export default function BiometricLogsPage() {
  const {
    logs,
    summary,
    filters,
    pagination,
    isLoading,
    error,
    canViewLogs,
    canExportLogs,
    setFilters,
    refresh,
    exportLogs,
  } = useBiometricsFlow();

  const handleSearch = useCallback(
    (value: string) => {
      setFilters({ search: value, page: 1 });
    },
    [setFilters],
  );

  const handleStatusChange = useCallback(
    (value: string) => {
      setFilters({
        status: value as typeof filters.status,
        page: 1,
      });
    },
    [filters.status, setFilters],
  );

  const handleEventChange = useCallback(
    (value: string) => {
      setFilters({
        eventType: value as typeof filters.eventType,
        page: 1,
      });
    },
    [filters.eventType, setFilters],
  );

  const handleDateChange = useCallback(
    (field: "from" | "to", value: string) => {
      setFilters({ [field]: value, page: 1 });
    },
    [setFilters],
  );

  const handleClearFilters = useCallback(() => {
    setFilters({
      search: "",
      status: "all",
      eventType: "all",
      from: "",
      to: "",
      page: 1,
    });
  }, [setFilters]);

  const hasActiveFilters =
    Boolean(filters.search) ||
    filters.status !== "all" ||
    filters.eventType !== "all" ||
    Boolean(filters.from) ||
    Boolean(filters.to);

  if (!canViewLogs) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <section
          className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center dark:border-amber-900/50 dark:bg-amber-950/20"
          role="alert"
        >
          <ShieldCheck
            className="mx-auto text-amber-600 dark:text-amber-400"
            size={36}
          />
          <h1 className="mt-4 text-xl font-semibold text-slate-900 dark:text-white">
            Restricted audit information
          </h1>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-600 dark:text-slate-400">
            Your account does not have permission to view biometric audit
            records. Contact your organization administrator if you believe
            this access is required.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="space-y-7 px-4 py-6 sm:px-6 lg:px-8">
      <header className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-blue-600 dark:text-blue-400">
            <Fingerprint size={17} aria-hidden="true" />
            Security and compliance
          </div>

          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 dark:text-white sm:text-3xl">
            Biometric audit logs
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
            Review identity verification activity, liveness checks, consent
            changes and administrative review events across your authorized
            organization scope.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={isLoading}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw
              size={16}
              className={isLoading ? "animate-spin" : ""}
              aria-hidden="true"
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => void exportLogs()}
            disabled={!canExportLogs || isLoading || logs.length === 0}
            title={
              canExportLogs
                ? "Export authorized audit metadata"
                : "You do not have permission to export audit records"
            }
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download size={16} aria-hidden="true" />
            Export logs
          </button>
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-red-900/50 dark:bg-red-950/20"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="mt-0.5 shrink-0 text-red-600 dark:text-red-400"
              size={19}
            />
            <div>
              <p className="text-sm font-semibold text-red-800 dark:text-red-300">
                Unable to load biometric audit records
              </p>
              <p className="mt-1 text-sm text-red-700 dark:text-red-400">
                {error}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void refresh()}
            className="self-start rounded-lg px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 dark:text-red-300 dark:hover:bg-red-900/30 sm:self-center"
          >
            Try again
          </button>
        </div>
      )}

      <section
        aria-label="Biometric audit overview"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <MetricCard
          label="Total audit events"
          value={summary?.totalEvents}
          description="Recorded events in the selected scope"
          icon={Activity}
          tone="blue"
        />
        <MetricCard
          label="Successful verifications"
          value={summary?.successfulVerifications}
          description="Verification operations completed successfully"
          icon={CheckCircle2}
          tone="green"
        />
        <MetricCard
          label="Failed verifications"
          value={summary?.failedVerifications}
          description="Unsuccessful verification attempts"
          icon={XCircle}
          tone="red"
        />
        <MetricCard
          label="Pending reviews"
          value={summary?.pendingReviews}
          description="Events requiring authorized review"
          icon={Clock3}
          tone="amber"
        />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-slate-900 dark:text-white">
              Audit activity
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Search and filter recorded biometric security events.
            </p>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="self-start text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              Clear filters
            </button>
          )}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <label className="relative block xl:col-span-2">
            <span className="sr-only">Search audit events</span>
            <Search
              size={17}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={filters.search}
              onChange={(event) => handleSearch(event.target.value)}
              placeholder="Search reference, user or event..."
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </label>

          <label className="block">
            <span className="sr-only">Filter by status</span>
            <select
              value={filters.status}
              onChange={(event) => handleStatusChange(event.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-700 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="sr-only">Filter by event type</span>
            <select
              value={filters.eventType}
              onChange={(event) => handleEventChange(event.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-700 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              {EVENT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="relative block">
              <span className="sr-only">From date</span>
              <CalendarDays
                size={15}
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="date"
                value={filters.from}
                max={filters.to || undefined}
                onChange={(event) =>
                  handleDateChange("from", event.target.value)
                }
                aria-label="From date"
                className="min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-1 text-xs text-slate-700 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              />
            </label>

            <label className="relative block">
              <span className="sr-only">To date</span>
              <CalendarDays
                size={15}
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="date"
                value={filters.to}
                min={filters.from || undefined}
                onChange={(event) =>
                  handleDateChange("to", event.target.value)
                }
                aria-label="To date"
                className="min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-1 text-xs text-slate-700 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              />
            </label>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <UserCheck size={14} aria-hidden="true" />
            Authorized organization scope
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck size={14} aria-hidden="true" />
            Sensitive biometric payloads excluded
          </span>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-2 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:border-slate-800">
          <div>
            <h2 className="font-semibold text-slate-900 dark:text-white">
              Verification event history
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Audit metadata is displayed according to your access permissions.
            </p>
          </div>

          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {formatMetric(pagination.total)} matching records
          </span>
        </div>

        <BiometricAuditTable
          rows={logs}
          isLoading={isLoading}
          emptyMessage={
            hasActiveFilters
              ? "No audit events match the selected filters."
              : "No biometric audit events are available in your authorized scope."
          }
        />

        <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Page {pagination.page} of {Math.max(1, pagination.totalPages)}
            {" · "}
            {formatMetric(pagination.total)} records
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setFilters({ page: Math.max(1, pagination.page - 1) })
              }
              disabled={pagination.page <= 1 || isLoading}
              className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ChevronLeft size={16} aria-hidden="true" />
              Previous
            </button>

            <button
              type="button"
              onClick={() =>
                setFilters({
                  page: Math.min(
                    pagination.totalPages,
                    pagination.page + 1,
                  ),
                })
              }
              disabled={
                pagination.page >= pagination.totalPages || isLoading
              }
              className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Next
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      <footer className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex items-start gap-3">
          <ShieldCheck
            size={19}
            className="mt-0.5 shrink-0 text-slate-500 dark:text-slate-400"
            aria-hidden="true"
          />
          <div>
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Audit integrity and privacy
            </h3>
            <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
              Audit events should be retained and protected according to your
              organization&apos;s compliance policy. This view must never expose
              raw biometric captures or reusable biometric templates. Access
              control, export authorization and audit integrity must be
              enforced by the backend.
            </p>
          </div>
        </div>
      </footer>
    </main>
  );
}
