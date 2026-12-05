import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSettings, type SystemSettings } from "../hooks/useSettings";
import {
  DIRECT_COMMAND_SUGGESTIONS,
  executeDirectCommand,
  type DirectCommandEntry,
} from "../utils/directCommandEngine";
import { SODIUM_BUILD } from "../constants/buildInfo";
import { showAppToast } from "../utils/toast";
import { Win32Button } from "../components/Win32Primitives";

interface DirectCommandWin32Props {
  navigate?: (route: string, state?: unknown) => void;
}

type ConsolePaletteId = "classic" | "navy" | "phosphor";

const PALETTES: Record<
  ConsolePaletteId,
  { label: string; bg: string; fg: string; accent: string; muted: string }
> = {
  classic: {
    label: "Cmd Black",
    bg: "#0c0c0c",
    fg: "#cccccc",
    accent: "#61d6d6",
    muted: "#888888",
  },
  navy: {
    label: "Console Navy",
    bg: "#012456",
    fg: "#eeedf0",
    accent: "#f9f1a5",
    muted: "#a9b7d0",
  },
  phosphor: {
    label: "Green CRT",
    bg: "#071207",
    fg: "#9eff9e",
    accent: "#3cf23c",
    muted: "#589e58",
  },
};

export const DirectCommandWin32: React.FC<DirectCommandWin32Props> = ({ navigate }) => {
  const { settings, updateSetting } = useSettings();
  const [paletteId, setPaletteId] = useState<ConsolePaletteId>("classic");
  const [fontSize, setFontSize] = useState<number>(13);
  const [inputValue, setInputValue] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [entries, setEntries] = useState<DirectCommandEntry[]>(() => [
    {
      id: "win32-cmd-banner",
      lines: [
        { text: `Microsoft Sodium [Version ${SODIUM_BUILD}]`, tone: "accent" },
        { text: "(c) Sodium Project. Win32 Command Prompt Host (cmd.exe).", tone: "muted" },
        {
          text: "Type /help for commands, or /launch-win32 <app-name> to launch Win32 apps.",
          tone: "muted",
        },
      ],
    },
  ]);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const palette = PALETTES[paletteId];

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [entries]);

  const activeSuggestion = useMemo(() => {
    const q = inputValue.trim().toLowerCase();
    if (!q.startsWith("/")) return null;
    return (
      DIRECT_COMMAND_SUGGESTIONS.find(
        (s) => s.syntax.toLowerCase().startsWith(q) || s.insertText.toLowerCase().startsWith(q),
      ) ?? null
    );
  }, [inputValue]);

  const handleRunCommand = (raw: string) => {
    const cmd = raw.trim();
    if (!cmd) return;

    setHistory((prev) => [cmd, ...prev.slice(0, 49)]);
    setHistoryIndex(-1);
    setInputValue("");

    const lower = cmd.toLowerCase();
    if (lower === "cls" || lower === "clear" || lower === "/clear") {
      setEntries([]);
      return;
    }

    if (lower === "ver") {
      setEntries((prev) => [
        ...prev,
        {
          id: `cmd-${Date.now()}`,
          command: cmd,
          lines: [{ text: `Sodium Operating System [Version ${SODIUM_BUILD}]`, tone: "accent" }],
        },
      ]);
      return;
    }

    if (lower === "help") {
      const result = executeDirectCommand("/help", {
        settings,
        updateSetting: (k, v) => updateSetting(k as keyof SystemSettings, v as never),
        onLaunchRoute: (route) => navigate?.(route),
      });
      setEntries((prev) => [
        ...prev,
        { id: `cmd-${Date.now()}`, command: cmd, lines: result.lines },
      ]);
      return;
    }

    const result = executeDirectCommand(cmd, {
      settings,
      updateSetting: (k, v) => updateSetting(k as keyof SystemSettings, v as never),
      onLaunchRoute: (route) => navigate?.(route),
    });

    if (result.clear) {
      setEntries([]);
      return;
    }

    setEntries((prev) => [...prev, { id: `cmd-${Date.now()}`, command: cmd, lines: result.lines }]);
  };

  const handleCopyAll = () => {
    const dump = entries
      .map((entry) => {
        const head = entry.command ? `C:\\Sodium> ${entry.command}\n` : "";
        return `${head}${entry.lines.map((l) => l.text).join("\n")}`;
      })
      .join("\n\n");
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(dump).catch(() => {});
    }
    showAppToast("Copied Win32 console buffer", { appName: "Direct Command (Win32)" });
  };

  return (
    <div
      id="direct-command-win32-app"
      style={{ background: palette.bg, color: palette.fg }}
      className="win32-console-surface w-full h-full flex flex-col overflow-hidden text-[12px]"
      onClick={() => inputRef.current?.focus()}
    >
      {/* Classic Win32 Console Utility Bar */}
      <div
        style={{ background: "#f0f0f0", color: "#111111", borderBottom: "1px solid #c8c8c8" }}
        className="px-2.5 py-1 flex flex-wrap items-center justify-between gap-2 shrink-0 select-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-[11px] font-semibold px-1.5 py-0.5 bg-white border border-[#bdbdbd]">
            C:\Sodium\cmd.exe
          </span>
          <select
            aria-label="Console color scheme"
            value={paletteId}
            onChange={(e) => setPaletteId(e.target.value as ConsolePaletteId)}
            className="h-[22px] px-1.5 bg-white border border-[#ababab] text-[11px] text-[#111111]"
          >
            {Object.entries(PALETTES).map(([id, item]) => (
              <option key={id} value={id}>
                {item.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Console font size"
            value={fontSize}
            onChange={(e) => setFontSize(Number(e.target.value))}
            className="h-[22px] px-1.5 bg-white border border-[#ababab] text-[11px] text-[#111111]"
          >
            <option value={12}>12 px</option>
            <option value={13}>13 px</option>
            <option value={14}>14 px</option>
            <option value={16}>16 px</option>
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <Win32Button onClick={handleCopyAll}>Copy</Win32Button>
          <Win32Button onClick={() => setEntries([])}>Clear (cls)</Win32Button>
          {navigate && (
            <Win32Button onClick={() => navigate("/direct-command")}>
              WinUI Direct Command ↗
            </Win32Button>
          )}
        </div>
      </div>

      {/* Console Buffer */}
      <div
        ref={scrollRef}
        style={{
          fontFamily: "'Consolas', 'Lucida Console', 'Courier New', monospace",
          fontSize: `${fontSize}px`,
        }}
        className="flex-1 min-h-0 overflow-y-auto px-3 py-2.5 space-y-2 leading-[1.45] select-text"
      >
        {entries.map((entry) => (
          <div key={entry.id} className="space-y-0.5">
            {entry.command && (
              <div className="break-all">
                <span style={{ color: palette.accent }}>C:\Sodium&gt;</span>{" "}
                <span style={{ color: "#ffffff" }}>{entry.command}</span>
              </div>
            )}
            {entry.lines.map((line, i) => {
              const color =
                line.tone === "error"
                  ? "#f48771"
                  : line.tone === "success"
                    ? "#73c991"
                    : line.tone === "accent"
                      ? palette.accent
                      : line.tone === "muted"
                        ? palette.muted
                        : palette.fg;
              return (
                <div
                  key={`${entry.id}-${i}`}
                  style={{ color }}
                  className="whitespace-pre-wrap break-words"
                >
                  {line.prefillCommand ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setInputValue(line.prefillCommand || "");
                        inputRef.current?.focus();
                      }}
                      className="underline text-left hover:opacity-85"
                    >
                      {line.text}
                    </button>
                  ) : (
                    line.text
                  )}
                </div>
              );
            })}
          </div>
        ))}

        {/* Active Prompt */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleRunCommand(inputValue);
          }}
          className="flex items-center gap-1.5 pt-0.5"
        >
          <span style={{ color: palette.accent }} className="shrink-0">
            C:\Sodium&gt;
          </span>
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowUp") {
                e.preventDefault();
                if (history.length === 0) return;
                const nextIdx = Math.min(history.length - 1, historyIndex + 1);
                setHistoryIndex(nextIdx);
                setInputValue(history[nextIdx] ?? "");
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                if (historyIndex <= 0) {
                  setHistoryIndex(-1);
                  setInputValue("");
                } else {
                  const nextIdx = historyIndex - 1;
                  setHistoryIndex(nextIdx);
                  setInputValue(history[nextIdx] ?? "");
                }
              } else if (e.key === "Tab" && activeSuggestion) {
                e.preventDefault();
                setInputValue(activeSuggestion.insertText);
              }
            }}
            placeholder="/launch-win32 calc or /help"
            aria-label="Direct Command Win32 input"
            autoFocus
            style={{ color: "#ffffff" }}
            className="flex-1 bg-transparent border-0 outline-none font-mono"
          />
        </form>
      </div>
    </div>
  );
};
