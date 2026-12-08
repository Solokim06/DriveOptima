import {
  cloneElement,
  createContext,
  forwardRef,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
} from "react";
import { cn } from "../utils/cn";

export type TooltipPlacement =
  | "top"
  | "bottom"
  | "left"
  | "right";

export type TooltipAlign = "start" | "center" | "end";

interface TooltipContextValue {
  openDelay: number;
  closeDelay: number;
  disabled: boolean;
}

const TooltipContext = createContext<TooltipContextValue>({
  openDelay: 400,
  closeDelay: 100,
  disabled: false,
});

export interface TooltipProviderProps {
  children: ReactNode;
  openDelay?: number;
  closeDelay?: number;
  disabled?: boolean;
}

export function TooltipProvider({
  children,
  openDelay = 400,
  closeDelay = 100,
  disabled = false,
}: TooltipProviderProps) {
  return (
    <TooltipContext.Provider
      value={{
        openDelay: Math.max(0, openDelay),
        closeDelay: Math.max(0, closeDelay),
        disabled,
      }}
    >
      {children}
    </TooltipContext.Provider>
  );
}

export interface TooltipProps {
  content: ReactNode;
  children: ReactElement;

  placement?: TooltipPlacement;
  align?: TooltipAlign;

  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;

  openDelay?: number;
  closeDelay?: number;

  disabled?: boolean;
  showArrow?: boolean;
  className?: string;
  contentClassName?: string;
}

const placementClasses: Record<TooltipPlacement, string> = {
  top: "bottom-full mb-2",
  bottom: "top-full mt-2",
  left: "right-full mr-2",
  right: "left-full ml-2",
};

const alignmentClasses: Record<
  TooltipPlacement,
  Record<TooltipAlign, string>
> = {
  top: {
    start: "left-0",
    center: "left-1/2 -translate-x-1/2",
    end: "right-0",
  },
  bottom: {
    start: "left-0",
    center: "left-1/2 -translate-x-1/2",
    end: "right-0",
  },
  left: {
    start: "top-0",
    center: "top-1/2 -translate-y-1/2",
    end: "bottom-0",
  },
  right: {
    start: "top-0",
    center: "top-1/2 -translate-y-1/2",
    end: "bottom-0",
  },
};

const arrowClasses: Record<TooltipPlacement, string> = {
  top: "left-1/2 top-full -translate-x-1/2 -translate-y-1/2 rotate-45",
  bottom: "left-1/2 bottom-full -translate-x-1/2 translate-y-1/2 rotate-45",
  left: "left-full top-1/2 -translate-x-1/2 -translate-y-1/2 rotate-45",
  right: "right-full top-1/2 translate-x-1/2 -translate-y-1/2 rotate-45",
};

export function Tooltip({
  content,
  children,
  placement = "top",
  align = "center",
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  openDelay,
  closeDelay,
  disabled = false,
  showArrow = true,
  className,
  contentClassName,
}: TooltipProps) {
  const provider = useContext(TooltipContext);
  const generatedId = useId();

  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const [positioned, setPositioned] = useState(false);

  const open = controlledOpen ?? internalOpen;
  const isDisabled = disabled || provider.disabled;

  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  const updateOpen = useCallback(
    (nextOpen: boolean) => {
      if (isDisabled) return;

      if (controlledOpen === undefined) {
        setInternalOpen(nextOpen);
      }

      onOpenChange?.(nextOpen);
    },
    [controlledOpen, isDisabled, onOpenChange],
  );

  const clearTimers = useCallback(() => {
    if (openTimer.current) {
      clearTimeout(openTimer.current);
      openTimer.current = null;
    }

    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }, []);

  const scheduleOpen = useCallback(() => {
    if (isDisabled) return;

    clearTimers();

    const delay = openDelay ?? provider.openDelay;

    openTimer.current = setTimeout(() => {
      updateOpen(true);
    }, delay);
  }, [
    clearTimers,
    isDisabled,
    openDelay,
    provider.openDelay,
    updateOpen,
  ]);

  const scheduleClose = useCallback(() => {
    clearTimers();

    const delay = closeDelay ?? provider.closeDelay;

    closeTimer.current = setTimeout(() => {
      updateOpen(false);
    }, delay);
  }, [
    clearTimers,
    closeDelay,
    provider.closeDelay,
    updateOpen,
  ]);

  useEffect(() => {
    if (!open) {
      setPositioned(false);
      return;
    }

    const frame = requestAnimationFrame(() => {
      setPositioned(true);
    });

    return () => cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        updateOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, updateOpen]);

  useEffect(() => clearTimers, [clearTimers]);

  const childProps = children.props as {
    className?: string;
    onMouseEnter?: React.MouseEventHandler;
    onMouseLeave?: React.MouseEventHandler;
    onFocus?: React.FocusEventHandler;
    onBlur?: React.FocusEventHandler;
    "aria-describedby"?: string;
  };

  const trigger = cloneElement(children, {
    ref: (element: HTMLElement | null) => {
      triggerRef.current = element;

      const originalRef = (
        children as ReactElement & {
          ref?: React.Ref<HTMLElement>;
        }
      ).ref;

      if (typeof originalRef === "function") {
        originalRef(element);
      } else if (originalRef && "current" in originalRef) {
        (
          originalRef as React.MutableRefObject<HTMLElement | null>
        ).current = element;
      }
    },
    onMouseEnter: (event: React.MouseEvent) => {
      childProps.onMouseEnter?.(event);
      scheduleOpen();
    },
    onMouseLeave: (event: React.MouseEvent) => {
      childProps.onMouseLeave?.(event);
      scheduleClose();
    },
    onFocus: (event: React.FocusEvent) => {
      childProps.onFocus?.(event);
      scheduleOpen();
    },
    onBlur: (event: React.FocusEvent) => {
      childProps.onBlur?.(event);
      scheduleClose();
    },
    "aria-describedby": open
      ? [childProps["aria-describedby"], generatedId]
          .filter(Boolean)
          .join(" ")
      : childProps["aria-describedby"],
  });

  if (isDisabled || content == null) {
    return children;
  }

  return (
    <span
      className={cn("relative inline-flex", className)}
      onMouseEnter={scheduleOpen}
      onMouseLeave={scheduleClose}
    >
      {trigger}

      {open && (
        <span
          id={generatedId}
          role="tooltip"
          className={cn(
            "pointer-events-none absolute z-[150] w-max max-w-xs",
            "rounded-lg border border-border bg-popover",
            "px-3 py-2 text-xs font-medium text-popover-foreground",
            "shadow-lg",
            "transition-opacity duration-150",
            placementClasses[placement],
            alignmentClasses[placement][align],
            positioned ? "opacity-100" : "opacity-0",
            contentClassName,
          )}
        >
          {content}

          {showArrow && (
            <span
              aria-hidden="true"
              className={cn(
                "absolute h-2 w-2 border border-border",
                "bg-popover",
                arrowClasses[placement],
              )}
            />
          )}
        </span>
      )}
    </span>
  );
}

export const TooltipContent = forwardRef<
  HTMLDivElement,
  HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    role="tooltip"
    className={cn(
      "rounded-lg border border-border bg-popover",
      "px-3 py-2 text-xs text-popover-foreground shadow-lg",
      className,
    )}
    {...props}
  />
));

TooltipContent.displayName = "TooltipContent";
