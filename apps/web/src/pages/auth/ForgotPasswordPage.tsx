import { useState, type FormEvent } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  LoaderCircle,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuthForms } from "./hooks/useAuthForms";
import TurnstileWidget from "./components/TurnstileWidget";

export default function ForgotPasswordPage() {
  const {
    forgotPassword,
    isSubmitting,
    error,
    clearError,
  } = useAuthForms();

  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [captchaInstance, setCaptchaInstance] = useState(0);
  const [captchaError, setCaptchaError] = useState("");

  const normalizedEmail = email.trim().toLowerCase();

  const validEmail =
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail);

  const canSubmit =
    validEmail &&
    Boolean(turnstileToken) &&
    !isSubmitting;

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (!canSubmit) return;

    const token = turnstileToken;

    // Turnstile tokens are single-use. Remove the current
    // token immediately and request a fresh challenge afterward.
    setTurnstileToken("");
    setCaptchaError("");
    setCaptchaInstance((current) => current + 1);
    clearError();

    try {
      await forgotPassword({
        email: normalizedEmail,
        turnstileToken: token,
      });

      setSubmitted(true);
    } catch {
      // The hook exposes request errors to the form.
      // A fresh Turnstile challenge is already being loaded.
    }
  };

  return (
    <main className="auth-page auth-recovery-page">
      <div className="auth-background-decoration" aria-hidden="true">
        <span className="auth-orb auth-orb-one" />
        <span className="auth-orb auth-orb-two" />
        <span className="auth-grid-pattern" />
      </div>

      <section className="auth-card auth-recovery-card">
        <Link
          to="/login"
          className="auth-back-link"
        >
          <ArrowLeft size={16} />
          Back to sign in
        </Link>

        <div className="auth-brand">
          <img src="/driveoptima-brand.png" alt="DriveOptima" className="auth-brand-logo" />

          <span>DRIVEOPTIMA</span>
        </div>

        {!submitted ? (
          <>
            <div className="auth-heading">
              <div className="auth-heading-icon">
                <Mail size={23} />
              </div>

              <span className="auth-eyebrow">
                ACCOUNT RECOVERY
              </span>

              <h1>Forgot your password?</h1>

              <p className="auth-description">
                Enter the email address associated with
                your account. If it is registered, we will
                send instructions to reset your password.
              </p>
            </div>

            <form
              className="auth-form"
              onSubmit={(event) => void handleSubmit(event)}
              noValidate
            >
              <div className="auth-field">
                <label htmlFor="recovery-email">
                  Email address
                </label>

                <div className="auth-input-wrap">
                  <Mail
                    size={17}
                    className="auth-input-icon"
                  />

                  <input
                    id="recovery-email"
                    type="email"
                    name="email"
                    autoComplete="email"
                    placeholder="name@company.com"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);

                      if (error) clearError();
                    }}
                    required
                    maxLength={254}
                    disabled={isSubmitting}
                    aria-invalid={
                      email.length > 0 && !validEmail
                    }
                    aria-describedby="recovery-email-help"
                  />
                </div>

                <span
                  id="recovery-email-help"
                  className="auth-field-hint"
                >
                  Use the email address you registered with.
                </span>
              </div>

              <div className="auth-captcha-section">
                <div className="auth-captcha-heading">
                  <ShieldCheck size={15} />
                  <span>Security verification</span>
                </div>

                <TurnstileWidget
                  key={captchaInstance}
                  action="forgot_password"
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
                      "Security verification could not be completed. Please retry.",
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

                <span className="auth-field-hint">
                  Complete the security check before requesting
                  password recovery.
                </span>
              </div>

              {error && (
                <div
                  className="auth-error-message"
                  role="alert"
                >
                  {error.message}
                </div>
              )}

              <button
                type="submit"
                className="auth-primary-button"
                disabled={!canSubmit}
              >
                {isSubmitting ? (
                  <>
                    <LoaderCircle
                      size={17}
                      className="auth-spinner"
                    />
                    Sending instructions...
                  </>
                ) : (
                  <>
                    Send recovery instructions
                    <ArrowLeft
                      size={16}
                      className="auth-button-arrow"
                    />
                  </>
                )}
              </button>
            </form>
          </>
        ) : (
          <div
            className="auth-success-state"
            role="status"
            aria-live="polite"
          >
            <div className="auth-success-icon">
              <CheckCircle2 size={34} />
            </div>

            <span className="auth-eyebrow">
              REQUEST RECEIVED
            </span>

            <h1>Check your inbox</h1>

            <p>
              If an account is associated with{" "}
              <strong>{normalizedEmail}</strong>, password
              recovery instructions will arrive shortly.
            </p>

            <div className="auth-security-note">
              <ShieldCheck size={17} />
              <span>
                For security, we use the same confirmation
                message whether or not an account exists.
              </span>
            </div>

            <button
              type="button"
              className="auth-secondary-button"
              onClick={() => {
                setSubmitted(false);
                setEmail("");
                setTurnstileToken("");
                setCaptchaError("");
                setCaptchaInstance((current) => current + 1);
                clearError();
              }}
            >
              Try another email address
            </button>
          </div>
        )}

        <div className="auth-card-footer">
          <ShieldCheck size={14} />
          <span>
            Your account recovery is protected by
            DriveOptima security controls.
          </span>
        </div>
      </section>

      <footer className="auth-page-footer">
        <span>© {new Date().getFullYear()} DriveOptima Global</span>
        <span>Secure fleet intelligence platform</span>
      </footer>
    </main>
  );
}
