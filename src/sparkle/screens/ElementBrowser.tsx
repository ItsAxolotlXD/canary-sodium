import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Check,
  Clock,
  Compass,
  Download,
  ExternalLink,
  FileCode2,
  FolderOpen,
  Globe,
  History,
  Home,
  Lock,
  Minus,
  MoreHorizontal,
  Plus,
  RotateCw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { WindowTitleBarPortalContext } from "../components/WindowFrame";
import { SpinningRing } from "../components/SpinningRing";
import { useSettings } from "../hooks/useSettings";
import { showAppToast } from "../utils/toast";

export const ELEMENT_STORAGE_KEY = "sparkle_element_browser_v1";
export const ELEMENT_CACHE_BYTES_KEY = "sparkle_element_cache_bytes_v1";

type SearchEngineId = "google" | "bing" | "duckduckgo" | "wikipedia";

interface BrowserBookmark {
  id: string;
  title: string;
  url: string;
  addedAt: number;
}

interface BrowserHistoryItem {
  id: string;
  title: string;
  url: string;
  visitedAt: number;
}

interface BrowserDownloadItem {
  id: string;
  filename: string;
  url: string;
  sizeLabel: string;
  downloadedAt: number;
  status: "completed" | "in-progress";
}

interface BrowserSettings {
  searchEngine: SearchEngineId;
  showBookmarksBar: boolean;
  trackingPrevention: "basic" | "balanced" | "strict";
  homeUrl: string;
}

interface BrowserTab {
  id: string;
  title: string;
  url: string;
  history: string[];
  historyIndex: number;
  isLoading: boolean;
  iframeKey: number;
  zoom: number;
}

interface StoredBrowserState {
  bookmarks: BrowserBookmark[];
  history: BrowserHistoryItem[];
  downloads: BrowserDownloadItem[];
  settings: BrowserSettings;
}

const DEFAULT_BOOKMARKS: BrowserBookmark[] = [
  {
    id: "bm-wiki",
    title: "Wikipedia",
    url: "https://en.m.wikipedia.org/wiki/Main_Page",
    addedAt: Date.now() - 86400000 * 4,
  },
  {
    id: "bm-whatbeats",
    title: "What Beats Rock",
    url: "https://www.whatbeatsrock.com/",
    addedAt: Date.now() - 86400000 * 3,
  },
  {
    id: "bm-infinite",
    title: "Infinite Crafts",
    url: "https://neal.fun/infinite-craft/",
    addedAt: Date.now() - 86400000 * 2,
  },
  {
    id: "bm-iphone",
    title: "Design Next iPhone",
    url: "https://neal.fun/design-the-next-iphone/",
    addedAt: Date.now() - 86400000,
  },
  {
    id: "bm-eagler",
    title: "Eaglercraft",
    url: "https://eaglercraft.com/",
    addedAt: Date.now() - 3600000 * 5,
  },
  {
    id: "bm-archive",
    title: "Internet Archive",
    url: "https://archive.org/",
    addedAt: Date.now() - 3600000 * 2,
  },
];

const DEFAULT_DOWNLOADS: BrowserDownloadItem[] = [
  {
    id: "dl-1",
    filename: "Sodium-Release-Notes-27.1.pdf",
    url: "element://downloads",
    sizeLabel: "2.4 MB",
    downloadedAt: Date.now() - 7200000,
    status: "completed",
  },
  {
    id: "dl-2",
    filename: "winui3-design-tokens.json",
    url: "element://settings",
    sizeLabel: "148 KB",
    downloadedAt: Date.now() - 3600000,
    status: "completed",
  },
];

const DEFAULT_BROWSER_SETTINGS: BrowserSettings = {
  searchEngine: "wikipedia",
  showBookmarksBar: true,
  trackingPrevention: "balanced",
  homeUrl: "element://newtab",
};

const SEARCH_ENGINES: Record<
  SearchEngineId,
  { label: string; buildUrl: (query: string) => string; domain: string }
> = {
  wikipedia: {
    label: "Wikipedia",
    domain: "en.m.wikipedia.org",
    buildUrl: (q) =>
      `https://en.m.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(q)}`,
  },
  duckduckgo: {
    label: "DuckDuckGo",
    domain: "duckduckgo.com",
    buildUrl: (q) => `https://duckduckgo.com/?q=${encodeURIComponent(q)}`,
  },
  bing: {
    label: "Bing",
    domain: "www.bing.com",
    buildUrl: (q) => `https://www.bing.com/search?q=${encodeURIComponent(q)}`,
  },
  google: {
    label: "Google",
    domain: "www.google.com",
    buildUrl: (q) => `https://www.google.com/search?igu=1&q=${encodeURIComponent(q)}`,
  },
};

function loadStoredBrowserState(): StoredBrowserState {
  if (typeof window === "undefined") {
    return {
      bookmarks: DEFAULT_BOOKMARKS,
      history: [],
      downloads: DEFAULT_DOWNLOADS,
      settings: DEFAULT_BROWSER_SETTINGS,
    };
  }
  try {
    const raw = localStorage.getItem(ELEMENT_STORAGE_KEY);
    if (!raw) {
      return {
        bookmarks: DEFAULT_BOOKMARKS,
        history: [],
        downloads: DEFAULT_DOWNLOADS,
        settings: DEFAULT_BROWSER_SETTINGS,
      };
    }
    const parsed = JSON.parse(raw) as Partial<StoredBrowserState>;
    return {
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : DEFAULT_BOOKMARKS,
      history: Array.isArray(parsed.history) ? parsed.history : [],
      downloads: Array.isArray(parsed.downloads) ? parsed.downloads : DEFAULT_DOWNLOADS,
      settings: {
        ...DEFAULT_BROWSER_SETTINGS,
        ...(parsed.settings || {}),
      },
    };
  } catch {
    return {
      bookmarks: DEFAULT_BOOKMARKS,
      history: [],
      downloads: DEFAULT_DOWNLOADS,
      settings: DEFAULT_BROWSER_SETTINGS,
    };
  }
}

function saveStoredBrowserState(state: StoredBrowserState): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(ELEMENT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues
  }
}

function deriveTabTitle(rawUrl: string): string {
  const lower = rawUrl.toLowerCase();
  if (lower === "element://newtab") return "New Tab";
  if (lower === "element://bookmarks") return "Favorites & Bookmarks";
  if (lower === "element://history") return "Browsing History";
  if (lower === "element://downloads") return "Downloads";
  if (lower === "element://settings") return "Element Settings";
  try {
    const parsed = new URL(rawUrl);
    return parsed.hostname.replace(/^www\./, "") || rawUrl;
  } catch {
    return rawUrl || "New Tab";
  }
}

function normalizeOmniboxInput(rawInput: string, searchEngine: SearchEngineId): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return "element://newtab";
  if (/^element:\/\//i.test(trimmed)) {
    const slug = trimmed.replace(/^element:\/\//i, "").toLowerCase();
    if (["newtab", "bookmarks", "history", "downloads", "settings"].includes(slug)) {
      return `element://${slug}`;
    }
    return "element://newtab";
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  if (!trimmed.includes(" ") && /^[a-z0-9-]+(\.[a-z0-9-]+)+([/:?#].*)?$/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return SEARCH_ENGINES[searchEngine].buildUrl(trimmed);
}

function getDomainLabel(rawUrl: string): string {
  if (rawUrl.startsWith("element://")) return rawUrl;
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, "");
  } catch {
    return rawUrl;
  }
}

const ElementGlyph: React.FC<{ className?: string }> = ({ className = "w-4 h-4" }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="element-tab-grad-a" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#38bdf8" />
        <stop offset="55%" stopColor="#0284c7" />
        <stop offset="100%" stopColor="#0f766e" />
      </linearGradient>
      <linearGradient id="element-tab-grad-b" x1="20%" y1="0%" x2="80%" y2="100%">
        <stop offset="0%" stopColor="#a5f3fc" />
        <stop offset="100%" stopColor="#0ea5e9" />
      </linearGradient>
    </defs>
    <circle cx="12" cy="12" r="10" fill="url(#element-tab-grad-a)" />
    <path
      d="M5.5 11.2c1.2-3.4 4.8-5.3 8.4-4.5 2.7.6 4.7 2.8 5 5.4H10.8c-.4 1.9 1 3.6 3.1 3.6 1.5 0 2.9-.7 3.8-1.7l2 1.8c-1.5 1.8-3.8 2.9-6.3 2.9-4.5 0-8-3.4-7.9-7.5z"
      fill="url(#element-tab-grad-b)"
    />
  </svg>
);

export const ElementBrowser: React.FC<{
  navigate?: (path: string, state?: unknown) => void;
  routeState?: { initialUrl?: string } | null;
}> = ({ routeState }) => {
  const { settings: osSettings } = useSettings();
  const isDark = osSettings.theme !== "light";
  const { titleBarSlotEl, isInsideWindowFrame } = useContext(WindowTitleBarPortalContext);

  const [stored, setStored] = useState<StoredBrowserState>(loadStoredBrowserState);
  const [tabs, setTabs] = useState<BrowserTab[]>(() => {
    const startUrl = routeState?.initialUrl || "element://newtab";
    return [
      {
        id: "el-tab-1",
        title: deriveTabTitle(startUrl),
        url: startUrl,
        history: [startUrl],
        historyIndex: 0,
        isLoading: !startUrl.startsWith("element://"),
        iframeKey: 1,
        zoom: 100,
      },
    ];
  });
  const [activeTabId, setActiveTabId] = useState<string>("el-tab-1");
  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0];

  const [omniboxValue, setOmniboxValue] = useState<string>(activeTab?.url || "element://newtab");
  const [newTabSearch, setNewTabSearch] = useState("");
  const [isFindOpen, setIsFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState("");
  const [showSiteInfo, setShowSiteInfo] = useState(false);
  const [showOverflowMenu, setShowOverflowMenu] = useState(false);
  const [bookmarkSearch, setBookmarkSearch] = useState("");
  const [historySearch, setHistorySearch] = useState("");
  const [newBookmarkTitle, setNewBookmarkTitle] = useState("");
  const [newBookmarkUrl, setNewBookmarkUrl] = useState("");
  const [newTabCounter, setNewTabCounter] = useState(2);

  const omniboxInputRef = useRef<HTMLInputElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    saveStoredBrowserState(stored);
  }, [stored]);

  useEffect(() => {
    if (activeTab) {
      setOmniboxValue(activeTab.url === "element://newtab" ? "" : activeTab.url);
    }
  }, [activeTab?.id, activeTab?.url]);

  useEffect(() => {
    if (routeState?.initialUrl && activeTab) {
      navigateTabToUrl(activeTab.id, routeState.initialUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeState?.initialUrl]);

  useEffect(() => {
    try {
      const prev = Number(localStorage.getItem(ELEMENT_CACHE_BYTES_KEY) || "0");
      const baseline = Math.max(prev, 18 * 1024 * 1024);
      localStorage.setItem(ELEMENT_CACHE_BYTES_KEY, String(baseline));
    } catch {
      // ignore
    }
  }, []);

  const bumpBrowserCacheMetric = () => {
    try {
      const prev = Number(localStorage.getItem(ELEMENT_CACHE_BYTES_KEY) || "18874368");
      localStorage.setItem(ELEMENT_CACHE_BYTES_KEY, String(prev + 420 * 1024));
    } catch {
      // ignore
    }
  };

  const recordHistory = (url: string, title: string) => {
    if (url.startsWith("element://")) return;
    setStored((prev) => ({
      ...prev,
      history: [
        {
          id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title,
          url,
          visitedAt: Date.now(),
        },
        ...prev.history,
      ].slice(0, 120),
    }));
  };

  const navigateTabToUrl = (tabId: string, rawInput: string) => {
    const resolved = normalizeOmniboxInput(rawInput, stored.settings.searchEngine);
    const derivedTitle = deriveTabTitle(resolved);
    const isInternal = resolved.startsWith("element://");

    setTabs((prev) =>
      prev.map((tab) => {
        if (tab.id !== tabId) return tab;
        const truncatedHistory = tab.history.slice(0, tab.historyIndex + 1);
        const nextHistory =
          truncatedHistory[truncatedHistory.length - 1] === resolved
            ? truncatedHistory
            : [...truncatedHistory, resolved];
        return {
          ...tab,
          url: resolved,
          title: derivedTitle,
          history: nextHistory,
          historyIndex: nextHistory.length - 1,
          isLoading: !isInternal,
          iframeKey: tab.iframeKey + 1,
        };
      }),
    );

    if (!isInternal) {
      recordHistory(resolved, derivedTitle);
      bumpBrowserCacheMetric();
    }
    setShowSiteInfo(false);
    setShowOverflowMenu(false);
  };

  const createNewTab = (initialUrl = "element://newtab") => {
    const nextNum = newTabCounter;
    setNewTabCounter((n) => n + 1);
    const id = `el-tab-${Date.now()}-${nextNum}`;
    const resolved = normalizeOmniboxInput(initialUrl, stored.settings.searchEngine);
    const isInternal = resolved.startsWith("element://");
    const newTab: BrowserTab = {
      id,
      title: deriveTabTitle(resolved),
      url: resolved,
      history: [resolved],
      historyIndex: 0,
      isLoading: !isInternal,
      iframeKey: 1,
      zoom: 100,
    };
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(id);
    if (!isInternal) {
      recordHistory(resolved, newTab.title);
    }
  };

  const closeTab = (tabId: string) => {
    if (tabs.length <= 1) {
      // Reset single remaining tab to New Tab like Edge
      navigateTabToUrl(tabId, "element://newtab");
      return;
    }
    const idx = tabs.findIndex((t) => t.id === tabId);
    const remaining = tabs.filter((t) => t.id !== tabId);
    setTabs(remaining);
    if (activeTabId === tabId) {
      const nextActive = remaining[Math.max(0, idx - 1)] || remaining[0];
      if (nextActive) setActiveTabId(nextActive.id);
    }
  };

  const goBack = () => {
    if (!activeTab || activeTab.historyIndex <= 0) return;
    const nextIdx = activeTab.historyIndex - 1;
    const targetUrl = activeTab.history[nextIdx];
    const isInternal = targetUrl.startsWith("element://");
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTab.id
          ? {
              ...t,
              url: targetUrl,
              title: deriveTabTitle(targetUrl),
              historyIndex: nextIdx,
              isLoading: !isInternal,
              iframeKey: t.iframeKey + 1,
            }
          : t,
      ),
    );
  };

  const goForward = () => {
    if (!activeTab || activeTab.historyIndex >= activeTab.history.length - 1) return;
    const nextIdx = activeTab.historyIndex + 1;
    const targetUrl = activeTab.history[nextIdx];
    const isInternal = targetUrl.startsWith("element://");
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTab.id
          ? {
              ...t,
              url: targetUrl,
              title: deriveTabTitle(targetUrl),
              historyIndex: nextIdx,
              isLoading: !isInternal,
              iframeKey: t.iframeKey + 1,
            }
          : t,
      ),
    );
  };

  const reloadActiveTab = () => {
    if (!activeTab) return;
    const isInternal = activeTab.url.startsWith("element://");
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTab.id ? { ...t, isLoading: !isInternal, iframeKey: t.iframeKey + 1 } : t,
      ),
    );
  };

  const adjustZoom = (delta: number) => {
    if (!activeTab) return;
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTab.id
          ? { ...t, zoom: delta === 0 ? 100 : Math.min(175, Math.max(50, t.zoom + delta)) }
          : t,
      ),
    );
  };

  const isCurrentBookmarked = useMemo(() => {
    if (!activeTab) return false;
    return stored.bookmarks.some((b) => b.url === activeTab.url);
  }, [activeTab, stored.bookmarks]);

  const toggleCurrentBookmark = () => {
    if (!activeTab || activeTab.url === "element://newtab") return;
    if (isCurrentBookmarked) {
      setStored((prev) => ({
        ...prev,
        bookmarks: prev.bookmarks.filter((b) => b.url !== activeTab.url),
      }));
      showAppToast("Removed from Favorites", { source: "element" });
    } else {
      setStored((prev) => ({
        ...prev,
        bookmarks: [
          {
            id: `bm-${Date.now()}`,
            title: activeTab.title || getDomainLabel(activeTab.url),
            url: activeTab.url,
            addedAt: Date.now(),
          },
          ...prev.bookmarks,
        ],
      }));
      showAppToast("Added to Favorites", { source: "element" });
    }
  };

  const savePageSnapshotDownload = () => {
    if (!activeTab) return;
    const domainSlug = getDomainLabel(activeTab.url).replace(/[^a-z0-9.-]/gi, "_");
    const filename = `${domainSlug || "page"}-snapshot.html`;
    const newItem: BrowserDownloadItem = {
      id: `dl-${Date.now()}`,
      filename,
      url: activeTab.url,
      sizeLabel: "42 KB",
      downloadedAt: Date.now(),
      status: "completed",
    };
    setStored((prev) => ({
      ...prev,
      downloads: [newItem, ...prev.downloads],
    }));
    const blob = new Blob(
      [
        `<!-- Saved from Element Browser -->\n<html><head><title>${activeTab.title}</title></head><body><h1>${activeTab.title}</h1><p>Source URL: <a href="${activeTab.url}">${activeTab.url}</a></p><p>Captured on ${new Date().toISOString()}</p></body></html>`,
      ],
      { type: "text/html;charset=utf-8" },
    );
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    URL.revokeObjectURL(link.href);
    showAppToast(`Saved ${filename}`, { source: "element" });
  };

  const handleBrowserKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "l") {
      e.preventDefault();
      omniboxInputRef.current?.focus();
      omniboxInputRef.current?.select();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") {
      e.preventDefault();
      setIsFindOpen((v) => !v);
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "t") {
      e.preventDefault();
      createNewTab();
    }
  };

  const canGoBack = Boolean(activeTab && activeTab.historyIndex > 0);
  const canGoForward = Boolean(activeTab && activeTab.historyIndex < activeTab.history.length - 1);
  const isInternalUrl = activeTab?.url.startsWith("element://") ?? true;

  const tabStripContent = (
    <div
      className={`flex items-end min-w-0 h-full select-none ${
        isInsideWindowFrame
          ? "flex-1 pr-2"
          : "h-[40px] px-2 pt-1.5 bg-[#e8eaed] dark:bg-[#1f2228] border-b border-black/[0.06] dark:border-white/[0.06]"
      }`}
    >
      <div className="h-[34px] flex items-center pl-2 pr-1.5 shrink-0">
        <ElementGlyph className="w-[18px] h-[18px]" />
      </div>

      <div
        role="tablist"
        aria-label="Element Browser tabs"
        className="flex items-end gap-1 min-w-0 overflow-x-auto no-scrollbar"
      >
        {tabs.map((tab) => {
          const isSelected = tab.id === activeTab?.id;
          return (
            <div
              key={tab.id}
              data-window-no-drag="true"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTabId(tab.id)}
              onAuxClick={(e) => {
                if (e.button === 1) {
                  e.preventDefault();
                  closeTab(tab.id);
                }
              }}
              style={{ minWidth: tabs.length > 4 ? 110 : 165, maxWidth: 220 }}
              className={`group relative h-[34px] shrink-0 px-2.5 rounded-t-[8px] flex items-center gap-2 cursor-pointer transition-colors border outline-none ${
                isSelected
                  ? "bg-[#f9fafb] dark:bg-[#2b2f37] text-[#111827] dark:text-[#f3f4f6] border-b-0 border-black/[0.08] dark:border-white/[0.08] z-10 shadow-xs"
                  : "border-transparent text-black/70 dark:text-white/75 hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
              }`}
            >
              {tab.isLoading ? (
                <RotateCw className="w-3.5 h-3.5 animate-spin text-[#0078d4] dark:text-[#4cc2ff] shrink-0" />
              ) : tab.url.startsWith("element://") ? (
                <Sparkles className="w-3.5 h-3.5 text-[#0078d4] dark:text-[#4cc2ff] shrink-0" />
              ) : (
                <Globe className="w-3.5 h-3.5 text-[#0078d4] dark:text-[#4cc2ff] shrink-0" />
              )}
              <span className="text-[12px] font-medium truncate flex-1">{tab.title}</span>
              <button
                type="button"
                data-window-no-drag="true"
                onClick={(e) => {
                  e.stopPropagation();
                  closeTab(tab.id);
                }}
                aria-label={`Close tab ${tab.title}`}
                className="w-5 h-5 rounded-[4px] flex items-center justify-center opacity-70 group-hover:opacity-100 hover:bg-black/10 dark:hover:bg-white/15 shrink-0 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          );
        })}

        <button
          type="button"
          data-window-no-drag="true"
          onClick={() => createNewTab()}
          aria-label="New tab"
          title="New tab (Ctrl+T)"
          className="w-[30px] h-[30px] mb-[2px] ml-0.5 rounded-[6px] flex items-center justify-center text-black/70 dark:text-white/80 hover:bg-black/[0.06] dark:hover:bg-white/[0.1] shrink-0 cursor-pointer transition-colors"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  const filteredBookmarks = stored.bookmarks.filter(
    (b) =>
      !bookmarkSearch.trim() ||
      b.title.toLowerCase().includes(bookmarkSearch.toLowerCase()) ||
      b.url.toLowerCase().includes(bookmarkSearch.toLowerCase()),
  );

  const filteredHistory = stored.history.filter(
    (h) =>
      !historySearch.trim() ||
      h.title.toLowerCase().includes(historySearch.toLowerCase()) ||
      h.url.toLowerCase().includes(historySearch.toLowerCase()),
  );

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      onKeyDown={handleBrowserKeyDown}
      className={`${isDark ? "dark" : ""} w-full ${
        isInsideWindowFrame
          ? "h-full"
          : "h-[calc(100vh-64px)] min-h-[580px] rounded-[10px] border border-black/10 dark:border-white/10"
      } flex flex-col overflow-hidden bg-[#f9fafb] dark:bg-[#202329] text-[#111827] dark:text-[#f3f4f6] select-none outline-none`}
    >
      {/* 1. Tab Strip (Portal to WindowFrame Title Bar or standalone header) */}
      {isInsideWindowFrame && titleBarSlotEl
        ? createPortal(tabStripContent, titleBarSlotEl)
        : !isInsideWindowFrame
          ? tabStripContent
          : null}

      {/* 2. WinUI 3 Address & Navigation Toolbar */}
      <div className="relative z-20 px-2.5 py-1.5 bg-[#f9fafb] dark:bg-[#2b2f37] border-b border-black/[0.07] dark:border-white/[0.07] flex items-center gap-1.5 shrink-0">
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            disabled={!canGoBack}
            onClick={goBack}
            title="Back"
            aria-label="Back"
            className="w-8 h-8 rounded-[6px] flex items-center justify-center hover:bg-black/[0.05] dark:hover:bg-white/[0.08] disabled:opacity-35 disabled:pointer-events-none cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!canGoForward}
            onClick={goForward}
            title="Forward"
            aria-label="Forward"
            className="w-8 h-8 rounded-[6px] flex items-center justify-center hover:bg-black/[0.05] dark:hover:bg-white/[0.08] disabled:opacity-35 disabled:pointer-events-none cursor-pointer transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={reloadActiveTab}
            title="Reload"
            aria-label="Reload"
            className="w-8 h-8 rounded-[6px] flex items-center justify-center hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer transition-colors"
          >
            <RotateCw className={`w-3.5 h-3.5 ${activeTab?.isLoading ? "animate-spin" : ""}`} />
          </button>
          <button
            type="button"
            onClick={() => activeTab && navigateTabToUrl(activeTab.id, stored.settings.homeUrl)}
            title="Home"
            aria-label="Home"
            className="hidden sm:flex w-8 h-8 rounded-[6px] items-center justify-center hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer transition-colors"
          >
            <Home className="w-4 h-4" />
          </button>
        </div>

        {/* Omnibox */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!activeTab) return;
            navigateTabToUrl(activeTab.id, omniboxValue || "element://newtab");
          }}
          className="relative flex-1 min-w-0 flex items-center"
        >
          <button
            type="button"
            onClick={() => setShowSiteInfo((v) => !v)}
            title="View site information"
            aria-label="View site information"
            className="absolute left-1.5 w-7 h-7 rounded-full flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:bg-black/[0.06] dark:hover:bg-white/[0.1] cursor-pointer z-10"
          >
            {isInternalUrl ? (
              <ShieldCheck className="w-3.5 h-3.5 text-[#0078d4] dark:text-[#4cc2ff]" />
            ) : (
              <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            )}
          </button>

          <input
            ref={omniboxInputRef}
            type="text"
            aria-label="Address bar"
            value={omniboxValue}
            onChange={(e) => setOmniboxValue(e.target.value)}
            onFocus={(e) => e.target.select()}
            placeholder={`Search ${SEARCH_ENGINES[stored.settings.searchEngine].label} or enter web address`}
            className="w-full h-[34px] pl-9 pr-16 rounded-full bg-black/[0.045] dark:bg-[#1b1e24] border border-black/[0.08] dark:border-white/[0.09] focus:border-[#0078d4] dark:focus:border-[#4cc2ff] focus:bg-white dark:focus:bg-[#17191f] text-[13px] outline-none transition-all select-text"
          />

          <div className="absolute right-1.5 flex items-center gap-0.5">
            {activeTab && activeTab.zoom !== 100 && (
              <button
                type="button"
                onClick={() => adjustZoom(0)}
                title="Reset zoom to 100%"
                className="px-1.5 h-6 rounded-full text-[11px] font-medium bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.12] cursor-pointer"
              >
                {activeTab.zoom}%
              </button>
            )}
            <button
              type="button"
              onClick={toggleCurrentBookmark}
              disabled={!activeTab || activeTab.url === "element://newtab"}
              title={isCurrentBookmarked ? "Edit favorite" : "Add this page to favorites"}
              aria-label="Bookmark current page"
              className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.1] disabled:opacity-35 cursor-pointer"
            >
              {isCurrentBookmarked ? (
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              ) : (
                <Star className="w-3.5 h-3.5 text-neutral-600 dark:text-neutral-300" />
              )}
            </button>
          </div>

          {/* Site Info Popover */}
          <AnimatePresence>
            {showSiteInfo && activeTab && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="absolute left-0 top-[40px] w-72 rounded-[10px] bg-white dark:bg-[#2c313a] border border-black/10 dark:border-white/10 shadow-xl p-3.5 z-50 text-xs space-y-2"
              >
                <div className="flex items-center gap-2 font-semibold text-[13px]">
                  <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>
                    {isInternalUrl ? "Element Browser System Page" : "Connection is secure"}
                  </span>
                </div>
                <p className="text-[11px] text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  {isInternalUrl
                    ? "Verified built-in Element page running inside your isolated Sodium environment."
                    : `Tracking prevention (${stored.settings.trackingPrevention}) is active for ${getDomainLabel(activeTab.url)}.`}
                </p>
                {!isInternalUrl && (
                  <div className="pt-1 flex items-center justify-between border-t border-black/10 dark:border-white/10">
                    <a
                      href={activeTab.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#0078d4] dark:text-[#4cc2ff] hover:underline flex items-center gap-1"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Open externally</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setShowSiteInfo(false)}
                      className="px-2 py-0.5 rounded bg-black/5 dark:bg-white/10 hover:bg-black/10 cursor-pointer"
                    >
                      Done
                    </button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </form>

        {/* Right Toolbar Actions */}
        <div className="relative flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => activeTab && navigateTabToUrl(activeTab.id, "element://bookmarks")}
            title="Favorites"
            aria-label="Favorites"
            className="w-8 h-8 rounded-[6px] flex items-center justify-center hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer"
          >
            <Bookmark className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => activeTab && navigateTabToUrl(activeTab.id, "element://downloads")}
            title="Downloads"
            aria-label="Downloads"
            className="hidden sm:flex w-8 h-8 rounded-[6px] items-center justify-center hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => activeTab && navigateTabToUrl(activeTab.id, "element://history")}
            title="History"
            aria-label="History"
            className="hidden md:flex w-8 h-8 rounded-[6px] items-center justify-center hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer"
          >
            <History className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowOverflowMenu((v) => !v)}
            title="Settings and more"
            aria-label="Settings and more"
            className="w-8 h-8 rounded-[6px] flex items-center justify-center hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          <AnimatePresence>
            {showOverflowMenu && (
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: -4 }}
                className="absolute right-0 top-[38px] w-60 rounded-[10px] bg-white dark:bg-[#2c313a] border border-black/10 dark:border-white/10 shadow-xl p-1.5 z-50 text-[12.5px]"
              >
                <button
                  type="button"
                  onClick={() => {
                    createNewTab();
                    setShowOverflowMenu(false);
                  }}
                  className="w-full px-2.5 py-1.5 rounded-[6px] flex items-center justify-between hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Plus className="w-3.5 h-3.5" /> New tab
                  </span>
                  <span className="text-[11px] opacity-50">Ctrl+T</span>
                </button>
                <div className="my-1 border-t border-black/10 dark:border-white/10" />
                <div className="px-2.5 py-1 flex items-center justify-between">
                  <span className="flex items-center gap-2">Zoom</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => adjustZoom(-10)}
                      className="w-6 h-6 rounded hover:bg-black/10 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
                      aria-label="Zoom out"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-10 text-center text-[11px] font-medium">
                      {activeTab?.zoom || 100}%
                    </span>
                    <button
                      type="button"
                      onClick={() => adjustZoom(10)}
                      className="w-6 h-6 rounded hover:bg-black/10 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
                      aria-label="Zoom in"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="my-1 border-t border-black/10 dark:border-white/10" />
                <button
                  type="button"
                  onClick={() => {
                    setIsFindOpen(true);
                    setShowOverflowMenu(false);
                  }}
                  className="w-full px-2.5 py-1.5 rounded-[6px] flex items-center justify-between hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Search className="w-3.5 h-3.5" /> Find in page
                  </span>
                  <span className="text-[11px] opacity-50">Ctrl+F</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    savePageSnapshotDownload();
                    setShowOverflowMenu(false);
                  }}
                  className="w-full px-2.5 py-1.5 rounded-[6px] flex items-center gap-2 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <FileCode2 className="w-3.5 h-3.5" /> Save page snapshot
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStored((prev) => ({
                      ...prev,
                      settings: {
                        ...prev.settings,
                        showBookmarksBar: !prev.settings.showBookmarksBar,
                      },
                    }));
                    setShowOverflowMenu(false);
                  }}
                  className="w-full px-2.5 py-1.5 rounded-[6px] flex items-center justify-between hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <BookmarkCheck className="w-3.5 h-3.5" /> Show favorites bar
                  </span>
                  {stored.settings.showBookmarksBar && (
                    <Check className="w-3.5 h-3.5 text-[#0078d4]" />
                  )}
                </button>
                <div className="my-1 border-t border-black/10 dark:border-white/10" />
                <button
                  type="button"
                  onClick={() => {
                    if (activeTab) navigateTabToUrl(activeTab.id, "element://history");
                  }}
                  className="w-full px-2.5 py-1.5 rounded-[6px] flex items-center gap-2 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <History className="w-3.5 h-3.5" /> History
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (activeTab) navigateTabToUrl(activeTab.id, "element://downloads");
                  }}
                  className="w-full px-2.5 py-1.5 rounded-[6px] flex items-center gap-2 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Downloads
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (activeTab) navigateTabToUrl(activeTab.id, "element://settings");
                  }}
                  className="w-full px-2.5 py-1.5 rounded-[6px] flex items-center gap-2 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5" /> Settings
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* 3. Bookmarks Bar */}
      {stored.settings.showBookmarksBar && (
        <div className="px-3 py-1 bg-[#f9fafb] dark:bg-[#2b2f37] border-b border-black/[0.06] dark:border-white/[0.06] flex items-center gap-1 overflow-x-auto no-scrollbar shrink-0">
          {stored.bookmarks.slice(0, 10).map((bm) => (
            <button
              key={bm.id}
              type="button"
              onClick={() => activeTab && navigateTabToUrl(activeTab.id, bm.url)}
              className="h-6 px-2 rounded-[5px] flex items-center gap-1.5 text-[11.5px] font-medium text-neutral-700 dark:text-neutral-200 hover:bg-black/[0.06] dark:hover:bg-white/[0.09] shrink-0 cursor-pointer transition-colors"
            >
              <Globe className="w-3 h-3 text-[#0078d4] dark:text-[#4cc2ff] shrink-0" />
              <span className="max-w-[130px] truncate">{bm.title}</span>
            </button>
          ))}
        </div>
      )}

      {/* Optional Find in Page Bar */}
      {isFindOpen && (
        <div className="px-3 py-1.5 bg-[#eceff4] dark:bg-[#23272f] border-b border-black/10 dark:border-white/10 flex items-center justify-between gap-2 shrink-0 text-xs">
          <div className="flex items-center gap-2 flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 opacity-60" />
            <input
              type="text"
              value={findQuery}
              onChange={(e) => setFindQuery(e.target.value)}
              placeholder="Find on current Element page..."
              className="flex-1 bg-white dark:bg-[#1a1d24] px-2.5 py-1 rounded-[5px] border border-black/10 dark:border-white/10 outline-none select-text"
              autoFocus
            />
            {findQuery.trim() && (
              <span className="text-[11px] opacity-70">Highlight filter active</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setIsFindOpen(false);
              setFindQuery("");
            }}
            className="w-6 h-6 rounded flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 4. Viewport Content */}
      <div className="flex-1 relative overflow-hidden bg-white dark:bg-[#1b1e24]">
        {activeTab?.url === "element://newtab" ? (
          <div className="w-full h-full overflow-y-auto sidebar-scroller bg-gradient-to-br from-[#eef4fc] via-[#f8fafc] to-[#e0f2fe] dark:from-[#181c23] dark:via-[#1f242d] dark:to-[#132030] p-6 sm:p-10">
            <div className="max-w-3xl mx-auto pt-4 sm:pt-10 space-y-8">
              <div className="flex flex-col items-center text-center space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-white/80 dark:bg-white/[0.06] border border-black/5 dark:border-white/10 shadow-sm flex items-center justify-center">
                  <ElementGlyph className="w-9 h-9" />
                </div>
                <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Element</h1>
                <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300">
                  Fast, Fluent WinUI 3 browsing inside Sodium OS
                </p>
              </div>

              {/* New Tab Search Box */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!activeTab || !newTabSearch.trim()) return;
                  navigateTabToUrl(activeTab.id, newTabSearch);
                  setNewTabSearch("");
                }}
                className="relative max-w-2xl mx-auto"
              >
                <Search className="w-4 h-4 text-neutral-500 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={newTabSearch}
                  onChange={(e) => setNewTabSearch(e.target.value)}
                  placeholder={`Search with ${SEARCH_ENGINES[stored.settings.searchEngine].label} or enter URL`}
                  className="w-full h-12 pl-11 pr-28 rounded-full bg-white/95 dark:bg-[#282d36]/95 border border-black/10 dark:border-white/10 shadow-md focus:border-[#0078d4] dark:focus:border-[#4cc2ff] text-sm outline-none select-text"
                />
                <button
                  type="submit"
                  className="absolute right-1.5 top-1.5 bottom-1.5 px-4 rounded-full bg-[#0078d4] hover:bg-[#106ebe] text-white text-xs font-medium cursor-pointer transition-colors"
                >
                  Go
                </button>
              </form>

              {/* Quick Links */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Quick Links
                  </h2>
                  <button
                    type="button"
                    onClick={() => navigateTabToUrl(activeTab.id, "element://bookmarks")}
                    className="text-xs text-[#0078d4] dark:text-[#4cc2ff] hover:underline cursor-pointer"
                  >
                    Manage all
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                  {stored.bookmarks.slice(0, 6).map((bm) => (
                    <button
                      key={bm.id}
                      type="button"
                      onClick={() => navigateTabToUrl(activeTab.id, bm.url)}
                      className="p-3 rounded-[10px] bg-white/80 dark:bg-white/[0.05] hover:bg-white dark:hover:bg-white/[0.1] border border-black/[0.06] dark:border-white/[0.08] flex flex-col items-center gap-2 text-center shadow-xs transition-all cursor-pointer"
                    >
                      <div className="w-9 h-9 rounded-[8px] bg-[#0078d4]/10 dark:bg-[#4cc2ff]/15 text-[#0078d4] dark:text-[#4cc2ff] flex items-center justify-center">
                        <Compass className="w-4 h-4" />
                      </div>
                      <span className="text-xs font-medium truncate w-full">{bm.title}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Privacy & Quick Tools */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-[10px] bg-white/75 dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.08] space-y-1">
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Tracking Prevention</span>
                  </div>
                  <p className="text-[11.5px] text-neutral-600 dark:text-neutral-300">
                    Mode:{" "}
                    <span className="capitalize font-medium">
                      {stored.settings.trackingPrevention}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTabToUrl(activeTab.id, "element://history")}
                  className="p-4 rounded-[10px] bg-white/75 dark:bg-white/[0.04] hover:bg-white dark:hover:bg-white/[0.08] border border-black/[0.06] dark:border-white/[0.08] text-left space-y-1 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#0078d4] dark:text-[#4cc2ff]">
                    <Clock className="w-4 h-4" />
                    <span>Recent Activity</span>
                  </div>
                  <p className="text-[11.5px] text-neutral-600 dark:text-neutral-300">
                    {stored.history.length} visited pages recorded
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => navigateTabToUrl(activeTab.id, "element://downloads")}
                  className="p-4 rounded-[10px] bg-white/75 dark:bg-white/[0.04] hover:bg-white dark:hover:bg-white/[0.08] border border-black/[0.06] dark:border-white/[0.08] text-left space-y-1 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-600 dark:text-amber-400">
                    <FolderOpen className="w-4 h-4" />
                    <span>Downloads</span>
                  </div>
                  <p className="text-[11.5px] text-neutral-600 dark:text-neutral-300">
                    {stored.downloads.length} saved files in library
                  </p>
                </button>
              </div>
            </div>
          </div>
        ) : activeTab?.url === "element://bookmarks" ? (
          <div className="w-full h-full overflow-y-auto sidebar-scroller p-6 bg-[#f7f8fa] dark:bg-[#1e2127]">
            <div className="max-w-4xl mx-auto space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-semibold">Favorites & Bookmarks</h1>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Saved sites open immediately inside Element tabs
                  </p>
                </div>
                <input
                  type="text"
                  value={bookmarkSearch}
                  onChange={(e) => setBookmarkSearch(e.target.value)}
                  placeholder="Filter favorites..."
                  className="h-8 px-3 rounded-[6px] bg-white dark:bg-[#2a2e37] border border-black/10 dark:border-white/10 text-xs outline-none select-text"
                />
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newBookmarkUrl.trim()) return;
                  const normalized = normalizeOmniboxInput(
                    newBookmarkUrl,
                    stored.settings.searchEngine,
                  );
                  setStored((prev) => ({
                    ...prev,
                    bookmarks: [
                      {
                        id: `bm-${Date.now()}`,
                        title: newBookmarkTitle.trim() || deriveTabTitle(normalized),
                        url: normalized,
                        addedAt: Date.now(),
                      },
                      ...prev.bookmarks,
                    ],
                  }));
                  setNewBookmarkTitle("");
                  setNewBookmarkUrl("");
                }}
                className="p-3 rounded-[8px] bg-white dark:bg-[#282c34] border border-black/[0.07] dark:border-white/[0.08] flex flex-wrap items-center gap-2"
              >
                <input
                  type="text"
                  value={newBookmarkTitle}
                  onChange={(e) => setNewBookmarkTitle(e.target.value)}
                  placeholder="Title (optional)"
                  className="h-8 px-2.5 rounded-[5px] bg-black/[0.03] dark:bg-white/[0.05] border border-black/10 dark:border-white/10 text-xs flex-1 min-w-[140px] outline-none select-text"
                />
                <input
                  type="text"
                  value={newBookmarkUrl}
                  onChange={(e) => setNewBookmarkUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="h-8 px-2.5 rounded-[5px] bg-black/[0.03] dark:bg-white/[0.05] border border-black/10 dark:border-white/10 text-xs flex-[2] min-w-[200px] outline-none select-text"
                />
                <button
                  type="submit"
                  className="h-8 px-3.5 rounded-[5px] bg-[#0078d4] hover:bg-[#106ebe] text-white text-xs font-medium cursor-pointer"
                >
                  Add favorite
                </button>
              </form>

              <div className="divide-y divide-black/[0.06] dark:divide-white/[0.06] rounded-[10px] bg-white dark:bg-[#282c34] border border-black/[0.07] dark:border-white/[0.08] overflow-hidden">
                {filteredBookmarks.map((bm) => (
                  <div
                    key={bm.id}
                    className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
                  >
                    <button
                      type="button"
                      onClick={() => navigateTabToUrl(activeTab.id, bm.url)}
                      className="flex items-center gap-3 min-w-0 text-left flex-1 cursor-pointer"
                    >
                      <Star className="w-4 h-4 text-amber-400 fill-amber-400 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium truncate">{bm.title}</div>
                        <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                          {bm.url}
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setStored((prev) => ({
                          ...prev,
                          bookmarks: prev.bookmarks.filter((item) => item.id !== bm.id),
                        }))
                      }
                      aria-label={`Remove bookmark ${bm.title}`}
                      className="p-1.5 rounded hover:bg-red-500/15 text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                {filteredBookmarks.length === 0 && (
                  <div className="p-8 text-center text-xs text-neutral-500">
                    No bookmarks match your filter.
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : activeTab?.url === "element://history" ? (
          <div className="w-full h-full overflow-y-auto sidebar-scroller p-6 bg-[#f7f8fa] dark:bg-[#1e2127]">
            <div className="max-w-4xl mx-auto space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-semibold">History</h1>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Pages opened in Element Browser
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    placeholder="Search history..."
                    className="h-8 px-3 rounded-[6px] bg-white dark:bg-[#2a2e37] border border-black/10 dark:border-white/10 text-xs outline-none select-text"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setStored((prev) => ({ ...prev, history: [] }));
                      showAppToast("Cleared browsing history", { source: "element" });
                    }}
                    className="h-8 px-3 rounded-[6px] bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 text-xs font-medium cursor-pointer"
                  >
                    Clear browsing data
                  </button>
                </div>
              </div>

              <div className="divide-y divide-black/[0.06] dark:divide-white/[0.06] rounded-[10px] bg-white dark:bg-[#282c34] border border-black/[0.07] dark:border-white/[0.08] overflow-hidden">
                {filteredHistory.map((item) => (
                  <div
                    key={item.id}
                    className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
                  >
                    <button
                      type="button"
                      onClick={() => navigateTabToUrl(activeTab.id, item.url)}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <Globe className="w-4 h-4 text-[#0078d4] shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="text-[13px] font-medium truncate">{item.title}</div>
                        <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                          {item.url}
                        </div>
                      </div>
                      <span className="text-[11px] text-neutral-400 shrink-0">
                        {new Date(item.visitedAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </button>
                  </div>
                ))}
                {filteredHistory.length === 0 && (
                  <div className="p-8 text-center text-xs text-neutral-500">
                    No browsing history recorded yet. Visit a site from the address bar or Quick
                    Links.
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : activeTab?.url === "element://downloads" ? (
          <div className="w-full h-full overflow-y-auto sidebar-scroller p-6 bg-[#f7f8fa] dark:bg-[#1e2127]">
            <div className="max-w-4xl mx-auto space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-xl font-semibold">Downloads</h1>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Saved snapshots and files from your Element session
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStored((prev) => ({ ...prev, downloads: [] }))}
                  className="h-8 px-3 rounded-[6px] bg-black/5 dark:bg-white/10 hover:bg-black/10 text-xs font-medium cursor-pointer"
                >
                  Clear all
                </button>
              </div>

              <div className="space-y-2.5">
                {stored.downloads.map((dl) => (
                  <div
                    key={dl.id}
                    className="p-3.5 rounded-[10px] bg-white dark:bg-[#282c34] border border-black/[0.07] dark:border-white/[0.08] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-[8px] bg-[#0078d4]/10 text-[#0078d4] dark:text-[#4cc2ff] flex items-center justify-center shrink-0">
                        <Download className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium truncate">{dl.filename}</div>
                        <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                          {dl.sizeLabel} · {new Date(dl.downloadedAt).toLocaleString()}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigateTabToUrl(activeTab.id, dl.url)}
                      className="h-7 px-3 rounded-[5px] bg-[#0078d4]/10 text-[#0078d4] dark:text-[#4cc2ff] text-xs font-medium cursor-pointer hover:bg-[#0078d4]/20"
                    >
                      Open source
                    </button>
                  </div>
                ))}
                {stored.downloads.length === 0 && (
                  <div className="p-8 rounded-[10px] bg-white dark:bg-[#282c34] border border-black/[0.07] dark:border-white/[0.08] text-center text-xs text-neutral-500">
                    Your download list is empty.
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : activeTab?.url === "element://settings" ? (
          <div className="w-full h-full overflow-y-auto sidebar-scroller p-6 bg-[#f7f8fa] dark:bg-[#1e2127]">
            <div className="max-w-3xl mx-auto space-y-5">
              <div>
                <h1 className="text-xl font-semibold">Element Settings</h1>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Configure address bar search engine, privacy, and appearance
                </p>
              </div>

              <div className="rounded-[10px] bg-white dark:bg-[#282c34] border border-black/[0.07] dark:border-white/[0.08] divide-y divide-black/[0.06] dark:divide-white/[0.06]">
                <div className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-[13px] font-medium">
                      Search engine used in the address bar
                    </div>
                    <div className="text-[11.5px] text-neutral-500 dark:text-neutral-400">
                      Queries typed without a domain automatically route to this provider
                    </div>
                  </div>
                  <select
                    value={stored.settings.searchEngine}
                    onChange={(e) =>
                      setStored((prev) => ({
                        ...prev,
                        settings: {
                          ...prev.settings,
                          searchEngine: e.target.value as SearchEngineId,
                        },
                      }))
                    }
                    className="h-8 px-2.5 rounded-[6px] bg-black/[0.04] dark:bg-white/[0.06] border border-black/10 dark:border-white/10 text-xs"
                  >
                    {Object.entries(SEARCH_ENGINES).map(([id, eng]) => (
                      <option key={id} value={id}>
                        {eng.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-[13px] font-medium">Tracking prevention</div>
                    <div className="text-[11.5px] text-neutral-500 dark:text-neutral-400">
                      Choose how strictly Element filters third-party trackers
                    </div>
                  </div>
                  <select
                    value={stored.settings.trackingPrevention}
                    onChange={(e) =>
                      setStored((prev) => ({
                        ...prev,
                        settings: {
                          ...prev.settings,
                          trackingPrevention: e.target.value as "basic" | "balanced" | "strict",
                        },
                      }))
                    }
                    className="h-8 px-2.5 rounded-[6px] bg-black/[0.04] dark:bg-white/[0.06] border border-black/10 dark:border-white/10 text-xs"
                  >
                    <option value="basic">Basic</option>
                    <option value="balanced">Balanced (Recommended)</option>
                    <option value="strict">Strict</option>
                  </select>
                </div>

                <div className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-[13px] font-medium">Show favorites bar</div>
                    <div className="text-[11.5px] text-neutral-500 dark:text-neutral-400">
                      Display pinned sites below the Element address bar
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setStored((prev) => ({
                        ...prev,
                        settings: {
                          ...prev.settings,
                          showBookmarksBar: !prev.settings.showBookmarksBar,
                        },
                      }))
                    }
                    className={`h-7 px-3 rounded-[6px] text-xs font-medium cursor-pointer ${
                      stored.settings.showBookmarksBar
                        ? "bg-[#0078d4] text-white"
                        : "bg-black/10 dark:bg-white/10"
                    }`}
                  >
                    {stored.settings.showBookmarksBar ? "Enabled" : "Disabled"}
                  </button>
                </div>

                <div className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-[13px] font-medium">Clear browser cache & history</div>
                    <div className="text-[11.5px] text-neutral-500 dark:text-neutral-400">
                      Reset visited pages and cached assets stored locally
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      localStorage.setItem(ELEMENT_CACHE_BYTES_KEY, "0");
                      setStored((prev) => ({ ...prev, history: [] }));
                      showAppToast("Element cache and history cleared", { source: "element" });
                    }}
                    className="h-8 px-3 rounded-[6px] bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 text-xs font-medium cursor-pointer"
                  >
                    Clear now
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : activeTab ? (
          /* Real External Web Viewport */
          <div className="w-full h-full relative flex flex-col">
            <div className="px-3 py-1 bg-[#f2f4f8] dark:bg-[#252931] border-b border-black/[0.06] dark:border-white/[0.06] flex items-center justify-between text-[11px] text-neutral-600 dark:text-neutral-300 shrink-0">
              <span className="flex items-center gap-1.5 truncate">
                <AlertCircle className="w-3.5 h-3.5 text-[#0078d4] shrink-0" />
                <span className="truncate">
                  Viewing <strong>{getDomainLabel(activeTab.url)}</strong> inside Element sandboxed
                  web view
                </span>
              </span>
              <a
                href={activeTab.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#0078d4] dark:text-[#4cc2ff] hover:underline shrink-0 font-medium"
              >
                <span>Open if site blocks framing</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="flex-1 relative overflow-auto bg-white">
              {activeTab.isLoading && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#f9fafb] dark:bg-[#202329] gap-3">
                  <SpinningRing size={46} strokeWidth={4} />
                  <p className="text-xs text-neutral-500 dark:text-neutral-300">
                    Loading {getDomainLabel(activeTab.url)}...
                  </p>
                </div>
              )}
              <iframe
                key={`${activeTab.id}-${activeTab.iframeKey}`}
                src={activeTab.url}
                title={activeTab.title}
                style={{
                  transform: `scale(${activeTab.zoom / 100})`,
                  transformOrigin: "top left",
                  width: `${10000 / activeTab.zoom}%`,
                  height: `${10000 / activeTab.zoom}%`,
                }}
                className="border-none bg-white block"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
                onLoad={() => {
                  setTabs((prev) =>
                    prev.map((t) => (t.id === activeTab.id ? { ...t, isLoading: false } : t)),
                  );
                }}
              />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};
