import {
  useMemo,
  useState,
  type FormEvent,
} from "react";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import { useAuthForms } from "./hooks/useAuthForms";
import {
  PasswordStrengthMeter,
  passwordMeetsRequirements,
} from "./components/PasswordStrengthMeter";
import { MfaChallengeCard } from "./components/MfaChallengeCard";
import TurnstileWidget from "./components/TurnstileWidget";
import GoogleAuthButton from "./components/GoogleAuthButton";

interface SignUpFormState {
  fullName: string;
  email: string;
  organizationName: string;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
}

interface SignupChallenge {
  challengeId: string;
  method: "email" | "authenticator" | "sms";
  maskedDestination?: string;
  expiresAt: string;
  resendAvailableAt?: string;
}

interface SignupResult {
  requiresEmailOtp?: boolean;
  requires_email_otp?: boolean;
  challenge?: SignupChallenge;
  email_challenge?: SignupChallenge;
  message?: string;
}

const initialForm: SignUpFormState = {
  fullName: "",
  email: "",
  organizationName: "",
  password: "",
  confirmPassword: "",
  acceptTerms: false,
};

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;

function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function getSignupChallenge(
  result: SignupResult,
): SignupChallenge | null {
  const challenge = result.challenge ?? result.email_challenge;

  if (
    !challenge ||
    typeof challenge.challengeId !== "string" ||
    typeof challenge.expiresAt !== "string"
  ) {
    return null;
  }

  return challenge;
}

export default function SignUpPage() {
  const navigate = useNavigate();

  const {
    signup,
    isSubmitting,
    error,
    clearError,
  } = useAuthForms();

  const [form, setForm] =
    useState<SignUpFormState>(initialForm);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] =
    useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [signupChallenge, setSignupChallenge] =
    useState<SignupChallenge | null>(null);
  const [verified, setVerified] = useState(false);

  const [turnstileToken, setTurnstileToken] = useState("");
  const [captchaError, setCaptchaError] = useState("");
  const [captchaInstance, setCaptchaInstance] = useState(0);

  const normalizedEmail = form.email.trim().toLowerCase();

  const passwordsMatch = useMemo(
    () =>
      form.confirmPassword.length > 0 &&
      form.password === form.confirmPassword,
    [form.password, form.confirmPassword],
  );

  const passwordLengthValid =
    form.password.length >= MIN_PASSWORD_LENGTH &&
    form.password.length <= MAX_PASSWORD_LENGTH;

  const passwordRequirementsMet = passwordMeetsRequirements(
    form.password,
    MIN_PASSWORD_LENGTH,
  );

  const updateField = <K extends keyof SignUpFormState>(
    field: K,
    value: SignUpFormState[K],
  ) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setFormError(null);
    clearError();
  };

  const validate = (): boolean => {
    if (form.fullName.trim().length < 2) {
      setFormError("Enter your full name.");
      return false;
    }

    if (form.fullName.trim().length > 120) {
      setFormError("Your name must be 120 characters or fewer.");
      return false;
    }

    if (!validateEmail(normalizedEmail)) {
      setFormError("Enter a valid work email address.");
      return false;
    }

    if (form.organizationName.trim().length > 160) {
      setFormError(
        "Organization name must be 160 characters or fewer.",
      );
      return false;
    }

    if (form.password.length < MIN_PASSWORD_LENGTH) {
      setFormError(
        `Your password must contain at least ${MIN_PASSWORD_LENGTH} characters.`,
      );
      return false;
    }

    if (form.password.length > MAX_PASSWORD_LENGTH) {
      setFormError(
        `Your password cannot exceed ${MAX_PASSWORD_LENGTH} characters.`,
      );
      return false;
    }

    if (!passwordRequirementsMet) {
      setFormError(
        "Your password must meet all six security requirements.",
      );
      return false;
    }

    if (form.password !== form.confirmPassword) {
      setFormError("Your passwords do not match.");
      return false;
    }

    if (!form.acceptTerms) {
      setFormError(
        "You must accept the Terms of Service and Privacy Policy to continue.",
      );
      return false;
    }

    if (!turnstileToken) {
      setCaptchaError(
        "Complete the security verification before creating your account.",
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

    // Turnstile tokens are single-use.
    setTurnstileToken("");
    setCaptchaInstance((current) => current + 1);

    try {
      const result = (await signup({
        fullName: form.fullName.trim(),
        email: normalizedEmail,
        password: form.password,
        confirmPassword: form.confirmPassword,
        organizationName:
          form.organizationName.trim() || undefined,
        turnstileToken: token,
      })) as SignupResult;

      const requiresOtp =
        result.requiresEmailOtp ??
        result.requires_email_otp ??
        false;

      const challenge = getSignupChallenge(result);

      if (requiresOtp && challenge) {
        setSignupChallenge(challenge);

        // Do not keep the password in component state while
        // the user is completing the email verification step.
        setForm((current) => ({
          ...current,
          password: "",
          confirmPassword: "",
        }));

        return;
      }

      if (requiresOtp && !challenge) {
        setFormError(
          "Registration was received, but the verification challenge could not be loaded. Please contact support before trying again.",
        );
        return;
      }

      // Registration must not silently bypass the agreed
      // email-verification requirement.
      setFormError(
        "The registration service did not return an email verification challenge. Your account has not been confirmed. Please contact support.",
      );
    } catch {
      // The authentication hook owns request-level error state.
    }
  };

  const handleOtpSuccess = () => {
    setSignupChallenge(null);
    setVerified(true);
  };

  if (verified) {
    return (
      <main className="auth-page auth-signup-page">
        <section className="auth-shell auth-signup-shell">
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

          <div className="auth-card auth-signup-card">
            <div className="auth-form-content auth-completion-state">
              <span className="auth-icon-badge auth-success-icon">
                <CheckCircle2 size={28} />
              </span>

              <p className="auth-eyebrow">
                EMAIL VERIFIED
              </p>

              <h1>Your account is verified</h1>

              <p className="auth-description">
                Your email address has been successfully
                verified. You can now sign in to continue
                setting up your DriveOptima workspace.
              </p>

              <strong className="auth-submitted-email">
                {normalizedEmail}
              </strong>

              <button
                type="button"
                className="auth-primary-button"
                onClick={() => navigate("/login", {
                  replace: true,
                  state: {
                    message: "Your email has been verified. You can now sign in.",
                  },
                })}
              >
                Continue to sign in
                <ArrowRight size={18} />
              </button>
            </div>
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

  return (
    <main className="auth-page auth-signup-page">
      <section className="auth-shell auth-signup-shell">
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

        <div className="auth-card auth-signup-card">
          {signupChallenge ? (
            <div className="auth-form-content">
              <div className="auth-heading">
                <span className="auth-icon-badge">
                  <Mail size={25} />
                </span>

                <p className="auth-eyebrow">
                  EMAIL VERIFICATION
                </p>

                <h1>Verify your email</h1>

                <p className="auth-description">
                  We sent a verification code to{" "}
                  <strong>{normalizedEmail}</strong>.
                  Enter the six-digit code to activate
                  your account.
                </p>
              </div>

              <MfaChallengeCard
                purpose="signup"
                challengeId={signupChallenge.challengeId}
                method={signupChallenge.method}
                maskedDestination={
                  signupChallenge.maskedDestination
                }
                expiresAt={signupChallenge.expiresAt}
                resendAvailableAt={
                  signupChallenge.resendAvailableAt
                }
                onSuccess={handleOtpSuccess}
                onCancel={() => {
                  setSignupChallenge(null);
                  setFormError(null);
                }}
              />

              <p className="auth-field-hint">
                Your account remains pending until the
                verification code is successfully confirmed.
              </p>
            </div>
          ) : (
            <div className="auth-form-content">
              <div className="auth-heading">
                <span className="auth-icon-badge">
                  <Building2 size={25} />
                </span>

                <p className="auth-eyebrow">
                  START YOUR MOBILITY WORKSPACE
                </p>

                <h1>Create your account</h1>

                <p className="auth-description">
                  Bring your fleet, people, routes and operations
                  together in one intelligent platform.
                </p>
              </div>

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
                <GoogleAuthButton intent="signup" />
                <div className="auth-divider">
                  <span>OR REGISTER WITH EMAIL</span>
                </div>
              </div>

              <form
                className="auth-form"
                onSubmit={(event) => void handleSubmit(event)}
                noValidate
              >
                <div className="auth-field">
                  <label htmlFor="signup-full-name">
                    Full name
                  </label>

                  <div className="auth-input-wrapper">
                    <UserRound
                      size={18}
                      className="auth-input-icon"
                      aria-hidden="true"
                    />

                    <input
                      id="signup-full-name"
                      name="fullName"
                      type="text"
                      autoComplete="name"
                      placeholder="Your full name"
                      value={form.fullName}
                      onChange={(event) =>
                        updateField("fullName", event.target.value)
                      }
                      disabled={isSubmitting}
                      maxLength={120}
                      required
                      autoFocus
                    />
                  </div>
                </div>

                <div className="auth-field">
                  <label htmlFor="signup-email">
                    Work email
                  </label>

                  <div className="auth-input-wrapper">
                    <Mail
                      size={18}
                      className="auth-input-icon"
                      aria-hidden="true"
                    />

                    <input
                      id="signup-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@company.com"
                      value={form.email}
                      onChange={(event) =>
                        updateField("email", event.target.value)
                      }
                      disabled={isSubmitting}
                      maxLength={254}
                      required
                    />
                  </div>
                </div>

                <div className="auth-field">
                  <label htmlFor="signup-organization">
                    Organization name
                    <span className="auth-optional-label">
                      Optional
                    </span>
                  </label>

                  <div className="auth-input-wrapper">
                    <Building2
                      size={18}
                      className="auth-input-icon"
                      aria-hidden="true"
                    />

                    <input
                      id="signup-organization"
                      name="organizationName"
                      type="text"
                      autoComplete="organization"
                      placeholder="Your company or organization"
                      value={form.organizationName}
                      onChange={(event) =>
                        updateField(
                          "organizationName",
                          event.target.value,
                        )
                      }
                      disabled={isSubmitting}
                      maxLength={160}
                    />
                  </div>
                </div>

                <div className="auth-field">
                  <label htmlFor="signup-password">
                    Password
                  </label>

                  <div className="auth-input-wrapper">
                    <LockKeyhole
                      size={18}
                      className="auth-input-icon"
                      aria-hidden="true"
                    />

                    <input
                      id="signup-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="Create a strong password"
                      value={form.password}
                      onChange={(event) =>
                        updateField("password", event.target.value)
                      }
                      disabled={isSubmitting}
                      minLength={MIN_PASSWORD_LENGTH}
                      maxLength={MAX_PASSWORD_LENGTH}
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
                    >
                      {showPassword ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>
                  </div>

                  <PasswordStrengthMeter
                    password={form.password}
                    minLength={MIN_PASSWORD_LENGTH}
                  />
                </div>

                <div className="auth-field">
                  <label htmlFor="signup-confirm-password">
                    Confirm password
                  </label>

                  <div className="auth-input-wrapper">
                    <LockKeyhole
                      size={18}
                      className="auth-input-icon"
                      aria-hidden="true"
                    />

                    <input
                      id="signup-confirm-password"
                      name="confirmPassword"
                      type={
                        showConfirmation ? "text" : "password"
                      }
                      autoComplete="new-password"
                      placeholder="Enter your password again"
                      value={form.confirmPassword}
                      onChange={(event) =>
                        updateField(
                          "confirmPassword",
                          event.target.value,
                        )
                      }
                      disabled={isSubmitting}
                      maxLength={MAX_PASSWORD_LENGTH}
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

                  {form.confirmPassword.length > 0 && (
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

                <label className="auth-checkbox-label auth-terms-checkbox">
                  <input
                    type="checkbox"
                    checked={form.acceptTerms}
                    onChange={(event) =>
                      updateField(
                        "acceptTerms",
                        event.target.checked,
                      )
                    }
                    disabled={isSubmitting}
                    required
                  />

                  <span>
                    I agree to the{" "}
                    <Link
                      to="/terms"
                      className="auth-inline-link"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Terms of Service
                    </Link>{" "}
                    and{" "}
                    <Link
                      to="/privacy"
                      className="auth-inline-link"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Privacy Policy
                    </Link>.
                  </span>
                </label>

                <div className="auth-captcha-section">
                  <div className="auth-captcha-heading">
                    <ShieldCheck size={15} />
                    <span>Security verification</span>
                  </div>

                  <TurnstileWidget
                    key={captchaInstance}
                    action="signup"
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
                  disabled={
                    isSubmitting ||
                    !form.acceptTerms ||
                    !passwordLengthValid ||
                    !passwordRequirementsMet ||
                    !passwordsMatch ||
                    !turnstileToken
                  }
                >
                  {isSubmitting ? (
                    <>
                      <span className="auth-button-spinner" />
                      Creating account...
                    </>
                  ) : (
                    <>
                      Create your account
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              </form>

              <div className="auth-security-note auth-signup-security">
                <ShieldCheck size={16} />
                Your account is protected by secure authentication
                and encrypted sessions.
              </div>

              <p className="auth-footer-text">
                Already have an account?{" "}
                <Link to="/login" className="auth-inline-link">
                  Sign in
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
