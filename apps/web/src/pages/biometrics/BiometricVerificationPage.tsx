import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Fingerprint,
  Info,
  Loader2,
  LockKeyhole,
  ShieldCheck,
  UserRound,
  XCircle,
} from "lucide-react";

import { useBiometricsFlow } from "./hooks/useBiometricsFlow";
import ConsentPolicyModal from "./components/ConsentPolicyModal";
import LivenessCameraCapture from "./components/LivenessCameraCapture";
import VerificationChallengeCard from "./components/VerificationChallengeCard";

type VerificationPurpose =
  | "driver_onboarding"
  | "driver_identity_check"
  | "high_risk_action"
  | "account_recovery";

const PURPOSE_OPTIONS: {
  value: VerificationPurpose;
  label: string;
  description: string;
}[] = [
  {
    value: "driver_onboarding",
    label: "Driver onboarding",
    description: "Confirm a driver's identity during organization onboarding.",
  },
  {
    value: "driver_identity_check",
    label: "Driver identity check",
    description: "Perform an identity check for an existing driver.",
  },
  {
    value: "high_risk_action",
    label: "High-risk action",
    description: "Require an additional identity check before a sensitive operation.",
  },
  {
    value: "account_recovery",
    label: "Account recovery",
    description: "Support an identity check during an account recovery process.",
  },
];

const CONSENT_POLICY_VERSION = "biometric-consent-v1";

export default function BiometricVerificationPage() {
  const {
    activeVerification,
    verificationResult,
    isStartingVerification,
    isSubmittingLiveness,
    error,
    canInitiateVerification,
    startVerification,
    submitLivenessResult,
    cancelVerification,
    clearVerificationResult,
  } = useBiometricsFlow();

  const [subjectReference, setSubjectReference] = useState("");
  const [purpose, setPurpose] =
    useState<VerificationPurpose>("driver_onboarding");
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [consentModalOpen, setConsentModalOpen] = useState(false);
  const [formError, setFormError] = useState("");

  const hasActiveSession = Boolean(activeVerification);
  const isBusy = isStartingVerification || isSubmittingLiveness;

  async function handleStartVerification(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    const normalizedReference = subjectReference.trim();

    if (!normalizedReference) {
      setFormError("Enter the driver's or subject's authorized reference.");
      return;
    }

    if (normalizedReference.length > 128) {
      setFormError("The subject reference cannot exceed 128 characters.");
      return;
    }

    if (!consentAccepted) {
      setFormError(
        "Explicit consent must be obtained before starting biometric verification.",
      );
      return;
    }

    if (!canInitiateVerification) {
      setFormError(
        "Your account is not authorized to initiate biometric verification.",
      );
      return;
    }

    try {
      await startVerification({
        subjectReference: normalizedReference,
        purpose,
        consentPolicyVersion: CONSENT_POLICY_VERSION,
      });
    } catch {
      // The hook exposes the detailed request error.
    }
  }

  async function handleCaptureComplete(captureToken: string) {
    if (!activeVerification?.sessionId || !captureToken) {
      setFormError(
        "The verification session or capture token is missing. Please restart verification.",
      );
      return;
    }

    setFormError("");

    try {
      await submitLivenessResult({
        sessionId: activeVerification.sessionId,
        captureToken,
      });
    } catch {
      // The hook exposes the detailed request error.
    }
  }

  async function handleCancelVerification() {
    setFormError("");

    try {
      await cancelVerification();
    } catch {
      // The hook exposes the detailed request error.
    }
  }

  function handleNewVerification() {
    clearVerificationResult();
    setSubjectReference("");
    setPurpose("driver_onboarding");
    setConsentAccepted(false);
    setFormError("");
  }

  return (
    <main className="space-y-7 px-4 py-6 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-blue-600 dark:text-blue-400">
            <Fingerprint size={17} aria-hidden="true" />
            Identity and access security
          </div>

          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 dark:text-white sm:text-3xl">
            Biometric verification
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
            Verify identity through a consent-based verification session with
            server-validated liveness checks and auditable outcomes.
          </p>
        </div>

        <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/20 dark:text-emerald-400">
          <LockKeyhole size={15} aria-hidden="true" />
          Protected verification workflow
        </div>
      </header>

      {(error || formError) && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/20"
        >
          <AlertTriangle
            size={19}
            className="mt-0.5 shrink-0 text-red-600 dark:text-red-400"
            aria-hidden="true"
          />
          <div>
            <p className="text-sm font-semibold text-red-800 dark:text-red-300">
              Verification issue
            </p>
            <p className="mt-1 text-sm text-red-700 dark:text-red-400">
              {formError || error}
            </p>
          </div>
        </div>
      )}

      {verificationResult && (
        <section
          aria-live="polite"
          className={`rounded-2xl border p-5 ${
            verificationResult.status === "verified"
              ? "border-emerald-200 bg-emerald-50 dark:border-emerald-900/50 dark:bg-emerald-950/20"
              : "border-amber-200 bg-amber-50 dark:border-amber-900/50 dark:bg-amber-950/20"
          }`}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              {verificationResult.status === "verified" ? (
                <CheckCircle2
                  size={25}
                  className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
              ) : (
                <Info
                  size={25}
                  className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400"
                  aria-hidden="true"
                />
              )}

              <div>
                <h2 className="font-semibold text-slate-900 dark:text-white">
                  {verificationResult.status === "verified"
                    ? "Identity verification completed"
                    : "Verification requires further attention"}
                </h2>
                <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  {verificationResult.message}
                </p>

                {verificationResult.reference && (
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    Reference: {verificationResult.reference}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleNewVerification}
              className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Start another
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {!verificationResult && !hasActiveSession && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(300px,0.65fr)]">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="rounded-xl bg-blue-500/10 p-3 text-blue-600 dark:text-blue-400">
                <UserRound size={21} aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-semibold text-slate-900 dark:text-white">
                  Start an identity verification
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Provide the subject reference and select the legitimate
                  purpose for this verification.
                </p>
              </div>
            </div>

            <form onSubmit={handleStartVerification} className="mt-6 space-y-5">
              <div>
                <label
                  htmlFor="subject-reference"
                  className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Driver or subject reference
                </label>
                <input
                  id="subject-reference"
                  type="text"
                  value={subjectReference}
                  onChange={(event) => setSubjectReference(event.target.value)}
                  placeholder="Enter an authorized driver ID or reference"
                  maxLength={128}
                  autoComplete="off"
                  disabled={!canInitiateVerification || isBusy}
                  className="min-h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Use an internal reference. Do not enter national ID numbers,
                  passwords or other unnecessary personal information here.
                </p>
              </div>

              <fieldset>
                <legend className="mb-3 text-sm font-medium text-slate-700 dark:text-slate-300">
                  Verification purpose
                </legend>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {PURPOSE_OPTIONS.map((option) => (
                    <label
                      key={option.value}
                      className={`flex cursor-pointer gap-3 rounded-xl border p-4 transition ${
                        purpose === option.value
                          ? "border-blue-500 bg-blue-50/70 ring-1 ring-blue-500/20 dark:bg-blue-950/20"
                          : "border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600"
                      }`}
                    >
                      <input
                        type="radio"
                        name="verification-purpose"
                        value={option.value}
                        checked={purpose === option.value}
                        onChange={() => setPurpose(option.value)}
                        disabled={!canInitiateVerification || isBusy}
                        className="mt-1 accent-blue-600"
                      />
                      <span>
                        <span className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                          {option.label}
                        </span>
                        <span className="mt-1 block text-xs leading-5 text-slate-500 dark:text-slate-400">
                          {option.description}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950/60">
                <div className="flex items-start gap-3">
                  <ClipboardCheck
                    size={19}
                    className="mt-0.5 shrink-0 text-slate-500 dark:text-slate-400"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                      Informed consent is required
                    </p>
                    <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
                      The subject must be informed about the purpose, processing,
                      retention and available alternatives before biometric
                      capture begins.
                    </p>

                    <button
                      type="button"
                      onClick={() => setConsentModalOpen(true)}
                      className="mt-3 text-sm font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
                    >
                      Review consent policy
                    </button>

                    <label className="mt-4 flex cursor-pointer items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={consentAccepted}
                        onChange={(event) =>
                          setConsentAccepted(event.target.checked)
                        }
                        disabled={!canInitiateVerification || isBusy}
                        className="mt-0.5 size-4 rounded border-slate-300 accent-blue-600"
                      />
                      <span className="text-xs leading-5 text-slate-600 dark:text-slate-300">
                        I confirm that the subject has received the consent
                        information and has explicitly agreed to this
                        verification process.
                      </span>
                    </label>
                  </div>
                </div>
              </div>

              {!canInitiateVerification && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-300">
                  Your account does not have permission to initiate biometric
                  verification.
                </div>
              )}

              <button
                type="submit"
                disabled={
                  !canInitiateVerification ||
                  !consentAccepted ||
                  isBusy
                }
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isStartingVerification ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    Creating secure session...
                  </>
                ) : (
                  <>
                    <ShieldCheck size={17} />
                    Begin verification
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>
          </section>

          <aside className="space-y-4">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-semibold text-slate-900 dark:text-white">
                Verification process
              </h2>

              <ol className="mt-5 space-y-5">
                {[
                  {
                    title: "Confirm identity reference",
                    description:
                      "Select the authorized subject and verification purpose.",
                  },
                  {
                    title: "Record informed consent",
                    description:
                      "Explain the process and obtain explicit agreement.",
                  },
                  {
                    title: "Complete liveness challenge",
                    description:
                      "Follow the session-specific instructions using the camera.",
                  },
                  {
                    title: "Receive verified outcome",
                    description:
                      "The backend evaluates the submitted evidence and records the result.",
                  },
                ].map((step, index) => (
                  <li key={step.title} className="flex gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-blue-500/10 text-sm font-semibold text-blue-600 dark:text-blue-400">
                      {index + 1}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        {step.title}
                      </p>
                      <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
                        {step.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <section className="rounded-2xl border border-blue-200 bg-blue-50/70 p-5 dark:border-blue-900/50 dark:bg-blue-950/20">
              <div className="flex items-start gap-3">
                <LockKeyhole
                  size={20}
                  className="mt-0.5 shrink-0 text-blue-600 dark:text-blue-400"
                  aria-hidden="true"
                />
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Privacy by design
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-400">
                    Camera availability is not proof of identity. Verification
                    decisions must come from the trusted backend service.
                    Biometric captures must not be stored in browser storage,
                    application logs or analytics.
                  </p>
                </div>
              </div>
            </section>
          </aside>
        </div>
      )}

      {!verificationResult && activeVerification && (
        <section className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
          <div className="space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-slate-900 dark:text-white">
                    Active verification session
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Session: {activeVerification.sessionId}
                  </p>
                </div>

                <span className="rounded-full bg-blue-500/10 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:text-blue-300">
                  {activeVerification.status}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Subject reference
                  </p>
                  <p className="mt-1 break-all text-sm font-medium text-slate-800 dark:text-slate-200">
                    {activeVerification.subjectReference}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Session expires
                  </p>
                  <p className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-200">
                    {new Date(activeVerification.expiresAt).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

            <LivenessCameraCapture
              sessionId={activeVerification.sessionId}
              disabled={isBusy}
              onCaptureComplete={handleCaptureComplete}
            />
          </div>

          <div className="space-y-5">
            <VerificationChallengeCard
              challenge={activeVerification.challenge}
              onCancel={() => void handleCancelVerification()}
            />

            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
              <div className="flex items-start gap-3">
                <AlertTriangle
                  size={19}
                  className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400"
                  aria-hidden="true"
                />
                <div>
                  <h3 className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                    Verification safety
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-amber-800 dark:text-amber-300">
                    Do not ask the subject to perform actions unrelated to the
                    displayed challenge. If the camera, network or accessibility
                    requirements prevent completion, cancel the session and use
                    an approved alternative verification method.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      <ConsentPolicyModal
        open={consentModalOpen}
        onClose={() => setConsentModalOpen(false)}
        onAccept={() => {
          setConsentAccepted(true);
          setConsentModalOpen(false);
        }}
      />
    </main>
  );
}
