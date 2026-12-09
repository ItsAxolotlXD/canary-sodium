import React, { useEffect, useMemo, useState } from "react";
import {
  Columns2,
  Download,
  Eye,
  FilePlus,
  FileText,
  Minus,
  Monitor,
  PenLine,
  Plus,
  Search,
  Trash2,
  WrapText,
  X,
} from "lucide-react";
import { showAppToast } from "../utils/toast";

interface SlateboardMetroProps {
  navigate?: (route: string, state?: unknown) => void;
  routeState?: unknown;
}

type LineEnding = "CRLF" | "LF";
type DocFormat = "plain" | "markdown";
type MetroViewMode = "edit" | "split" | "preview";

interface SlateboardTab {
  id: string;
  title: string;
  content: string;
  htmlContent: string;
  savedContent: string;
  dirty: boolean;
  lineEnding: LineEnding;
  format: DocFormat;
  encoding: string;
  zoom: number;
  undoStack: Array<{ content: string; htmlContent: string }>;
  redoStack: Array<{ content: string; htmlContent: string }>;
}

const TABS_STORAGE_KEY = "sparkle_notepad_tabs_v2";
const ACTIVE_TAB_STORAGE_KEY = "sparkle_notepad_active_tab_v2";

function createDefaultTab(index = 1): SlateboardTab {
  return {
    id: `slate-metro-${Date.now()}-${index}`,
    title: `Untitled ${index}.md`,
    content: "# Slateboard (Metro)\n\nStart writing distraction-free notes or Markdown drafts.",
    htmlContent: "",
    savedContent: "",
    dirty: false,
    lineEnding: "CRLF",
    format: "markdown",
    encoding: "UTF-8",
    zoom: 100,
    undoStack: [],
    redoStack: [],
  };
}

function loadSlateboardTabs(): SlateboardTab[] {
  if (typeof window === "undefined") return [createDefaultTab(1)];
  try {
    const raw = localStorage.getItem(TABS_STORAGE_KEY);
    if (!raw) return [createDefaultTab(1)];
    const parsed = JSON.parse(raw) as SlateboardTab[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [createDefaultTab(1)];
}

export const SlateboardMetro: React.FC<SlateboardMetroProps> = ({ navigate = () => {} }) => {
  const [tabs, setTabs] = useState<SlateboardTab[]>(() => loadSlateboardTabs());
  const [activeTabId, setActiveTabId] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(ACTIVE_TAB_STORAGE_KEY);
      if (saved) return saved;
    }
    return tabs[0]?.id || "";
  });
  const [viewMode, setViewMode] = useState<MetroViewMode>("edit");
  const [wordWrap, setWordWrap] = useState<boolean>(true);
  const [showFind, setShowFind] = useState<boolean>(false);
  const [findQuery, setFindQuery] = useState<string>("");
  const [replaceQuery, setReplaceQuery] = useState<string>("");

  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeTabId) || tabs[0],
    [activeTabId, tabs],
  );

  useEffect(() => {
    try {
      localStorage.setItem(TABS_STORAGE_KEY, JSON.stringify(tabs));
      if (activeTab) {
        localStorage.setItem(ACTIVE_TAB_STORAGE_KEY, activeTab.id);
      }
    } catch {
      // ignore storage errors
    }
  }, [activeTab, tabs]);

  const stats = useMemo(() => {
    const text = activeTab?.content || "";
    const chars = text.length;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const lines = text ? text.split(/\r?\n/).length : 1;
    return { chars, words, lines };
  }, [activeTab?.content]);

  const updateActiveContent = (nextContent: string) => {
    if (!activeTab) return;
    setTabs((prev) =>
      prev.map((tab) =>
        tab.id === activeTab.id
          ? {
              ...tab,
              content: nextContent,
              dirty: nextContent !== tab.savedContent,
            }
          : tab,
      ),
    );
  };

  const handleNewTab = () => {
    const next = createDefaultTab(tabs.length + 1);
    setTabs((prev) => [...prev, next]);
    setActiveTabId(next.id);
  };

  const handleCloseTab = (id: string) => {
    if (tabs.length <= 1) {
      showAppToast("At least one document tab must stay open", {
        appName: "Slateboard (Metro)",
      });
      return;
    }
    const nextTabs = tabs.filter((t) => t.id !== id);
    setTabs(nextTabs);
    if (activeTab?.id === id) {
      setActiveTabId(nextTabs[0].id);
    }
  };

  const handleDownload = () => {
    if (!activeTab) return;
    const blob = new Blob([activeTab.content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = activeTab.title || "note.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleReplaceAll = () => {
    if (!activeTab || !findQuery) return;
    const updated = activeTab.content.split(findQuery).join(replaceQuery);
    updateActiveContent(updated);
    showAppToast(`Replaced occurrences of "${findQuery}"`, {
      appName: "Slateboard (Metro)",
    });
  };

  const handleZoomDelta = (delta: number) => {
    if (!activeTab) return;
    setTabs((prev) =>
      prev.map((tab) =>
        tab.id === activeTab.id
          ? { ...tab, zoom: Math.min(200, Math.max(70, (tab.zoom || 100) + delta)) }
          : tab,
      ),
    );
  };

  const renderPreviewLines = (raw: string) => {
    return raw.split(/\r?\n/).map((line, index) => {
      if (line.startsWith("### ")) {
        return (
          <h3 key={index} className="text-lg font-semibold text-white mt-4 mb-1">
            {line.slice(4)}
          </h3>
        );
      }
      if (line.startsWith("## ")) {
        return (
          <h2 key={index} className="text-2xl font-light text-white mt-5 mb-2">
            {line.slice(3)}
          </h2>
        );
      }
      if (line.startsWith("# ")) {
        return (
          <h1 key={index} className="text-3xl font-light text-white mt-2 mb-3">
            {line.slice(2)}
          </h1>
        );
      }
      if (line.startsWith("- ") || line.startsWith("* ")) {
        return (
          <li key={index} className="ml-5 list-disc text-sm text-white/85 leading-relaxed">
            {line.slice(2)}
          </li>
        );
      }
      if (!line.trim()) {
        return <div key={index} className="h-3" />;
      }
      return (
        <p key={index} className="text-sm text-white/85 leading-relaxed">
          {line}
        </p>
      );
    });
  };

  return (
    <div
      data-testid="metro-app-slateboard"
      className="h-full w-full flex flex-col bg-[#0e1520] text-white select-none overflow-hidden rounded-none"
    >
      {/* Top Metro Cobalt Header */}
      <header className="shrink-0 px-6 py-3.5 bg-[#0072c6] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <FileText className="w-6 h-6 text-white shrink-0" />
          <h1 className="text-2xl font-light tracking-tight text-white">Slateboard</h1>
          <span className="text-xs uppercase tracking-[0.14em] text-white/85 font-semibold">
            {activeTab?.title}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleNewTab}
            className="px-3 py-1.5 bg-black/25 hover:bg-black/40 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 rounded-none cursor-pointer"
          >
            <FilePlus className="w-3.5 h-3.5" />
            <span>New Tab</span>
          </button>

          <button
            type="button"
            onClick={() => setShowFind((prev) => !prev)}
            className={`px-3 py-1.5 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 rounded-none cursor-pointer ${
              showFind ? "bg-white text-[#0072c6]" : "bg-black/25 hover:bg-black/40 text-white"
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Find</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="px-3 py-1.5 bg-black/25 hover:bg-black/40 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 rounded-none cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Save As</span>
          </button>

          <button
            type="button"
            onClick={() => navigate("/notepad")}
            className="px-3 py-1.5 bg-black/25 hover:bg-black/40 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 rounded-none cursor-pointer"
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>Desktop Slateboard</span>
          </button>
        </div>
      </header>

      {/* Tabs + View Ribbon */}
      <div className="shrink-0 px-6 py-2.5 bg-[#151e2c] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {tabs.map((tab) => (
            <div
              key={tab.id}
              className={`flex items-center gap-2 px-3 py-1.5 text-xs rounded-none ${
                tab.id === activeTab?.id
                  ? "bg-[#0072c6] text-white font-semibold"
                  : "bg-white/10 text-white/75 hover:bg-white/15"
              }`}
            >
              <button
                type="button"
                onClick={() => setActiveTabId(tab.id)}
                className="cursor-pointer"
              >
                {tab.title}
              </button>
              {tabs.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleCloseTab(tab.id)}
                  aria-label={`Close ${tab.title}`}
                  className="text-white/75 hover:text-white cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center border border-white/15">
            {(
              [
                { id: "edit", label: "Write", icon: PenLine },
                { id: "split", label: "Split", icon: Columns2 },
                { id: "preview", label: "Preview", icon: Eye },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setViewMode(id)}
                className={`px-2.5 py-1 text-xs font-semibold uppercase flex items-center gap-1 rounded-none cursor-pointer ${
                  viewMode === id ? "bg-[#0072c6] text-white" : "text-white/75 hover:text-white"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setWordWrap((prev) => !prev)}
            className={`px-2.5 py-1 text-xs font-semibold uppercase flex items-center gap-1 rounded-none cursor-pointer ${
              wordWrap ? "bg-[#0072c6] text-white" : "bg-white/10 text-white/75"
            }`}
          >
            <WrapText className="w-3.5 h-3.5" />
            <span>Wrap</span>
          </button>
        </div>
      </div>

      {/* Find & Replace Drawer */}
      {showFind && (
        <div className="shrink-0 px-6 py-2.5 bg-[#1b2738] border-b border-white/10 flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={findQuery}
            onChange={(e) => setFindQuery(e.target.value)}
            placeholder="Find..."
            aria-label="Find text"
            className="px-3 py-1.5 bg-[#0e1520] border border-white/20 text-xs text-white rounded-none"
          />
          <input
            type="text"
            value={replaceQuery}
            onChange={(e) => setReplaceQuery(e.target.value)}
            placeholder="Replace with..."
            aria-label="Replace text"
            className="px-3 py-1.5 bg-[#0e1520] border border-white/20 text-xs text-white rounded-none"
          />
          <button
            type="button"
            onClick={handleReplaceAll}
            className="px-3 py-1.5 bg-[#0072c6] hover:bg-[#0b84de] text-xs font-semibold uppercase rounded-none cursor-pointer"
          >
            Replace All
          </button>
          <button
            type="button"
            onClick={() => setShowFind(false)}
            aria-label="Close find bar"
            className="p-1.5 text-white/70 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Editor & Markdown Preview */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {viewMode !== "preview" && (
          <div
            className={`${
              viewMode === "split" ? "w-1/2 border-r border-white/15" : "w-full"
            } h-full bg-[#0c111a] flex`}
          >
            <textarea
              value={activeTab?.content || ""}
              onChange={(e) => updateActiveContent(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "F5") {
                  e.preventDefault();
                  updateActiveContent(
                    `${activeTab?.content || ""}${new Date().toLocaleTimeString()} ${new Date().toLocaleDateString()}`,
                  );
                }
              }}
              wrap={wordWrap ? "soft" : "off"}
              style={{ fontSize: `${Math.round(15 * ((activeTab?.zoom || 100) / 100))}px` }}
              aria-label="Slateboard Metro text editor"
              className="w-full h-full p-6 bg-transparent text-[#f1f5f9] font-mono leading-relaxed resize-none focus:outline-none rounded-none"
            />
          </div>
        )}

        {viewMode !== "edit" && (
          <div
            className={`${
              viewMode === "split" ? "w-1/2" : "w-full"
            } h-full bg-[#131b29] p-6 overflow-y-auto`}
          >
            {renderPreviewLines(activeTab?.content || "")}
          </div>
        )}
      </div>

      {/* Bottom Metro Status Ribbon */}
      <footer className="shrink-0 px-6 py-2 bg-[#151e2c] border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs text-white/75">
        <div className="flex items-center gap-4">
          <span>Lines: {stats.lines}</span>
          <span>Words: {stats.words}</span>
          <span>Chars: {stats.chars}</span>
        </div>
        <div className="flex items-center gap-2">
          <span>{activeTab?.encoding || "UTF-8"}</span>
          <span>•</span>
          <button
            type="button"
            onClick={() => handleZoomDelta(-10)}
            aria-label="Zoom out"
            className="p-1 hover:bg-white/10 rounded-none cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span>{activeTab?.zoom || 100}%</span>
          <button
            type="button"
            onClick={() => handleZoomDelta(10)}
            aria-label="Zoom in"
            className="p-1 hover:bg-white/10 rounded-none cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </footer>
    </div>
  );
};
