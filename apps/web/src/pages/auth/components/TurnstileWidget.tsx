import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: TurnstileRenderOptions,
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId: string) => void;
      execute?: (widgetId: string) => void;
    };
  }
}

type TurnstileTheme = "light" | "dark" | "auto";
type TurnstileSize = "normal" | "compact" | "flexible";

interface TurnstileRenderOptions {
  sitekey: string;
  callback: (token: string) => void;
  "expired-callback"?: () => void;
  "error-callback"?: (errorCode?: string) => void;
  "timeout-callback"?: () => void;
  "unsupported-callback"?: () => void;
  theme?: TurnstileTheme;
  size?: TurnstileSize;
  tabindex?: number;
  action?: string;
  cData?: string;
  language?: string;
  retry?: "auto" | "never";
  "retry-interval"?: number;
  "refresh-expired"?: "auto" | "manual" | "never";
  "refresh-timeout"?: "auto" | "manual" | "never";
  appearance?: "always" | "execute" | "interaction-only";
}

interface TurnstileWidgetProps {
  siteKey?: string;
  theme?: TurnstileTheme;
  size?: TurnstileSize;
  action?: string;
  language?: string;
  disabled?: boolean;
  className?: string;
  onVerify: (token: string) => void;
  onExpire?: () => void;
  onError?: (message: string) => void;
  onLoad?: () => void;
}

type WidgetStatus =
  | "loading"
  | "ready"
  | "verified"
  | "expired"
  | "error"
  | "unavailable";

const SCRIPT_ID = "cloudflare-turnstile-script";
const SCRIPT_URL =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

const SCRIPT_TIMEOUT_MS = 15_000;

let scriptPromise: Promise<void> | null = null;

function loadTurnstileScript(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(
      new Error("Turnstile requires a browser environment."),
    );
  }

  if (window.turnstile) {
    return Promise.resolve();
  }

  if (scriptPromise) {
    return scriptPromise;
  }

  scriptPromise = new Promise<void>((resolve, reject) => {
    let settled = false;
    let timeoutId: ReturnType<typeof setTimeout>;

    const cleanup = () => {
      window.clearTimeout(timeoutId);
      script.removeEventListener("load", handleLoad);
      script.removeEventListener("error", handleError);
    };

    const succeed = () => {
      if (settled) return;
      settled = true;
      cleanup();

      if (window.turnstile) {
        resolve();
      } else {
        scriptPromise = null;
        reject(
          new Error(
            "Turnstile loaded without exposing its API.",
          ),
        );
      }
    };

    const fail = () => {
      if (settled) return;
      settled = true;
      cleanup();
      scriptPromise = null;
      reject(
        new Error("Unable to load Cloudflare Turnstile."),
      );
    };

    const handleLoad = () => succeed();
    const handleError = () => fail();

    const existing = document.getElementById(
      SCRIPT_ID,
    ) as HTMLScriptElement | null;

    const script =
      existing ?? document.createElement("script");

    timeoutId = window.setTimeout(
      fail,
      SCRIPT_TIMEOUT_MS,
    );

    script.addEventListener("load", handleLoad);
    script.addEventListener("error", handleError);

    if (!existing) {
      script.id = SCRIPT_ID;
      script.src = SCRIPT_URL;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    } else if (window.turnstile) {
      succeed();
    }
  });

  return scriptPromise;
}

function getSiteKey(explicitKey?: string): string | undefined {
  if (explicitKey?.trim()) {
    return explicitKey.trim();
  }

  return import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim();
}

export function TurnstileWidget({
  siteKey,
  theme = "auto",
  size = "normal",
  action,
  language = "auto",
  disabled = false,
  className = "",
  onVerify,
  onExpire,
  onError,
  onLoad,
}: TurnstileWidgetProps) {
  const generatedId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const mountedRef = useRef(false);

  const callbacksRef = useRef({
    onVerify,
    onExpire,
    onError,
    onLoad,
  });

  const [status, setStatus] =
    useState<WidgetStatus>("loading");
  const [attempt, setAttempt] = useState(0);

  const resolvedSiteKey = getSiteKey(siteKey);

  useEffect(() => {
    callbacksRef.current = {
      onVerify,
      onExpire,
      onError,
      onLoad,
    };
  }, [onVerify, onExpire, onError, onLoad]);

  const reset = useCallback(() => {
    const widgetId = widgetIdRef.current;

    if (widgetId && window.turnstile) {
      try {
        window.turnstile.reset(widgetId);
        setStatus("ready");
      } catch {
        setStatus("error");
      }
    }
  }, []);

  const retry = useCallback(() => {
    if (widgetIdRef.current && window.turnstile) {
      try {
        window.turnstile.remove(widgetIdRef.current);
      } catch {
        // The widget may already have been removed.
      }
    }

    widgetIdRef.current = null;
    setStatus("loading");
    setAttempt((current) => current + 1);
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    if (disabled) {
      setStatus("ready");
      return () => {
        mountedRef.current = false;
      };
    }

    if (!resolvedSiteKey) {
      setStatus("unavailable");
      callbacksRef.current.onError?.(
        "Cloudflare Turnstile site key is not configured.",
      );

      return () => {
        mountedRef.current = false;
      };
    }

    let cancelled = false;

    const initialize = async () => {
      try {
        await loadTurnstileScript();

        if (
          cancelled ||
          !mountedRef.current ||
          !containerRef.current ||
          !window.turnstile
        ) {
          return;
        }

        if (widgetIdRef.current) {
          return;
        }

        const widgetId = window.turnstile.render(
          containerRef.current,
          {
            sitekey: resolvedSiteKey,
            theme,
            size,
            language,
            action,
            retry: "auto",
            "retry-interval": 8000,
            "refresh-expired": "auto",
            "refresh-timeout": "auto",
            appearance: "always",
            tabindex: 0,

            callback: (token) => {
              if (!mountedRef.current || cancelled) return;

              setStatus("verified");
              callbacksRef.current.onVerify(token);
            },

            "expired-callback": () => {
              if (!mountedRef.current || cancelled) return;

              setStatus("expired");
              callbacksRef.current.onExpire?.();
            },

            "error-callback": (errorCode) => {
              if (!mountedRef.current || cancelled) return;

              setStatus("error");
              callbacksRef.current.onError?.(
                errorCode
                  ? `Turnstile challenge failed (${errorCode}).`
                  : "Turnstile challenge failed. Please try again.",
              );

              // Return false to prevent automatic retry loops.
              // Explicit retry is controlled by this component.
            },

            "timeout-callback": () => {
              if (!mountedRef.current || cancelled) return;

              setStatus("expired");
              callbacksRef.current.onExpire?.();
            },

            "unsupported-callback": () => {
              if (!mountedRef.current || cancelled) return;

              setStatus("unavailable");
              callbacksRef.current.onError?.(
                "Your browser cannot run the security challenge.",
              );
            },
          },
        );

        if (cancelled || !mountedRef.current) {
          window.turnstile.remove(widgetId);
          return;
        }

        widgetIdRef.current = widgetId;
        setStatus("ready");
        callbacksRef.current.onLoad?.();
      } catch (initializationError) {
        if (cancelled || !mountedRef.current) return;

        setStatus("error");
        callbacksRef.current.onError?.(
          initializationError instanceof Error
            ? initializationError.message
            : "Unable to initialize Turnstile.",
        );
      }
    };

    void initialize();

    return () => {
      cancelled = true;
      mountedRef.current = false;

      const widgetId = widgetIdRef.current;

      if (widgetId && window.turnstile) {
        try {
          window.turnstile.remove(widgetId);
        } catch {
          // Cleanup must not break React unmounting.
        }
      }

      widgetIdRef.current = null;
    };
  }, [
    resolvedSiteKey,
    theme,
    size,
    language,
    action,
    disabled,
    attempt,
  ]);

  useEffect(() => {
    if (!disabled) return;

    const widgetId = widgetIdRef.current;

    if (widgetId && window.turnstile) {
      try {
        window.turnstile.remove(widgetId);
      } catch {
        // Widget may already be removed.
      }

      widgetIdRef.current = null;
    }
  }, [disabled]);

  const statusLabel: Record<WidgetStatus, string> = {
    loading: "Loading security verification...",
    ready: "Complete the security verification.",
    verified: "Security verification completed.",
    expired: "Verification expired. Please try again.",
    error: "Security verification encountered a problem.",
    unavailable: "Security verification is unavailable.",
  };

  return (
    <section
      className={`auth-turnstile ${className}`.trim()}
      aria-label="Security verification"
    >
      <div
        className="auth-turnstile-container"
        ref={containerRef}
        id={`turnstile-${generatedId.replace(/:/g, "")}`}
        aria-live="polite"
      />

      <p
        className={`auth-turnstile-status auth-turnstile-status-${status}`}
        role={status === "error" || status === "unavailable" ? "alert" : "status"}
      >
        {statusLabel[status]}
      </p>

      {(status === "error" ||
        status === "expired" ||
        status === "unavailable") && (
        <button
          type="button"
          className="auth-turnstile-retry"
          onClick={retry}
          disabled={disabled}
        >
          Retry verification
        </button>
      )}
    </section>
  );
}

export default TurnstileWidget;
