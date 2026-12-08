import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  Activity,
  Command,
  LayoutDashboard,
  Menu,
  Search,
  Truck,
  X,
} from "lucide-react";

import AssistantDrawerButton from "./AssistantDrawerButton";
import NotificationsBellButton, {
  type AppNotification,
} from "./NotificationsBellButton";
import SettingsIconButton, {
  type ApplicationTheme,
  type SettingsUser,
} from "./SettingsIconButton";

export interface NavbarSearchResult {
  id: string;
  label: string;
  description?: string;
  href: string;
  category?: string;
}

interface TopNavbarProps {
  user?: SettingsUser | null;
  theme?: ApplicationTheme;
  notifications?: AppNotification[];
  notificationsLoading?: boolean;
  notificationsError?: string | null;

  onThemeChange?: (theme: ApplicationTheme) => void;
  onSignOut?: () => void | Promise<void>;

  onSearch?: (
    query: string,
  ) => NavbarSearchResult[] | Promise<NavbarSearchResult[]>;

  onAssistantPrompt?: (
    prompt: string,
  ) => void | Promise<void>;

  onMarkNotificationAsRead?: (
    notificationId: string,
  ) => void | Promise<void>;

  onMarkAllNotificationsAsRead?: () => void | Promise<void>;

  onNotificationOpen?: (
    notification: AppNotification,
  ) => void | Promise<void>;

  onViewAllNotifications?: () => void;
  onNavigate?: (href: string) => void;
}

interface NavigationItem {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
}

const navigationItems: NavigationItem[] = [
  {
    label: "Overview",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Fleet",
    href: "/fleet",
    icon: Truck,
  },
  {
    label: "Operations",
    href: "/operations",
    icon: Activity,
  },
];

export function TopNavbar({
  user = null,
  theme = "dark",
  notifications = [],
  notificationsLoading = false,
  notificationsError = null,
  onThemeChange,
  onSignOut,
  onSearch,
  onAssistantPrompt,
  onMarkNotificationAsRead,
  onMarkAllNotificationsAsRead,
  onNotificationOpen,
  onViewAllNotifications,
  onNavigate,
}: TopNavbarProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<
    NavbarSearchResult[]
  >([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(
    null,
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const searchId = useId();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchPanelRef = useRef<HTMLDivElement>(null);
  const searchRequestRef = useRef(0);

  const currentPath =
    typeof window !== "undefined"
      ? window.location.pathname
      : "/dashboard";

  useEffect(() => {
    const handleShortcut = (event: globalThis.KeyboardEvent) => {
      const target = event.target;

      const isTyping =
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        setSearchOpen(true);
      }

      if (event.key === "Escape") {
        setSearchOpen(false);
        setMobileMenuOpen(false);
      }

      if (event.key === "/" && !isTyping) {
        event.preventDefault();
        setSearchOpen(true);
      }
    };

    window.addEventListener("keydown", handleShortcut);

    return () => {
      window.removeEventListener("keydown", handleShortcut);
    };
  }, []);

  useEffect(() => {
    if (!searchOpen) return;

    searchInputRef.current?.focus();

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;

      if (
        target instanceof Node &&
        !searchPanelRef.current?.contains(target)
      ) {
        setSearchOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      document.removeEventListener(
        "pointerdown",
        handlePointerDown,
      );
    };
  }, [searchOpen]);

  useEffect(() => {
    const query = searchQuery.trim();
    const requestId = ++searchRequestRef.current;

    if (!query || !onSearch) {
      setSearchResults([]);
      setSearchLoading(false);
      setSearchError(null);
      return;
    }

    let cancelled = false;

    setSearchLoading(true);
    setSearchError(null);

    const timeout = window.setTimeout(async () => {
      try {
        const results = await onSearch(query);

        if (
          cancelled ||
          requestId !== searchRequestRef.current
        ) {
          return;
        }

        setSearchResults(results);
      } catch {
        if (!cancelled) {
          setSearchResults([]);
          setSearchError("Search is temporarily unavailable.");
        }
      } finally {
        if (
          !cancelled &&
          requestId === searchRequestRef.current
        ) {
          setSearchLoading(false);
        }
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [searchQuery, onSearch]);

  const navigate = (href: string) => {
    setSearchOpen(false);
    setMobileMenuOpen(false);

    if (onNavigate) {
      onNavigate(href);
      return;
    }

    window.location.assign(href);
  };

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const firstResult = searchResults[0];

    if (firstResult) {
      navigate(firstResult.href);
    }
  };

  const handleSearchKeyDown = (
    event: KeyboardEvent<HTMLInputElement>,
  ) => {
    if (event.key === "Escape") {
      setSearchOpen(false);
    }
  };

  const closeSearch = () => {
    setSearchOpen(false);
    setSearchQuery("");
    setSearchResults([]);
    setSearchError(null);
  };

  return (
    <>
      <header className="driveoptima-navbar">
        <div className="driveoptima-navbar__inner">
          <a
            href="/dashboard"
            className="driveoptima-brand"
            aria-label="DriveOptima Global home"
          >
            <span className="driveoptima-brand__symbol">
              <img
                src="/driveoptima-logo-source.png"
                alt=""
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />
              <span className="driveoptima-brand__fallback">
                D
              </span>
            </span>

            <span className="driveoptima-brand__text">
              <strong>DRIVEOPTIMA</strong>
              <small>GLOBAL MOBILITY INTELLIGENCE</small>
            </span>
          </a>

          <nav
            className="driveoptima-primary-navigation"
            aria-label="Primary navigation"
          >
            {navigationItems.map((item) => {
              const Icon = item.icon;
              const active =
                currentPath === item.href ||
                currentPath.startsWith(`${item.href}/`);

              return (
                <a
                  key={item.href}
                  href={item.href}
                  className={[
                    "driveoptima-nav-link",
                    active ? "driveoptima-nav-link--active" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon size={16} aria-hidden="true" />
                  <span>{item.label}</span>
                </a>
              );
            })}
          </nav>

          <div className="driveoptima-navbar__actions">
            <div
              ref={searchPanelRef}
              className="driveoptima-search"
            >
              <button
                type="button"
                className="driveoptima-search__trigger"
                onClick={() => setSearchOpen((current) => !current)}
                aria-expanded={searchOpen}
                aria-controls={searchId}
                aria-label="Search workspace"
              >
                <Search size={17} aria-hidden="true" />
                <span>Search</span>
                <kbd>
                  <Command size={11} aria-hidden="true" />
                  K
                </kbd>
              </button>

              {searchOpen && (
                <div
                  id={searchId}
                  className="driveoptima-search__panel"
                  role="search"
                >
                  <form onSubmit={submitSearch}>
                    <Search
                      size={18}
                      aria-hidden="true"
                      className="driveoptima-search__icon"
                    />

                    <input
                      ref={searchInputRef}
                      type="search"
                      value={searchQuery}
                      onChange={(event) =>
                        setSearchQuery(event.target.value)
                      }
                      onKeyDown={handleSearchKeyDown}
                      placeholder="Search vehicles, drivers, routes..."
                      aria-label="Search DriveOptima"
                      autoComplete="off"
                    />

                    <button
                      type="button"
                      onClick={closeSearch}
                      aria-label="Close search"
                      className="driveoptima-search__close"
                    >
                      <X size={17} aria-hidden="true" />
                    </button>
                  </form>

                  <div className="driveoptima-search__results">
                    {!searchQuery.trim() ? (
                      <div className="driveoptima-search__hint">
                        <span>Search your operational workspace</span>
                        <small>
                          Press <kbd>Enter</kbd> to open the first result
                        </small>
                      </div>
                    ) : !onSearch ? (
                      <div className="driveoptima-search__hint">
                        <span>Search integration pending</span>
                        <small>
                          Connect the workspace search service to
                          retrieve results.
                        </small>
                      </div>
                    ) : searchLoading ? (
                      <div
                        className="driveoptima-search__state"
                        role="status"
                      >
                        Searching...
                      </div>
                    ) : searchError ? (
                      <div
                        className="driveoptima-search__state driveoptima-search__state--error"
                        role="alert"
                      >
                        {searchError}
                      </div>
                    ) : searchResults.length === 0 ? (
                      <div className="driveoptima-search__state">
                        No matching results.
                      </div>
                    ) : (
                      searchResults.map((result) => (
                        <button
                          type="button"
                          key={result.id}
                          className="driveoptima-search-result"
                          onClick={() => navigate(result.href)}
                        >
                          <span className="driveoptima-search-result__icon">
                            <Search size={15} aria-hidden="true" />
                          </span>

                          <span className="driveoptima-search-result__text">
                            <strong>{result.label}</strong>
                            {result.description && (
                              <small>{result.description}</small>
                            )}
                          </span>

                          {result.category && (
                            <span className="driveoptima-search-result__category">
                              {result.category}
                            </span>
                          )}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="driveoptima-navbar__divider" />

            <AssistantDrawerButton
              onSubmitPrompt={onAssistantPrompt}
            />

            <NotificationsBellButton
              notifications={notifications}
              isLoading={notificationsLoading}
              error={notificationsError}
              onMarkAsRead={onMarkNotificationAsRead}
              onMarkAllAsRead={onMarkAllNotificationsAsRead}
              onNotificationOpen={onNotificationOpen}
              onViewAll={onViewAllNotifications}
            />

            <SettingsIconButton
              user={user}
              theme={theme}
              onThemeChange={onThemeChange}
              onSignOut={onSignOut}
            />

            <button
              type="button"
              className="driveoptima-mobile-toggle"
              onClick={() =>
                setMobileMenuOpen((current) => !current)
              }
              aria-label={
                mobileMenuOpen
                  ? "Close navigation menu"
                  : "Open navigation menu"
              }
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? (
                <X size={21} aria-hidden="true" />
              ) : (
                <Menu size={21} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            className="driveoptima-mobile-navigation"
            aria-label="Mobile navigation"
          >
            {navigationItems.map((item) => {
              const Icon = item.icon;
              const active =
                currentPath === item.href ||
                currentPath.startsWith(`${item.href}/`);

              return (
                <a
                  key={item.href}
                  href={item.href}
                  className={
                    active
                      ? "driveoptima-mobile-link driveoptima-mobile-link--active"
                      : "driveoptima-mobile-link"
                  }
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Icon size={18} aria-hidden="true" />
                  <span>{item.label}</span>
                </a>
              );
            })}
          </nav>
        )}
      </header>

      <style>{`
        .driveoptima-navbar {
          position: sticky;
          z-index: var(--z-navbar);
          top: 0;
          width: 100%;
          border-bottom: 1px solid var(--color-border);
          background: var(--glass-background-strong);
          box-shadow: var(--shadow-sm);
          backdrop-filter: blur(22px);
          -webkit-backdrop-filter: blur(22px);
        }

        .driveoptima-navbar__inner {
          display: flex;
          width: min(100%, 1900px);
          min-height: var(--navbar-height);
          align-items: center;
          justify-content: space-between;
          gap: 1.25rem;
          margin-inline: auto;
          padding-inline: clamp(1rem, 3vw, 2rem);
        }

        .driveoptima-brand {
          display: inline-flex;
          min-width: 215px;
          align-items: center;
          gap: 0.7rem;
          flex-shrink: 0;
        }

        .driveoptima-brand__symbol {
          position: relative;
          display: grid;
          width: 39px;
          height: 39px;
          flex-shrink: 0;
          place-items: center;
          overflow: hidden;
          border: 1px solid rgba(56, 201, 255, 0.22);
          border-radius: 0.7rem;
          background: linear-gradient(
            145deg,
            var(--brand-navy-700),
            var(--brand-navy-950)
          );
          box-shadow: 0 0 18px rgba(22, 139, 255, 0.1);
        }

        .driveoptima-brand__symbol img {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .driveoptima-brand__fallback {
          color: var(--brand-silver-100);
          font-size: 1.5rem;
          font-weight: 800;
          letter-spacing: -0.08em;
        }

        .driveoptima-brand__text {
          display: flex;
          flex-direction: column;
          gap: 0.1rem;
        }

        .driveoptima-brand__text strong {
          color: var(--color-text);
          font-size: 0.91rem;
          font-weight: 800;
          letter-spacing: 0.075em;
          line-height: 1.2;
        }

        .driveoptima-brand__text small {
          color: var(--color-text-muted);
          font-size: 0.52rem;
          font-weight: 650;
          letter-spacing: 0.13em;
          line-height: 1.3;
        }

        .driveoptima-primary-navigation {
          display: flex;
          height: var(--navbar-height);
          align-items: stretch;
          gap: 0.35rem;
        }

        .driveoptima-nav-link {
          position: relative;
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0 0.9rem;
          color: var(--color-text-muted);
          font-size: 0.78rem;
          font-weight: 550;
          transition: color 160ms ease;
        }

        .driveoptima-nav-link:hover {
          color: var(--color-text);
        }

        .driveoptima-nav-link--active {
          color: var(--brand-cyan-400);
        }

        .driveoptima-nav-link--active::after {
          position: absolute;
          right: 0.8rem;
          bottom: 0;
          left: 0.8rem;
          height: 2px;
          border-radius: 2px 2px 0 0;
          background: var(--brand-blue-500);
          content: "";
          box-shadow: 0 0 10px rgba(22, 139, 255, 0.4);
        }

        .driveoptima-navbar__actions {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 0.65rem;
          flex-shrink: 0;
        }

        .driveoptima-search {
          position: relative;
        }

        .driveoptima-search__trigger {
          display: inline-flex;
          min-width: 155px;
          height: 40px;
          align-items: center;
          gap: 0.55rem;
          padding: 0 0.65rem;
          border: 1px solid var(--color-border);
          border-radius: 0.7rem;
          background: var(--color-surface);
          color: var(--color-text-muted);
          font-size: 0.75rem;
          cursor: pointer;
          transition: all 150ms ease;
        }

        .driveoptima-search__trigger:hover {
          border-color: var(--color-border-strong);
          color: var(--color-text);
        }

        .driveoptima-search__trigger kbd {
          display: inline-flex;
          align-items: center;
          gap: 0.15rem;
          margin-left: auto;
          padding: 0.15rem 0.35rem;
          border: 1px solid var(--color-border);
          border-radius: 0.3rem;
          background: var(--color-background);
          color: var(--color-text-muted);
          font-family: var(--font-mono);
          font-size: 0.63rem;
        }

        .driveoptima-search__panel {
          position: absolute;
          z-index: var(--z-dropdown);
          top: calc(100% + 0.7rem);
          right: 0;
          width: min(470px, calc(100vw - 2rem));
          overflow: hidden;
          border: 1px solid var(--glass-border);
          border-radius: 0.95rem;
          background: var(--glass-background-strong);
          box-shadow: var(--shadow-lg);
          backdrop-filter: blur(22px);
          -webkit-backdrop-filter: blur(22px);
        }

        .driveoptima-search__panel form {
          display: flex;
          min-height: 55px;
          align-items: center;
          gap: 0.7rem;
          padding: 0 0.9rem;
          border-bottom: 1px solid var(--color-border);
        }

        .driveoptima-search__icon {
          flex-shrink: 0;
          color: var(--brand-cyan-400);
        }

        .driveoptima-search__panel input {
          width: 100%;
          min-width: 0;
          border: 0;
          outline: 0;
          background: transparent;
          color: var(--color-text);
          font-size: 0.8rem;
        }

        .driveoptima-search__panel input::placeholder {
          color: var(--color-text-muted);
        }

        .driveoptima-search__close {
          display: grid;
          width: 30px;
          height: 30px;
          flex-shrink: 0;
          place-items: center;
          border: 0;
          border-radius: 0.45rem;
          background: transparent;
          color: var(--color-text-muted);
          cursor: pointer;
        }

        .driveoptima-search__close:hover {
          background: var(--color-surface-hover);
          color: var(--color-text);
        }

        .driveoptima-search__results {
          max-height: 360px;
          overflow-y: auto;
          padding: 0.45rem;
        }

        .driveoptima-search__hint,
        .driveoptima-search__state {
          display: flex;
          min-height: 105px;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 0.45rem;
          padding: 1rem;
          color: var(--color-text-secondary);
          font-size: 0.76rem;
          text-align: center;
        }

        .driveoptima-search__hint small {
          color: var(--color-text-muted);
          font-size: 0.67rem;
        }

        .driveoptima-search__hint kbd {
          padding: 0.1rem 0.3rem;
          border: 1px solid var(--color-border);
          border-radius: 0.25rem;
          font-family: var(--font-mono);
        }

        .driveoptima-search__state--error {
          color: var(--color-danger);
        }

        .driveoptima-search-result {
          display: flex;
          width: 100%;
          align-items: center;
          gap: 0.7rem;
          padding: 0.7rem;
          border: 0;
          border-radius: 0.65rem;
          background: transparent;
          text-align: left;
          cursor: pointer;
        }

        .driveoptima-search-result:hover {
          background: var(--color-surface-hover);
        }

        .driveoptima-search-result__icon {
          display: grid;
          width: 32px;
          height: 32px;
          flex-shrink: 0;
          place-items: center;
          border: 1px solid var(--color-border);
          border-radius: 0.55rem;
          background: var(--color-surface);
          color: var(--brand-cyan-400);
        }

        .driveoptima-search-result__text {
          display: flex;
          min-width: 0;
          flex: 1;
          flex-direction: column;
          gap: 0.15rem;
        }

        .driveoptima-search-result__text strong {
          overflow: hidden;
          color: var(--color-text);
          font-size: 0.76rem;
          font-weight: 600;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .driveoptima-search-result__text small {
          overflow: hidden;
          color: var(--color-text-muted);
          font-size: 0.66rem;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .driveoptima-search-result__category {
          flex-shrink: 0;
          color: var(--color-text-muted);
          font-size: 0.62rem;
        }

        .driveoptima-navbar__divider {
          width: 1px;
          height: 27px;
          margin-inline: 0.1rem;
          background: var(--color-border);
        }

        .driveoptima-mobile-toggle {
          display: none;
          width: 40px;
          height: 40px;
          place-items: center;
          border: 1px solid var(--color-border);
          border-radius: 0.65rem;
          background: var(--color-surface);
          color: var(--color-text-secondary);
          cursor: pointer;
        }

        .driveoptima-mobile-navigation {
          display: none;
          padding: 0.6rem 1rem 1rem;
          border-top: 1px solid var(--color-border);
          background: var(--glass-background-strong);
        }

        .driveoptima-mobile-link {
          display: flex;
          min-height: 44px;
          align-items: center;
          gap: 0.75rem;
          padding: 0.65rem 0.8rem;
          border-radius: 0.6rem;
          color: var(--color-text-secondary);
          font-size: 0.8rem;
        }

        .driveoptima-mobile-link:hover,
        .driveoptima-mobile-link--active {
          background: var(--color-primary-soft);
          color: var(--brand-cyan-400);
        }

        @media (max-width: 1150px) {
          .driveoptima-brand {
            min-width: auto;
          }

          .driveoptima-primary-navigation {
            gap: 0;
          }

          .driveoptima-nav-link {
            padding-inline: 0.6rem;
          }

          .driveoptima-search__trigger {
            min-width: 42px;
            justify-content: center;
          }

          .driveoptima-search__trigger > span,
          .driveoptima-search__trigger kbd {
            display: none;
          }
        }

        @media (max-width: 850px) {
          .driveoptima-primary-navigation {
            display: none;
          }

          .driveoptima-mobile-toggle {
            display: grid;
          }

          .driveoptima-mobile-navigation {
            display: grid;
            gap: 0.2rem;
          }
        }

        @media (max-width: 580px) {
          .driveoptima-navbar__inner {
            gap: 0.5rem;
            padding-inline: 0.75rem;
          }

          .driveoptima-brand__symbol {
            width: 35px;
            height: 35px;
          }

          .driveoptima-brand__text strong {
            font-size: 0.76rem;
          }

          .driveoptima-brand__text small {
            font-size: 0.44rem;
          }

          .driveoptima-navbar__actions {
            gap: 0.4rem;
          }

          .assistant-trigger {
            width: 40px;
            min-width: 40px;
            padding: 0;
          }

          .assistant-trigger__label {
            display: none;
          }

          .driveoptima-navbar__divider {
            display: none;
          }
        }

        @media (max-width: 380px) {
          .driveoptima-brand__text {
            display: none;
          }

          .driveoptima-navbar__actions {
            gap: 0.3rem;
          }
        }
      `}</style>
    </>
  );
}

export default TopNavbar;
