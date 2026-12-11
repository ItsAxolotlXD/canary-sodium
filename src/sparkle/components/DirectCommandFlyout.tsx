// @ts-nocheck -- ported as-is from the original Sparkle project, which was not written for this strict TypeScript setup.
import React, { useState, useRef, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { X, CornerDownLeft, Trash2 } from "lucide-react";
import {
  useSettings,
  getTaskbarThicknessPx,
  SystemSettings,
  FLOAT_BAR_BOTTOM_GAP_PX,
  MOBILE_TOP_BAR_HEIGHT_PX,
  MOBILE_TASKBAR_HEIGHT_PX,
} from "../hooks/useSettings";
import {
  DIRECT_COMMAND_SUGGESTIONS,
  executeDirectCommand,
  resolveLegacyLaunchTarget,
  type DirectCommandEntry,
  type DirectCommandLine,
  type DirectCommandSuggestion,
} from "../utils/directCommandEngine";

export { resolveLegacyLaunchTarget };

interface DirectCommandFlyoutProps {
  isOpen: boolean;
  onClose: () => void;
  isTaskbarFloating?: boolean;
  onLaunchRoute?: (route: string) => void;
}

type ConsoleLine = DirectCommandLine;
type ConsoleEntry = DirectCommandEntry;
type CommandSuggestion = DirectCommandSuggestion;

const COMMAND_SUGGESTIONS = DIRECT_COMMAND_SUGGESTIONS;

const WELCOME_ENTRY: ConsoleEntry = {
  id: "welcome",
  lines: [
    { text: "Sodium Direct Command [Version vNext]", tone: "accent" },
    { text: "Type /help for a list of commands. Press Tab to autocomplete.", tone: "muted" },
  ],
};

export const DirectCommandFlyout: React.FC<DirectCommandFlyoutProps> = ({
  isOpen,
  onClose,
  isTaskbarFloating = false,
  onLaunchRoute,
}) => {
  const { settings, updateSetting } = useSettings();
  const isLightMode = settings.theme === "light";
  const isMobileMode = Boolean(settings.mobileMode);
  const taskbarLocation = isMobileMode ? "bottom" : settings.taskbarLocation || "bottom";
  const taskbarThickness = isMobileMode
    ? MOBILE_TASKBAR_HEIGHT_PX
    : getTaskbarThicknessPx(settings.taskbarScale, isTaskbarFloating, taskbarLocation);
  const edgeOffset = settings.windowsMode
    ? isMobileMode
      ? MOBILE_TASKBAR_HEIGHT_PX + 8
      : taskbarThickness + (isTaskbarFloating ? FLOAT_BAR_BOTTOM_GAP_PX : 0) + 8
    : 12;

  const [inputValue, setInputValue] = useState("");
  const [entries, setEntries] = useState<ConsoleEntry[]>([WELCOME_ENTRY]);
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);

  const flyoutRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const outputEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const t = setTimeout(() => {
      inputRef.current?.focus();
    }, 60);
    return () => clearTimeout(t);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    outputEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [entries, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("#btn-taskbar-direct-command")) return;
      if (target.closest("[data-windows-context-menu]")) return;
      if (flyoutRef.current && !flyoutRef.current.contains(target)) {
        onClose();
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [isOpen, onClose]);

  const matchingSuggestions = useMemo(() => {
    const q = inputValue.trim().toLowerCase();
    if (!q || !q.startsWith("/")) return [];
    const tokens = q.split(/\s+/);
    const filtered = COMMAND_SUGGESTIONS.filter((s) => {
      const lowerSyntax = s.syntax.toLowerCase();
      return tokens.every((tok) => lowerSyntax.includes(tok));
    });
    return filtered.slice(0, 5);
  }, [inputValue]);

  const appendEntry = (command: string, lines: ConsoleLine[]) => {
    setEntries((prev) => [
      ...prev,
      {
        id: `cmd-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        command,
        lines,
      },
    ]);
  };

  const executeCommand = (rawCommand: string) => {
    const trimmed = rawCommand.trim();
    if (!trimmed) return;

    setCmdHistory((prev) => [trimmed, ...prev.filter((c) => c !== trimmed)].slice(0, 40));
    setHistoryIdx(-1);
    setInputValue("");

    const result = executeDirectCommand(trimmed, {
      settings,
      updateSetting,
      onLaunchRoute,
      onCloseAfterLaunch: onClose,
    });
    if (result.clear) {
      setEntries([]);
      return;
    }
    appendEntry(trimmed, result.lines);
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
      if (cmdHistory.length > 0) {
        e.preventDefault();
        const nextIdx = Math.min(historyIdx + 1, cmdHistory.length - 1);
        setHistoryIdx(nextIdx);
        setInputValue(cmdHistory[nextIdx]);
      }
      return;
    }
    if (e.key === "ArrowDown") {
      if (historyIdx > 0) {
        e.preventDefault();
        const nextIdx = historyIdx - 1;
        setHistoryIdx(nextIdx);
        setInputValue(cmdHistory[nextIdx]);
      } else if (historyIdx === 0) {
        e.preventDefault();
        setHistoryIdx(-1);
        setInputValue("");
      }
    }
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="windows-direct-command-flyout-wrapper"
          initial={
            (settings.reduceAllMotion || !settings.animateDockFlyouts)
              ? false
              : isMobileMode
                ? { y: "100%", opacity: 0 }
                : settings.windowsMode && taskbarLocation === "left"
                  ? { x: "-110%", opacity: 0 }
                  : { x: "110%", opacity: 0 }
          }
          animate={{
            x: 0,
            y: 0,
            opacity: 1,
            transition: (settings.reduceAllMotion || !settings.animateDockFlyouts)
              ? { duration: 0 }
              : { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
          }}
          exit={
            (settings.reduceAllMotion || !settings.animateDockFlyouts)
              ? undefined
              : isMobileMode
                ? {
                    y: "100%",
                    opacity: 0,
                    transition: { duration: 0.2, ease: [0.4, 0, 1, 1] },
                  }
                : {
                    x: settings.windowsMode && taskbarLocation === "left" ? "-110%" : "110%",
                    opacity: 0,
                    transition: { duration: 0.2, ease: [0.4, 0, 1, 1] },
                  }
          }
          style={{
            zIndex: 9100,
            paddingBottom:
              isMobileMode || !settings.windowsMode || taskbarLocation === "bottom"
                ? `${edgeOffset}px`
                : "12px",
            paddingTop: isMobileMode
              ? `${MOBILE_TOP_BAR_HEIGHT_PX + 8}px`
              : settings.windowsMode && taskbarLocation === "top"
                ? `${edgeOffset}px`
                : undefined,
            paddingLeft:
              !isMobileMode && settings.windowsMode && taskbarLocation === "left"
                ? `${edgeOffset}px`
                : undefined,
            paddingRight:
              !isMobileMode && settings.windowsMode && taskbarLocation === "right"
                ? `${edgeOffset}px`
                : undefined,
          }}
          className={`fixed inset-x-0 flex px-3 pointer-events-none ${
            isMobileMode
              ? "bottom-0 justify-center"
              : settings.windowsMode && taskbarLocation === "top"
                ? "top-0 justify-center sm:justify-end"
                : settings.windowsMode && taskbarLocation === "left"
                  ? "bottom-0 justify-center sm:justify-start"
                  : "bottom-0 justify-center sm:justify-end"
          }`}
        >
          <div
            ref={flyoutRef}
            id="windows-direct-command-flyout"
            role="dialog"
            aria-label="Direct Command"
            style={{
              maxHeight: isMobileMode
                ? `calc(100vh - ${MOBILE_TOP_BAR_HEIGHT_PX + MOBILE_TASKBAR_HEIGHT_PX + 16}px)`
                : undefined,
            }}
            className={`pointer-events-auto w-full ${isMobileMode ? "max-w-[440px]" : "max-w-[490px]"} rounded-[14px] border border-black/10 dark:border-white/[0.12] shadow-none overflow-hidden flex flex-col`}
          >
            {/* Upper Frosted Command Prompt Console Area */}
            <div
              style={{
                backgroundColor: isLightMode
                  ? "rgba(235, 240, 248, 0.86)"
                  : "rgba(24, 27, 33, 0.88)",
                backdropFilter: "blur(36px) saturate(175%)",
                WebkitBackdropFilter: "blur(36px) saturate(175%)",
              }}
              className="flex flex-col"
            >
              {/* Title Bar Strip */}
              <div className="flex items-center justify-between px-3.5 py-2 border-b border-black/[0.06] dark:border-white/[0.08]">
                <div className="flex items-center gap-2 min-w-0">
                  <img
                    src="/assets/aistudio/direct_command_6240d59d.png"
                    alt=""
                    draggable={false}
                    className="w-4 h-4 object-contain shrink-0"
                  />
                  <span className="text-[12.5px] font-semibold text-[#111827] dark:text-white truncate">
                    Direct Command
                  </span>
                  <span className="text-[10.5px] font-mono px-1.5 py-0.5 rounded-[4px] bg-black/[0.06] dark:bg-white/[0.08] text-black/65 dark:text-white/65">
                    cmd
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEntries([]);
                      inputRef.current?.focus();
                    }}
                    title="Clear output"
                    aria-label="Clear output"
                    className="h-6 px-2 rounded-[5px] flex items-center gap-1 text-[11px] text-black/65 dark:text-white/65 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] hover:text-black dark:hover:text-white transition-colors cursor-pointer border-none bg-transparent"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Clear</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close Direct Command"
                    className="w-6 h-6 rounded-[5px] flex items-center justify-center text-black/65 dark:text-white/65 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] hover:text-black dark:hover:text-white transition-colors cursor-pointer border-none bg-transparent"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Console Output Scroll Area */}
              <div className="px-3.5 py-2.5 h-[260px] sm:h-[290px] overflow-y-auto sidebar-scroller font-mono text-[11.5px] leading-[1.55] space-y-2.5 text-[#111827] dark:text-[#e5e7eb] select-text">
                {entries.length === 0 ? (
                  <div className="text-black/45 dark:text-white/45 italic">
                    Console cleared. Type /help to list available commands.
                  </div>
                ) : (
                  entries.map((entry) => (
                    <div key={entry.id} className="space-y-0.5">
                      {entry.command && (
                        <div className="flex items-start gap-1.5 font-semibold text-[#111827] dark:text-white">
                          <span className="text-[#005fb8] dark:text-[#4cc2ff] shrink-0">
                            C:\Sodium&gt;
                          </span>
                          <span className="break-all">{entry.command}</span>
                        </div>
                      )}
                      {entry.lines.map((line, idx) => {
                        const toneClass =
                          line.tone === "error"
                            ? "text-[#c42b1c] dark:text-[#ff7b89]"
                            : line.tone === "success"
                              ? "text-[#0f7b0f] dark:text-[#6ccb5f]"
                              : line.tone === "accent"
                                ? "text-[#005fb8] dark:text-[#4cc2ff] font-semibold"
                                : line.tone === "muted"
                                  ? "text-black/55 dark:text-white/55"
                                  : "text-[#1f2937] dark:text-[#e5e7eb]";

                        if (line.prefillCommand) {
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                setInputValue(line.prefillCommand!);
                                inputRef.current?.focus();
                              }}
                              className={`block w-full text-left whitespace-pre-wrap break-words rounded-[4px] px-1 -mx-1 py-0.5 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-none bg-transparent font-mono ${toneClass}`}
                            >
                              {line.text}
                            </button>
                          );
                        }
                        return (
                          <div key={idx} className={`whitespace-pre-wrap break-words ${toneClass}`}>
                            {line.text}
                          </div>
                        );
                      })}
                    </div>
                  ))
                )}
                <div ref={outputEndRef} />
              </div>

              {/* Autocomplete Suggestions while typing / */}
              {matchingSuggestions.length > 0 && (
                <div className="px-2 pb-1.5 pt-1 border-t border-black/[0.06] dark:border-white/[0.07] space-y-0.5">
                  {matchingSuggestions.map((s) => (
                    <button
                      key={s.syntax}
                      type="button"
                      onClick={() => {
                        setInputValue(s.insertText);
                        inputRef.current?.focus();
                      }}
                      className="w-full px-2.5 py-1.5 rounded-[6px] flex items-center justify-between gap-3 text-left hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-none bg-transparent"
                    >
                      <span className="font-mono text-[11.5px] font-medium text-[#005fb8] dark:text-[#4cc2ff] truncate">
                        {s.syntax}
                      </span>
                      <span className="text-[11px] text-black/55 dark:text-white/55 truncate shrink-0 max-w-[46%]">
                        {s.description}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Bottom Command Prompt Input Strip (matching Search UI strip) */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                executeCommand(inputValue);
              }}
              style={{
                backgroundColor: isLightMode
                  ? "rgba(255, 255, 255, 0.96)"
                  : "rgba(20, 22, 27, 0.96)",
              }}
              className="h-[46px] px-3.5 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center gap-2 shrink-0"
            >
              <span className="font-mono text-[12.5px] font-semibold text-[#005fb8] dark:text-[#4cc2ff] shrink-0 select-none">
                C:\&gt;
              </span>
              <input
                ref={inputRef}
                id="windows-direct-command-input"
                type="text"
                value={inputValue}
                onChange={(e) => {
                  setInputValue(e.target.value);
                  setHistoryIdx(-1);
                }}
                onKeyDown={handleKeyDown}
                placeholder="Type a command (e.g. /help)"
                autoComplete="off"
                spellCheck={false}
                className="flex-1 min-w-0 !bg-transparent font-mono text-[13px] text-[#111827] dark:text-white placeholder-black/50 dark:placeholder-white/50 !outline-none focus:!outline-none !border-none !shadow-none"
              />
              {inputValue && (
                <button
                  type="button"
                  onClick={() => {
                    setInputValue("");
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear command"
                  className="w-5 h-5 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/15 cursor-pointer border-none bg-transparent text-black/60 dark:text-white/70"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="submit"
                aria-label="Run command"
                title="Run command (Enter)"
                className="w-7 h-7 rounded-[6px] flex items-center justify-center bg-[#0078d4]/12 dark:bg-[#4cc2ff]/15 hover:bg-[#0078d4]/22 dark:hover:bg-[#4cc2ff]/25 text-[#005fb8] dark:text-[#4cc2ff] transition-colors cursor-pointer border-none shrink-0"
              >
                <CornerDownLeft className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
};
