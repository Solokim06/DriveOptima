import {
  type ReactNode,
  useEffect,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Globe2,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  Truck,
  Zap,
} from "lucide-react";
import {
  Link,
  useLocation,
} from "react-router-dom";

export type AuthPageType =
  | "login"
  | "register"
  | "verify-email"
  | "forgot-password"
  | "reset-password"
  | "default";

export interface AuthLayoutProps {
  children: ReactNode;
  pageType?: AuthPageType;
  title?: string;
  subtitle?: string;
  showBackLink?: boolean;
  backLink?: string;
  backLabel?: string;
  showPromotionalPanel?: boolean;
  promotionalTitle?: string;
  promotionalDescription?: string;
  showFooter?: boolean;
  showBrand?: boolean;
  statusMessage?: string;
  statusType?: "success" | "error" | "info";
}

interface AuthPageConfiguration {
  title: string;
  subtitle: string;
  promotionalTitle: string;
  promotionalDescription: string;
  backLink: string;
  backLabel: string;
  showBackLink: boolean;
}

const AUTH_PAGE_CONFIG: Record<
  AuthPageType,
  AuthPageConfiguration
> = {
  login: {
    title: "Welcome back",
    subtitle:
      "Sign in to your DriveOptima workspace and continue managing your global operations.",
    promotionalTitle:
      "One connected view of your entire fleet.",
    promotionalDescription:
      "Bring vehicles, drivers, routes, shipments and operational intelligence together in one secure workspace.",
    backLink: "/",
    backLabel: "Back to home",
    showBackLink: false,
  },

  register: {
    title: "Create your workspace",
    subtitle:
      "Start building a more connected, efficient and intelligent transportation operation.",
    promotionalTitle:
      "Build your mobility operations on a stronger foundation.",
    promotionalDescription:
      "Connect your fleet, logistics workflows and operational teams through one unified platform.",
    backLink: "/login",
    backLabel: "Already have an account? Sign in",
    showBackLink: true,
  },

  "verify-email": {
    title: "Verify your email",
    subtitle:
      "Confirm your email address to complete your account verification.",
    promotionalTitle:
      "Your workspace starts with verified access.",
    promotionalDescription:
      "Email verification helps protect account ownership and supports secure account recovery.",
    backLink: "/login",
    backLabel: "Return to sign in",
    showBackLink: true,
  },

  "forgot-password": {
    title: "Reset your password",
    subtitle:
      "Enter your registered email address to receive password recovery instructions.",
    promotionalTitle:
      "Your account security matters.",
    promotionalDescription:
      "Use our secure account recovery process to regain access to your DriveOptima workspace.",
    backLink: "/login",
    backLabel: "Back to sign in",
    showBackLink: true,
  },

  "reset-password": {
    title: "Create a new password",
    subtitle:
      "Choose a strong password to secure your DriveOptima account.",
    promotionalTitle:
      "Security is part of every journey.",
    promotionalDescription:
      "Protect your workspace with strong authentication and secure account recovery.",
    backLink: "/login",
    backLabel: "Return to sign in",
    showBackLink: true,
  },

  default: {
    title: "Secure workspace access",
    subtitle:
      "Access your DriveOptima account.",
    promotionalTitle:
      "Connected mobility. Intelligent operations.",
    promotionalDescription:
      "Manage your transportation ecosystem through a unified enterprise platform.",
    backLink: "/login",
    backLabel: "Back to sign in",
    showBackLink: true,
  },
};

const PLATFORM_FEATURES = [
  {
    icon: Truck,
    title: "Fleet visibility",
    description:
      "Connect your vehicles, drivers and operational assets.",
  },
  {
    icon: Zap,
    title: "Intelligent operations",
    description:
      "Coordinate logistics, routing and dispatch workflows.",
  },
  {
    icon: ShieldCheck,
    title: "Security-conscious access",
    description:
      "Build your operations around controlled account access.",
  },
];

function BrandLogo() {
  return (
    <Link
      to="/login"
      className="auth-brand"
      aria-label="DriveOptima home"
    >
      <span className="auth-brand-mark">
        <img
          src="/driveoptima-logo-source.png"
          alt=""
          onError={(event) => {
            event.currentTarget.style.display =
              "none";
          }}
        />

        <span
          className="auth-brand-fallback"
          aria-hidden="true"
        >
          D
        </span>
      </span>

      <span className="auth-brand-wordmark">
        Drive<span>Optima</span>
        <small>GLOBAL MOBILITY</small>
      </span>
    </Link>
  );
}

function PromotionalPanel({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <aside
      className="auth-promotional-panel"
      aria-label="DriveOptima platform information"
    >
      <div className="auth-promo-background">
        <div className="auth-promo-glow auth-promo-glow-one" />
        <div className="auth-promo-glow auth-promo-glow-two" />

        <div className="auth-promo-grid" />

        <div className="auth-promo-orbit auth-promo-orbit-one" />
        <div className="auth-promo-orbit auth-promo-orbit-two" />
      </div>

      <div className="auth-promo-content">
        <div className="auth-promo-eyebrow">
          <Sparkles size={15} />
          <span>
            THE CONNECTED MOBILITY PLATFORM
          </span>
        </div>

        <h2>{title}</h2>

        <p>{description}</p>

        <div className="auth-promo-visual">
          <div className="auth-promo-visual-header">
            <div className="auth-promo-live-indicator">
              <span />
              PLATFORM OVERVIEW
            </div>

            <span className="auth-promo-visual-label">
              GLOBAL
            </span>
          </div>

          <div className="auth-promo-network">
            <div className="auth-network-node auth-network-node-main">
              <Globe2 size={34} />
              <span>DRIVEOPTIMA</span>
            </div>

            <div className="auth-network-line auth-network-line-one" />
            <div className="auth-network-line auth-network-line-two" />
            <div className="auth-network-line auth-network-line-three" />

            <div className="auth-network-node auth-network-node-one">
              <Truck size={19} />
            </div>

            <div className="auth-network-node auth-network-node-two">
              <Zap size={19} />
            </div>

            <div className="auth-network-node auth-network-node-three">
              <LockKeyhole size={19} />
            </div>
          </div>

          <div className="auth-promo-capabilities">
            {PLATFORM_FEATURES.map(
              (feature) => {
                const Icon = feature.icon;

                return (
                  <div
                    className="auth-promo-feature"
                    key={feature.title}
                  >
                    <span className="auth-promo-feature-icon">
                      <Icon
                        size={17}
                        aria-hidden="true"
                      />
                    </span>

                    <span>
                      <strong>
                        {feature.title}
                      </strong>

                      <small>
                        {feature.description}
                      </small>
                    </span>
                  </div>
                );
              },
            )}
          </div>
        </div>

        <div className="auth-promo-bottom">
          <span>
            <CheckCircle2 size={15} />
            Designed for connected operations
          </span>

          <span>DRIVEOPTIMA GLOBAL</span>
        </div>
      </div>
    </aside>
  );
}

function AuthStatusMessage({
  message,
  type,
}: {
  message: string;
  type: "success" | "error" | "info";
}) {
  if (!message) {
    return null;
  }

  const icons = {
    success: CheckCircle2,
    error: ShieldCheck,
    info: LockKeyhole,
  };

  const Icon = icons[type];

  return (
    <div
      className={`auth-status auth-status-${type}`}
      role={
        type === "error"
          ? "alert"
          : "status"
      }
    >
      <Icon
        size={17}
        aria-hidden="true"
      />

      <span>{message}</span>
    </div>
  );
}

function AuthFooter() {
  return (
    <footer className="auth-footer">
      <div className="auth-footer-links">
        <Link to="/legal/privacy">
          Privacy
        </Link>

        <span>·</span>

        <Link to="/legal/terms">
          Terms
        </Link>

        <span>·</span>

        <Link to="/help">
          Support
        </Link>
      </div>

      <p>
        © {new Date().getFullYear()} DriveOptima Global.
        All rights reserved.
      </p>
    </footer>
  );
}

export default function AuthLayout({
  children,
  pageType = "default",
  title,
  subtitle,
  showBackLink,
  backLink,
  backLabel,
  showPromotionalPanel = true,
  promotionalTitle,
  promotionalDescription,
  showFooter = true,
  showBrand = true,
  statusMessage = "",
  statusType = "info",
}: AuthLayoutProps) {
  const location = useLocation();

  const configuration =
    AUTH_PAGE_CONFIG[pageType];

  const resolvedTitle =
    title ?? configuration.title;

  const resolvedSubtitle =
    subtitle ?? configuration.subtitle;

  const resolvedPromotionalTitle =
    promotionalTitle ??
    configuration.promotionalTitle;

  const resolvedPromotionalDescription =
    promotionalDescription ??
    configuration.promotionalDescription;

  const resolvedShowBackLink =
    showBackLink ??
    configuration.showBackLink;

  const resolvedBackLink =
    backLink ?? configuration.backLink;

  const resolvedBackLabel =
    backLabel ?? configuration.backLabel;

  useEffect(() => {
    document.title =
      `${resolvedTitle} | DriveOptima Global`;

    document.body.classList.add(
      "driveoptima-auth-page",
    );

    return () => {
      document.body.classList.remove(
        "driveoptima-auth-page",
      );
    };
  }, [
    resolvedTitle,
    location.pathname,
  ]);

  return (
    <div className="auth-layout">
      <div className="auth-layout-background">
        <div className="auth-background-glow auth-background-glow-top" />
        <div className="auth-background-glow auth-background-glow-bottom" />
        <div className="auth-background-pattern" />
      </div>

      <header className="auth-header">
        {showBrand && <BrandLogo />}

        <div className="auth-header-right">
          <span className="auth-security-indicator">
            <ShieldCheck size={15} />
            Secure access
          </span>

          <span className="auth-header-divider" />

          <Link
            to="/help"
            className="auth-header-support"
          >
            <Globe2 size={15} />
            Help
          </Link>
        </div>
      </header>

      <main className="auth-main">
        <section className="auth-form-section">
          <div className="auth-form-container">
            {resolvedShowBackLink && (
              <Link
                to={resolvedBackLink}
                className="auth-back-link"
              >
                <ArrowLeft
                  size={16}
                  aria-hidden="true"
                />

                {resolvedBackLabel}
              </Link>
            )}

            <div className="auth-heading">
              <span className="auth-heading-overline">
                DRIVEOPTIMA ACCOUNT
              </span>

              <h1>{resolvedTitle}</h1>

              <p>{resolvedSubtitle}</p>
            </div>

            <AuthStatusMessage
              message={statusMessage}
              type={statusType}
            />

            <div className="auth-form-content">
              {children}
            </div>

            {showFooter && <AuthFooter />}
          </div>
        </section>

        {showPromotionalPanel && (
          <PromotionalPanel
            title={resolvedPromotionalTitle}
            description={
              resolvedPromotionalDescription
            }
          />
        )}
      </main>

      <footer className="auth-global-footer">
        <span>
          <ShieldCheck size={14} />
          Secure account experience
        </span>

        <span>
          <Globe2 size={14} />
          Global mobility infrastructure
        </span>

        <span>
          <ArrowRight size={14} />
          Built for enterprise operations
        </span>
      </footer>
    </div>
  );
}
