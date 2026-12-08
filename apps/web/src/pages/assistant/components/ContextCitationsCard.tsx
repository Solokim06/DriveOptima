import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Clock3,
  Database,
  ExternalLink,
  FileText,
  Globe2,
  ShieldCheck,
} from "lucide-react";
import type { AssistantCitation } from "../hooks/useAssistantChat";

export interface ContextCitationsCardProps {
  citations: AssistantCitation[];
  title?: string;
  initiallyExpanded?: boolean;
  maxVisible?: number;
  compact?: boolean;
}

function getSafeExternalUrl(
  value?: string,
): string | null {
  if (!value) return null;

  try {
    const url = new URL(value);

    if (
      url.protocol !== "https:" &&
      url.protocol !== "http:"
    ) {
      return null;
    }

    return url.toString();
  } catch {
    return null;
  }
}

function formatSourceDate(value?: string): string {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function getSourceIcon(type?: string) {
  switch (type?.toLowerCase()) {
    case "database":
    case "internal":
    case "record":
      return Database;

    case "web":
    case "external":
    case "website":
      return Globe2;

    case "document":
    case "file":
    case "report":
      return FileText;

    default:
      return BookOpen;
  }
}

function getSourceLabel(type?: string): string {
  switch (type?.toLowerCase()) {
    case "database":
    case "internal":
    case "record":
      return "Internal record";

    case "web":
    case "external":
    case "website":
      return "External source";

    case "document":
    case "file":
    case "report":
      return "Document";

    default:
      return "Reference";
  }
}

function RelevanceIndicator({
  score,
}: {
  score?: number;
}) {
  if (
    typeof score !== "number" ||
    !Number.isFinite(score)
  ) {
    return null;
  }

  const normalized = Math.max(0, Math.min(1, score));
  const percentage = Math.round(normalized * 100);

  return (
    <span
      className="assistant-citation-relevance"
      title={`Source relevance score: ${percentage}%`}
    >
      <span
        className="assistant-citation-relevance-track"
        aria-hidden="true"
      >
        <span
          style={{
            width: `${percentage}%`,
          }}
        />
      </span>
      <span>{percentage}% match</span>
    </span>
  );
}

function CitationItem({
  citation,
  index,
}: {
  citation: AssistantCitation;
  index: number;
}) {
  const Icon = getSourceIcon(citation.type);
  const safeUrl = getSafeExternalUrl(citation.url);
  const sourceDate = formatSourceDate(citation.updatedAt);

  const title =
    citation.title?.trim() ||
    citation.source?.trim() ||
    `Source ${index + 1}`;

  const sourceName =
    citation.source?.trim() ||
    getSourceLabel(citation.type);

  return (
    <article className="assistant-citation-item">
      <div className="assistant-citation-icon">
        <Icon size={17} />
      </div>

      <div className="assistant-citation-main">
        <div className="assistant-citation-title-row">
          <h4>{title}</h4>

          {safeUrl && (
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="assistant-citation-open"
              aria-label={`Open source: ${title}`}
              title="Open source"
            >
              <ExternalLink size={14} />
            </a>
          )}
        </div>

        <div className="assistant-citation-meta">
          <span>{sourceName}</span>

          {citation.type && (
            <span className="assistant-citation-type">
              {getSourceLabel(citation.type)}
            </span>
          )}
        </div>

        {citation.excerpt && (
          <p className="assistant-citation-excerpt">
            {citation.excerpt}
          </p>
        )}

        <div className="assistant-citation-footer">
          {sourceDate && (
            <span className="assistant-citation-date">
              <Clock3 size={12} />
              {sourceDate}
            </span>
          )}

          <RelevanceIndicator
            score={citation.relevanceScore}
          />
        </div>

        {citation.reference && (
          <span className="assistant-citation-reference">
            Reference: {citation.reference}
          </span>
        )}
      </div>
    </article>
  );
}

export default function ContextCitationsCard({
  citations,
  title = "Sources and evidence",
  initiallyExpanded = false,
  maxVisible = 3,
  compact = false,
}: ContextCitationsCardProps) {
  const [expanded, setExpanded] =
    useState(initiallyExpanded);

  const [showAll, setShowAll] = useState(false);

  const validCitations = useMemo(
    () =>
      citations.filter(
        (citation) =>
          citation &&
          (
            Boolean(citation.title?.trim()) ||
            Boolean(citation.source?.trim()) ||
            Boolean(citation.url?.trim()) ||
            Boolean(citation.excerpt?.trim())
          ),
      ),
    [citations],
  );

  if (validCitations.length === 0) {
    return null;
  }

  const visibleCitations =
    showAll || validCitations.length <= maxVisible
      ? validCitations
      : validCitations.slice(0, maxVisible);

  const remainingCount =
    validCitations.length - visibleCitations.length;

  return (
    <section
      className={[
        "assistant-citations-card",
        compact ? "is-compact" : "",
        expanded ? "is-expanded" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label="Response sources"
    >
      <button
        type="button"
        className="assistant-citations-header"
        onClick={() => setExpanded((value) => !value)}
        aria-expanded={expanded}
      >
        <span className="assistant-citations-heading">
          <ShieldCheck size={16} />
          <strong>{title}</strong>
          <span className="assistant-citations-count">
            {validCitations.length}
          </span>
        </span>

        {expanded ? (
          <ChevronUp size={16} />
        ) : (
          <ChevronDown size={16} />
        )}
      </button>

      {expanded && (
        <div className="assistant-citations-content">
          <div className="assistant-citations-disclaimer">
            <ShieldCheck size={13} />
            <span>
              These references provide context for the
              assistant response. Verify source records
              before making consequential decisions.
            </span>
          </div>

          <div className="assistant-citations-list">
            {visibleCitations.map((citation, index) => (
              <CitationItem
                key={
                  citation.id ||
                  citation.reference ||
                  `${citation.source || "source"}-${index}`
                }
                citation={citation}
                index={index}
              />
            ))}
          </div>

          {remainingCount > 0 && (
            <button
              type="button"
              className="assistant-citations-show-more"
              onClick={() => setShowAll(true)}
            >
              Show {remainingCount} more{" "}
              <ArrowUpRight size={13} />
            </button>
          )}

          {showAll && validCitations.length > maxVisible && (
            <button
              type="button"
              className="assistant-citations-show-more"
              onClick={() => setShowAll(false)}
            >
              Show fewer
            </button>
          )}
        </div>
      )}
    </section>
  );
}
