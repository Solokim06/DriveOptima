import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  AlertCircle,
  Bot,
  Check,
  ChevronDown,
  Copy,
  LoaderCircle,
  MessageSquareText,
  RefreshCw,
  Send,
  Square,
  UserRound,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type {
  AssistantMessage,
} from "../hooks/useAssistantChat";
import ContextCitationsCard from "./ContextCitationsCard";

export interface AssistantChatPanelProps {
  messages: AssistantMessage[];
  isLoading: boolean;
  isSending: boolean;
  error: Error | null;
  onSendMessage: (message: string) => void | Promise<void>;
  onCancel?: () => void;
  onRetry?: () => void;
  onDismissError?: () => void;
  placeholder?: string;
  readOnly?: boolean;
}

const MAX_MESSAGE_LENGTH = 12_000;

function formatMessageTime(
  value?: string,
): string {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function getMessageContent(
  message: AssistantMessage,
): string {
  return typeof message.content === "string"
    ? message.content
    : "";
}

function MessageActions({
  content,
}: {
  content: string;
}) {
  const [copied, setCopied] = useState(false);

  const copyMessage = useCallback(async () => {
    if (!navigator.clipboard?.writeText) return;

    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);

      window.setTimeout(() => {
        setCopied(false);
      }, 1_800);
    } catch {
      setCopied(false);
    }
  }, [content]);

  return (
    <button
      type="button"
      className="assistant-message-copy"
      onClick={() => void copyMessage()}
      disabled={!content}
      aria-label={copied ? "Message copied" : "Copy message"}
      title={copied ? "Copied" : "Copy response"}
    >
      {copied ? (
        <Check size={14} />
      ) : (
        <Copy size={14} />
      )}
      <span>{copied ? "Copied" : "Copy"}</span>
    </button>
  );
}

function AssistantMessageBubble({
  message,
}: {
  message: AssistantMessage;
}) {
  const isUser = message.role === "user";
  const content = getMessageContent(message);

  return (
    <article
      className={
        isUser
          ? "assistant-message assistant-message-user"
          : "assistant-message assistant-message-ai"
      }
      aria-label={
        isUser ? "Your message" : "Assistant response"
      }
    >
      <div className="assistant-message-avatar">
        {isUser ? (
          <UserRound size={17} />
        ) : (
          <Bot size={18} />
        )}
      </div>

      <div className="assistant-message-body">
        <div className="assistant-message-meta">
          <strong>
            {isUser ? "You" : "DriveOptima Assistant"}
          </strong>

          <time dateTime={message.createdAt}>
            {formatMessageTime(message.createdAt)}
          </time>

          {message.status === "streaming" && (
            <span className="assistant-message-streaming">
              <span />
              Generating
            </span>
          )}

          {message.status === "failed" && (
            <span className="assistant-message-failed">
              <AlertCircle size={12} />
              Failed
            </span>
          )}
        </div>

        <div className="assistant-message-content">
          {isUser ? (
            <p>{content}</p>
          ) : (
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                a: ({ href, children }) => {
                  const safeHref =
                    href &&
                    /^(https?:|mailto:)/i.test(href)
                      ? href
                      : undefined;

                  return safeHref ? (
                    <a
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {children}
                    </a>
                  ) : (
                    <span>{children}</span>
                  );
                },
                code: ({
                  className,
                  children,
                }) => (
                  <code className={className}>
                    {children}
                  </code>
                ),
                table: ({ children }) => (
                  <div className="assistant-markdown-table-wrap">
                    <table>{children}</table>
                  </div>
                ),
              }}
            >
              {content}
            </ReactMarkdown>
          )}

          {!content && message.status === "streaming" && (
            <div
              className="assistant-message-thinking"
              aria-label="Assistant is generating a response"
            >
              <span />
              <span />
              <span />
            </div>
          )}
        </div>

        {!isUser &&
          message.citations &&
          message.citations.length > 0 && (
            <ContextCitationsCard
              citations={message.citations}
            />
          )}

        {!isUser && content && (
          <div className="assistant-message-actions">
            <MessageActions content={content} />
          </div>
        )}
      </div>
    </article>
  );
}

function ChatSkeleton() {
  return (
    <div
      className="assistant-chat-loading"
      role="status"
      aria-label="Loading conversation"
    >
      <div className="assistant-chat-skeleton-row">
        <span className="assistant-chat-skeleton-avatar" />
        <div>
          <span className="assistant-chat-skeleton-line short" />
          <span className="assistant-chat-skeleton-line long" />
          <span className="assistant-chat-skeleton-line medium" />
        </div>
      </div>

      <div className="assistant-chat-skeleton-row is-right">
        <div>
          <span className="assistant-chat-skeleton-line medium" />
          <span className="assistant-chat-skeleton-line short" />
        </div>
        <span className="assistant-chat-skeleton-avatar" />
      </div>
    </div>
  );
}

export default function AssistantChatPanel({
  messages,
  isLoading,
  isSending,
  error,
  onSendMessage,
  onCancel,
  onRetry,
  onDismissError,
  placeholder = "Ask about your fleet, routes, maintenance or operations...",
  readOnly = false,
}: AssistantChatPanelProps) {
  const [draft, setDraft] = useState("");
  const [showScrollButton, setShowScrollButton] =
    useState(false);

  const scrollContainerRef =
    useRef<HTMLDivElement>(null);

  const bottomAnchorRef =
    useRef<HTMLDivElement>(null);

  const textareaRef =
    useRef<HTMLTextAreaElement>(null);

  const previousMessageCount =
    useRef(messages.length);

  const hasMessages = messages.length > 0;

  const canSend =
    draft.trim().length > 0 &&
    draft.length <= MAX_MESSAGE_LENGTH &&
    !isSending &&
    !isLoading &&
    !readOnly;

  const scrollToBottom = useCallback(
    (behavior: ScrollBehavior = "smooth") => {
      bottomAnchorRef.current?.scrollIntoView({
        behavior,
        block: "end",
      });

      setShowScrollButton(false);
    },
    [],
  );

  useEffect(() => {
    if (messages.length !== previousMessageCount.current) {
      scrollToBottom("smooth");
      previousMessageCount.current = messages.length;
    }
  }, [messages.length, scrollToBottom]);

  useEffect(() => {
    if (isSending) {
      scrollToBottom("smooth");
    }
  }, [isSending, scrollToBottom]);

  const handleScroll = useCallback(() => {
    const element = scrollContainerRef.current;

    if (!element) return;

    const distanceFromBottom =
      element.scrollHeight -
      element.scrollTop -
      element.clientHeight;

    setShowScrollButton(distanceFromBottom > 220);
  }, []);

  const handleSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();

      const message = draft.trim();

      if (
        !message ||
        message.length > MAX_MESSAGE_LENGTH ||
        !canSend
      ) {
        return;
      }

      setDraft("");

      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }

      try {
        await onSendMessage(message);
      } catch {
        // The chat hook owns request errors and retry state.
      }
    },
    [draft, canSend, onSendMessage],
  );

  const handleComposerKeyDown = useCallback(
    (event: KeyboardEvent<HTMLTextAreaElement>) => {
      if (
        event.key === "Enter" &&
        !event.shiftKey &&
        !event.nativeEvent.isComposing
      ) {
        event.preventDefault();

        const form = event.currentTarget.form;

        if (form) {
          form.requestSubmit();
        }
      }
    },
    [],
  );

  const handleDraftChange = useCallback(
    (value: string) => {
      if (value.length > MAX_MESSAGE_LENGTH) {
        return;
      }

      setDraft(value);

      const textarea = textareaRef.current;

      if (textarea) {
        textarea.style.height = "auto";
        textarea.style.height =
          `${Math.min(textarea.scrollHeight, 180)}px`;
      }
    },
    [],
  );

  return (
    <section className="assistant-chat-panel">
      <div
        className="assistant-chat-scroll-area"
        ref={scrollContainerRef}
        onScroll={handleScroll}
        aria-live="polite"
        aria-relevant="additions"
      >
        {isLoading && !hasMessages ? (
          <ChatSkeleton />
        ) : !hasMessages ? (
          <div className="assistant-chat-welcome">
            <div className="assistant-chat-welcome-icon">
              <SparklesIcon />
            </div>

            <span className="assistant-chat-welcome-eyebrow">
              YOUR OPERATIONS INTELLIGENCE PARTNER
            </span>

            <h2>What would you like to understand?</h2>

            <p>
              Ask a question about your operations, investigate
              an issue, or explore opportunities for improvement.
            </p>

            <div className="assistant-chat-welcome-capabilities">
              <span>
                <Bot size={15} />
                Context-aware assistance
              </span>
              <span>
                <MessageSquareText size={15} />
                Evidence-linked responses
              </span>
            </div>
          </div>
        ) : (
          <div className="assistant-message-list">
            {messages.map((message) => (
              <AssistantMessageBubble
                key={message.id}
                message={message}
              />
            ))}

            {isSending &&
              !messages.some(
                (message) =>
                  message.role === "assistant" &&
                  message.status === "streaming",
              ) && (
                <div className="assistant-pending-response">
                  <span className="assistant-message-avatar">
                    <Bot size={18} />
                  </span>
                  <div>
                    <strong>DriveOptima Assistant</strong>
                    <div className="assistant-message-thinking">
                      <span />
                      <span />
                      <span />
                    </div>
                  </div>
                </div>
              )}
          </div>
        )}

        <div ref={bottomAnchorRef} />
      </div>

      {showScrollButton && (
        <button
          type="button"
          className="assistant-scroll-bottom"
          onClick={() => scrollToBottom()}
        >
          <ChevronDown size={15} />
          Latest message
        </button>
      )}

      {error && (
        <div
          className="assistant-chat-error"
          role="alert"
        >
          <AlertCircle size={17} />

          <div>
            <strong>Message could not be completed</strong>
            <p>{error.message}</p>
          </div>

          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              disabled={isSending}
            >
              <RefreshCw size={14} />
              Retry
            </button>
          )}

          {onDismissError && (
            <button
              type="button"
              className="assistant-error-dismiss"
              onClick={onDismissError}
              aria-label="Dismiss error"
            >
              ×
            </button>
          )}
        </div>
      )}

      <form
        className="assistant-composer"
        onSubmit={(event) => void handleSubmit(event)}
      >
        <div className="assistant-composer-input-wrap">
          <textarea
            ref={textareaRef}
            value={draft}
            onChange={(event) =>
              handleDraftChange(event.target.value)
            }
            onKeyDown={handleComposerKeyDown}
            placeholder={
              readOnly
                ? "This conversation is read-only."
                : placeholder
            }
            rows={1}
            maxLength={MAX_MESSAGE_LENGTH}
            disabled={readOnly || isSending || isLoading}
            aria-label="Write a message to the DriveOptima assistant"
          />

          <div className="assistant-composer-footer">
            <span className="assistant-composer-hint">
              Enter to send · Shift + Enter for a new line
            </span>

            <span
              className={
                draft.length > MAX_MESSAGE_LENGTH * 0.9
                  ? "assistant-composer-counter is-near-limit"
                  : "assistant-composer-counter"
              }
            >
              {draft.length.toLocaleString()}
              {" / "}
              {MAX_MESSAGE_LENGTH.toLocaleString()}
            </span>
          </div>
        </div>

        <div className="assistant-composer-actions">
          {isSending && onCancel && (
            <button
              type="button"
              className="assistant-composer-stop"
              onClick={onCancel}
              aria-label="Stop generating response"
              title="Stop generating"
            >
              <Square size={15} />
            </button>
          )}

          <button
            type="submit"
            className="assistant-composer-send"
            disabled={!canSend}
            aria-label="Send message"
            title="Send message"
          >
            {isSending ? (
              <LoaderCircle
                size={17}
                className="assistant-composer-spinner"
              />
            ) : (
              <Send size={17} />
            )}
          </button>
        </div>
      </form>

      <div className="assistant-chat-footer-note">
        AI responses can contain errors. Verify important
        operational information against source records.
      </div>
    </section>
  );
}

function SparklesIcon() {
  return (
    <span className="assistant-welcome-sparkles">
      <Bot size={27} />
      <span />
    </span>
  );
}
