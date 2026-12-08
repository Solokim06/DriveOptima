import { useCallback, useRef, useState } from "react";

/**
 * Authentication form API.
 *
 * All authentication endpoints are expected to be implemented by the
 * backend under /api/v1/auth.
 *
 * Security-critical operations must be independently validated server-side.
 */

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "/api/v1"
).replace(/\/+$/, "");

const AUTH_BASE = "/auth";

const OTP_LENGTH = 6;
const MAX_PASSWORD_LENGTH = 128;

export type MfaMethod =
  | "email"
  | "authenticator"
  | "sms";

export type AuthChallengePurpose =
  | "login"
  | "signup";

export interface AuthChallenge {
  challengeId: string;
  method: MfaMethod;
  maskedDestination?: string;
  expiresAt: string;
  resendAvailableAt?: string;
  attemptsRemaining?: number | undefined;
}

export interface LoginFormInput {
  email: string;
  password: string;
  rememberMe?: boolean;
  turnstileToken?: string;
}

export interface SignupFormInput {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  organizationName?: string;
  turnstileToken?: string;
}

export interface ForgotPasswordInput {
  email: string;
  turnstileToken?: string;
}

export interface ResetPasswordInput {
  token: string;
  password: string;
  confirmPassword: string;
  turnstileToken?: string;
}

export interface VerifyMfaInput {
  challengeId: string;
  code: string;
}

export interface ResendOtpInput {
  challengeId: string;
  turnstileToken?: string;
}

export interface VerifyEmailInput {
  token: string;
}

export interface VerifyEmailOtpInput {
  challengeId: string;
  code: string;
}

export interface ResendVerificationInput {
  email: string;
  turnstileToken?: string;
}

export interface AuthActionResult {
  success: boolean;
  message?: string;
  requiresEmailVerification?: boolean;
  requiresMfa?: boolean;
  userId?: string;
  challenge?: AuthChallenge;
}

export interface SignupResult extends AuthActionResult {
  requiresEmailOtp: boolean;
  challenge?: AuthChallenge;
}

export interface LoginResult extends AuthActionResult {
  requiresMfa: boolean;
  challenge?: AuthChallenge;
}

export interface OtpVerificationResult extends AuthActionResult {
  verified: boolean;
  userId?: string;
}

export interface ResendOtpResult extends AuthActionResult {
  challenge: AuthChallenge;
}

export interface AuthFormErrorDetails {
  code?: string;
  status?: number;
  retryAfter?: number;
  attemptsRemaining?: number | undefined;
  fieldErrors?: Record<string, string>;
}

export class AuthFormError extends Error {
  readonly code: string | undefined;
  readonly status: number | undefined;
  readonly retryAfter: number | undefined;
  readonly attemptsRemaining: number | undefined;
  readonly fieldErrors: Record<string, string> | undefined;

  constructor(
    message: string,
    details: AuthFormErrorDetails = {},
  ) {
    super(message);
    this.name = "AuthFormError";

    this.code = details.code;
    this.status = details.status;
    this.retryAfter = details.retryAfter;
    this.attemptsRemaining = details.attemptsRemaining;
    this.fieldErrors = details.fieldErrors;
  }
}

interface ApiErrorPayload {
  message?: string;
  detail?: string | Array<{
    msg?: string;
    loc?: Array<string | number>;
  }>;
  code?: string;
  retry_after?: number;
  retryAfter?: number;
  attempts_remaining?: number;
  attemptsRemaining?: number;
  errors?: Record<string, string>;
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  idempotencyKey?: boolean;
  signal?: AbortSignal;
}

function getCsrfToken(): string | null {
  if (typeof document === "undefined") {
    return null;
  }

  const metaToken = document.querySelector<HTMLMetaElement>(
    'meta[name="csrf-token"]',
  )?.content;

  if (metaToken) {
    return metaToken;
  }

  const cookiePrefix = "csrf_token=";

  const csrfCookie = document.cookie
    .split(";")
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(cookiePrefix));

  if (!csrfCookie) {
    return null;
  }

  try {
    return decodeURIComponent(
      csrfCookie.slice(cookiePrefix.length),
    );
  } catch {
    return null;
  }
}

function createIdempotencyKey(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  return [
    Date.now().toString(36),
    Math.random().toString(36).slice(2),
    Math.random().toString(36).slice(2),
  ].join("-");
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function validateEmail(email: string): void {
  const normalized = normalizeEmail(email);

  if (
    normalized.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)
  ) {
    throw new AuthFormError(
      "Enter a valid email address.",
      { code: "INVALID_EMAIL" },
    );
  }
}

function validatePassword(password: string): void {
  if (
    password.length < 12 ||
    password.length > MAX_PASSWORD_LENGTH
  ) {
    throw new AuthFormError(
      "Your password must contain between 12 and 128 characters.",
      { code: "INVALID_PASSWORD_LENGTH" },
    );
  }

  if (!/[a-z]/.test(password)) {
    throw new AuthFormError(
      "Your password must contain a lowercase letter.",
      { code: "PASSWORD_POLICY_FAILED" },
    );
  }

  if (!/[A-Z]/.test(password)) {
    throw new AuthFormError(
      "Your password must contain an uppercase letter.",
      { code: "PASSWORD_POLICY_FAILED" },
    );
  }

  if (!/\d/.test(password)) {
    throw new AuthFormError(
      "Your password must contain a number.",
      { code: "PASSWORD_POLICY_FAILED" },
    );
  }

  if (!/[^A-Za-z0-9]/.test(password)) {
    throw new AuthFormError(
      "Your password must contain a special character.",
      { code: "PASSWORD_POLICY_FAILED" },
    );
  }
}

function validateTurnstileToken(
  token: string | undefined,
): void {
  if (!token || token.trim().length === 0) {
    throw new AuthFormError(
      "Complete the security verification before continuing.",
      { code: "TURNSTILE_REQUIRED" },
    );
  }

  if (token.length > 2048) {
    throw new AuthFormError(
      "The security verification token is invalid. Please try again.",
      { code: "TURNSTILE_INVALID" },
    );
  }
}

function validateOtp(code: string): void {
  if (!new RegExp(`^\\d{${OTP_LENGTH}}$`).test(code)) {
    throw new AuthFormError(
      "Enter the complete six-digit verification code.",
      { code: "INVALID_OTP_FORMAT" },
    );
  }
}

function getApiErrorMessage(
  payload: ApiErrorPayload | null,
  status: number,
): string {
  if (payload?.message) {
    return payload.message;
  }

  if (typeof payload?.detail === "string") {
    return payload.detail;
  }

  if (Array.isArray(payload?.detail)) {
    const firstError = payload.detail.find(
      (item) => typeof item.msg === "string",
    );

    if (firstError?.msg) {
      return firstError.msg;
    }
  }

  switch (status) {
    case 400:
      return "The submitted information is invalid.";
    case 401:
      return "The supplied credentials could not be verified.";
    case 403:
      return "This action is not permitted.";
    case 404:
      return "The requested authentication resource was not found.";
    case 409:
      return "This request conflicts with the current account state.";
    case 422:
      return "Some of the submitted information needs correction.";
    case 429:
      return "Too many attempts. Please wait before trying again.";
    case 500:
    case 502:
    case 503:
    case 504:
      return "The authentication service is temporarily unavailable.";
    default:
      return "The authentication request could not be completed.";
  }
}

async function parseResponse<T>(
  response: Response,
): Promise<T> {
  let payload: unknown = null;

  try {
    const contentType = response.headers.get("content-type");

    if (contentType?.includes("application/json")) {
      payload = await response.json();
    } else {
      const text = await response.text();

      if (text) {
        payload = { message: text };
      }
    }
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const errorPayload =
      payload && typeof payload === "object"
        ? payload as ApiErrorPayload
        : null;

    const retryAfterHeader = response.headers.get("Retry-After");

    const retryAfter =
      Number(errorPayload?.retryAfter ??
        errorPayload?.retry_after ??
        retryAfterHeader) || undefined;

    throw new AuthFormError(
      getApiErrorMessage(errorPayload, response.status),
      {
        status: response.status,
        ...(errorPayload?.code !== undefined
          ? { code: errorPayload.code }
          : {}),
        ...(retryAfter !== undefined ? { retryAfter } : {}),
        ...(
          (errorPayload?.attemptsRemaining ??
            errorPayload?.attempts_remaining) !== undefined
            ? {
                attemptsRemaining:
                  errorPayload?.attemptsRemaining ??
                  errorPayload?.attempts_remaining,
              }
            : {}
        ),
        ...(errorPayload?.errors !== undefined
          ? { fieldErrors: errorPayload.errors }
          : {}),
      },
    );
  }

  return payload as T;
}

function normalizeChallenge(
  challenge: AuthChallenge | undefined,
): AuthChallenge | undefined {
  if (!challenge) {
    return undefined;
  }

  if (
    !challenge.challengeId ||
    !challenge.expiresAt ||
    !["email", "sms", "authenticator"].includes(
      challenge.method,
    )
  ) {
    throw new AuthFormError(
      "The server returned an invalid verification challenge.",
      { code: "INVALID_CHALLENGE_RESPONSE" },
    );
  }

  const expiry = Date.parse(challenge.expiresAt);

  if (!Number.isFinite(expiry)) {
    throw new AuthFormError(
      "The verification challenge has an invalid expiry time.",
      { code: "INVALID_CHALLENGE_EXPIRY" },
    );
  }

  return challenge;
}

export function useAuthForms() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const mountedRef = useRef(true);
  const activeRequestsRef = useRef(0);

  /**
   * Keep submission state accurate if multiple independent
   * requests overlap.
   */
  const execute = useCallback(
    async <T,>(operation: () => Promise<T>): Promise<T> => {
      activeRequestsRef.current += 1;

      if (mountedRef.current) {
        setIsSubmitting(true);
        setError(null);
      }

      try {
        return await operation();
      } catch (caught) {
        const normalizedError =
          caught instanceof Error
            ? caught
            : new Error("An unexpected authentication error occurred.");

        if (mountedRef.current) {
          setError(normalizedError);
        }

        throw normalizedError;
      } finally {
        activeRequestsRef.current = Math.max(
          0,
          activeRequestsRef.current - 1,
        );

        if (mountedRef.current) {
          setIsSubmitting(
            activeRequestsRef.current > 0,
          );
        }
      }
    },
    [],
  );

  const request = useCallback(
    async <T,>(
      path: string,
      options: RequestOptions = {},
    ): Promise<T> => {
      const method = options.method ?? "POST";
      const headers = new Headers({
        Accept: "application/json",
      });

      if (options.body !== undefined) {
        headers.set("Content-Type", "application/json");
      }

      if (
        method !== "GET" &&
        method !== "DELETE"
      ) {
        const csrfToken = getCsrfToken();

        if (csrfToken) {
          headers.set("X-CSRF-Token", csrfToken);
        }
      }

      if (
        options.idempotencyKey &&
        method === "POST"
      ) {
        headers.set(
          "Idempotency-Key",
          createIdempotencyKey(),
        );
      }

      let response: Response;

      try {
        response = await fetch(
          `${API_BASE_URL}${AUTH_BASE}${path}`,
          {
            method,
            headers,
            credentials: "include",
            cache: "no-store",
            redirect: "error",
            ...(options.signal !== undefined
              ? { signal: options.signal }
              : {}),
            ...(options.body !== undefined
              ? { body: JSON.stringify(options.body) }
              : {}),
          },
        );
      } catch (caught) {
        if (
          caught instanceof DOMException &&
          caught.name === "AbortError"
        ) {
          throw new AuthFormError(
            "The request was cancelled.",
            { code: "REQUEST_CANCELLED" },
          );
        }

        throw new AuthFormError(
          "Unable to reach the authentication service. Check your connection and try again.",
          { code: "NETWORK_ERROR" },
        );
      }

      return parseResponse<T>(response);
    },
    [],
  );

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  /**
   * Sign in.
   *
   * The backend may return requiresMfa=true and a challenge.
   * A successful non-MFA response should establish the secure
   * server-side session using an HttpOnly, Secure cookie.
   */
  const login = useCallback(
    async (input: LoginFormInput): Promise<LoginResult> =>
      execute(async () => {
        validateEmail(input.email);

        if (!input.password) {
          throw new AuthFormError(
            "Enter your password.",
            { code: "PASSWORD_REQUIRED" },
          );
        }

        validateTurnstileToken(input.turnstileToken);

        const result = await request<LoginResult>(
          "/login",
          {
            body: {
              email: normalizeEmail(input.email),
              password: input.password,
              remember_me: Boolean(input.rememberMe),
              turnstile_token: input.turnstileToken,
            },
            idempotencyKey: true,
          },
        );

        if (result.requiresMfa) {
          const challenge = normalizeChallenge(result.challenge);

          if (!challenge) {
            throw new AuthFormError(
              "The server did not provide the required MFA challenge.",
              { code: "MFA_CHALLENGE_MISSING" },
            );
          }

          result.challenge = challenge;
        }

        return result;
      }),
    [execute, request],
  );

  /**
   * Register a new account.
   *
   * Registration must create a pending/unverified account.
   * The account must not become active until email OTP
   * verification succeeds on the backend.
   */
  const signup = useCallback(
    async (input: SignupFormInput): Promise<SignupResult> =>
      execute(async () => {
        const fullName = input.fullName.trim();

        validateEmail(input.email);
        validatePassword(input.password);
        validateTurnstileToken(input.turnstileToken);

        if (fullName.length < 2 || fullName.length > 120) {
          throw new AuthFormError(
            "Enter a name between 2 and 120 characters.",
            { code: "INVALID_FULL_NAME" },
          );
        }

        if (input.password !== input.confirmPassword) {
          throw new AuthFormError(
            "Your passwords do not match.",
            { code: "PASSWORD_MISMATCH" },
          );
        }

        const organizationName =
          input.organizationName?.trim();

        if (
          organizationName &&
          organizationName.length > 160
        ) {
          throw new AuthFormError(
            "Organization name is too long.",
            { code: "INVALID_ORGANIZATION_NAME" },
          );
        }

        const result = await request<SignupResult>(
          "/register",
          {
            body: {
              full_name: fullName,
              email: normalizeEmail(input.email),
              password: input.password,
              confirm_password: input.confirmPassword,
              organization_name: organizationName || undefined,
              turnstile_token: input.turnstileToken,
            },
            idempotencyKey: true,
          },
        );

        if (result.requiresEmailOtp || result.challenge) {
          const challenge = normalizeChallenge(result.challenge);

          if (!challenge) {
            throw new AuthFormError(
              "Registration succeeded, but the email verification challenge was not returned.",
              { code: "SIGNUP_CHALLENGE_MISSING" },
            );
          }

          result.challenge = challenge;

          if (result.challenge.method !== "email") {
            throw new AuthFormError(
              "The registration verification method is invalid.",
              { code: "INVALID_SIGNUP_VERIFICATION_METHOD" },
            );
          }

          result.requiresEmailOtp = true;
        }

        return result;
      }),
    [execute, request],
  );

  /**
   * Verify the email OTP issued during registration.
   * This endpoint must activate the pending account only
   * after successful verification.
   */
  const verifySignupOtp = useCallback(
    async (
      input: VerifyEmailOtpInput,
    ): Promise<OtpVerificationResult> =>
      execute(async () => {
        if (!input.challengeId?.trim()) {
          throw new AuthFormError(
            "The registration challenge is missing.",
            { code: "CHALLENGE_REQUIRED" },
          );
        }

        validateOtp(input.code);

        return request<OtpVerificationResult>(
          "/signup/verify-otp",
          {
            body: {
              challenge_id: input.challengeId,
              code: input.code,
            },
            idempotencyKey: true,
          },
        );
      }),
    [execute, request],
  );

  /**
   * Resend the registration email OTP.
   * The backend must enforce resend cooldowns, rate limits,
   * challenge replacement and expiry.
   */
  const resendSignupOtp = useCallback(
    async (
      input: ResendOtpInput,
    ): Promise<ResendOtpResult> =>
      execute(async () => {
        if (!input.challengeId?.trim()) {
          throw new AuthFormError(
            "The registration challenge is missing.",
            { code: "CHALLENGE_REQUIRED" },
          );
        }

        validateTurnstileToken(input.turnstileToken);

        const result = await request<ResendOtpResult>(
          "/signup/resend-otp",
          {
            body: {
              challenge_id: input.challengeId,
              turnstile_token: input.turnstileToken,
            },
            idempotencyKey: true,
          },
        );

        result.challenge = normalizeChallenge(
          result.challenge,
        )!;

        return result;
      }),
    [execute, request],
  );

  /**
   * Request a password reset.
   *
   * The backend should return a generic success response
   * whether or not the supplied email belongs to an account.
   */
  const forgotPassword = useCallback(
    async (
      input: ForgotPasswordInput,
    ): Promise<AuthActionResult> =>
      execute(async () => {
        validateEmail(input.email);
        validateTurnstileToken(input.turnstileToken);

        return request<AuthActionResult>(
          "/password/forgot",
          {
            body: {
              email: normalizeEmail(input.email),
              turnstile_token: input.turnstileToken,
            },
            idempotencyKey: true,
          },
        );
      }),
    [execute, request],
  );

  /**
   * Complete a password reset using a short-lived,
   * single-use reset token.
   */
  const resetPassword = useCallback(
    async (
      input: ResetPasswordInput,
    ): Promise<AuthActionResult> =>
      execute(async () => {
        if (!input.token?.trim()) {
          throw new AuthFormError(
            "The password reset link is invalid or has expired.",
            { code: "RESET_TOKEN_REQUIRED" },
          );
        }

        validatePassword(input.password);
        validateTurnstileToken(input.turnstileToken);

        if (input.password !== input.confirmPassword) {
          throw new AuthFormError(
            "Your passwords do not match.",
            { code: "PASSWORD_MISMATCH" },
          );
        }

        return request<AuthActionResult>(
          "/password/reset",
          {
            body: {
              token: input.token,
              password: input.password,
              confirm_password: input.confirmPassword,
              turnstile_token: input.turnstileToken,
            },
            idempotencyKey: true,
          },
        );
      }),
    [execute, request],
  );

  /**
   * Verify an email address using a signed, expiring link token.
   */
  const verifyEmail = useCallback(
    async (
      input: VerifyEmailInput,
    ): Promise<OtpVerificationResult> =>
      execute(async () => {
        if (!input.token?.trim()) {
          throw new AuthFormError(
            "The email verification link is invalid or expired.",
            { code: "EMAIL_TOKEN_REQUIRED" },
          );
        }

        return request<OtpVerificationResult>(
          "/email/verify",
          {
            body: { token: input.token },
            idempotencyKey: true,
          },
        );
      }),
    [execute, request],
  );

  /**
   * Verify an email address using a six-digit OTP.
   * Supports email verification flows that use an OTP
   * rather than a clickable link.
   */
  const verifyEmailOtp = useCallback(
    async (
      input: VerifyEmailOtpInput,
    ): Promise<OtpVerificationResult> =>
      execute(async () => {
        if (!input.challengeId?.trim()) {
          throw new AuthFormError(
            "The email verification challenge is missing.",
            { code: "CHALLENGE_REQUIRED" },
          );
        }

        validateOtp(input.code);

        return request<OtpVerificationResult>(
          "/email/verify-otp",
          {
            body: {
              challenge_id: input.challengeId,
              code: input.code,
            },
            idempotencyKey: true,
          },
        );
      }),
    [execute, request],
  );

  /**
   * Resend email verification.
   * The backend must avoid disclosing whether an account exists.
   */
  const resendVerificationEmail = useCallback(
    async (
      input: ResendVerificationInput,
    ): Promise<AuthActionResult> =>
      execute(async () => {
        validateEmail(input.email);
        validateTurnstileToken(input.turnstileToken);

        return request<AuthActionResult>(
          "/email/resend-verification",
          {
            body: {
              email: normalizeEmail(input.email),
              turnstile_token: input.turnstileToken,
            },
            idempotencyKey: true,
          },
        );
      }),
    [execute, request],
  );

  /**
   * Verify a login MFA challenge.
   * Email OTP, SMS OTP and authenticator-app TOTP
   * are validated by the same backend challenge endpoint.
   */
  const verifyMfa = useCallback(
    async (
      input: VerifyMfaInput,
    ): Promise<OtpVerificationResult> =>
      execute(async () => {
        if (!input.challengeId?.trim()) {
          throw new AuthFormError(
            "The MFA challenge is missing.",
            { code: "CHALLENGE_REQUIRED" },
          );
        }

        validateOtp(input.code);

        return request<OtpVerificationResult>(
          "/mfa/verify",
          {
            body: {
              challenge_id: input.challengeId,
              code: input.code,
            },
            idempotencyKey: true,
          },
        );
      }),
    [execute, request],
  );

  /**
   * Resend a login MFA code.
   * Authenticator-app TOTP does not use resend.
   * The backend must return the replacement challenge,
   * including its new expiry and resend availability time.
   */
  const resendMfaCode = useCallback(
    async (
      input: ResendOtpInput,
    ): Promise<ResendOtpResult> =>
      execute(async () => {
        if (!input.challengeId?.trim()) {
          throw new AuthFormError(
            "The MFA challenge is missing.",
            { code: "CHALLENGE_REQUIRED" },
          );
        }

        validateTurnstileToken(input.turnstileToken);

        const result = await request<ResendOtpResult>(
          "/mfa/resend",
          {
            body: {
              challenge_id: input.challengeId,
              turnstile_token: input.turnstileToken,
            },
            idempotencyKey: true,
          },
        );

        result.challenge = normalizeChallenge(
          result.challenge,
        )!;

        return result;
      }),
    [execute, request],
  );

  return {
    isSubmitting,
    error,
    clearError,

    login,
    signup,

    verifySignupOtp,
    resendSignupOtp,

    forgotPassword,
    resetPassword,

    verifyEmail,
    verifyEmailOtp,
    resendVerificationEmail,

    verifyMfa,
    resendMfaCode,
  };
}

export default useAuthForms;
