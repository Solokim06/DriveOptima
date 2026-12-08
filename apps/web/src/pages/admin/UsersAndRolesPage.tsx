import { useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowDownUp,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  Filter,
  KeyRound,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  ShieldAlert,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
  X,
} from "lucide-react";

export type AdminUserStatus =
  | "active"
  | "invited"
  | "suspended"
  | "locked"
  | "deactivated";

export type AdminRole =
  | "platform_owner"
  | "platform_admin"
  | "security_admin"
  | "organization_admin"
  | "fleet_manager"
  | "dispatcher"
  | "analyst"
  | "driver"
  | "finance"
  | "support"
  | "custom";

export interface AdminUserRecord {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  avatarUrl?: string;
  organizationId: string;
  organizationName: string;
  role: AdminRole;
  customRoleName?: string;
  status: AdminUserStatus;
  emailVerified: boolean;
  mfaEnabled: boolean;
  lastLoginAt?: string;
  createdAt: string;
  invitedAt?: string;
  department?: string;
  region?: string;
}

export interface AdminRoleRecord {
  id: string;
  name: string;
  description: string;
  permissionsCount: number;
  assignedUsers: number;
  isSystemRole: boolean;
  isPrivileged: boolean;
}

export interface UsersAndRolesFilters {
  search?: string;
  status?: AdminUserStatus | "all";
  role?: AdminRole | "all";
  organizationId?: string;
  mfa?: "all" | "enabled" | "disabled";
}

export interface UsersAndRolesPageProps {
  users?: AdminUserRecord[];
  roles?: AdminRoleRecord[];
  totalUsers?: number;
  isLoading?: boolean;
  error?: string | null;
  canInvite?: boolean;
  canManageUsers?: boolean;
  canManageRoles?: boolean;
  canExport?: boolean;
  onInvite?: () => void;
  onEditUser?: (user: AdminUserRecord) => void;
  onViewUser?: (user: AdminUserRecord) => void;
  onChangeRole?: (
    user: AdminUserRecord,
    role: AdminRole,
  ) => Promise<void> | void;
  onChangeStatus?: (
    user: AdminUserRecord,
    status: AdminUserStatus,
  ) => Promise<void> | void;
  onResetMfa?: (
    user: AdminUserRecord,
  ) => Promise<void> | void;
  onCreateRole?: () => void;
  onManageRole?: (role: AdminRoleRecord) => void;
  onFiltersChange?: (
    filters: UsersAndRolesFilters,
  ) => void;
  onRefresh?: () => Promise<void> | void;
  onExport?: (
    filters: UsersAndRolesFilters,
  ) => Promise<Blob | string | void>;
  onPageChange?: (
    page: number,
    pageSize: number,
  ) => void;
  pageSize?: number;
}

const STATUS_LABELS: Record<
  AdminUserStatus,
  string
> = {
  active: "Active",
  invited: "Invited",
  suspended: "Suspended",
  locked: "Locked",
  deactivated: "Deactivated",
};

const ROLE_LABELS: Record<AdminRole, string> = {
  platform_owner: "Platform owner",
  platform_admin: "Platform administrator",
  security_admin: "Security administrator",
  organization_admin: "Organization administrator",
  fleet_manager: "Fleet manager",
  dispatcher: "Dispatcher",
  analyst: "Analyst",
  driver: "Driver",
  finance: "Finance",
  support: "Support",
  custom: "Custom role",
};

const PAGE_SIZES = [10, 25, 50, 100];

function formatDate(value?: string): string {
  if (!value) return "Never";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function initials(user: AdminUserRecord): string {
  return `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
}

function StatusBadge({
  status,
}: {
  status: AdminUserStatus;
}) {
  const Icon = {
    active: CheckCircle2,
    invited: Clock3,
    suspended: ShieldAlert,
    locked: ShieldAlert,
    deactivated: X,
  }[status];

  return (
    <span className={`admin-user-status admin-user-status-${status}`}>
      <Icon size={13} />
      {STATUS_LABELS[status]}
    </span>
  );
}

function RoleBadge({
  role,
  customRoleName,
}: {
  role: AdminRole;
  customRoleName?: string;
}) {
  const privileged = [
    "platform_owner",
    "platform_admin",
    "security_admin",
    "organization_admin",
  ].includes(role);

  return (
    <span className={`admin-user-role ${privileged ? "admin-user-role-privileged" : ""}`}>
      {privileged ? <Shield size={13} /> : <UserCog size={13} />}
      {role === "custom"
        ? customRoleName || ROLE_LABELS.custom
        : ROLE_LABELS[role]}
    </span>
  );
}

function UserAvatar({
  user,
}: {
  user: AdminUserRecord;
}) {
  return user.avatarUrl ? (
    <img
      className="admin-user-avatar"
      src={user.avatarUrl}
      alt=""
      loading="lazy"
    />
  ) : (
    <span className="admin-user-avatar admin-user-avatar-fallback">
      {initials(user)}
    </span>
  );
}

function Metric({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string;
  value: number | string;
  detail: string;
  icon: typeof Users;
}) {
  return (
    <article className="admin-user-metric">
      <div>
        <span>{label}</span>
        <span className="admin-user-metric-icon">
          <Icon size={19} />
        </span>
      </div>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  );
}

function csvEscape(value: unknown): string {
  const raw =
    value === null || value === undefined
      ? ""
      : String(value);

  const safe = /^[\s]*[=+\-@]/.test(raw)
    ? `'${raw}`
    : raw;

  return `"${safe.replace(/"/g, '""')}"`;
}

function downloadCsv(users: AdminUserRecord[]) {
  const headers = [
    "user_id",
    "first_name",
    "last_name",
    "email",
    "organization",
    "role",
    "status",
    "email_verified",
    "mfa_enabled",
    "department",
    "region",
    "created_at",
    "last_login_at",
  ];

  const rows = users.map((user) => [
    user.id,
    user.firstName,
    user.lastName,
    user.email,
    user.organizationName,
    user.role === "custom"
      ? user.customRoleName || "Custom"
      : ROLE_LABELS[user.role],
    user.status,
    user.emailVerified,
    user.mfaEnabled,
    user.department,
    user.region,
    user.createdAt,
    user.lastLoginAt,
  ]);

  const csv = [
    headers.map(csvEscape).join(","),
    ...rows.map((row) =>
      row.map(csvEscape).join(","),
    ),
  ].join("\r\n");

  const blob = new Blob(["\uFEFF", csv], {
    type: "text/csv;charset=utf-8",
  });

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = `driveoptima-users-${new Date()
    .toISOString()
    .slice(0, 10)}.csv`;

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function UsersAndRolesPage({
  users = [],
  roles = [],
  totalUsers,
  isLoading = false,
  error = null,
  canInvite = false,
  canManageUsers = false,
  canManageRoles = false,
  canExport = false,
  onInvite,
  onEditUser,
  onViewUser,
  onChangeRole,
  onChangeStatus,
  onResetMfa,
  onCreateRole,
  onManageRole,
  onFiltersChange,
  onRefresh,
  onExport,
  onPageChange,
  pageSize: initialPageSize = 25,
}: UsersAndRolesPageProps) {
  const [activeTab, setActiveTab] =
    useState<"users" | "roles">("users");

  const [search, setSearch] = useState("");
  const [status, setStatus] =
    useState<AdminUserStatus | "all">("all");
  const [role, setRole] =
    useState<AdminRole | "all">("all");
  const [organizationId, setOrganizationId] =
    useState("all");
  const [mfa, setMfa] =
    useState<"all" | "enabled" | "disabled">("all");

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] =
    useState(initialPageSize);

  const [selectedUser, setSelectedUser] =
    useState<AdminUserRecord | null>(null);

  const [actionUser, setActionUser] =
    useState<AdminUserRecord | null>(null);

  const [pendingAction, setPendingAction] =
    useState<string | null>(null);

  const [feedback, setFeedback] =
    useState<string | null>(null);

  const [refreshing, setRefreshing] =
    useState(false);

  const [exporting, setExporting] =
    useState(false);

  const filters = useMemo<UsersAndRolesFilters>(
    () => ({
      search: search.trim() || undefined,
      status,
      role,
      organizationId:
        organizationId === "all"
          ? undefined
          : organizationId,
      mfa,
    }),
    [search, status, role, organizationId, mfa],
  );

  const organizations = useMemo(
    () =>
      Array.from(
        new Map(
          users.map((user) => [
            user.organizationId,
            user.organizationName,
          ]),
        ),
      ).map(([id, name]) => ({ id, name })),
    [users],
  );

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return users.filter((user) => {
      const matchesSearch =
        !query ||
        [
          user.firstName,
          user.lastName,
          user.email,
          user.organizationName,
          user.department,
          user.id,
        ]
          .filter(Boolean)
          .some((value) =>
            String(value).toLowerCase().includes(query),
          );

      const matchesStatus =
        status === "all" || user.status === status;

      const matchesRole =
        role === "all" || user.role === role;

      const matchesOrganization =
        organizationId === "all" ||
        user.organizationId === organizationId;

      const matchesMfa =
        mfa === "all" ||
        (mfa === "enabled" && user.mfaEnabled) ||
        (mfa === "disabled" && !user.mfaEnabled);

      return (
        matchesSearch &&
        matchesStatus &&
        matchesRole &&
        matchesOrganization &&
        matchesMfa
      );
    });
  }, [
    users,
    search,
    status,
    role,
    organizationId,
    mfa,
  ]);

  const activeCount = users.filter(
    (user) => user.status === "active",
  ).length;

  const invitedCount = users.filter(
    (user) => user.status === "invited",
  ).length;

  const mfaCount = users.filter(
    (user) => user.mfaEnabled,
  ).length;

  const privilegedCount = users.filter((user) =>
    [
      "platform_owner",
      "platform_admin",
      "security_admin",
      "organization_admin",
    ].includes(user.role),
  ).length;

  const resolvedTotal =
    totalUsers ?? filteredUsers.length;

  const totalPages = Math.max(
    1,
    Math.ceil(resolvedTotal / pageSize),
  );

  const startIndex =
    resolvedTotal === 0
      ? 0
      : (page - 1) * pageSize + 1;

  const endIndex = Math.min(
    page * pageSize,
    resolvedTotal,
  );

  const clearFilters = () => {
    setSearch("");
    setStatus("all");
    setRole("all");
    setOrganizationId("all");
    setMfa("all");
    setPage(1);
  };

  const changePage = (nextPage: number) => {
    const bounded = Math.max(
      1,
      Math.min(totalPages, nextPage),
    );

    setPage(bounded);
    onPageChange?.(bounded, pageSize);
  };

  const changePageSize = (nextSize: number) => {
    setPageSize(nextSize);
    setPage(1);
    onPageChange?.(1, nextSize);
  };

  const handleRefresh = async () => {
    if (!onRefresh) return;

    setRefreshing(true);
    setFeedback(null);

    try {
      await onRefresh();
    } catch (refreshError) {
      setFeedback(
        refreshError instanceof Error
          ? refreshError.message
          : "Unable to refresh user records.",
      );
    } finally {
      setRefreshing(false);
    }
  };

  const handleExport = async () => {
    if (!canExport || exporting) return;

    setExporting(true);
    setFeedback(null);

    try {
      if (onExport) {
        const result = await onExport(filters);

        if (result instanceof Blob) {
          const url = URL.createObjectURL(result);
          const anchor = document.createElement("a");

          anchor.href = url;
          anchor.download = "driveoptima-users.csv";
          document.body.appendChild(anchor);
          anchor.click();
          anchor.remove();

          window.setTimeout(
            () => URL.revokeObjectURL(url),
            1000,
          );
        } else if (typeof result === "string") {
          const blob = new Blob([result], {
            type: "text/csv;charset=utf-8",
          });
          const url = URL.createObjectURL(blob);
          const anchor = document.createElement("a");

          anchor.href = url;
          anchor.download = "driveoptima-users.csv";
          anchor.click();

          window.setTimeout(
            () => URL.revokeObjectURL(url),
            1000,
          );
        } else {
          setFeedback(
            "Export request submitted.",
          );
        }
      } else {
        downloadCsv(filteredUsers);
      }
    } catch (exportError) {
      setFeedback(
        exportError instanceof Error
          ? exportError.message
          : "Unable to export users.",
      );
    } finally {
      setExporting(false);
    }
  };

  const runUserAction = async (
    action: string,
  ) => {
    if (!actionUser || pendingAction) return;

    setPendingAction(action);
    setFeedback(null);

    try {
      if (action === "activate" && onChangeStatus) {
        await onChangeStatus(actionUser, "active");
      } else if (
        action === "suspend" &&
        onChangeStatus
      ) {
        await onChangeStatus(actionUser, "suspended");
      } else if (
        action === "deactivate" &&
        onChangeStatus
      ) {
        await onChangeStatus(actionUser, "deactivated");
      } else if (
        action === "reset-mfa" &&
        onResetMfa
      ) {
        await onResetMfa(actionUser);
      }

      setFeedback(
        `${action} request submitted for ${actionUser.email}.`,
      );
      setActionUser(null);
    } catch (actionError) {
      setFeedback(
        actionError instanceof Error
          ? actionError.message
          : "The requested user action failed.",
      );
    } finally {
      setPendingAction(null);
    }
  };

  return (
    <div className="admin-page users-roles-page">
      <header className="admin-page-header">
        <div>
          <div className="admin-breadcrumb">
            <span>Administration</span>
            <ChevronRight size={14} />
            <span>Users and roles</span>
          </div>

          <h1>Users and roles</h1>

          <p>
            Govern platform identities, access roles,
            account security and organization membership.
          </p>
        </div>

        <div className="admin-user-page-actions">
          <button
            type="button"
            className="org-secondary-button"
            onClick={() => void handleRefresh()}
            disabled={!onRefresh || refreshing || isLoading}
          >
            <RefreshCw
              size={16}
              className={refreshing ? "org-spin" : undefined}
            />
            Refresh
          </button>

          <button
            type="button"
            className="org-secondary-button"
            onClick={() => void handleExport()}
            disabled={!canExport || exporting || activeTab !== "users"}
          >
            <Download size={16} />
            Export
          </button>

          {activeTab === "users" ? (
            <button
              type="button"
              className="org-primary-button"
              onClick={onInvite}
              disabled={!canInvite || !onInvite}
            >
              <UserPlus size={17} />
              Invite user
            </button>
          ) : (
            <button
              type="button"
              className="org-primary-button"
              onClick={onCreateRole}
              disabled={!canManageRoles || !onCreateRole}
            >
              <Plus size={17} />
              Create role
            </button>
          )}
        </div>
      </header>

      {feedback && (
        <div className="org-feedback" role="status">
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
        <div className="org-error-banner" role="alert">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      <section className="admin-user-metrics-grid">
        <Metric
          label="Total users"
          value={(totalUsers ?? users.length).toLocaleString()}
          detail="Platform directory"
          icon={Users}
        />

        <Metric
          label="Active accounts"
          value={activeCount.toLocaleString()}
          detail="Enabled user accounts"
          icon={UserCheck}
        />

        <Metric
          label="Pending invitations"
          value={invitedCount.toLocaleString()}
          detail="Awaiting account activation"
          icon={UserPlus}
        />

        <Metric
          label="MFA enabled"
          value={`${users.length ? Math.round((mfaCount / users.length) * 100) : 0}%`}
          detail={`${mfaCount} of ${users.length} loaded accounts`}
          icon={KeyRound}
        />

        <Metric
          label="Privileged accounts"
          value={privilegedCount.toLocaleString()}
          detail="Elevated administrative roles"
          icon={ShieldAlert}
        />
      </section>

      <section className="admin-user-security-summary">
        <div>
          <span className="admin-user-security-icon">
            <ShieldCheck size={19} />
          </span>
          <span>
            <strong>Access governance</strong>
            <small>
              Role assignments should follow least privilege.
            </small>
          </span>
        </div>

        <div className="admin-user-security-stat">
          <strong>{roles.length}</strong>
          <small>Available roles</small>
        </div>

        <div className="admin-user-security-stat">
          <strong>
            {users.filter((user) => !user.emailVerified).length}
          </strong>
          <small>Unverified email addresses</small>
        </div>
      </section>

      <section className="admin-user-directory-panel">
        <div className="admin-user-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "users"}
            className={activeTab === "users" ? "active" : ""}
            onClick={() => setActiveTab("users")}
          >
            <Users size={16} />
            Users
            <span>{resolvedTotal}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "roles"}
            className={activeTab === "roles" ? "active" : ""}
            onClick={() => setActiveTab("roles")}
          >
            <Shield size={16} />
            Roles and permissions
            <span>{roles.length}</span>
          </button>
        </div>

        {activeTab === "users" ? (
          <>
            <div className="admin-user-directory-heading">
              <div>
                <h2>User directory</h2>
                <p>
                  Search accounts and inspect access assignments.
                </p>
              </div>
            </div>

            <div className="admin-user-filters">
              <label
                className="org-search-field"
                htmlFor="admin-user-search"
              >
                <Search size={17} />
                <input
                  id="admin-user-search"
                  type="search"
                  value={search}
                  placeholder="Search name, email or organization..."
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                  >
                    <X size={15} />
                  </button>
                )}
              </label>

              <label
                className="org-select-field"
                htmlFor="admin-user-status"
              >
                <Filter size={15} />
                <select
                  id="admin-user-status"
                  value={status}
                  onChange={(event) =>
                    setStatus(
                      event.target.value as AdminUserStatus | "all",
                    )
                  }
                >
                  <option value="all">All statuses</option>
                  {Object.entries(STATUS_LABELS).map(
                    ([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ),
                  )}
                </select>
              </label>

              <label
                className="org-select-field"
                htmlFor="admin-user-role"
              >
                <select
                  id="admin-user-role"
                  value={role}
                  onChange={(event) =>
                    setRole(event.target.value as AdminRole | "all")
                  }
                >
                  <option value="all">All roles</option>
                  {Object.entries(ROLE_LABELS).map(
                    ([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ),
                  )}
                </select>
              </label>

              <label
                className="org-select-field"
                htmlFor="admin-user-organization"
              >
                <select
                  id="admin-user-organization"
                  value={organizationId}
                  onChange={(event) =>
                    setOrganizationId(event.target.value)
                  }
                >
                  <option value="all">All organizations</option>
                  {organizations.map((organization) => (
                    <option
                      key={organization.id}
                      value={organization.id}
                    >
                      {organization.name}
                    </option>
                  ))}
                </select>
              </label>

              <label
                className="org-select-field"
                htmlFor="admin-user-mfa"
              >
                <select
                  id="admin-user-mfa"
                  value={mfa}
                  onChange={(event) =>
                    setMfa(
                      event.target.value as
                        | "all"
                        | "enabled"
                        | "disabled",
                    )
                  }
                >
                  <option value="all">All MFA states</option>
                  <option value="enabled">MFA enabled</option>
                  <option value="disabled">MFA disabled</option>
                </select>
              </label>

              <button
                type="button"
                className="org-reset-button"
                onClick={clearFilters}
                disabled={
                  !search &&
                  status === "all" &&
                  role === "all" &&
                  organizationId === "all" &&
                  mfa === "all"
                }
              >
                Reset
              </button>
            </div>

            {isLoading ? (
              <div className="org-loading-state">
                <span className="org-loading-spinner" />
                <strong>Loading user directory</strong>
                <p>Retrieving authorized user records.</p>
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="org-empty-state">
                <span><Users size={28} /></span>
                <h3>No users found</h3>
                <p>
                  No user accounts match the current search
                  and filters.
                </p>
                <button
                  type="button"
                  className="org-secondary-button"
                  onClick={clearFilters}
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="org-table-scroll">
                <table className="admin-users-table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Organization</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th>Security</th>
                      <th>Last login</th>
                      <th>
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredUsers.map((user) => (
                      <tr key={user.id}>
                        <td>
                          <div className="admin-user-identity">
                            <UserAvatar user={user} />
                            <span>
                              <strong>
                                {user.firstName} {user.lastName}
                              </strong>
                              <small>{user.email}</small>
                            </span>
                          </div>
                        </td>

                        <td>
                          <div className="admin-user-organization">
                            <strong>{user.organizationName}</strong>
                            <small>
                              {user.department || "No department"}
                            </small>
                          </div>
                        </td>

                        <td>
                          <RoleBadge
                            role={user.role}
                            customRoleName={user.customRoleName}
                          />
                        </td>

                        <td>
                          <StatusBadge status={user.status} />
                        </td>

                        <td>
                          <div className="admin-user-security-cell">
                            <span
                              className={
                                user.emailVerified
                                  ? "security-good"
                                  : "security-warning"
                              }
                            >
                              <CheckCircle2 size={13} />
                              Email
                            </span>

                            <span
                              className={
                                user.mfaEnabled
                                  ? "security-good"
                                  : "security-warning"
                              }
                            >
                              <KeyRound size={13} />
                              MFA
                            </span>
                          </div>
                        </td>

                        <td>
                          <span className="admin-user-last-login">
                            {formatDate(user.lastLoginAt)}
                          </span>
                        </td>

                        <td>
                          <div className="org-row-actions">
                            <button
                              type="button"
                              title="View user"
                              aria-label={`View ${user.email}`}
                              onClick={() => {
                                if (onViewUser) {
                                  onViewUser(user);
                                } else {
                                  setSelectedUser(user);
                                }
                              }}
                            >
                              <UserCog size={16} />
                            </button>

                            {canManageUsers && (
                              <button
                                type="button"
                                title="User actions"
                                aria-label={`Actions for ${user.email}`}
                                onClick={() => setActionUser(user)}
                              >
                                <MoreHorizontal size={17} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <footer className="org-pagination-footer">
              <span>
                Showing {startIndex.toLocaleString()}–
                {endIndex.toLocaleString()} of{" "}
                {resolvedTotal.toLocaleString()} users
              </span>

              <div className="org-pagination-controls">
                <label>
                  Rows
                  <select
                    value={pageSize}
                    onChange={(event) =>
                      changePageSize(Number(event.target.value))
                    }
                  >
                    {PAGE_SIZES.map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="button"
                  aria-label="Previous page"
                  disabled={page <= 1}
                  onClick={() => changePage(page - 1)}
                >
                  <ChevronLeft size={17} />
                </button>

                <span>{page} / {totalPages}</span>

                <button
                  type="button"
                  aria-label="Next page"
                  disabled={page >= totalPages}
                  onClick={() => changePage(page + 1)}
                >
                  <ChevronRight size={17} />
                </button>
              </div>
            </footer>
          </>
        ) : (
          <div className="admin-roles-section">
            <div className="admin-user-directory-heading">
              <div>
                <h2>Role directory</h2>
                <p>
                  Review role definitions and assigned access.
                </p>
              </div>
            </div>

            {roles.length === 0 ? (
              <div className="org-empty-state">
                <span><Shield size={28} /></span>
                <h3>No role definitions available</h3>
                <p>
                  Role definitions will appear when provided
                  by the access-control service.
                </p>
              </div>
            ) : (
              <div className="admin-role-grid">
                {roles.map((item) => (
                  <article
                    className="admin-role-card"
                    key={item.id}
                  >
                    <header>
                      <span className="admin-role-card-icon">
                        <Shield size={19} />
                      </span>

                      <span
                        className={
                          item.isSystemRole
                            ? "admin-role-system"
                            : "admin-role-custom"
                        }
                      >
                        {item.isSystemRole ? "System role" : "Custom role"}
                      </span>
                    </header>

                    <h3>{item.name}</h3>
                    <p>{item.description}</p>

                    <div className="admin-role-stats">
                      <span>
                        <strong>{item.permissionsCount}</strong>
                        Permissions
                      </span>

                      <span>
                        <strong>{item.assignedUsers}</strong>
                        Assigned users
                      </span>
                    </div>

                    {item.isPrivileged && (
                      <div className="admin-role-warning">
                        <ShieldAlert size={14} />
                        Elevated privileges
                      </div>
                    )}

                    <button
                      type="button"
                      className="admin-role-manage"
                      disabled={
                        !canManageRoles || !onManageRole
                      }
                      onClick={() => onManageRole?.(item)}
                    >
                      Review role
                      <ArrowRight size={15} />
                    </button>
                  </article>
                ))}
              </div>
            )}

            <div className="admin-role-governance-note">
              <ShieldCheck size={18} />
              <div>
                <strong>Role-based access control</strong>
                <p>
                  Treat role definitions as policy. Enforce
                  permissions in backend services on every
                  protected operation, and audit privilege
                  changes with actor, target, reason and timestamp.
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      {selectedUser && (
        <div
          className="org-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedUser(null);
            }
          }}
        >
          <section
            className="org-detail-modal admin-user-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-user-detail-title"
          >
            <header className="org-modal-header">
              <div>
                <span>IDENTITY PROFILE</span>
                <h2 id="admin-user-detail-title">
                  User details
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close user details"
                onClick={() => setSelectedUser(null)}
              >
                <X size={20} />
              </button>
            </header>

            <div className="org-modal-body">
              <div className="admin-user-detail-identity">
                <UserAvatar user={selectedUser} />
                <div>
                  <h3>
                    {selectedUser.firstName} {selectedUser.lastName}
                  </h3>
                  <p>{selectedUser.email}</p>
                  <StatusBadge status={selectedUser.status} />
                </div>
              </div>

              <section className="org-detail-section">
                <h3>Account information</h3>
                <dl className="org-detail-grid">
                  <div>
                    <dt>User ID</dt>
                    <dd>{selectedUser.id}</dd>
                  </div>
                  <div>
                    <dt>Organization</dt>
                    <dd>{selectedUser.organizationName}</dd>
                  </div>
                  <div>
                    <dt>Role</dt>
                    <dd>
                      {selectedUser.role === "custom"
                        ? selectedUser.customRoleName || "Custom"
                        : ROLE_LABELS[selectedUser.role]}
                    </dd>
                  </div>
                  <div>
                    <dt>Department</dt>
                    <dd>{selectedUser.department || "Not specified"}</dd>
                  </div>
                  <div>
                    <dt>Region</dt>
                    <dd>{selectedUser.region || "Not specified"}</dd>
                  </div>
                  <div>
                    <dt>Created</dt>
                    <dd>{formatDate(selectedUser.createdAt)}</dd>
                  </div>
                  <div>
                    <dt>Last login</dt>
                    <dd>{formatDate(selectedUser.lastLoginAt)}</dd>
                  </div>
                  <div>
                    <dt>Invitation sent</dt>
                    <dd>{formatDate(selectedUser.invitedAt)}</dd>
                  </div>
                </dl>
              </section>

              <section className="org-detail-section">
                <h3>Security posture</h3>
                <div className="admin-user-detail-security">
                  <span>
                    {selectedUser.emailVerified
                      ? <CheckCircle2 size={16} />
                      : <AlertCircle size={16} />}
                    Email{" "}
                    {selectedUser.emailVerified
                      ? "verified"
                      : "not verified"}
                  </span>
                  <span>
                    {selectedUser.mfaEnabled
                      ? <CheckCircle2 size={16} />
                      : <ShieldAlert size={16} />}
                    MFA{" "}
                    {selectedUser.mfaEnabled
                      ? "enabled"
                      : "not enabled"}
                  </span>
                </div>
              </section>
            </div>

            <footer className="org-modal-footer">
              <span>
                <ShieldCheck size={14} />
                Identity data
              </span>
              <div>
                <button
                  type="button"
                  className="org-secondary-button"
                  onClick={() => setSelectedUser(null)}
                >
                  Close
                </button>
                {canManageUsers && onEditUser && (
                  <button
                    type="button"
                    className="org-primary-button"
                    onClick={() => onEditUser(selectedUser)}
                  >
                    Edit user
                  </button>
                )}
              </div>
            </footer>
          </section>
        </div>
      )}

      {actionUser && (
        <div
          className="org-action-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !pendingAction
            ) {
              setActionUser(null);
            }
          }}
        >
          <section
            className="org-action-menu"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-user-actions-title"
          >
            <header>
              <div>
                <span>ACCOUNT ADMINISTRATION</span>
                <h3 id="admin-user-actions-title">
                  {actionUser.firstName} {actionUser.lastName}
                </h3>
                <p>{actionUser.email}</p>
              </div>

              <button
                type="button"
                aria-label="Close user actions"
                disabled={Boolean(pendingAction)}
                onClick={() => setActionUser(null)}
              >
                <X size={18} />
              </button>
            </header>

            <div className="org-action-options">
              {onEditUser && (
                <button
                  type="button"
                  disabled={Boolean(pendingAction)}
                  onClick={() => {
                    const target = actionUser;
                    setActionUser(null);
                    onEditUser(target);
                  }}
                >
                  <UserCog size={17} />
                  Edit account
                  <ArrowRight size={15} />
                </button>
              )}

              {onChangeStatus &&
                actionUser.status !== "active" && (
                  <button
                    type="button"
                    disabled={Boolean(pendingAction)}
                    onClick={() => void runUserAction("activate")}
                  >
                    <UserCheck size={17} />
                    Activate account
                    <ArrowRight size={15} />
                  </button>
                )}

              {onChangeStatus &&
                actionUser.status !== "suspended" && (
                  <button
                    type="button"
                    className="org-action-danger"
                    disabled={Boolean(pendingAction)}
                    onClick={() => void runUserAction("suspend")}
                  >
                    <ShieldAlert size={17} />
                    Suspend account
                    <ArrowRight size={15} />
                  </button>
                )}

              {onChangeStatus &&
                actionUser.status !== "deactivated" && (
                  <button
                    type="button"
                    className="org-action-danger"
                    disabled={Boolean(pendingAction)}
                    onClick={() => void runUserAction("deactivate")}
                  >
                    <X size={17} />
                    Deactivate account
                    <ArrowRight size={15} />
                  </button>
                )}

              {onResetMfa && actionUser.mfaEnabled && (
                <button
                  type="button"
                  className="org-action-danger"
                  disabled={Boolean(pendingAction)}
                  onClick={() => void runUserAction("reset-mfa")}
                >
                  <KeyRound size={17} />
                  Reset MFA enrollment
                  <ArrowRight size={15} />
                </button>
              )}
            </div>

            {pendingAction && (
              <p className="org-action-pending">
                <RefreshCw size={15} className="org-spin" />
                Processing {pendingAction}...
              </p>
            )}

            <footer>
              <span>
                <ShieldCheck size={14} />
                Sensitive actions are audited by the server.
              </span>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
}
