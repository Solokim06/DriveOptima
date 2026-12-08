import {
  useCallback,
  useEffect,
  useState,
} from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  Mail,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import TurnstileWidget from "./components/TurnstileWidget";
import { useAuthForms } from "./hooks/useAuthForms";

type VerificationStatus =
  | "verifying"
  | "verified"
  | "invalid"
  | "expired"
  | "failed";

type ResendStatus =
  | "idle"
  | "sending"
  | "sent"
  | "failed";

export default function VerifyEmailPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const {
    verifyEmail,
    resendVerificationEmail,
    isSubmitting,
    error,
    clearError,
  } = useAuthForms();

  const [status, setStatus] =
    useState<VerificationStatus>("verifying");

  const [resendEmail, setResendEmail] = useState("");
  const [resendStatus, setResendStatus] =
    useState<ResendStatus>("idle");

  const [pageMessage, setPageMessage] =
    useState<string | null>(null);

  const [turnstileToken, setTurnstileToken] =
    useState("");

  const [turnstileError, setTurnstileError] =
    useState<string | null>(null);

  const [captchaInstance, setCaptchaInstance] =
    useState(0);

  /*
   * Email-link verification.
   *
   * The one-time token is removed from the visible URL
   * immediately after being read.
   */
  useEffect(() => {
    const token = searchParams.get("token")?.trim();

    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete("token");

    window.history.replaceState(
      window.history.state,
      "",
      `${cleanUrl.pathname}${cleanUrl.search}${cleanUrl.hash}`,
    );

    if (!token || token.length > 4096) {
      setStatus("invalid");
      return;
    }

    let active = true;

    const verify = async () => {
      setStatus("verifying");
      clearError();

      try {
        await verifyEmail({ token });

        if (active) {
          setStatus("verified");
        }
      } catch (verificationError) {
        if (!active) return;

        const message =
          verificationError instanceof Error
            ? verificationError.message.toLowerCase()
            : "";

        if (
          message.includes("expired") ||
          message.includes("expiry")
        ) {
          setStatus("expired");
        } else if (
          message.includes("invalid") ||
          message.includes("already used") ||
          message.includes("already verified")
        ) {
          setStatus("invalid");
        } else {
          setStatus("failed");
        }
      }
    };

    void verify();

    return () => {
      active = false;
    };
  }, [searchParams, verifyEmail, clearError]);

  /*
   * Resend verification email.
   *
   * Turnstile is required before the request is submitted.
   * The backend must independently validate the token.
   */
  const handleResend = useCallback(async () => {
    const email = resendEmail.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setPageMessage("Enter a valid email address.");
      return;
    }

    if (!turnstileToken) {
      setTurnstileError(
        "Complete the security verification before continuing.",
      );
      return;
    }

    setPageMessage(null);
    setTurnstileError(null);
    setResendStatus("sending");
    clearError();

    try {
      await resendVerificationEmail({
        email,
        turnstileToken,
      });

      /*
       * Keep the response generic to prevent account enumeration.
       */
      setResendStatus("sent");
      setTurnstileToken("");
    } catch {
      setResendStatus("failed");
      setTurnstileToken("");
      setCaptchaInstance((current) => current + 1);

      setPageMessage(
        "We couldn't process that request. Please complete the security check and try again.",
      );
    }
  }, [
    resendEmail,
    turnstileToken,
    resendVerificationEmail,
    clearError,
  ]);

  const resetResendForm = () => {
    setResendStatus("idle");
    setTurnstileToken("");
    setTurnstileError(null);
    setPageMessage(null);
    setCaptchaInstance((current) => current + 1);
  };

  const showResendForm =
    status === "invalid" ||
    status === "expired" ||
    status === "failed";

  const resendPanelTitle =
    status === "expired"
      ? "Send a new verification link"
      : "Request a fresh verification email";

  const resendPanelDescription =
    status === "expired"
      ? "Your previous link is no longer valid. Enter your email address to request a new one."
      : "Enter the email address used when creating your account.";

  return (
    <main className="auth-page auth-verify-email-page">
      <section className="auth-shell">
        <div className="auth-brand">
          <Link
            to="/"
            className="auth-brand-link"
            aria-label="DriveOptima home"
          >
            <img src="/driveoptima-brand.png" alt="DriveOptima" className="auth-brand-logo" />

            <span className="auth-brand-copy">
              <strong>DriveOptima</strong>
              <small>GLOBAL MOBILITY PLATFORM</small>
            </span>
          </Link>
        </div>

        <div className="auth-card auth-verify-card">
          {status === "verifying" && (
            <div
              className="auth-form-content auth-completion-state"
              role="status"
              aria-live="polite"
            >
              <span className="auth-icon-badge">
                <RefreshCw
                  size={27}
                  className="auth-verification-spinner"
                />
              </span>

              <p className="auth-eyebrow">
                ACCOUNT VERIFICATION
              </p>

              <h1>Verifying your email</h1>

              <p className="auth-description">
                Please wait while we securely validate your
                verification link.
              </p>
            </div>
          )}

          {status === "verified" && (
            <div className="auth-form-content auth-completion-state">
              <span className="auth-icon-badge auth-success-icon">
                <CheckCircle2 size={29} />
              </span>

              <p className="auth-eyebrow">
                EMAIL VERIFIED
              </p>

              <h1>Your email is confirmed</h1>

              <p className="auth-description">
                Your email address has been successfully
                verified. You can now continue to your
                DriveOptima workspace.
              </p>

              <div className="auth-verification-detail">
                <ShieldCheck size={18} />
                <span>
                  Email verification completed successfully.
                </span>
              </div>

              <button
                type="button"
                className="auth-primary-button"
                onClick={() =>
                  navigate("/login", {
                    replace: true,
                    state: {
                      message:
                        "Your email is verified. You can now sign in.",
                    },
                  })
                }
              >
                Continue to sign in
                <ArrowRight size={18} />
              </button>
            </div>
          )}

          {status === "invalid" && (
            <div className="auth-form-content auth-completion-state">
              <span className="auth-icon-badge auth-error-icon">
                <XCircle size={28} />
              </span>

              <p className="auth-eyebrow">
                VERIFICATION UNAVAILABLE
              </p>

              <h1>This link cannot be used</h1>

              <p className="auth-description">
                The verification link is invalid, has already
                been used, or is no longer available.
              </p>

              {showResendForm && (
                <ResendVerificationPanel
                  title={resendPanelTitle}
                  description={resendPanelDescription}
                  email={resendEmail}
                  resendStatus={resendStatus}
                  turnstileToken={turnstileToken}
                  turnstileError={turnstileError}
                  captchaInstance={captchaInstance}
                  pageMessage={pageMessage}
                  onEmailChange={(value) => {
                    setResendEmail(value);
                    setPageMessage(null);
                  }}
                  onTurnstileVerify={(token) => {
                    setTurnstileToken(token);
                    setTurnstileError(null);
                  }}
                  onTurnstileExpire={() => {
                    setTurnstileToken("");
                    setTurnstileError(
                      "Security verification expired. Please complete it again.",
                    );
                  }}
                  onTurnstileError={() => {
                    setTurnstileToken("");
                    setTurnstileError(
                      "Security verification could not load. Please try again.",
                    );
                  }}
                  onSubmit={handleResend}
                  onRetry={resetResendForm}
                />
              )}

              <p className="auth-footer-text">
                Already verified?{" "}
                <Link to="/login" className="auth-inline-link">
                  Sign in
                </Link>
              </p>
            </div>
          )}

          {status === "expired" && (
            <div className="auth-form-content auth-completion-state">
              <span className="auth-icon-badge auth-warning-icon">
                <Clock3 size={28} />
              </span>

              <p className="auth-eyebrow">
                LINK EXPIRED
              </p>

              <h1>Your link has expired</h1>

              <p className="auth-description">
                Verification links are time-limited to protect
                your account. Request a fresh link to continue.
              </p>

              <ResendVerificationPanel
                title={resendPanelTitle}
                description={resendPanelDescription}
                email={resendEmail}
                resendStatus={resendStatus}
                turnstileToken={turnstileToken}
                turnstileError={turnstileError}
                captchaInstance={captchaInstance}
                pageMessage={pageMessage}
                onEmailChange={(value) => {
                  setResendEmail(value);
                  setPageMessage(null);
                }}
                onTurnstileVerify={(token) => {
                  setTurnstileToken(token);
                  setTurnstileError(null);
                }}
                onTurnstileExpire={() => {
                  setTurnstileToken("");
                  setTurnstileError(
                    "Security verification expired. Please complete it again.",
                  );
                }}
                onTurnstileError={() => {
                  setTurnstileToken("");
                  setTurnstileError(
                    "Security verification could not load. Please try again.",
                  );
                }}
                onSubmit={handleResend}
                onRetry={resetResendForm}
              />

              <p className="auth-footer-text">
                <Link to="/login" className="auth-inline-link">
                  Return to sign in
                </Link>
              </p>
            </div>
          )}

          {status === "failed" && (
            <div className="auth-form-content auth-completion-state">
              <span className="auth-icon-badge auth-error-icon">
                <XCircle size={28} />
              </span>

              <p className="auth-eyebrow">
                VERIFICATION INTERRUPTED
              </p>

              <h1>We couldn't verify your email</h1>

              <p className="auth-description">
                A temporary problem prevented verification.
                You can try again or request a new verification
                email.
              </p>

              {error && (
                <div
                  className="auth-error-message"
                  role="alert"
                >
                  {error.message}
                </div>
              )}

              <button
                type="button"
                className="auth-secondary-button"
                onClick={() => window.location.reload()}
                disabled={isSubmitting}
              >
                <RefreshCw size={17} />
                Try again
              </button>

              <Link
                to="/login"
                className="auth-inline-link"
              >
                Return to sign in
              </Link>
            </div>
          )}
        </div>

        <footer className="auth-legal-footer">
          <span>
            © {new Date().getFullYear()} DriveOptima Global
          </span>

          <div>
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
            <Link to="/support">Support</Link>
          </div>
        </footer>
      </section>
    </main>
  );
}

interface ResendVerificationPanelProps {
  title: string;
  description: string;
  email: string;
  resendStatus: ResendStatus;
  turnstileToken: string;
  turnstileError: string | null;
  captchaInstance: number;
  pageMessage: string | null;
  onEmailChange: (value: string) => void;
  onTurnstileVerify: (token: string) => void;
  onTurnstileExpire: () => void;
  onTurnstileError: () => void;
  onSubmit: () => void;
  onRetry: () => void;
}

function ResendVerificationPanel({
  title,
  description,
  email,
  resendStatus,
  turnstileToken,
  turnstileError,
  captchaInstance,
  pageMessage,
  onEmailChange,
  onTurnstileVerify,
  onTurnstileExpire,
  onTurnstileError,
  onSubmit,
  onRetry,
}: ResendVerificationPanelProps) {
  const isSending = resendStatus === "sending";
  const isSent = resendStatus === "sent";

  return (
    <div className="auth-resend-panel">
      <h2>{title}</h2>

      <p>{description}</p>

      {isSent ? (
        <>
          <div
            className="auth-success-message"
            role="status"
            aria-live="polite"
          >
            If an eligible account exists, verification
            instructions will be sent to that address.
          </div>

          <button
            type="button"
            className="auth-secondary-button"
            onClick={onRetry}
          >
            <RefreshCw size={17} />
            Request another link
          </button>
        </>
      ) : (
        <>
          <div className="auth-field">
            <label htmlFor="verification-email">
              Email address
            </label>

            <div className="auth-input-wrapper">
              <Mail
                size={18}
                className="auth-input-icon"
              />

              <input
                id="verification-email"
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                value={email}
                onChange={(event) =>
                  onEmailChange(event.target.value)
                }
                disabled={isSending}
              />
            </div>
          </div>

          {pageMessage && (
            <p
              className="auth-field-hint auth-field-hint-error"
              role="alert"
            >
              {pageMessage}
            </p>
          )}

          <div className="auth-captcha-section">
            <TurnstileWidget
              key={captchaInstance}
              action="resend_verification"
              theme="light"
              size="flexible"
              onVerify={onTurnstileVerify}
              onExpire={onTurnstileExpire}
              onError={onTurnstileError}
            />
          </div>

          {turnstileError && (
            <p
              className="auth-field-hint auth-field-hint-error"
              role="alert"
            >
              {turnstileError}
            </p>
          )}

          <button
            type="button"
            className="auth-primary-button"
            onClick={onSubmit}
            disabled={isSending || !turnstileToken}
          >
            {isSending ? (
              <>
                <span className="auth-button-spinner" />
                Sending...
              </>
            ) : (
              <>
                Send verification email
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </>
      )}
    </div>
  );
}
