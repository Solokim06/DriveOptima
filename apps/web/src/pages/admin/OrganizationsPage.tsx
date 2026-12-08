import {
  useMemo,
  useState,
} from "react";
import {
  Activity,
  AlertCircle,
  ArrowDownUp,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CirclePause,
  Clock3,
  Database,
  Download,
  Eye,
  Filter,
  Globe2,
  Layers3,
  MapPin,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  X,
  Zap,
} from "lucide-react";

export type OrganizationStatus =
  | "active"
  | "trial"
  | "suspended"
  | "pending"
  | "archived";

export type OrganizationPlan =
  | "starter"
  | "professional"
  | "enterprise"
  | "custom";

export interface OrganizationRecord {
  id: string;
  name: string;
  slug: string;
  legalName?: string;
  logoUrl?: string;
  industry?: string;
  status: OrganizationStatus;
  plan: OrganizationPlan;
  region: string;
  country: string;
  countryCode?: string;
  timezone?: string;
  primaryContact: {
    name: string;
    email: string;
    phone?: string;
  };
  userCount: number;
  vehicleCount: number;
  driverCount: number;
  createdAt: string;
  trialEndsAt?: string;
  subscriptionRenewalAt?: string;
  dataResidencyRegion?: string;
  customDomain?: string;
  storageUsedBytes?: number;
  storageLimitBytes?: number;
  enabledModules?: string[];
  isDataResidencyCompliant?: boolean;
  lastActivityAt?: string;
}

export interface OrganizationFilters {
  search?: string;
  status?: OrganizationStatus | "all";
  plan?: OrganizationPlan | "all";
  region?: string;
}

export interface OrganizationsPageProps {
  organizations?: OrganizationRecord[];
  totalOrganizations?: number;
  isLoading?: boolean;
  error?: string | null;
  canCreate?: boolean;
  canManage?: boolean;
  canExport?: boolean;
  onCreate?: () => void;
  onView?: (
    organization: OrganizationRecord,
  ) => void;
  onEdit?: (
    organization: OrganizationRecord,
  ) => void;
  onChangeStatus?: (
    organization: OrganizationRecord,
    status: OrganizationStatus,
  ) => Promise<void> | void;
  onFiltersChange?: (
    filters: OrganizationFilters,
  ) => void;
  onRefresh?: () => Promise<void> | void;
  onExport?: (
    filters: OrganizationFilters,
  ) => Promise<Blob | string | void>;
  onPageChange?: (
    page: number,
    pageSize: number,
  ) => void;
  pageSize?: number;
}

type StatusFilter =
  | "all"
  | OrganizationStatus;

type PlanFilter =
  | "all"
  | OrganizationPlan;

const PAGE_SIZES = [10, 25, 50, 100];

const STATUS_LABELS: Record<
  OrganizationStatus,
  string
> = {
  active: "Active",
  trial: "Trial",
  suspended: "Suspended",
  pending: "Pending",
  archived: "Archived",
};

const PLAN_LABELS: Record<
  OrganizationPlan,
  string
> = {
  starter: "Starter",
  professional: "Professional",
  enterprise: "Enterprise",
  custom: "Custom",
};

function formatDate(
  value?: string,
): string {
  if (!value) {
    return "Not available";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Invalid date";
  }

  return new Intl.DateTimeFormat(
    undefined,
    {
      day: "numeric",
      month: "short",
      year: "numeric",
    },
  ).format(date);
}

function formatRelativeDate(
  value?: string,
): string {
  if (!value) {
    return "No activity recorded";
  }

  const timestamp = new Date(value).getTime();

  if (Number.isNaN(timestamp)) {
    return "Unknown";
  }

  const elapsed = Date.now() - timestamp;

  if (elapsed < 0) {
    return "Future date";
  }

  const days = Math.floor(
    elapsed / 86_400_000,
  );

  if (days === 0) {
    return "Today";
  }

  if (days === 1) {
    return "Yesterday";
  }

  if (days < 30) {
    return `${days} days ago`;
  }

  return formatDate(value);
}

function formatBytes(
  bytes?: number,
): string {
  if (
    bytes === undefined ||
    !Number.isFinite(bytes) ||
    bytes < 0
  ) {
    return "Not reported";
  }

  if (bytes === 0) {
    return "0 B";
  }

  const units = [
    "B",
    "KB",
    "MB",
    "GB",
    "TB",
  ];

  const exponent = Math.min(
    Math.floor(
      Math.log(bytes) / Math.log(1024),
    ),
    units.length - 1,
  );

  const value =
    bytes / Math.pow(1024, exponent);

  return `${value.toFixed(exponent > 1 ? 1 : 0)} ${units[exponent]}`;
}

function formatNumber(
  value: number,
): string {
  return new Intl.NumberFormat().format(
    value,
  );
}

function getOrganizationInitials(
  name: string,
): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join("")
      .toUpperCase() || "OR"
  );
}

function StatusBadge({
  status,
}: {
  status: OrganizationStatus;
}) {
  const Icon = {
    active: CheckCircle2,
    trial: Zap,
    suspended: CirclePause,
    pending: Clock3,
    archived: Layers3,
  }[status];

  return (
    <span
      className={`org-status-badge org-status-${status}`}
    >
      <Icon size={13} />
      {STATUS_LABELS[status]}
    </span>
  );
}

function PlanBadge({
  plan,
}: {
  plan: OrganizationPlan;
}) {
  return (
    <span
      className={`org-plan-badge org-plan-${plan}`}
    >
      {PLAN_LABELS[plan]}
    </span>
  );
}

function OrganizationIdentity({
  organization,
}: {
  organization: OrganizationRecord;
}) {
  return (
    <div className="org-identity">
      {organization.logoUrl ? (
        <img
          src={organization.logoUrl}
          alt=""
          className="org-avatar"
          loading="lazy"
          onError={(event) => {
            event.currentTarget.style.display =
              "none";
          }}
        />
      ) : (
        <span className="org-avatar org-avatar-fallback">
          {getOrganizationInitials(
            organization.name,
          )}
        </span>
      )}

      <span className="org-identity-content">
        <strong>{organization.name}</strong>

        <small>
          {organization.slug}
        </small>
      </span>
    </div>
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
  icon: typeof Building2;
  variant?: "default" | "success" | "warning";
}) {
  return (
    <article
      className={`org-metric-card org-metric-${variant}`}
    >
      <div className="org-metric-top">
        <span>{label}</span>

        <span className="org-metric-icon">
          <Icon size={19} />
        </span>
      </div>

      <strong>{value}</strong>

      <small>{description}</small>
    </article>
  );
}

function OrganizationDetailsModal({
  organization,
  onClose,
  onEdit,
  canManage,
}: {
  organization: OrganizationRecord;
  onClose: () => void;
  onEdit?: (
    organization: OrganizationRecord,
  ) => void;
  canManage: boolean;
}) {
  const modules =
    organization.enabledModules ?? [];

  const storagePercentage =
    organization.storageLimitBytes &&
    organization.storageUsedBytes !== undefined
      ? Math.min(
          100,
          Math.max(
            0,
            (organization.storageUsedBytes /
              organization.storageLimitBytes) *
              100,
          ),
        )
      : null;

  return (
    <div
      className="org-modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section
        className="org-detail-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="org-detail-title"
      >
        <header className="org-modal-header">
          <div>
            <span>ORGANIZATION PROFILE</span>
            <h2 id="org-detail-title">
              Organization details
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close organization details"
          >
            <X size={20} />
          </button>
        </header>

        <div className="org-modal-body">
          <div className="org-detail-identity">
            <OrganizationIdentity
              organization={organization}
            />

            <StatusBadge
              status={organization.status}
            />
          </div>

          <section className="org-detail-section">
            <h3>Organization information</h3>

            <dl className="org-detail-grid">
              <div>
                <dt>Organization ID</dt>
                <dd>{organization.id}</dd>
              </div>

              <div>
                <dt>Legal name</dt>
                <dd>
                  {organization.legalName ??
                    "Not provided"}
                </dd>
              </div>

              <div>
                <dt>Industry</dt>
                <dd>
                  {organization.industry ??
                    "Not specified"}
                </dd>
              </div>

              <div>
                <dt>Created</dt>
                <dd>
                  {formatDate(
                    organization.createdAt,
                  )}
                </dd>
              </div>
            </dl>
          </section>

          <section className="org-detail-section">
            <h3>Primary contact</h3>

            <dl className="org-detail-grid">
              <div>
                <dt>Contact person</dt>
                <dd>
                  {organization.primaryContact.name}
                </dd>
              </div>

              <div>
                <dt>Email</dt>
                <dd>
                  {organization.primaryContact.email}
                </dd>
              </div>

              <div>
                <dt>Phone</dt>
                <dd>
                  {organization.primaryContact.phone ??
                    "Not provided"}
                </dd>
              </div>
            </dl>
          </section>

          <section className="org-detail-section">
            <h3>Regional configuration</h3>

            <dl className="org-detail-grid">
              <div>
                <dt>Country</dt>
                <dd>{organization.country}</dd>
              </div>

              <div>
                <dt>Operating region</dt>
                <dd>{organization.region}</dd>
              </div>

              <div>
                <dt>Timezone</dt>
                <dd>
                  {organization.timezone ??
                    "Not configured"}
                </dd>
              </div>

              <div>
                <dt>Data residency</dt>
                <dd>
                  {organization.dataResidencyRegion ??
                    "Not specified"}
                </dd>
              </div>

              <div>
                <dt>Custom domain</dt>
                <dd>
                  {organization.customDomain ??
                    "Not configured"}
                </dd>
              </div>

              <div>
                <dt>Residency status</dt>
                <dd>
                  {organization.isDataResidencyCompliant ===
                  undefined
                    ? "Not assessed"
                    : organization.isDataResidencyCompliant
                      ? "Compliant"
                      : "Requires review"}
                </dd>
              </div>
            </dl>
          </section>

          <section className="org-detail-section">
            <h3>Subscription</h3>

            <div className="org-detail-plan-row">
              <PlanBadge
                plan={organization.plan}
              />

              <span>
                {organization.status === "trial"
                  ? `Trial ends ${formatDate(
                      organization.trialEndsAt,
                    )}`
                  : `Renewal ${formatDate(
                      organization.subscriptionRenewalAt,
                    )}`}
              </span>
            </div>
          </section>

          <section className="org-detail-section">
            <h3>Platform resources</h3>

            <div className="org-resource-grid">
              <div>
                <Users size={17} />
                <span>
                  <strong>
                    {formatNumber(
                      organization.userCount,
                    )}
                  </strong>
                  <small>Users</small>
                </span>
              </div>

              <div>
                <Activity size={17} />
                <span>
                  <strong>
                    {formatNumber(
                      organization.vehicleCount,
                    )}
                  </strong>
                  <small>Vehicles</small>
                </span>
              </div>

              <div>
                <Building2 size={17} />
                <span>
                  <strong>
                    {formatNumber(
                      organization.driverCount,
                    )}
                  </strong>
                  <small>Drivers</small>
                </span>
              </div>

              <div>
                <Database size={17} />
                <span>
                  <strong>
                    {formatBytes(
                      organization.storageUsedBytes,
                    )}
                  </strong>
                  <small>Storage used</small>
                </span>
              </div>
            </div>

            {storagePercentage !== null && (
              <div className="org-storage-meter">
                <div>
                  <span>Storage consumption</span>

                  <strong>
                    {storagePercentage.toFixed(1)}%
                  </strong>
                </div>

                <div className="org-storage-track">
                  <span
                    style={{
                      width: `${storagePercentage}%`,
                    }}
                  />
                </div>

                <small>
                  {formatBytes(
                    organization.storageUsedBytes,
                  )}{" "}
                  of{" "}
                  {formatBytes(
                    organization.storageLimitBytes,
                  )}
                </small>
              </div>
            )}
          </section>

          <section className="org-detail-section">
            <h3>Enabled modules</h3>

            {modules.length > 0 ? (
              <div className="org-module-list">
                {modules.map((module) => (
                  <span key={module}>
                    <Check size={13} />
                    {module}
                  </span>
                ))}
              </div>
            ) : (
              <p className="org-muted-text">
                No module information has been provided.
              </p>
            )}
          </section>

          <section className="org-detail-section">
            <h3>Recent activity</h3>

            <p className="org-muted-text">
              Last activity:{" "}
              {formatRelativeDate(
                organization.lastActivityAt,
              )}
            </p>
          </section>
        </div>

        <footer className="org-modal-footer">
          <span>
            <ShieldCheck size={14} />
            Tenant information
          </span>

          <div>
            <button
              type="button"
              className="org-secondary-button"
              onClick={onClose}
            >
              Close
            </button>

            {canManage && onEdit && (
              <button
                type="button"
                className="org-primary-button"
                onClick={() =>
                  onEdit(organization)
                }
              >
                Edit organization
              </button>
            )}
          </div>
        </footer>
      </section>
    </div>
  );
}

function exportCsv(
  organizations: OrganizationRecord[],
): string {
  const columns = [
    "id",
    "name",
    "slug",
    "legal_name",
    "status",
    "plan",
    "region",
    "country",
    "contact_name",
    "contact_email",
    "users",
    "vehicles",
    "drivers",
    "created_at",
    "data_residency_region",
    "custom_domain",
  ];

  const escape = (value: unknown) => {
    const text =
      value === null || value === undefined
        ? ""
        : String(value);

    const safe =
      /^[\s]*[=+\-@]/.test(text)
        ? `'${text}`
        : text;

    return `"${safe.replace(/"/g, '""')}"`;
  };

  const rows = organizations.map(
    (organization) => [
      organization.id,
      organization.name,
      organization.slug,
      organization.legalName,
      organization.status,
      organization.plan,
      organization.region,
      organization.country,
      organization.primaryContact.name,
      organization.primaryContact.email,
      organization.userCount,
      organization.vehicleCount,
      organization.driverCount,
      organization.createdAt,
      organization.dataResidencyRegion,
      organization.customDomain,
    ],
  );

  return [
    columns.map(escape).join(","),
    ...rows.map((row) =>
      row.map(escape).join(","),
    ),
  ].join("\r\n");
}

function downloadCsv(
  content: string,
) {
  const blob = new Blob(
    ["\uFEFF", content],
    {
      type: "text/csv;charset=utf-8",
    },
  );

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = `driveoptima-organizations-${new Date()
    .toISOString()
    .slice(0, 10)}.csv`;

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

export default function OrganizationsPage({
  organizations = [],
  totalOrganizations,
  isLoading = false,
  error = null,
  canCreate = false,
  canManage = false,
  canExport = false,
  onCreate,
  onView,
  onEdit,
  onChangeStatus,
  onFiltersChange,
  onRefresh,
  onExport,
  onPageChange,
  pageSize: initialPageSize = 25,
}: OrganizationsPageProps) {
  const [search, setSearch] = useState("");
  const [status, setStatus] =
    useState<StatusFilter>("all");
  const [plan, setPlan] =
    useState<PlanFilter>("all");
  const [region, setRegion] = useState("all");

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] =
    useState(initialPageSize);

  const [selectedOrganization, setSelectedOrganization] =
    useState<OrganizationRecord | null>(null);

  const [actionOrganization, setActionOrganization] =
    useState<OrganizationRecord | null>(null);

  const [actionLoading, setActionLoading] =
    useState(false);

  const [refreshing, setRefreshing] =
    useState(false);

  const [exporting, setExporting] =
    useState(false);

  const [feedback, setFeedback] =
    useState<string | null>(null);

  const filters = useMemo<OrganizationFilters>(
    () => ({
      search: search.trim() || undefined,
      status,
      plan,
      region:
        region === "all"
          ? undefined
          : region,
    }),
    [search, status, plan, region],
  );

  const filteredOrganizations = useMemo(
    () => {
      const normalizedSearch =
        search.trim().toLowerCase();

      return organizations.filter(
        (organization) => {
          const matchesSearch =
            !normalizedSearch ||
            [
              organization.name,
              organization.slug,
              organization.legalName,
              organization.primaryContact.name,
              organization.primaryContact.email,
              organization.region,
              organization.country,
              organization.id,
            ]
              .filter(Boolean)
              .some((value) =>
                String(value)
                  .toLowerCase()
                  .includes(normalizedSearch),
              );

          const matchesStatus =
            status === "all" ||
            organization.status === status;

          const matchesPlan =
            plan === "all" ||
            organization.plan === plan;

          const matchesRegion =
            region === "all" ||
            organization.region === region;

          return (
            matchesSearch &&
            matchesStatus &&
            matchesPlan &&
            matchesRegion
          );
        },
      );
    },
    [
      organizations,
      search,
      status,
      plan,
      region,
    ],
  );

  const regions = useMemo(
    () =>
      Array.from(
        new Set(
          organizations.map(
            (organization) =>
              organization.region,
          ),
        ),
      ).sort(),
    [organizations],
  );

  const activeOrganizations =
    organizations.filter(
      (organization) =>
        organization.status === "active",
    ).length;

  const trialOrganizations =
    organizations.filter(
      (organization) =>
        organization.status === "trial",
    ).length;

  const suspendedOrganizations =
    organizations.filter(
      (organization) =>
        organization.status === "suspended",
    ).length;

  const totalUsers = organizations.reduce(
    (total, organization) =>
      total + organization.userCount,
    0,
  );

  const resolvedTotal =
    totalOrganizations ??
    filteredOrganizations.length;

  const totalPages = Math.max(
    1,
    Math.ceil(
      resolvedTotal / pageSize,
    ),
  );

  const clearFilters = () => {
    setSearch("");
    setStatus("all");
    setPlan("all");
    setRegion("all");
    setPage(1);
  };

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
          : "Unable to refresh organizations.",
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
          const url = URL.createObjectURL(result);
          const anchor = document.createElement("a");

          anchor.href = url;
          anchor.download = "driveoptima-organizations.csv";
          document.body.appendChild(anchor);
          anchor.click();
          anchor.remove();

          window.setTimeout(
            () => URL.revokeObjectURL(url),
            1000,
          );
        } else if (typeof result === "string") {
          downloadCsv(result);
        } else {
          setFeedback(
            "Export request completed. Check the configured export destination.",
          );
        }
      } else {
        downloadCsv(
          exportCsv(filteredOrganizations),
        );
      }
    } catch (exportError) {
      setFeedback(
        exportError instanceof Error
          ? exportError.message
          : "Unable to export organizations.",
      );
    } finally {
      setExporting(false);
    }
  };

  const handleStatusChange = async (
    nextStatus: OrganizationStatus,
  ) => {
    if (
      !actionOrganization ||
      !onChangeStatus ||
      actionLoading
    ) {
      return;
    }

    setActionLoading(true);
    setFeedback(null);

    try {
      await onChangeStatus(
        actionOrganization,
        nextStatus,
      );

      setFeedback(
        `${actionOrganization.name} status update was submitted.`,
      );

      setActionOrganization(null);
    } catch (statusError) {
      setFeedback(
        statusError instanceof Error
          ? statusError.message
          : "Unable to update organization status.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  const changePage = (nextPage: number) => {
    const bounded = Math.max(
      1,
      Math.min(totalPages, nextPage),
    );

    setPage(bounded);
    onPageChange?.(bounded, pageSize);
  };

  const changePageSize = (
    nextPageSize: number,
  ) => {
    setPageSize(nextPageSize);
    setPage(1);
    onPageChange?.(1, nextPageSize);
  };

  const startIndex =
    resolvedTotal === 0
      ? 0
      : (page - 1) * pageSize + 1;

  const endIndex = Math.min(
    page * pageSize,
    resolvedTotal,
  );

  return (
    <div className="admin-page organizations-page">
      <header className="admin-page-header org-page-header">
        <div>
          <div className="admin-breadcrumb">
            <span>Administration</span>
            <ChevronRight size={14} />
            <span>Organizations</span>
          </div>

          <h1>Organizations</h1>

          <p>
            Manage tenant organizations, subscription
            plans, regional settings and platform access
            across DriveOptima Global.
          </p>
        </div>

        <div className="org-page-actions">
          <button
            type="button"
            className="org-secondary-button"
            onClick={() => void handleRefresh()}
            disabled={!onRefresh || refreshing || isLoading}
          >
            <RefreshCw
              size={16}
              className={
                refreshing
                  ? "org-spin"
                  : undefined
              }
            />
            Refresh
          </button>

          <button
            type="button"
            className="org-secondary-button"
            onClick={() => void handleExport()}
            disabled={!canExport || exporting}
          >
            <Download size={16} />
            Export
          </button>

          <button
            type="button"
            className="org-primary-button"
            onClick={onCreate}
            disabled={!canCreate || !onCreate}
          >
            <Plus size={17} />
            Add organization
          </button>
        </div>
      </header>

      {feedback && (
        <div
          className="org-feedback"
          role="status"
        >
          <CheckCircle2 size={17} />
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
          className="org-error-banner"
          role="alert"
        >
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      <section className="org-metrics-grid">
        <MetricCard
          label="Total organizations"
          value={formatNumber(
            totalOrganizations ??
              organizations.length,
          )}
          description="Organizations in the current result set"
          icon={Building2}
        />

        <MetricCard
          label="Active organizations"
          value={formatNumber(
            activeOrganizations,
          )}
          description="Currently active tenants"
          icon={CheckCircle2}
          variant="success"
        />

        <MetricCard
          label="Trial organizations"
          value={formatNumber(
            trialOrganizations,
          )}
          description="Organizations in evaluation"
          icon={Zap}
        />

        <MetricCard
          label="Suspended organizations"
          value={formatNumber(
            suspendedOrganizations,
          )}
          description="Access currently restricted"
          icon={CirclePause}
          variant="warning"
        />
      </section>

      <section className="org-overview-strip">
        <div>
          <span className="org-overview-icon">
            <Users size={18} />
          </span>

          <span>
            <small>Users across loaded organizations</small>
            <strong>
              {formatNumber(totalUsers)}
            </strong>
          </span>
        </div>

        <div>
          <span className="org-overview-icon">
            <Globe2 size={18} />
          </span>

          <span>
            <small>Operating regions</small>
            <strong>
              {regions.length}
            </strong>
          </span>
        </div>

        <div>
          <span className="org-overview-icon">
            <ShieldCheck size={18} />
          </span>

          <span>
            <small>Tenant isolation</small>
            <strong>Server enforced</strong>
          </span>
        </div>
      </section>

      <section className="org-records-panel">
        <header className="org-records-heading">
          <div>
            <h2>Organization directory</h2>
            <p>
              Find and manage registered platform tenants.
            </p>
          </div>

          <span className="org-result-count">
            {resolvedTotal.toLocaleString()} organizations
          </span>
        </header>

        <div className="org-filter-toolbar">
          <label
            className="org-search-field"
            htmlFor="org-search"
          >
            <Search size={17} />

            <input
              id="org-search"
              type="search"
              placeholder="Search organizations, contacts or IDs..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />

            {search && (
              <button
                type="button"
                aria-label="Clear organization search"
                onClick={() => setSearch("")}
              >
                <X size={15} />
              </button>
            )}
          </label>

          <label
            className="org-select-field"
            htmlFor="org-status-filter"
          >
            <Filter size={15} />

            <select
              id="org-status-filter"
              value={status}
              onChange={(event) =>
                setStatus(
                  event.target.value as StatusFilter,
                )
              }
            >
              <option value="all">All statuses</option>
              {Object.entries(STATUS_LABELS).map(
                ([value, label]) => (
                  <option
                    key={value}
                    value={value}
                  >
                    {label}
                  </option>
                ),
              )}
            </select>
          </label>

          <label
            className="org-select-field"
            htmlFor="org-plan-filter"
          >
            <select
              id="org-plan-filter"
              value={plan}
              onChange={(event) =>
                setPlan(
                  event.target.value as PlanFilter,
                )
              }
            >
              <option value="all">All plans</option>
              {Object.entries(PLAN_LABELS).map(
                ([value, label]) => (
                  <option
                    key={value}
                    value={value}
                  >
                    {label}
                  </option>
                ),
              )}
            </select>
          </label>

          <label
            className="org-select-field"
            htmlFor="org-region-filter"
          >
            <MapPin size={15} />

            <select
              id="org-region-filter"
              value={region}
              onChange={(event) =>
                setRegion(event.target.value)
              }
            >
              <option value="all">All regions</option>
              {regions.map((item) => (
                <option
                  key={item}
                  value={item}
                >
                  {item}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className="org-reset-button"
            onClick={clearFilters}
            disabled={
              !search &&
              status === "all" &&
              plan === "all" &&
              region === "all"
            }
          >
            Reset
          </button>
        </div>

        {isLoading ? (
          <div className="org-loading-state">
            <span className="org-loading-spinner" />
            <strong>Loading organizations</strong>
            <p>
              Retrieving tenant organization records.
            </p>
          </div>
        ) : filteredOrganizations.length === 0 ? (
          <div className="org-empty-state">
            <span>
              <Building2 size={28} />
            </span>

            <h3>
              No organizations found
            </h3>

            <p>
              {search ||
              status !== "all" ||
              plan !== "all" ||
              region !== "all"
                ? "Try adjusting your search or filters."
                : "Organizations will appear here when they are registered."}
            </p>

            {(search ||
              status !== "all" ||
              plan !== "all" ||
              region !== "all") && (
              <button
                type="button"
                className="org-secondary-button"
                onClick={clearFilters}
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="org-table-scroll">
            <table className="org-directory-table">
              <thead>
                <tr>
                  <th>
                    <span>Organization</span>
                  </th>
                  <th>Status</th>
                  <th>Subscription</th>
                  <th>Region</th>
                  <th>Users / Fleet</th>
                  <th>Primary contact</th>
                  <th>Created</th>
                  <th>
                    <span className="sr-only">
                      Actions
                    </span>
                  </th>
                </tr>
              </thead>

              <tbody>
                {filteredOrganizations.map(
                  (organization) => (
                    <tr key={organization.id}>
                      <td>
                        <OrganizationIdentity
                          organization={organization}
                        />
                      </td>

                      <td>
                        <StatusBadge
                          status={organization.status}
                        />
                      </td>

                      <td>
                        <div className="org-plan-cell">
                          <PlanBadge
                            plan={organization.plan}
                          />

                          <small>
                            {organization.status === "trial"
                              ? `Trial ends ${formatDate(
                                  organization.trialEndsAt,
                                )}`
                              : organization.status === "active"
                                ? `Renewal ${formatDate(
                                    organization.subscriptionRenewalAt,
                                  )}`
                                : " "}
                          </small>
                        </div>
                      </td>

                      <td>
                        <div className="org-region-cell">
                          <Globe2 size={15} />

                          <span>
                            <strong>
                              {organization.region}
                            </strong>

                            <small>
                              {organization.country}
                            </small>
                          </span>
                        </div>
                      </td>

                      <td>
                        <div className="org-count-cell">
                          <strong>
                            {formatNumber(
                              organization.userCount,
                            )}
                          </strong>

                          <small>
                            {formatNumber(
                              organization.vehicleCount,
                            )}{" "}
                            vehicles ·{" "}
                            {formatNumber(
                              organization.driverCount,
                            )}{" "}
                            drivers
                          </small>
                        </div>
                      </td>

                      <td>
                        <div className="org-contact-cell">
                          <strong>
                            {organization.primaryContact.name}
                          </strong>

                          <small>
                            {organization.primaryContact.email}
                          </small>
                        </div>
                      </td>

                      <td>
                        <span className="org-date-cell">
                          {formatDate(
                            organization.createdAt,
                          )}
                        </span>
                      </td>

                      <td>
                        <div className="org-row-actions">
                          <button
                            type="button"
                            aria-label={`View ${organization.name}`}
                            title="View organization"
                            onClick={() => {
                              if (onView) {
                                onView(organization);
                              } else {
                                setSelectedOrganization(
                                  organization,
                                );
                              }
                            }}
                          >
                            <Eye size={16} />
                          </button>

                          {canManage && (
                            <button
                              type="button"
                              aria-label={`Manage ${organization.name}`}
                              title="Manage organization"
                              onClick={() =>
                                setActionOrganization(
                                  organization,
                                )
                              }
                            >
                              <MoreHorizontal size={17} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
        )}

        <footer className="org-pagination-footer">
          <span>
            Showing {startIndex.toLocaleString()}–
            {endIndex.toLocaleString()} of{" "}
            {resolvedTotal.toLocaleString()} organizations
          </span>

          <div className="org-pagination-controls">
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
                {PAGE_SIZES.map((size) => (
                  <option
                    key={size}
                    value={size}
                  >
                    {size}
                  </option>
                ))}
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

      <section className="org-security-note">
        <ShieldCheck size={18} />

        <div>
          <strong>Multi-tenant security boundary</strong>

          <p>
            Organization membership, tenant isolation,
            regional data residency and administrative
            privileges must be validated by backend
            authorization policies. Client-side visibility
            controls are not an authorization mechanism.
          </p>
        </div>
      </section>

      {selectedOrganization && (
        <OrganizationDetailsModal
          organization={selectedOrganization}
          canManage={canManage}
          onEdit={onEdit}
          onClose={() =>
            setSelectedOrganization(null)
          }
        />
      )}

      {actionOrganization && (
        <div
          className="org-action-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setActionOrganization(null);
            }
          }}
        >
          <section
            className="org-action-menu"
            role="dialog"
            aria-modal="true"
            aria-labelledby="org-action-title"
          >
            <header>
              <div>
                <span>ORGANIZATION ACTIONS</span>
                <h3 id="org-action-title">
                  {actionOrganization.name}
                </h3>
              </div>

              <button
                type="button"
                aria-label="Close organization actions"
                onClick={() =>
                  setActionOrganization(null)
                }
                disabled={actionLoading}
              >
                <X size={18} />
              </button>
            </header>

            <div className="org-action-options">
              <button
                type="button"
                onClick={() => {
                  const selected =
                    actionOrganization;

                  setActionOrganization(null);

                  if (onEdit) {
                    onEdit(selected);
                  } else {
                    setSelectedOrganization(
                      selected,
                    );
                  }
                }}
                disabled={actionLoading}
              >
                <Building2 size={17} />
                Edit organization
                <ArrowRight size={15} />
              </button>

              <button
                type="button"
                onClick={() => {
                  const selected =
                    actionOrganization;

                  setActionOrganization(null);

                  if (onView) {
                    onView(selected);
                  } else {
                    setSelectedOrganization(
                      selected,
                    );
                  }
                }}
                disabled={actionLoading}
              >
                <Eye size={17} />
                View details
                <ArrowRight size={15} />
              </button>

              {onChangeStatus &&
                actionOrganization.status !== "active" && (
                  <button
                    type="button"
                    onClick={() =>
                      void handleStatusChange("active")
                    }
                    disabled={actionLoading}
                  >
                    <CheckCircle2 size={17} />
                    Activate organization
                    <ArrowRight size={15} />
                  </button>
                )}

              {onChangeStatus &&
                actionOrganization.status !== "suspended" && (
                  <button
                    type="button"
                    className="org-action-danger"
                    onClick={() =>
                      void handleStatusChange("suspended")
                    }
                    disabled={actionLoading}
                  >
                    <CirclePause size={17} />
                    Suspend organization
                    <ArrowRight size={15} />
                  </button>
                )}

              {onChangeStatus &&
                actionOrganization.status !== "archived" && (
                  <button
                    type="button"
                    className="org-action-danger"
                    onClick={() =>
                      void handleStatusChange("archived")
                    }
                    disabled={actionLoading}
                  >
                    <Layers3 size={17} />
                    Archive organization
                    <ArrowRight size={15} />
                  </button>
                )}
            </div>

            {actionLoading && (
              <p className="org-action-pending">
                <RefreshCw
                  size={15}
                  className="org-spin"
                />
                Submitting organization update...
              </p>
            )}

            <footer>
              <span>
                <ShieldCheck size={14} />
                Actions require server authorization.
              </span>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
}
