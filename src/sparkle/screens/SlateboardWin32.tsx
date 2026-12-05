import React, { useMemo, useRef, useState } from "react";
import { Win32Button } from "../components/Win32Primitives";
import { SODIUM_BUILD } from "../constants/buildInfo";
import { showAppToast } from "../utils/toast";

interface SlateboardWin32Props {
  navigate?: (route: string, state?: unknown) => void;
}

const SLATEBOARD_WIN32_STORAGE_KEY = "sodium_slateboard_win32_v1";

type Win32FontChoice = "Consolas" | "Lucida Console" | "Segoe UI" | "Courier New";

interface StoredDocState {
  title: string;
  content: string;
  wordWrap: boolean;
  showStatusBar: boolean;
  fontFamily: Win32FontChoice;
  fontSize: number;
}

const DEFAULT_DOC: StoredDocState = {
  title: "Untitled.txt",
  content:
    "Sodium Slateboard (Win32 Classic Edition)\r\nBuild vNext — Plain Text Editor\r\n\r\nType your notes here or press F5 for a timestamp.",
  wordWrap: true,
  showStatusBar: true,
  fontFamily: "Consolas",
  fontSize: 13,
};

function loadSlateboardDoc(): StoredDocState {
  try {
    const raw = localStorage.getItem(SLATEBOARD_WIN32_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredDocState>;
      return {
        title:
          typeof parsed.title === "string" && parsed.title.trim()
            ? parsed.title
            : DEFAULT_DOC.title,
        content: typeof parsed.content === "string" ? parsed.content : DEFAULT_DOC.content,
        wordWrap: typeof parsed.wordWrap === "boolean" ? parsed.wordWrap : DEFAULT_DOC.wordWrap,
        showStatusBar:
          typeof parsed.showStatusBar === "boolean"
            ? parsed.showStatusBar
            : DEFAULT_DOC.showStatusBar,
        fontFamily: parsed.fontFamily ?? DEFAULT_DOC.fontFamily,
        fontSize: typeof parsed.fontSize === "number" ? parsed.fontSize : DEFAULT_DOC.fontSize,
      };
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_DOC;
}

export const SlateboardWin32: React.FC<SlateboardWin32Props> = ({ navigate }) => {
  const initial = useMemo(() => loadSlateboardDoc(), []);
  const [docTitle, setDocTitle] = useState(initial.title);
  const [content, setContent] = useState(initial.content);
  const [savedSnapshot, setSavedSnapshot] = useState(initial.content);
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [wordWrap, setWordWrap] = useState(initial.wordWrap);
  const [showStatusBar, setShowStatusBar] = useState(initial.showStatusBar);
  const [fontFamily, setFontFamily] = useState<Win32FontChoice>(initial.fontFamily);
  const [fontSize, setFontSize] = useState(initial.fontSize);
  const [zoomPct, setZoomPct] = useState(100);
  const [openMenu, setOpenMenu] = useState<"file" | "edit" | "format" | "view" | "help" | null>(
    null,
  );
  const [showFindBar, setShowFindBar] = useState(false);
  const [findQuery, setFindQuery] = useState("");
  const [replaceQuery, setReplaceQuery] = useState("");
  const [showAbout, setShowAbout] = useState(false);
  const [cursorPos, setCursorPos] = useState({ line: 1, col: 1 });
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const persistState = (next: Partial<StoredDocState>) => {
    const merged: StoredDocState = {
      title: next.title ?? docTitle,
      content: next.content ?? content,
      wordWrap: next.wordWrap ?? wordWrap,
      showStatusBar: next.showStatusBar ?? showStatusBar,
      fontFamily: next.fontFamily ?? fontFamily,
      fontSize: next.fontSize ?? fontSize,
    };
    try {
      localStorage.setItem(SLATEBOARD_WIN32_STORAGE_KEY, JSON.stringify(merged));
    } catch {
      // ignore storage errors
    }
  };

  const isDirty = content !== savedSnapshot;

  const updateCursorFromEl = (el: HTMLTextAreaElement | null) => {
    if (!el) return;
    const pos = el.selectionStart ?? 0;
    const before = el.value.slice(0, pos);
    const lines = before.split("\n");
    setCursorPos({
      line: lines.length,
      col: (lines[lines.length - 1]?.length ?? 0) + 1,
    });
  };

  const applyContentChange = (nextText: string) => {
    setUndoStack((prev) => [...prev.slice(-29), content]);
    setContent(nextText);
    persistState({ content: nextText });
  };

  const handleSave = () => {
    setSavedSnapshot(content);
    persistState({ content, title: docTitle });
    showAppToast(`Saved "${docTitle}"`, { appName: "Slateboard (Win32)" });
    setOpenMenu(null);
  };

  const handleNewDocument = () => {
    setUndoStack((prev) => [...prev.slice(-29), content]);
    setDocTitle("Untitled.txt");
    setContent("");
    setSavedSnapshot("");
    persistState({ title: "Untitled.txt", content: "" });
    setOpenMenu(null);
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = docTitle.endsWith(".txt") ? docTitle : `${docTitle}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setOpenMenu(null);
  };

  const handleUndo = () => {
    const last = undoStack[undoStack.length - 1];
    if (typeof last !== "string") return;
    setUndoStack((prev) => prev.slice(0, -1));
    setContent(last);
    persistState({ content: last });
    setOpenMenu(null);
  };

  const handleInsertDate = () => {
    const stamp = new Date().toLocaleString();
    const el = textareaRef.current;
    if (!el) {
      applyContentChange(`${content}${content ? "\n" : ""}${stamp}`);
      setOpenMenu(null);
      return;
    }
    const start = el.selectionStart ?? content.length;
    const end = el.selectionEnd ?? content.length;
    const next = `${content.slice(0, start)}${stamp}${content.slice(end)}`;
    applyContentChange(next);
    setOpenMenu(null);
  };

  const handleFindNext = () => {
    if (!findQuery) return;
    const el = textareaRef.current;
    const from = (el?.selectionEnd ?? 0) % Math.max(1, content.length);
    let idx = content.toLowerCase().indexOf(findQuery.toLowerCase(), from);
    if (idx === -1) {
      idx = content.toLowerCase().indexOf(findQuery.toLowerCase(), 0);
    }
    if (idx === -1) {
      showAppToast(`Cannot find "${findQuery}"`, { appName: "Slateboard (Win32)" });
      return;
    }
    if (el) {
      el.focus();
      el.setSelectionRange(idx, idx + findQuery.length);
      updateCursorFromEl(el);
    }
  };

  const handleReplaceAll = () => {
    if (!findQuery) return;
    const escaped = findQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const next = content.replace(new RegExp(escaped, "gi"), replaceQuery);
    applyContentChange(next);
    showAppToast("Replaced matching occurrences", { appName: "Slateboard (Win32)" });
  };

  const wordCount = useMemo(() => {
    const trimmed = content.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [content]);

  return (
    <div
      id="slateboard-win32-app"
      style={{ background: "#f0f0f0", color: "#111111" }}
      className="win32-classic-surface w-full h-full flex flex-col select-none overflow-hidden text-[12px]"
      onClick={() => openMenu && setOpenMenu(null)}
    >
      {/* Classic Win32 Menu Bar */}
      <div
        style={{ background: "#ffffff", borderBottom: "1px solid #d4d4d4" }}
        className="relative z-30 h-[26px] px-1.5 flex items-center justify-between shrink-0"
      >
        <div className="flex items-center gap-0.5">
          {(
            [
              ["file", "File"],
              ["edit", "Edit"],
              ["format", "Format"],
              ["view", "View"],
              ["help", "Help"],
            ] as const
          ).map(([key, label]) => (
            <div key={key} className="relative">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenMenu((prev) => (prev === key ? null : key));
                }}
                className={`px-2.5 py-0.5 text-[11.5px] border ${
                  openMenu === key
                    ? "bg-[#cce8ff] border-[#99d1ff]"
                    : "border-transparent hover:bg-[#e5f3ff] hover:border-[#cce8ff]"
                }`}
              >
                {label}
              </button>

              {openMenu === key && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    background: "#f2f2f2",
                    border: "1px solid #a0a0a0",
                    boxShadow: "2px 2px 6px rgba(0,0,0,0.2)",
                  }}
                  className="absolute left-0 top-full mt-[1px] min-w-[200px] py-1 z-50 text-[11.5px]"
                >
                  {key === "file" && (
                    <>
                      <button
                        type="button"
                        onClick={handleNewDocument}
                        className="w-full text-left px-3 py-1 hover:bg-[#91c9f7] flex justify-between"
                      >
                        <span>New</span>
                        <span className="text-[#555555]">Ctrl+N</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleSave}
                        className="w-full text-left px-3 py-1 hover:bg-[#91c9f7] flex justify-between"
                      >
                        <span>Save</span>
                        <span className="text-[#555555]">Ctrl+S</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadTxt}
                        className="w-full text-left px-3 py-1 hover:bg-[#91c9f7]"
                      >
                        Export as .TXT...
                      </button>
                      {navigate && (
                        <>
                          <div className="my-1 border-t border-[#d4d4d4]" />
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenu(null);
                              navigate("/notepad");
                            }}
                            className="w-full text-left px-3 py-1 hover:bg-[#91c9f7]"
                          >
                            Switch to WinUI Slateboard
                          </button>
                        </>
                      )}
                    </>
                  )}
                  {key === "edit" && (
                    <>
                      <button
                        type="button"
                        onClick={handleUndo}
                        disabled={undoStack.length === 0}
                        className="w-full text-left px-3 py-1 hover:bg-[#91c9f7] disabled:text-[#8c8c8c]"
                      >
                        Undo
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowFindBar((prev) => !prev);
                          setOpenMenu(null);
                        }}
                        className="w-full text-left px-3 py-1 hover:bg-[#91c9f7]"
                      >
                        Find & Replace...
                      </button>
                      <button
                        type="button"
                        onClick={handleInsertDate}
                        className="w-full text-left px-3 py-1 hover:bg-[#91c9f7] flex justify-between"
                      >
                        <span>Time/Date</span>
                        <span className="text-[#555555]">F5</span>
                      </button>
                    </>
                  )}
                  {key === "format" && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          const next = !wordWrap;
                          setWordWrap(next);
                          persistState({ wordWrap: next });
                          setOpenMenu(null);
                        }}
                        className="w-full text-left px-3 py-1 hover:bg-[#91c9f7]"
                      >
                        {wordWrap ? "✓ Word Wrap" : "Word Wrap"}
                      </button>
                      <div className="my-1 border-t border-[#d4d4d4]" />
                      {(["Consolas", "Lucida Console", "Segoe UI", "Courier New"] as const).map(
                        (f) => (
                          <button
                            key={f}
                            type="button"
                            onClick={() => {
                              setFontFamily(f);
                              persistState({ fontFamily: f });
                              setOpenMenu(null);
                            }}
                            className="w-full text-left px-3 py-1 hover:bg-[#91c9f7]"
                          >
                            {fontFamily === f ? `✓ ${f}` : f}
                          </button>
                        ),
                      )}
                    </>
                  )}
                  {key === "view" && (
                    <>
                      <button
                        type="button"
                        onClick={() => setZoomPct((z) => Math.min(200, z + 10))}
                        className="w-full text-left px-3 py-1 hover:bg-[#91c9f7]"
                      >
                        Zoom In (+10%)
                      </button>
                      <button
                        type="button"
                        onClick={() => setZoomPct((z) => Math.max(60, z - 10))}
                        className="w-full text-left px-3 py-1 hover:bg-[#91c9f7]"
                      >
                        Zoom Out (-10%)
                      </button>
                      <button
                        type="button"
                        onClick={() => setZoomPct(100)}
                        className="w-full text-left px-3 py-1 hover:bg-[#91c9f7]"
                      >
                        Restore Default Zoom
                      </button>
                      <div className="my-1 border-t border-[#d4d4d4]" />
                      <button
                        type="button"
                        onClick={() => {
                          const next = !showStatusBar;
                          setShowStatusBar(next);
                          persistState({ showStatusBar: next });
                          setOpenMenu(null);
                        }}
                        className="w-full text-left px-3 py-1 hover:bg-[#91c9f7]"
                      >
                        {showStatusBar ? "✓ Status Bar" : "Status Bar"}
                      </button>
                    </>
                  )}
                  {key === "help" && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowAbout(true);
                        setOpenMenu(null);
                      }}
                      className="w-full text-left px-3 py-1 hover:bg-[#91c9f7]"
                    >
                      About Slateboard (Win32)
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 pr-1">
          <span className="text-[11px] text-[#555555]">{isDirty ? `*${docTitle}` : docTitle}</span>
          {navigate && (
            <button
              type="button"
              onClick={() => navigate("/notepad")}
              className="text-[11px] text-[#0066cc] hover:underline px-1"
            >
              WinUI ↗
            </button>
          )}
        </div>
      </div>

      {/* Optional Find & Replace Strip */}
      {showFindBar && (
        <div
          style={{ background: "#f0f0f0", borderBottom: "1px solid #cccccc" }}
          className="px-3 py-1.5 flex flex-wrap items-center gap-2 shrink-0"
        >
          <input
            type="text"
            value={findQuery}
            onChange={(e) => setFindQuery(e.target.value)}
            placeholder="Find..."
            className="h-[22px] w-[140px] px-1.5 bg-white border border-[#ababab] text-[11.5px] focus:outline-none focus:border-[#0078d7]"
          />
          <input
            type="text"
            value={replaceQuery}
            onChange={(e) => setReplaceQuery(e.target.value)}
            placeholder="Replace with..."
            className="h-[22px] w-[140px] px-1.5 bg-white border border-[#ababab] text-[11.5px] focus:outline-none focus:border-[#0078d7]"
          />
          <Win32Button onClick={handleFindNext}>Find Next</Win32Button>
          <Win32Button onClick={handleReplaceAll}>Replace All</Win32Button>
          <Win32Button onClick={() => setShowFindBar(false)}>Close</Win32Button>
        </div>
      )}

      {/* Main White Notepad Edit Surface */}
      <div className="flex-1 min-h-0 bg-white flex">
        <textarea
          ref={textareaRef}
          value={content}
          onChange={(e) => {
            applyContentChange(e.target.value);
            updateCursorFromEl(e.currentTarget);
          }}
          onClick={(e) => updateCursorFromEl(e.currentTarget)}
          onKeyUp={(e) => updateCursorFromEl(e.currentTarget)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
              e.preventDefault();
              handleSave();
            } else if (e.key === "F5") {
              e.preventDefault();
              handleInsertDate();
            }
          }}
          wrap={wordWrap ? "soft" : "off"}
          aria-label="Slateboard Win32 editor"
          style={{
            fontFamily,
            fontSize: `${Math.round((fontSize * zoomPct) / 100)}px`,
            background: "#ffffff",
            color: "#111111",
          }}
          className="w-full h-full p-3 resize-none border-0 outline-none leading-relaxed overflow-auto select-text"
        />
      </div>

      {/* Classic Win32 Status Bar */}
      {showStatusBar && (
        <div
          style={{ background: "#f0f0f0", borderTop: "1px solid #d4d4d4" }}
          className="h-[22px] px-3 flex items-center justify-between text-[11px] text-[#333333] shrink-0"
        >
          <div className="flex items-center gap-3">
            <span>
              Ln {cursorPos.line}, Col {cursorPos.col}
            </span>
            <span>{wordCount} words</span>
          </div>
          <div className="flex items-center divide-x divide-[#cfcfcf]">
            <span className="px-2">{zoomPct}%</span>
            <span className="px-2">Windows (CRLF)</span>
            <span className="pl-2">UTF-8</span>
          </div>
        </div>
      )}

      {showAbout && (
        <div
          className="absolute inset-0 z-50 bg-black/20 flex items-center justify-center p-4"
          onClick={() => setShowAbout(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#f0f0f0",
              border: "1px solid #707070",
              boxShadow: "0 8px 24px rgba(0,0,0,0.28)",
            }}
            className="w-full max-w-[310px] p-4 space-y-3 text-[12px]"
          >
            <div className="font-semibold text-[13px] border-b border-[#d0d0d0] pb-1.5">
              About Slateboard (Win32)
            </div>
            <p className="leading-relaxed">
              Sodium Slateboard Classic (notepad.exe Compatibility Edition)
              <br />
              Build {SODIUM_BUILD}
            </p>
            <div className="flex justify-end">
              <Win32Button primary onClick={() => setShowAbout(false)}>
                OK
              </Win32Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
