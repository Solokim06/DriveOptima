import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowDownUp,
  ArrowRight,
  ArrowUp,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileCheck2,
  Filter,
  Gauge,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  UserPlus,
  Users,
  X
} from "lucide-react";
import {
  useNavigate,
} from "react-router-dom";

type DriverStatus =
  | "active"
  | "available"
  | "on_trip"
  | "off_duty"
  | "suspended"
  | "inactive"
  | "on_leave"
  | string;

type ComplianceStatus =
  | "compliant"
  | "expiring"
  | "expired"
  | "pending"
  | string;

type DriverSortField =
  | "name"
  | "employeeNumber"
  | "status"
  | "safetyScore"
  | "performanceScore"
  | "completedTrips"
  | "lastActiveAt";

interface DriverRecord {
  id: string;
  employeeNumber: string;
  firstName: string;
  lastName: string;
  email?: string | null;
  phone?: string | null;
  avatarUrl?: string | null;
  status: DriverStatus;
  department?: string | null;
  branch?: string | null;
  assignedVehicle?: {
    id: string;
    registrationNumber: string;
  } | null;
  assignedRoute?: string | null;
  safetyScore?: number | null;
  performanceScore?: number | null;
  completedTrips?: number | null;
  incidentCount?: number | null;
  lastActiveAt?: string | null;
  licence?: {
    number?: string | null;
    category?: string | null;
    expiryDate?: string | null;
    status?: ComplianceStatus | null;
  } | null;
  certifications?: {
    name: string;
    expiryDate?: string | null;
    status: ComplianceStatus;
  }[];
}

interface DriverSummary {
  total: number;
  active: number;
  onTrip: number;
  available: number;
  complianceIssues: number;
}

interface ApiEnvelope<T> {
  data?: T;
  message?: string;
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
  };
}

type SortDirection = "asc" | "desc";

const PAGE_SIZE = 10;

const API_BASE = (
  import.meta.env["VITE_API_BASE_URL"] as string | undefined
)?.replace(/\/+$/, "") || "/api/v1";

const DRIVERS_ENDPOINT = `${API_BASE}/drivers`;

const STATUS_FILTERS = [
  { label: "All drivers", value: "all" },
  { label: "Active", value: "active" },
  { label: "Available", value: "available" },
  { label: "On trip", value: "on_trip" },
  { label: "Off duty", value: "off_duty" },
  { label: "On leave", value: "on_leave" },
  { label: "Suspended", value: "suspended" },
] as const;

function getDriverName(driver: DriverRecord): string {
  return `${driver.firstName} ${driver.lastName}`.trim();
}

function getInitials(driver: DriverRecord): string {
  return `${driver.firstName?.[0] || ""}${driver.lastName?.[0] || ""}`
    .toUpperCase() || "DR";
}

function formatDate(value?: string | null): string {
  if (!value) return "Not recorded";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Invalid date";
  }

  return new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatRelativeDate(value?: string | null): string {
  if (!value) return "No recent activity";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }

  const difference = Date.now() - date.getTime();
  const minutes = Math.floor(difference / 60_000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.floor(minutes / 60);

  if (hours < 24) return `${hours} hr ago`;

  const days = Math.floor(hours / 24);

  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;

  return formatDate(value);
}

function getStatusLabel(status: DriverStatus): string {
  const labels: Record<string, string> = {
    active: "Active",
    available: "Available",
    on_trip: "On trip",
    off_duty: "Off duty",
    suspended: "Suspended",
    inactive: "Inactive",
    on_leave: "On leave",
  };

  return labels[status] || status.replace(/_/g, " ");
}

function getStatusClass(status: DriverStatus): string {
  const classes: Record<string, string> = {
    active: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    available: "bg-sky-50 text-sky-700 ring-sky-200",
    on_trip: "bg-indigo-50 text-indigo-700 ring-indigo-200",
    off_duty: "bg-slate-100 text-slate-600 ring-slate-200",
    suspended: "bg-rose-50 text-rose-700 ring-rose-200",
    inactive: "bg-slate-100 text-slate-600 ring-slate-200",
    on_leave: "bg-amber-50 text-amber-700 ring-amber-200",
  };

  return classes[status] || "bg-slate-100 text-slate-600 ring-slate-200";
}

function getComplianceStatus(driver: DriverRecord): ComplianceStatus {
  if (driver.licence?.status) {
    return driver.licence.status;
  }

  if (!driver.licence?.expiryDate) {
    return "pending";
  }

  const expiry = new Date(driver.licence.expiryDate);

  if (Number.isNaN(expiry.getTime())) {
    return "pending";
  }

  const daysRemaining =
    (expiry.getTime() - Date.now()) / 86_400_000;

  if (daysRemaining < 0) return "expired";
  if (daysRemaining <= 30) return "expiring";

  return "compliant";
}

function getComplianceLabel(status: ComplianceStatus): string {
  const labels: Record<string, string> = {
    compliant: "Compliant",
    expiring: "Expiring soon",
    expired: "Expired",
    pending: "Pending review",
  };

  return labels[status] || status;
}

function getComplianceClass(status: ComplianceStatus): string {
  const classes: Record<string, string> = {
    compliant: "text-emerald-700 bg-emerald-50",
    expiring: "text-amber-700 bg-amber-50",
    expired: "text-rose-700 bg-rose-50",
    pending: "text-slate-600 bg-slate-100",
  };

  return classes[status] || "text-slate-600 bg-slate-100";
}

function getScoreColor(score?: number | null): string {
  if (score == null) return "text-slate-400";
  if (score >= 85) return "text-emerald-600";
  if (score >= 70) return "text-amber-600";
  return "text-rose-600";
}

function normalizeDrivers(payload: unknown): DriverRecord[] {
  if (Array.isArray(payload)) {
    return payload as DriverRecord[];
  }

  if (
    payload &&
    typeof payload === "object" &&
    "items" in payload &&
    Array.isArray((payload as { items: unknown }).items)
  ) {
    return (payload as { items: DriverRecord[] }).items;
  }

  return [];
}

function downloadCsv(drivers: DriverRecord[]) {
  const headers = [
    "Employee Number",
    "First Name",
    "Last Name",
    "Email",
    "Phone",
    "Status",
    "Department",
    "Branch",
    "Assigned Vehicle",
    "Safety Score",
    "Performance Score",
    "Completed Trips",
    "Incidents",
    "Licence Expiry",
    "Compliance Status",
  ];

  const escapeCsv = (value: unknown) => {
    const stringValue = String(value ?? "");

    return `"${stringValue.replace(/"/g, '""')}"`;
  };

  const rows = drivers.map((driver) => [
    driver.employeeNumber,
    driver.firstName,
    driver.lastName,
    driver.email,
    driver.phone,
    getStatusLabel(driver.status),
    driver.department,
    driver.branch,
    driver.assignedVehicle?.registrationNumber,
    driver.safetyScore,
    driver.performanceScore,
    driver.completedTrips,
    driver.incidentCount,
    driver.licence?.expiryDate,
    getComplianceLabel(getComplianceStatus(driver)),
  ]);

  const csv = [
    headers.map(escapeCsv).join(","),
    ...rows.map((row) => row.map(escapeCsv).join(",")),
  ].join("\n");

  const blob = new Blob([csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = `driveoptima-drivers-${new Date()
    .toISOString()
    .slice(0, 10)}.csv`;

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  URL.revokeObjectURL(url);
}

function MetricCard({
  label,
  value,
  description,
  icon: Icon,
  iconClass,
}: {
  label: string;
  value: number | string;
  description: string;
  icon: typeof Users;
  iconClass: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">
            {label}
          </p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {description}
          </p>
        </div>

        <div className={`rounded-xl p-3 ${iconClass}`}>
          <Icon size={19} />
        </div>
      </div>
    </div>
  );
}

function ScoreIndicator({
  score,
  label,
}: {
  score?: number | null | undefined;
  label: string;
}) {
  if (score == null) {
    return (
      <span className="text-xs text-slate-400">
        Not available
      </span>
    );
  }

  return (
    <div className="min-w-[88px]">
      <div className="flex items-center justify-between gap-2">
        <span className={`text-sm font-semibold ${getScoreColor(score)}`}>
          {score.toFixed(0)}
        </span>
        <span className="text-[10px] text-slate-400">
          / 100
        </span>
      </div>

      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full ${
            score >= 85
              ? "bg-emerald-500"
              : score >= 70
                ? "bg-amber-500"
                : "bg-rose-500"
          }`}
          style={{
            width: `${Math.max(0, Math.min(100, score))}%`,
          }}
          role="progressbar"
          aria-label={`${label}: ${score} out of 100`}
          aria-valuenow={score}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>
    </div>
  );
}

function DriverAvatar({
  driver,
}: {
  driver: DriverRecord;
}) {
  if (driver.avatarUrl) {
    return (
      <img
        src={driver.avatarUrl}
        alt={getDriverName(driver)}
        className="h-10 w-10 rounded-full border border-slate-200 object-cover"
        loading="lazy"
      />
    );
  }

  return (
    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-slate-100 to-slate-200 text-xs font-semibold text-slate-700">
      {getInitials(driver)}
    </div>
  );
}

function EmptyState({
  hasFilters,
  onClear,
}: {
  hasFilters: boolean;
  onClear: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-4 rounded-2xl bg-slate-100 p-4">
        <Users size={28} className="text-slate-500" />
      </div>

      <h3 className="text-base font-semibold text-slate-900">
        {hasFilters ? "No matching drivers" : "No driver records"}
      </h3>

      <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
        {hasFilters
          ? "Try adjusting your search or filters to find the driver you need."
          : "Driver records will appear here when they are available from your fleet management system."}
      </p>

      {hasFilters && (
        <button
          type="button"
          onClick={onClear}
          className="mt-5 rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}

export default function DriversListPage() {
  const navigate = useNavigate();

  const [drivers, setDrivers] = useState<DriverRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [complianceFilter, setComplianceFilter] = useState("all");
  const [departmentFilter, setDepartmentFilter] = useState("all");

  const [sortField, setSortField] =
    useState<DriverSortField>("name");
  const [sortDirection, setSortDirection] =
    useState<SortDirection>("asc");

  const [currentPage, setCurrentPage] = useState(1);
  const [showAdvancedFilters, setShowAdvancedFilters] =
    useState(false);

  const [selectedDriverIds, setSelectedDriverIds] =
    useState<string[]>([]);

  const fetchDrivers = useCallback(async (silent = false) => {
    if (silent) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    setError(null);

    try {
      const response = await fetch(DRIVERS_ENDPOINT, {
        method: "GET",
        credentials: "include",
        headers: {
          Accept: "application/json",
        },
      });

      const contentType = response.headers.get("content-type") || "";
      const payload: unknown = contentType.includes("application/json")
        ? await response.json()
        : null;

      if (!response.ok) {
        const apiError = payload as ApiEnvelope<unknown> | null;

        throw new Error(
          apiError?.message ||
            `Unable to load drivers (${response.status}).`,
        );
      }

      const envelope = payload as ApiEnvelope<unknown> | null;
      const rawData =
        envelope && "data" in envelope
          ? envelope.data
          : payload;

      setDrivers(normalizeDrivers(rawData));
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "An unexpected error occurred while loading drivers.",
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchDrivers();

    return () => {
      // The browser request is allowed to finish, but the page
      // does not create any background polling after unmount.
    };
  }, [fetchDrivers]);

  const summary = useMemo<DriverSummary>(() => {
    return {
      total: drivers.length,
      active: drivers.filter(
        (driver) => driver.status === "active",
      ).length,
      onTrip: drivers.filter(
        (driver) => driver.status === "on_trip",
      ).length,
      available: drivers.filter(
        (driver) => driver.status === "available",
      ).length,
      complianceIssues: drivers.filter((driver) => {
        const status = getComplianceStatus(driver);

        return status === "expired" || status === "expiring";
      }).length,
    };
  }, [drivers]);

  const departments = useMemo(() => {
    return Array.from(
      new Set(
        drivers
          .map((driver) => driver.department)
          .filter((department): department is string =>
            Boolean(department),
          ),
      ),
    ).sort((a, b) => a.localeCompare(b));
  }, [drivers]);

  const filteredDrivers = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    const filtered = drivers.filter((driver) => {
      const searchableFields = [
        getDriverName(driver),
        driver.employeeNumber,
        driver.email,
        driver.phone,
        driver.assignedVehicle?.registrationNumber,
        driver.assignedRoute,
        driver.department,
        driver.branch,
      ];

      const matchesSearch =
        !normalizedSearch ||
        searchableFields.some((field) =>
          field?.toLowerCase().includes(normalizedSearch),
        );

      const matchesStatus =
        statusFilter === "all" ||
        driver.status === statusFilter;

      const complianceStatus = getComplianceStatus(driver);

      const matchesCompliance =
        complianceFilter === "all" ||
        complianceStatus === complianceFilter;

      const matchesDepartment =
        departmentFilter === "all" ||
        driver.department === departmentFilter;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesCompliance &&
        matchesDepartment
      );
    });

    const direction = sortDirection === "asc" ? 1 : -1;

    return filtered.sort((a, b) => {
      let comparison = 0;

      switch (sortField) {
        case "name":
          comparison = getDriverName(a).localeCompare(
            getDriverName(b),
          );
          break;

        case "employeeNumber":
          comparison = a.employeeNumber.localeCompare(
            b.employeeNumber,
          );
          break;

        case "status":
          comparison = a.status.localeCompare(b.status);
          break;

        case "safetyScore":
          comparison =
            (a.safetyScore ?? -1) - (b.safetyScore ?? -1);
          break;

        case "performanceScore":
          comparison =
            (a.performanceScore ?? -1) -
            (b.performanceScore ?? -1);
          break;

        case "completedTrips":
          comparison =
            (a.completedTrips ?? -1) -
            (b.completedTrips ?? -1);
          break;

        case "lastActiveAt":
          comparison =
            new Date(a.lastActiveAt || 0).getTime() -
            new Date(b.lastActiveAt || 0).getTime();
          break;
      }

      return comparison * direction;
    });
  }, [
    drivers,
    search,
    statusFilter,
    complianceFilter,
    departmentFilter,
    sortField,
    sortDirection,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredDrivers.length / PAGE_SIZE),
  );

  const paginatedDrivers = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;

    return filteredDrivers.slice(start, start + PAGE_SIZE);
  }, [filteredDrivers, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
    setSelectedDriverIds([]);
  }, [
    search,
    statusFilter,
    complianceFilter,
    departmentFilter,
  ]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const hasActiveFilters =
    search.trim().length > 0 ||
    statusFilter !== "all" ||
    complianceFilter !== "all" ||
    departmentFilter !== "all";

  const allVisibleSelected =
    paginatedDrivers.length > 0 &&
    paginatedDrivers.every((driver) =>
      selectedDriverIds.includes(driver.id),
    );

  const toggleSort = (field: DriverSortField) => {
    if (sortField === field) {
      setSortDirection((current) =>
        current === "asc" ? "desc" : "asc",
      );
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const toggleDriverSelection = (driverId: string) => {
    setSelectedDriverIds((current) =>
      current.includes(driverId)
        ? current.filter((id) => id !== driverId)
        : [...current, driverId],
    );
  };

  const toggleVisibleSelection = () => {
    const visibleIds = paginatedDrivers.map(
      (driver) => driver.id,
    );

    if (allVisibleSelected) {
      setSelectedDriverIds((current) =>
        current.filter((id) => !visibleIds.includes(id)),
      );
    } else {
      setSelectedDriverIds((current) =>
        Array.from(new Set([...current, ...visibleIds])),
      );
    }
  };

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setComplianceFilter("all");
    setDepartmentFilter("all");
    setCurrentPage(1);
  };

  const handleExport = () => {
    const selectedDrivers =
      selectedDriverIds.length > 0
        ? filteredDrivers.filter((driver) =>
            selectedDriverIds.includes(driver.id),
          )
        : filteredDrivers;

    downloadCsv(selectedDrivers);
  };

  const handleOpenDriver = (driverId: string) => {
    navigate(`/drivers/${encodeURIComponent(driverId)}`);
  };

  const SortButton = ({
    field,
    children,
  }: {
    field: DriverSortField;
    children: React.ReactNode;
  }) => {
    const active = sortField === field;

    return (
      <button
        type="button"
        onClick={() => toggleSort(field)}
        className="inline-flex items-center gap-1.5 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 transition hover:text-slate-900"
      >
        {children}
        {active ? (
          sortDirection === "asc" ? (
            <ArrowUp size={12} />
          ) : (
            <ArrowDown size={12} />
          )
        ) : (
          <ArrowDownUp size={12} className="opacity-40" />
        )}
      </button>
    );
  };

  return (
    <div className="min-h-full space-y-6 pb-10">
      {/* Page heading */}
      <section className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-500">
            <Users size={14} />
            <span>Fleet management</span>
            <span className="text-slate-300">/</span>
            <span className="text-slate-700">Drivers</span>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
            Driver management
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Manage driver profiles, workforce availability, safety
            performance and regulatory compliance from one workspace.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void fetchDrivers(true)}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              size={15}
              className={isRefreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={handleExport}
            disabled={filteredDrivers.length === 0}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download size={15} />
            Export CSV
          </button>

          <button
            type="button"
            onClick={() => navigate("/drivers/new")}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
          >
            <UserPlus size={16} />
            Add driver
          </button>
        </div>
      </section>

      {/* Summary metrics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard
          label="Total drivers"
          value={summary.total}
          description="Registered driver records"
          icon={Users}
          iconClass="bg-slate-100 text-slate-700"
        />

        <MetricCard
          label="Active"
          value={summary.active}
          description="Currently active workforce"
          icon={Activity}
          iconClass="bg-emerald-50 text-emerald-600"
        />

        <MetricCard
          label="On trip"
          value={summary.onTrip}
          description="Drivers assigned to active trips"
          icon={MapPin}
          iconClass="bg-indigo-50 text-indigo-600"
        />

        <MetricCard
          label="Available"
          value={summary.available}
          description="Available for assignment"
          icon={CheckCircle2}
          iconClass="bg-sky-50 text-sky-600"
        />

        <MetricCard
          label="Compliance issues"
          value={summary.complianceIssues}
          description="Expired or soon-to-expire licences"
          icon={ShieldAlert}
          iconClass="bg-amber-50 text-amber-600"
        />
      </section>

      {/* Compliance attention banner */}
      {summary.complianceIssues > 0 && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-amber-100 p-2 text-amber-700">
              <AlertTriangle size={18} />
            </div>

            <div>
              <p className="text-sm font-semibold text-amber-950">
                Driver compliance requires attention
              </p>
              <p className="mt-1 text-xs leading-5 text-amber-800">
                {summary.complianceIssues} driver record(s) have an
                expired or soon-to-expire licence. Review the affected
                records before assigning new trips.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setComplianceFilter("expired");
              setCurrentPage(1);
            }}
            className="inline-flex shrink-0 items-center gap-2 self-start text-xs font-semibold text-amber-900 hover:underline sm:self-center"
          >
            Review expired licences
            <ArrowRight size={14} />
          </button>
        </div>
      )}

      {/* Error state */}
      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              size={18}
              className="mt-0.5 shrink-0 text-rose-600"
            />
            <div>
              <p className="text-sm font-semibold text-rose-900">
                Unable to refresh driver records
              </p>
              <p className="mt-1 text-xs text-rose-700">
                {error}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void fetchDrivers(true)}
            className="text-xs font-semibold text-rose-800 hover:underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Main directory */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-base font-semibold text-slate-950">
                Driver directory
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Search and manage registered fleet personnel.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setShowAdvancedFilters((current) => !current)
                }
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                  showAdvancedFilters
                    ? "border-slate-400 bg-slate-100 text-slate-900"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <SlidersHorizontal size={14} />
                Advanced filters
                <Filter size={12} />
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  <X size={13} />
                  Clear all
                </button>
              )}
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-3 lg:flex-row">
            <div className="relative min-w-0 flex-1">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name, employee ID, vehicle, email or route..."
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:ring-2 focus:ring-slate-100"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value)
                }
                aria-label="Filter by driver status"
                className="h-11 min-w-[145px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none focus:border-slate-400"
              >
                {STATUS_FILTERS.map((filter) => (
                  <option
                    key={filter.value}
                    value={filter.value}
                  >
                    {filter.label}
                  </option>
                ))}
              </select>

              <select
                value={complianceFilter}
                onChange={(event) =>
                  setComplianceFilter(event.target.value)
                }
                aria-label="Filter by compliance status"
                className="h-11 min-w-[155px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none focus:border-slate-400"
              >
                <option value="all">All compliance</option>
                <option value="compliant">Compliant</option>
                <option value="expiring">Expiring soon</option>
                <option value="expired">Expired</option>
                <option value="pending">Pending review</option>
              </select>
            </div>
          </div>

          {showAdvancedFilters && (
            <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label
                  htmlFor="driver-department"
                  className="mb-1.5 block text-xs font-semibold text-slate-600"
                >
                  Department
                </label>

                <select
                  id="driver-department"
                  value={departmentFilter}
                  onChange={(event) =>
                    setDepartmentFilter(event.target.value)
                  }
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-slate-400"
                >
                  <option value="all">All departments</option>
                  {departments.map((department) => (
                    <option key={department} value={department}>
                      {department}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end">
                <p className="pb-2 text-xs text-slate-500">
                  Filters apply to the driver records currently loaded
                  from the server.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Selection toolbar */}
        {selectedDriverIds.length > 0 && (
          <div className="flex flex-col justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3 sm:flex-row sm:items-center">
            <p className="text-xs font-semibold text-slate-700">
              {selectedDriverIds.length} driver(s) selected
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Download size={13} />
                Export selected
              </button>

              <button
                type="button"
                onClick={() => setSelectedDriverIds([])}
                className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-200"
              >
                Clear selection
              </button>
            </div>
          </div>
        )}

        {/* Table */}
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[1120px] border-collapse text-left">
            <thead className="border-b border-slate-100 bg-slate-50/80">
              <tr>
                <th className="w-12 px-5 py-4">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleVisibleSelection}
                    aria-label="Select all visible drivers"
                    className="h-4 w-4 rounded border-slate-300 accent-slate-900"
                  />
                </th>

                <th className="px-4 py-4">
                  <SortButton field="name">
                    Driver
                  </SortButton>
                </th>

                <th className="px-4 py-4">
                  <SortButton field="employeeNumber">
                    Employee ID
                  </SortButton>
                </th>

                <th className="px-4 py-4">
                  <SortButton field="status">
                    Status
                  </SortButton>
                </th>

                <th className="px-4 py-4">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Assigned vehicle
                  </span>
                </th>

                <th className="px-4 py-4">
                  <SortButton field="safetyScore">
                    Safety score
                  </SortButton>
                </th>

                <th className="px-4 py-4">
                  <SortButton field="performanceScore">
                    Performance
                  </SortButton>
                </th>

                <th className="px-4 py-4">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Compliance
                  </span>
                </th>

                <th className="px-4 py-4">
                  <SortButton field="lastActiveAt">
                    Last activity
                  </SortButton>
                </th>

                <th className="px-4 py-4">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Actions
                  </span>
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={10} className="px-5 py-20">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <Loader2
                        size={24}
                        className="animate-spin text-slate-500"
                      />
                      <p className="text-sm text-slate-500">
                        Loading driver records...
                      </p>
                    </div>
                  </td>
                </tr>
              ) : paginatedDrivers.length === 0 ? (
                <tr>
                  <td colSpan={10}>
                    <EmptyState
                      hasFilters={hasActiveFilters}
                      onClear={clearFilters}
                    />
                  </td>
                </tr>
              ) : (
                paginatedDrivers.map((driver) => {
                  const compliance = getComplianceStatus(driver);

                  return (
                    <tr
                      key={driver.id}
                      className={`group transition hover:bg-slate-50/80 ${
                        selectedDriverIds.includes(driver.id)
                          ? "bg-slate-50"
                          : ""
                      }`}
                    >
                      <td className="px-5 py-4">
                        <input
                          type="checkbox"
                          checked={selectedDriverIds.includes(
                            driver.id,
                          )}
                          onChange={() =>
                            toggleDriverSelection(driver.id)
                          }
                          aria-label={`Select ${getDriverName(driver)}`}
                          className="h-4 w-4 rounded border-slate-300 accent-slate-900"
                        />
                      </td>

                      <td className="px-4 py-4">
                        <button
                          type="button"
                          onClick={() => handleOpenDriver(driver.id)}
                          className="flex min-w-[205px] items-center gap-3 text-left"
                        >
                          <DriverAvatar driver={driver} />

                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold text-slate-900 transition group-hover:text-indigo-700">
                              {getDriverName(driver)}
                            </span>

                            <span className="mt-1 block truncate text-xs text-slate-500">
                              {driver.email || "No email recorded"}
                            </span>
                          </span>
                        </button>
                      </td>

                      <td className="px-4 py-4">
                        <span className="font-mono text-xs font-medium text-slate-600">
                          {driver.employeeNumber}
                        </span>
                        {driver.department && (
                          <span className="mt-1 block text-[11px] text-slate-400">
                            {driver.department}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${getStatusClass(
                            driver.status,
                          )}`}
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />
                          {getStatusLabel(driver.status)}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        {driver.assignedVehicle ? (
                          <div>
                            <p className="text-xs font-semibold text-slate-800">
                              {driver.assignedVehicle.registrationNumber}
                            </p>
                            <p className="mt-1 text-[11px] text-slate-400">
                              Assigned vehicle
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Unassigned
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-4">
                        <ScoreIndicator
                          score={driver.safetyScore}
                          label="Safety score"
                        />
                      </td>

                      <td className="px-4 py-4">
                        <ScoreIndicator
                          score={driver.performanceScore}
                          label="Performance score"
                        />
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex flex-col items-start gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[10px] font-semibold ${getComplianceClass(
                              compliance,
                            )}`}
                          >
                            {compliance === "compliant" ? (
                              <ShieldCheck size={12} />
                            ) : (
                              <AlertTriangle size={12} />
                            )}
                            {getComplianceLabel(compliance)}
                          </span>

                          {driver.licence?.expiryDate && (
                            <span className="text-[10px] text-slate-400">
                              Expires {formatDate(driver.licence.expiryDate)}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <span className="text-xs text-slate-600">
                          {formatRelativeDate(driver.lastActiveAt)}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              handleOpenDriver(driver.id)
                            }
                            title="View driver profile"
                            aria-label={`View ${getDriverName(driver)}`}
                            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Eye size={15} />
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              navigate(
                                `/drivers/${encodeURIComponent(driver.id)}`,
                              )
                            }
                            title="Open driver details"
                            aria-label={`Open details for ${getDriverName(driver)}`}
                            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                          >
                            <ArrowRight size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!isLoading && filteredDrivers.length > 0 && (
          <div className="flex flex-col justify-between gap-4 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
            <p className="text-xs text-slate-500">
              Showing{" "}
              <span className="font-semibold text-slate-800">
                {(currentPage - 1) * PAGE_SIZE + 1}
              </span>
              {" "}to{" "}
              <span className="font-semibold text-slate-800">
                {Math.min(
                  currentPage * PAGE_SIZE,
                  filteredDrivers.length,
                )}
              </span>
              {" "}of{" "}
              <span className="font-semibold text-slate-800">
                {filteredDrivers.length}
              </span>
              {" "}drivers
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setCurrentPage((page) => Math.max(1, page - 1))
                }
                disabled={currentPage === 1}
                aria-label="Previous page"
                className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={15} />
              </button>

              {Array.from(
                { length: totalPages },
                (_, index) => index + 1,
              )
                .filter(
                  (page) =>
                    page === 1 ||
                    page === totalPages ||
                    Math.abs(page - currentPage) <= 1,
                )
                .map((page, index, visiblePages) => (
                  <span key={page} className="contents">
                    {index > 0 &&
                      page - (visiblePages[index - 1] ?? page) > 1 && (
                        <span className="px-1 text-xs text-slate-400">
                          ...
                        </span>
                      )}

                    <button
                      type="button"
                      onClick={() => setCurrentPage(page)}
                      aria-current={
                        currentPage === page ? "page" : undefined
                      }
                      className={`h-9 min-w-9 rounded-lg px-3 text-xs font-semibold transition ${
                        currentPage === page
                          ? "bg-slate-950 text-white"
                          : "text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {page}
                    </button>
                  </span>
                ))}

              <button
                type="button"
                onClick={() =>
                  setCurrentPage((page) =>
                    Math.min(totalPages, page + 1),
                  )
                }
                disabled={currentPage === totalPages}
                aria-label="Next page"
                className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Operational guidance */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
              <Gauge size={18} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Driver performance
              </h3>
              <p className="text-xs text-slate-500">
                Performance insights
              </p>
            </div>
          </div>

          <p className="mt-3 text-xs leading-5 text-slate-500">
            Open an individual driver profile to review score history,
            driving behaviour, completed trips and coaching actions.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
              <Award size={18} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Recognition and coaching
              </h3>
              <p className="text-xs text-slate-500">
                Workforce development
              </p>
            </div>
          </div>

          <p className="mt-3 text-xs leading-5 text-slate-500">
            Use verified performance trends and documented coaching
            outcomes to support fair, consistent driver development.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-amber-50 p-2.5 text-amber-600">
              <FileCheck2 size={18} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Compliance management
              </h3>
              <p className="text-xs text-slate-500">
                Licence and certification oversight
              </p>
            </div>
          </div>

          <p className="mt-3 text-xs leading-5 text-slate-500">
            Monitor licence expiry and required certifications. Actual
            assignment restrictions must be enforced by the backend.
          </p>
        </div>
      </section>
    </div>
  );
}
