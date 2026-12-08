import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

export type AssistantWorkspaceMode =
  | "fleet"
  | "logistics"
  | "maintenance"
  | "safety"
  | "analytics"
  | "general";

export interface AssistantContext {
  workspace: AssistantWorkspaceMode;
  organizationId?: string;
  vehicleId?: string;
  driverId?: string;
  shipmentId?: string;
  studyId?: string;
  additionalContext?: Record<string, unknown>;
}

export type AssistantMessageRole =
  | "user"
  | "assistant"
  | "system";

export type AssistantMessageStatus =
  | "complete"
  | "streaming"
  | "failed";

export interface AssistantCitation {
  id?: string;
  title?: string;
  source?: string;
  type?: string;
  url?: string;
  excerpt?: string;
  updatedAt?: string;
  relevanceScore?: number;
  reference?: string;
}

export interface AssistantToolExecution {
  id: string;
  toolName: string;
  status: string;
  startedAt?: string;
  completedAt?: string;
  durationMs?: number;
  description?: string;
  input?: unknown;
  output?: unknown;
  error?: string;
}

export interface AssistantMessage {
  id: string;
  role: AssistantMessageRole;
  content: string;
  createdAt: string;
  status: AssistantMessageStatus;
  citations?: AssistantCitation[];
  toolExecutions?: AssistantToolExecution[];
}

export interface AssistantConversation {
  id: string;
  title: string;
  updatedAt: string;
  messageCount?: number;
  workspace?: AssistantWorkspaceMode;
}

export interface AssistantChatOptions {
  context?: Partial<AssistantContext>;
  apiBaseUrl?: string;
  maxMessages?: number;
}

export interface AssistantSendOptions {
  retry?: boolean;
}

interface ConversationListResponse {
  items?: unknown[];
  conversations?: unknown[];
}

interface ConversationMessagesResponse {
  items?: unknown[];
  messages?: unknown[];
}

interface AssistantApiError {
  detail?: string;
  message?: string;
  error?: string;
}

const DEFAULT_API_BASE = "/api/v1/assistant";
const DEFAULT_MAX_MESSAGES = 200;

function createLocalId(prefix: string): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `${prefix}-${crypto.randomUUID()}`;
  }

  return `${prefix}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

function getCsrfToken(): string | undefined {
  if (typeof document === "undefined") {
    return undefined;
  }

  return (
    document.querySelector<HTMLMetaElement>(
      'meta[name="csrf-token"]',
    )?.content || undefined
  );
}

function buildHeaders(
  additional?: HeadersInit,
): Headers {
  const headers = new Headers(additional);

  headers.set("Accept", "application/json");

  const csrfToken = getCsrfToken();

  if (csrfToken) {
    headers.set("X-CSRF-Token", csrfToken);
  }

  return headers;
}

async function readApiError(
  response: Response,
): Promise<Error> {
  let message = `Assistant request failed (${response.status}).`;

  try {
    const payload =
      (await response.json()) as AssistantApiError;

    message =
      payload["detail"] ||
      payload["message"] ||
      payload.error ||
      message;
  } catch {
    // Preserve the HTTP status message when no JSON body exists.
  }

  return new Error(message);
}

async function assistantRequest<T>(
  url: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = buildHeaders(init.headers);

  if (
    init.body &&
    !(init.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(url, {
    ...init,
    headers,
    credentials: "include",
  });

  if (!response.ok) {
    throw await readApiError(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

function asRecord(
  value: unknown,
): Record<string, unknown> {
  if (
    value &&
    typeof value === "object" &&
    !Array.isArray(value)
  ) {
    return value as Record<string, unknown>;
  }

  return {};
}

function readString(
  value: unknown,
  fallback = "",
): string {
  return typeof value === "string" ? value : fallback;
}

function readOptionalString(
  value: unknown,
): string | undefined {
  return typeof value === "string" && value.length > 0
    ? value
    : undefined;
}

function normalizeCitation(
  value: unknown,
): AssistantCitation | null {
  const item = asRecord(value);

  const citation: AssistantCitation = {
    id: readOptionalString(item["id"]),
    title: readOptionalString(item["title"]),
    source: readOptionalString(item.source),
    type: readOptionalString(item.type),
    url: readOptionalString(item["url"]),
    excerpt: readOptionalString(item["excerpt"]),
    updatedAt: readOptionalString(
      item["updatedAt"] ?? item["updated_at"],
    ),
    relevanceScore:
      typeof item["relevanceScore"] === "number"
        ? item["relevanceScore"]
        : typeof item["relevance_score"] === "number"
          ? item["relevance_score"]
          : undefined,
    reference: readOptionalString(
      item["reference"] ?? item["ref"],
    ),
  };

  if (
    !citation.title &&
    !citation.source &&
    !citation.url &&
    !citation.excerpt
  ) {
    return null;
  }

  return citation;
}

function normalizeToolExecution(
  value: unknown,
): AssistantToolExecution | null {
  const item = asRecord(value);

  const id = readString(item["id"]);
  const toolName = readString(
    item["toolName"] ?? item["tool_name"] ?? item["name"],
  );

  if (!id || !toolName) {
    return null;
  }

  return {
    id,
    toolName,
    status: readString(item["status"], "pending"),
    startedAt: readOptionalString(
      item["startedAt"] ?? item["started_at"],
    ),
    completedAt: readOptionalString(
      item["completedAt"] ?? item["completed_at"],
    ),
    durationMs:
      typeof item["durationMs"] === "number"
        ? item["durationMs"]
        : typeof item["duration_ms"] === "number"
          ? item["duration_ms"]
          : undefined,
    description: readOptionalString(item["description"]),
    input: item["input"],
    output: item["output"],
    error: readOptionalString(item["error"]),
  };
}

function normalizeMessage(
  value: unknown,
): AssistantMessage | null {
  const item = asRecord(value);

  const id = readString(item["id"]);
  const role = readString(item["role"]);

  if (
    !id ||
    !["user", "assistant", "system"].includes(role)
  ) {
    return null;
  }

  const rawCitations = Array.isArray(item["citations"])
    ? item["citations"]
    : [];

  const rawExecutions = Array.isArray(
    item["toolExecutions"] ?? item["tool_executions"],
  )
    ? (item["toolExecutions"] ??
        item["tool_executions"]) as unknown[]
    : [];

  const rawStatus = readString(
    item["status"],
    "complete",
  );

  const status: AssistantMessageStatus =
    rawStatus === "streaming" ||
    rawStatus === "failed"
      ? rawStatus
      : "complete";

  return {
    id,
    role: role as AssistantMessageRole,
    content: readString(item["content"]),
    createdAt: readString(
      item["createdAt"] ?? item["created_at"],
      new Date().toISOString(),
    ),
    status,
    citations: rawCitations
      .map(normalizeCitation)
      .filter(
        (citation): citation is AssistantCitation =>
          citation !== null,
      ),
    toolExecutions: rawExecutions
      .map(normalizeToolExecution)
      .filter(
        (
          execution,
        ): execution is AssistantToolExecution =>
          execution !== null,
      ),
  };
}

function normalizeConversation(
  value: unknown,
): AssistantConversation | null {
  const item = asRecord(value);
  const id = readString(item["id"]);

  if (!id) return null;

  const rawWorkspace = readString(
    item["workspace"],
  );

  const allowedWorkspaces: AssistantWorkspaceMode[] = [
    "fleet",
    "logistics",
    "maintenance",
    "safety",
    "analytics",
    "general",
  ];

  return {
    id,
    title: readString(item["title"], "New conversation"),
    updatedAt: readString(
      item["updatedAt"] ?? item["updated_at"],
      new Date().toISOString(),
    ),
    messageCount:
      typeof item["messageCount"] === "number"
        ? item["messageCount"]
        : typeof item["message_count"] === "number"
          ? item["message_count"]
          : undefined,
    workspace: allowedWorkspaces.includes(
      rawWorkspace as AssistantWorkspaceMode,
    )
      ? (rawWorkspace as AssistantWorkspaceMode)
      : undefined,
  };
}

function extractCollection(
  payload: unknown,
  primaryKey: string,
  secondaryKey: string,
): unknown[] {
  if (Array.isArray(payload)) return payload;

  const record = asRecord(payload);

  const primary = record[primaryKey];
  const secondary = record[secondaryKey];

  if (Array.isArray(primary)) return primary;
  if (Array.isArray(secondary)) return secondary;

  return [];
}

function createConversationTitle(
  prompt: string,
): string {
  const normalized = prompt
    .replace(/\s+/g, " ")
    .trim();

  if (normalized.length <= 52) {
    return normalized || "New conversation";
  }

  return `${normalized.slice(0, 49).trimEnd()}...`;
}

function upsertToolExecution(
  executions: AssistantToolExecution[] = [],
  incoming: AssistantToolExecution,
): AssistantToolExecution[] {
  const existingIndex = executions.findIndex(
    (execution) => execution.id === incoming.id,
  );

  if (existingIndex === -1) {
    return [...executions, incoming];
  }

  return executions.map((execution, index) =>
    index === existingIndex
      ? { ...execution, ...incoming }
      : execution,
  );
}

function parseEventPayload(
  value: string,
): Record<string, unknown> | null {
  if (!value.trim()) return null;

  try {
    return asRecord(JSON.parse(value));
  } catch {
    return null;
  }
}

export function useAssistantChat(
  options: AssistantChatOptions = {},
) {
  const apiBaseUrl =
    options.apiBaseUrl || DEFAULT_API_BASE;

  const maxMessages =
    options.maxMessages || DEFAULT_MAX_MESSAGES;

  const context: AssistantContext = {
    workspace: options.context?.workspace || "general",
    organizationId: options.context?.organizationId,
    vehicleId: options.context?.vehicleId,
    driverId: options.context?.driverId,
    shipmentId: options.context?.shipmentId,
    studyId: options.context?.studyId,
    additionalContext:
      options.context?.additionalContext,
  };

  const [messages, setMessages] =
    useState<AssistantMessage[]>([]);

  const [conversations, setConversations] =
    useState<AssistantConversation[]>([]);

  const [activeConversationId, setActiveConversationId] =
    useState<string | null>(null);

  const [isLoading, setIsLoading] =
    useState(true);

  const [isSending, setIsSending] =
    useState(false);

  const [error, setError] =
    useState<Error | null>(null);

  const abortControllerRef =
    useRef<AbortController | null>(null);

  const activeRequestIdRef =
    useRef<string | null>(null);

  const lastPromptRef =
    useRef<string | null>(null);

  const mountedRef = useRef(true);

  const activeConversationRef =
    useRef<string | null>(null);

  const updateMessages = useCallback(
    (
      updater: (
        current: AssistantMessage[],
      ) => AssistantMessage[],
    ) => {
      setMessages((current) =>
        updater(current).slice(-maxMessages),
      );
    },
    [maxMessages],
  );

  const updateAssistantMessage = useCallback(
    (
      messageId: string,
      updater: (
        message: AssistantMessage,
      ) => AssistantMessage,
    ) => {
      updateMessages((current) =>
        current.map((message) =>
          message.id === messageId
            ? updater(message)
            : message,
        ),
      );
    },
    [updateMessages],
  );

  const loadConversations = useCallback(
    async (): Promise<void> => {
      const query = new URLSearchParams();

      query.set("limit", "50");

      if (context.organizationId) {
        query.set(
          "organization_id",
          context.organizationId,
        );
      }

      const payload =
        await assistantRequest<ConversationListResponse>(
          `${apiBaseUrl}/conversations?${query.toString()}`,
        );

      const items = extractCollection(
        payload,
        "conversations",
        "items",
      );

      const normalized = items
        .map(normalizeConversation)
        .filter(
          (
            item,
          ): item is AssistantConversation =>
            item !== null,
        );

      if (mountedRef.current) {
        setConversations(normalized);
      }
    },
    [apiBaseUrl, context.organizationId],
  );

  const loadConversation = useCallback(
    async (
      conversationId: string,
    ): Promise<void> => {
      const payload =
        await assistantRequest<ConversationMessagesResponse>(
          `${apiBaseUrl}/conversations/${encodeURIComponent(
            conversationId,
          )}/messages`,
        );

      const items = extractCollection(
        payload,
        "messages",
        "items",
      );

      const normalized = items
        .map(normalizeMessage)
        .filter(
          (item): item is AssistantMessage =>
            item !== null,
        );

      if (
        mountedRef.current &&
        activeConversationRef.current === conversationId
      ) {
        setMessages(normalized.slice(-maxMessages));
      }
    },
    [apiBaseUrl, maxMessages],
  );

  useEffect(() => {
    mountedRef.current = true;

    const initialize = async () => {
      setIsLoading(true);
      setError(null);

      try {
        await loadConversations();
      } catch (cause) {
        if (mountedRef.current) {
          setError(
            cause instanceof Error
              ? cause
              : new Error(
                  "Unable to load assistant conversations.",
                ),
          );
        }
      } finally {
        if (mountedRef.current) {
          setIsLoading(false);
        }
      }
    };

    void initialize();

    return () => {
      mountedRef.current = false;
      abortControllerRef.current?.abort();
    };
  }, [loadConversations]);

  const startNewConversation = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    activeRequestIdRef.current = null;

    activeConversationRef.current = null;
    setActiveConversationId(null);
    setMessages([]);
    setError(null);
    setIsSending(false);
    lastPromptRef.current = null;
  }, []);

  const selectConversation = useCallback(
    async (conversationId: string) => {
      if (!conversationId) return;

      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      activeRequestIdRef.current = null;

      activeConversationRef.current = conversationId;
      setActiveConversationId(conversationId);
      setMessages([]);
      setError(null);
      setIsSending(false);
      setIsLoading(true);

      try {
        await loadConversation(conversationId);
      } catch (cause) {
        if (
          mountedRef.current &&
          activeConversationRef.current === conversationId
        ) {
          setError(
            cause instanceof Error
              ? cause
              : new Error(
                  "Unable to load this conversation.",
                ),
          );
        }
      } finally {
        if (
          mountedRef.current &&
          activeConversationRef.current === conversationId
        ) {
          setIsLoading(false);
        }
      }
    },
    [loadConversation],
  );

  const deleteConversation = useCallback(
    async (conversationId: string) => {
      if (!conversationId) return;

      await assistantRequest<void>(
        `${apiBaseUrl}/conversations/${encodeURIComponent(
          conversationId,
        )}`,
        {
          method: "DELETE",
        },
      );

      if (!mountedRef.current) return;

      setConversations((current) =>
        current.filter(
          (conversation) =>
            conversation.id !== conversationId,
        ),
      );

      if (
        activeConversationRef.current === conversationId
      ) {
        startNewConversation();
      }
    },
    [apiBaseUrl, startNewConversation],
  );

  const cancelResponse = useCallback(() => {
    const controller = abortControllerRef.current;

    if (!controller) return;

    controller.abort();
    abortControllerRef.current = null;

    const requestId = activeRequestIdRef.current;

    if (requestId) {
      updateMessages((current) =>
        current.map((message) =>
          message.id === requestId
            ? {
                ...message,
                status: "failed",
              }
            : message,
        ),
      );
    }

    activeRequestIdRef.current = null;
    setIsSending(false);
  }, [updateMessages]);

  const sendMessage = useCallback(
    async (
      rawPrompt: string,
      sendOptions: AssistantSendOptions = {},
    ): Promise<void> => {
      const prompt = rawPrompt.trim();

      if (!prompt || isSending) return;

      if (prompt.length > 12_000) {
        setError(
          new Error(
            "Messages cannot exceed 12,000 characters.",
          ),
        );
        return;
      }

      const requestController = new AbortController();
      abortControllerRef.current = requestController;

      const requestId = createLocalId("assistant-request");
      const userMessageId = createLocalId("user-message");
      const assistantMessageId = createLocalId(
        "assistant-message",
      );

      activeRequestIdRef.current = assistantMessageId;
      lastPromptRef.current = prompt;

      setIsSending(true);
      setError(null);

      const timestamp = new Date().toISOString();

      const userMessage: AssistantMessage = {
        id: userMessageId,
        role: "user",
        content: prompt,
        createdAt: timestamp,
        status: "complete",
      };

      const assistantMessage: AssistantMessage = {
        id: assistantMessageId,
        role: "assistant",
        content: "",
        createdAt: timestamp,
        status: "streaming",
        citations: [],
        toolExecutions: [],
      };

      updateMessages((current) => [
        ...current,
        userMessage,
        assistantMessage,
      ]);

      let conversationId =
        activeConversationRef.current;

      try {
        if (!conversationId) {
          const created =
            await assistantRequest<unknown>(
              `${apiBaseUrl}/conversations`,
              {
                method: "POST",
                body: JSON.stringify({
                  title: createConversationTitle(prompt),
                  workspace: context.workspace,
                  organization_id:
                    context.organizationId,
                }),
                signal: requestController.signal,
              },
            );

          const normalized =
            normalizeConversation(created);

          if (!normalized) {
            throw new Error(
              "The server returned an invalid conversation.",
            );
          }

          conversationId = normalized.id;
          activeConversationRef.current = conversationId;

          if (mountedRef.current) {
            setActiveConversationId(conversationId);
            setConversations((current) => [
              normalized,
              ...current.filter(
                (item) => item["id"] !== normalized.id,
              ),
            ]);
          }
        }

        const headers = buildHeaders({
          Accept: "text/event-stream, application/json",
          "Content-Type": "application/json",
          "Idempotency-Key": requestId,
        });

        const response = await fetch(
          `${apiBaseUrl}/conversations/${encodeURIComponent(
            conversationId,
          )}/messages`,
          {
            method: "POST",
            credentials: "include",
            headers,
            signal: requestController.signal,
            body: JSON.stringify({
              content: prompt,
              context,
              request_id: requestId,
              retry: Boolean(sendOptions.retry),
            }),
          },
        );

        if (!response.ok) {
          throw await readApiError(response);
        }

        const contentType =
          response.headers.get("content-type") || "";

        if (
          contentType.includes("text/event-stream") &&
          response.body
        ) {
          const reader = response.body.getReader();
          const decoder = new TextDecoder();

          let buffer = "";
          let streamCompleted = false;

          const processEvent = (
            eventName: string,
            data: string,
          ) => {
            const payload = parseEventPayload(data);

            if (!payload) {
              if (eventName === "delta" && data) {
                updateAssistantMessage(
                  assistantMessageId,
                  (message) => ({
                    ...message,
                    content: message.content + data,
                  }),
                );
              }

              return;
            }

            const eventType = readString(
              payload["type"] ?? payload["event"],
              eventName,
            );

            switch (eventType) {
              case "message.delta":
              case "content.delta":
              case "delta": {
                const delta = readString(
                  payload["delta"] ?? payload["content"],
                );

                if (delta) {
                  updateAssistantMessage(
                    assistantMessageId,
                    (message) => ({
                      ...message,
                      content: message.content + delta,
                    }),
                  );
                }

                break;
              }

              case "message.completed":
              case "message.complete":
              case "completed":
              case "done": {
                const finalContent = readOptionalString(
                  payload["content"],
                );

                updateAssistantMessage(
                  assistantMessageId,
                  (message) => ({
                    ...message,
                    content:
                      finalContent ?? message.content,
                    status: "complete",
                  }),
                );

                streamCompleted = true;
                break;
              }

              case "citation":
              case "citations": {
                const incoming = Array.isArray(
                  payload["citations"],
                )
                  ? payload["citations"]
                  : [payload["citation"] ?? payload];

                const citations = incoming
                  .map(normalizeCitation)
                  .filter(
                    (
                      item,
                    ): item is AssistantCitation =>
                      item !== null,
                  );

                updateAssistantMessage(
                  assistantMessageId,
                  (message) => ({
                    ...message,
                    citations: [
                      ...(message.citations || []),
                      ...citations,
                    ],
                  }),
                );

                break;
              }

              case "tool.started":
              case "tool.updated":
              case "tool.completed":
              case "tool.failed":
              case "tool_execution": {
                const executionPayload =
                  payload["execution"] ?? payload["tool"] ?? payload;

                const execution =
                  normalizeToolExecution(
                    executionPayload,
                  );

                if (execution) {
                  updateAssistantMessage(
                    assistantMessageId,
                    (message) => ({
                      ...message,
                      toolExecutions: upsertToolExecution(
                        message.toolExecutions,
                        execution,
                      ),
                    }),
                  );
                }

                break;
              }

              case "error": {
                throw new Error(
                  readString(
                    payload["message"] ?? payload["detail"],
                    "The assistant encountered an error.",
                  ),
                );
              }

              case "heartbeat":
              case "ping":
                break;

              default:
                break;
            }
          };

          while (!streamCompleted) {
            const { value, done } = await reader.read();

            if (done) break;

            buffer += decoder.decode(value, {
              stream: true,
            });

            let boundary = buffer.indexOf("\n\n");

            while (boundary !== -1) {
              const rawEvent = buffer.slice(0, boundary);
              buffer = buffer.slice(boundary + 2);

              let eventName = "message";
              const dataLines: string[] = [];

              for (const line of rawEvent.split(/\r?\n/)) {
                if (line.startsWith("event:")) {
                  eventName = line
                    .slice(6)
                    .trim();
                } else if (line.startsWith("data:")) {
                  dataLines.push(
                    line.slice(5).trimStart(),
                  );
                }
              }

              if (dataLines.length > 0) {
                processEvent(
                  eventName,
                  dataLines.join("\n"),
                );
              }

              boundary = buffer.indexOf("\n\n");
            }
          }

          if (!streamCompleted && buffer.trim()) {
            const remainingData = buffer
              .split(/\r?\n/)
              .filter((line) => line.startsWith("data:"))
              .map((line) => line.slice(5).trimStart())
              .join("\n");

            if (remainingData) {
              processEvent("message", remainingData);
            }
          }

          reader.releaseLock();
        } else {
          const payload =
            (await response.json()) as Record<
              string,
              unknown
            >;

          const normalized = normalizeMessage(
            payload["message"] ?? payload,
          );

          if (normalized) {
            updateAssistantMessage(
              assistantMessageId,
              () => normalized,
            );
          } else {
            const content = readString(
              payload["content"],
            );

            if (!content) {
              throw new Error(
                "The assistant returned an empty response.",
              );
            }

            updateAssistantMessage(
              assistantMessageId,
              (message) => ({
                ...message,
                content,
                status: "complete",
              }),
            );
          }
        }

        if (!requestController.signal.aborted) {
          updateAssistantMessage(
            assistantMessageId,
            (message) => ({
              ...message,
              status: "complete",
            }),
          );
        }

        if (
          mountedRef.current &&
          conversationId
        ) {
          setConversations((current) =>
            current.map((conversation) =>
              conversation.id === conversationId
                ? {
                    ...conversation,
                    updatedAt: new Date().toISOString(),
                    messageCount:
                      (conversation.messageCount || 0) + 2,
                  }
                : conversation,
            ),
          );
        }
      } catch (cause) {
        if (requestController.signal.aborted) {
          updateAssistantMessage(
            assistantMessageId,
            (message) => ({
              ...message,
              status: "failed",
            }),
          );
        } else {
          const requestError =
            cause instanceof Error
              ? cause
              : new Error(
                  "Unable to complete the assistant request.",
                );

          updateAssistantMessage(
            assistantMessageId,
            (message) => ({
              ...message,
              status: "failed",
            }),
          );

          if (mountedRef.current) {
            setError(requestError);
          }
        }
      } finally {
        if (
          abortControllerRef.current === requestController
        ) {
          abortControllerRef.current = null;
        }

        if (
          activeRequestIdRef.current === assistantMessageId
        ) {
          activeRequestIdRef.current = null;
        }

        if (mountedRef.current) {
          setIsSending(false);
        }
      }
    },
    [
      apiBaseUrl,
      context,
      isSending,
      updateAssistantMessage,
      updateMessages,
    ],
  );

  const retryLastMessage = useCallback(async () => {
    const prompt = lastPromptRef.current;

    if (!prompt || isSending) return;

    const failedAssistant = [...messages]
      .reverse()
      .find(
        (message) =>
          message.role === "assistant" &&
          message.status === "failed",
      );

    if (failedAssistant) {
      updateMessages((current) =>
        current.filter(
          (message) =>
            message.id !== failedAssistant.id,
        ),
      );
    }

    await sendMessage(prompt, { retry: true });
  }, [
    isSending,
    messages,
    sendMessage,
    updateMessages,
  ]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const refetch = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      await loadConversations();

      const conversationId =
        activeConversationRef.current;

      if (conversationId) {
        await loadConversation(conversationId);
      }
    } catch (cause) {
      const requestError =
        cause instanceof Error
          ? cause
          : new Error(
              "Unable to refresh assistant data.",
            );

      setError(requestError);
      throw requestError;
    } finally {
      if (mountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [loadConversation, loadConversations]);

  return {
    messages,
    conversations,
    activeConversationId,
    isLoading,
    isSending,
    error,
    sendMessage,
    startNewConversation,
    selectConversation,
    deleteConversation,
    cancelResponse,
    retryLastMessage,
    clearError,
    refetch,
    loadConversations,
  };
}
