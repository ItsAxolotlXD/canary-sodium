import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUp,
  AudioLines,
  Check,
  ChevronLeft,
  ChevronRight,
  ListFilter,
  Play,
  Plus,
  Search,
  SearchX,
  Smile,
  Square,
  SquarePen,
  Video,
  X,
} from "lucide-react";
import { FluentEmoji, FluentEmojiText } from "../components/FluentEmoji";
import {
  INITIAL_CONVERSATIONS,
  MESSAGE_EMOJIS,
  MESSAGE_PHOTOS,
  type ChatMessage,
  type Conversation,
  type MessagePhoto,
} from "../data/messages";
import "./MessagesApp.css";

type InboxFilter = "all" | "unread";
type MobilePane = "list" | "chat";
type PopoverName = "filter" | "compose" | "attach" | "emoji";

const AUDIO_WAVE = [8, 14, 21, 11, 17, 24, 14, 9, 19, 12, 7, 16, 22, 10, 8, 15, 19, 11, 7];
const RECORDING_BARS = Array.from({ length: 18 }, (_, index) => index);

const FALLBACK_GRADIENTS = [
  "linear-gradient(135deg, #ff9a55, #e2552b)",
  "linear-gradient(135deg, #58a6ff, #2952d9)",
  "linear-gradient(135deg, #57c98a, #157a4a)",
  "linear-gradient(135deg, #b184ff, #6b3bd1)",
  "linear-gradient(135deg, #ff93b2, #d64174)",
  "linear-gradient(135deg, #f5bd4f, #c27a12)",
] as const;

function cloneSeedConversations(): Conversation[] {
  return INITIAL_CONVERSATIONS.map((conversation) => ({
    ...conversation,
    messages: conversation.messages.map((message) => ({ ...message })),
  }));
}

function getInitials(name: string): string {
  const parts = name.replace(/&/g, " ").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0] ?? "";
  if (parts.length === 1) return first.slice(0, 2).toUpperCase();
  const last = parts[parts.length - 1] ?? "";
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}

function getFallbackGradient(name: string): string {
  let hash = 0;
  for (let index = 0; index < name.length; index += 1) {
    hash = (hash * 31 + name.charCodeAt(index)) % 9973;
  }
  return FALLBACK_GRADIENTS[hash % FALLBACK_GRADIENTS.length] ?? FALLBACK_GRADIENTS[0];
}

function formatDuration(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.round(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function formatSentTime(): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date());
  } catch {
    return "Now";
  }
}

const ConversationAvatar: React.FC<{
  conversation: Conversation;
  size?: "xs" | "sm" | "md" | "lg";
}> = ({ conversation, size = "md" }) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const avatarSrc = conversation.avatar;

  if (avatarSrc && failedSrc !== avatarSrc) {
    return (
      <img
        src={avatarSrc}
        alt=""
        draggable={false}
        className={`imsg-avatar imsg-avatar--${size}`}
        onError={() => setFailedSrc(avatarSrc)}
      />
    );
  }

  return (
    <span
      className={`imsg-avatar imsg-avatar--${size} imsg-avatar--fallback`}
      style={{ background: conversation.accent ?? getFallbackGradient(conversation.name) }}
      aria-hidden="true"
    >
      {getInitials(conversation.name)}
    </span>
  );
};

const MessageItem: React.FC<{
  message: ChatMessage;
  isRunStart: boolean;
  isRunEnd: boolean;
}> = ({ message, isRunStart, isRunEnd }) => {
  const outgoing = message.from === "me";
  const showReceipt = outgoing && isRunEnd && Boolean(message.status);
  const seconds = message.seconds ?? 0;

  return (
    <>
      <div
        className={`imsg-row ${outgoing ? "is-out" : "is-in"} ${
          isRunStart ? "is-run-start" : ""
        } ${isRunEnd ? "is-run-end" : ""} ${message.fresh ? "is-fresh" : ""}`}
        data-testid="message-row"
        data-from={message.from}
      >
        <div
          className={`imsg-bubble ${
            message.kind === "image" ? "is-image" : ""
          } ${message.kind === "audio" ? "is-audio" : ""}`}
        >
          {message.kind === "text" && (
            <span className="imsg-bubble-text">
              <FluentEmojiText>{message.text ?? ""}</FluentEmojiText>
            </span>
          )}
          {message.kind === "image" && message.image && (
            <img
              src={message.image}
              alt={message.imageAlt ?? "Shared photo"}
              loading="lazy"
              draggable={false}
            />
          )}
          {message.kind === "audio" && (
            <>
              <span className="imsg-audio-play" aria-hidden="true">
                <Play />
              </span>
              <span className="imsg-audio-wave" aria-hidden="true">
                {AUDIO_WAVE.map((height, index) => (
                  <i key={index} style={{ height: `${height}px` }} />
                ))}
              </span>
              <span className="imsg-audio-duration" aria-hidden="true">
                {formatDuration(seconds)}
              </span>
              <span className="sr-only">{`Audio message, ${formatDuration(seconds)}`}</span>
            </>
          )}
        </div>
      </div>
      {showReceipt && (
        <span className="imsg-receipt" data-testid="read-receipt">
          {message.status === "read" ? "Read" : "Delivered"}
        </span>
      )}
    </>
  );
};

export const MessagesApp: React.FC = () => {
  const [conversations, setConversations] = useState<Conversation[]>(cloneSeedConversations);
  const [selectedId, setSelectedId] = useState<string>(
    () => INITIAL_CONVERSATIONS[0]?.id ?? "orkun",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<InboxFilter>("all");
  const [mobilePane, setMobilePane] = useState<MobilePane>("list");
  const [activePopover, setActivePopover] = useState<PopoverName | null>(null);
  const [composeQuery, setComposeQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [attachment, setAttachment] = useState<MessagePhoto | null>(null);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const threadRef = useRef<HTMLDivElement>(null);
  const threadInnerRef = useRef<HTMLDivElement>(null);
  const stickToBottomRef = useRef(true);
  const timeoutsRef = useRef<number[]>([]);
  const noticeTimerRef = useRef<number | null>(null);
  const lastRenderedRef = useRef<{ id: string | null; count: number }>({
    id: null,
    count: 0,
  });

  const activeConversation = useMemo(
    () =>
      conversations.find((conversation) => conversation.id === selectedId) ??
      conversations[0] ??
      INITIAL_CONVERSATIONS[0]!,
    [conversations, selectedId],
  );
  const activeMessages = activeConversation.messages;
  const unreadCount = useMemo(
    () => conversations.filter((conversation) => conversation.unread).length,
    [conversations],
  );

  const filteredConversations = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return conversations.filter((conversation) => {
      if (filter === "unread" && !conversation.unread) return false;
      if (!query) return true;
      return (
        conversation.name.toLowerCase().includes(query) ||
        conversation.preview.toLowerCase().includes(query) ||
        conversation.messages.some((message) => message.text?.toLowerCase().includes(query))
      );
    });
  }, [conversations, filter, searchQuery]);

  const trimmedComposeQuery = composeQuery.trim();
  const composeMatches = useMemo(() => {
    const query = trimmedComposeQuery.toLowerCase();
    if (!query) return conversations.slice(0, 6);
    return conversations.filter((conversation) => conversation.name.toLowerCase().includes(query));
  }, [conversations, trimmedComposeQuery]);
  const canCreateConversation =
    trimmedComposeQuery.length > 0 &&
    !conversations.some(
      (conversation) =>
        conversation.name.trim().toLowerCase() === trimmedComposeQuery.toLowerCase(),
    );
  const canSend = draft.trim().length > 0 || attachment !== null;

  const focusComposer = useCallback(() => {
    if (typeof window === "undefined") return;
    if (typeof window.requestAnimationFrame !== "function") {
      inputRef.current?.focus();
      return;
    }
    window.requestAnimationFrame(() => inputRef.current?.focus());
  }, []);

  const scheduleReadReceipt = useCallback((conversationId: string, messageId: string) => {
    if (typeof window === "undefined") return;
    const timeoutId = window.setTimeout(() => {
      setConversations((previous) =>
        previous.map((conversation) =>
          conversation.id === conversationId
            ? {
                ...conversation,
                messages: conversation.messages.map((message) =>
                  message.id === messageId && message.status !== "read"
                    ? { ...message, status: "read" }
                    : message,
                ),
              }
            : conversation,
        ),
      );
    }, 1400);
    timeoutsRef.current.push(timeoutId);
  }, []);

  const cancelRecording = useCallback(() => {
    setRecording(false);
    setRecordSeconds(0);
  }, []);

  const selectConversation = useCallback(
    (conversationId: string) => {
      stickToBottomRef.current = true;
      setSelectedId(conversationId);
      setMobilePane("chat");
      setActivePopover(null);
      setComposeQuery("");
      setDraft("");
      setAttachment(null);
      setRecording(false);
      setRecordSeconds(0);
      setConversations((previous) =>
        previous.map((conversation) =>
          conversation.id === conversationId && conversation.unread
            ? { ...conversation, unread: false }
            : conversation,
        ),
      );
      focusComposer();
    },
    [focusComposer],
  );

  const createConversation = useCallback(
    (rawName: string) => {
      const name = rawName.trim().replace(/\s+/g, " ").slice(0, 48);
      if (!name) return;

      const existing = conversations.find(
        (conversation) => conversation.name.toLowerCase() === name.toLowerCase(),
      );
      if (existing) {
        setFilter("all");
        setSearchQuery("");
        selectConversation(existing.id);
        return;
      }

      const slug = name
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
      const baseId = `chat-${slug || "new"}`;
      let id = baseId;
      let suffix = 2;
      while (conversations.some((conversation) => conversation.id === id)) {
        id = `${baseId}-${suffix}`;
        suffix += 1;
      }

      const newConversation: Conversation = {
        id,
        name,
        preview: "New conversation",
        timestamp: formatSentTime(),
        messages: [],
      };

      stickToBottomRef.current = true;
      setConversations((previous) => [newConversation, ...previous]);
      setFilter("all");
      setSearchQuery("");
      setSelectedId(id);
      setMobilePane("chat");
      setActivePopover(null);
      setComposeQuery("");
      setDraft("");
      setAttachment(null);
      setRecording(false);
      setRecordSeconds(0);
      focusComposer();
    },
    [conversations, focusComposer, selectConversation],
  );

  const togglePopover = useCallback((name: PopoverName) => {
    setActivePopover((previous) => (previous === name ? null : name));
    if (name !== "compose") setComposeQuery("");
  }, []);

  const showNotice = useCallback((message: string) => {
    setNotice(message);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => setNotice(null), 2400);
  }, []);

  const sendMessage = useCallback(() => {
    if (recording) return;
    const text = draft.trim();
    const photo = attachment;
    if (!text && !photo) return;

    const stamp = Date.now();
    const outgoing: ChatMessage[] = [];
    if (photo) {
      outgoing.push({
        id: `local-${stamp}-photo`,
        from: "me",
        kind: "image",
        image: photo.src,
        imageAlt: photo.alt,
        fresh: true,
      });
    }
    if (text) {
      outgoing.push({
        id: `local-${stamp}-text`,
        from: "me",
        kind: "text",
        text,
        fresh: true,
      });
    }

    const lastMessage = outgoing[outgoing.length - 1];
    if (!lastMessage) return;
    lastMessage.status = "delivered";

    const preview = text || (photo ? "Photo" : "Message");
    const timestamp = formatSentTime();

    stickToBottomRef.current = true;
    setConversations((previous) =>
      previous.map((conversation) =>
        conversation.id === selectedId
          ? {
              ...conversation,
              preview,
              timestamp,
              messages: [...conversation.messages, ...outgoing],
            }
          : conversation,
      ),
    );
    setDraft("");
    setAttachment(null);
    setActivePopover(null);
    scheduleReadReceipt(selectedId, lastMessage.id);
    focusComposer();
  }, [attachment, draft, focusComposer, recording, scheduleReadReceipt, selectedId]);

  const startRecording = useCallback(() => {
    setActivePopover(null);
    setDraft("");
    setAttachment(null);
    setRecordSeconds(0);
    setRecording(true);
  }, []);

  const finishRecording = useCallback(() => {
    if (!recording) return;
    const seconds = Math.max(1, recordSeconds);
    const message: ChatMessage = {
      id: `local-${Date.now()}-audio`,
      from: "me",
      kind: "audio",
      seconds,
      status: "delivered",
      fresh: true,
    };
    stickToBottomRef.current = true;
    setConversations((previous) =>
      previous.map((conversation) =>
        conversation.id === selectedId
          ? {
              ...conversation,
              preview: "Audio message",
              timestamp: formatSentTime(),
              messages: [...conversation.messages, message],
            }
          : conversation,
      ),
    );
    setRecording(false);
    setRecordSeconds(0);
    scheduleReadReceipt(selectedId, message.id);
    focusComposer();
  }, [focusComposer, recordSeconds, recording, scheduleReadReceipt, selectedId]);

  const insertEmoji = useCallback(
    (emoji: string) => {
      setDraft((previous) => `${previous}${emoji}`);
      focusComposer();
    },
    [focusComposer],
  );

  const chooseAttachment = useCallback(
    (photo: MessagePhoto) => {
      setAttachment(photo);
      setActivePopover(null);
      setRecording(false);
      focusComposer();
    },
    [focusComposer],
  );

  const handleComposerKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter" || event.shiftKey) return;
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    sendMessage();
  };

  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    const firstMatch = filteredConversations[0];
    if (firstMatch) {
      event.preventDefault();
      selectConversation(firstMatch.id);
    }
  };

  const handleComposeKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    const firstMatch = composeMatches[0];
    if (firstMatch) {
      selectConversation(firstMatch.id);
    } else if (canCreateConversation) {
      createConversation(trimmedComposeQuery);
    }
  };

  useEffect(() => {
    if (!recording) return;
    const intervalId = window.setInterval(() => {
      setRecordSeconds((seconds) => seconds + 1);
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [recording]);

  useEffect(() => {
    const previous = lastRenderedRef.current;
    const isSameConversation = previous.id === selectedId;
    const hasNewMessage = isSameConversation && activeMessages.length > previous.count;
    lastRenderedRef.current = { id: selectedId, count: activeMessages.length };
    stickToBottomRef.current = true;

    const pinToBottom = (smooth: boolean) => {
      const thread = threadRef.current;
      if (!thread || !stickToBottomRef.current) return;
      if (smooth && typeof thread.scrollTo === "function") {
        thread.scrollTo({ top: thread.scrollHeight, behavior: "smooth" });
      } else {
        thread.scrollTop = thread.scrollHeight;
      }
    };

    pinToBottom(hasNewMessage);
    if (hasNewMessage || typeof window.requestAnimationFrame !== "function") return;

    let secondFrame = 0;
    const firstFrame = window.requestAnimationFrame(() => {
      pinToBottom(false);
      secondFrame = window.requestAnimationFrame(() => pinToBottom(false));
    });
    return () => {
      window.cancelAnimationFrame(firstFrame);
      window.cancelAnimationFrame(secondFrame);
    };
  }, [activeMessages.length, selectedId]);

  useEffect(() => {
    const thread = threadRef.current;
    const inner = threadInnerRef.current;
    if (!thread || !inner || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(() => {
      if (stickToBottomRef.current) {
        thread.scrollTop = thread.scrollHeight;
      }
    });
    observer.observe(inner);
    observer.observe(thread);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (activePopover === null && !recording) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest("[data-imsg-popover], [data-imsg-popover-trigger]")) return;
      setActivePopover(null);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (activePopover !== null) {
        setActivePopover(null);
        return;
      }
      if (recording) {
        setRecording(false);
        setRecordSeconds(0);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [activePopover, recording]);

  useEffect(
    () => () => {
      timeoutsRef.current.forEach((timeoutId) => window.clearTimeout(timeoutId));
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    },
    [],
  );

  const showCaughtUp = filter === "unread" && searchQuery.trim().length === 0;
  const queryLabel = searchQuery.trim();

  return (
    <div
      className="imsg-app"
      data-pane={mobilePane}
      data-testid="messages-app"
      data-active-conversation={activeConversation.id}
    >
      <aside className="imsg-sidebar" aria-label="Conversations">
        <div className="imsg-sidebar-top">
          <button
            type="button"
            className="imsg-icon-btn"
            aria-label="New message"
            title="New message"
            aria-haspopup="dialog"
            aria-expanded={activePopover === "compose"}
            onClick={() => togglePopover("compose")}
            data-imsg-popover-trigger
            data-testid="new-message-button"
          >
            <SquarePen className="imsg-icon-svg" aria-hidden="true" />
          </button>

          <div className="imsg-popover-anchor">
            <button
              type="button"
              className="imsg-icon-btn"
              aria-label={
                unreadCount > 0
                  ? `Filter conversations, ${unreadCount} unread`
                  : "Filter conversations"
              }
              title="Filter conversations"
              aria-haspopup="menu"
              aria-expanded={activePopover === "filter"}
              onClick={() => togglePopover("filter")}
              data-imsg-popover-trigger
              data-testid="filter-button"
            >
              <ListFilter className="imsg-icon-svg" aria-hidden="true" />
            </button>

            {activePopover === "filter" && (
              <div
                className="imsg-popover imsg-filter-menu"
                role="menu"
                aria-label="Conversation filter"
                data-imsg-popover
              >
                {(["all", "unread"] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    role="menuitemradio"
                    aria-checked={filter === option}
                    className="imsg-filter-item"
                    onClick={() => {
                      setFilter(option);
                      setActivePopover(null);
                    }}
                    data-testid={`filter-${option}`}
                  >
                    <span>
                      {option === "all"
                        ? "All Messages"
                        : unreadCount > 0
                          ? `Unread (${unreadCount})`
                          : "Unread"}
                    </span>
                    {filter === option && <Check aria-hidden="true" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="imsg-search-wrap">
          <label className="imsg-search">
            <Search className="imsg-search-icon" aria-hidden="true" />
            <span className="sr-only">Search conversations</span>
            <input
              type="text"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search"
              autoComplete="off"
              spellCheck={false}
              data-testid="conversation-search"
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                className="imsg-search-clear"
                aria-label="Clear search"
                onClick={() => setSearchQuery("")}
              >
                <X aria-hidden="true" />
              </button>
            )}
          </label>
        </div>

        {activePopover === "compose" && (
          <div
            className="imsg-popover imsg-compose-panel"
            role="dialog"
            aria-label="New message"
            data-imsg-popover
          >
            <div className="imsg-compose-head">
              <button
                type="button"
                className="imsg-text-btn"
                onClick={() => {
                  setActivePopover(null);
                  setComposeQuery("");
                }}
              >
                Cancel
              </button>
              <span className="imsg-compose-title">New Message</span>
              <span className="imsg-compose-spacer" aria-hidden="true" />
            </div>
            <label className="imsg-compose-to">
              <span>To:</span>
              <input
                type="text"
                value={composeQuery}
                onChange={(event) => setComposeQuery(event.target.value)}
                onKeyDown={handleComposeKeyDown}
                placeholder="Name or number"
                aria-label="Recipient"
                autoFocus
                autoComplete="off"
                spellCheck={false}
                data-testid="compose-input"
              />
            </label>
            <div
              className="imsg-compose-results imsg-scroll"
              role="group"
              aria-label="Suggested contacts"
            >
              {composeMatches.map((conversation) => (
                <button
                  key={conversation.id}
                  type="button"
                  className="imsg-compose-option"
                  onClick={() => {
                    setFilter("all");
                    setSearchQuery("");
                    selectConversation(conversation.id);
                  }}
                >
                  <ConversationAvatar conversation={conversation} size="sm" />
                  <span className="imsg-compose-option-copy">
                    <span className="imsg-compose-option-name">{conversation.name}</span>
                    <span className="imsg-compose-option-note">
                      <FluentEmojiText>{conversation.preview}</FluentEmojiText>
                    </span>
                  </span>
                </button>
              ))}
              {canCreateConversation && (
                <button
                  type="button"
                  className="imsg-compose-option is-new"
                  onClick={() => createConversation(trimmedComposeQuery)}
                  data-testid="start-new-conversation"
                >
                  <span
                    className="imsg-avatar imsg-avatar--sm imsg-avatar--fallback"
                    aria-hidden="true"
                  >
                    <Plus className="imsg-icon-svg" />
                  </span>
                  <span className="imsg-compose-option-copy">
                    <span className="imsg-compose-option-name">New conversation</span>
                    <span className="imsg-compose-option-note">
                      {`Start chatting with “${trimmedComposeQuery}”`}
                    </span>
                  </span>
                </button>
              )}
            </div>
          </div>
        )}

        <nav className="imsg-conv-list imsg-scroll" aria-label="Conversations">
          {filteredConversations.map((conversation) => {
            const isSelected = conversation.id === activeConversation.id;
            return (
              <button
                key={conversation.id}
                type="button"
                aria-current={isSelected ? "true" : undefined}
                className="imsg-conv"
                onClick={() => selectConversation(conversation.id)}
                data-testid={`conversation-${conversation.id}`}
              >
                <ConversationAvatar conversation={conversation} size="md" />
                <span className="imsg-conv-body">
                  <span className="imsg-conv-top">
                    <span className="imsg-conv-name">{conversation.name}</span>
                    <span className="imsg-conv-time">{conversation.timestamp}</span>
                  </span>
                  <span className="imsg-conv-preview">
                    <FluentEmojiText>{conversation.preview}</FluentEmojiText>
                  </span>
                </span>
                {conversation.unread && (
                  <>
                    <span className="imsg-unread-dot" aria-hidden="true" />
                    <span className="sr-only">Unread</span>
                  </>
                )}
              </button>
            );
          })}

          {filteredConversations.length === 0 && (
            <div className="imsg-list-empty" role="status">
              {showCaughtUp ? <Check aria-hidden="true" /> : <SearchX aria-hidden="true" />}
              <p className="imsg-list-empty-title">
                {showCaughtUp ? "You're all caught up" : `No results for “${queryLabel}”`}
              </p>
              <p className="imsg-list-empty-copy">
                {showCaughtUp
                  ? "New unread conversations will show up here."
                  : "Try a name, a word from a message, or clear the search."}
              </p>
              <button
                type="button"
                className="imsg-text-btn"
                onClick={() => {
                  if (showCaughtUp) {
                    setFilter("all");
                  } else {
                    setSearchQuery("");
                  }
                }}
              >
                {showCaughtUp ? "Show all messages" : "Clear search"}
              </button>
            </div>
          )}
        </nav>
      </aside>

      <section className="imsg-main" aria-label={`Conversation with ${activeConversation.name}`}>
        <header className="imsg-chat-header">
          <div className="imsg-header-side">
            <button
              type="button"
              className="imsg-icon-btn imsg-back-btn"
              aria-label="Back to conversations"
              title="Back"
              onClick={() => {
                setMobilePane("list");
                setActivePopover(null);
                cancelRecording();
              }}
            >
              <ChevronLeft className="imsg-icon-svg" aria-hidden="true" />
            </button>
          </div>

          <div className="imsg-contact-pill">
            <ConversationAvatar conversation={activeConversation} size="xs" />
            <span className="imsg-contact-name">{activeConversation.name}</span>
            <ChevronRight className="imsg-contact-chevron" aria-hidden="true" />
          </div>

          <div className="imsg-header-side">
            <button
              type="button"
              className="imsg-icon-btn"
              aria-label={`Video call ${activeConversation.name}`}
              title="Video call"
              onClick={() => showNotice("Video calling isn't available in this preview.")}
            >
              <Video className="imsg-icon-svg" aria-hidden="true" />
            </button>
          </div>
        </header>

        <div
          ref={threadRef}
          className="imsg-thread imsg-scroll"
          role="log"
          aria-live="polite"
          aria-relevant="additions text"
          aria-label={`Messages with ${activeConversation.name}`}
          onScroll={() => {
            const thread = threadRef.current;
            if (!thread) return;
            stickToBottomRef.current =
              thread.scrollHeight - thread.scrollTop - thread.clientHeight < 56;
          }}
          data-testid="messages-thread"
        >
          <div ref={threadInnerRef} className="imsg-thread-inner">
            {activeMessages.length === 0 ? (
              <div className="imsg-thread-empty">
                <ConversationAvatar conversation={activeConversation} size="lg" />
                <h2>{`Say hi to ${activeConversation.name}`}</h2>
                <p>Send a message to start the conversation.</p>
              </div>
            ) : (
              activeMessages.map((message, index) => {
                const previous = activeMessages[index - 1];
                const next = activeMessages[index + 1];
                return (
                  <MessageItem
                    key={message.id}
                    message={message}
                    isRunStart={!previous || previous.from !== message.from}
                    isRunEnd={!next || next.from !== message.from}
                  />
                );
              })
            )}
          </div>
        </div>

        <footer className="imsg-composer-wrap">
          {attachment && !recording && (
            <div className="imsg-attachment-preview" data-testid="attachment-preview">
              <img src={attachment.src} alt="" draggable={false} />
              <span className="imsg-attachment-copy">
                <strong>Ready to send</strong>
                <span>{attachment.label}</span>
              </span>
              <button
                type="button"
                className="imsg-icon-btn"
                aria-label="Remove photo attachment"
                onClick={() => setAttachment(null)}
              >
                <X className="imsg-icon-svg" aria-hidden="true" />
              </button>
            </div>
          )}

          <div className="imsg-composer">
            <div className="imsg-popover-anchor">
              <button
                type="button"
                className="imsg-icon-btn"
                aria-label="Add photo"
                title="Add photo"
                aria-haspopup="dialog"
                aria-expanded={activePopover === "attach"}
                onClick={() => togglePopover("attach")}
                disabled={recording}
                data-imsg-popover-trigger
                data-testid="attach-button"
              >
                <Plus className="imsg-icon-svg" aria-hidden="true" />
              </button>

              {activePopover === "attach" && (
                <div
                  className="imsg-popover imsg-attach-panel"
                  role="dialog"
                  aria-label="Choose a photo"
                  data-imsg-popover
                >
                  <p className="imsg-panel-title">Photos</p>
                  <div className="imsg-attach-grid">
                    {MESSAGE_PHOTOS.map((photo) => (
                      <button
                        key={photo.id}
                        type="button"
                        className="imsg-attach-option"
                        aria-label={`Attach ${photo.label}`}
                        onClick={() => chooseAttachment(photo)}
                        data-testid={`attach-${photo.id}`}
                      >
                        <img src={photo.src} alt="" draggable={false} />
                        <span>{photo.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className={`imsg-composer-field ${recording ? "is-recording" : ""}`}>
              {recording ? (
                <div className="imsg-recording" role="status" aria-live="polite">
                  <span className="imsg-recording-dot" aria-hidden="true" />
                  <span className="imsg-recording-label">
                    {`Recording… ${formatDuration(recordSeconds)}`}
                  </span>
                  <span className="imsg-recording-bars" aria-hidden="true">
                    {RECORDING_BARS.map((index) => (
                      <i key={index} />
                    ))}
                  </span>
                  <button type="button" className="imsg-recording-cancel" onClick={cancelRecording}>
                    Cancel
                  </button>
                </div>
              ) : (
                <>
                  <input
                    ref={inputRef}
                    type="text"
                    className="imsg-composer-input"
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={handleComposerKeyDown}
                    placeholder="Message"
                    aria-label={`Message ${activeConversation.name}`}
                    autoComplete="off"
                    data-testid="message-input"
                  />
                  {!canSend && (
                    <button
                      type="button"
                      className="imsg-inline-audio-btn"
                      aria-label="Record audio message"
                      title="Record audio"
                      onClick={startRecording}
                      data-testid="record-button"
                    >
                      <AudioLines aria-hidden="true" />
                    </button>
                  )}
                </>
              )}
            </div>

            <div className="imsg-popover-anchor">
              <button
                type="button"
                className="imsg-icon-btn"
                aria-label="Insert emoji"
                title="Emoji"
                aria-haspopup="dialog"
                aria-expanded={activePopover === "emoji"}
                onClick={() => togglePopover("emoji")}
                disabled={recording}
                data-imsg-popover-trigger
                data-testid="emoji-button"
              >
                <Smile className="imsg-icon-svg" aria-hidden="true" />
              </button>

              {activePopover === "emoji" && (
                <div
                  className="imsg-popover imsg-emoji-panel"
                  role="dialog"
                  aria-label="Emoji picker"
                  data-imsg-popover
                >
                  <p className="imsg-panel-title">Emoji</p>
                  <div className="imsg-emoji-grid">
                    {MESSAGE_EMOJIS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        className="imsg-emoji-cell"
                        aria-label={`Insert ${emoji}`}
                        onClick={() => insertEmoji(emoji)}
                      >
                        <FluentEmoji emoji={emoji} isDecorative className="imsg-emoji-art" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {recording ? (
              <button
                type="button"
                className="imsg-send-btn"
                aria-label="Stop and send audio message"
                title="Send audio message"
                onClick={finishRecording}
                data-testid="send-audio-button"
              >
                <Square className="imsg-icon-svg" aria-hidden="true" />
              </button>
            ) : canSend ? (
              <button
                type="button"
                className="imsg-send-btn"
                aria-label="Send message"
                title="Send"
                onClick={sendMessage}
                data-testid="send-button"
              >
                <ArrowUp className="imsg-icon-svg" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </footer>
      </section>

      {notice && (
        <div className="imsg-toast" role="status" aria-live="polite">
          {notice}
        </div>
      )}
    </div>
  );
};
