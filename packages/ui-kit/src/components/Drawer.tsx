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

export type DrawerSide = "left" | "right" | "top" | "bottom";

export type DrawerSize = "sm" | "md" | "lg" | "xl" | "full";

interface DrawerContextValue {
  open: boolean;
  onClose: () => void;
  titleId: string;
  descriptionId: string;
  titlePresent: boolean;
  descriptionPresent: boolean;
  setTitlePresent: (present: boolean) => void;
  setDescriptionPresent: (present: boolean) => void;
}

const DrawerContext = createContext<DrawerContextValue | null>(null);

function useDrawerContext() {
  const context = useContext(DrawerContext);

  if (!context) {
    throw new Error(
      "Drawer subcomponents must be used inside Drawer.",
    );
  }

  return context;
}

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;

  side?: DrawerSide;
  size?: DrawerSize;

  closeOnOverlayClick?: boolean;
  closeOnEscape?: boolean;
  showCloseButton?: boolean;

  modal?: boolean;
  className?: string;
}

const sizeClasses: Record<DrawerSide, Record<DrawerSize, string>> = {
  left: {
    sm: "w-72 max-w-[90vw]",
    md: "w-80 max-w-[90vw]",
    lg: "w-96 max-w-[90vw]",
    xl: "w-[36rem] max-w-[95vw]",
    full: "w-screen",
  },
  right: {
    sm: "w-72 max-w-[90vw]",
    md: "w-80 max-w-[90vw]",
    lg: "w-96 max-w-[90vw]",
    xl: "w-[36rem] max-w-[95vw]",
    full: "w-screen",
  },
  top: {
    sm: "h-48 max-h-[90vh]",
    md: "h-64 max-h-[90vh]",
    lg: "h-80 max-h-[90vh]",
    xl: "h-[36rem] max-h-[95vh]",
    full: "h-screen",
  },
  bottom: {
    sm: "h-48 max-h-[90vh]",
    md: "h-64 max-h-[90vh]",
    lg: "h-80 max-h-[90vh]",
    xl: "h-[36rem] max-h-[95vh]",
    full: "h-screen",
  },
};

const positionClasses: Record<DrawerSide, string> = {
  left: "inset-y-0 left-0 border-r",
  right: "inset-y-0 right-0 border-l",
  top: "inset-x-0 top-0 border-b",
  bottom: "inset-x-0 bottom-0 border-t",
};

const animationClasses: Record<DrawerSide, string> = {
  left: "data-[open=true]:translate-x-0 data-[open=false]:-translate-x-full",
  right: "data-[open=true]:translate-x-0 data-[open=false]:translate-x-full",
  top: "data-[open=true]:translate-y-0 data-[open=false]:-translate-y-full",
  bottom: "data-[open=true]:translate-y-0 data-[open=false]:translate-y-full",
};

const focusableSelector = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

export function Drawer({
  open,
  onClose,
  children,
  side = "right",
  size = "md",
  closeOnOverlayClick = true,
  closeOnEscape = true,
  showCloseButton = true,
  modal = true,
  className,
}: DrawerProps) {
  const generatedId = useId();
  const titleId = `${generatedId}-title`;
  const descriptionId = `${generatedId}-description`;

  const panelRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const titlePresentRef = useRef(false);
  const descriptionPresentRef = useRef(false);

  const setTitlePresent = useCallback((present: boolean) => {
    titlePresentRef.current = present;
  }, []);

  const setDescriptionPresent = useCallback((present: boolean) => {
    descriptionPresentRef.current = present;
  }, []);

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const previousOverflow = document.body.style.overflow;

    if (modal) {
      document.body.style.overflow = "hidden";
    }

    const frame = requestAnimationFrame(() => {
      const panel = panelRef.current;
      if (!panel) return;

      const firstFocusable =
        panel.querySelector<HTMLElement>(focusableSelector);

      (firstFocusable ?? panel).focus();
    });

    return () => {
      cancelAnimationFrame(frame);

      if (modal) {
        document.body.style.overflow = previousOverflow;
      }

      previousFocusRef.current?.focus();
    };
  }, [open, modal]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "Escape" && closeOnEscape) {
        event.stopPropagation();
        onClose();
        return;
      }

      if (event.key !== "Tab" || !modal) return;

      const panel = panelRef.current;
      if (!panel) return;

      const focusableElements = Array.from(
        panel.querySelectorAll<HTMLElement>(focusableSelector),
      ).filter((element) => element.offsetParent !== null);

      if (focusableElements.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }

      const first = focusableElements[0];
      const last = focusableElements[focusableElements.length - 1];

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
    [closeOnEscape, modal, onClose],
  );

  if (!open || typeof document === "undefined") {
    return null;
  }

  const contextValue: DrawerContextValue = {
    open,
    onClose,
    titleId,
    descriptionId,
    titlePresent: titlePresentRef.current,
    descriptionPresent: descriptionPresentRef.current,
    setTitlePresent,
    setDescriptionPresent,
  };

  return createPortal(
    <DrawerContext.Provider value={contextValue}>
      <div
        className="fixed inset-0 z-50"
        data-drawer-root
      >
        <div
          className={cn(
            "absolute inset-0 bg-black/50 backdrop-blur-[2px]",
            "transition-opacity duration-200",
          )}
          aria-hidden="true"
          onClick={() => {
            if (closeOnOverlayClick) onClose();
          }}
        />

        <div
          ref={panelRef}
          role={modal ? "dialog" : "complementary"}
          aria-modal={modal ? true : undefined}
          aria-labelledby={titlePresentRef.current ? titleId : undefined}
          aria-describedby={
            descriptionPresentRef.current
              ? descriptionId
              : undefined
          }
          tabIndex={-1}
          data-open={open}
          data-side={side}
          onKeyDown={handleKeyDown}
          className={cn(
            "absolute flex flex-col overflow-hidden",
            "border-border bg-background text-foreground shadow-2xl",
            "outline-none transition-transform duration-300 ease-in-out",
            positionClasses[side],
            sizeClasses[side][size],
            animationClasses[side],
            className,
          )}
        >
          {showCloseButton && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              className={cn(
                "absolute right-4 top-4 z-10 inline-flex h-8 w-8",
                "items-center justify-center rounded-md text-muted-foreground",
                "transition-colors hover:bg-accent hover:text-foreground",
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
    </DrawerContext.Provider>,
    document.body,
  );
}

export interface DrawerHeaderProps
  extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function DrawerHeader({
  className,
  children,
  ...props
}: DrawerHeaderProps) {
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

export interface DrawerTitleProps
  extends HTMLAttributes<HTMLHeadingElement> {
  children: ReactNode;
}

export function DrawerTitle({
  className,
  children,
  ...props
}: DrawerTitleProps) {
  const context = useDrawerContext();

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

export interface DrawerDescriptionProps
  extends HTMLAttributes<HTMLParagraphElement> {
  children: ReactNode;
}

export function DrawerDescription({
  className,
  children,
  ...props
}: DrawerDescriptionProps) {
  const context = useDrawerContext();

  useEffect(() => {
    context.setDescriptionPresent(true);

    return () => context.setDescriptionPresent(false);
  }, [context]);

  return (
    <p
      id={context.descriptionId}
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    >
      {children}
    </p>
  );
}

export const DrawerContent = forwardRef<
  HTMLDivElement,
  HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("min-h-0 flex-1 overflow-y-auto px-6 py-5", className)}
    {...props}
  />
));

DrawerContent.displayName = "DrawerContent";

export const DrawerFooter = forwardRef<
  HTMLDivElement,
  HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      "flex shrink-0 items-center justify-end gap-3 border-t border-border px-6 py-4",
      className,
    )}
    {...props}
  />
));

DrawerFooter.displayName = "DrawerFooter";
