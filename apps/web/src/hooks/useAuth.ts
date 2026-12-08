import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  displayName?: string;
  avatarUrl?: string | null;
  role: string;
  tenantId?: string;
  permissions?: string[];
  emailVerified: boolean;
  status: "active" | "suspended" | "pending" | "disabled";
}

const DEV_PREVIEW_ENABLED =
  import.meta.env.DEV &&
  import.meta.env.VITE_DEV_DASHBOARD_PREVIEW === "true";

const DEV_PREVIEW_USER: AuthUser = {
  id: "local-development-preview",
  email: "preview@driveoptima.local",
  firstName: "Development",
  lastName: "Preview",
  displayName: "Development Preview",
  role: "preview_user",
  permissions: ["*"],
  emailVerified: true,
  status: "active",
};

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface AuthSession {
  user: AuthUser;
  authenticated: boolean;
  expiresAt?: string;
}

interface AuthApiErrorResponse {
  detail?: string;
  message?: string;
  code?: string;
}

interface LoginResponse {
  user: AuthUser;
  authenticated: boolean;
  expiresAt?: string;
}

export class AuthError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(
    message: string,
    status: number,
    code?: string,
  ) {
    super(message);
    this.name = "AuthError";
    this.status = status;
    this.code = code;
  }
}

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "/api/v1"
).replace(/\/+$/, "");

export const AUTH_QUERY_KEY = ["auth", "session"] as const;

async function parseResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get("content-type") || "";

  let payload: unknown = null;

  if (contentType.includes("application/json")) {
    payload = await response.json();
  }

  if (!response.ok) {
    const errorPayload =
      payload && typeof payload === "object"
        ? (payload as AuthApiErrorResponse)
        : undefined;

    throw new AuthError(
      errorPayload?.detail ||
        errorPayload?.message ||
        `Authentication request failed (${response.status}).`,
      response.status,
      errorPayload?.code,
    );
  }

  return payload as T;
}

async function authRequest<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);

  headers.set("Accept", "application/json");

  if (
    options.body &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(
    `${API_BASE_URL}${endpoint}`,
    {
      ...options,
      headers,
      credentials: "include",
      cache: "no-store",
    },
  );

  return parseResponse<T>(response);
}

async function fetchSession(): Promise<AuthSession | null> {
  try {
    return await authRequest<AuthSession>("/auth/me");
  } catch (error) {
    if (
      error instanceof AuthError &&
      (error.status === 401 || error.status === 403)
    ) {
      return null;
    }

    throw error;
  }
}

async function loginRequest(
  credentials: LoginCredentials,
): Promise<LoginResponse> {
  return authRequest<LoginResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({
      email: credentials.email.trim().toLowerCase(),
      password: credentials.password,
      rememberMe: credentials.rememberMe ?? false,
    }),
  });
}

async function logoutRequest(): Promise<void> {
  await authRequest<void>("/auth/logout", {
    method: "POST",
  });
}

export function useAuth(options: { allowDevPreview?: boolean } = {}) {
  const queryClient = useQueryClient();

  const sessionQuery = useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: fetchSession,
    staleTime: 60_000,
    gcTime: 30 * 60_000,
    retry: false,
    refetchOnWindowFocus: true,
  });

  const loginMutation = useMutation({
    mutationFn: loginRequest,

    onSuccess: (response) => {
      queryClient.setQueryData<AuthSession>(
        AUTH_QUERY_KEY,
        {
          user: response.user,
          authenticated: response.authenticated,
          expiresAt: response.expiresAt,
        },
      );

      queryClient.invalidateQueries({
        predicate: (query) =>
          query.queryKey[0] !== "auth",
      });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: logoutRequest,

    onSuccess: async () => {
      await queryClient.cancelQueries();

      queryClient.clear();
    },
  });

  const session = sessionQuery.data;
  const isDevPreview = Boolean(
    options.allowDevPreview &&
    DEV_PREVIEW_ENABLED &&
    !session?.authenticated,
  );

  return {
    user: session?.user ?? (
      isDevPreview ? DEV_PREVIEW_USER : null
    ),

    session: session ?? null,

    isAuthenticated: Boolean(
      (session?.authenticated && session.user) ||
      isDevPreview
    ),

    isDevPreview,

    isLoading: sessionQuery.isPending && !isDevPreview,

    isFetching: sessionQuery.isFetching,

    isLoggingIn: loginMutation.isPending,

    isLoggingOut: logoutMutation.isPending,

    error:
      sessionQuery.error ??
      loginMutation.error ??
      logoutMutation.error ??
      null,

    login: loginMutation.mutateAsync,

    logout: logoutMutation.mutateAsync,

    refreshSession: sessionQuery.refetch,

    clearAuthError: () => {
      loginMutation.reset();
      logoutMutation.reset();
    },
  };
}

export default useAuth;
