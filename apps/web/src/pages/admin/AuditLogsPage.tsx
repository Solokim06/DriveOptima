import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  Activity,
  AlertCircle,
  ArrowDown,
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  Eye,
  FileSearch,
  Filter,
  Info,
  KeyRound,
  LockKeyhole,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  User,
  X,
} from "lucide-react";

export type AuditSeverity =
  | "info"
  | "warning"
  | "critical";

export type AuditOutcome =
  | "success"
  | "failure"
  | "denied";

export interface AuditActor {
  id: string;
  name: string;
  email?: string;
  type: "user" | "system" | "service" | "api-key";
}

export interface AuditChange {
  field: string;
  previousValue?: unknown;
  newValue?: unknown;
  sensitive?: boolean;
}

export interface AuditLogRecord {
  id: string;
  timestamp: string;
  action: string;
  category: string;
  severity: AuditSeverity;
  outcome: AuditOutcome;
  actor: AuditActor;
  organizationId?: string;
  organizationName?: string;
  resourceType?: string;
  resourceId?: string;
  resourceName?: string;
  description: string;
  ipAddress?: string;
  userAgent?: string;
  requestId?: string;
  correlationId?: string;
  changes?: AuditChange[];
  metadata?: Record<string, unknown>;
}

export interface AuditLogsFilters {
  search?: string;
  category?: string;
  severity?: AuditSeverity | "all";
  outcome?: AuditOutcome | "all";
  actorId?: string;
  organizationId?: string;
  from?: string;
  to?: string;
}

export interface AuditLogsPageProps {
  records?: AuditLogRecord[];
  totalRecords?: number;
  isLoading?: boolean;
  error?: string | null;
  canViewSensitiveDetails?: boolean;
  canExport?: boolean;
  pageSize?: number;
  onFiltersChange?: (
    filters: AuditLogsFilters,
  ) => void;
  onPageChange?: (
    page: number,
    pageSize: number,
  ) => void;
  onRefresh?: () => Promise<void> | void;
  onExport?: (
    filters: AuditLogsFilters,
  ) => Promise<Blob | string | void>;
}

type OutcomeFilter =
  | "all"
  | AuditOutcome;

type SeverityFilter =
  | "all"
  | AuditSeverity;

const AUDIT_CATEGORIES = [
  "authentication",
  "authorization",
  "user-management",
  "organization-management",
  "fleet-management",
  "driver-management",
  "logistics",
  "financial",
  "configuration",
  "integration",
  "security",
  "data-access",
  "system",
];

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

function formatTimestamp(
  timestamp: string,
): string {
  const date = new Date(timestamp);

  if (Number.isNaN(date.getTime())) {
    return "Invalid timestamp";
  }

  return new Intl.DateTimeFormat(
    undefined,
    {
      dateStyle: "medium",
      timeStyle: "medium",
    },
  ).format(date);
}

function formatRelativeTime(
  timestamp: string,
): string {
  const date = new Date(timestamp);
  const time = date.getTime();

  if (Number.isNaN(time)) {
    return "Unknown";
  }

  const difference = Date.now() - time;

  if (difference < 0) {
    return "Future timestamp";
  }

  const seconds = Math.floor(
    difference / 1000,
  );

  if (seconds < 60) {
    return "Just now";
  }

  const minutes = Math.floor(seconds / 60);

  if (minutes < 60) {
    return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  }

  const days = Math.floor(hours / 24);

  if (days < 30) {
    return `${days} day${days === 1 ? "" : "s"} ago`;
  }

  return formatTimestamp(timestamp);
}

function formatCategory(
  category: string,
): string {
  return category
    .replace(/[-_]/g, " ")
    .replace(/\b\w/g, (character) =>
      character.toUpperCase(),
    );
}

function safeSerialize(
  value: unknown,
): string {
  if (value === undefined) {
    return "Not recorded";
  }

  if (value === null) {
    return "null";
  }

  if (typeof value === "string") {
    return value;
  }

  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return "[Value cannot be displayed]";
  }
}

function OutcomeBadge({
  outcome,
}: {
  outcome: AuditOutcome;
}) {
  const configuration = {
    success: {
      label: "Success",
      icon: CheckCircle2,
    },
    failure: {
      label: "Failure",
      icon: AlertCircle,
    },
    denied: {
      label: "Denied",
      icon: ShieldAlert,
    },
  }[outcome];

  const Icon = configuration.icon;

  return (
    <span
      className={`audit-outcome audit-outcome-${outcome}`}
    >
      <Icon size={13} />
      {configuration.label}
    </span>
  );
}

function SeverityBadge({
  severity,
}: {
  severity: AuditSeverity;
}) {
  const configuration = {
    info: {
      label: "Informational",
      icon: Info,
    },
    warning: {
      label: "Warning",
      icon: AlertCircle,
    },
    critical: {
      label: "Critical",
      icon: ShieldAlert,
    },
  }[severity];

  const Icon = configuration.icon;

  return (
    <span
      className={`audit-severity audit-severity-${severity}`}
    >
      <Icon size={13} />
      {configuration.label}
    </span>
  );
}

function ActorAvatar({
  actor,
}: {
  actor: AuditActor;
}) {
  const initials =
    actor.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join("")
      .toUpperCase() || "NA";

  const Icon =
    actor.type === "user"
      ? User
      : actor.type === "api-key"
        ? KeyRound
        : actor.type === "service"
          ? Activity
          : ShieldCheck;

  return (
    <span
      className={`audit-actor-avatar audit-actor-${actor.type}`}
      aria-hidden="true"
    >
      {actor.type === "user" ? (
        initials
      ) : (
        <Icon size={15} />
      )}
    </span>
  );
}

function MetricCard({
  label,
  value,
  description,
  icon: Icon,
  variant = "default",
}: {
  label: string;
  value: number | string;
  description: string;
  icon: typeof Activity;
  variant?: "default" | "warning" | "danger";
}) {
  return (
    <article
      className={`audit-metric audit-metric-${variant}`}
    >
      <div className="audit-metric-heading">
        <span>{label}</span>

        <span className="audit-metric-icon">
          <Icon size={19} />
        </span>
      </div>

      <strong>{value}</strong>

      <small>{description}</small>
    </article>
  );
}

function AuditDetailModal({
  record,
  canViewSensitiveDetails,
  onClose,
}: {
  record: AuditLogRecord;
  canViewSensitiveDetails: boolean;
  onClose: () => void;
}) {
  const [showMetadata, setShowMetadata] =
    useState(false);

  useEffect(() => {
    const handleEscape = (
      event: KeyboardEvent,
    ) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener(
      "keydown",
      handleEscape,
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleEscape,
      );
    };
  }, [onClose]);

  const changes = record.changes ?? [];

  return (
    <div
      className="audit-modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section
        className="audit-detail-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="audit-detail-title"
      >
        <header className="audit-detail-header">
          <div>
            <span className="audit-detail-eyebrow">
              AUDIT EVENT
            </span>

            <h2 id="audit-detail-title">
              Event details
            </h2>

            <p>
              {record.id}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close audit details"
          >
            <X size={20} />
          </button>
        </header>

        <div className="audit-detail-body">
          <div className="audit-detail-status-row">
            <OutcomeBadge
              outcome={record.outcome}
            />

            <SeverityBadge
              severity={record.severity}
            />
          </div>

          <section className="audit-detail-section">
            <h3>Event information</h3>

            <dl className="audit-detail-grid">
              <div>
                <dt>Action</dt>
                <dd>{record.action}</dd>
              </div>

              <div>
                <dt>Category</dt>
                <dd>
                  {formatCategory(record.category)}
                </dd>
              </div>

              <div>
                <dt>Timestamp</dt>
                <dd>
                  {formatTimestamp(record.timestamp)}
                </dd>
              </div>

              <div>
                <dt>Relative time</dt>
                <dd>
                  {formatRelativeTime(record.timestamp)}
                </dd>
              </div>

              <div className="audit-detail-full">
                <dt>Description</dt>
                <dd>{record.description}</dd>
              </div>
            </dl>
          </section>

          <section className="audit-detail-section">
            <h3>Actor</h3>

            <div className="audit-detail-actor">
              <ActorAvatar actor={record.actor} />

              <div>
                <strong>{record.actor.name}</strong>

                <span>
                  {record.actor.email ??
                    record.actor.type}
                </span>
              </div>
            </div>
          </section>

          <section className="audit-detail-section">
            <h3>Resource and organization</h3>

            <dl className="audit-detail-grid">
              <div>
                <dt>Organization</dt>
                <dd>
                  {record.organizationName ?? "Not recorded"}
                </dd>
              </div>

              <div>
                <dt>Organization ID</dt>
                <dd>
                  {record.organizationId ?? "Not recorded"}
                </dd>
              </div>

              <div>
                <dt>Resource type</dt>
                <dd>
                  {record.resourceType ?? "Not recorded"}
                </dd>
              </div>

              <div>
                <dt>Resource name</dt>
                <dd>
                  {record.resourceName ?? "Not recorded"}
                </dd>
              </div>

              <div>
                <dt>Resource ID</dt>
                <dd>
                  {record.resourceId ?? "Not recorded"}
                </dd>
              </div>
            </dl>
          </section>

          <section className="audit-detail-section">
            <h3>Request context</h3>

            <dl className="audit-detail-grid">
              <div>
                <dt>IP address</dt>
                <dd>
                  {record.ipAddress ?? "Not recorded"}
                </dd>
              </div>

              <div>
                <dt>Request ID</dt>
                <dd>
                  {record.requestId ?? "Not recorded"}
                </dd>
              </div>

              <div>
                <dt>Correlation ID</dt>
                <dd>
                  {record.correlationId ?? "Not recorded"}
                </dd>
              </div>

              <div className="audit-detail-full">
                <dt>User agent</dt>
                <dd className="audit-user-agent">
                  {record.userAgent ?? "Not recorded"}
                </dd>
              </div>
            </dl>
          </section>

          {changes.length > 0 && (
            <section className="audit-detail-section">
              <h3>Recorded changes</h3>

              <div className="audit-changes-list">
                {changes.map((change, index) => {
                  const restricted =
                    change.sensitive &&
                    !canViewSensitiveDetails;

                  return (
                    <article
                      className="audit-change-card"
                      key={`${change.field}-${index}`}
                    >
                      <strong>{change.field}</strong>

                      <div className="audit-change-values">
                        <div>
                          <span>Previous value</span>

                          <pre>
                            {restricted
                              ? "[Restricted]"
                              : safeSerialize(
                                  change.previousValue,
                                )}
                          </pre>
                        </div>

                        <ArrowRight
                          size={17}
                          aria-hidden="true"
                        />

                        <div>
                          <span>New value</span>

                          <pre>
                            {restricted
                              ? "[Restricted]"
                              : safeSerialize(
                                  change.newValue,
                                )}
                          </pre>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {record.metadata &&
            Object.keys(record.metadata).length > 0 && (
              <section className="audit-detail-section">
                <button
                  type="button"
                  className="audit-metadata-toggle"
                  aria-expanded={showMetadata}
                  onClick={() =>
                    setShowMetadata((current) => !current)
                  }
                >
                  <span>
                    Additional event metadata
                  </span>

                  <ChevronDown
                    size={17}
                    className={
                      showMetadata
                        ? "audit-chevron-open"
                        : ""
                    }
                  />
                </button>

                {showMetadata && (
                  <pre className="audit-metadata-content">
                    {safeSerialize(
                      record.metadata,
                    )}
                  </pre>
                )}
              </section>
            )}
        </div>

        <footer className="audit-detail-footer">
          <span>
            <LockKeyhole size={14} />
            Audit records are read-only.
          </span>

          <button
            type="button"
            onClick={onClose}
            className="audit-primary-button"
          >
            Close details
          </button>
        </footer>
      </section>
    </div>
  );
}

function EmptyAuditState({
  searchActive,
}: {
  searchActive: boolean;
}) {
  return (
    <div className="audit-empty-state">
      <span>
        <FileSearch size={28} />
      </span>

      <h3>
        {searchActive
          ? "No matching audit records"
          : "No audit events available"}
      </h3>

      <p>
        {searchActive
          ? "Try changing your search terms or filters."
          : "Audit records will appear here when the platform records administrative and security events."}
      </p>
    </div>
  );
}

function downloadBlob(
  blob: Blob,
  filename: string,
) {
  const url = URL.createObjectURL(blob);

  try {
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = filename;
    anchor.style.display = "none";

    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  }
}

function escapeCsv(
  value: unknown,
): string {
  const text =
    value === null || value === undefined
      ? ""
      : String(value);

  // Prevent spreadsheet formula injection.
  const safeValue =
    /^[\s]*[=+\-@]/.test(text)
      ? `'${text}`
      : text;

  return `"${safeValue.replace(/"/g, '""')}"`;
}

function createCsv(
  records: AuditLogRecord[],
): string {
  const columns = [
    "id",
    "timestamp",
    "action",
    "category",
    "severity",
    "outcome",
    "actor_name",
    "actor_email",
    "actor_type",
    "organization",
    "organization_id",
    "resource_type",
    "resource_id",
    "resource_name",
    "description",
    "ip_address",
    "request_id",
    "correlation_id",
  ];

  const rows = records.map((record) => [
    record.id,
    record.timestamp,
    record.action,
    record.category,
    record.severity,
    record.outcome,
    record.actor.name,
    record.actor.email,
    record.actor.type,
    record.organizationName,
    record.organizationId,
    record.resourceType,
    record.resourceId,
    record.resourceName,
    record.description,
    record.ipAddress,
    record.requestId,
    record.correlationId,
  ]);

  return [
    columns.map(escapeCsv).join(","),
    ...rows.map((row) =>
      row.map(escapeCsv).join(","),
    ),
  ].join("\r\n");
}

export default function AuditLogsPage({
  records = [],
  totalRecords,
  isLoading = false,
  error = null,
  canViewSensitiveDetails = false,
  canExport = false,
  pageSize: initialPageSize = 25,
  onFiltersChange,
  onPageChange,
  onRefresh,
  onExport,
}: AuditLogsPageProps) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [severity, setSeverity] =
    useState<SeverityFilter>("all");
  const [outcome, setOutcome] =
    useState<OutcomeFilter>("all");

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] =
    useState(initialPageSize);

  const [selectedRecord, setSelectedRecord] =
    useState<AuditLogRecord | null>(null);

  const [exporting, setExporting] =
    useState(false);

  const [refreshing, setRefreshing] =
    useState(false);

  const [feedback, setFeedback] =
    useState<string | null>(null);

  const [showAdvancedFilters, setShowAdvancedFilters] =
    useState(false);

  const filters = useMemo<AuditLogsFilters>(
    () => ({
      search: search.trim() || undefined,
      category:
        category === "all"
          ? undefined
          : category,
      severity,
      outcome,
      from: fromDate || undefined,
      to: toDate || undefined,
    }),
    [
      search,
      category,
      severity,
      outcome,
      fromDate,
      toDate,
    ],
  );

  useEffect(() => {
    onFiltersChange?.(filters);
  }, [filters, onFiltersChange]);

  const filteredRecords = useMemo(() => {
    const normalized =
      search.trim().toLowerCase();

    return records.filter((record) => {
      const matchesSearch =
        !normalized ||
        [
          record.id,
          record.action,
          record.category,
          record.description,
          record.actor.name,
          record.actor.email,
          record.organizationName,
          record.resourceName,
          record.resourceId,
          record.requestId,
        ]
          .filter(Boolean)
          .some((value) =>
            String(value)
              .toLowerCase()
              .includes(normalized),
          );

      const matchesCategory =
        category === "all" ||
        record.category === category;

      const matchesSeverity =
        severity === "all" ||
        record.severity === severity;

      const matchesOutcome =
        outcome === "all" ||
        record.outcome === outcome;

      const timestamp =
        new Date(record.timestamp).getTime();

      const start = fromDate
        ? new Date(
            `${fromDate}T00:00:00`,
          ).getTime()
        : undefined;

      const end = toDate
        ? new Date(
            `${toDate}T23:59:59.999`,
          ).getTime()
        : undefined;

      const matchesFrom =
        start === undefined ||
        timestamp >= start;

      const matchesTo =
        end === undefined ||
        timestamp <= end;

      return (
        matchesSearch &&
        matchesCategory &&
        matchesSeverity &&
        matchesOutcome &&
        matchesFrom &&
        matchesTo
      );
    });
  }, [
    records,
    search,
    category,
    severity,
    outcome,
    fromDate,
    toDate,
  ]);

  const orderedRecords = useMemo(
    () =>
      [...filteredRecords].sort(
        (left, right) =>
          new Date(right.timestamp).getTime() -
          new Date(left.timestamp).getTime(),
      ),
    [filteredRecords],
  );

  const displayedTotal =
    totalRecords ?? filteredRecords.length;

  const totalPages = Math.max(
    1,
    Math.ceil(
      displayedTotal / pageSize,
    ),
  );

  const visibleRecords = orderedRecords;

  const successfulEvents = records.filter(
    (record) =>
      record.outcome === "success",
  ).length;

  const failedEvents = records.filter(
    (record) =>
      record.outcome === "failure" ||
      record.outcome === "denied",
  ).length;

  const criticalEvents = records.filter(
    (record) =>
      record.severity === "critical",
  ).length;

  const clearFilters = useCallback(() => {
    setSearch("");
    setCategory("all");
    setSeverity("all");
    setOutcome("all");
    setFromDate("");
    setToDate("");
    setPage(1);
  }, []);

  const handleRefresh = async () => {
    if (!onRefresh) {
      return;
    }

    setRefreshing(true);
    setFeedback(null);

    try {
      await onRefresh();
    } catch (refreshError) {
      setFeedback(
        refreshError instanceof Error
          ? refreshError.message
          : "Unable to refresh audit records.",
      );
    } finally {
      setRefreshing(false);
    }
  };

  const handleExport = async () => {
    if (!canExport || exporting) {
      return;
    }

    setExporting(true);
    setFeedback(null);

    try {
      if (onExport) {
        const result = await onExport(filters);

        if (result instanceof Blob) {
          downloadBlob(
            result,
            `driveoptima-audit-${new Date()
              .toISOString()
              .slice(0, 10)}.csv`,
          );
        } else if (typeof result === "string") {
          downloadBlob(
            new Blob(
              [result],
              {
                type: "text/csv;charset=utf-8",
              },
            ),
            `driveoptima-audit-${new Date()
              .toISOString()
              .slice(0, 10)}.csv`,
          );
        } else if (result === undefined) {
          setFeedback(
            "Export request completed. Check your authorized export destination.",
          );
        }
      } else {
        const csv = createCsv(
          orderedRecords,
        );

        downloadBlob(
          new Blob(
            ["\uFEFF", csv],
            {
              type: "text/csv;charset=utf-8",
            },
          ),
          `driveoptima-audit-${new Date()
            .toISOString()
            .slice(0, 10)}.csv`,
        );
      }
    } catch (exportError) {
      setFeedback(
        exportError instanceof Error
          ? exportError.message
          : "Unable to export audit records.",
      );
    } finally {
      setExporting(false);
    }
  };

  const changePage = (nextPage: number) => {
    const boundedPage = Math.max(
      1,
      Math.min(totalPages, nextPage),
    );

    setPage(boundedPage);
    onPageChange?.(
      boundedPage,
      pageSize,
    );
  };

  const changePageSize = (
    nextPageSize: number,
  ) => {
    setPageSize(nextPageSize);
    setPage(1);
    onPageChange?.(1, nextPageSize);
  };

  useEffect(() => {
    setPage(1);
  }, [
    search,
    category,
    severity,
    outcome,
    fromDate,
    toDate,
    pageSize,
  ]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  const startIndex =
    displayedTotal === 0
      ? 0
      : (page - 1) * pageSize + 1;

  const endIndex = Math.min(
    page * pageSize,
    displayedTotal,
  );

  return (
    <div className="admin-page audit-logs-page">
      <header className="admin-page-header audit-page-header">
        <div>
          <div className="admin-breadcrumb">
            <span>Administration</span>
            <ChevronRight size={14} />
            <span>Security</span>
            <ChevronRight size={14} />
            <span>Audit logs</span>
          </div>

          <h1>Audit logs</h1>

          <p>
            Monitor administrative activity,
            security events, account changes and
            operational actions across your
            organization.
          </p>
        </div>

        <div className="admin-page-header-actions">
          <button
            type="button"
            className="audit-secondary-button"
            onClick={() => void handleRefresh()}
            disabled={!onRefresh || refreshing || isLoading}
          >
            <RefreshCw
              size={16}
              className={
                refreshing
                  ? "audit-spin"
                  : undefined
              }
            />
            Refresh
          </button>

          <button
            type="button"
            className="audit-primary-button"
            onClick={() => void handleExport()}
            disabled={!canExport || exporting}
          >
            {exporting ? (
              <RefreshCw
                size={16}
                className="audit-spin"
              />
            ) : (
              <Download size={16} />
            )}
            Export records
          </button>
        </div>
      </header>

      {feedback && (
        <div
          className="audit-feedback"
          role="status"
        >
          <Info size={17} />
          <span>{feedback}</span>

          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {error && (
        <div
          className="audit-error-banner"
          role="alert"
        >
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      <section className="audit-metrics-grid">
        <MetricCard
          label="Recorded events"
          value={records.length}
          description="Records currently loaded"
          icon={Activity}
        />

        <MetricCard
          label="Successful actions"
          value={successfulEvents}
          description="Successful recorded operations"
          icon={CheckCircle2}
        />

        <MetricCard
          label="Failed or denied"
          value={failedEvents}
          description="Actions requiring attention"
          icon={ShieldAlert}
          variant="warning"
        />

        <MetricCard
          label="Critical events"
          value={criticalEvents}
          description="Critical severity records"
          icon={LockKeyhole}
          variant="danger"
        />
      </section>

      <section className="audit-integrity-banner">
        <div className="audit-integrity-icon">
          <ShieldCheck size={21} />
        </div>

        <div>
          <strong>
            Administrative activity visibility
          </strong>

          <p>
            Audit records are presented as read-only
            evidence. Retention, integrity verification,
            access restrictions and immutable storage
            must be enforced by the backend.
          </p>
        </div>

        <span>SECURITY MONITORING</span>
      </section>

      <section className="audit-records-panel">
        <header className="audit-records-header">
          <div>
            <h2>Activity history</h2>

            <p>
              Review recorded actions and inspect
              their associated request context.
            </p>
          </div>

          <span className="audit-record-count">
            {displayedTotal.toLocaleString()} records
          </span>
        </header>

        <div className="audit-filter-toolbar">
          <label
            className="audit-search-input"
            htmlFor="audit-search"
          >
            <Search size={17} />

            <input
              id="audit-search"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search actions, actors, resources or IDs..."
            />

            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearch("")}
              >
                <X size={15} />
              </button>
            )}
          </label>

          <label
            className="audit-filter-select"
            htmlFor="audit-category"
          >
            <Filter size={15} />

            <select
              id="audit-category"
              value={category}
              onChange={(event) =>
                setCategory(event.target.value)
              }
            >
              <option value="all">
                All categories
              </option>

              {AUDIT_CATEGORIES.map(
                (item) => (
                  <option
                    value={item}
                    key={item}
                  >
                    {formatCategory(item)}
                  </option>
                ),
              )}
            </select>
          </label>

          <label
            className="audit-filter-select"
            htmlFor="audit-severity"
          >
            <select
              id="audit-severity"
              value={severity}
              onChange={(event) =>
                setSeverity(
                  event.target.value as SeverityFilter,
                )
              }
            >
              <option value="all">
                All severity levels
              </option>
              <option value="info">
                Informational
              </option>
              <option value="warning">
                Warning
              </option>
              <option value="critical">
                Critical
              </option>
            </select>
          </label>

          <button
            type="button"
            className="audit-filter-toggle"
            aria-expanded={showAdvancedFilters}
            onClick={() =>
              setShowAdvancedFilters(
                (current) => !current,
              )
            }
          >
            <CalendarDays size={16} />
            Date filters
            <ChevronDown
              size={15}
              className={
                showAdvancedFilters
                  ? "audit-chevron-open"
                  : ""
              }
            />
          </button>
        </div>

        {showAdvancedFilters && (
          <div className="audit-advanced-filters">
            <label>
              <span>From date</span>

              <input
                type="date"
                value={fromDate}
                max={toDate || undefined}
                onChange={(event) =>
                  setFromDate(event.target.value)
                }
              />
            </label>

            <label>
              <span>To date</span>

              <input
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(event) =>
                  setToDate(event.target.value)
                }
              />
            </label>

            <label>
              <span>Outcome</span>

              <select
                value={outcome}
                onChange={(event) =>
                  setOutcome(
                    event.target.value as OutcomeFilter,
                  )
                }
              >
                <option value="all">
                  All outcomes
                </option>
                <option value="success">
                  Success
                </option>
                <option value="failure">
                  Failure
                </option>
                <option value="denied">
                  Denied
                </option>
              </select>
            </label>

            <button
              type="button"
              className="audit-clear-filters"
              onClick={clearFilters}
            >
              <X size={15} />
              Clear filters
            </button>
          </div>
        )}

        <div className="audit-active-filters">
          {(search ||
            category !== "all" ||
            severity !== "all" ||
            outcome !== "all" ||
            fromDate ||
            toDate) && (
            <>
              <span>Active filters:</span>

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                >
                  Search: {search}
                  <X size={13} />
                </button>
              )}

              {category !== "all" && (
                <button
                  type="button"
                  onClick={() => setCategory("all")}
                >
                  {formatCategory(category)}
                  <X size={13} />
                </button>
              )}

              {severity !== "all" && (
                <button
                  type="button"
                  onClick={() => setSeverity("all")}
                >
                  {severity}
                  <X size={13} />
                </button>
              )}

              {outcome !== "all" && (
                <button
                  type="button"
                  onClick={() => setOutcome("all")}
                >
                  {outcome}
                  <X size={13} />
                </button>
              )}

              {(fromDate || toDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setFromDate("");
                    setToDate("");
                  }}
                >
                  Date range
                  <X size={13} />
                </button>
              )}

              <button
                type="button"
                className="audit-reset-filters"
                onClick={clearFilters}
              >
                Reset all
              </button>
            </>
          )}
        </div>

        {isLoading ? (
          <div className="audit-loading-state">
            <span className="audit-loading-spinner" />

            <strong>
              Loading audit records
            </strong>

            <p>
              Retrieving available administrative
              activity records.
            </p>
          </div>
        ) : visibleRecords.length === 0 ? (
          <EmptyAuditState
            searchActive={
              Boolean(search) ||
              category !== "all" ||
              severity !== "all" ||
              outcome !== "all" ||
              Boolean(fromDate) ||
              Boolean(toDate)
            }
          />
        ) : (
          <div className="audit-table-scroll">
            <table className="audit-records-table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Actor</th>
                  <th>Resource</th>
                  <th>Outcome</th>
                  <th>Severity</th>
                  <th>Timestamp</th>
                  <th>
                    <span className="sr-only">
                      Details
                    </span>
                  </th>
                </tr>
              </thead>

              <tbody>
                {visibleRecords.map((record) => (
                  <tr key={record.id}>
                    <td>
                      <div className="audit-event-cell">
                        <strong>
                          {record.action}
                        </strong>

                        <span>
                          {formatCategory(
                            record.category,
                          )}
                        </span>

                        <small>
                          {record.description}
                        </small>
                      </div>
                    </td>

                    <td>
                      <div className="audit-actor-cell">
                        <ActorAvatar
                          actor={record.actor}
                        />

                        <span>
                          <strong>
                            {record.actor.name}
                          </strong>

                          <small>
                            {record.actor.type}
                          </small>
                        </span>
                      </div>
                    </td>

                    <td>
                      <div className="audit-resource-cell">
                        <strong>
                          {record.resourceName ??
                            record.resourceType ??
                            "—"}
                        </strong>

                        <small>
                          {record.organizationName ??
                            record.resourceId ??
                            "No resource reference"}
                        </small>
                      </div>
                    </td>

                    <td>
                      <OutcomeBadge
                        outcome={record.outcome}
                      />
                    </td>

                    <td>
                      <SeverityBadge
                        severity={record.severity}
                      />
                    </td>

                    <td>
                      <div className="audit-time-cell">
                        <strong>
                          {formatRelativeTime(
                            record.timestamp,
                          )}
                        </strong>

                        <small>
                          {formatTimestamp(
                            record.timestamp,
                          )}
                        </small>
                      </div>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="audit-detail-button"
                        aria-label={`Inspect audit event ${record.id}`}
                        onClick={() =>
                          setSelectedRecord(record)
                        }
                      >
                        <Eye size={17} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <footer className="audit-pagination-footer">
          <div className="audit-pagination-info">
            Showing {startIndex.toLocaleString()}–
            {endIndex.toLocaleString()} of{" "}
            {displayedTotal.toLocaleString()} records
          </div>

          <div className="audit-pagination-controls">
            <label>
              Rows

              <select
                value={pageSize}
                onChange={(event) =>
                  changePageSize(
                    Number(event.target.value),
                  )
                }
              >
                {PAGE_SIZE_OPTIONS.map(
                  (size) => (
                    <option
                      key={size}
                      value={size}
                    >
                      {size}
                    </option>
                  ),
                )}
              </select>
            </label>

            <button
              type="button"
              aria-label="Previous page"
              disabled={page <= 1}
              onClick={() =>
                changePage(page - 1)
              }
            >
              <ChevronLeft size={17} />
            </button>

            <span>
              {page} / {totalPages}
            </span>

            <button
              type="button"
              aria-label="Next page"
              disabled={page >= totalPages}
              onClick={() =>
                changePage(page + 1)
              }
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </footer>
      </section>

      <section className="audit-retention-note">
        <LockKeyhole size={17} />

        <div>
          <strong>Audit data protection</strong>

          <p>
            Audit retention, export authorization,
            tamper evidence, access logging and
            legal holds must be enforced by the
            platform's server-side audit subsystem.
            This interface does not modify or delete
            audit records.
          </p>
        </div>
      </section>

      {selectedRecord && (
        <AuditDetailModal
          record={selectedRecord}
          canViewSensitiveDetails={
            canViewSensitiveDetails
          }
          onClose={() =>
            setSelectedRecord(null)
          }
        />
      )}
    </div>
  );
}
