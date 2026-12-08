import {
  Component,
  type ErrorInfo,
  type FormEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  BarChart3,
  Bell,
  Boxes,
  BriefcaseBusiness,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Command,
  CreditCard,
  Gauge,
  Globe2,
  LayoutDashboard,
  LifeBuoy,
  Map,
  Menu,
  MessageSquareText,
  Package,
  Search,
  ShieldCheck,
  Truck,
  UserRound,
  Users,
  Wrench,
  X,
  Zap,
} from "lucide-react";

import { useAuth } from "../hooks/useAuth";
import { usePermissions } from "../hooks/usePermissions";
import { useSettings } from "../hooks/useSettings";
import { useHotkeys } from "../hooks/useHotkeys";
import "./AppShell.css";

import AssistantDrawerButton from
  "../components/shell/AssistantDrawerButton";

import NotificationsBellButton from
  "../components/shell/NotificationsBellButton";

import SettingsIconButton from
  "../components/shell/SettingsIconButton";

import type {
  AppNotification,
} from "../components/shell/NotificationsBellButton";

type IconComponent = typeof LayoutDashboard;

interface NavigationItem {
  id: string;
  label: string;
  description?: string;
  path: string;
  icon: IconComponent;
  permission?: string;
  exact?: boolean;
  badge?: string;
  disabled?: boolean;
}

interface NavigationGroup {
  id: string;
  label: string;
  items: NavigationItem[];
  defaultExpanded?: boolean;
}

interface WorkspaceContext {
  name: string;
  plan?: string;
  tenantName?: string;
  region?: string;
}

interface AppShellProps {
  children?: ReactNode;
  workspace?: WorkspaceContext;
  onSearch?: ((query: string) => void) | undefined;
  onAssistantSubmit?: (
    prompt: string,
  ) => Promise<void>;
  notifications?: AppNotification[];
  unreadNotifications?: number;
  notificationsLoading?: boolean;
  notificationsError?: string | null | undefined;
  onMarkNotificationRead?: (
    id: string,
  ) => Promise<void>;
  onMarkAllNotificationsRead?: (() => Promise<void> | undefined) | undefined;
  onViewAllNotifications?: () => void | undefined;
  onNavigateNotification?: (
    notification: AppNotification,
  ) => void;
  onSignOut?: () => Promise<void> | undefined;
  onThemeChange?: (
    theme: "light" | "dark" | "system",
  ) => void;
}

const NAVIGATION_GROUPS: NavigationGroup[] = [
  {
    id: "workspace",
    label: "Workspace",
    defaultExpanded: true,
    items: [
      {
        id: "overview",
        label: "Overview",
        description: "Your operational command center",
        path: "/dashboard",
        icon: LayoutDashboard,
        exact: true,
      },
      {
        id: "live-operations",
        label: "Live operations",
        description: "Monitor active fleet operations",
        path: "/operations",
        icon: Activity,
        permission: "operations.read",
        badge: "Coming soon",
        disabled: true,
      },
      {
        id: "global-map",
        label: "Global map",
        description: "Geospatial fleet visibility",
        path: "/map",
        icon: Map,
        permission: "fleet.locations.read",
        badge: "Coming soon",
        disabled: true,
      },
    ],
  },
  {
    id: "fleet",
    label: "Fleet management",
    defaultExpanded: true,
    items: [
      {
        id: "vehicles",
        label: "Vehicles",
        description: "Fleet assets and availability",
        path: "/fleet/vehicles",
        icon: Truck,
        permission: "fleet.vehicles.read",
        badge: "Coming soon",
        disabled: true,
      },
      {
        id: "drivers",
        label: "Drivers",
        description: "Workforce and driver records",
        path: "/fleet/drivers",
        icon: Users,
        permission: "drivers.read",
      },
      {
        id: "assets",
        label: "Assets",
        description: "Equipment and asset inventory",
        path: "/fleet/assets",
        icon: Boxes,
        permission: "fleet.assets.read",
        badge: "Coming soon",
        disabled: true,
      },
      {
        id: "maintenance",
        label: "Maintenance",
        description: "Service schedules and work orders",
        path: "/maintenance",
        icon: Wrench,
        permission: "maintenance.read",
        badge: "Coming soon",
        disabled: true,
      },
      {
        id: "biometric-verification",
        label: "Biometric verification",
        description: "Driver identity and verification",
        path: "/biometrics/verification",
        icon: ShieldCheck,
      },
      {
        id: "biometric-logs",
        label: "Biometric logs",
        description: "Verification history and records",
        path: "/biometrics/logs",
        icon: Activity,
      },
    ],
  },
  {
    id: "logistics",
    label: "Logistics & mobility",
    defaultExpanded: true,
    items: [
      {
        id: "shipments",
        label: "Shipments",
        description: "Shipment lifecycle management",
        path: "/logistics/shipments",
        icon: Package,
        permission: "logistics.shipments.read",
        badge: "Coming soon",
        disabled: true,
      },
      {
        id: "routes",
        label: "Routes & optimization",
        description: "Routing and dispatch planning",
        path: "/routing",
        icon: ArrowLeftRight,
        permission: "routing.read",
      },
      {
        id: "dispatch",
        label: "Dispatch",
        description: "Assignments and dispatch control",
        path: "/dispatch",
        icon: Gauge,
        permission: "dispatch.read",
        badge: "Coming soon",
        disabled: true,
      },
    ],
  },
  {
    id: "intelligence",
    label: "Intelligence",
    defaultExpanded: false,
    items: [
      {
        id: "analytics",
        label: "Analytics",
        description: "Fleet performance and reporting",
        path: "/analytics",
        icon: BarChart3,
        permission: "analytics.read",
      },
      {
        id: "safety",
        label: "Safety & compliance",
        description: "Risk, incidents and compliance",
        path: "/safety",
        icon: ShieldCheck,
        permission: "safety.read",
        badge: "Coming soon",
        disabled: true,
      },
      {
        id: "telematics",
        label: "Telematics",
        description: "Sensors and connected devices",
        path: "/telematics",
        icon: Zap,
        permission: "telematics.read",
        badge: "Coming soon",
        disabled: true,
      },
    ],
  },
  {
    id: "business",
    label: "Business management",
    defaultExpanded: false,
    items: [
      {
        id: "finance",
        label: "Finance",
        description: "Costs, billing and transactions",
        path: "/finance",
        icon: CreditCard,
        permission: "finance.read",
        badge: "Coming soon",
        disabled: true,
      },
      {
        id: "organizations",
        label: "Organizations",
        description: "Tenants and business entities",
        path: "/organizations",
        icon: Building2,
        permission: "tenancy.organizations.read",
      },
      {
        id: "users",
        label: "User management",
        description: "Accounts, roles and permissions",
        path: "/admin/users",
        icon: UserRound,
        permission: "identity.users.read",
      },
    ],
  },
];

const SECONDARY_NAVIGATION: NavigationItem[] = [
  {
    id: "assistant",
    label: "AI Assistant",
    description: "Your operational intelligence assistant",
    path: "/assistant",
    icon: MessageSquareText,
  },
  {
    id: "notifications",
    label: "Notifications",
    description: "Alerts and workspace activity",
    path: "/notifications",
    icon: Bell,
  },
  {
    id: "integrations",
    label: "Integrations",
    description: "Connected services and applications",
    path: "/integrations",
    icon: Globe2,
    permission: "integrations.read",
    badge: "Coming soon",
    disabled: true,
  },
  {
    id: "audit-logs",
    label: "Audit logs",
    description: "Security and activity history",
    path: "/admin/audit-logs",
    icon: ShieldCheck,
  },
  {
    id: "api-keys",
    label: "API keys & webhooks",
    description: "Developer access and integrations",
    path: "/admin/api-keys",
    icon: Globe2,
  },
  {
    id: "help",
    label: "Help & support",
    description: "Guides and assistance",
    path: "/help",
    icon: LifeBuoy,
    badge: "Coming soon",
    disabled: true,
  },
];

const DEFAULT_WORKSPACE: WorkspaceContext = {
  name: "DriveOptima Workspace",
  plan: "Enterprise",
  tenantName: "Current organization",
  region: "Global",
};

function isNavigationItemActive(
  pathname: string,
  item: NavigationItem,
): boolean {
  if (item.exact) {
    return pathname === item.path;
  }

  return (
    pathname === item.path ||
    pathname.startsWith(`${item.path}/`)
  );
}

function getBreadcrumbs(
  pathname: string,
): Array<{
  label: string;
  path: string;
}> {
  const segments = pathname
    .split("/")
    .filter(Boolean);

  const breadcrumbs = [
    {
      label: "Workspace",
      path: "/dashboard",
    },
  ];

  let currentPath = "";

  for (const segment of segments) {
    currentPath += `/${segment}`;

    const label = segment
      .replace(/[-_]/g, " ")
      .replace(/\b\w/g, (letter) =>
        letter.toUpperCase(),
      );

    breadcrumbs.push({
      label,
      path: currentPath,
    });
  }

  return breadcrumbs;
}

class ContentErrorBoundary extends Component<
  {
    children: ReactNode;
  },
  {
    hasError: boolean;
    error: Error | undefined;
  }
> {
  override state: {
    hasError: boolean;
    error: Error | undefined;
  } = {
    hasError: false,
    error: undefined,
  };

  static getDerivedStateFromError(
    error: Error,
  ) {
    return {
      hasError: true,
      error,
    };
  }

  override componentDidCatch(
    error: Error,
    errorInfo: ErrorInfo,
  ) {
    // Connect this boundary to the centralized
    // observability service when available.
    console.error(
      "Application content rendering failed.",
      error,
      errorInfo,
    );
  }

  override render() {
    if (this.state.hasError) {
      return (
        <section
          role="alert"
          className="app-content-error"
        >
          <AlertTriangle
            size={28}
            aria-hidden="true"
          />

          <h2>
            This page encountered a problem
          </h2>

          <p>
            Your workspace is still available.
            Try reloading this section.
          </p>

          <button
            type="button"
            onClick={() =>
              this.setState({
                hasError: false,
                error: undefined,
              })
            }
          >
            Reload section
          </button>
        </section>
      );
    }

    return this.props.children;
  }
}

function NavigationLink({
  item,
  collapsed,
  onNavigate,
}: {
  item: NavigationItem;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;

  const linkContents = (
    <>
      <Icon
        size={19}
        strokeWidth={1.8}
        aria-hidden="true"
      />

      {!collapsed && (
        <>
          <span className="app-nav-link-label">
            {item.label}
          </span>

          {item.badge && (
            <span
              className="app-nav-badge"
              title={item.disabled ? "This module is planned but not available yet." : undefined}
            >
              {item.badge}
            </span>
          )}
        </>
      )}
    </>
  );

  if (item.disabled) {
    return (
      <div
        className={[
          "app-nav-link",
          "is-disabled",
          collapsed ? "is-collapsed" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        title={
          collapsed
            ? `${item.label} — Coming soon`
            : `${item.label} — Coming soon`
        }
        aria-disabled="true"
      >
        {linkContents}
      </div>
    );
  }

  return (
    <NavLink
      to={item.path}
      {...(item.exact !== undefined ? { end: item.exact } : {})}
      {...(onNavigate ? { onClick: onNavigate } : {})}
      {...(collapsed ? { title: item.label } : {})}
      className={({ isActive }) =>
        [
          "app-nav-link",
          isActive ? "is-active" : "",
          collapsed ? "is-collapsed" : "",
        ]
          .filter(Boolean)
          .join(" ")
      }
      {...(collapsed ? { "aria-label": item.label } : {})}
    >
      {linkContents}
    </NavLink>
  );
}

function Sidebar({
  collapsed,
  mobileOpen,
  onCollapse,
  onMobileClose,
  workspace,
}: {
  collapsed: boolean;
  mobileOpen: boolean;
  onCollapse: () => void;
  onMobileClose: () => void;
  workspace: WorkspaceContext;
}) {
  const { can, isLoading } = usePermissions();
  const location = useLocation();

  const [expandedGroups, setExpandedGroups] =
    useState<string[]>(() =>
      NAVIGATION_GROUPS
        .filter((group) => group.defaultExpanded)
        .map((group) => group.id),
    );

  useEffect(() => {
    const activeGroup = NAVIGATION_GROUPS.find(
      (group) =>
        group.items.some(
          (item) =>
            !item.disabled &&
            isNavigationItemActive(location.pathname, item),
        ),
    );

    if (activeGroup) {
      setExpandedGroups((current) =>
        current.includes(activeGroup.id)
          ? current
          : [...current, activeGroup.id],
      );
    }
  }, [location.pathname]);

  const toggleGroup = (groupId: string) => {
    setExpandedGroups((current) =>
      current.includes(groupId)
        ? current.filter((id) => id !== groupId)
        : [...current, groupId],
    );
  };

  const renderGroup = (
    group: NavigationGroup,
  ) => {
    const visibleItems = group.items.filter(
      (item) =>
        !item.permission ||
        isLoading ||
        can(item.permission),
    );

    if (visibleItems.length === 0) {
      return null;
    }

    const expanded =
      expandedGroups.includes(group.id);

    return (
      <section
        className="app-nav-group"
        key={group.id}
      >
        {!collapsed && (
          <button
            type="button"
            className="app-nav-group-heading"
            aria-expanded={expanded}
            onClick={() =>
              toggleGroup(group.id)
            }
          >
            <span>{group.label}</span>

            <ChevronDown
              size={15}
              className={
                expanded
                  ? "app-nav-chevron"
                  : "app-nav-chevron is-closed"
              }
              aria-hidden="true"
            />
          </button>
        )}

        {(expanded || collapsed) && (
          <div className="app-nav-group-items">
            {visibleItems.map((item) => (
              <NavigationLink
                key={item.id}
                item={item}
                collapsed={collapsed}
              />
            ))}
          </div>
        )}
      </section>
    );
  };

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          className="app-sidebar-backdrop"
          aria-label="Close navigation"
          onClick={onMobileClose}
        />
      )}

      <aside
        className={[
          "app-sidebar",
          collapsed ? "is-collapsed" : "",
          mobileOpen ? "is-mobile-open" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        aria-label="Main navigation"
      >
        <div className="app-sidebar-brand">
          <Link
            to="/dashboard"
            className="app-brand-link"
            onClick={onMobileClose}
            aria-label="DriveOptima home"
          >
            <img
              src="/driveoptima-logo-source.png"
              alt=""
              className="app-brand-logo"
              onError={(event) => {
                event.currentTarget.style.display =
                  "none";
              }}
            />

            {!collapsed && (
              <span className="app-brand-name">
                Drive<span>Optima</span>
                <small>GLOBAL MOBILITY</small>
              </span>
            )}
          </Link>

          <button
            type="button"
            className="app-sidebar-mobile-close"
            onClick={onMobileClose}
            aria-label="Close navigation"
          >
            <X size={19} />
          </button>
        </div>

        <div className="app-workspace-switcher">
          <div className="app-workspace-icon">
            <Building2 size={18} />
          </div>

          {!collapsed && (
            <div className="app-workspace-details">
              <span>{workspace.name}</span>
              <small>
                {workspace.tenantName}
              </small>
            </div>
          )}

          {!collapsed && (
            <ChevronDown
              size={15}
              aria-hidden="true"
            />
          )}
        </div>

        <nav className="app-sidebar-navigation">
          <div className="app-nav-section">
            {!collapsed && (
              <span className="app-nav-overline">
                PLATFORM
              </span>
            )}

            {NAVIGATION_GROUPS.map(renderGroup)}
          </div>

          <div className="app-nav-section app-nav-secondary">
            {!collapsed && (
              <span className="app-nav-overline">
                RESOURCES
              </span>
            )}

            {SECONDARY_NAVIGATION
              .filter(
                (item) =>
                  !item.permission ||
                  isLoading ||
                  can(item.permission),
              )
              .map((item) => (
                <NavigationLink
                  key={item.id}
                  item={item}
                  collapsed={collapsed}
                  onNavigate={onMobileClose}
                />
              ))}
          </div>
        </nav>

        <div className="app-sidebar-footer">
          {!collapsed && (
            <div className="app-plan-card">
              <div className="app-plan-icon">
                <BriefcaseBusiness size={17} />
              </div>

              <div>
                <strong>
                  {workspace.plan ?? "Workspace"}
                </strong>

                <span>
                  Enterprise workspace
                </span>
              </div>
            </div>
          )}

          <button
            type="button"
            className="app-sidebar-collapse"
            onClick={onCollapse}
            aria-label={
              collapsed
                ? "Expand navigation"
                : "Collapse navigation"
            }
          >
            {collapsed ? (
              <ChevronRight size={18} />
            ) : (
              <ChevronLeft size={18} />
            )}

            {!collapsed && (
              <span>Collapse sidebar</span>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}

function Topbar({
  workspace,
  onSearch,
  onMobileMenu,
  onAssistantSubmit,
  notifications,
  notificationsLoading,
  notificationsError,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onViewAllNotifications,
  onSignOut,
  onThemeChange,
}: {
  workspace: WorkspaceContext;
  onSearch?: (query: string) => void | undefined;
  onMobileMenu: () => void;
  onAssistantSubmit?: (
    prompt: string,
  ) => Promise<void>;
  notifications: AppNotification[];
  unreadNotifications: number;
  notificationsLoading: boolean;
  notificationsError?: string | null;
  onMarkNotificationRead?: (
    id: string,
  ) => Promise<void>;
  onMarkAllNotificationsRead?: () => Promise<void> | undefined;
  onViewAllNotifications?: () => void;
  onNavigateNotification?: (
    notification: AppNotification,
  ) => void;
  onSignOut?: () => Promise<void>;
  onThemeChange?: (
    theme: "light" | "dark" | "system",
  ) => void;
}) {
  const location = useLocation();

  const [searchQuery, setSearchQuery] =
    useState("");

  const [searchOpen, setSearchOpen] =
    useState(false);

  const breadcrumbs = useMemo(
    () => getBreadcrumbs(location.pathname),
    [location.pathname],
  );

  const submitSearch = (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    const query = searchQuery.trim();

    if (!query) {
      return;
    }

    onSearch?.(query);

    setSearchOpen(false);
  };

  useHotkeys(
    "Mod+K",
    () => setSearchOpen(true),
  );

  useHotkeys(
    "Escape",
    () => setSearchOpen(false),
    {
      enabled: searchOpen,
    },
  );

  return (
    <header className="app-topbar">
      <div className="app-topbar-leading">
        <button
          type="button"
          className="app-mobile-menu-button"
          onClick={onMobileMenu}
          aria-label="Open navigation"
        >
          <Menu size={21} />
        </button>

        <div className="app-breadcrumbs">
          {breadcrumbs.map(
            (breadcrumb, index) => {
              const isLast =
                index === breadcrumbs.length - 1;

              return (
                <span
                  className="app-breadcrumb-item"
                  key={breadcrumb.path}
                >
                  {index > 0 && (
                    <ChevronRight
                      size={14}
                      aria-hidden="true"
                    />
                  )}

                  {isLast ? (
                    <span
                      aria-current="page"
                      className="app-breadcrumb-current"
                    >
                      {breadcrumb.label}
                    </span>
                  ) : (
                    <Link to={breadcrumb.path}>
                      {breadcrumb.label}
                    </Link>
                  )}
                </span>
              );
            },
          )}
        </div>
      </div>

      <div className="app-topbar-actions">
        <form
          className={[
            "app-global-search",
            searchOpen ? "is-open" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          onSubmit={submitSearch}
          role="search"
        >
          <Search
            size={17}
            aria-hidden="true"
          />

          <input
            aria-label="Search DriveOptima"
            placeholder="Search anything..."
            value={searchQuery}
            onChange={(event) =>
              setSearchQuery(event.target.value)
            }
            onFocus={() => setSearchOpen(true)}
          />

          <button
            type="button"
            className="app-search-shortcut"
            onClick={() =>
              setSearchOpen(!searchOpen)
            }
            aria-label="Toggle search"
          >
            <Command size={12} />
            <span>K</span>
          </button>
        </form>

        <span
          className="app-topbar-divider"
          aria-hidden="true"
        />

        <AssistantDrawerButton
          {...(onAssistantSubmit
            ? { onSubmitPrompt: onAssistantSubmit }
            : {})}
        />

        <NotificationsBellButton
          notifications={notifications}
          isLoading={notificationsLoading}
          {...(notificationsError !== undefined ? { error: notificationsError } : {})}
          {...(onMarkNotificationRead !== undefined ? { onMarkAsRead: onMarkNotificationRead } : {})}
          {...(onMarkAllNotificationsRead !== undefined ? { onMarkAllAsRead: onMarkAllNotificationsRead } : {})}
          {...(onViewAllNotifications !== undefined ? { onViewAll: onViewAllNotifications } : {})}

        />

        <SettingsIconButton
          {...(onSignOut ? { onSignOut } : {})}
          {...(onThemeChange ? { onThemeChange } : {})}
        />

        <div
          className="app-topbar-region"
          title={workspace.region}
        >
          <Globe2 size={15} />
          <span>
            {workspace.region ?? "Global"}
          </span>
        </div>
      </div>
    </header>
  );
}

export default function AppShell({
  children,
  workspace = DEFAULT_WORKSPACE,
  onSearch,
  onAssistantSubmit,
  notifications = [],
  unreadNotifications = 0,
  notificationsLoading = false,
  notificationsError,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onViewAllNotifications,
  onNavigateNotification,
  onSignOut,
  onThemeChange,
}: AppShellProps) {
  const navigate = useNavigate();

  const {
    user,
    logout,
    isDevPreview,
  } = useAuth({ allowDevPreview: true });

  const {
    settings,
  } = useSettings();

  const [sidebarCollapsed, setSidebarCollapsed] =
    useState(false);

  const [mobileNavigationOpen, setMobileNavigationOpen] =
    useState(false);

  const closeMobileNavigation =
    useCallback(() => {
      setMobileNavigationOpen(false);
    }, []);

  useEffect(() => {
    document.body.classList.toggle(
      "app-navigation-open",
      mobileNavigationOpen,
    );

    return () => {
      document.body.classList.remove(
        "app-navigation-open",
      );
    };
  }, [mobileNavigationOpen]);

  useHotkeys(
    "Escape",
    closeMobileNavigation,
    {
      enabled: mobileNavigationOpen,
    },
  );

  const handleSignOut = async () => {
    if (isDevPreview) {
      navigate("/login", { replace: true });
      return;
    }

    if (onSignOut) {
      await onSignOut();
    } else {
      await logout();
    }

    navigate("/login", {
      replace: true,
    });
  };

  const handleThemeChange = (
    theme: "light" | "dark" | "system",
  ) => {
    onThemeChange?.(theme);

    if (!onThemeChange) {
      document.documentElement.dataset['theme'] =
        theme;
    }
  };

  const currentWorkspace = useMemo(
    () => ({
      ...workspace,
      name:
        workspace.name ||
        "DriveOptima Workspace",
    }),
    [workspace],
  );

  return (
    <div className="app-shell">
      <Sidebar
        collapsed={sidebarCollapsed}
        mobileOpen={mobileNavigationOpen}
        onCollapse={() =>
          setSidebarCollapsed((value) => !value)
        }
        onMobileClose={closeMobileNavigation}
        workspace={currentWorkspace}
      />

      <div
        className={[
          "app-shell-main",
          sidebarCollapsed
            ? "sidebar-is-collapsed"
            : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <Topbar
          workspace={currentWorkspace}
          {...(onSearch ? { onSearch } : {})}
          onMobileMenu={() =>
            setMobileNavigationOpen(true)
          }
          {...(onAssistantSubmit !== undefined ? { onAssistantSubmit: onAssistantSubmit } : {})}
          notifications={notifications}
          unreadNotifications={
            unreadNotifications
          }
          notificationsLoading={
            notificationsLoading
          }
          notificationsError={notificationsError ?? null}
          {...(onMarkNotificationRead ? { onMarkNotificationRead: onMarkNotificationRead } : {})}
          {...(onMarkAllNotificationsRead !== undefined
            ? {
                onMarkAllNotificationsRead: async () => {
                  await onMarkAllNotificationsRead();
                },
              }
            : {})}
          {...(onViewAllNotifications ? { onViewAllNotifications: onViewAllNotifications } : {})}
          {...(onNavigateNotification ? { onNavigateNotification: onNavigateNotification } : {})}
          onSignOut={handleSignOut}
          onThemeChange={handleThemeChange}
        />

        {isDevPreview && (
          <div
            className="dev-preview-banner"
            role="status"
          >
            <div className="dev-preview-banner__message">
              <strong>DEVELOPMENT PREVIEW</strong>
              <span>
                Local preview identity only. Backend-protected
                actions are not authenticated and may not save.
              </span>
            </div>
            <button
              type="button"
              className="dev-preview-banner__exit"
              onClick={handleSignOut}
            >
              Exit preview
            </button>
          </div>
        )}

        <main
          className="app-main-content"
          id="main-content"
          tabIndex={-1}
        >
          <ContentErrorBoundary>
            {children ?? <Outlet />}
          </ContentErrorBoundary>
        </main>

        <footer className="app-shell-footer">
          <span>
            © {new Date().getFullYear()} DriveOptima Global
          </span>

          <span className="app-footer-separator">
            •
          </span>

          <span>
            {currentWorkspace.name}
          </span>

          <span className="app-footer-spacer" />

          <span>
            {settings?.locale ?? "en"}
          </span>

          <span className="app-footer-separator">
            •
          </span>

          <span>
            {user?.displayName ||
              `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim() ||
              "Authenticated workspace"}
          </span>

          <Link to="/help">
            <LifeBuoy size={14} />
            Support
          </Link>
        </footer>
      </div>
    </div>
  );
}
