import { useEffect, useId, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Info,
  LockKeyhole,
  ShieldCheck,
  X,
} from "lucide-react";

interface ConsentPolicyModalProps {
  open: boolean;
  onClose: () => void;
  onAccept: () => void;
}

const POLICY_SECTIONS = [
  {
    title: "Why biometric information is requested",
    description:
      "DriveOptima may request a biometric verification session to support identity verification, driver onboarding, account protection or another clearly disclosed and authorized purpose.",
  },
  {
    title: "What the verification process may involve",
    description:
      "The process may use a camera to capture temporary evidence for identity and liveness assessment. The exact information processed must be disclosed by the organization before the session begins.",
  },
  {
    title: "How information is processed",
    description:
      "Verification evidence must be transmitted through an encrypted connection to an authorized verification service. Processing must be restricted to the disclosed purpose and authorized personnel.",
  },
  {
    title: "Storage and retention",
    description:
      "Raw camera captures and reusable biometric templates must not be retained by default. Any necessary retention must have a documented legal basis, explicit retention period, appropriate safeguards and an authorized deletion process.",
  },
  {
    title: "Your choices and rights",
    description:
      "You may ask questions, request information about processing, withdraw consent where consent is the applicable legal basis, and request an approved alternative verification method where available.",
  },
  {
    title: "Automated verification limitations",
    description:
      "Automated verification can produce incorrect results. A failed or inconclusive result must not automatically be treated as proof of fraud or misconduct. An appropriate review or alternative process must be available.",
  },
];

export default function ConsentPolicyModal({
  open,
  onClose,
  onAccept,
}: ConsentPolicyModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const [acknowledged, setAcknowledged] = useState(false);

  useEffect(() => {
    if (!open) {
      setAcknowledged(false);
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  function handleAccept() {
    if (!acknowledged) {
      return;
    }

    onAccept();
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-6 dark:border-slate-800">
          <div className="flex items-start gap-3">
            <span className="rounded-xl bg-blue-500/10 p-3 text-blue-600 dark:text-blue-400">
              <ShieldCheck size={22} aria-hidden="true" />
            </span>

            <div>
              <h2
                id={titleId}
                className="text-lg font-semibold text-slate-950 dark:text-white"
              >
                Biometric processing consent
              </h2>
              <p
                id={descriptionId}
                className="mt-1 text-sm text-slate-500 dark:text-slate-400"
              >
                Review the information below before proceeding.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close consent policy"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X size={19} aria-hidden="true" />
          </button>
        </header>

        <div className="overflow-y-auto px-5 py-5 sm:px-6">
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-900/50 dark:bg-blue-950/20">
            <div className="flex items-start gap-3">
              <Info
                size={19}
                className="mt-0.5 shrink-0 text-blue-600 dark:text-blue-400"
                aria-hidden="true"
              />
              <div>
                <h3 className="text-sm font-semibold text-blue-900 dark:text-blue-200">
                  Important information
                </h3>
                <p className="mt-1 text-xs leading-5 text-blue-800 dark:text-blue-300">
                  Biometric information is sensitive personal data. The
                  organization requesting verification must establish an
                  appropriate legal basis, provide a complete privacy notice
                  and ensure that the processing complies with applicable data
                  protection laws.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 space-y-5">
            {POLICY_SECTIONS.map((section, index) => (
              <section key={section.title} className="flex gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {index + 1}
                </span>

                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {section.title}
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-400">
                    {section.description}
                  </p>
                </div>
              </section>
            ))}
          </div>

          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
            <div className="flex items-start gap-3">
              <AlertTriangle
                size={19}
                className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
              <div>
                <h3 className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                  Consent must be genuine and informed
                </h3>
                <p className="mt-1 text-xs leading-5 text-amber-800 dark:text-amber-300">
                  Do not proceed if the subject has not received the complete
                  notice, does not understand the request, or is being
                  pressured to agree. Where consent is not the applicable legal
                  basis, the organization must disclose the correct basis
                  instead of presenting this checkbox as legal consent.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950/60">
            <div className="flex items-center gap-2">
              <FileText
                size={16}
                className="text-slate-500 dark:text-slate-400"
                aria-hidden="true"
              />
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Organization privacy notice
              </p>
            </div>

            <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">
              This general explanation is not a substitute for your
              organization&apos;s approved privacy notice. Before production
              deployment, the organization must provide its controller
              identity, contact details, specific processing purposes,
              applicable legal basis, processors, retention schedule, data
              subject rights and complaint channels.
            </p>
          </div>

          <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-blue-300 dark:border-slate-700 dark:hover:border-blue-800">
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={(event) => setAcknowledged(event.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-blue-600"
            />
            <span className="text-sm leading-6 text-slate-700 dark:text-slate-300">
              I confirm that I have read and understood this information and
              that the subject has received the applicable privacy notice and
              has freely agreed to the proposed verification where consent is
              the applicable legal basis.
            </span>
          </label>

          <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
            <LockKeyhole size={14} aria-hidden="true" />
            <span>
              Policy reference: General biometric notice · Version 1
            </span>
          </div>
        </div>

        <footer className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-white px-5 py-4 sm:flex-row sm:justify-end sm:px-6 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleAccept}
            disabled={!acknowledged}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <CheckCircle2 size={16} aria-hidden="true" />
            Confirm acknowledgement
          </button>
        </footer>
      </section>
    </div>
  );
}
