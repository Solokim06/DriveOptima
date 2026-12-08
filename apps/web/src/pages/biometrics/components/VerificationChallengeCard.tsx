import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Fingerprint,
  Info,
  Loader2,
  ShieldCheck,
  X,
} from "lucide-react";

export type VerificationChallengeType =
  | "face_presence"
  | "head_turn"
  | "blink"
  | "look_at_camera"
  | "follow_instruction"
  | "unknown";

export type VerificationChallengeStatus =
  | "pending"
  | "in_progress"
  | "completed"
  | "expired"
  | "failed";

export interface VerificationChallenge {
  id: string;
  type: VerificationChallengeType;
  title: string;
  instruction: string;
  status: VerificationChallengeStatus;
  expiresAt: string;
  sequence?: number;
  totalChallenges?: number;
}

interface VerificationChallengeCardProps {
  challenge: VerificationChallenge;
  onCancel: () => void;
  isCancelling?: boolean;
}

const CHALLENGE_GUIDANCE: Record<
  VerificationChallengeType,
  string
> = {
  face_presence:
    "Position your face clearly within the camera frame and remain still.",
  head_turn:
    "Follow the direction displayed by the trusted verification service.",
  blink:
    "Follow the instruction to blink naturally when prompted.",
  look_at_camera:
    "Look directly toward the camera when prompted.",
  follow_instruction:
    "Complete the instruction exactly as displayed.",
  unknown:
    "Follow the verification instruction provided by the server.",
};

const STATUS_CONFIGURATION: Record<
  VerificationChallengeStatus,
  {
    label: string;
    className: string;
  }
> = {
  pending: {
    label: "Pending",
    className:
      "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  },
  in_progress: {
    label: "In progress",
    className:
      "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
  },
  completed: {
    label: "Completed",
    className:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
  },
  expired: {
    label: "Expired",
    className:
      "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
  },
  failed: {
    label: "Failed",
    className:
      "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300",
  },
};

function getRemainingSeconds(expiresAt: string): number {
  const expiry = new Date(expiresAt).getTime();

  if (Number.isNaN(expiry)) {
    return 0;
  }

  return Math.max(0, Math.floor((expiry - Date.now()) / 1000));
}

function formatRemainingTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(
    remainingSeconds,
  ).padStart(2, "0")}`;
}

function getChallengeIcon(type: VerificationChallengeType) {
  switch (type) {
    case "face_presence":
    case "look_at_camera":
      return Fingerprint;
    case "head_turn":
    case "blink":
    case "follow_instruction":
    case "unknown":
    default:
      return ShieldCheck;
  }
}

export default function VerificationChallengeCard({
  challenge,
  onCancel,
  isCancelling = false,
}: VerificationChallengeCardProps) {
  const [remainingSeconds, setRemainingSeconds] = useState(() =>
    getRemainingSeconds(challenge.expiresAt),
  );

  useEffect(() => {
    setRemainingSeconds(getRemainingSeconds(challenge.expiresAt));

    if (
      challenge.status === "completed" ||
      challenge.status === "failed" ||
      challenge.status === "expired"
    ) {
      return;
    }

    const interval = window.setInterval(() => {
      setRemainingSeconds(getRemainingSeconds(challenge.expiresAt));
    }, 1000);

    return () => window.clearInterval(interval);
  }, [challenge.expiresAt, challenge.status]);

  const ChallengeIcon = useMemo(
    () => getChallengeIcon(challenge.type),
    [challenge.type],
  );

  const statusConfig = STATUS_CONFIGURATION[challenge.status];
  const isExpired =
    remainingSeconds <= 0 ||
    challenge.status === "expired";

  const isTerminal =
    challenge.status === "completed" ||
    challenge.status === "failed" ||
    challenge.status === "expired";

  return (
    <section
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950"
      aria-labelledby="verification-challenge-title"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-blue-50 p-2 dark:bg-blue-950/40">
            <Fingerprint className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          </div>

          <div>
            <h3
              id="verification-challenge-title"
              className="font-semibold text-slate-900 dark:text-white"
            >
              Verification challenge
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Server-issued verification instruction
            </p>
          </div>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${statusConfig.className}`}
        >
          {statusConfig.label}
        </span>
      </div>

      <div className="space-y-5 p-5">
        {typeof challenge.sequence === "number" &&
          typeof challenge.totalChallenges === "number" &&
          challenge.totalChallenges > 0 && (
            <div>
              <div className="mb-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Challenge sequence</span>
                <span>
                  {challenge.sequence} of {challenge.totalChallenges}
                </span>
              </div>

              <div
                className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={challenge.totalChallenges}
                aria-valuenow={Math.min(
                  challenge.sequence,
                  challenge.totalChallenges,
                )}
              >
                <div
                  className="h-full rounded-full bg-blue-600 transition-all"
                  style={{
                    width: `${
                      (Math.min(
                        challenge.sequence,
                        challenge.totalChallenges,
                      ) /
                        challenge.totalChallenges) *
                      100
                    }%`,
                  }}
                />
              </div>
            </div>
          )}

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm dark:bg-slate-800">
            <ChallengeIcon className="h-7 w-7 text-blue-600 dark:text-blue-400" />
          </div>

          <div className="mt-4 text-center">
            <h4 className="text-lg font-semibold text-slate-900 dark:text-white">
              {challenge.title}
            </h4>

            <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {challenge.instruction}
            </p>
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-lg border border-blue-100 bg-blue-50 p-3 text-left dark:border-blue-900/50 dark:bg-blue-950/30">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
            <p className="text-xs leading-relaxed text-blue-800 dark:text-blue-300">
              {CHALLENGE_GUIDANCE[challenge.type]}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-slate-100 p-2 dark:bg-slate-800">
              <Clock3 className="h-5 w-5 text-slate-500" />
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Challenge expiry
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-200">
                {isExpired
                  ? "Expired"
                  : formatRemainingTime(remainingSeconds)}
              </p>
            </div>
          </div>

          {!isTerminal && !isExpired && (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Complete before the timer expires
            </span>
          )}
        </div>

        {challenge.status === "completed" && (
          <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/30">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div>
              <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                Challenge completed
              </p>
              <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">
                The challenge response has been marked as completed. The
                overall verification result remains subject to server-side
                validation.
              </p>
            </div>
          </div>
        )}

        {(challenge.status === "failed" || isExpired) && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-950/30"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div>
              <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                {isExpired ? "Challenge expired" : "Challenge unsuccessful"}
              </p>
              <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
                The verification service must determine whether a new
                challenge can be issued. Do not treat this result alone as
                evidence of fraud.
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Challenge ID:{" "}
            <span className="font-mono">
              {challenge.id.slice(0, 16)}
            </span>
          </p>

          <button
            type="button"
            onClick={onCancel}
            disabled={isCancelling || isTerminal}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:text-slate-300 dark:hover:border-red-900 dark:hover:bg-red-950/30 dark:hover:text-red-300"
          >
            {isCancelling ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <X className="h-4 w-4" />
            )}
            {isCancelling ? "Cancelling..." : "Cancel verification"}
          </button>
        </div>
      </div>
    </section>
  );
}
