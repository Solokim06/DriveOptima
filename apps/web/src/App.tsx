import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useParams,
  useRouteError,
  isRouteErrorResponse,
} from "react-router-dom";
import {
  Component,
  type ErrorInfo,
  type ReactNode,
} from "react";

import AppShell from "./layouts/AppShell";
import { useAuth } from "./hooks/useAuth";

import LoginPage from "./pages/auth/LoginPage";
import SignUpPage from "./pages/auth/SignUpPage";
import ForgotPasswordPage from "./pages/auth/ForgotPasswordPage";
import ResetPasswordPage from "./pages/auth/ResetPasswordPage";
import VerifyEmailPage from "./pages/auth/VerifyEmailPage";

import CommandCenterPage from "./pages/command-center/CommandCenterPage";
import DriversListPage from "./pages/drivers/DriversListPage";
import DriverDetailPage from "./pages/drivers/DriverDetailPage";
import RoutePlannerPage from "./pages/routing-vrp/RoutePlannerPage";
import RouteDetailPage from "./pages/routing-vrp/RouteDetailPage";
import AnalyticsPage from "./pages/analytics/AnalyticsPage";
import AssistantPage from "./pages/assistant/AssistantPage";
import BiometricVerificationPage from "./pages/biometrics/BiometricVerificationPage";
import BiometricLogsPage from "./pages/biometrics/BiometricLogsPage";
import NotificationsCenterPage from "./pages/notifications/NotificationsCenterPage";
import OrganizationsPage from "./pages/admin/OrganizationsPage";
import UsersAndRolesPage from "./pages/admin/UsersAndRolesPage";
import AuditLogsPage from "./pages/admin/AuditLogsPage";
import ApiKeysAndWebhooksPage from "./pages/admin/ApiKeysAndWebhooksPage";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ApplicationErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  override state: ErrorBoundaryState = {
    hasError: false,
  };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("DriveOptima application error:", error, info);
  }

  override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <main className="application-error" role="alert">
          <div className="application-error__content">
            <span className="application-error__eyebrow">
              DRIVEOPTIMA GLOBAL
            </span>
            <h1>Something went wrong</h1>
            <p>
              The application encountered an unexpected error.
              Your session has not been intentionally terminated.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="application-error__button"
            >
              Reload application
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}

function NotFoundPage() {
  return (
    <main className="not-found-page">
      <div className="not-found-page__content">
        <span className="not-found-page__code">404</span>
        <h1>Page not found</h1>
        <p>
          The requested workspace or resource could not be found.
          Check the address or return to the application home.
        </p>
        <a href="/dashboard" className="not-found-page__link">
          Return to workspace
        </a>
      </div>
    </main>
  );
}

function RouteErrorPage() {
  const error = useRouteError();
  let message = "An unexpected navigation error occurred.";

  if (isRouteErrorResponse(error)) {
    message =
      error.statusText ||
      `The requested resource returned status ${error.status}.`;
  } else if (error instanceof Error) {
    message = error.message;
  }

  return (
    <main className="application-error" role="alert">
      <div className="application-error__content">
        <span className="application-error__eyebrow">
          WORKSPACE ERROR
        </span>
        <h1>Unable to open this page</h1>
        <p>{message}</p>
        <a href="/dashboard" className="application-error__button">
          Return to workspace
        </a>
      </div>
    </main>
  );
}

function RequireAuthentication() {
  const { isAuthenticated, isLoading } = useAuth({ allowDevPreview: true });

  if (isLoading) {
    return (
      <main className="application-loading" aria-live="polite">
        Loading your DriveOptima workspace...
      </main>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

function RouteDetail() {
  const { routeId } = useParams<{ routeId: string }>();
  return <RouteDetailPage routeId={routeId ?? ""} />;
}

function WorkspaceLayout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}

function ApplicationRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />

      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignUpPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />

      <Route element={<RequireAuthentication />}>
        <Route element={<WorkspaceLayout />}>
          <Route path="/dashboard" element={<CommandCenterPage />} />

          <Route path="/fleet/drivers" element={<DriversListPage />} />
          <Route path="/fleet/drivers/:driverId" element={<DriverDetailPage />} />

          <Route path="/routing" element={<RoutePlannerPage />} />
          <Route path="/routing/:routeId" element={<RouteDetail />} />

          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/assistant" element={<AssistantPage />} />

          <Route
            path="/biometrics/verification"
            element={<BiometricVerificationPage />}
          />
          <Route path="/biometrics/logs" element={<BiometricLogsPage />} />

          <Route
            path="/notifications"
            element={<NotificationsCenterPage />}
          />

          <Route path="/organizations" element={<OrganizationsPage />} />
          <Route path="/admin/users" element={<UsersAndRolesPage />} />
          <Route path="/admin/audit-logs" element={<AuditLogsPage />} />
          <Route
            path="/admin/api-keys"
            element={<ApiKeysAndWebhooksPage />}
          />

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      retry: 2,
      refetchOnWindowFocus: true,
    },
    mutations: {
      retry: 0,
    },
  },
});

export default function App() {
  return (
    <ApplicationErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <ApplicationRoutes />
        </BrowserRouter>
      </QueryClientProvider>
    </ApplicationErrorBoundary>
  );
}

export { RouteErrorPage };
