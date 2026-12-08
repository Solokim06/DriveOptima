import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

export type WebSocketConnectionState =
  | "connecting"
  | "open"
  | "closing"
  | "closed"
  | "error";

export interface WebSocketMessage<T = unknown> {
  type: string;
  payload: T;
  id?: string;
  correlationId?: string;
  timestamp?: string;
  receivedAt: string;
}

export interface WebSocketError {
  message: string;
  code?: number;
  reason?: string;
  occurredAt: string;
}

export interface WebSocketOptions {
  enabled?: boolean;
  protocols?: string | string[];
  reconnect?: boolean;
  reconnectInterval?: number;
  maxReconnectInterval?: number;
  maxReconnectAttempts?: number;
  heartbeatInterval?: number;
  heartbeatTimeout?: number;
  maxQueuedMessages?: number;
  onMessage?: (
    message: WebSocketMessage,
  ) => void;
  onOpen?: () => void;
  onClose?: (
    event: CloseEvent,
  ) => void;
  onError?: (
    error: WebSocketError,
  ) => void;
}

type QueuedMessage = {
  serialized: string;
  createdAt: number;
};

const DEFAULT_RECONNECT_INTERVAL = 1_000;
const DEFAULT_MAX_RECONNECT_INTERVAL = 30_000;
const DEFAULT_MAX_QUEUE_SIZE = 100;
const MAX_MESSAGE_LENGTH = 1_000_000;

function parseIncomingMessage(
  event: MessageEvent,
): WebSocketMessage {
  if (typeof event.data !== "string") {
    throw new Error(
      "Unsupported WebSocket payload. Expected JSON text.",
    );
  }

  if (event.data.length > MAX_MESSAGE_LENGTH) {
    throw new Error(
      "WebSocket message exceeds the permitted size.",
    );
  }

  const parsed: unknown = JSON.parse(event.data);

  if (
    !parsed ||
    typeof parsed !== "object" ||
    Array.isArray(parsed)
  ) {
    throw new Error(
      "Invalid WebSocket message envelope.",
    );
  }

  const message = parsed as Record<string, unknown>;

  if (
    typeof message.type !== "string" ||
    message.type.trim().length === 0
  ) {
    throw new Error(
      "WebSocket message is missing its type.",
    );
  }

  return {
    type: message.type,
    payload: message.payload,
    id:
      typeof message.id === "string"
        ? message.id
        : undefined,
    correlationId:
      typeof message.correlationId === "string"
        ? message.correlationId
        : undefined,
    timestamp:
      typeof message.timestamp === "string"
        ? message.timestamp
        : undefined,
    receivedAt: new Date().toISOString(),
  };
}

function serializeOutgoingMessage<T>(
  message: WebSocketMessage<T>,
): string {
  if (
    !message ||
    typeof message.type !== "string" ||
    !message.type.trim()
  ) {
    throw new Error(
      "Outgoing WebSocket messages require a type.",
    );
  }

  const serialized = JSON.stringify(message);

  if (
    typeof serialized !== "string" ||
    serialized.length > MAX_MESSAGE_LENGTH
  ) {
    throw new Error(
      "Outgoing WebSocket message is invalid or too large.",
    );
  }

  return serialized;
}

/**
 * Manages a persistent WebSocket connection.
 *
 * The server must authenticate the connection using
 * secure same-origin session cookies or another
 * approved handshake mechanism.
 *
 * Do not place credentials or access tokens in URLs.
 */
export function useWebSocket(
  url: string | null,
  options: WebSocketOptions = {},
) {
  const {
    enabled = true,
    protocols,
    reconnect = true,
    reconnectInterval =
      DEFAULT_RECONNECT_INTERVAL,
    maxReconnectInterval =
      DEFAULT_MAX_RECONNECT_INTERVAL,
    maxReconnectAttempts = 10,
    heartbeatInterval = 25_000,
    heartbeatTimeout = 10_000,
    maxQueuedMessages =
      DEFAULT_MAX_QUEUE_SIZE,
    onMessage,
    onOpen,
    onClose,
    onError,
  } = options;

  const [connectionState, setConnectionState] =
    useState<WebSocketConnectionState>("closed");

  const [lastMessage, setLastMessage] =
    useState<WebSocketMessage | null>(null);

  const [lastError, setLastError] =
    useState<WebSocketError | null>(null);

  const [reconnectCount, setReconnectCount] =
    useState(0);

  const socketRef = useRef<WebSocket | null>(
    null,
  );

  const retryTimerRef = useRef<number | null>(
    null,
  );

  const heartbeatTimerRef = useRef<number | null>(
    null,
  );

  const heartbeatTimeoutRef =
    useRef<number | null>(null);

  const reconnectCountRef = useRef(0);
  const manuallyClosedRef = useRef(false);

  const messageQueueRef = useRef<
    QueuedMessage[]
  >([]);

  const callbacksRef = useRef({
    onMessage,
    onOpen,
    onClose,
    onError,
  });

  useEffect(() => {
    callbacksRef.current = {
      onMessage,
      onOpen,
      onClose,
      onError,
    };
  }, [
    onMessage,
    onOpen,
    onClose,
    onError,
  ]);

  const clearTimers = useCallback(() => {
    if (retryTimerRef.current !== null) {
      window.clearTimeout(
        retryTimerRef.current,
      );
      retryTimerRef.current = null;
    }

    if (heartbeatTimerRef.current !== null) {
      window.clearInterval(
        heartbeatTimerRef.current,
      );
      heartbeatTimerRef.current = null;
    }

    if (
      heartbeatTimeoutRef.current !== null
    ) {
      window.clearTimeout(
        heartbeatTimeoutRef.current,
      );
      heartbeatTimeoutRef.current = null;
    }
  }, []);

  const flushQueue = useCallback(() => {
    const socket = socketRef.current;

    if (
      !socket ||
      socket.readyState !== WebSocket.OPEN
    ) {
      return;
    }

    while (messageQueueRef.current.length > 0) {
      const next =
        messageQueueRef.current[0];

      if (!next) {
        break;
      }

      try {
        socket.send(next.serialized);
        messageQueueRef.current.shift();
      } catch {
        break;
      }
    }
  }, []);

  const scheduleReconnect = useCallback(() => {
    if (
      !reconnect ||
      manuallyClosedRef.current ||
      reconnectCountRef.current >=
        maxReconnectAttempts
    ) {
      setConnectionState("closed");
      return;
    }

    const attempt =
      reconnectCountRef.current + 1;

    reconnectCountRef.current = attempt;
    setReconnectCount(attempt);

    const exponentialDelay = Math.min(
      reconnectInterval *
        2 ** (attempt - 1),
      maxReconnectInterval,
    );

    const jitter =
      0.8 + Math.random() * 0.4;

    const delay = Math.round(
      exponentialDelay * jitter,
    );

    retryTimerRef.current =
      window.setTimeout(() => {
        connect();
      }, delay);
  }, [
    reconnect,
    maxReconnectAttempts,
    reconnectInterval,
    maxReconnectInterval,
  ]);

  const startHeartbeat = useCallback(() => {
    if (heartbeatInterval <= 0) {
      return;
    }

    heartbeatTimerRef.current =
      window.setInterval(() => {
        const socket = socketRef.current;

        if (
          !socket ||
          socket.readyState !== WebSocket.OPEN
        ) {
          return;
        }

        if (
          heartbeatTimeoutRef.current !== null
        ) {
          window.clearTimeout(
            heartbeatTimeoutRef.current,
          );
        }

        try {
          socket.send(
            JSON.stringify({
              type: "ping",
              payload: null,
              timestamp: new Date().toISOString(),
            }),
          );

          heartbeatTimeoutRef.current =
            window.setTimeout(() => {
              socket.close(
                4000,
                "Heartbeat timeout",
              );
            }, heartbeatTimeout);
        } catch {
          socket.close(
            4001,
            "Heartbeat send failed",
          );
        }
      }, heartbeatInterval);
  }, [
    heartbeatInterval,
    heartbeatTimeout,
  ]);

  const connect = useCallback(() => {
    if (
      !url ||
      !enabled ||
      typeof window === "undefined" ||
      typeof WebSocket === "undefined"
    ) {
      setConnectionState("closed");
      return;
    }

    clearTimers();

    socketRef.current?.close();

    manuallyClosedRef.current = false;

    setConnectionState("connecting");

    let socket: WebSocket;

    try {
      socket = new WebSocket(
        url,
        protocols,
      );
    } catch (error) {
      const connectionError: WebSocketError = {
        message:
          error instanceof Error
            ? error.message
            : "Unable to establish WebSocket connection.",
        occurredAt: new Date().toISOString(),
      };

      setLastError(connectionError);
      setConnectionState("error");

      callbacksRef.current.onError?.(
        connectionError,
      );

      scheduleReconnect();
      return;
    }

    socketRef.current = socket;

    socket.onopen = () => {
      reconnectCountRef.current = 0;
      setReconnectCount(0);
      setConnectionState("open");
      setLastError(null);

      startHeartbeat();
      flushQueue();

      callbacksRef.current.onOpen?.();
    };

    socket.onmessage = (event) => {
      try {
        const message =
          parseIncomingMessage(event);

        if (message.type === "pong") {
          if (
            heartbeatTimeoutRef.current !== null
          ) {
            window.clearTimeout(
              heartbeatTimeoutRef.current,
            );

            heartbeatTimeoutRef.current = null;
          }

          return;
        }

        setLastMessage(message);

        callbacksRef.current.onMessage?.(
          message,
        );
      } catch (error) {
        const messageError: WebSocketError = {
          message:
            error instanceof Error
              ? error.message
              : "Unable to process WebSocket message.",
          occurredAt: new Date().toISOString(),
        };

        setLastError(messageError);

        callbacksRef.current.onError?.(
          messageError,
        );
      }
    };

    socket.onerror = () => {
      const connectionError: WebSocketError = {
        message:
          "A WebSocket transport error occurred.",
        occurredAt: new Date().toISOString(),
      };

      setLastError(connectionError);
      setConnectionState("error");

      callbacksRef.current.onError?.(
        connectionError,
      );
    };

    socket.onclose = (event) => {
      clearTimers();

      socketRef.current = null;

      setConnectionState(
        manuallyClosedRef.current
          ? "closed"
          : "closed",
      );

      callbacksRef.current.onClose?.(event);

      if (!manuallyClosedRef.current) {
        scheduleReconnect();
      }
    };
  }, [
    url,
    enabled,
    protocols,
    clearTimers,
    flushQueue,
    scheduleReconnect,
    startHeartbeat,
  ]);

  useEffect(() => {
    if (!enabled || !url) {
      close();
      return;
    }

    connect();

    return () => {
      manuallyClosedRef.current = true;

      clearTimers();

      socketRef.current?.close(
        1000,
        "Component unmounted",
      );

      socketRef.current = null;
    };
  }, [
    url,
    enabled,
    connect,
    clearTimers,
  ]);

  const send = useCallback(
    <T,>(message: WebSocketMessage<T>): boolean => {
      let serialized: string;

      try {
        serialized =
          serializeOutgoingMessage(message);
      } catch (error) {
        const messageError: WebSocketError = {
          message:
            error instanceof Error
              ? error.message
              : "Invalid outgoing message.",
          occurredAt: new Date().toISOString(),
        };

        setLastError(messageError);

        callbacksRef.current.onError?.(
          messageError,
        );

        return false;
      }

      const socket = socketRef.current;

      if (
        socket &&
        socket.readyState === WebSocket.OPEN
      ) {
        try {
          socket.send(serialized);
          return true;
        } catch {
          // Queue the message for a later connection.
        }
      }

      if (
        messageQueueRef.current.length >=
        maxQueuedMessages
      ) {
        messageQueueRef.current.shift();
      }

      messageQueueRef.current.push({
        serialized,
        createdAt: Date.now(),
      });

      return false;
    },
    [maxQueuedMessages],
  );

  const close = useCallback(() => {
    manuallyClosedRef.current = true;

    clearTimers();

    const socket = socketRef.current;

    socketRef.current = null;

    if (socket) {
      socket.close(1000, "Client disconnected");
    }

    setConnectionState("closed");
  }, [clearTimers]);

  const reconnectNow = useCallback(() => {
    reconnectCountRef.current = 0;
    setReconnectCount(0);

    manuallyClosedRef.current = false;

    connect();
  }, [connect]);

  return {
    connectionState,

    isConnected:
      connectionState === "open",

    isConnecting:
      connectionState === "connecting",

    isClosed:
      connectionState === "closed",

    isError:
      connectionState === "error",

    lastMessage,

    lastError,

    reconnectCount,

    queuedMessageCount:
      messageQueueRef.current.length,

    send,

    connect,

    close,

    reconnect: reconnectNow,
  };
}

export default useWebSocket;
