import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Award,
  CalendarDays,
  ChevronRight,
  Clock3,
  FileCheck2,
  Gauge,
  MapPin,
  MessageSquareText,
  RefreshCw,
  ShieldCheck,
  ShieldAlert,
  Star,
  Truck,
  UserRound,
  UserRoundCheck,
  Users,
} from "lucide-react";

import BehaviorBreakdownChart from "./components/BehaviorBreakdownChart";
import CoachingNotesPanel from "./components/CoachingNotesPanel";
import DriverAssignedRoutesTable from "./components/DriverAssignedRoutesTable";
import DriverBadgesList from "./components/DriverBadgesList";
import DriverScorecard from "./components/DriverScorecard";
import { useDriverScorecard } from "./hooks/useDriverScorecard";

type ProfileTab =
  | "overview"
  | "performance"
  | "routes"
  | "coaching"
  | "recognition";

function formatDate(value?: string | null): string {
  if (!value) return "Not recorded";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not recorded";
  }

  return new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatRelativeDate(value?: string | null): string {
  if (!value) return "No recent activity";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "No recent activity";
  }

  const difference = Date.now() - date.getTime();
  const days = Math.floor(difference / 86_400_000);

  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;
  if (days < 365) return `${Math.floor(days / 30)} months ago`;

  return `${Math.floor(days / 365)} years ago`;
}

function getInitials(name?: string | null): string {
  if (!name?.trim()) return "DR";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function getStatusTone(status?: string | null): string {
  const normalized = status?.toLowerCase().replace(/[\s-]+/g, "_");

  switch (normalized) {
    case "active":
    case "available":
    case "on_duty":
    case "verified":
    case "compliant":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";

    case "suspended":
    case "restricted":
    case "expired":
    case "non_compliant":
      return "border-red-200 bg-red-50 text-red-700";

    case "on_leave":
    case "pending":
    case "under_review":
    case "expiring":
      return "border-amber-200 bg-amber-50 text-amber-700";

    default:
      return "border-slate-200 bg-slate-100 text-slate-600";
  }
}

function formatLabel(value?: string | null): string {
  if (!value) return "Unknown";

  return value
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && (
          <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
            {eyebrow}
          </p>
        )}
        <h2 className="text-lg font-bold tracking-tight text-slate-900">
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}

function ProfileMetric({
  icon: Icon,
  label,
  value,
  detail,
  tone = "slate",
}: {
  icon: typeof Activity;
  label: string;
  value: string;
  detail: string;
  tone?: "slate" | "blue" | "emerald" | "amber";
}) {
  const tones = {
    slate: "bg-slate-100 text-slate-600",
    blue: "bg-blue-50 text-blue-700",
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
  };

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
        </div>
        <div className={`rounded-xl p-2.5 ${tones[tone]}`}>
          <Icon size={18} />
        </div>
      </div>
      <p className="mt-3 text-xs text-slate-500">{detail}</p>
    </div>
  );
}

function EmptySection({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof Activity;
  title: string;
  description: string;
}) {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-10 text-center">
      <div className="mb-3 rounded-2xl bg-white p-3 text-slate-400 shadow-sm">
        <Icon size={22} />
      </div>
      <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
      <p className="mt-1 max-w-md text-xs leading-5 text-slate-500">
        {description}
      </p>
    </div>
  );
}


interface DriverDetailProfile {
  id?: string;
  fullName?: string;
  employeeNumber?: string;
  avatarUrl?: string;
  isVerified?: boolean;
  jobTitle?: string;
  department?: string;
  assignedVehicleRegistration?: string;
  lastActivityAt?: string;
  licenseUpdatedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  complianceStatus?: string;
  licenseStatus?: string;
  status?: string;
  baseLocation?: string;
  joinedAt?: string;
  managerName?: string;
  category?: string;
  licenseNumber?: string;
  licenseClass?: string;
  licenseIssuedAt?: string;
  licenseExpiresAt?: string;
  medicalClearanceStatus?: string;
  trainingStatus?: string;
  lastComplianceReviewAt?: string;
}

export default function DriverDetailPage() {
  const { driverId } = useParams<{ driverId: string }>();

  const [driverRecord, setDriverRecord] =
    useState<DriverDetailProfile | null>(null);
  const [driverLoading, setDriverLoading] = useState(true);
  const [driverError, setDriverError] = useState<string | null>(null);

  const driver = driverRecord ?? ({} as DriverDetailProfile);

  const scorecardQuery = useDriverScorecard({
    driverId: driverId ?? "",
    enabled: Boolean(driverId),
  });

  const scorecard = scorecardQuery.data;
  const isLoading = driverLoading || scorecardQuery.isLoading;
  const isRefreshing = scorecardQuery.isRefreshing;
  const error = driverError ?? scorecardQuery.error;
  const refresh = scorecardQuery.refresh;

  // These sections only display records when their respective APIs provide them.
  const behaviorBreakdown = null;
  const assignedRoutes: never[] = [];
  const badges: never[] = [];
  const coachingNotes: never[] = [];

  useEffect(() => {
    if (!driverId) {
      setDriverRecord(null);
      setDriverLoading(false);
      setDriverError("A driver ID was not provided.");
      return;
    }

    const controller = new AbortController();

    async function loadDriver() {
      setDriverLoading(true);
      setDriverError(null);

      try {
        const configuredBase = import.meta.env["VITE_API_BASE_URL"]?.trim();
        const base = configuredBase
          ? configuredBase.replace(/\/+$/, "")
          : "/api/v1";
        const apiBase = base.endsWith("/api/v1")
          ? base
          : `${base}/api/v1`;

        const response = await fetch(
          `${apiBase}/drivers/${encodeURIComponent(driverId ?? "")}`,
          {
            method: "GET",
            credentials: "include",
            headers: { Accept: "application/json" },
            signal: controller.signal,
          },
        );

        if (!response.ok) {
          throw new Error(
            `Unable to load driver profile (HTTP ${response.status}).`,
          );
        }

        const payload: unknown = await response.json();
        const envelope =
          payload && typeof payload === "object"
            ? (payload as Record<string, unknown>)
            : {};

        const candidate = envelope["data"] ?? envelope["driver"] ?? payload;

        if (!candidate || typeof candidate !== "object") {
          throw new Error("The driver API returned an invalid profile.");
        }

        const record = candidate as Record<string, unknown>;
        const nestedDriver = record["driver"];

        setDriverRecord(
          (nestedDriver && typeof nestedDriver === "object"
            ? nestedDriver
            : candidate) as DriverDetailProfile,
        );
      } catch (cause) {
        if (controller.signal.aborted) return;

        setDriverRecord(null);
        setDriverError(
          cause instanceof Error
            ? cause.message
            : "Unable to load the driver profile.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setDriverLoading(false);
        }
      }
    }

    void loadDriver();

    return () => controller.abort();
  }, [driverId]);

  const [activeTab, setActiveTab] = useState<ProfileTab>("overview");
  const [showAllActivity, setShowAllActivity] = useState(false);

  const driverName = driver?.fullName || "Driver profile";
  const initials = getInitials(driver?.fullName);

  const tabs = useMemo(
    () => [
      { id: "overview" as const, label: "Overview", icon: Gauge },
      { id: "performance" as const, label: "Performance", icon: Activity },
      { id: "routes" as const, label: "Assigned routes", icon: Truck },
      { id: "coaching" as const, label: "Coaching", icon: MessageSquareText },
      { id: "recognition" as const, label: "Recognition", icon: Award },
    ],
    [],
  );

  const handleRefresh = useCallback(() => {
    void refresh();
  }, [refresh]);

  const recentActivity = useMemo(() => {
    if (!driver) return [];

    const activity = [
      driver.lastActivityAt
        ? {
            id: "last-activity",
            title: "Latest recorded driver activity",
            date: driver.lastActivityAt,
            description: "Activity timestamp received from the driver record.",
            icon: Activity,
          }
        : null,
      driver.licenseUpdatedAt
        ? {
            id: "license-updated",
            title: "Driving licence record updated",
            date: driver.licenseUpdatedAt,
            description: "The licence record was updated in the system.",
            icon: FileCheck2,
          }
        : null,
      driver.createdAt
        ? {
            id: "driver-created",
            title: "Driver profile created",
            date: driver.createdAt,
            description: "The driver's profile was registered.",
            icon: UserRoundCheck,
          }
        : null,
    ].filter(
      (
        item,
      ): item is {
        id: string;
        title: string;
        date: string;
        description: string;
        icon: typeof Activity;
      } => Boolean(item),
    );

    return activity.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );
  }, [driver]);

  if (isLoading && !driver) {
    return (
      <div className="min-h-[60vh] space-y-6">
        <div className="h-5 w-40 animate-pulse rounded bg-slate-200" />
        <div className="h-44 animate-pulse rounded-3xl bg-slate-100" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-32 animate-pulse rounded-2xl bg-slate-100"
            />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-2xl bg-slate-100" />
      </div>
    );
  }

  if (!driver) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
        <div className="mb-4 rounded-2xl bg-slate-100 p-4 text-slate-500">
          <UserRound size={28} />
        </div>
        <h1 className="text-xl font-bold text-slate-900">
          Driver profile unavailable
        </h1>
        <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
          {error ||
            "The requested driver could not be found or you do not have permission to view this profile."}
        </p>
        <Link
          to="/drivers"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700"
        >
          <ArrowLeft size={16} />
          Back to drivers
        </Link>
      </div>
    );
  }

  const complianceStatus =
    driver.complianceStatus || "not_assessed";

  const licenseStatus =
    driver.licenseStatus || "not_recorded";

  const driverStatus = driver.status || "unknown";

  const displayedActivity = showAllActivity
    ? recentActivity
    : recentActivity.slice(0, 3);

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-6 pb-10">
      {/* Breadcrumb and page actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Link
            to="/drivers"
            className="inline-flex items-center gap-1.5 font-medium transition hover:text-slate-900"
          >
            <ArrowLeft size={14} />
            Drivers
          </Link>
          <ChevronRight size={13} />
          <span className="font-semibold text-slate-800">
            {driver.employeeNumber || driver.id}
          </span>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw
            size={14}
            className={isRefreshing ? "animate-spin" : ""}
          />
          Refresh profile
        </button>
      </div>

      {/* Profile header */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-r from-slate-900 via-slate-800 to-blue-950" />
        <div className="absolute right-0 top-0 h-36 w-72 rounded-full bg-blue-400/10 blur-3xl" />

        <div className="relative px-5 pb-5 pt-14 sm:px-7">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-end">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-slate-100 text-2xl font-bold text-slate-600 shadow-lg">
                {driver.avatarUrl ? (
                  <img
                    src={driver.avatarUrl}
                    alt={`${driverName} profile`}
                    className="h-full w-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  initials
                )}
              </div>

              <div className="min-w-0 pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                    {driverName}
                  </h1>
                  {driver.isVerified && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-blue-700">
                      <ShieldCheck size={12} />
                      Verified
                    </span>
                  )}
                </div>

                <p className="mt-1 text-sm text-slate-500">
                  {driver.jobTitle || "Fleet driver"}
                  {driver.employeeNumber
                    ? ` · ${driver.employeeNumber}`
                    : ""}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${getStatusTone(driverStatus)}`}
                  >
                    {formatLabel(driverStatus)}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${getStatusTone(complianceStatus)}`}
                  >
                    {formatLabel(complianceStatus)}
                  </span>
                  {driver.department && (
                    <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-semibold text-slate-600">
                      {driver.department}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:min-w-[300px]">
              <div className="rounded-2xl border border-slate-200 bg-slate-50/90 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Assigned vehicle
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <Truck size={16} className="text-slate-500" />
                  <span className="truncate text-sm font-bold text-slate-800">
                    {driver.assignedVehicleRegistration || "Unassigned"}
                  </span>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/90 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Last activity
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <Clock3 size={16} className="text-slate-500" />
                  <span className="truncate text-sm font-bold text-slate-800">
                    {formatRelativeDate(driver.lastActivityAt)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 grid gap-3 border-t border-slate-100 pt-5 sm:grid-cols-2 xl:grid-cols-4">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-slate-100 p-2.5 text-slate-600">
                <MapPin size={17} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Base location
                </p>
                <p className="truncate text-xs font-semibold text-slate-800">
                  {driver.baseLocation || "Not specified"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-slate-100 p-2.5 text-slate-600">
                <CalendarDays size={17} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Joined organization
                </p>
                <p className="truncate text-xs font-semibold text-slate-800">
                  {formatDate(driver.joinedAt || driver.createdAt)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-slate-100 p-2.5 text-slate-600">
                <Users size={17} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Reporting manager
                </p>
                <p className="truncate text-xs font-semibold text-slate-800">
                  {driver.managerName || "Not assigned"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-slate-100 p-2.5 text-slate-600">
                <Star size={17} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Driver category
                </p>
                <p className="truncate text-xs font-semibold text-slate-800">
                  {driver.category || "Standard"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Error and stale-data notice */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3"
        >
          <AlertTriangle
            size={18}
            className="mt-0.5 shrink-0 text-amber-700"
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-amber-900">
              Some profile information may be outdated
            </p>
            <p className="mt-1 text-xs leading-5 text-amber-800">
              {error}
            </p>
          </div>
        </div>
      )}

      {/* Key performance indicators */}
      <section>
        <SectionHeading
          eyebrow="Driver intelligence"
          title="Operational snapshot"
          description="A concise view of performance and driver readiness based on available records."
        />

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <ProfileMetric
            icon={Gauge}
            label="Performance score"
            value={
              scorecard?.overallScore != null
                ? `${scorecard.overallScore.toFixed(0)}/100`
                : "—"
            }
            detail={
              scorecard?.periodLabel ||
              "No assessed performance period"
            }
            tone="blue"
          />

          <ProfileMetric
            icon={Truck}
            label="Completed trips"
            value={
              scorecard?.completedTrips != null
                ? scorecard.completedTrips.toLocaleString()
                : "—"
            }
            detail="Recorded completed assignments"
            tone="emerald"
          />

          <ProfileMetric
            icon={ShieldCheck}
            label="Safety events"
            value={
              scorecard?.safetyEvents != null
                ? scorecard.safetyEvents.toLocaleString()
                : "—"
            }
            detail="Events recorded in the selected period"
            tone={
              scorecard?.safetyEvents
                ? "amber"
                : "slate"
            }
          />

          <ProfileMetric
            icon={Clock3}
            label="On-time performance"
            value={
              scorecard?.onTimeRate != null
                ? `${scorecard.onTimeRate.toFixed(1)}%`
                : "—"
            }
            detail="Based on eligible completed trips"
            tone="blue"
          />
        </div>
      </section>

      {/* Main tab navigation */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex gap-1 overflow-x-auto border-b border-slate-200 px-3 pt-3 sm:px-5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-current={active ? "page" : undefined}
                className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-xs font-semibold transition ${
                  active
                    ? "border-blue-600 text-blue-700"
                    : "border-transparent text-slate-500 hover:text-slate-900"
                }`}
              >
                <Icon size={15} />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="p-4 sm:p-6">
          {activeTab === "overview" && (
            <div className="space-y-7">
              <div className="grid gap-6 xl:grid-cols-[1.35fr_1fr]">
                <div className="min-w-0">
                  <SectionHeading
                    eyebrow="Performance intelligence"
                    title="Driver scorecard"
                    description="Performance indicators from recorded operational data."
                  />
                  {scorecard ? (
                    <DriverScorecard
                      data={scorecard}
                      isLoading={scorecardQuery.isLoading}
                      error={scorecardQuery.error}
                      onRefresh={() => void scorecardQuery.refresh()}
                      onPeriodChange={scorecardQuery.setPeriod}
                    />
                  ) : (
                    <EmptySection
                      icon={Gauge}
                      title="No scorecard available"
                      description="A scorecard will appear when the backend has sufficient validated performance records for this driver."
                    />
                  )}
                </div>

                <div className="min-w-0">
                  <SectionHeading
                    eyebrow="Driving behaviour"
                    title="Behaviour breakdown"
                    description="Recorded behaviour indicators and their reporting period."
                  />
                  {behaviorBreakdown ? (
                    <BehaviorBreakdownChart
                      data={behaviorBreakdown}
                    />
                  ) : (
                    <EmptySection
                      icon={Activity}
                      title="No behaviour data"
                      description="Behaviour analytics will be displayed when verified telematics or assessment records are available."
                    />
                  )}
                </div>
              </div>

              <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
                <div className="min-w-0">
                  <SectionHeading
                    eyebrow="Work allocation"
                    title="Assigned routes"
                    description="Current and recent route assignments for this driver."
                  />
                  {assignedRoutes.length > 0 ? (
                    <DriverAssignedRoutesTable
                      routes={assignedRoutes.slice(0, 5)}
                    />
                  ) : (
                    <EmptySection
                      icon={Truck}
                      title="No route assignments"
                      description="Route assignments will appear here once they are linked to this driver."
                    />
                  )}

                  {assignedRoutes.length > 5 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab("routes")}
                      className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900"
                    >
                      View all {assignedRoutes.length} routes
                      <ChevronRight size={14} />
                    </button>
                  )}
                </div>

                <div className="min-w-0">
                  <SectionHeading
                    eyebrow="Driver recognition"
                    title="Badges and achievements"
                    description="Recognitions formally recorded for this driver."
                  />
                  {badges.length > 0 ? (
                    <DriverBadgesList badges={badges.slice(0, 4)} />
                  ) : (
                    <EmptySection
                      icon={Award}
                      title="No badges recorded"
                      description="Verified achievements and organization-issued recognitions will appear here."
                    />
                  )}
                  {badges.length > 4 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab("recognition")}
                      className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900"
                    >
                      View all recognitions
                      <ChevronRight size={14} />
                    </button>
                  )}
                </div>
              </div>

              <div className="min-w-0">
                <SectionHeading
                  eyebrow="People development"
                  title="Coaching and feedback"
                  description="Documented coaching interactions and improvement actions."
                />
                <CoachingNotesPanel
                  driverId={driverId ?? ""}
                  driverName={driverName}
                />
                {coachingNotes.length > 3 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab("coaching")}
                    className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900"
                  >
                    View full coaching history
                    <ChevronRight size={14} />
                  </button>
                )}
              </div>
            </div>
          )}

          {activeTab === "performance" && (
            <div className="space-y-7">
              <SectionHeading
                eyebrow="Performance intelligence"
                title="Performance analysis"
                description="Review scorecard results, safety indicators and recorded driving behaviour."
              />

              {scorecard ? (
                <DriverScorecard
                      data={scorecard}
                      isLoading={scorecardQuery.isLoading}
                      error={scorecardQuery.error}
                      onRefresh={() => void scorecardQuery.refresh()}
                      onPeriodChange={scorecardQuery.setPeriod}
                    />
              ) : (
                <EmptySection
                  icon={Gauge}
                  title="Performance assessment unavailable"
                  description="There is not enough validated information to display a performance scorecard."
                />
              )}

              <div>
                <SectionHeading
                  title="Behaviour indicators"
                  description="Behaviour data is presented as operational evidence, not as a medical or psychological assessment."
                />
                {behaviorBreakdown ? (
                  <BehaviorBreakdownChart
                    data={behaviorBreakdown}
                  />
                ) : (
                  <EmptySection
                    icon={Activity}
                    title="No behaviour indicators"
                    description="No behaviour records are currently available for this driver."
                  />
                )}
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 p-5">
                  <div className="flex items-center gap-2">
                    <ShieldCheck size={18} className="text-emerald-600" />
                    <h3 className="text-sm font-bold text-slate-900">
                      Safety record
                    </h3>
                  </div>
                  <p className="mt-3 text-3xl font-bold text-slate-900">
                    {scorecard?.safetyEvents != null
                      ? scorecard.safetyEvents
                      : "—"}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Recorded safety events in the reporting period
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 p-5">
                  <div className="flex items-center gap-2">
                    <Activity size={18} className="text-blue-600" />
                    <h3 className="text-sm font-bold text-slate-900">
                      Assessment coverage
                    </h3>
                  </div>
                  <p className="mt-3 text-3xl font-bold text-slate-900">
                    {scorecard?.assessmentCoverage != null
                      ? `${scorecard.assessmentCoverage.toFixed(0)}%`
                      : "—"}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Coverage reported by the scoring service
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === "routes" && (
            <div>
              <SectionHeading
                eyebrow="Fleet operations"
                title="Assigned routes"
                description="Route history and current assignments associated with this driver."
              />
              {assignedRoutes.length > 0 ? (
                <DriverAssignedRoutesTable routes={assignedRoutes} />
              ) : (
                <EmptySection
                  icon={Truck}
                  title="No routes assigned"
                  description="This driver has no route assignments available in the current records."
                />
              )}
            </div>
          )}

          {activeTab === "coaching" && (
            <div>
              <SectionHeading
                eyebrow="Driver development"
                title="Coaching history"
                description="Record constructive feedback, follow-up actions and improvement plans."
              />
              <CoachingNotesPanel
                  driverId={driverId ?? ""}
                  driverName={driverName}
                />
            </div>
          )}

          {activeTab === "recognition" && (
            <div>
              <SectionHeading
                eyebrow="Recognition"
                title="Badges and achievements"
                description="Organization-issued awards and verified driver milestones."
              />
              {badges.length > 0 ? (
                <DriverBadgesList badges={badges} />
              ) : (
                <EmptySection
                  icon={Award}
                  title="No recognition records"
                  description="Achievements will appear when they have been formally awarded and recorded."
                />
              )}
            </div>
          )}
        </div>
      </section>

      {/* Compliance and licence panel */}
      <section>
        <SectionHeading
          eyebrow="Driver readiness"
          title="Compliance and credentials"
          description="Review the latest recorded licence and compliance information."
        />

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-blue-50 p-2.5 text-blue-700">
                  <FileCheck2 size={19} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Driving licence
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Credential information
                  </p>
                </div>
              </div>

              <span
                className={`rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase ${getStatusTone(licenseStatus)}`}
              >
                {formatLabel(licenseStatus)}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Licence number
                </p>
                <p className="mt-1 break-all text-sm font-semibold text-slate-800">
                  {driver.licenseNumber || "Not provided"}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Licence class
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {driver.licenseClass || "Not recorded"}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Issued date
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {formatDate(driver.licenseIssuedAt)}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Expiry date
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {formatDate(driver.licenseExpiresAt)}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                  <ShieldCheck size={19} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Compliance overview
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Recorded readiness status
                  </p>
                </div>
              </div>

              <span
                className={`rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase ${getStatusTone(complianceStatus)}`}
              >
                {formatLabel(complianceStatus)}
              </span>
            </div>

            <div className="mt-5 space-y-3">
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <span className="text-xs text-slate-500">
                  Medical clearance
                </span>
                <span className="text-xs font-semibold text-slate-800">
                  {formatLabel(driver.medicalClearanceStatus)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <span className="text-xs text-slate-500">
                  Training status
                </span>
                <span className="text-xs font-semibold text-slate-800">
                  {formatLabel(driver.trainingStatus)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-slate-500">
                  Last compliance review
                </span>
                <span className="text-xs font-semibold text-slate-800">
                  {formatDate(driver.lastComplianceReviewAt)}
                </span>
              </div>
            </div>

            {driver.complianceStatus === "non_compliant" && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-red-800">
                <ShieldAlert size={16} className="mt-0.5 shrink-0" />
                <p className="text-xs leading-5">
                  This driver has a recorded non-compliant status. Review the
                  underlying compliance records before assigning safety-critical
                  duties.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Recorded activity */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <SectionHeading
          eyebrow="Audit context"
          title="Profile activity"
          description="Selected timestamps from the driver's profile record. This is not a complete audit log."
          action={
            recentActivity.length > 3 ? (
              <button
                type="button"
                onClick={() => setShowAllActivity((current) => !current)}
                className="text-xs font-semibold text-blue-700 hover:text-blue-900"
              >
                {showAllActivity ? "Show less" : "Show all"}
              </button>
            ) : undefined
          }
        />

        {displayedActivity.length > 0 ? (
          <div className="space-y-4">
            {displayedActivity.map((item, index) => {
              const Icon = item.icon;

              return (
                <div key={item.id} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div className="rounded-xl bg-slate-100 p-2 text-slate-600">
                      <Icon size={16} />
                    </div>
                    {index !== displayedActivity.length - 1 && (
                      <div className="mt-2 h-5 w-px bg-slate-200" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1 pb-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-800">
                        {item.title}
                      </p>
                      <span className="text-[10px] text-slate-400">
                        {formatDate(item.date)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptySection
            icon={Clock3}
            title="No profile activity available"
            description="Activity will appear when the backend provides recorded profile events."
          />
        )}
      </section>

      {/* Footer metadata */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 text-[10px] text-slate-400">
        <span>
          Driver reference: {driver.employeeNumber || driver.id}
        </span>
        <span>
          Profile updated: {formatDate(driver.updatedAt)}
        </span>
      </div>
    </div>
  );
}
