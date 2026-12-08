import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

export type SSEConnectionState =
  | "connecting"
  | "open"
  | "closed"
  | "error";

export interface SSEMessage<T = unknown> {
  data: T;
  event: string;
  id: string;
  origin: string;
  lastEventId: string;
  receivedAt: string;
}

export interface SSEError {
  message: string;
  event?: Event;
  occurredAt: string;
}

export interface ServerSentEventsOptions {
  enabled?: boolean;
  withCredentials?: boolean;
  reconnectInterval?: number;
  maxReconnectInterval?: number;
  maxReconnectAttempts?: number;
  events?: string[];
  onMessage?: (
    message: SSEMessage,
  ) => void;
  onEvent?: (
    event: SSEMessage,
  ) => void;
  onError?: (
    error: SSEError,
  ) => void;
  onOpen?: () => void;
}

const DEFAULT_RECONNECT_INTERVAL = 1_000;
const DEFAULT_MAX_RECONNECT_INTERVAL = 30_000;

function parseMessage(
  event: MessageEvent,
  eventName: string,
): SSEMessage {
  let data: unknown = event.data;

  if (typeof event.data === "string") {
    try {
      data = JSON.parse(event.data);
    } catch {
      data = event.data;
    }
  }

  return {
    data,
    event: eventName,
    id: event.lastEventId || "",
    origin: event.origin || "",
    lastEventId: event.lastEventId || "",
    receivedAt: new Date().toISOString(),
  };
}

/**
 * Connects to a Server-Sent Events endpoint.
 *
 * EventSource uses browser-managed reconnection.
 * This hook adds bounded connection retries after
 * terminal errors and explicit connection failures.
 *
 * Authentication should use same-origin secure cookies.
 * Do not place access tokens in event stream URLs.
 */
export function useServerSentEvents(
  url: string | null,
  options: ServerSentEventsOptions = {},
) {
  const {
    enabled = true,
    withCredentials = true,
    reconnectInterval =
      DEFAULT_RECONNECT_INTERVAL,
    maxReconnectInterval =
      DEFAULT_MAX_RECONNECT_INTERVAL,
    maxReconnectAttempts = 10,
    events = [],
    onMessage,
    onEvent,
    onError,
    onOpen,
  } = options;

  const [connectionState, setConnectionState] =
    useState<SSEConnectionState>("closed");

  const [lastMessage, setLastMessage] =
    useState<SSEMessage | null>(null);

  const [lastError, setLastError] =
    useState<SSEError | null>(null);

  const [reconnectCount, setReconnectCount] =
    useState(0);

  const sourceRef = useRef<EventSource | null>(
    null,
  );

  const retryTimerRef = useRef<number | null>(
    null,
  );

  const reconnectCountRef = useRef(0);
  const manuallyClosedRef = useRef(false);

  const callbacksRef = useRef({
    onMessage,
    onEvent,
    onError,
    onOpen,
  });

  useEffect(() => {
    callbacksRef.current = {
      onMessage,
      onEvent,
      onError,
      onOpen,
    };
  }, [
    onMessage,
    onEvent,
    onError,
    onOpen,
  ]);

  const clearRetryTimer = useCallback(() => {
    if (retryTimerRef.current !== null) {
      window.clearTimeout(
        retryTimerRef.current,
      );

      retryTimerRef.current = null;
    }
  }, []);

  const close = useCallback(() => {
    manuallyClosedRef.current = true;

    clearRetryTimer();

    sourceRef.current?.close();
    sourceRef.current = null;

    setConnectionState("closed");
  }, [clearRetryTimer]);

  const resetReconnectCount = useCallback(() => {
    reconnectCountRef.current = 0;
    setReconnectCount(0);
  }, []);

  const connect = useCallback(() => {
    if (
      !url ||
      !enabled ||
      typeof window === "undefined" ||
      typeof EventSource === "undefined"
    ) {
      setConnectionState("closed");
      return;
    }

    clearRetryTimer();

    sourceRef.current?.close();

    manuallyClosedRef.current = false;

    setConnectionState("connecting");

    let source: EventSource;

    try {
      source = new EventSource(url, {
        withCredentials,
      });
    } catch (error) {
      const connectionError: SSEError = {
        message:
          error instanceof Error
            ? error.message
            : "Unable to initialize event stream.",
        occurredAt: new Date().toISOString(),
      };

      setConnectionState("error");
      setLastError(connectionError);

      callbacksRef.current.onError?.(
        connectionError,
      );

      return;
    }

    sourceRef.current = source;

    const dispatchMessage = (
      event: MessageEvent,
      eventName: string,
    ) => {
      const message = parseMessage(
        event,
        eventName,
      );

      setLastMessage(message);

      callbacksRef.current.onMessage?.(
        message,
      );

      callbacksRef.current.onEvent?.(
        message,
      );
    };

    source.onopen = () => {
      reconnectCountRef.current = 0;
      setReconnectCount(0);
      setConnectionState("open");
      setLastError(null);

      callbacksRef.current.onOpen?.();
    };

    source.onmessage = (event) => {
      dispatchMessage(event, "message");
    };

    for (const eventName of events) {
      if (
        !eventName ||
        eventName === "message"
      ) {
        continue;
      }

      source.addEventListener(
        eventName,
        (event: Event) => {
          dispatchMessage(
            event as MessageEvent,
            eventName,
          );
        },
      );
    }

    source.onerror = (event) => {
      if (manuallyClosedRef.current) {
        return;
      }

      setConnectionState(
        source.readyState === EventSource.CLOSED
          ? "error"
          : "connecting",
      );

      const connectionError: SSEError = {
        message:
          "The server event stream encountered a connection error.",
        event,
        occurredAt: new Date().toISOString(),
      };

      setLastError(connectionError);

      callbacksRef.current.onError?.(
        connectionError,
      );

      // EventSource normally reconnects automatically.
      // Only schedule a retry when it has entered CLOSED.
      if (
        source.readyState !== EventSource.CLOSED
      ) {
        return;
      }

      if (
        reconnectCountRef.current >=
        maxReconnectAttempts
      ) {
        setConnectionState("error");
        return;
      }

      const attempt =
        reconnectCountRef.current + 1;

      reconnectCountRef.current = attempt;
      setReconnectCount(attempt);

      const delay = Math.min(
        reconnectInterval *
          2 ** (attempt - 1),
        maxReconnectInterval,
      );

      retryTimerRef.current =
        window.setTimeout(() => {
          if (!manuallyClosedRef.current) {
            connect();
          }
        }, delay);
    };
  }, [
    url,
    enabled,
    withCredentials,
    events,
    reconnectInterval,
    maxReconnectInterval,
    maxReconnectAttempts,
    clearRetryTimer,
  ]);

  useEffect(() => {
    if (!enabled || !url) {
      close();
      return;
    }

    connect();

    return () => {
      manuallyClosedRef.current = true;

      clearRetryTimer();

      sourceRef.current?.close();
      sourceRef.current = null;
    };
  }, [
    url,
    enabled,
    connect,
    close,
    clearRetryTimer,
  ]);

  const reconnect = useCallback(() => {
    resetReconnectCount();
    connect();
  }, [connect, resetReconnectCount]);

  return {
    connectionState,
    isConnected: connectionState === "open",
    isConnecting:
      connectionState === "connecting",
    isClosed: connectionState === "closed",
    isError: connectionState === "error",
    lastMessage,
    lastError,
    reconnectCount,
    connect,
    reconnect,
    close,
  };
}

export default useServerSentEvents;
