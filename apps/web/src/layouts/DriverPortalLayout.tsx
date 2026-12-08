import {
  type ReactNode,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  Activity,
  AlertTriangle,
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Clock3,
  FileText,
  Fuel,
  Gauge,
  Home,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  Navigation,
  Settings,
  ShieldCheck,
  Truck,
  UserCircle,
  X,
} from "lucide-react";
import {
  Link,
  NavLink,
  useLocation,
  useNavigate,
} from "react-router-dom";

export type DriverOperationalStatus =
  | "available"
  | "on-duty"
  | "on-break"
  | "off-duty"
  | "suspended";

export interface DriverPortalUser {
  id: string;
  firstName: string;
  lastName: string;
  email?: string;
  avatarUrl?: string;
  employeeNumber?: string;
  operationalStatus?: DriverOperationalStatus;
}

export interface DriverPortalLayoutProps {
  children: ReactNode;
  user?: DriverPortalUser | null;
  unreadNotificationCount?: number;
  activeVehicleLabel?: string;
  isLoading?: boolean;
  onSignOut?: () => void | Promise<void>;
  onStatusChange?: (
    status: DriverOperationalStatus,
  ) => void | Promise<void>;
  onOpenNotifications?: () => void;
  onOpenMessages?: () => void;
  onOpenEmergency?: () => void;
  onNavigate?: (path: string) => void;
}

interface DriverNavigationItem {
  label: string;
  path: string;
  icon: typeof Home;
  exact?: boolean;
  badge?: string;
}

const DRIVER_NAVIGATION: DriverNavigationItem[] = [
  {
    label: "My dashboard",
    path: "/driver",
    icon: Home,
    exact: true,
  },
  {
    label: "My assignments",
    path: "/driver/assignments",
    icon: ClipboardList,
  },
  {
    label: "My trips",
    path: "/driver/trips",
    icon: Navigation,
  },
  {
    label: "My schedule",
    path: "/driver/schedule",
    icon: CalendarDays,
  },
  {
    label: "Vehicle inspection",
    path: "/driver/vehicle-inspection",
    icon: Truck,
  },
  {
    label: "Fuel and expenses",
    path: "/driver/expenses",
    icon: Fuel,
  },
  {
    label: "Safety and compliance",
    path: "/driver/safety",
    icon: ShieldCheck,
  },
  {
    label: "My documents",
    path: "/driver/documents",
    icon: FileText,
  },
];

const STATUS_CONFIGURATION: Record<
  DriverOperationalStatus,
  {
    label: string;
    description: string;
    icon: typeof Activity;
  }
> = {
  available: {
    label: "Available",
    description:
      "Available for new assignments",
    icon: CheckCircle2,
  },
  "on-duty": {
    label: "On duty",
    description:
      "Currently working",
    icon: Activity,
  },
  "on-break": {
    label: "On break",
    description:
      "Currently on a break",
    icon: Clock3,
  },
  "off-duty": {
    label: "Off duty",
    description:
      "Not currently working",
    icon: Clock3,
  },
  suspended: {
    label: "Restricted",
    description:
      "Contact your fleet supervisor",
    icon: AlertTriangle,
  },
};

function getInitials(
  firstName: string,
  lastName: string,
): string {
  return `${firstName.trim().charAt(0)}${lastName
    .trim()
    .charAt(0)}`.toUpperCase();
}

function DriverAvatar({
  user,
  size = "medium",
}: {
  user: DriverPortalUser;
  size?: "small" | "medium" | "large";
}) {
  const [imageFailed, setImageFailed] =
    useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [user.avatarUrl]);

  const initials = getInitials(
    user.firstName,
    user.lastName,
  );

  return (
    <span
      className={`driver-avatar driver-avatar-${size}`}
      aria-label={`${user.firstName} ${user.lastName}`}
    >
      {user.avatarUrl && !imageFailed ? (
        <img
          src={user.avatarUrl}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <span aria-hidden="true">
          {initials || "DR"}
        </span>
      )}
    </span>
  );
}

function DriverBrand() {
  return (
    <Link
      to="/driver"
      className="driver-brand"
      aria-label="DriveOptima driver portal"
    >
      <span className="driver-brand-mark">
        <img
          src="/driveoptima-logo-source.png"
          alt=""
          onError={(event) => {
            event.currentTarget.style.display =
              "none";
          }}
        />

        <span aria-hidden="true">D</span>
      </span>

      <span className="driver-brand-text">
        DriveOptima
        <small>DRIVER PORTAL</small>
      </span>
    </Link>
  );
}

function DriverStatusControl({
  status,
  disabled,
  onChange,
}: {
  status: DriverOperationalStatus;
  disabled: boolean;
  onChange?: (
    status: DriverOperationalStatus,
  ) => void | Promise<void>;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const configuration =
    STATUS_CONFIGURATION[status];

  const StatusIcon = configuration.icon;

  const availableStatuses:
    DriverOperationalStatus[] = [
      "available",
      "on-duty",
      "on-break",
      "off-duty",
    ];

  return (
    <div className="driver-status-control">
      <button
        type="button"
        className={`driver-status-trigger driver-status-${status}`}
        onClick={() => setIsOpen((current) => !current)}
        disabled={disabled || !onChange}
        aria-expanded={isOpen}
        aria-haspopup="menu"
      >
        <StatusIcon
          size={16}
          aria-hidden="true"
        />

        <span>
          {configuration.label}
        </span>

        <ChevronDown
          size={14}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <>
          <button
            type="button"
            className="driver-menu-dismiss"
            aria-label="Close status menu"
            onClick={() => setIsOpen(false)}
          />

          <div
            className="driver-status-menu"
            role="menu"
            aria-label="Change operational status"
          >
            {availableStatuses.map(
              (nextStatus) => {
                const option =
                  STATUS_CONFIGURATION[nextStatus];

                const Icon = option.icon;

                return (
                  <button
                    type="button"
                    role="menuitem"
                    key={nextStatus}
                    disabled={
                      disabled ||
                      nextStatus === status
                    }
                    onClick={() => {
                      setIsOpen(false);
                      void onChange?.(nextStatus);
                    }}
                  >
                    <Icon
                      size={16}
                      aria-hidden="true"
                    />

                    <span>
                      <strong>
                        {option.label}
                      </strong>

                      <small>
                        {option.description}
                      </small>
                    </span>

                    {nextStatus === status && (
                      <CheckCircle2
                        size={15}
                        aria-label="Current status"
                      />
                    )}
                  </button>
                );
              },
            )}
          </div>
        </>
      )}
    </div>
  );
}

function DriverSidebar({
  currentPath,
  user,
  activeVehicleLabel,
  onNavigate,
  onSignOut,
}: {
  currentPath: string;
  user: DriverPortalUser;
  activeVehicleLabel?: string;
  onNavigate?: (path: string) => void;
  onSignOut?: () => void | Promise<void>;
}) {
  return (
    <aside className="driver-sidebar">
      <div className="driver-sidebar-brand">
        <DriverBrand />
      </div>

      <div className="driver-sidebar-profile">
        <DriverAvatar
          user={user}
          size="large"
        />

        <div className="driver-profile-information">
          <strong>
            {user.firstName} {user.lastName}
          </strong>

          <span>
            {user.employeeNumber
              ? `ID: ${user.employeeNumber}`
              : "Driver account"}
          </span>
        </div>
      </div>

      <div className="driver-sidebar-section-label">
        DRIVER WORKSPACE
      </div>

      <nav
        className="driver-navigation"
        aria-label="Driver navigation"
      >
        {DRIVER_NAVIGATION.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.exact}
              className={({ isActive }) =>
                `driver-navigation-link ${
                  isActive ? "active" : ""
                }`
              }
              aria-current={
                item.exact &&
                currentPath === item.path
                  ? "page"
                  : undefined
              }
              onClick={() => onNavigate?.(item.path)}
            >
              <Icon
                size={18}
                aria-hidden="true"
              />

              <span>{item.label}</span>

              {item.badge && (
                <span className="driver-navigation-badge">
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="driver-sidebar-divider" />

      <div className="driver-sidebar-section-label">
        ACCOUNT
      </div>

      <nav
        className="driver-navigation"
        aria-label="Account navigation"
      >
        <NavLink
          to="/driver/messages"
          className={({ isActive }) =>
            `driver-navigation-link ${
              isActive ? "active" : ""
            }`
          }
          onClick={() =>
            onNavigate?.("/driver/messages")
          }
        >
          <MessageSquare size={18} />
          <span>Messages</span>
        </NavLink>

        <NavLink
          to="/driver/profile"
          className={({ isActive }) =>
            `driver-navigation-link ${
              isActive ? "active" : ""
            }`
          }
          onClick={() =>
            onNavigate?.("/driver/profile")
          }
        >
          <UserCircle size={18} />
          <span>My profile</span>
        </NavLink>

        <NavLink
          to="/driver/settings"
          className={({ isActive }) =>
            `driver-navigation-link ${
              isActive ? "active" : ""
            }`
          }
          onClick={() =>
            onNavigate?.("/driver/settings")
          }
        >
          <Settings size={18} />
          <span>Settings</span>
        </NavLink>
      </nav>

      {activeVehicleLabel && (
        <div className="driver-assigned-vehicle">
          <div className="driver-assigned-vehicle-icon">
            <Truck size={19} />
          </div>

          <div>
            <small>ASSIGNED VEHICLE</small>
            <strong>{activeVehicleLabel}</strong>
          </div>
        </div>
      )}

      <div className="driver-sidebar-bottom">
        <div className="driver-sidebar-security">
          <ShieldCheck size={17} />

          <span>
            Account access is managed by your
            organization.
          </span>
        </div>

        <button
          type="button"
          className="driver-signout-button"
          onClick={() => void onSignOut?.()}
        >
          <LogOut size={17} />
          Sign out
        </button>
      </div>
    </aside>
  );
}

function DriverTopbar({
  user,
  unreadNotificationCount,
  status,
  onStatusChange,
  onOpenNotifications,
  onOpenMessages,
  onOpenEmergency,
}: {
  user: DriverPortalUser;
  unreadNotificationCount: number;
  status: DriverOperationalStatus;
  onStatusChange?: (
    status: DriverOperationalStatus,
  ) => void | Promise<void>;
  onOpenNotifications?: () => void;
  onOpenMessages?: () => void;
  onOpenEmergency?: () => void;
}) {
  const location = useLocation();

  const pageTitle = useMemo(() => {
    const exactMatch =
      DRIVER_NAVIGATION.find(
        (item) => item.path === location.pathname,
      );

    if (exactMatch) {
      return exactMatch.label;
    }

    if (
      location.pathname.startsWith(
        "/driver/messages",
      )
    ) {
      return "Messages";
    }

    if (
      location.pathname.startsWith(
        "/driver/profile",
      )
    ) {
      return "My profile";
    }

    if (
      location.pathname.startsWith(
        "/driver/settings",
      )
    ) {
      return "Settings";
    }

    return "Driver workspace";
  }, [location.pathname]);

  return (
    <header className="driver-topbar">
      <div className="driver-topbar-heading">
        <span>DRIVER WORKSPACE</span>
        <h1>{pageTitle}</h1>
      </div>

      <div className="driver-topbar-actions">
        <DriverStatusControl
          status={status}
          onChange={onStatusChange}
          disabled={status === "suspended"}
        />

        <button
          type="button"
          className="driver-icon-button"
          onClick={onOpenMessages}
          aria-label="Open messages"
        >
          <MessageSquare size={19} />
        </button>

        <button
          type="button"
          className="driver-icon-button driver-notification-button"
          onClick={onOpenNotifications}
          aria-label={`Notifications, ${unreadNotificationCount} unread`}
        >
          <Bell size={19} />

          {unreadNotificationCount > 0 && (
            <span className="driver-notification-count">
              {unreadNotificationCount > 99
                ? "99+"
                : unreadNotificationCount}
            </span>
          )}
        </button>

        <button
          type="button"
          className="driver-emergency-button"
          onClick={onOpenEmergency}
        >
          <AlertTriangle size={16} />
          Emergency
        </button>

        <div className="driver-topbar-user">
          <DriverAvatar
            user={user}
            size="small"
          />

          <div>
            <strong>
              {user.firstName}
            </strong>

            <small>Driver</small>
          </div>
        </div>
      </div>
    </header>
  );
}

function DriverMobileNavigation({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  if (!isOpen) {
    return null;
  }

  return (
    <div className="driver-mobile-navigation">
      <button
        type="button"
        className="driver-mobile-dismiss"
        aria-label="Close navigation"
        onClick={onClose}
      />

      <div className="driver-mobile-navigation-panel">
        <div className="driver-mobile-navigation-header">
          <DriverBrand />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>

        <nav aria-label="Mobile driver navigation">
          {DRIVER_NAVIGATION.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.exact}
                onClick={onClose}
              >
                <Icon size={18} />
                {item.label}
              </NavLink>
            );
          })}

          <NavLink
            to="/driver/messages"
            onClick={onClose}
          >
            <MessageSquare size={18} />
            Messages
          </NavLink>

          <NavLink
            to="/driver/profile"
            onClick={onClose}
          >
            <UserCircle size={18} />
            My profile
          </NavLink>

          <NavLink
            to="/driver/settings"
            onClick={onClose}
          >
            <Settings size={18} />
            Settings
          </NavLink>
        </nav>
      </div>
    </div>
  );
}

function DriverLoadingState() {
  return (
    <div
      className="driver-loading-state"
      role="status"
      aria-live="polite"
    >
      <span className="driver-loading-spinner" />
      <p>Loading your driver workspace...</p>
    </div>
  );
}

export default function DriverPortalLayout({
  children,
  user,
  unreadNotificationCount = 0,
  activeVehicleLabel,
  isLoading = false,
  onSignOut,
  onStatusChange,
  onOpenNotifications,
  onOpenMessages,
  onOpenEmergency,
  onNavigate,
}: DriverPortalLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileNavigationOpen, setMobileNavigationOpen] =
    useState(false);

  const fallbackUser: DriverPortalUser = {
    id: "current-driver",
    firstName: "Driver",
    lastName: "",
    operationalStatus: "off-duty",
  };

  const currentUser = user ?? fallbackUser;

  const status =
    currentUser.operationalStatus ?? "off-duty";

  const handleNavigate = (path: string) => {
    onNavigate?.(path);
    setMobileNavigationOpen(false);
  };

  useEffect(() => {
    setMobileNavigationOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileNavigationOpen) {
      return;
    }

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const handleKeyDown = (
      event: KeyboardEvent,
    ) => {
      if (event.key === "Escape") {
        setMobileNavigationOpen(false);
      }
    };

    window.addEventListener(
      "keydown",
      handleKeyDown,
    );

    return () => {
      document.body.style.overflow =
        previousOverflow;

      window.removeEventListener(
        "keydown",
        handleKeyDown,
      );
    };
  }, [mobileNavigationOpen]);

  const handleSignOut = async () => {
    if (onSignOut) {
      await onSignOut();
      return;
    }

    navigate("/login");
  };

  if (isLoading) {
    return (
      <div className="driver-portal-loading">
        <DriverBrand />
        <DriverLoadingState />
      </div>
    );
  }

  return (
    <div className="driver-portal-layout">
      <DriverSidebar
        currentPath={location.pathname}
        user={currentUser}
        activeVehicleLabel={activeVehicleLabel}
        onNavigate={handleNavigate}
        onSignOut={handleSignOut}
      />

      <div className="driver-main-column">
        <div className="driver-mobile-header">
          <button
            type="button"
            className="driver-mobile-menu-button"
            aria-label="Open navigation"
            aria-expanded={mobileNavigationOpen}
            onClick={() =>
              setMobileNavigationOpen(true)
            }
          >
            <Menu size={22} />
          </button>

          <DriverBrand />

          <DriverAvatar
            user={currentUser}
            size="small"
          />
        </div>

        <DriverTopbar
          user={currentUser}
          unreadNotificationCount={
            unreadNotificationCount
          }
          status={status}
          onStatusChange={onStatusChange}
          onOpenNotifications={
            onOpenNotifications
          }
          onOpenMessages={onOpenMessages}
          onOpenEmergency={onOpenEmergency}
        />

        <main
          className="driver-main-content"
          id="driver-main-content"
          tabIndex={-1}
        >
          <div className="driver-content-container">
            {children}
          </div>
        </main>

        <footer className="driver-portal-footer">
          <span>
            © {new Date().getFullYear()} DriveOptima Global
          </span>

          <span>
            <MapPin size={13} />
            Driver operations workspace
          </span>

          <Link to="/help">
            Help and support
          </Link>
        </footer>
      </div>

      <DriverMobileNavigation
        isOpen={mobileNavigationOpen}
        onClose={() =>
          setMobileNavigationOpen(false)
        }
      />
    </div>
  );
}
