import {
  useCallback,
  useEffect,
  useId,
  useRef,
  type ReactNode,
} from "react";
import {
  Bot,
  ChevronDown,
  Maximize2,
  Minimize2,
  X,
} from "lucide-react";

export interface AssistantDrawerProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  title?: string;
  subtitle?: string;
  workspaceLabel?: string;
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
  width?: "default" | "wide" | "full";
  className?: string;
}

const WIDTH_CLASSES = {
  default: "assistant-drawer-default",
  wide: "assistant-drawer-wide",
  full: "assistant-drawer-full",
} as const;

export default function AssistantDrawer({
  open,
  onClose,
  children,
  title = "DriveOptima Assistant",
  subtitle = "Fleet intelligence and operational support",
  workspaceLabel,
  expanded = false,
  onExpandedChange,
  closeOnBackdrop = true,
  closeOnEscape = true,
  width = "default",
  className = "",
}: AssistantDrawerProps) {
  const titleId = useId();
  const descriptionId = useId();

  const drawerRef = useRef<HTMLElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 0);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && closeOnEscape) {
        event.preventDefault();
        handleClose();
        return;
      }

      if (event.key !== "Tab") return;

      const drawer = drawerRef.current;
      if (!drawer) return;

      const focusable = Array.from(
        drawer.querySelectorAll<HTMLElement>(
          [
            "a[href]",
            "button:not([disabled])",
            "textarea:not([disabled])",
            "input:not([disabled])",
            "select:not([disabled])",
            '[tabindex]:not([tabindex="-1"])',
          ].join(","),
        ),
      ).filter(
        (element) =>
          element.getAttribute("aria-hidden") !== "true" &&
          element.offsetParent !== null,
      );

      if (focusable.length === 0) {
        event.preventDefault();
        drawer.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        document.activeElement === last
      ) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);

      const previousFocus = previousFocusRef.current;

      if (previousFocus?.isConnected) {
        previousFocus.focus();
      }
    };
  }, [open, closeOnEscape, handleClose]);

  const handleBackdropClick = (
    event: React.MouseEvent<HTMLDivElement>,
  ) => {
    if (
      closeOnBackdrop &&
      event.target === event.currentTarget
    ) {
      handleClose();
    }
  };

  if (!open) return null;

  return (
    <div
      className="assistant-drawer-layer"
      onMouseDown={handleBackdropClick}
      data-testid="assistant-drawer-backdrop"
    >
      <aside
        ref={drawerRef}
        className={[
          "assistant-drawer",
          WIDTH_CLASSES[width],
          expanded ? "is-expanded" : "",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
      >
        <header className="assistant-drawer-header">
          <div className="assistant-drawer-heading">
            <div className="assistant-drawer-icon">
              <Bot size={21} />
            </div>

            <div className="assistant-drawer-title-group">
              <h2 id={titleId}>{title}</h2>
              <p id={descriptionId}>{subtitle}</p>
            </div>
          </div>

          <div className="assistant-drawer-controls">
            {onExpandedChange && (
              <button
                type="button"
                className="assistant-drawer-control"
                onClick={() =>
                  onExpandedChange(!expanded)
                }
                aria-label={
                  expanded
                    ? "Restore assistant drawer size"
                    : "Expand assistant drawer"
                }
                title={
                  expanded
                    ? "Restore size"
                    : "Expand"
                }
              >
                {expanded ? (
                  <Minimize2 size={17} />
                ) : (
                  <Maximize2 size={17} />
                )}
              </button>
            )}

            <button
              ref={closeButtonRef}
              type="button"
              className="assistant-drawer-control"
              onClick={handleClose}
              aria-label="Close assistant"
              title="Close assistant"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        {workspaceLabel && (
          <div className="assistant-drawer-context">
            <span className="assistant-drawer-context-indicator" />
            <span>Workspace context</span>
            <strong>{workspaceLabel}</strong>
          </div>
        )}

        <div className="assistant-drawer-content">
          {children}
        </div>

        <div className="assistant-drawer-bottom">
          <span>
            <Bot size={13} />
            DriveOptima Intelligence
          </span>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Minimize assistant"
          >
            <ChevronDown size={15} />
            Minimize
          </button>
        </div>
      </aside>
    </div>
  );
}
