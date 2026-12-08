import {
  FormEvent,
  KeyboardEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import {
  Bot,
  ChevronDown,
  MessageSquareText,
  Send,
  Sparkles,
  X,
} from "lucide-react";

interface AssistantDrawerButtonProps {
  className?: string;
  disabled?: boolean;
  onSubmitPrompt?: (prompt: string) => void | Promise<void>;
}

export function AssistantDrawerButton({
  className = "",
  disabled = false,
  onSubmitPrompt,
}: AssistantDrawerButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const titleId = useId();
  const descriptionId = useId();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    textareaRef.current?.focus();

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      triggerRef.current?.focus();
    }
  }, [isOpen]);

  const closeDrawer = () => {
    if (isSubmitting) return;
    setIsOpen(false);
  };

  const submitPrompt = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const normalizedPrompt = prompt.trim();

    if (!normalizedPrompt || isSubmitting || !onSubmitPrompt) {
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      await onSubmitPrompt(normalizedPrompt);
      setPrompt("");
    } catch {
      setError(
        "Your request could not be submitted. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleComposerKeyDown = (
    event: KeyboardEvent<HTMLTextAreaElement>,
  ) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={`assistant-trigger ${className}`.trim()}
        onClick={() => setIsOpen(true)}
        disabled={disabled}
        aria-label="Open DriveOptima AI assistant"
        aria-expanded={isOpen}
        aria-controls="driveoptima-assistant-drawer"
      >
        <Sparkles size={17} aria-hidden="true" />
        <span className="assistant-trigger__label">AI Assistant</span>
      </button>

      {isOpen && (
        <div
          className="assistant-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeDrawer();
            }
          }}
        >
          <aside
            id="driveoptima-assistant-drawer"
            className="assistant-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
          >
            <header className="assistant-drawer__header">
              <div className="assistant-drawer__identity">
                <div className="assistant-drawer__avatar">
                  <Bot size={21} aria-hidden="true" />
                </div>

                <div>
                  <h2 id={titleId}>DriveOptima Intelligence</h2>
                  <span className="assistant-drawer__status">
                    <span
                      className="assistant-drawer__status-dot"
                      aria-hidden="true"
                    />
                    Assistant workspace
                  </span>
                </div>
              </div>

              <button
                type="button"
                className="assistant-icon-button"
                onClick={closeDrawer}
                aria-label="Close assistant"
                disabled={isSubmitting}
              >
                <X size={19} aria-hidden="true" />
              </button>
            </header>

            <div className="assistant-drawer__body">
              <div className="assistant-welcome">
                <div className="assistant-welcome__icon">
                  <Sparkles size={24} aria-hidden="true" />
                </div>

                <h3>Operational intelligence, connected.</h3>

                <p id={descriptionId}>
                  Ask questions about fleet operations, route planning,
                  logistics, maintenance, safety or performance.
                </p>

                <div className="assistant-capabilities">
                  <div>
                    <MessageSquareText size={17} aria-hidden="true" />
                    <span>Operational questions</span>
                  </div>
                  <div>
                    <Bot size={17} aria-hidden="true" />
                    <span>Decision support</span>
                  </div>
                  <div>
                    <Sparkles size={17} aria-hidden="true" />
                    <span>Workflow assistance</span>
                  </div>
                </div>
              </div>

              <div
                className="assistant-connection-notice"
                role="status"
              >
                <span className="assistant-connection-notice__indicator" />
                AI service connection is managed by the application
                backend. Responses will appear here when integration
                is enabled.
              </div>

              {error && (
                <p className="assistant-error" role="alert">
                  {error}
                </p>
              )}
            </div>

            <form
              className="assistant-composer"
              onSubmit={submitPrompt}
            >
              <label
                className="assistant-composer__label"
                htmlFor="assistant-prompt"
              >
                Message the assistant
              </label>

              <div className="assistant-composer__field">
                <textarea
                  ref={textareaRef}
                  id="assistant-prompt"
                  value={prompt}
                  onChange={(event) => setPrompt(event.target.value)}
                  onKeyDown={handleComposerKeyDown}
                  placeholder="Ask about your operations..."
                  rows={3}
                  maxLength={8000}
                  disabled={!onSubmitPrompt || isSubmitting}
                  aria-describedby="assistant-composer-hint"
                />

                <button
                  type="submit"
                  className="assistant-composer__send"
                  disabled={
                    !onSubmitPrompt ||
                    !prompt.trim() ||
                    isSubmitting
                  }
                  aria-label="Send message"
                >
                  <Send size={17} aria-hidden="true" />
                </button>
              </div>

              <div
                id="assistant-composer-hint"
                className="assistant-composer__footer"
              >
                <span>
                  {onSubmitPrompt
                    ? "Enter to send · Shift + Enter for a new line"
                    : "Assistant service integration pending"}
                </span>
                <span>{prompt.length}/8000</span>
              </div>
            </form>

            <button
              type="button"
              className="assistant-drawer__collapse"
              onClick={closeDrawer}
              disabled={isSubmitting}
            >
              <ChevronDown size={15} aria-hidden="true" />
              Close assistant
            </button>
          </aside>
        </div>
      )}

      <style>{`
        .assistant-trigger {
          display: inline-flex;
          min-height: 40px;
          align-items: center;
          justify-content: center;
          gap: 0.55rem;
          padding: 0.55rem 0.9rem;
          border: 1px solid rgba(22, 139, 255, 0.3);
          border-radius: 0.7rem;
          background: linear-gradient(
            135deg,
            rgba(22, 139, 255, 0.17),
            rgba(56, 201, 255, 0.07)
          );
          color: var(--color-text);
          font-size: 0.8125rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 180ms ease;
        }

        .assistant-trigger:hover:not(:disabled) {
          border-color: rgba(56, 201, 255, 0.65);
          background: rgba(22, 139, 255, 0.2);
          box-shadow: 0 0 22px rgba(22, 139, 255, 0.12);
        }

        .assistant-trigger svg {
          color: var(--brand-cyan-400);
        }

        .assistant-overlay {
          position: fixed;
          z-index: var(--z-overlay);
          inset: 0;
          display: flex;
          justify-content: flex-end;
          background: rgba(2, 8, 19, 0.56);
          backdrop-filter: blur(5px);
          -webkit-backdrop-filter: blur(5px);
        }

        .assistant-drawer {
          display: flex;
          width: min(100%, 440px);
          height: 100%;
          flex-direction: column;
          border-left: 1px solid var(--glass-border);
          background: var(--color-background-secondary);
          box-shadow: var(--shadow-lg);
          animation: assistant-slide-in 220ms ease-out;
        }

        @keyframes assistant-slide-in {
          from {
            opacity: 0.7;
            transform: translateX(24px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        .assistant-drawer__header {
          display: flex;
          min-height: 76px;
          align-items: center;
          justify-content: space-between;
          padding: 1rem 1.25rem;
          border-bottom: 1px solid var(--color-border);
        }

        .assistant-drawer__identity {
          display: flex;
          align-items: center;
          gap: 0.8rem;
        }

        .assistant-drawer__avatar {
          display: grid;
          width: 42px;
          height: 42px;
          flex-shrink: 0;
          place-items: center;
          border: 1px solid rgba(56, 201, 255, 0.25);
          border-radius: 0.8rem;
          background: var(--color-primary-soft);
          color: var(--brand-cyan-400);
        }

        .assistant-drawer__identity h2 {
          margin: 0 0 0.2rem;
          font-size: 0.9rem;
          letter-spacing: -0.02em;
        }

        .assistant-drawer__status {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          color: var(--color-text-muted);
          font-size: 0.7rem;
        }

        .assistant-drawer__status-dot,
        .assistant-connection-notice__indicator {
          width: 7px;
          height: 7px;
          flex-shrink: 0;
          border-radius: 50%;
          background: var(--color-warning);
        }

        .assistant-icon-button {
          display: grid;
          width: 38px;
          height: 38px;
          place-items: center;
          border: 1px solid var(--color-border);
          border-radius: 0.65rem;
          background: var(--color-surface);
          color: var(--color-text-secondary);
          cursor: pointer;
        }

        .assistant-icon-button:hover {
          background: var(--color-surface-hover);
          color: var(--color-text);
        }

        .assistant-drawer__body {
          display: flex;
          flex: 1;
          flex-direction: column;
          justify-content: space-between;
          gap: 2rem;
          overflow-y: auto;
          padding: 2rem 1.5rem;
        }

        .assistant-welcome {
          margin: auto 0;
          text-align: center;
        }

        .assistant-welcome__icon {
          display: grid;
          width: 64px;
          height: 64px;
          margin: 0 auto 1.5rem;
          place-items: center;
          border: 1px solid rgba(56, 201, 255, 0.24);
          border-radius: 1.2rem;
          background: linear-gradient(
            145deg,
            rgba(22, 139, 255, 0.2),
            rgba(56, 201, 255, 0.06)
          );
          color: var(--brand-cyan-400);
          box-shadow: var(--shadow-glow);
        }

        .assistant-welcome h3 {
          margin-bottom: 0.65rem;
          font-size: 1.25rem;
        }

        .assistant-welcome > p {
          max-width: 330px;
          margin: 0 auto 1.75rem;
          color: var(--color-text-secondary);
          font-size: 0.825rem;
          line-height: 1.8;
        }

        .assistant-capabilities {
          display: grid;
          gap: 0.6rem;
          text-align: left;
        }

        .assistant-capabilities > div {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.8rem 0.9rem;
          border: 1px solid var(--color-border);
          border-radius: 0.7rem;
          background: var(--glass-background);
          color: var(--color-text-secondary);
          font-size: 0.8rem;
        }

        .assistant-capabilities svg {
          color: var(--brand-cyan-400);
        }

        .assistant-connection-notice {
          display: flex;
          align-items: flex-start;
          gap: 0.65rem;
          padding: 0.85rem;
          border: 1px solid var(--color-border);
          border-radius: 0.7rem;
          background: var(--color-surface);
          color: var(--color-text-muted);
          font-size: 0.72rem;
          line-height: 1.65;
        }

        .assistant-connection-notice__indicator {
          margin-top: 0.35rem;
        }

        .assistant-error {
          margin: 0;
          color: var(--color-danger);
          font-size: 0.8rem;
        }

        .assistant-composer {
          padding: 1rem 1.25rem 0.75rem;
          border-top: 1px solid var(--color-border);
          background: var(--glass-background);
        }

        .assistant-composer__label {
          display: block;
          margin-bottom: 0.6rem;
          color: var(--color-text-secondary);
          font-size: 0.75rem;
          font-weight: 600;
        }

        .assistant-composer__field {
          position: relative;
          border: 1px solid var(--color-border-strong);
          border-radius: 0.8rem;
          background: var(--color-surface);
          transition: border-color 160ms ease;
        }

        .assistant-composer__field:focus-within {
          border-color: var(--color-primary);
          box-shadow: 0 0 0 3px var(--color-primary-soft);
        }

        .assistant-composer textarea {
          display: block;
          width: 100%;
          min-height: 92px;
          resize: vertical;
          padding: 0.85rem 3.2rem 0.85rem 0.9rem;
          border: 0;
          outline: 0;
          background: transparent;
          color: var(--color-text);
          font-size: 0.8rem;
          line-height: 1.65;
        }

        .assistant-composer textarea::placeholder {
          color: var(--color-text-muted);
        }

        .assistant-composer__send {
          position: absolute;
          right: 0.65rem;
          bottom: 0.65rem;
          display: grid;
          width: 36px;
          height: 36px;
          place-items: center;
          border: 0;
          border-radius: 0.65rem;
          background: var(--color-primary);
          color: white;
          cursor: pointer;
          transition: background 160ms ease;
        }

        .assistant-composer__send:hover:not(:disabled) {
          background: var(--color-primary-hover);
        }

        .assistant-composer__send:disabled {
          cursor: not-allowed;
          opacity: 0.4;
        }

        .assistant-composer__footer {
          display: flex;
          justify-content: space-between;
          gap: 0.5rem;
          padding-top: 0.55rem;
          color: var(--color-text-muted);
          font-size: 0.65rem;
        }

        .assistant-drawer__collapse {
          display: flex;
          min-height: 42px;
          align-items: center;
          justify-content: center;
          gap: 0.45rem;
          border: 0;
          border-top: 1px solid var(--color-border);
          background: transparent;
          color: var(--color-text-muted);
          font-size: 0.72rem;
          cursor: pointer;
        }

        .assistant-drawer__collapse:hover {
          color: var(--color-text);
        }

        @media (max-width: 480px) {
          .assistant-drawer {
            width: 100%;
          }

          .assistant-drawer__body {
            padding: 1.5rem 1rem;
          }

          .assistant-composer {
            padding-inline: 1rem;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .assistant-drawer {
            animation: none;
          }
        }
      `}</style>
    </>
  );
}

export default AssistantDrawerButton;
