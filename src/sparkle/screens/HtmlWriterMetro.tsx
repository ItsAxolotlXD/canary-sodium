import React, { useEffect, useMemo, useState } from "react";
import {
  Code2,
  Columns2,
  Download,
  Eye,
  FilePlus2,
  LayoutTemplate,
  Monitor,
  Play,
  Smartphone,
  Tablet,
  Terminal,
  Trash2,
} from "lucide-react";
import { showAppToast } from "../utils/toast";

interface HtmlWriterMetroProps {
  navigate?: (route: string, state?: unknown) => void;
  routeState?: unknown;
}

interface HtmlDocumentItem {
  id: string;
  name: string;
  content: string;
  updatedAt: number;
}

type ViewMode = "split" | "code" | "preview";
type ViewportPreset = "full" | "desktop" | "tablet" | "mobile";

const STORAGE_KEY = "sparkle_html_writer_files_v1";
const ACTIVE_ID_KEY = "sparkle_html_writer_active_id_v1";

const DEFAULT_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Metro Studio Page</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      font-family: "Segoe UI", system-ui, sans-serif;
      background: #0f172a;
      color: #ffffff;
    }
    .tile {
      padding: 32px;
      background: #2b579a;
      max-width: 460px;
    }
    button {
      margin-top: 16px;
      padding: 10px 18px;
      border: 0;
      background: #ffffff;
      color: #0f172a;
      font-weight: 600;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <div class="tile">
    <h1>HTML Writer (Metro)</h1>
    <p>Edit live HTML, CSS, and JavaScript in full-screen Metro split studio.</p>
    <button onclick="document.querySelector('h1').textContent = 'Updated!'">Test Script</button>
  </div>
</body>
</html>`;

const STARTER_TEMPLATES: Array<{ id: string; label: string; filename: string; content: string }> = [
  {
    id: "metro-tile",
    label: "Metro Card",
    filename: "metro-card.html",
    content: DEFAULT_HTML,
  },
  {
    id: "counter",
    label: "Interactive Counter",
    filename: "counter.html",
    content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>
    body { font-family: "Segoe UI", sans-serif; display: grid; place-items: center; min-height: 100vh; margin: 0; background: #111827; color: #f8fafc; }
    .box { background: #1e293b; padding: 28px; text-align: center; }
    button { padding: 10px 20px; border: 0; background: #2b579a; color: white; font-size: 16px; cursor: pointer; }
  </style>
</head>
<body>
  <div class="box">
    <h2 id="count">0</h2>
    <button onclick="const el = document.getElementById('count'); el.textContent = Number(el.textContent) + 1;">Increment</button>
  </div>
</body>
</html>`,
  },
];

function loadHtmlDocuments(): HtmlDocumentItem[] {
  if (typeof window === "undefined") {
    return [
      { id: "metro-doc-1", name: "index.html", content: DEFAULT_HTML, updatedAt: Date.now() },
    ];
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [
        { id: "metro-doc-1", name: "index.html", content: DEFAULT_HTML, updatedAt: Date.now() },
      ];
    }
    const parsed = JSON.parse(raw) as HtmlDocumentItem[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [{ id: "metro-doc-1", name: "index.html", content: DEFAULT_HTML, updatedAt: Date.now() }];
}

export const HtmlWriterMetro: React.FC<HtmlWriterMetroProps> = ({ navigate = () => {} }) => {
  const [docs, setDocs] = useState<HtmlDocumentItem[]>(() => loadHtmlDocuments());
  const [activeId, setActiveId] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(ACTIVE_ID_KEY);
      if (saved) return saved;
    }
    return docs[0]?.id || "metro-doc-1";
  });
  const [viewMode, setViewMode] = useState<ViewMode>("split");
  const [viewportPreset, setViewportPreset] = useState<ViewportPreset>("full");
  const [runNonce, setRunNonce] = useState<number>(0);
  const [showTemplates, setShowTemplates] = useState<boolean>(false);

  const activeDoc = useMemo(() => docs.find((d) => d.id === activeId) || docs[0], [activeId, docs]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(docs));
      if (activeDoc) {
        localStorage.setItem(ACTIVE_ID_KEY, activeDoc.id);
      }
    } catch {
      // ignore storage errors
    }
  }, [activeDoc, docs]);

  const handleUpdateContent = (nextContent: string) => {
    if (!activeDoc) return;
    setDocs((prev) =>
      prev.map((d) =>
        d.id === activeDoc.id ? { ...d, content: nextContent, updatedAt: Date.now() } : d,
      ),
    );
  };

  const handleNewDocument = () => {
    const idx = docs.length + 1;
    const nextDoc: HtmlDocumentItem = {
      id: `html-metro-${Date.now()}`,
      name: `page-${idx}.html`,
      content: DEFAULT_HTML,
      updatedAt: Date.now(),
    };
    setDocs((prev) => [...prev, nextDoc]);
    setActiveId(nextDoc.id);
    showAppToast(`Created ${nextDoc.name}`, { appName: "HTML Writer (Metro)" });
  };

  const handleDeleteActive = () => {
    if (docs.length <= 1 || !activeDoc) {
      showAppToast("At least one document must remain open", {
        appName: "HTML Writer (Metro)",
      });
      return;
    }
    const remaining = docs.filter((d) => d.id !== activeDoc.id);
    setDocs(remaining);
    setActiveId(remaining[0].id);
  };

  const handleDownload = () => {
    if (!activeDoc) return;
    const blob = new Blob([activeDoc.content], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = activeDoc.name.endsWith(".html") ? activeDoc.name : `${activeDoc.name}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleApplyTemplate = (tpl: (typeof STARTER_TEMPLATES)[number]) => {
    if (!activeDoc) return;
    handleUpdateContent(tpl.content);
    setShowTemplates(false);
    setRunNonce((n) => n + 1);
    showAppToast(`Loaded template "${tpl.label}"`, { appName: "HTML Writer (Metro)" });
  };

  const previewWidthClass =
    viewportPreset === "mobile"
      ? "w-[375px]"
      : viewportPreset === "tablet"
        ? "w-[768px]"
        : viewportPreset === "desktop"
          ? "w-[1120px]"
          : "w-full";

  return (
    <div
      data-testid="metro-app-html-writer"
      className="h-full w-full flex flex-col bg-[#11151d] text-white select-none overflow-hidden rounded-none"
    >
      {/* Top Metro Royal Blue Header */}
      <header className="shrink-0 px-6 py-3.5 bg-[#2b579a] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Code2 className="w-6 h-6 text-white shrink-0" />
          <h1 className="text-2xl font-light tracking-tight text-white">HTML Writer</h1>
          <span className="text-xs uppercase tracking-[0.14em] text-white/80 font-semibold">
            {activeDoc?.name}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleNewDocument}
            className="px-3 py-1.5 bg-black/25 hover:bg-black/40 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 rounded-none cursor-pointer"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>New</span>
          </button>

          <button
            type="button"
            onClick={() => setShowTemplates((prev) => !prev)}
            className={`px-3 py-1.5 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 rounded-none cursor-pointer ${
              showTemplates ? "bg-white text-[#2b579a]" : "bg-black/25 hover:bg-black/40 text-white"
            }`}
          >
            <LayoutTemplate className="w-3.5 h-3.5" />
            <span>Templates</span>
          </button>

          <button
            type="button"
            onClick={() => setRunNonce((n) => n + 1)}
            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 rounded-none cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Run</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="px-3 py-1.5 bg-black/25 hover:bg-black/40 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 rounded-none cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>

          <button
            type="button"
            onClick={() => navigate("/html-writer")}
            className="px-3 py-1.5 bg-black/25 hover:bg-black/40 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 rounded-none cursor-pointer"
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>Desktop Studio</span>
          </button>
        </div>
      </header>

      {/* File Tabs + View Mode Command Bar */}
      <div className="shrink-0 px-6 py-2.5 bg-[#161c26] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {docs.map((doc) => (
            <button
              key={doc.id}
              type="button"
              onClick={() => setActiveId(doc.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-none cursor-pointer transition-colors ${
                doc.id === activeDoc?.id
                  ? "bg-[#2b579a] text-white"
                  : "bg-white/10 text-white/75 hover:bg-white/15"
              }`}
            >
              {doc.name}
            </button>
          ))}
          {docs.length > 1 && (
            <button
              type="button"
              onClick={handleDeleteActive}
              aria-label="Delete active file"
              className="p-1.5 bg-white/10 hover:bg-red-600 text-white/80 hover:text-white rounded-none cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center border border-white/15">
            {(
              [
                { id: "split", label: "Split", icon: Columns2 },
                { id: "code", label: "Code", icon: Terminal },
                { id: "preview", label: "Preview", icon: Eye },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setViewMode(id)}
                className={`px-2.5 py-1 text-xs font-semibold uppercase flex items-center gap-1 rounded-none cursor-pointer ${
                  viewMode === id
                    ? "bg-[#2b579a] text-white"
                    : "bg-transparent text-white/70 hover:text-white"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center border border-white/15">
            <button
              type="button"
              onClick={() => setViewportPreset("full")}
              aria-label="Full width preview"
              className={`px-2 py-1 text-[11px] uppercase rounded-none cursor-pointer ${
                viewportPreset === "full" ? "bg-[#2b579a] text-white" : "text-white/70"
              }`}
            >
              Full
            </button>
            <button
              type="button"
              onClick={() => setViewportPreset("desktop")}
              aria-label="Desktop width preview"
              className={`p-1.5 rounded-none cursor-pointer ${
                viewportPreset === "desktop" ? "bg-[#2b579a] text-white" : "text-white/70"
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewportPreset("tablet")}
              aria-label="Tablet width preview"
              className={`p-1.5 rounded-none cursor-pointer ${
                viewportPreset === "tablet" ? "bg-[#2b579a] text-white" : "text-white/70"
              }`}
            >
              <Tablet className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewportPreset("mobile")}
              aria-label="Mobile width preview"
              className={`p-1.5 rounded-none cursor-pointer ${
                viewportPreset === "mobile" ? "bg-[#2b579a] text-white" : "text-white/70"
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Template Drawer */}
      {showTemplates && (
        <div className="shrink-0 px-6 py-3 bg-[#1b2330] border-b border-white/10 flex flex-wrap items-center gap-3">
          <span className="text-xs uppercase tracking-wider text-white/60 font-semibold">
            Starter Templates:
          </span>
          {STARTER_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => handleApplyTemplate(tpl)}
              className="px-3 py-1.5 bg-[#2b579a] hover:bg-[#366ac0] text-xs font-semibold rounded-none cursor-pointer"
            >
              {tpl.label}
            </button>
          ))}
        </div>
      )}

      {/* Split / Code / Preview Workspace */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {viewMode !== "preview" && (
          <div
            className={`${
              viewMode === "split" ? "w-1/2 border-r border-white/15" : "w-full"
            } h-full flex flex-col bg-[#0d1017]`}
          >
            <textarea
              value={activeDoc?.content || ""}
              onChange={(e) => handleUpdateContent(e.target.value)}
              spellCheck={false}
              aria-label="HTML source code editor"
              className="flex-1 w-full p-5 bg-[#0d1017] text-[#e2e8f0] font-mono text-[13px] leading-relaxed resize-none focus:outline-none rounded-none"
            />
          </div>
        )}

        {viewMode !== "code" && (
          <div
            className={`${
              viewMode === "split" ? "w-1/2" : "w-full"
            } h-full bg-[#1a202c] flex items-center justify-center overflow-auto p-3`}
          >
            <iframe
              key={`${activeDoc?.id}-${runNonce}`}
              title={activeDoc?.name || "HTML Preview"}
              sandbox="allow-scripts"
              srcDoc={activeDoc?.content || ""}
              className={`${previewWidthClass} max-w-full h-full bg-white border border-white/15 rounded-none`}
            />
          </div>
        )}
      </div>
    </div>
  );
};
