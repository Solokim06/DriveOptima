import { useMemo, useState } from "react";
import {
  Award,
  BadgeCheck,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Clock3,
  ExternalLink,
  FileBadge,
  Filter,
  Info,
  Medal,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";

export type DriverBadgeCategory =
  | "safety"
  | "compliance"
  | "efficiency"
  | "service"
  | "training"
  | "recognition";

export type DriverBadgeStatus =
  | "earned"
  | "in_progress"
  | "expired"
  | "revoked";

export type DriverBadgeLevel =
  | "bronze"
  | "silver"
  | "gold"
  | "platinum";

export type DriverBadgeReviewStatus =
  | "verified"
  | "pending_review"
  | "rejected"
  | "not_applicable";

export interface DriverBadgeEvidence {
  id: string;
  label: string;
  type?: "certificate" | "assessment" | "audit" | "record" | "other";
  reference?: string | null;
  issuedBy?: string | null;
  issuedAt?: string | null;
  url?: string | null;
}

export interface DriverBadge {
  id: string;
  code?: string | null;
  name: string;
  description: string;
  category: DriverBadgeCategory;
  status: DriverBadgeStatus;
  level?: DriverBadgeLevel | null;
  reviewStatus: DriverBadgeReviewStatus;
  issuer: string;
  issuerType?: "internal" | "external" | "regulatory" | "unknown";
  issuedAt?: string | null;
  expiresAt?: string | null;
  revokedAt?: string | null;
  revokedReason?: string | null;
  criteria?: string | null;
  progressPercent?: number | null;
  evidence?: DriverBadgeEvidence[];
  credentialId?: string | null;
  isOfficialCredential?: boolean;
  verificationUrl?: string | null;
  lastVerifiedAt?: string | null;
  metadata?: Record<string, unknown>;
}

export interface DriverBadgesListProps {
  badges: DriverBadge[];
  isLoading?: boolean;
  error?: string | null;
  onRefresh?: () => void;
  onBadgeSelect?: (badge: DriverBadge) => void;
  onEvidenceOpen?: ((evidence: DriverBadgeEvidence) => void) | undefined;
  compact?: boolean;
  showHeader?: boolean;
  maxItems?: number;
}

type CategoryFilter = "all" | DriverBadgeCategory;
type StatusFilter = "all" | DriverBadgeStatus;

const CATEGORY_CONFIG: Record<
  DriverBadgeCategory,
  { label: string; description: string }
> = {
  safety: {
    label: "Safety",
    description: "Validated safe-driving achievements and safety milestones.",
  },
  compliance: {
    label: "Compliance",
    description: "Verified regulatory and organizational credentials.",
  },
  efficiency: {
    label: "Efficiency",
    description: "Validated fuel, energy, and operational efficiency achievements.",
  },
  service: {
    label: "Service",
    description: "Verified customer service and delivery performance.",
  },
  training: {
    label: "Training",
    description: "Completed training programmes and assessed competencies.",
  },
  recognition: {
    label: "Recognition",
    description: "Formally approved organizational recognition.",
  },
};

const STATUS_CONFIG: Record<
  DriverBadgeStatus,
  { label: string; className: string }
> = {
  earned: {
    label: "Earned",
    className: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  },
  in_progress: {
    label: "In progress",
    className: "bg-blue-50 text-blue-700 ring-blue-200",
  },
  expired: {
    label: "Expired",
    className: "bg-amber-50 text-amber-700 ring-amber-200",
  },
  revoked: {
    label: "Revoked",
    className: "bg-rose-50 text-rose-700 ring-rose-200",
  },
};

const LEVEL_CONFIG: Record<
  DriverBadgeLevel,
  { label: string; className: string }
> = {
  bronze: {
    label: "Bronze",
    className: "bg-orange-50 text-orange-800 ring-orange-200",
  },
  silver: {
    label: "Silver",
    className: "bg-slate-100 text-slate-700 ring-slate-200",
  },
  gold: {
    label: "Gold",
    className: "bg-amber-50 text-amber-800 ring-amber-200",
  },
  platinum: {
    label: "Platinum",
    className: "bg-violet-50 text-violet-700 ring-violet-200",
  },
};

const REVIEW_CONFIG: Record<
  DriverBadgeReviewStatus,
  { label: string; className: string }
> = {
  verified: {
    label: "Verified",
    className: "text-emerald-700",
  },
  pending_review: {
    label: "Pending review",
    className: "text-amber-700",
  },
  rejected: {
    label: "Rejected",
    className: "text-rose-700",
  },
  not_applicable: {
    label: "Not applicable",
    className: "text-slate-500",
  },
};

function formatDate(value?: string | null): string {
  if (!value) return "Not recorded";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Invalid date";

  return new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function daysUntil(value?: string | null): number | null {
  if (!value) return null;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return Math.ceil((date.getTime() - Date.now()) / 86_400_000);
}

function isCurrentlyValid(badge: DriverBadge): boolean {
  if (badge.status !== "earned" || badge.reviewStatus !== "verified") {
    return false;
  }

  if (badge.revokedAt) return false;

  if (badge.expiresAt) {
    const expiry = new Date(badge.expiresAt);
    if (Number.isNaN(expiry.getTime()) || expiry.getTime() < Date.now()) {
      return false;
    }
  }

  return true;
}

function getExpiryMessage(badge: DriverBadge): string | null {
  if (!badge.expiresAt || badge.status !== "earned") return null;

  const remaining = daysUntil(badge.expiresAt);
  if (remaining === null) return null;

  if (remaining < 0) return "Expiry date has passed";
  if (remaining === 0) return "Expires today";
  if (remaining <= 30) return `Expires in ${remaining} days`;

  return null;
}

function getCategoryIcon(category: DriverBadgeCategory) {
  switch (category) {
    case "safety":
      return ShieldCheck;
    case "compliance":
      return FileBadge;
    case "efficiency":
      return Sparkles;
    case "service":
      return Award;
    case "training":
      return BadgeCheck;
    case "recognition":
      return Medal;
    default:
      return Award;
  }
}

function classNames(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

function StatCard({
  label,
  value,
  icon: Icon,
  description,
}: {
  label: string;
  value: number;
  icon: typeof Award;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-slate-500">{label}</span>
        <span className="rounded-lg bg-slate-50 p-2 text-slate-500">
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
        {value}
      </p>
      <p className="mt-1 text-xs text-slate-500">{description}</p>
    </div>
  );
}

function BadgeDetails({
  badge,
  onClose,
  onEvidenceOpen,
}: {
  badge: DriverBadge;
  onClose: () => void;
  onEvidenceOpen?: ((evidence: DriverBadgeEvidence) => void) | undefined;
}) {
  const CategoryIcon = getCategoryIcon(badge.category);
  const status = STATUS_CONFIG[badge.status];
  const review = REVIEW_CONFIG[badge.reviewStatus];
  const expiryMessage = getExpiryMessage(badge);
  const valid = isCurrentlyValid(badge);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="driver-badge-detail-title"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/95 px-6 py-4 backdrop-blur">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-slate-100 p-2.5 text-slate-700">
              <CategoryIcon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Driver achievement
              </p>
              <h3
                id="driver-badge-detail-title"
                className="text-base font-semibold text-slate-900"
              >
                Badge details
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close badge details"
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-700">
              <CategoryIcon className="h-9 w-9" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={classNames(
                    "rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset",
                    status.className,
                  )}
                >
                  {status.label}
                </span>
                {badge.level && (
                  <span
                    className={classNames(
                      "rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset",
                      LEVEL_CONFIG[badge.level].className,
                    )}
                  >
                    {LEVEL_CONFIG[badge.level].label}
                  </span>
                )}
                {badge.isOfficialCredential && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200">
                    <FileBadge className="h-3.5 w-3.5" />
                    Credential
                  </span>
                )}
              </div>

              <h4 className="mt-3 text-xl font-semibold text-slate-900">
                {badge.name}
              </h4>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                {badge.description}
              </p>
              <p className="mt-3 text-xs text-slate-500">
                Issued by <span className="font-medium text-slate-700">{badge.issuer}</span>
              </p>
            </div>
          </div>

          {!valid && badge.status === "earned" && (
            <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="text-sm font-semibold">Validity requires attention</p>
                <p className="mt-1 text-xs leading-5">
                  This record is not currently confirmed as a valid, verified achievement.
                  Check its review status and expiry information before relying on it.
                </p>
              </div>
            </div>
          )}

          {badge.status === "revoked" && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-rose-800">
                <XCircle className="h-4 w-4" />
                This badge has been revoked
              </div>
              {badge.revokedReason && (
                <p className="mt-2 text-sm text-rose-700">{badge.revokedReason}</p>
              )}
              {badge.revokedAt && (
                <p className="mt-1 text-xs text-rose-600">
                  Revoked on {formatDate(badge.revokedAt)}
                </p>
              )}
            </div>
          )}

          {badge.status === "in_progress" && (
            <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-blue-900">Achievement progress</span>
                <span className="font-semibold tabular-nums text-blue-800">
                  {Math.max(0, Math.min(100, badge.progressPercent ?? 0))}%
                </span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-blue-100">
                <div
                  className="h-full rounded-full bg-blue-600 transition-all"
                  style={{
                    width: `${Math.max(0, Math.min(100, badge.progressPercent ?? 0))}%`,
                  }}
                />
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <DetailField label="Category" value={CATEGORY_CONFIG[badge.category].label} />
            <DetailField label="Review status" value={review.label} valueClass={review.className} />
            <DetailField label="Issued date" value={formatDate(badge.issuedAt)} />
            <DetailField label="Expiry date" value={formatDate(badge.expiresAt)} />
            <DetailField label="Credential ID" value={badge.credentialId || "Not provided"} />
            <DetailField label="Badge code" value={badge.code || "Not provided"} />
            <DetailField label="Issuer type" value={badge.issuerType || "Not specified"} />
            <DetailField label="Last verified" value={formatDate(badge.lastVerifiedAt)} />
          </div>

          {expiryMessage && (
            <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              <CalendarClock className="h-4 w-4 shrink-0" />
              {expiryMessage}
            </div>
          )}

          {badge.criteria && (
            <section>
              <h5 className="text-sm font-semibold text-slate-900">Award criteria</h5>
              <p className="mt-2 rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">
                {badge.criteria}
              </p>
            </section>
          )}

          <section>
            <div className="mb-3 flex items-center justify-between">
              <h5 className="text-sm font-semibold text-slate-900">Evidence and verification</h5>
              <span className="text-xs text-slate-500">
                {badge.evidence?.length ?? 0} record(s)
              </span>
            </div>

            {badge.evidence && badge.evidence.length > 0 ? (
              <div className="space-y-2">
                {badge.evidence.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 rounded-xl border border-slate-200 p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="rounded-lg bg-slate-100 p-2 text-slate-600">
                        <FileBadge className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {item.label}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {item.type || "Evidence"} · {item.issuedBy || "Issuer not recorded"}
                        </p>
                        {item.reference && (
                          <p className="mt-1 break-all text-xs text-slate-500">
                            Reference: {item.reference}
                          </p>
                        )}
                      </div>
                    </div>

                    {onEvidenceOpen && (
                      <button
                        type="button"
                        onClick={() => onEvidenceOpen(item)}
                        className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                      >
                        View evidence
                        <ExternalLink className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 p-5 text-center">
                <Info className="mx-auto h-5 w-5 text-slate-400" />
                <p className="mt-2 text-sm font-medium text-slate-700">
                  No evidence attached
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Evidence has not been supplied for this record.
                </p>
              </div>
            )}
          </section>

          {badge.verificationUrl && (
            <a
              href={badge.verificationUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-800"
            >
              Open issuer verification
              <ExternalLink className="h-4 w-4" />
            </a>
          )}

          <p className="rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-500">
            A badge is an achievement record, not automatically a legal licence or
            regulatory certification. Confirm the issuing authority and current validity
            before using it for compliance decisions.
          </p>
        </div>
      </section>
    </div>
  );
}

function DetailField({
  label,
  value,
  valueClass,
}: {
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={classNames("mt-1 break-words text-sm font-semibold text-slate-800", valueClass)}>
        {value}
      </p>
    </div>
  );
}

export default function DriverBadgesList({
  badges,
  isLoading = false,
  error = null,
  onRefresh,
  onBadgeSelect,
  onEvidenceOpen,
  compact = false,
  showHeader = true,
  maxItems,
}: DriverBadgesListProps) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sortBy, setSortBy] = useState<"recent" | "name" | "expiry">("recent");
  const [selectedBadge, setSelectedBadge] = useState<DriverBadge | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const summary = useMemo(() => {
    const earned = badges.filter((badge) => badge.status === "earned").length;
    const verified = badges.filter(isCurrentlyValid).length;
    const inProgress = badges.filter((badge) => badge.status === "in_progress").length;
    const attention = badges.filter(
      (badge) =>
        badge.status === "expired" ||
        badge.status === "revoked" ||
        badge.reviewStatus === "pending_review" ||
        Boolean(getExpiryMessage(badge)),
    ).length;

    return { earned, verified, inProgress, attention };
  }, [badges]);

  const filteredBadges = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    const result = badges.filter((badge) => {
      const matchesSearch =
        !normalizedSearch ||
        [
          badge.name,
          badge.description,
          badge.issuer,
          badge.code,
          badge.credentialId,
          badge.criteria,
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(normalizedSearch));

      const matchesCategory =
        categoryFilter === "all" || badge.category === categoryFilter;

      const matchesStatus =
        statusFilter === "all" || badge.status === statusFilter;

      return matchesSearch && matchesCategory && matchesStatus;
    });

    result.sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);

      if (sortBy === "expiry") {
        const aTime = a.expiresAt ? new Date(a.expiresAt).getTime() : Infinity;
        const bTime = b.expiresAt ? new Date(b.expiresAt).getTime() : Infinity;
        return aTime - bTime;
      }

      const aTime = a.issuedAt ? new Date(a.issuedAt).getTime() : 0;
      const bTime = b.issuedAt ? new Date(b.issuedAt).getTime() : 0;
      return bTime - aTime;
    });

    return typeof maxItems === "number" && maxItems > 0
      ? result.slice(0, maxItems)
      : result;
  }, [badges, search, categoryFilter, statusFilter, sortBy, maxItems]);

  const openBadge = (badge: DriverBadge) => {
    setSelectedBadge(badge);
    onBadgeSelect?.(badge);
  };

  return (
    <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      {showHeader && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-amber-50 p-2 text-amber-700">
                <Award className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Achievements & credentials
                </h2>
                <p className="mt-0.5 text-sm text-slate-500">
                  Verified milestones, training records, and recognition
                </p>
              </div>
            </div>
          </div>

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw className={classNames("h-4 w-4", isLoading && "animate-spin")} />
              Refresh
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          label="Earned"
          value={summary.earned}
          icon={Award}
          description="Recorded achievements"
        />
        <StatCard
          label="Verified"
          value={summary.verified}
          icon={ShieldCheck}
          description="Currently valid and verified"
        />
        <StatCard
          label="In progress"
          value={summary.inProgress}
          icon={Clock3}
          description="Still being completed"
        />
        <StatCard
          label="Needs attention"
          value={summary.attention}
          icon={ShieldAlert}
          description="Expiry or review required"
        />
      </div>

      {error && (
        <div className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2 text-sm text-rose-800">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="shrink-0 text-sm font-semibold text-rose-800 underline underline-offset-2"
            >
              Try again
            </button>
          )}
        </div>
      )}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search achievements, issuers, or credential IDs..."
            aria-label="Search driver achievements"
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowFilters((current) => !current)}
            aria-expanded={showFilters}
            className={classNames(
              "inline-flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition",
              showFilters
                ? "border-blue-200 bg-blue-50 text-blue-700"
                : "border-slate-200 text-slate-700 hover:bg-slate-50",
            )}
          >
            <Filter className="h-4 w-4" />
            Filters
            <ChevronDown
              className={classNames("h-4 w-4 transition", showFilters && "rotate-180")}
            />
          </button>

          <select
            value={sortBy}
            onChange={(event) =>
              setSortBy(event.target.value as "recent" | "name" | "expiry")
            }
            aria-label="Sort achievements"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
          >
            <option value="recent">Most recent</option>
            <option value="name">Name A–Z</option>
            <option value="expiry">Expiry date</option>
          </select>
        </div>
      </div>

      {showFilters && (
        <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
          <label className="space-y-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Category
            </span>
            <select
              value={categoryFilter}
              onChange={(event) =>
                setCategoryFilter(event.target.value as CategoryFilter)
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-400"
            >
              <option value="all">All categories</option>
              {Object.entries(CATEGORY_CONFIG).map(([value, config]) => (
                <option key={value} value={value}>
                  {config.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Status
            </span>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-400"
            >
              <option value="all">All statuses</option>
              {Object.entries(STATUS_CONFIG).map(([value, config]) => (
                <option key={value} value={value}>
                  {config.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>
          Showing <strong className="font-semibold text-slate-700">{filteredBadges.length}</strong>
          {maxItems && filteredBadges.length === maxItems ? " (limited view)" : ""} record(s)
        </span>
        {(search || categoryFilter !== "all" || statusFilter !== "all") && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setCategoryFilter("all");
              setStatusFilter("all");
            }}
            className="font-semibold text-blue-700 hover:text-blue-800"
          >
            Clear filters
          </button>
        )}
      </div>

      {isLoading && badges.length === 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: compact ? 2 : 6 }).map((_, index) => (
            <div
              key={index}
              className="animate-pulse rounded-xl border border-slate-200 p-4"
            >
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl bg-slate-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-2/3 rounded bg-slate-100" />
                  <div className="h-3 w-1/2 rounded bg-slate-100" />
                </div>
              </div>
              <div className="mt-5 h-3 w-full rounded bg-slate-100" />
              <div className="mt-2 h-3 w-3/4 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : filteredBadges.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 px-5 py-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <Award className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-sm font-semibold text-slate-900">
            {badges.length === 0 ? "No achievement records yet" : "No matching records"}
          </h3>
          <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-500">
            {badges.length === 0
              ? "Verified achievements and credentials will appear here when they are issued and recorded."
              : "Try adjusting your search or filters to find the achievement you are looking for."}
          </p>
          {badges.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCategoryFilter("all");
                setStatusFilter("all");
              }}
              className="mt-4 text-sm font-semibold text-blue-700 hover:text-blue-800"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div
          className={classNames(
            "grid gap-3",
            compact ? "sm:grid-cols-2" : "sm:grid-cols-2 xl:grid-cols-3",
          )}
        >
          {filteredBadges.map((badge) => {
            const CategoryIcon = getCategoryIcon(badge.category);
            const expiryMessage = getExpiryMessage(badge);
            const valid = isCurrentlyValid(badge);

            return (
              <button
                key={badge.id}
                type="button"
                onClick={() => openBadge(badge)}
                className="group flex h-full min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-blue-200"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition group-hover:bg-blue-50 group-hover:text-blue-700">
                    <CategoryIcon className="h-6 w-6" />
                  </span>

                  <div className="flex min-w-0 flex-wrap justify-end gap-1.5">
                    <span
                      className={classNames(
                        "rounded-full px-2 py-1 text-[10px] font-semibold ring-1 ring-inset",
                        STATUS_CONFIG[badge.status].className,
                      )}
                    >
                      {STATUS_CONFIG[badge.status].label}
                    </span>
                    {badge.level && (
                      <span
                        className={classNames(
                          "rounded-full px-2 py-1 text-[10px] font-semibold ring-1 ring-inset",
                          LEVEL_CONFIG[badge.level].className,
                        )}
                      >
                        {LEVEL_CONFIG[badge.level].label}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 min-w-0 flex-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {CATEGORY_CONFIG[badge.category].label}
                  </p>
                  <h3 className="mt-1 line-clamp-2 text-sm font-semibold text-slate-900 group-hover:text-blue-700">
                    {badge.name}
                  </h3>
                  <p className="mt-2 line-clamp-3 text-xs leading-5 text-slate-500">
                    {badge.description}
                  </p>
                </div>

                {badge.status === "in_progress" && (
                  <div className="mt-4">
                    <div className="mb-1.5 flex justify-between text-[11px] text-slate-500">
                      <span>Progress</span>
                      <span className="font-semibold tabular-nums">
                        {Math.max(0, Math.min(100, badge.progressPercent ?? 0))}%
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-blue-500"
                        style={{
                          width: `${Math.max(0, Math.min(100, badge.progressPercent ?? 0))}%`,
                        }}
                      />
                    </div>
                  </div>
                )}

                <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate text-slate-500">
                      Issued by {badge.issuer}
                    </span>
                    {badge.reviewStatus === "verified" ? (
                      <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Verified
                      </span>
                    ) : (
                      <span
                        className={classNames(
                          "shrink-0 font-semibold",
                          REVIEW_CONFIG[badge.reviewStatus].className,
                        )}
                      >
                        {REVIEW_CONFIG[badge.reviewStatus].label}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span>Issued {formatDate(badge.issuedAt)}</span>
                    {badge.expiresAt && (
                      <span
                        className={classNames(
                          "inline-flex items-center gap-1",
                          expiryMessage ? "font-semibold text-amber-700" : "",
                          !valid && badge.status === "earned" && "text-rose-700",
                        )}
                      >
                        <CalendarClock className="h-3.5 w-3.5" />
                        {expiryMessage || `Expires ${formatDate(badge.expiresAt)}`}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <div className="flex items-start gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs leading-5 text-slate-500">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
        <p>
          Achievement status is based on recorded issuer and review information.
          Driving telemetry alone must not automatically grant a credential or establish
          regulatory compliance.
        </p>
      </div>

      {selectedBadge && (
        <BadgeDetails
          badge={selectedBadge}
          onClose={() => setSelectedBadge(null)}
          onEvidenceOpen={onEvidenceOpen}
        />
      )}
    </section>
  );
}
