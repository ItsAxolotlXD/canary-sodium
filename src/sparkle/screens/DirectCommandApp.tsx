import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Check,
  Copy,
  CornerDownLeft,
  History,
  Menu,
  Plus,
  Sliders,
  Terminal,
  Trash2,
  X,
} from "lucide-react";
import { useSettings, type SystemSettings } from "../hooks/useSettings";
import { WindowTitleBarPortalContext } from "../components/WindowFrame";
import { Fluent3DDirectCommandIcon } from "../components/Fluent3DIcons";
import { getViveFeatures } from "../utils/viveFeatures";
import {
  DIRECT_COMMAND_SUGGESTIONS,
  executeDirectCommand,
  type DirectCommandEntry,
} from "../utils/directCommandEngine";
import { showAppToast } from "../utils/toast";

interface DirectCommandAppProps {
  navigate?: (path: string, state?: unknown) => void;
  isRecoveryMode?: boolean;
  autoFocusInput?: boolean;
}

interface ConsoleTabSession {
  id: string;
  title: string;
  entries: DirectCommandEntry[];
  history: string[];
}

type SidebarSection = "console" | "commands" | "history" | "vivetool";

function createWelcomeEntry(isRecoveryMode?: boolean): DirectCommandEntry {
  return {
    id: `welcome-${Date.now()}`,
    lines: isRecoveryMode
      ? [
          { text: "Sodium Direct Command [Recovery Console · Version 27M1]", tone: "accent" },
          {
            text: "Sodium Desktop Shell (element.exe) is not responding or has been terminated.",
            tone: "error",
          },
          {
            text: "Type /task-run element.exe and press Enter to restore the desktop shell.",
            tone: "muted",
            prefillCommand: "/task-run element.exe",
          },
        ]
      : [
          { text: "Sodium Direct Command [Version 26348.Milestone 1]", tone: "accent" },
          {
            text: "Type /help for available commands, or /task-run element.exe to manage the desktop shell.",
            tone: "muted",
          },
        ],
  };
}

export const DirectCommandApp: React.FC<DirectCommandAppProps> = ({
  navigate,
  isRecoveryMode = false,
  autoFocusInput = true,
}) => {
  const { settings, updateSetting } = useSettings();
  const isDark = settings.theme !== "light";
  const { isInsideWindowFrame } = useContext(WindowTitleBarPortalContext);

  const [sidebarSection, setSidebarSection] = useState<SidebarSection>("console");
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(isRecoveryMode);

  const [sessions, setSessions] = useState<ConsoleTabSession[]>(() => [
    {
      id: "dc-tab-1",
      title: isRecoveryMode ? "Recovery Shell" : "C:\\Sodium",
      entries: [createWelcomeEntry(isRecoveryMode)],
      history: [],
    },
  ]);
  const [activeSessionId, setActiveSessionId] = useState<string>("dc-tab-1");
  const [inputValue, setInputValue] = useState("");
  const [historyIdx, setHistoryIdx] = useState(-1);
  const [copiedId, setCopiedId] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const outputEndRef = useRef<HTMLDivElement>(null);

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) || sessions[0],
    [sessions, activeSessionId],
  );

  useEffect(() => {
    if (!autoFocusInput || sidebarSection !== "console") return;
    const t = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 60);
    return () => window.clearTimeout(t);
  }, [autoFocusInput, activeSessionId, sidebarSection]);

  useEffect(() => {
    outputEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [activeSession?.entries.length]);

  const matchingSuggestions = useMemo(() => {
    const q = inputValue.trim().toLowerCase();
    if (!q || !q.startsWith("/")) return [];
    const tokens = q.split(/\s+/);
    return DIRECT_COMMAND_SUGGESTIONS.filter((s) =>
      tokens.every((tok) => s.syntax.toLowerCase().includes(tok)),
    ).slice(0, 6);
  }, [inputValue]);

  const runCommand = (rawCommand: string) => {
    const trimmed = rawCommand.trim();
    if (!trimmed) return;

    setInputValue("");
    setHistoryIdx(-1);

    const result = executeDirectCommand(trimmed, {
      settings,
      updateSetting,
      onLaunchRoute: (route) => {
        if (!isRecoveryMode) {
          navigate?.(route);
        }
      },
    });

    setSessions((prev) =>
      prev.map((sess) => {
        if (sess.id !== activeSession.id) return sess;
        const nextHistory = [trimmed, ...sess.history.filter((c) => c !== trimmed)].slice(0, 50);
        if (result.clear) {
          return { ...sess, entries: [], history: nextHistory };
        }
        return {
          ...sess,
          history: nextHistory,
          entries: [
            ...sess.entries,
            {
              id: `cmd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              command: trimmed,
              lines: result.lines,
            },
          ],
        };
      }),
    );

    if (sidebarSection !== "console") {
      setSidebarSection("console");
    }
  };

  const handleAddTab = () => {
    const nextNum = sessions.length + 1;
    const id = `dc-tab-${Date.now()}`;
    setSessions((prev) => [
      ...prev,
      {
        id,
        title: `Session ${nextNum}`,
        entries: [createWelcomeEntry(isRecoveryMode)],
        history: [],
      },
    ]);
    setActiveSessionId(id);
    setSidebarSection("console");
  };

  const handleCloseTab = (id: string) => {
    if (sessions.length <= 1) return;
    const next = sessions.filter((s) => s.id !== id);
    setSessions(next);
    if (activeSessionId === id) {
      setActiveSessionId(next[next.length - 1].id);
    }
  };

  const handleCopyTranscript = async () => {
    const text = activeSession.entries
      .map((e) => {
        const header = e.command ? `C:\\Sodium> ${e.command}\n` : "";
        const body = e.lines.map((l) => l.text).join("\n");
        return `${header}${body}`;
      })
      .join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 1400);
      showAppToast("Copied console output", { appName: "Direct Command" });
    } catch {
      showAppToast("Unable to access clipboard", { appName: "Direct Command" });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Tab") {
      if (matchingSuggestions.length > 0) {
        e.preventDefault();
        setInputValue(matchingSuggestions[0].insertText);
      }
      return;
    }
    if (e.key === "ArrowUp") {
      if (activeSession.history.length > 0) {
        e.preventDefault();
        const nextIdx = Math.min(historyIdx + 1, activeSession.history.length - 1);
        setHistoryIdx(nextIdx);
        setInputValue(activeSession.history[nextIdx]);
      }
      return;
    }
    if (e.key === "ArrowDown") {
      if (historyIdx > 0) {
        e.preventDefault();
        const nextIdx = historyIdx - 1;
        setHistoryIdx(nextIdx);
        setInputValue(activeSession.history[nextIdx]);
      } else if (historyIdx === 0) {
        e.preventDefault();
        setHistoryIdx(-1);
        setInputValue("");
      }
    }
  };

  const navItems: Array<{ id: SidebarSection; label: string; icon: React.ReactNode }> = [
    { id: "console", label: "Command Prompt", icon: <Terminal className="w-[15px] h-[15px]" /> },
    { id: "commands", label: "Commands", icon: <BookOpen className="w-[15px] h-[15px]" /> },
    { id: "history", label: "History", icon: <History className="w-[15px] h-[15px]" /> },
    { id: "vivetool", label: "ViVe Features", icon: <Sliders className="w-[15px] h-[15px]" /> },
  ];

  const viveFeatures = getViveFeatures();

  return (
    <div
      data-direct-command-app="true"
      className={`${isDark ? "dark" : ""} w-full h-full flex flex-col overflow-hidden select-none bg-transparent text-[#18181b] dark:text-[#f4f4f5]`}
      style={{
        fontFamily: "'Segoe UI Variable Text', 'Segoe UI', 'Be Vietnam Pro', system-ui, sans-serif",
      }}
    >
      {/* Standalone Title Bar fallback when rendered outside WindowFrame */}
      {!isInsideWindowFrame && !isRecoveryMode && (
        <div
          style={{
            backdropFilter: "blur(36px) saturate(160%)",
            WebkitBackdropFilter: "blur(36px) saturate(160%)",
          }}
          className="h-10 px-3 flex items-center justify-between border-b border-black/[0.08] dark:border-white/[0.08] bg-white/75 dark:bg-[#1e2025]/84 shrink-0"
        >
          <div className="flex items-center gap-2.5">
            <Fluent3DDirectCommandIcon className="w-4 h-4" />
            <span className="text-[12.5px] font-medium">Direct Command</span>
          </div>
          <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
            C:\Sodium
          </span>
        </div>
      )}

      {/* WinUI 3 Split Layout */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* WinUI 3 Translucent NavigationView Sidebar */}
        <aside
          style={{
            width: isSidebarCollapsed ? "50px" : "204px",
            backdropFilter: "blur(36px) saturate(165%)",
            WebkitBackdropFilter: "blur(36px) saturate(165%)",
          }}
          className="shrink-0 h-full flex flex-col justify-between bg-[#eef0f3]/68 dark:bg-[#1d1f24]/75 transition-[width] duration-200"
        >
          <div className="p-1.5 space-y-0.5 overflow-y-auto sidebar-scroller">
            <button
              type="button"
              onClick={() => setIsSidebarCollapsed((v) => !v)}
              title="Toggle navigation"
              aria-label="Toggle navigation"
              className="w-9 h-8 mb-1 rounded-[5px] flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-none bg-transparent"
            >
              <Menu className="w-4 h-4" />
            </button>

            {navItems.map((item) => {
              const isActive = sidebarSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSidebarSection(item.id)}
                  title={item.label}
                  className={`relative w-full h-[36px] px-2.5 rounded-[5px] flex items-center gap-2.5 text-[12.5px] transition-colors cursor-pointer border-none text-left ${
                    isActive
                      ? "bg-black/[0.06] dark:bg-white/[0.08] font-medium text-[#111827] dark:text-white"
                      : "bg-transparent hover:bg-black/[0.04] dark:hover:bg-white/[0.05] text-[#3f3f46] dark:text-[#d4d4d8]"
                  }`}
                >
                  {isActive && (
                    <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-[#0078d4] dark:bg-[#60cdff]" />
                  )}
                  <span className="shrink-0 flex items-center justify-center">{item.icon}</span>
                  {!isSidebarCollapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>

          {!isSidebarCollapsed && (
            <div className="p-2 border-t border-black/[0.06] dark:border-white/[0.07]">
              <button
                type="button"
                onClick={() => runCommand("/task-run element.exe")}
                className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2 text-[11.5px] font-medium text-[#005fb8] dark:text-[#60cdff] bg-[#0078d4]/10 dark:bg-[#60cdff]/10 hover:bg-[#0078d4]/16 dark:hover:bg-[#60cdff]/18 transition-colors cursor-pointer border-none text-left"
              >
                <Terminal className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Run element.exe</span>
              </button>
            </div>
          )}
        </aside>

        {/* Main WinUI 3 Blurred Workspace */}
        <div
          style={{
            backdropFilter: "blur(34px) saturate(155%)",
            WebkitBackdropFilter: "blur(34px) saturate(155%)",
          }}
          className="flex-1 min-w-0 h-full flex flex-col rounded-tl-[8px] border-t border-l border-black/[0.07] dark:border-white/[0.08] bg-white/78 dark:bg-[#191b20]/82 overflow-hidden"
        >
          {/* WinUI 3 Terminal Tab Strip */}
          <div className="h-[40px] px-3 flex items-center justify-between gap-2 border-b border-black/[0.07] dark:border-white/[0.07] bg-black/[0.025] dark:bg-black/25 shrink-0">
            <div className="flex items-center gap-1 min-w-0 overflow-x-auto sidebar-scroller">
              {sessions.map((sess) => {
                const isActive = sess.id === activeSession.id && sidebarSection === "console";
                return (
                  <div
                    key={sess.id}
                    className={`group h-[28px] px-2.5 rounded-[5px] flex items-center gap-2 text-[12px] transition-colors cursor-pointer shrink-0 ${
                      isActive
                        ? "bg-white dark:bg-[#272a31] text-[#111827] dark:text-white shadow-xs border border-black/[0.06] dark:border-white/[0.08]"
                        : "text-neutral-600 dark:text-neutral-400 hover:bg-black/[0.05] dark:hover:bg-white/[0.06]"
                    }`}
                    onClick={() => {
                      setActiveSessionId(sess.id);
                      setSidebarSection("console");
                    }}
                  >
                    <Terminal className="w-3.5 h-3.5 text-[#0078d4] dark:text-[#60cdff] shrink-0" />
                    <span className="truncate max-w-[130px]">{sess.title}</span>
                    {sessions.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCloseTab(sess.id);
                        }}
                        aria-label={`Close ${sess.title}`}
                        className="w-4 h-4 rounded-[3px] flex items-center justify-center opacity-60 hover:opacity-100 hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer border-none bg-transparent"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
              <button
                type="button"
                onClick={handleAddTab}
                title="New command tab"
                aria-label="New command tab"
                className="w-7 h-7 rounded-[5px] flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer border-none bg-transparent shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleCopyTranscript}
                className="h-7 px-2.5 rounded-[5px] flex items-center gap-1.5 text-[11.5px] text-neutral-600 dark:text-neutral-300 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-none bg-transparent"
              >
                {copiedId ? (
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedId ? "Copied" : "Copy"}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setSessions((prev) =>
                    prev.map((s) => (s.id === activeSession.id ? { ...s, entries: [] } : s)),
                  )
                }
                className="h-7 px-2.5 rounded-[5px] flex items-center gap-1.5 text-[11.5px] text-neutral-600 dark:text-neutral-300 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-none bg-transparent"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            </div>
          </div>

          {sidebarSection === "console" && (
            <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
              {/* Output Area */}
              <div
                onClick={() => inputRef.current?.focus()}
                className="flex-1 min-h-0 overflow-y-auto px-5 py-4 font-mono text-[12.5px] leading-[1.6] space-y-3 select-text"
              >
                {activeSession.entries.length === 0 ? (
                  <div className="text-neutral-500 dark:text-neutral-400 italic">
                    Console cleared. Type /help to list available commands.
                  </div>
                ) : (
                  activeSession.entries.map((entry) => (
                    <div key={entry.id} className="space-y-0.5">
                      {entry.command && (
                        <div className="flex items-start gap-2 font-semibold">
                          <span className="text-[#005fb8] dark:text-[#60cdff] shrink-0">
                            C:\Sodium&gt;
                          </span>
                          <span className="break-all">{entry.command}</span>
                        </div>
                      )}
                      {entry.lines.map((line, idx) => {
                        const toneCls =
                          line.tone === "error"
                            ? "text-[#c42b1c] dark:text-[#ff7b89]"
                            : line.tone === "success"
                              ? "text-[#0f7b0f] dark:text-[#6ccb5f]"
                              : line.tone === "accent"
                                ? "text-[#005fb8] dark:text-[#60cdff] font-semibold"
                                : line.tone === "muted"
                                  ? "text-neutral-500 dark:text-neutral-400"
                                  : "text-[#1f2937] dark:text-[#e4e4e7]";

                        if (line.prefillCommand) {
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setInputValue(line.prefillCommand!);
                                inputRef.current?.focus();
                              }}
                              className={`block w-full text-left whitespace-pre-wrap break-words rounded-[4px] px-1.5 -mx-1.5 py-0.5 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-none bg-transparent font-mono ${toneCls}`}
                            >
                              {line.text}
                            </button>
                          );
                        }
                        return (
                          <div key={idx} className={`whitespace-pre-wrap break-words ${toneCls}`}>
                            {line.text}
                          </div>
                        );
                      })}
                    </div>
                  ))
                )}
                <div ref={outputEndRef} />
              </div>

              {/* Autocomplete Suggestions */}
              {matchingSuggestions.length > 0 && (
                <div className="px-4 py-1.5 border-t border-black/[0.06] dark:border-white/[0.07] bg-black/[0.02] dark:bg-black/20 space-y-0.5 shrink-0">
                  {matchingSuggestions.map((s) => (
                    <button
                      key={s.syntax}
                      type="button"
                      onClick={() => {
                        setInputValue(s.insertText);
                        inputRef.current?.focus();
                      }}
                      className="w-full px-2.5 py-1.5 rounded-[5px] flex items-center justify-between gap-4 text-left hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-none bg-transparent"
                    >
                      <span className="font-mono text-[12px] font-medium text-[#005fb8] dark:text-[#60cdff] truncate">
                        {s.syntax}
                      </span>
                      <span className="text-[11.5px] text-neutral-500 dark:text-neutral-400 truncate shrink-0 max-w-[52%]">
                        {s.description}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {/* Bottom Command Prompt Input */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runCommand(inputValue);
                }}
                className="px-4 py-3 border-t border-black/[0.08] dark:border-white/[0.08] bg-white/85 dark:bg-[#14161a]/90 flex items-center gap-2.5 shrink-0"
              >
                <span className="font-mono text-[12.5px] font-semibold text-[#005fb8] dark:text-[#60cdff] shrink-0">
                  C:\Sodium&gt;
                </span>
                <input
                  ref={inputRef}
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={
                    isRecoveryMode
                      ? "Type /task-run element.exe to restore desktop shell..."
                      : "Enter a command (/help, /task-run element.exe, /vivetool /list)..."
                  }
                  className="flex-1 bg-transparent border-none outline-none font-mono text-[13px] text-[#111827] dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
                />
                <button
                  type="submit"
                  aria-label="Execute command"
                  className="h-7 px-3 rounded-[5px] bg-[#0078d4] hover:bg-[#106ebe] text-white text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer border-none shrink-0"
                >
                  <span>Run</span>
                  <CornerDownLeft className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          )}

          {sidebarSection === "commands" && (
            <div className="flex-1 min-h-0 p-5 overflow-y-auto space-y-4">
              <div>
                <h2 className="text-[18px] font-semibold">Command Reference</h2>
                <p className="text-[12.5px] text-neutral-500 dark:text-neutral-400">
                  Click any command to prefill or execute it directly in the console
                </p>
              </div>
              <div className="rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] divide-y divide-black/[0.06] dark:divide-white/[0.06]">
                {DIRECT_COMMAND_SUGGESTIONS.map((item) => (
                  <div
                    key={item.syntax}
                    className="px-4 py-2.5 flex items-center justify-between gap-4 hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-[12.5px] font-semibold text-[#005fb8] dark:text-[#60cdff] truncate">
                        {item.syntax}
                      </div>
                      <div className="text-[12px] text-neutral-500 dark:text-neutral-400 truncate">
                        {item.description}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setInputValue(item.insertText);
                          setSidebarSection("console");
                        }}
                        className="h-7 px-2.5 rounded-[5px] text-[11.5px] border border-black/15 dark:border-white/15 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer bg-transparent"
                      >
                        Prefill
                      </button>
                      {!item.insertText.endsWith("/") &&
                        !item.insertText.endsWith(":") &&
                        !item.insertText.endsWith(" ") && (
                          <button
                            type="button"
                            onClick={() => runCommand(item.insertText)}
                            className="h-7 px-2.5 rounded-[5px] text-[11.5px] bg-[#0078d4] text-white hover:bg-[#106ebe] cursor-pointer border-none"
                          >
                            Run
                          </button>
                        )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {sidebarSection === "history" && (
            <div className="flex-1 min-h-0 p-5 overflow-y-auto space-y-4">
              <h2 className="text-[18px] font-semibold">Command History</h2>
              {activeSession.history.length === 0 ? (
                <p className="text-[13px] text-neutral-500 dark:text-neutral-400">
                  No commands executed in this session yet.
                </p>
              ) : (
                <div className="rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] divide-y divide-black/[0.06] dark:divide-white/[0.06]">
                  {activeSession.history.map((cmd, idx) => (
                    <div
                      key={`${cmd}-${idx}`}
                      className="px-4 py-2.5 flex items-center justify-between gap-3"
                    >
                      <span className="font-mono text-[12.5px] truncate">{cmd}</span>
                      <button
                        type="button"
                        onClick={() => runCommand(cmd)}
                        className="h-7 px-2.5 rounded-[5px] text-[11.5px] bg-[#0078d4] text-white hover:bg-[#106ebe] cursor-pointer border-none shrink-0"
                      >
                        Run again
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {sidebarSection === "vivetool" && (
            <div className="flex-1 min-h-0 p-5 overflow-y-auto space-y-4">
              <div>
                <h2 className="text-[18px] font-semibold">ViVe Feature Control</h2>
                <p className="text-[12.5px] text-neutral-500 dark:text-neutral-400">
                  Manage Sodium Server 2027 velocity feature flags
                </p>
              </div>
              <div className="rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] divide-y divide-black/[0.06] dark:divide-white/[0.06]">
                {viveFeatures.map((feat) => {
                  const enabled = Boolean(settings[feat.key]);
                  return (
                    <div
                      key={feat.id}
                      className="px-4 py-3 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-[12px] text-[#005fb8] dark:text-[#60cdff] tabular-nums">
                            {feat.id}
                          </span>
                          <span className="text-[13px] font-medium truncate">{feat.name}</span>
                        </div>
                        <div className="text-[11.5px] text-neutral-500 dark:text-neutral-400 truncate">
                          {feat.description}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          runCommand(`/vivetool /${enabled ? "disable" : "enable"} /id:${feat.id}`)
                        }
                        className={`h-7 px-3 rounded-[5px] text-[11.5px] font-medium cursor-pointer border-none shrink-0 ${
                          enabled
                            ? "bg-emerald-600/15 text-emerald-700 dark:text-emerald-300"
                            : "bg-black/[0.06] dark:bg-white/[0.08] text-neutral-700 dark:text-neutral-200"
                        }`}
                      >
                        {enabled ? "Enabled" : "Disabled"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
