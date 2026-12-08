import { useEffect, useId, useRef, useState } from "react";
import {
  ChevronDown,
  CircleHelp,
  LogOut,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  UserRound,
  SlidersHorizontal,
} from "lucide-react";

export type ApplicationTheme = "light" | "dark";

export interface SettingsUser {
  id?: string;
  name: string;
  email?: string;
  avatarUrl?: string | null;
  role?: string;
}

interface SettingsMenuItem {
  label: string;
  description: string;
  href: string;
  icon: typeof UserRound;
}

interface SettingsIconButtonProps {
  user?: SettingsUser | null;
  theme?: ApplicationTheme;
  onThemeChange?: (theme: ApplicationTheme) => void;
  onSignOut?: () => void | Promise<void>;
  className?: string;
}

const menuItems: SettingsMenuItem[] = [
  {
    label: "My account",
    description: "Profile and personal information",
    href: "/settings/account",
    icon: UserRound,
  },
  {
    label: "Preferences",
    description: "Appearance and workspace settings",
    href: "/settings/preferences",
    icon: SlidersHorizontal,
  },
  {
    label: "Security",
    description: "Sessions and access controls",
    href: "/settings/security",
    icon: ShieldCheck,
  },
  {
    label: "Help & support",
    description: "Guides and assistance",
    href: "/settings/help",
    icon: CircleHelp,
  },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\\s+/).filter(Boolean);

  if (parts.length === 0) return "DO";

  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function SettingsIconButton({
  user = null,
  theme = "dark",
  onThemeChange,
  onSignOut,
  className = "",
}: SettingsIconButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(
    null,
  );

  const menuId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;

      if (!(target instanceof Node)) return;

      if (
        !menuRef.current?.contains(target) &&
        !triggerRef.current?.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const handleThemeChange = () => {
    if (!onThemeChange) return;

    onThemeChange(theme === "dark" ? "light" : "dark");
  };

  const handleSignOut = async () => {
    if (!onSignOut || isSigningOut) return;

    setSignOutError(null);
    setIsSigningOut(true);

    try {
      await onSignOut();
      setIsOpen(false);
    } catch {
      setSignOutError(
        "Sign out failed. Please try again.",
      );
    } finally {
      setIsSigningOut(false);
    }
  };

  const displayName = user?.name?.trim() || "Workspace user";
  const initials = getInitials(displayName);

  return (
    <div className={`settings-menu ${className}`.trim()}>
      <button
        ref={triggerRef}
        type="button"
        className="settings-trigger"
        onClick={() => setIsOpen((current) => !current)}
        aria-label="Open account and settings menu"
        aria-expanded={isOpen}
        aria-controls={menuId}
      >
        {user?.avatarUrl ? (
          <img
            className="settings-trigger__avatar"
            src={user.avatarUrl}
            alt=""
            referrerPolicy="no-referrer"
          />
        ) : (
          <span className="settings-trigger__avatar settings-trigger__avatar--initials">
            {initials}
          </span>
        )}

        <Settings
          className="settings-trigger__icon"
          size={17}
          aria-hidden="true"
        />

        <ChevronDown
          className="settings-trigger__chevron"
          size={13}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          ref={menuRef}
          id={menuId}
          className="settings-dropdown"
        >
          <div className="settings-dropdown__identity">
            {user?.avatarUrl ? (
              <img
                className="settings-dropdown__avatar"
                src={user.avatarUrl}
                alt=""
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="settings-dropdown__avatar settings-dropdown__avatar--initials">
                {initials}
              </span>
            )}

            <div className="settings-dropdown__user">
              <strong>{displayName}</strong>
              {user?.email && <span>{user.email}</span>}
              {user?.role && (
                <span className="settings-dropdown__role">
                  {user.role}
                </span>
              )}
            </div>
          </div>

          <div className="settings-dropdown__divider" />

          <nav
            className="settings-dropdown__navigation"
            aria-label="Account settings"
          >
            {menuItems.map((item) => {
              const Icon = item.icon;

              return (
                <a
                  key={item.href}
                  href={item.href}
                  className="settings-menu-item"
                  onClick={() => setIsOpen(false)}
                >
                  <span className="settings-menu-item__icon">
                    <Icon size={17} aria-hidden="true" />
                  </span>

                  <span className="settings-menu-item__text">
                    <strong>{item.label}</strong>
                    <small>{item.description}</small>
                  </span>
                </a>
              );
            })}
          </nav>

          <div className="settings-dropdown__divider" />

          <button
            type="button"
            className="settings-theme-button"
            onClick={handleThemeChange}
            disabled={!onThemeChange}
          >
            <span className="settings-theme-button__icon">
              {theme === "dark" ? (
                <Sun size={17} aria-hidden="true" />
              ) : (
                <Moon size={17} aria-hidden="true" />
              )}
            </span>

            <span>
              {theme === "dark"
                ? "Switch to light mode"
                : "Switch to dark mode"}
            </span>
          </button>

          {signOutError && (
            <p className="settings-dropdown__error" role="alert">
              {signOutError}
            </p>
          )}

          {onSignOut && (
            <>
              <div className="settings-dropdown__divider" />

              <button
                type="button"
                className="settings-signout-button"
                onClick={handleSignOut}
                disabled={isSigningOut}
              >
                <LogOut size={17} aria-hidden="true" />
                <span>
                  {isSigningOut ? "Signing out..." : "Sign out"}
                </span>
              </button>
            </>
          )}
        </div>
      )}

      <style>{`
        .settings-menu {
          position: relative;
          display: inline-flex;
        }

        .settings-trigger {
          display: inline-flex;
          min-width: 42px;
          height: 42px;
          align-items: center;
          justify-content: center;
          gap: 0.45rem;
          padding: 0.25rem 0.45rem;
          border: 1px solid var(--color-border);
          border-radius: 0.75rem;
          background: var(--glass-background);
          cursor: pointer;
          transition: all 160ms ease;
        }

        .settings-trigger:hover,
        .settings-trigger[aria-expanded="true"] {
          border-color: var(--color-border-strong);
          background: var(--color-surface-hover);
        }

        .settings-trigger__avatar {
          width: 30px;
          height: 30px;
          flex-shrink: 0;
          border: 1px solid var(--color-border-strong);
          border-radius: 50%;
          object-fit: cover;
        }

        .settings-trigger__avatar--initials,
        .settings-dropdown__avatar--initials {
          display: grid;
          place-items: center;
          background: linear-gradient(
            145deg,
            var(--brand-blue-600),
            var(--brand-navy-700)
          );
          color: white;
          font-size: 0.68rem;
          font-weight: 700;
        }

        .settings-trigger__icon {
          color: var(--color-text-secondary);
        }

        .settings-trigger__chevron {
          color: var(--color-text-muted);
          transition: transform 160ms ease;
        }

        .settings-trigger[aria-expanded="true"] .settings-trigger__chevron {
          transform: rotate(180deg);
        }

        .settings-dropdown {
          position: absolute;
          z-index: var(--z-dropdown);
          top: calc(100% + 0.7rem);
          right: 0;
          width: min(330px, calc(100vw - 2rem));
          overflow: hidden;
          border: 1px solid var(--glass-border);
          border-radius: 1rem;
          background: var(--glass-background-strong);
          box-shadow: var(--shadow-lg);
          backdrop-filter: blur(22px);
          -webkit-backdrop-filter: blur(22px);
          animation: settings-dropdown-in 150ms ease-out;
        }

        @keyframes settings-dropdown-in {
          from {
            opacity: 0;
            transform: translateY(-5px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .settings-dropdown__identity {
          display: flex;
          align-items: center;
          gap: 0.8rem;
          padding: 1.1rem;
        }

        .settings-dropdown__avatar {
          display: grid;
          width: 43px;
          height: 43px;
          flex-shrink: 0;
          place-items: center;
          border: 1px solid var(--color-border-strong);
          border-radius: 50%;
          object-fit: cover;
        }

        .settings-dropdown__user {
          display: flex;
          min-width: 0;
          flex-direction: column;
          gap: 0.15rem;
        }

        .settings-dropdown__user strong {
          overflow: hidden;
          color: var(--color-text);
          font-size: 0.82rem;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .settings-dropdown__user > span {
          overflow: hidden;
          color: var(--color-text-muted);
          font-size: 0.7rem;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .settings-dropdown__user .settings-dropdown__role {
          width: fit-content;
          margin-top: 0.2rem;
          padding: 0.15rem 0.45rem;
          border: 1px solid rgba(22, 139, 255, 0.2);
          border-radius: 999px;
          background: var(--color-primary-soft);
          color: var(--color-primary);
          font-size: 0.62rem;
          font-weight: 600;
        }

        .settings-dropdown__divider {
          height: 1px;
          background: var(--color-border);
        }

        .settings-dropdown__navigation {
          display: grid;
          gap: 0.15rem;
          padding: 0.55rem;
        }

        .settings-menu-item {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.65rem;
          border-radius: 0.65rem;
          transition: background 140ms ease;
        }

        .settings-menu-item:hover {
          background: var(--color-surface-hover);
        }

        .settings-menu-item__icon,
        .settings-theme-button__icon {
          display: grid;
          width: 34px;
          height: 34px;
          flex-shrink: 0;
          place-items: center;
          border: 1px solid var(--color-border);
          border-radius: 0.6rem;
          background: var(--color-surface);
          color: var(--brand-cyan-400);
        }

        .settings-menu-item__text {
          display: flex;
          min-width: 0;
          flex-direction: column;
          gap: 0.1rem;
        }

        .settings-menu-item__text strong {
          color: var(--color-text);
          font-size: 0.76rem;
          font-weight: 600;
        }

        .settings-menu-item__text small {
          color: var(--color-text-muted);
          font-size: 0.65rem;
        }

        .settings-theme-button,
        .settings-signout-button {
          display: flex;
          width: 100%;
          min-height: 48px;
          align-items: center;
          gap: 0.75rem;
          padding: 0.65rem 1rem;
          border: 0;
          background: transparent;
          color: var(--color-text-secondary);
          text-align: left;
          font-size: 0.75rem;
          cursor: pointer;
          transition: background 140ms ease;
        }

        .settings-theme-button:hover:not(:disabled),
        .settings-signout-button:hover:not(:disabled) {
          background: var(--color-surface-hover);
          color: var(--color-text);
        }

        .settings-theme-button:disabled {
          cursor: not-allowed;
          opacity: 0.55;
        }

        .settings-signout-button {
          color: var(--color-danger);
        }

        .settings-signout-button svg {
          flex-shrink: 0;
        }

        .settings-dropdown__error {
          margin: 0;
          padding: 0.6rem 1rem;
          background: rgba(241, 107, 120, 0.08);
          color: var(--color-danger);
          font-size: 0.7rem;
        }

        @media (max-width: 480px) {
          .settings-dropdown {
            position: fixed;
            top: calc(var(--navbar-height) + 0.5rem);
            right: 0.5rem;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .settings-dropdown {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
}

export default SettingsIconButton;
