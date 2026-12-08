import { useCallback, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Archive,
  Bell,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  Filter,
  Inbox,
  RefreshCw,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
  X
} from "lucide-react";

import NotificationFiltersBar from "./components/NotificationFiltersBar";
import NotificationItemCard from "./components/NotificationItemCard";
import {
  useNotificationsCenter,
  type NotificationCategory,
  type NotificationRecord,
  type NotificationSeverity,
} from "./hooks/useNotificationsCenter";

type ViewMode = "all" | "unread" | "critical" | "acknowledged" | "archived";
type GroupMode = "none" | "date" | "category" | "severity";

const PAGE_SIZE = 20;

const CATEGORY_LABELS: Record<NotificationCategory, string> = {
  fleet: "Fleet",
  vehicle: "Vehicles",
  driver: "Drivers",
  safety: "Safety",
  maintenance: "Maintenance",
  compliance: "Compliance",
  dispatch: "Dispatch",
  logistics: "Logistics",
  shipment: "Shipments",
  route: "Routes",
  telematics: "Telematics",
  finance: "Finance",
  system: "System",
  security: "Security",
  integration: "Integrations",
  subscription: "Subscription",
  other: "Other",
};

const SEVERITY_LABELS: Record<NotificationSeverity, string> = {
  critical: "Critical",
  high: "High",
  medium: "Medium",
  low: "Low",
  info: "Informational",
};

const VIEW_OPTIONS: Array<{
  id: ViewMode;
  label: string;
  icon: typeof Inbox;
}> = [
  { id: "all", label: "All notifications", icon: Inbox },
  { id: "unread", label: "Unread", icon: Bell },
  { id: "critical", label: "Critical", icon: ShieldAlert },
  { id: "acknowledged", label: "Acknowledged", icon: CheckCheck },
  { id: "archived", label: "Archived", icon: Archive },
];

function formatNumber(value: number): string {
  return new Intl.NumberFormat().format(value);
}

function formatDateHeading(date: string): string {
  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "Other dates";
  }

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(
    parsed.getFullYear(),
    parsed.getMonth(),
    parsed.getDate(),
  );

  const difference = Math.round(
    (today.getTime() - target.getTime()) / 86_400_000,
  );

  if (difference === 0) return "Today";
  if (difference === 1) return "Yesterday";

  return parsed.toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: parsed.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

function getGroupKey(
  notification: NotificationRecord,
  mode: GroupMode,
): string {
  switch (mode) {
    case "date":
      return formatDateHeading(notification.createdAt);

    case "category":
      return CATEGORY_LABELS[notification.category] ?? "Other";

    case "severity":
      return SEVERITY_LABELS[notification.severity] ?? "Informational";

    default:
      return "Notifications";
  }
}

function downloadBlob(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = filename;
  anchor.click();

  URL.revokeObjectURL(url);
}

function escapeCsv(value: unknown): string {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

function exportNotifications(records: NotificationRecord[]) {
  const headers = [
    "ID",
    "Title",
    "Message",
    "Category",
    "Severity",
    "Status",
    "Source",
    "Created At",
    "Read At",
    "Acknowledged At",
    "Resolved At",
  ];

  const rows = records.map((record) =>
    [
      record.id,
      record.title,
      record.message,
      record.category,
      record.severity,
      record.status,
      record.source ?? "",
      record.createdAt,
      record.readAt ?? "",
      record.acknowledgedAt ?? "",
      record.resolvedAt ?? "",
    ]
      .map(escapeCsv)
      .join(","),
  );

  downloadBlob(
    [headers.map(escapeCsv).join(","), ...rows].join("\n"),
    `driveoptima-notifications-${new Date().toISOString().slice(0, 10)}.csv`,
    "text/csv;charset=utf-8;",
  );
}

function MetricCard({
  label,
  value,
  description,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number;
  description: string;
  icon: typeof Bell;
  tone: "blue" | "red" | "amber" | "green";
}) {
  const tones = {
    blue: "bg-blue-50 text-blue-600 ring-blue-100 dark:bg-blue-500/10 dark:text-blue-300 dark:ring-blue-500/20",
    red: "bg-red-50 text-red-600 ring-red-100 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/20",
    amber:
      "bg-amber-50 text-amber-600 ring-amber-100 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/20",
    green:
      "bg-emerald-50 text-emerald-600 ring-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/20",
  };

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
            {label}
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
            {formatNumber(value)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {description}
          </p>
        </div>

        <div className={`rounded-xl p-3 ring-1 ${tones[tone]}`}>
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}

function EmptyState({
  title,
  description,
  onReset,
}: {
  title: string;
  description: string;
  onReset?: (() => void) | undefined;
}) {
  return (
    <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900/60">
      <div className="rounded-2xl bg-slate-100 p-4 dark:bg-slate-800">
        <Inbox className="text-slate-500 dark:text-slate-400" size={30} />
      </div>

      <h3 className="mt-5 text-lg font-semibold text-slate-900 dark:text-white">
        {title}
      </h3>

      <p className="mt-2 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
        {description}
      </p>

      {onReset && (
        <button
          type="button"
          onClick={onReset}
          className="mt-5 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}

function NotificationGroup({
  title,
  records,
  selectedIds,
  onToggleSelection,
  onRead,
  onAcknowledge,
  onResolve,
  onArchive,
  onDismiss,
  onAction,
}: {
  title: string;
  records: NotificationRecord[];
  selectedIds: Set<string>;
  onToggleSelection: (id: string) => void;
  onRead: (record: NotificationRecord) => void;
  onAcknowledge: (record: NotificationRecord) => void;
  onResolve: (record: NotificationRecord) => void;
  onArchive: (record: NotificationRecord) => void;
  onDismiss: (record: NotificationRecord) => void;
  onAction: (record: NotificationRecord) => void;
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {title}
        </h3>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {records.length}
        </span>
      </div>

      <div className="space-y-3">
        {records.map((record) => (
          <NotificationItemCard
            key={record.id}
            notification={record}
            selected={selectedIds.has(record.id)}
            onSelect={() => onToggleSelection(record.id)}
            onMarkRead={() => onRead(record)}
            onAcknowledge={() => onAcknowledge(record)}
            onResolve={() => onResolve(record)}
            onArchive={() => onArchive(record)}
            onDismiss={() => onDismiss(record)}
            onAction={() => onAction(record)}
          />
        ))}
      </div>
    </section>
  );
}

export default function NotificationsCenterPage() {
  const {
    notifications,
    stats,
    filters,
    isLoading,
    isRefreshing,
    error,
    isConnected,
    hasMore,
    page,
    setFilters,
    setPage,
    refresh,
    markAsRead,
    acknowledge,
    resolve,
    archive,
    dismiss,
    bulkUpdate,
    loadMore,
    clearError,
  } = useNotificationsCenter({
    pageSize: PAGE_SIZE,
    enableRealtime: true,
    enablePollingFallback: true,
  });

  const [view, setView] = useState<ViewMode>("all");
  const [groupMode, setGroupMode] = useState<GroupMode>("date");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showBulkActions, setShowBulkActions] = useState(false);

  const visibleNotifications = useMemo(() => {
    switch (view) {
      case "unread":
        return notifications.filter(
          (notification) => notification.status === "unread",
        );

      case "critical":
        return notifications.filter(
          (notification) =>
            notification.severity === "critical" &&
            notification.status !== "archived" &&
            notification.status !== "dismissed",
        );

      case "acknowledged":
        return notifications.filter(
          (notification) => notification.status === "acknowledged",
        );

      case "archived":
        return notifications.filter(
          (notification) => notification.status === "archived",
        );

      default:
        return notifications.filter(
          (notification) => notification.status !== "archived",
        );
    }
  }, [notifications, view]);

  const selectedNotifications = useMemo(
    () =>
      visibleNotifications.filter((notification) =>
        selectedIds.has(notification.id),
      ),
    [visibleNotifications, selectedIds],
  );

  const groupedNotifications = useMemo(() => {
    const groups = new Map<string, NotificationRecord[]>();

    for (const notification of visibleNotifications) {
      const key = getGroupKey(notification, groupMode);
      const existing = groups.get(key) ?? [];
      existing.push(notification);
      groups.set(key, existing);
    }

    return Array.from(groups.entries());
  }, [visibleNotifications, groupMode]);

  const allVisibleSelected =
    visibleNotifications.length > 0 &&
    visibleNotifications.every((notification) =>
      selectedIds.has(notification.id),
    );

  const toggleSelection = useCallback((id: string) => {
    setSelectedIds(() => {
      const next = new Set(current);

      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }

      return next;
    });
  }, []);

  const toggleSelectAll = useCallback(() => {
    setSelectedIds(() => {
      if (allVisibleSelected) {
        return new Set();
      }

      return new Set(visibleNotifications.map((notification) => notification.id));
    });
  }, [allVisibleSelected, visibleNotifications]);

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
    setShowBulkActions(false);
  }, []);

  const handleBulkAction = useCallback(
    async (action: "read" | "acknowledge" | "archive" | "dismiss") => {
      const ids = selectedNotifications.map((notification) => notification.id);

      if (!ids.length) return;

      await bulkUpdate(ids, action);
      clearSelection();
    },
    [selectedNotifications, bulkUpdate, clearSelection],
  );

  const handleNotificationAction = useCallback(
    (notification: NotificationRecord) => {
      if (notification.status === "unread") {
        void markAsRead(notification.id);
      }

      if (notification.action?.url) {
        window.location.assign(notification.action.url);
        return;
      }

      if (notification.resource?.type && notification.resource.id) {
        const routes: Record<string, string> = {
          vehicle: `/fleet/vehicles/${notification.resource.id}`,
          driver: `/drivers/${notification.resource.id}`,
          trip: `/trips/${notification.resource.id}`,
          route: `/routes/${notification.resource.id}`,
          shipment: `/logistics/shipments/${notification.resource.id}`,
          maintenance: `/maintenance/${notification.resource.id}`,
          incident: `/safety/incidents/${notification.resource.id}`,
          compliance: `/compliance/${notification.resource.id}`,
        };

        const destination = routes[notification.resource.type];

        if (destination) {
          window.location.assign(destination);
        }
      }
    },
    [markAsRead],
  );

  const resetFilters = useCallback(() => {
    setFilters({
      search: "",
      categories: [],
      severities: [],
      statuses: [],
      sources: [],
      dateFrom: null,
      dateTo: null,
      priorityOnly: false,
    });
    setView("all");
  }, [setFilters]);

  const handleExport = useCallback(() => {
    exportNotifications(visibleNotifications);
  }, [visibleNotifications]);

  const currentViewCount = useMemo(() => {
    switch (view) {
      case "unread":
        return stats.unread;
      case "critical":
        return stats.critical;
      case "acknowledged":
        return stats.acknowledged;
      case "archived":
        return stats.archived;
      default:
        return stats.total;
    }
  }, [view, stats]);

  const hasActiveFilters =
    Boolean(filters.search) ||
    filters.categories.length > 0 ||
    filters.severities.length > 0 ||
    filters.statuses.length > 0 ||
    filters.sources.length > 0 ||
    Boolean(filters.dateFrom) ||
    Boolean(filters.dateTo) ||
    filters.priorityOnly;

  const handleRead = useCallback(
    (notification: NotificationRecord) => {
      if (notification.status === "unread") {
        void markAsRead(notification.id);
      }
    },
    [markAsRead],
  );

  const handleAcknowledge = useCallback(
    (notification: NotificationRecord) => {
      void acknowledge(notification.id);
    },
    [acknowledge],
  );

  const handleResolve = useCallback(
    (notification: NotificationRecord) => {
      void resolve(notification.id);
    },
    [resolve],
  );

  const handleArchive = useCallback(
    (notification: NotificationRecord) => {
      void archive(notification.id);
    },
    [archive],
  );

  const handleDismiss = useCallback(
    (notification: NotificationRecord) => {
      void dismiss(notification.id);
    },
    [dismiss],
  );

  const viewCount = (mode: ViewMode): number => {
    switch (mode) {
      case "unread":
        return stats.unread;
      case "critical":
        return stats.critical;
      case "acknowledged":
        return stats.acknowledged;
      case "archived":
        return stats.archived;
      default:
        return stats.total;
    }
  };

  const connectionLabel = isConnected
    ? "Live updates connected"
    : "Live updates unavailable";

  return (
    <main className="min-h-screen space-y-6 bg-slate-50/70 p-4 sm:p-6 lg:p-8 dark:bg-slate-950">
      <header className="flex flex-col justify-between gap-5 xl:flex-row xl:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <div className="rounded-xl bg-blue-100 p-2.5 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
              <Bell size={22} />
            </div>

            <span className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600 dark:text-blue-400">
              Operations intelligence
            </span>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                isConnected
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
                  : "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300"
              }`}
              title={connectionLabel}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isConnected ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              {isConnected ? "Live" : "Polling / offline"}
            </span>
          </div>

          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
            Notifications Center
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
            Monitor operational events, fleet exceptions, safety incidents,
            compliance deadlines and platform activity from one unified inbox.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw
              size={16}
              className={isRefreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={handleExport}
            disabled={!visibleNotifications.length}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download size={16} />
            Export
          </button>
        </div>
      </header>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total notifications"
          value={stats.total}
          description="Notifications in your inbox"
          icon={Inbox}
          tone="blue"
        />
        <MetricCard
          label="Unread"
          value={stats.unread}
          description="Awaiting your attention"
          icon={Bell}
          tone="amber"
        />
        <MetricCard
          label="Critical alerts"
          value={stats.critical}
          description="High-priority operational risks"
          icon={AlertCircle}
          tone="red"
        />
        <MetricCard
          label="Acknowledged"
          value={stats.acknowledged}
          description="Reviewed by an authorized user"
          icon={CheckCheck}
          tone="green"
        />
      </section>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm sm:p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-2 overflow-x-auto pb-1">
            {VIEW_OPTIONS.map((option) => {
              const Icon = option.icon;
              const active = view === option.id;

              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => {
                    setView(option.id);
                    clearSelection();
                  }}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                    active
                      ? "bg-blue-600 text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  <Icon size={16} />
                  {option.label}
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-xs ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                    }`}
                  >
                    {formatNumber(viewCount(option.id))}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <SlidersHorizontal size={15} />
              Group by
            </label>

            <select
              value={groupMode}
              onChange={(event) =>
                setGroupMode(event.target.value as GroupMode)
              }
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <option value="date">Date</option>
              <option value="category">Category</option>
              <option value="severity">Severity</option>
              <option value="none">No grouping</option>
            </select>
          </div>
        </div>
      </section>

      <NotificationFiltersBar
        filters={filters}
        onChange={setFilters}
        onReset={resetFilters}
      />

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-red-900/50 dark:bg-red-950/30"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              size={19}
              className="mt-0.5 shrink-0 text-red-600 dark:text-red-400"
            />
            <div>
              <p className="text-sm font-semibold text-red-800 dark:text-red-300">
                Unable to synchronize all notifications
              </p>
              <p className="mt-1 text-sm text-red-700 dark:text-red-400">
                {error}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              clearError();
              void refresh();
            }}
            className="shrink-0 rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-900/40"
          >
            Retry
          </button>
        </div>
      )}

      {showBulkActions && selectedIds.size > 0 && (
        <section className="sticky top-3 z-20 flex flex-col gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-3 shadow-lg sm:flex-row sm:items-center sm:justify-between dark:border-blue-900 dark:bg-blue-950/90">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-bold text-white">
              {selectedIds.size}
            </span>
            <p className="text-sm font-semibold text-blue-900 dark:text-blue-100">
              Notifications selected
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleBulkAction("read")}
              className="rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-slate-900 dark:text-blue-300"
            >
              <Check size={14} className="mr-1 inline" />
              Mark read
            </button>

            <button
              type="button"
              onClick={() => void handleBulkAction("acknowledge")}
              className="rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-slate-900 dark:text-blue-300"
            >
              <CheckCheck size={14} className="mr-1 inline" />
              Acknowledge
            </button>

            <button
              type="button"
              onClick={() => void handleBulkAction("archive")}
              className="rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-slate-900 dark:text-blue-300"
            >
              <Archive size={14} className="mr-1 inline" />
              Archive
            </button>

            <button
              type="button"
              onClick={() => void handleBulkAction("dismiss")}
              className="rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-900 dark:bg-slate-900 dark:text-red-300"
            >
              <Trash2 size={14} className="mr-1 inline" />
              Dismiss
            </button>

            <button
              type="button"
              onClick={clearSelection}
              aria-label="Clear selection"
              className="rounded-lg p-2 text-blue-700 hover:bg-blue-100 dark:text-blue-300 dark:hover:bg-blue-900/50"
            >
              <X size={16} />
            </button>
          </div>
        </section>
      )}

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-950 dark:text-white">
              {VIEW_OPTIONS.find((option) => option.id === view)?.label}
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Showing {formatNumber(visibleNotifications.length)} loaded
              notifications
              {hasActiveFilters ? " matching your filters" : ""}
              {currentViewCount > visibleNotifications.length
                ? ` · ${formatNumber(currentViewCount)} total`
                : ""}
            </p>
          </div>

          {visibleNotifications.length > 0 && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={toggleSelectAll}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
              >
                {allVisibleSelected ? "Deselect loaded" : "Select loaded"}
              </button>

              {selectedIds.size > 0 && (
                <button
                  type="button"
                  onClick={() => setShowBulkActions((value) => !value)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <Filter size={14} />
                  Bulk actions
                </button>
              )}
            </div>
          )}
        </div>

        {isLoading && notifications.length === 0 ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
              />
            ))}
          </div>
        ) : visibleNotifications.length === 0 ? (
          <EmptyState
            title={
              hasActiveFilters
                ? "No matching notifications"
                : "You're all caught up"
            }
            description={
              hasActiveFilters
                ? "Try adjusting your filters or clearing them to see more notifications."
                : "There are no notifications in this view right now. New operational events will appear here when received."
            }
            onReset={hasActiveFilters ? resetFilters : undefined}
          />
        ) : (
          <>
            {groupedNotifications.map(([group, records]) => (
              <NotificationGroup
                key={group}
                title={group}
                records={records}
                selectedIds={selectedIds}
                onToggleSelection={toggleSelection}
                onRead={handleRead}
                onAcknowledge={handleAcknowledge}
                onResolve={handleResolve}
                onArchive={handleArchive}
                onDismiss={handleDismiss}
                onAction={handleNotificationAction}
              />
            ))}

            <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Page {page + 1} · {formatNumber(visibleNotifications.length)}{" "}
                notifications currently loaded
              </p>

              <div className="flex items-center gap-2">
                {page > 0 && (
                  <button
                    type="button"
                    onClick={() => setPage(page - 1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <ChevronLeft size={16} />
                    Previous
                  </button>
                )}

                {hasMore && (
                  <button
                    type="button"
                    onClick={() => void loadMore()}
                    disabled={isRefreshing}
                    className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    Load more
                    <ChevronRight size={16} />
                  </button>
                )}
              </div>
            </div>
          </>
        )}
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 text-xs text-slate-400 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Activity size={14} />
          <span>DriveOptima notification service</span>
        </div>
        <div className="flex items-center gap-2">
          <Clock3 size={14} />
          <span>Notification timestamps use the configured local timezone</span>
        </div>
      </footer>
    </main>
  );
}
