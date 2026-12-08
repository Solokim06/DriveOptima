import {
  useState,
  type ReactNode,
} from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Download,
  FileJson,
  FileSpreadsheet,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

export type AnalyticsExportFormat = "csv" | "json";

export interface AnalyticsExportRequest {
  format: AnalyticsExportFormat;
}

export interface ReportExportBarProps {
  onExport: (
    request: AnalyticsExportRequest,
  ) => Promise<void>;
  isExporting?: boolean;
  disabled?: boolean;
  periodLabel?: string;
  reportTitle?: string;
  availableFormats?: AnalyticsExportFormat[];
  className?: string;
}

interface ExportOption {
  format: AnalyticsExportFormat;
  label: string;
  description: string;
  icon: ReactNode;
  extension: string;
}

const DEFAULT_FORMATS: AnalyticsExportFormat[] = [
  "csv",
  "json",
];

const EXPORT_OPTIONS: Record<
  AnalyticsExportFormat,
  ExportOption
> = {
  csv: {
    format: "csv",
    label: "CSV spreadsheet",
    description: "For spreadsheet and data analysis tools",
    icon: <FileSpreadsheet size={17} />,
    extension: ".csv",
  },
  json: {
    format: "json",
    label: "JSON data",
    description: "For integrations and technical workflows",
    icon: <FileJson size={17} />,
    extension: ".json",
  },
};

export default function ReportExportBar({
  onExport,
  isExporting = false,
  disabled = false,
  periodLabel = "Selected reporting period",
  reportTitle = "Analytics report",
  availableFormats = DEFAULT_FORMATS,
  className = "",
}: ReportExportBarProps) {
  const [selectedFormat, setSelectedFormat] =
    useState<AnalyticsExportFormat>("csv");

  const [menuOpen, setMenuOpen] = useState(false);
  const [localError, setLocalError] =
    useState<string | null>(null);
  const [lastExportedFormat, setLastExportedFormat] =
    useState<AnalyticsExportFormat | null>(null);

  const validFormats = availableFormats.filter(
    (format, index, formats) =>
      format in EXPORT_OPTIONS &&
      formats.indexOf(format) === index,
  );

  const selectedOption =
    EXPORT_OPTIONS[selectedFormat];

  const exportDisabled =
    disabled ||
    isExporting ||
    validFormats.length === 0;

  async function handleExport(
    format: AnalyticsExportFormat,
  ) {
    if (exportDisabled) return;

    setSelectedFormat(format);
    setMenuOpen(false);
    setLocalError(null);
    setLastExportedFormat(null);

    try {
      await onExport({ format });
      setLastExportedFormat(format);
    } catch (error) {
      setLocalError(
        error instanceof Error
          ? error.message
          : "The report could not be exported. Please try again.",
      );
    }
  }

  function selectFormat(
    format: AnalyticsExportFormat,
  ) {
    setSelectedFormat(format);
    setMenuOpen(false);
    setLocalError(null);
    setLastExportedFormat(null);
  }

  return (
    <section
      className={`report-export-bar ${className}`.trim()}
      aria-label="Analytics report export"
    >
      <div className="report-export-context">
        <div className="report-export-icon">
          <Download size={19} />
        </div>

        <div className="report-export-heading">
          <strong>Export report</strong>
          <span>
            {reportTitle}
            {" · "}
            {periodLabel}
          </span>
        </div>
      </div>

      <div className="report-export-actions">
        <div className="report-export-format">
          <button
            type="button"
            className="report-export-format-trigger"
            aria-haspopup="listbox"
            aria-expanded={menuOpen}
            aria-label={`Export format: ${selectedOption.label}`}
            disabled={exportDisabled}
            onClick={() =>
              setMenuOpen((current) => !current)
            }
          >
            {selectedOption.icon}
            <span>{selectedOption.label}</span>
            <ChevronDown
              size={15}
              className={menuOpen ? "is-open" : ""}
            />
          </button>

          {menuOpen && (
            <>
              <button
                type="button"
                className="report-export-dismiss"
                aria-label="Close export format menu"
                onClick={() => setMenuOpen(false)}
              />

              <div
                className="report-export-menu"
                role="listbox"
                aria-label="Available export formats"
              >
                {validFormats.map((format) => {
                  const option =
                    EXPORT_OPTIONS[format];

                  return (
                    <button
                      key={format}
                      type="button"
                      role="option"
                      aria-selected={
                        selectedFormat === format
                      }
                      className={
                        selectedFormat === format
                          ? "report-export-option is-selected"
                          : "report-export-option"
                      }
                      onClick={() =>
                        selectFormat(format)
                      }
                    >
                      <span className="report-export-option-icon">
                        {option.icon}
                      </span>

                      <span className="report-export-option-copy">
                        <strong>{option.label}</strong>
                        <small>
                          {option.description}
                        </small>
                      </span>

                      {selectedFormat === format && (
                        <CheckCircle2
                          size={16}
                          className="report-export-option-check"
                        />
                      )}
                    </button>
                  );
                })}

                {validFormats.length === 0 && (
                  <p className="report-export-no-formats">
                    No export formats are available.
                  </p>
                )}
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          className="report-export-primary"
          disabled={exportDisabled}
          onClick={() =>
            void handleExport(selectedFormat)
          }
        >
          {isExporting ? (
            <>
              <LoaderCircle
                size={16}
                className="report-export-spinner"
              />
              <span>Preparing...</span>
            </>
          ) : (
            <>
              <Download size={16} />
              <span>Export</span>
            </>
          )}
        </button>
      </div>

      {localError && (
        <div
          className="report-export-feedback is-error"
          role="alert"
        >
          <AlertCircle size={15} />
          <span>{localError}</span>
          <button
            type="button"
            onClick={() => {
              setLocalError(null);
              void handleExport(selectedFormat);
            }}
            disabled={isExporting || disabled}
          >
            <RefreshCw size={13} />
            Retry
          </button>
        </div>
      )}

      {lastExportedFormat && !localError && (
        <div
          className="report-export-feedback is-success"
          role="status"
        >
          <CheckCircle2 size={15} />
          <span>
            {EXPORT_OPTIONS[lastExportedFormat].label} export completed.
          </span>
        </div>
      )}
    </section>
  );
}
