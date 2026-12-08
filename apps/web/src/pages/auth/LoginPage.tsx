import {
  useCallback,
  useState,
  type FormEvent,
} from "react";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Truck,
} from "lucide-react";
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";

import { useAuth } from "../../hooks/useAuth";
import { useAuthForms } from "./hooks/useAuthForms";
import { MfaChallengeCard } from "./components/MfaChallengeCard";
import TurnstileWidget from "./components/TurnstileWidget";
import GoogleAuthButton from "./components/GoogleAuthButton";

interface LoginFormState {
  email: string;
  password: string;
  rememberMe: boolean;
}

interface MfaChallenge {
  challengeId: string;
  method?: "email" | "authenticator" | "sms";
  maskedDestination?: string;
  expiresAt?: string;
  resendAvailableAt?: string;
}

interface LoginSuccess {
  requiresMfa?: false;
  authenticated?: boolean;
  user?: unknown;
}

interface LoginMfaRequired {
  requiresMfa: true;
  challenge: MfaChallenge;
}

type LoginResult = LoginSuccess | LoginMfaRequired | void;

interface LocationState {
  from?: {
    pathname?: string;
    search?: string;
  };
  message?: string;
}

const initialForm: LoginFormState = {
  email: "",
  password: "",
  rememberMe: true,
};

function isMfaResult(
  result: LoginResult,
): result is LoginMfaRequired {
  return Boolean(
    result &&
      typeof result === "object" &&
      "requiresMfa" in result &&
      result.requiresMfa === true &&
      "challenge" in result &&
      result.challenge &&
      typeof result.challenge.challengeId === "string",
  );
}

function getSafeReturnPath(
  pathname?: string,
  search?: string,
): string {
  if (
    !pathname ||
    !pathname.startsWith("/") ||
    pathname.startsWith("//") ||
    pathname.startsWith("/auth")
  ) {
    return "/dashboard";
  }

  return `${pathname}${search ?? ""}`;
}

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const auth = useAuth();

  const {
    login,
    isSubmitting,
    error,
    clearError,
  } = useAuthForms();

  const locationState = location.state as LocationState | null;

  const returnPath = getSafeReturnPath(
    locationState?.from?.pathname,
    locationState?.from?.search,
  );

  const [form, setForm] = useState<LoginFormState>(initialForm);
  const [showPassword, setShowPassword] = useState(false);
  const [mfaChallenge, setMfaChallenge] =
    useState<MfaChallenge | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [captchaError, setCaptchaError] = useState("");
  const [captchaInstance, setCaptchaInstance] = useState(0);

  const isAuthenticated = Boolean(
    auth &&
      "user" in auth &&
      auth.user,
  );

  const updateField = useCallback(
    <K extends keyof LoginFormState>(
      field: K,
      value: LoginFormState[K],
    ) => {
      setForm((current) => ({
        ...current,
        [field]: value,
      }));

      if (formError) {
        setFormError(null);
      }

      clearError();
    },
    [clearError, formError],
  );

  const validate = (): boolean => {
    const email = form.email.trim();

    if (!email) {
      setFormError("Enter your work email address.");
      return false;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFormError("Enter a valid email address.");
      return false;
    }

    if (!form.password) {
      setFormError("Enter your password.");
      return false;
    }

    if (!turnstileToken) {
      setCaptchaError(
        "Complete the security verification before signing in.",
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
    setCaptchaError("");
    clearError();

    if (isSubmitting || !validate()) {
      return;
    }

    const token = turnstileToken;

    // Turnstile tokens are single-use. Reset immediately so
    // failed attempts cannot reuse the same token.
    setTurnstileToken("");
    setCaptchaInstance((current) => current + 1);

    try {
      const result = (await login({
        email: form.email.trim().toLowerCase(),
        password: form.password,
        rememberMe: form.rememberMe,
        turnstileToken: token,
      })) as LoginResult;

      if (isMfaResult(result)) {
        setMfaChallenge(result.challenge);
        return;
      }

      navigate(returnPath, {
        replace: true,
      });
    } catch {
      // The authentication hook owns request-level error state.
      // The CAPTCHA challenge is refreshed for another attempt.
    }
  };

  const handleMfaSuccess = () => {
    setMfaChallenge(null);

    navigate(returnPath, {
      replace: true,
    });
  };

  if (isAuthenticated && !mfaChallenge) {
    return <Navigate to={returnPath} replace />;
  }

  return (
    <main className="auth-page auth-login-page">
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

        <div className="auth-card auth-login-card">
          {mfaChallenge ? (
            <div className="auth-form-content">
              <div className="auth-heading">
                <span className="auth-icon-badge">
                  <ShieldCheck size={25} />
                </span>

                <p className="auth-eyebrow">
                  ADDITIONAL VERIFICATION
                </p>

                <h1>Verify your identity</h1>

                <p className="auth-description">
                  Your account requires an additional security
                  check before you can access your workspace.
                </p>
              </div>

              <MfaChallengeCard
                challengeId={mfaChallenge.challengeId}
                method={mfaChallenge.method}
                maskedDestination={mfaChallenge.maskedDestination}
                expiresAt={mfaChallenge.expiresAt}
                onSuccess={handleMfaSuccess}
                onCancel={() => {
                  setMfaChallenge(null);
                  setFormError(null);
                  setTurnstileToken("");
                  setCaptchaInstance((current) => current + 1);
                }}
              />
            </div>
          ) : (
            <div className="auth-form-content">
              <div className="auth-heading">
                <span className="auth-icon-badge">
                  <LockKeyhole size={24} />
                </span>

                <p className="auth-eyebrow">
                  SECURE WORKSPACE ACCESS
                </p>

                <h1>Welcome back</h1>

                <p className="auth-description">
                  Sign in to manage your fleet, operations,
                  logistics and mobility network.
                </p>
              </div>

              {locationState?.message && (
                <div
                  className="auth-success-message"
                  role="status"
                >
                  {locationState.message}
                </div>
              )}

              {(formError || error) && (
                <div
                  className="auth-error-message"
                  role="alert"
                  aria-live="polite"
                >
                  {formError || error?.message}
                </div>
              )}

              <div className="auth-google-section">
                <GoogleAuthButton intent="login" />
                <div className="auth-divider">
                  <span>OR CONTINUE WITH EMAIL</span>
                </div>
              </div>

              <form
                className="auth-form"
                onSubmit={(event) => void handleSubmit(event)}
                noValidate
              >
                <div className="auth-field">
                  <label htmlFor="login-email">
                    Work email
                  </label>

                  <div className="auth-input-wrapper">
                    <Mail
                      size={18}
                      className="auth-input-icon"
                      aria-hidden="true"
                    />

                    <input
                      id="login-email"
                      name="email"
                      type="email"
                      autoComplete="username"
                      placeholder="you@company.com"
                      value={form.email}
                      onChange={(event) =>
                        updateField("email", event.target.value)
                      }
                      disabled={isSubmitting}
                      required
                      autoFocus
                      maxLength={254}
                    />
                  </div>
                </div>

                <div className="auth-field">
                  <div className="auth-label-row">
                    <label htmlFor="login-password">
                      Password
                    </label>

                    <Link
                      to="/forgot-password"
                      className="auth-inline-link"
                    >
                      Forgot password?
                    </Link>
                  </div>

                  <div className="auth-input-wrapper">
                    <LockKeyhole
                      size={18}
                      className="auth-input-icon"
                      aria-hidden="true"
                    />

                    <input
                      id="login-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={form.password}
                      onChange={(event) =>
                        updateField("password", event.target.value)
                      }
                      disabled={isSubmitting}
                      required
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
                      aria-pressed={showPassword}
                    >
                      {showPassword ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>
                  </div>
                </div>

                <div className="auth-form-options">
                  <label className="auth-checkbox-label">
                    <input
                      type="checkbox"
                      checked={form.rememberMe}
                      onChange={(event) =>
                        updateField(
                          "rememberMe",
                          event.target.checked,
                        )
                      }
                      disabled={isSubmitting}
                    />

                    <span>Keep me signed in</span>
                  </label>

                  <span className="auth-security-note">
                    <ShieldCheck size={14} />
                    Protected session
                  </span>
                </div>

                <div className="auth-captcha-section">
                  <div className="auth-captcha-heading">
                    <ShieldCheck size={15} />
                    <span>Security verification</span>
                  </div>

                  <TurnstileWidget
                    key={captchaInstance}
                    action="login"
                    theme="light"
                    size="flexible"
                    onVerify={(token) => {
                      setTurnstileToken(token);
                      setCaptchaError("");
                    }}
                    onExpire={() => {
                      setTurnstileToken("");
                      setCaptchaError(
                        "Security verification expired. Please verify again.",
                      );
                    }}
                    onError={() => {
                      setTurnstileToken("");
                      setCaptchaError(
                        "Security verification failed. Please retry.",
                      );
                    }}
                  />

                  {captchaError && (
                    <p
                      className="auth-field-error"
                      role="alert"
                    >
                      {captchaError}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  className="auth-primary-button"
                  disabled={isSubmitting || !turnstileToken}
                >
                  {isSubmitting ? (
                    <>
                      <span className="auth-button-spinner" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      Sign in to workspace
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              </form>

              <div className="auth-divider">
                <span>NEW TO DRIVEOPTIMA?</span>
              </div>

              <p className="auth-footer-text">
                Don't have an account?{" "}
                <Link to="/signup" className="auth-inline-link">
                  Create your workspace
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
