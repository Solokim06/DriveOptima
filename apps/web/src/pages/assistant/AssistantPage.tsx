import {
  useCallback,
  useState,
} from "react";
import {
  Activity,
  Bot,
  ChevronDown,
  CircleHelp,
  Clock3,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";

import AssistantChatPanel from "./components/AssistantChatPanel";
import PromptSuggestionsBar from "./components/PromptSuggestionsBar";
import ToolExecutionCard from "./components/ToolExecutionCard";
import { useAssistantChat } from "./hooks/useAssistantChat";

export type AssistantWorkspaceMode =
  | "fleet"
  | "logistics"
  | "maintenance"
  | "safety"
  | "analytics"
  | "general";

const WORKSPACE_MODES: Array<{
  id: AssistantWorkspaceMode;
  label: string;
  description: string;
}> = [
  {
    id: "general",
    label: "General operations",
    description: "Cross-platform operational assistance",
  },
  {
    id: "fleet",
    label: "Fleet management",
    description: "Vehicles, utilization and fleet performance",
  },
  {
    id: "logistics",
    label: "Logistics",
    description: "Shipments, routes and delivery operations",
  },
  {
    id: "maintenance",
    label: "Maintenance",
    description: "Vehicle health and maintenance planning",
  },
  {
    id: "safety",
    label: "Safety and compliance",
    description: "Driver safety and compliance monitoring",
  },
  {
    id: "analytics",
    label: "Analytics",
    description: "Operational reporting and performance analysis",
  },
];

const PROMPT_GROUPS = [
  {
    title: "Fleet intelligence",
    prompts: [
      "Identify vehicles with unusually low utilization.",
      "Summarize fleet availability and operational constraints.",
      "Which vehicles may require maintenance attention?",
    ],
  },
  {
    title: "Logistics optimization",
    prompts: [
      "Identify delivery routes with the greatest delay risk.",
      "Explain the main causes of late deliveries.",
      "Find opportunities to reduce total route distance.",
    ],
  },
  {
    title: "Operational insights",
    prompts: [
      "Summarize the most important operational risks.",
      "Compare recent fuel expenditure with the approved baseline.",
      "Highlight safety trends that need management attention.",
    ],
  },
];

export default function AssistantPage() {
  const [mode, setMode] =
    useState<AssistantWorkspaceMode>("general");

  const [showModeMenu, setShowModeMenu] =
    useState(false);

  const [showPromptLibrary, setShowPromptLibrary] =
    useState(false);

  const {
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
  } = useAssistantChat({
    context: {
      workspace: mode,
    },
  });

  const selectedMode =
    WORKSPACE_MODES.find((item) => item.id === mode) ??
    WORKSPACE_MODES[0];

  const handlePromptSelect = useCallback(
    (prompt: string) => {
      void sendMessage(prompt);
      setShowPromptLibrary(false);
    },
    [sendMessage],
  );

  const handleNewConversation = useCallback(() => {
    startNewConversation();
    setShowPromptLibrary(false);
  }, [startNewConversation]);

  const handleDeleteConversation = useCallback(
    (conversationId: string) => {
      const confirmed = window.confirm(
        "Delete this conversation? This action cannot be undone.",
      );

      if (confirmed) {
        void deleteConversation(conversationId);
      }
    },
    [deleteConversation],
  );

  return (
    <main className="assistant-page">
      <header className="assistant-page-header">
        <div className="assistant-page-heading">
          <div className="assistant-page-heading-icon">
            <Sparkles size={21} />
          </div>

          <div>
            <div className="assistant-page-eyebrow">
              DRIVEOPTIMA INTELLIGENCE
            </div>
            <h1>AI Operations Assistant</h1>
            <p>
              Understand your operations, investigate problems
              and make better-informed decisions.
            </p>
          </div>
        </div>

        <div className="assistant-page-header-actions">
          <button
            type="button"
            className="assistant-secondary-button"
            onClick={() =>
              setShowPromptLibrary((current) => !current)
            }
            aria-expanded={showPromptLibrary}
          >
            <CircleHelp size={16} />
            Prompt library
          </button>

          <button
            type="button"
            className="assistant-primary-button"
            onClick={handleNewConversation}
          >
            <Plus size={17} />
            New conversation
          </button>
        </div>
      </header>

      <div className="assistant-workspace">
        <aside className="assistant-sidebar">
          <div className="assistant-sidebar-section">
            <div className="assistant-sidebar-title">
              <span>Workspace context</span>
            </div>

            <div className="assistant-mode-selector">
              <button
                type="button"
                className="assistant-mode-trigger"
                aria-haspopup="listbox"
                aria-expanded={showModeMenu}
                onClick={() =>
                  setShowModeMenu((current) => !current)
                }
              >
                <span className="assistant-mode-icon">
                  <Activity size={17} />
                </span>

                <span className="assistant-mode-copy">
                  <strong>{selectedMode.label}</strong>
                  <small>Active context</small>
                </span>

                <ChevronDown
                  size={16}
                  className={
                    showModeMenu ? "is-open" : ""
                  }
                />
              </button>

              {showModeMenu && (
                <div
                  className="assistant-mode-menu"
                  role="listbox"
                  aria-label="Choose assistant workspace context"
                >
                  {WORKSPACE_MODES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={mode === item.id}
                      onClick={() => {
                        setMode(item.id);
                        setShowModeMenu(false);
                      }}
                    >
                      <strong>{item.label}</strong>
                      <small>{item.description}</small>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <p className="assistant-context-disclaimer">
              Context helps organize requests. Access to
              operational records is still controlled by your
              account permissions.
            </p>
          </div>

          <div className="assistant-sidebar-divider" />

          <div className="assistant-sidebar-section assistant-conversation-section">
            <div className="assistant-sidebar-title">
              <span>Recent conversations</span>
              <span className="assistant-conversation-count">
                {conversations.length}
              </span>
            </div>

            {isLoading && conversations.length === 0 ? (
              <div className="assistant-conversation-loading">
                <span />
                <span />
                <span />
              </div>
            ) : conversations.length > 0 ? (
              <div className="assistant-conversation-list">
                {conversations.map((conversation) => {
                  const active =
                    conversation.id === activeConversationId;

                  return (
                    <div
                      key={conversation.id}
                      className={
                        active
                          ? "assistant-conversation-item is-active"
                          : "assistant-conversation-item"
                      }
                    >
                      <button
                        type="button"
                        className="assistant-conversation-select"
                        onClick={() =>
                          selectConversation(conversation.id)
                        }
                      >
                        <span className="assistant-conversation-item-icon">
                          <Bot size={15} />
                        </span>

                        <span className="assistant-conversation-copy">
                          <strong>
                            {conversation.title ||
                              "Untitled conversation"}
                          </strong>
                          <small>
                            {conversation.updatedAt
                              ? new Date(
                                  conversation.updatedAt,
                                ).toLocaleDateString()
                              : "Recently"}
                          </small>
                        </span>
                      </button>

                      <button
                        type="button"
                        className="assistant-conversation-delete"
                        aria-label={`Delete ${conversation.title || "conversation"}`}
                        title="Delete conversation"
                        onClick={() =>
                          handleDeleteConversation(
                            conversation.id,
                          )
                        }
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="assistant-conversation-empty">
                <Clock3 size={20} />
                <span>No conversations yet</span>
                <small>
                  Your conversations will appear here.
                </small>
              </div>
            )}
          </div>

          <div className="assistant-sidebar-footer">
            <div className="assistant-security-note">
              <ShieldCheck size={17} />
              <div>
                <strong>Controlled access</strong>
                <small>
                  Responses and tools are subject to
                  workspace permissions.
                </small>
              </div>
            </div>
          </div>
        </aside>

        <section className="assistant-main-panel">
          <div className="assistant-main-toolbar">
            <div className="assistant-main-toolbar-context">
              <span className="assistant-status-indicator" />
              <span>{selectedMode.label}</span>
            </div>

            <div className="assistant-main-toolbar-actions">
              <span className="assistant-session-label">
                {activeConversationId
                  ? "Conversation active"
                  : "New session"}
              </span>
            </div>
          </div>

          {showPromptLibrary && (
            <section className="assistant-prompt-library">
              <div className="assistant-prompt-library-heading">
                <div>
                  <strong>Explore what the assistant can do</strong>
                  <p>
                    Start with an operational question or
                    investigation.
                  </p>
                </div>

                <button
                  type="button"
                  aria-label="Close prompt library"
                  onClick={() =>
                    setShowPromptLibrary(false)
                  }
                >
                  ×
                </button>
              </div>

              <div className="assistant-prompt-library-grid">
                {PROMPT_GROUPS.map((group) => (
                  <div
                    key={group.title}
                    className="assistant-prompt-group"
                  >
                    <h3>{group.title}</h3>

                    {group.prompts.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() =>
                          handlePromptSelect(prompt)
                        }
                      >
                        <Sparkles size={14} />
                        <span>{prompt}</span>
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </section>
          )}

          <AssistantChatPanel
            messages={messages}
            isLoading={isLoading}
            isSending={isSending}
            error={error}
            onSendMessage={sendMessage}
            onCancel={cancelResponse}
            onRetry={retryLastMessage}
            onDismissError={clearError}
          />

          <div className="assistant-main-footer">
            <PromptSuggestionsBar
              onSelect={handlePromptSelect}
              disabled={isSending}
              mode={mode}
            />

            <div className="assistant-disclaimer">
              <ShieldCheck size={13} />
              <span>
                AI-generated insights may require verification.
                Review source evidence before approving
                operational decisions or actions.
              </span>
            </div>
          </div>
        </section>

        <aside className="assistant-insights-panel">
          <div className="assistant-insights-heading">
            <div>
              <span className="assistant-insights-eyebrow">
                EXECUTION MONITOR
              </span>
              <h2>Activity and tools</h2>
            </div>
            <Activity size={18} />
          </div>

          <div className="assistant-insights-content">
            {messages.some(
              (message) =>
                message.toolExecutions?.length,
            ) ? (
              messages
                .flatMap((message) =>
                  (message.toolExecutions ?? []).map(
                    (execution) => ({
                      ...execution,
                      messageId: message.id,
                    }),
                  ),
                )
                .slice(-8)
                .reverse()
                .map((execution) => (
                  <ToolExecutionCard
                    key={execution.id}
                    execution={execution}
                  />
                ))
            ) : (
              <div className="assistant-insights-empty">
                <div className="assistant-insights-empty-icon">
                  <Activity size={22} />
                </div>
                <strong>No tool activity</strong>
                <p>
                  When the assistant uses an authorized
                  operational tool, its execution status
                  will appear here.
                </p>
              </div>
            )}
          </div>

          <div className="assistant-insights-footer">
            <ShieldCheck size={15} />
            <span>
              Tool availability depends on permissions and
              organization policy.
            </span>
          </div>
        </aside>
      </div>
    </main>
  );
}
