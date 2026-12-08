import { useId, useMemo, useState } from "react";
import {
  CheckCircle2,
  Circle,
  ShieldCheck,
  ChevronDown,
} from "lucide-react";

interface PasswordStrengthMeterProps {
  password: string;
  minLength?: number;
  showRequirements?: boolean;
  showScore?: boolean;
  className?: string;
}

type StrengthLevel =
  | "empty"
  | "weak"
  | "fair"
  | "good"
  | "strong"
  | "excellent";

interface PasswordRequirement {
  id: string;
  label: string;
  passed: boolean;
}

interface PasswordAnalysis {
  score: number;
  level: StrengthLevel;
  label: string;
  requirements: PasswordRequirement[];
  passedCount: number;
  totalRequirements: number;
}

function analyzePassword(
  password: string,
  minLength: number,
): PasswordAnalysis {
  const requirements: PasswordRequirement[] = [
    {
      id: "length",
      label: `At least ${minLength} characters`,
      passed: password.length >= minLength,
    },
    {
      id: "uppercase",
      label: "An uppercase letter",
      passed: /[A-Z]/.test(password),
    },
    {
      id: "lowercase",
      label: "A lowercase letter",
      passed: /[a-z]/.test(password),
    },
    {
      id: "number",
      label: "A number",
      passed: /\d/.test(password),
    },
    {
      id: "symbol",
      label: "A special character",
      passed: /[^A-Za-z0-9]/.test(password),
    },
    {
      id: "variety",
      label: "Good character variety",
      passed:
        new Set(password).size >= 8 &&
        !/(.)\1{3,}/.test(password),
    },
  ];

  if (!password) {
    return {
      score: 0,
      level: "empty",
      label: "Enter a password",
      requirements,
      passedCount: 0,
      totalRequirements: requirements.length,
    };
  }

  const passedCount = requirements.filter(
    (requirement) => requirement.passed,
  ).length;

  let score = Math.round(
    (passedCount / requirements.length) * 100,
  );

  // Penalize passwords with common, easily guessed patterns.
  const normalized = password.toLowerCase();

  const commonPatterns = [
    "password",
    "qwerty",
    "123456",
    "letmein",
    "admin",
    "welcome",
  ];

  if (
    commonPatterns.some((pattern) =>
      normalized.includes(pattern),
    )
  ) {
    score = Math.min(score, 20);
  }

  if (
    /(0123|1234|2345|3456|4567|5678|6789)/.test(password)
  ) {
    score = Math.max(0, score - 15);
  }

  if (
    password.length < 8 ||
    /^(.)\1+$/.test(password)
  ) {
    score = Math.min(score, 15);
  }

  let level: StrengthLevel;
  let label: string;

  if (score < 25) {
    level = "weak";
    label = "Very weak";
  } else if (score < 45) {
    level = "fair";
    label = "Weak";
  } else if (score < 65) {
    level = "good";
    label = "Fair";
  } else if (score < 85) {
    level = "strong";
    label = "Strong";
  } else {
    level = "excellent";
    label = "Excellent";
  }

  return {
    score,
    level,
    label,
    requirements,
    passedCount,
    totalRequirements: requirements.length,
  };
}

export function passwordMeetsRequirements(
  password: string,
  minLength = 8,
): boolean {
  return analyzePassword(password, minLength).requirements.every(
    (requirement) => requirement.passed,
  );
}

export function PasswordStrengthMeter({
  password,
  minLength = 8,
  showRequirements = true,
  showScore = true,
  className = "",
}: PasswordStrengthMeterProps) {
  const [requirementsOpen, setRequirementsOpen] = useState(false);
  const requirementsId = useId();

  const analysis = useMemo(
        () => analyzePassword(password, minLength),
    [password, minLength],
  );

  const isComplete =
    analysis.requirements.every(
      (requirement) => requirement.passed,
    ) && analysis.score >= 65;

  const segments = 5;

  const activeSegments = Math.ceil(
    (analysis.score / 100) * segments,
  );

  return (
    <section
      className={`auth-password-strength ${className}`.trim()}
      aria-label="Password strength"
    >
      <div className="auth-password-strength-header">
        <div className="auth-password-strength-title">
          <ShieldCheck size={15} />

          <span>Password strength</span>
        </div>

        {showScore && (
          <span
            className={`auth-password-strength-label strength-${analysis.level}`}
            aria-live="polite"
          >
            {analysis.label}
          </span>
        )}
      </div>

      <div
        className="auth-password-strength-meter"
        role="meter"
        aria-label="Password strength score"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={analysis.score}
        aria-valuetext={`${analysis.label}, ${analysis.score} percent`}
      >
        {Array.from({ length: segments }).map(
          (_, index) => (
            <span
              key={index}
              className={[
                "auth-password-strength-segment",
                index < activeSegments
                  ? `strength-segment-${analysis.level}`
                  : "",
              ]
                .filter(Boolean)
                .join(" ")}
            />
          ),
        )}
      </div>

      {showRequirements && (
        <>
          <button
            type="button"
            className="auth-password-requirements-toggle"
            aria-expanded={requirementsOpen}
            aria-controls={requirementsId}
            onClick={() => setRequirementsOpen((open) => !open)}
          >
            <span>
              {requirementsOpen ? "Hide requirements" : "View requirements"}
              {" · "}
              {analysis.passedCount}/{analysis.totalRequirements}
            </span>
            <ChevronDown
              size={15}
              className={requirementsOpen ? "is-expanded" : ""}
              aria-hidden="true"
            />
          </button>

          {requirementsOpen && (
            <div
              id={requirementsId}
              className="auth-password-strength-requirements"
            >
          <div className="auth-password-requirements-heading">
            <span>Security checklist</span>

            <span>
              {analysis.passedCount}/
              {analysis.totalRequirements}
            </span>
          </div>

          <ul>
            {analysis.requirements.map((requirement) => (
              <li
                key={requirement.id}
                className={
                  requirement.passed
                    ? "requirement-met"
                    : "requirement-pending"
                }
              >
                {requirement.passed ? (
                  <CheckCircle2 size={14} />
                ) : (
                  <Circle size={14} />
                )}

                <span>{requirement.label}</span>
              </li>
            ))}
          </ul>

          {isComplete && (
            <p
              className="auth-password-strength-success"
              role="status"
            >
              <CheckCircle2 size={14} />
              Your password meets the recommended requirements.
            </p>
          )}
            </div>
          )}
        </>
      )}
    </section>
  );
}

export default PasswordStrengthMeter;
