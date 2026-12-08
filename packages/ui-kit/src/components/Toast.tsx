import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cn } from "../utils/cn";

export type ToastVariant =
  | "success"
  | "error"
  | "warning"
  | "info"
  | "loading";

export type ToastPosition =
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right";

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  title: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
  action?: ToastAction;
  dismissible?: boolean;
}

export interface ToastItem extends ToastOptions {
  id: string;
  createdAt: number;
}

export interface ToastContextValue {
  toasts: ToastItem[];
  toast: (options: ToastOptions) => string;
  dismiss: (id: string) => void;
  dismissAll: () => void;
  promise: <T>(
    operation: Promise<T>,
    messages: {
      loading: string;
      success: string | ((result: T) => string);
      error: string | ((error: unknown) => string);
    },
  ) => Promise<T>;
}

const ToastContext = createContext<ToastContextValue | null>(null);

function createToastId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  return `toast-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

const variantStyles: Record<ToastVariant, string> = {
  success: "border-emerald-500/30 bg-card",
  error: "border-destructive/40 bg-card",
  warning: "border-amber-500/40 bg-card",
  info: "border-blue-500/30 bg-card",
  loading: "border-border bg-card",
};

const variantIcons: Record<ToastVariant, ReactNode> = {
  success: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path d="m5 12 4 4L19 6" />
    </svg>
  ),
  error: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path d="m18 6-12 12M6 6l12 12" />
    </svg>
  ),
  warning: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path d="M12 9v4m0 4h.01M10.3 3.8 2.7 17a2 2 0 0 0 1.7 3h15.2a2 2 0 0 0 1.7-3L13.7 3.8a2 2 0 0 0-3.4 0Z" />
    </svg>
  ),
  info: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5m0-8h.01" />
    </svg>
  ),
  loading: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      className="animate-spin"
    >
      <path
        d="M12 3a9 9 0 1 0 9 9"
        strokeLinecap="round"
      />
    </svg>
  ),
};

const iconStyles: Record<ToastVariant, string> = {
  success: "text-emerald-600 dark:text-emerald-400",
  error: "text-destructive",
  warning: "text-amber-600 dark:text-amber-400",
  info: "text-blue-600 dark:text-blue-400",
  loading: "text-muted-foreground",
};

export interface ToastProviderProps {
  children: ReactNode;
  position?: ToastPosition;
  duration?: number;
  maxToasts?: number;
}

export function ToastProvider({
  children,
  position = "bottom-right",
  duration = 5000,
  maxToasts = 5,
}: ToastProviderProps) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  const dismiss = useCallback((id: string) => {
    const timer = timers.current.get(id);

    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }

    setToasts((current) =>
      current.filter((item) => item.id !== id),
    );
  }, []);

  const dismissAll = useCallback(() => {
    for (const timer of timers.current.values()) {
      clearTimeout(timer);
    }

    timers.current.clear();
    setToasts([]);
  }, []);

  const toast = useCallback(
    (options: ToastOptions): string => {
      const id = createToastId();

      const item: ToastItem = {
        ...options,
        id,
        createdAt: Date.now(),
        variant: options.variant ?? "info",
        duration: options.duration ?? duration,
        dismissible: options.dismissible ?? true,
      };

      setToasts((current) => {
        const next = [...current, item];

        while (next.length > maxToasts) {
          const removed = next.shift();

          if (removed) {
            const timer = timers.current.get(removed.id);
            if (timer) clearTimeout(timer);
            timers.current.delete(removed.id);
          }
        }

        return next;
      });

      const timeout = item.duration ?? 0;

      if (timeout > 0 && item.variant !== "loading") {
        const timer = setTimeout(() => {
          dismiss(id);
        }, timeout);

        timers.current.set(id, timer);
      }

      return id;
    },
    [dismiss, duration, maxToasts],
  );

  const promise = useCallback(
    async <T,>(
      operation: Promise<T>,
      messages: {
        loading: string;
        success: string | ((result: T) => string);
        error: string | ((error: unknown) => string);
      },
    ): Promise<T> => {
      const id = toast({
        title: messages.loading,
        variant: "loading",
        duration: 0,
        dismissible: false,
      });

      try {
        const result = await operation;

        const successMessage =
          typeof messages.success === "function"
            ? messages.success(result)
            : messages.success;

        dismiss(id);
        toast({
          title: successMessage,
          variant: "success",
        });

        return result;
      } catch (error) {
        const errorMessage =
          typeof messages.error === "function"
            ? messages.error(error)
            : messages.error;

        dismiss(id);
        toast({
          title: errorMessage,
          variant: "error",
        });

        throw error;
      }
    },
    [dismiss, toast],
  );

  useEffect(() => {
    return () => {
      for (const timer of timers.current.values()) {
        clearTimeout(timer);
      }

      timers.current.clear();
    };
  }, []);

  const contextValue = useMemo<ToastContextValue>(
    () => ({
      toasts,
      toast,
      dismiss,
      dismissAll,
      promise,
    }),
    [toasts, toast, dismiss, dismissAll, promise],
  );

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      <ToastViewport
        toasts={toasts}
        position={position}
        onDismiss={dismiss}
      />
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error(
      "useToast must be used inside ToastProvider.",
    );
  }

  return context;
}

function ToastViewport({
  toasts,
  position,
  onDismiss,
}: {
  toasts: ToastItem[];
  position: ToastPosition;
  onDismiss: (id: string) => void;
}) {
  const positionClasses: Record<ToastPosition, string> = {
    "top-left": "left-4 top-4",
    "top-right": "right-4 top-4",
    "bottom-left": "bottom-4 left-4",
    "bottom-right": "bottom-4 right-4",
  };

  return (
    <div
      aria-label="Notifications"
      className={cn(
        "pointer-events-none fixed z-[200] flex w-[calc(100%-2rem)]",
        "max-w-sm flex-col gap-3",
        positionClasses[position],
      )}
    >
      {toasts.map((item) => (
        <ToastCard
          key={item.id}
          item={item}
          onDismiss={onDismiss}
        />
      ))}
    </div>
  );
}

function ToastCard({
  item,
  onDismiss,
}: {
  item: ToastItem;
  onDismiss: (id: string) => void;
}) {
  const isError = item.variant === "error";

  return (
    <div
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      className={cn(
        "pointer-events-auto relative flex items-start gap-3",
        "rounded-xl border p-4 shadow-lg",
        "animate-in fade-in slide-in-from-bottom-2 duration-200",
        variantStyles[item.variant ?? "info"],
      )}
    >
      <span
        className={cn(
          "mt-0.5 h-5 w-5 shrink-0",
          iconStyles[item.variant ?? "info"],
        )}
        aria-hidden="true"
      >
        {variantIcons[item.variant ?? "info"]}
      </span>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-foreground">
          {item.title}
        </p>

        {item.description && (
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {item.description}
          </p>
        )}

        {item.action && (
          <button
            type="button"
            onClick={item.action.onClick}
            className="mt-2 text-sm font-semibold text-primary underline-offset-4 hover:underline"
          >
            {item.action.label}
          </button>
        )}
      </div>

      {item.dismissible !== false && (
        <button
          type="button"
          aria-label="Dismiss notification"
          onClick={() => onDismiss(item.id)}
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <svg
            viewBox="0 0 24 24"
            width="15"
            height="15"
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
    </div>
  );
}
