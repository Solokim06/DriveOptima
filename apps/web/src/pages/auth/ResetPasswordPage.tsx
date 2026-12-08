import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";
import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import TurnstileWidget from "./components/TurnstileWidget";
import { useAuthForms } from "./hooks/useAuthForms";
import { PasswordStrengthMeter } from "./components/PasswordStrengthMeter";

interface PasswordRequirements {
  minLength: boolean;
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasNumber: boolean;
  hasSymbol: boolean;
  hasVariety: boolean;
}

function evaluatePassword(password: string): PasswordRequirements {
  return {
    minLength: password.length >= 8,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSymbol: /[^A-Za-z0-9]/.test(password),
    hasVariety:
      new Set(password).size >= 8 &&
      !/(.)\1{3,}/.test(password),
  };
}

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const {
    resetPassword,
    isSubmitting,
    error,
    clearError,
  } = useAuthForms();

  const [token, setToken] = useState<string | null>(null);
  const [tokenError, setTokenError] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);

  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileError, setTurnstileError] = useState<string | null>(null);
  const [captchaInstance, setCaptchaInstance] = useState(0);

  useEffect(() => {
    const suppliedToken = searchParams.get("token")?.trim();

    if (!suppliedToken || suppliedToken.length > 4096) {
      setTokenError(
        "This password reset link is invalid or incomplete. Request a new one to continue.",
      );
      return;
    }

    setToken(suppliedToken);

    // Remove the sensitive token from the visible URL and browser history.
    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete("token");

    window.history.replaceState(
      window.history.state,
      "",
      `${cleanUrl.pathname}${cleanUrl.search}${cleanUrl.hash}`,
    );
  }, [searchParams]);

  const requirements = useMemo(
    () => evaluatePassword(password),
    [password],
  );

  const requirementItems = [
    {
      key: "minLength",
      label: "At least 12 characters",
    },
    {
      key: "hasUppercase",
      label: "One uppercase letter",
    },
    {
      key: "hasLowercase",
      label: "One lowercase letter",
    },
    {
      key: "hasNumber",
      label: "One number",
    },
    {
      key: "hasSymbol",
      label: "One special character",
    },
    {
      key: "hasVariety",
      label: "Good character variety",
    },
  ] as const;

  const allRequirementsMet = Object.values(requirements).every(Boolean);
  const passwordsMatch =
    confirmPassword.length > 0 &&
    password === confirmPassword;

  const validate = (): boolean => {
    if (!token) {
      setFormError("A valid reset token is required.");
      return false;
    }

    if (!allRequirementsMet) {
      setFormError(
        "Your new password does not meet all security requirements.",
      );
      return false;
    }

    if (!passwordsMatch) {
      setFormError("Your password confirmation does not match.");
      return false;
    }

    if (!turnstileToken) {
      setTurnstileError(
        "Complete the security verification before continuing.",
      );
      return false;
    }

    return true;
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    setFormError(null);
    setTurnstileError(null);
    clearError();

    if (!validate()) {
      return;
    }

    try {
      await resetPassword({
        token: token!,
        password,
        confirmPassword,
        turnstileToken,
      });

      setPassword("");
      setConfirmPassword("");
      setToken(null);
      setTurnstileToken("");
      setCompleted(true);
    } catch {
      // The authentication hook owns request-level error state.
      // A failed request requires a fresh CAPTCHA token.
      setTurnstileToken("");
      setCaptchaInstance((current) => current + 1);
    }
  };

  const updatePassword = (value: string) => {
    setPassword(value);
    setFormError(null);
    clearError();
  };

  return (
    <main className="auth-page auth-reset-password-page">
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

        <div className="auth-card auth-reset-card">
          {completed ? (
            <div className="auth-form-content auth-completion-state">
              <span className="auth-icon-badge auth-success-icon">
                <CheckCircle2 size={28} />
              </span>

              <p className="auth-eyebrow">PASSWORD UPDATED</p>

              <h1>You're all set</h1>

              <p className="auth-description">
                Your password has been changed successfully.
                You can now sign in using your new credentials.
              </p>

              <button
                type="button"
                className="auth-primary-button"
                onClick={() =>
                  navigate("/login", {
                    replace: true,
                    state: {
                      message:
                        "Your password has been updated. Sign in with your new password.",
                    },
                  })
                }
              >
                Continue to sign in
                <ArrowRight size={18} />
              </button>
            </div>
          ) : (
            <div className="auth-form-content">
              <div className="auth-heading">
                <span className="auth-icon-badge">
                  <ShieldCheck size={25} />
                </span>

                <p className="auth-eyebrow">
                  ACCOUNT SECURITY
                </p>

                <h1>Set a new password</h1>

                <p className="auth-description">
                  Choose a strong password to secure your
                  DriveOptima account.
                </p>
              </div>

              {(tokenError || formError || error) && (
                <div
                  className="auth-error-message"
                  role="alert"
                  aria-live="polite"
                >
                  {tokenError || formError || error?.message}
                </div>
              )}

              {tokenError ? (
                <div className="auth-form-content">
                  <p className="auth-description">
                    Reset links can expire or may already have
                    been used. Request a fresh link to protect
                    your account.
                  </p>

                  <Link
                    to="/forgot-password"
                    className="auth-primary-button"
                  >
                    Request a new reset link
                    <ArrowRight size={18} />
                  </Link>
                </div>
              ) : (
                <form
                  className="auth-form"
                  onSubmit={handleSubmit}
                  noValidate
                >
                  <div className="auth-field">
                    <label htmlFor="reset-password">
                      New password
                    </label>

                    <div className="auth-input-wrapper">
                      <LockKeyhole
                        size={18}
                        className="auth-input-icon"
                        aria-hidden="true"
                      />

                      <input
                        id="reset-password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        placeholder="Create a strong password"
                        value={password}
                        onChange={(event) =>
                          updatePassword(event.target.value)
                        }
                        disabled={isSubmitting}
                        minLength={8}
                        maxLength={128}
                        required
                        autoFocus
                      />

                      <button
                        type="button"
                        className="auth-password-toggle"
                        onClick={() =>
                          setShowPassword((visible) => !visible)
                        }
                        aria-label={
                          showPassword
                            ? "Hide password"
                            : "Show password"
                        }
                      >
                        {showPassword ? (
                          <EyeOff size={18} />
                        ) : (
                          <Eye size={18} />
                        )}
                      </button>
                    </div>
                  </div>

                  <PasswordStrengthMeter
                    password={password}
                    minLength={8}
                  />

                  <div className="auth-field">
                    <label htmlFor="reset-confirm-password">
                      Confirm new password
                    </label>

                    <div className="auth-input-wrapper">
                      <LockKeyhole
                        size={18}
                        className="auth-input-icon"
                        aria-hidden="true"
                      />

                      <input
                        id="reset-confirm-password"
                        name="confirmPassword"
                        type={
                          showConfirmation ? "text" : "password"
                        }
                        autoComplete="new-password"
                        placeholder="Enter your new password again"
                        value={confirmPassword}
                        onChange={(event) => {
                          setConfirmPassword(event.target.value);
                          setFormError(null);
                          clearError();
                        }}
                        disabled={isSubmitting}
                        maxLength={128}
                        required
                      />

                      <button
                        type="button"
                        className="auth-password-toggle"
                        onClick={() =>
                          setShowConfirmation((visible) => !visible)
                        }
                        aria-label={
                          showConfirmation
                            ? "Hide confirmation"
                            : "Show confirmation"
                        }
                      >
                        {showConfirmation ? (
                          <EyeOff size={18} />
                        ) : (
                          <Eye size={18} />
                        )}
                      </button>
                    </div>

                    {confirmPassword.length > 0 && (
                      <span
                        className={
                          passwordsMatch
                            ? "auth-field-hint auth-field-hint-success"
                            : "auth-field-hint auth-field-hint-error"
                        }
                        role="status"
                      >
                        {passwordsMatch
                          ? "Passwords match"
                          : "Passwords do not match"}
                      </span>
                    )}
                  </div>

                  <div className="auth-captcha-section">
                    <TurnstileWidget
                      key={captchaInstance}
                      action="reset_password"
                      theme="light"
                      size="flexible"
                      onVerify={(captchaToken) => {
                        setTurnstileToken(captchaToken);
                        setTurnstileError(null);
                      }}
                      onExpire={() => {
                        setTurnstileToken("");
                        setTurnstileError(
                          "Security verification expired. Please complete it again.",
                        );
                      }}
                      onError={() => {
                        setTurnstileToken("");
                        setTurnstileError(
                          "Security verification could not load. Please try again.",
                        );
                      }}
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
                    type="submit"
                    className="auth-primary-button"
                    disabled={
                      isSubmitting ||
                      !token ||
                      !allRequirementsMet ||
                      !passwordsMatch ||
                      !turnstileToken
                    }
                  >
                    {isSubmitting ? (
                      <>
                        <span className="auth-button-spinner" />
                        Updating password...
                      </>
                    ) : (
                      <>
                        Update password
                        <ArrowRight size={18} />
                      </>
                    )}
                  </button>
                </form>
              )}

              <p className="auth-footer-text">
                Remember your password?{" "}
                <Link to="/login" className="auth-inline-link">
                  Back to sign in
                </Link>
              </p>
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
