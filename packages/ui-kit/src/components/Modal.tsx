import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { cn } from "../utils/cn";

export type ModalSize = "sm" | "md" | "lg" | "xl" | "full";

interface ModalContextValue {
  titleId: string;
  descriptionId: string;
  setTitlePresent: (present: boolean) => void;
  setDescriptionPresent: (present: boolean) => void;
}

const ModalContext = createContext<ModalContextValue | null>(null);

function useModalContext() {
  const context = useContext(ModalContext);

  if (!context) {
    throw new Error(
      "Modal subcomponents must be used inside Modal.",
    );
  }

  return context;
}

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;

  size?: ModalSize;
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
  showCloseButton?: boolean;

  className?: string;
}

const sizeClasses: Record<ModalSize, string> = {
  sm: "max-w-sm",
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
  full: "h-full max-w-none rounded-none",
};

const focusableSelector = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

export function Modal({
  open,
  onClose,
  children,
  size = "md",
  closeOnBackdrop = true,
  closeOnEscape = true,
  showCloseButton = true,
  className,
}: ModalProps) {
  const generatedId = useId();
  const titleId = `${generatedId}-title`;
  const descriptionId = `${generatedId}-description`;

  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const [titlePresent, setTitlePresent] = useRef(false);
  const [descriptionPresent, setDescriptionPresent] = useRef(false);

  const setTitlePresentValue = useCallback((present: boolean) => {
    setTitlePresent.current = present;
  }, []);

  const setDescriptionPresentValue = useCallback((present: boolean) => {
    setDescriptionPresent.current = present;
  }, []);

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const frame = requestAnimationFrame(() => {
      const dialog = dialogRef.current;
      if (!dialog) return;

      const firstFocusable =
        dialog.querySelector<HTMLElement>(focusableSelector);

      (firstFocusable ?? dialog).focus();
    });

    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
      previousFocusRef.current?.focus();
    };
  }, [open]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "Escape" && closeOnEscape) {
        event.stopPropagation();
        onClose();
        return;
      }

      if (event.key !== "Tab") return;

      const dialog = dialogRef.current;
      if (!dialog) return;

      const elements = Array.from(
        dialog.querySelectorAll<HTMLElement>(focusableSelector),
      ).filter((element) => element.offsetParent !== null);

      if (elements.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const first = elements[0];
      const last = elements[elements.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (
        !event.shiftKey &&
        document.activeElement === last
      ) {
        event.preventDefault();
        first?.focus();
      }
    },
    [closeOnEscape, onClose],
  );

  if (!open || typeof document === "undefined") {
    return null;
  }

  const contextValue: ModalContextValue = {
    titleId,
    descriptionId,
    setTitlePresent: setTitlePresentValue,
    setDescriptionPresent: setDescriptionPresentValue,
  };

  return createPortal(
    <ModalContext.Provider value={contextValue}>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <button
          type="button"
          tabIndex={-1}
          aria-label="Close modal backdrop"
          className="absolute inset-0 cursor-default bg-black/55 backdrop-blur-[2px]"
          onClick={() => {
            if (closeOnBackdrop) onClose();
          }}
        />

        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={
            titlePresent.current ? titleId : undefined
          }
          aria-describedby={
            descriptionPresent.current
              ? descriptionId
              : undefined
          }
          tabIndex={-1}
          onKeyDown={handleKeyDown}
          className={cn(
            "relative z-10 flex max-h-[90vh] w-full flex-col",
            "overflow-hidden rounded-2xl border border-border",
            "bg-background text-foreground shadow-2xl",
            sizeClasses[size],
            className,
          )}
        >
          {showCloseButton && (
            <button
              type="button"
              aria-label="Close dialog"
              onClick={onClose}
              className={cn(
                "absolute right-4 top-4 z-20 flex h-8 w-8",
                "items-center justify-center rounded-lg",
                "text-muted-foreground transition-colors",
                "hover:bg-accent hover:text-foreground",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              )}
            >
              <svg
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="m18 6-12 12M6 6l12 12" />
              </svg>
            </button>
          )}

          {children}
        </div>
      </div>
    </ModalContext.Provider>,
    document.body,
  );
}

export interface ModalHeaderProps
  extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function ModalHeader({
  className,
  children,
  ...props
}: ModalHeaderProps) {
  return (
    <div
      className={cn(
        "flex shrink-0 flex-col gap-1 border-b border-border px-6 py-5 pr-14",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export interface ModalTitleProps
  extends HTMLAttributes<HTMLHeadingElement> {
  children: ReactNode;
}

export function ModalTitle({
  className,
  children,
  ...props
}: ModalTitleProps) {
  const context = useModalContext();

  useEffect(() => {
    context.setTitlePresent(true);
    return () => context.setTitlePresent(false);
  }, [context]);

  return (
    <h2
      id={context.titleId}
      className={cn("text-lg font-semibold tracking-tight", className)}
      {...props}
    >
      {children}
    </h2>
  );
}

export interface ModalDescriptionProps
  extends HTMLAttributes<HTMLParagraphElement> {
  children: ReactNode;
}

export function ModalDescription({
  className,
  children,
  ...props
}: ModalDescriptionProps) {
  const context = useModalContext();

  useEffect(() => {
    context.setDescriptionPresent(true);
    return () => context.setDescriptionPresent(false);
  }, [context]);

  return (
    <p
      id={context.descriptionId}
      className={cn("text-sm leading-relaxed text-muted-foreground", className)}
      {...props}
    >
      {children}
    </p>
  );
}

export const ModalContent = forwardRef<
  HTMLDivElement,
  HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("min-h-0 flex-1 overflow-y-auto px-6 py-5", className)}
    {...props}
  />
));

ModalContent.displayName = "ModalContent";

export const ModalFooter = forwardRef<
  HTMLDivElement,
  HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      "flex shrink-0 flex-wrap items-center justify-end gap-3",
      "border-t border-border px-6 py-4",
      className,
    )}
    {...props}
  />
));

ModalFooter.displayName = "ModalFooter";
