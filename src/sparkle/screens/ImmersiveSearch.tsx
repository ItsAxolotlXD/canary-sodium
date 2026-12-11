import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AppWindow,
  Calculator as CalculatorIcon,
  Calendar,
  CaseSensitive,
  Check,
  ChevronRight,
  Clock,
  Code2,
  Copy,
  ExternalLink,
  FileCode2,
  FileText,
  Folder,
  Globe,
  History,
  Image as ImageIcon,
  Newspaper,
  Pin,
  PinOff,
  Regex,
  RefreshCw,
  Search,
  Settings as SettingsIcon,
  Share2,
  Shield,
  SlidersHorizontal,
  Sparkles,
  StickyNote,
  Terminal,
  Trash2,
  Tv,
  WholeWord,
  X,
} from "lucide-react";
import { RefreshedSearchAppIcon } from "../components/RefreshedSearchAppIcon";
import { START_APP_ICONS } from "../components/StartAppIcons";
import { SpinningRing } from "../components/SpinningRing";
import { WinUISelect } from "../components/WinUISelect";
import { useNotes } from "../context/NotesContext";
import { CHANNELS_DATA } from "../data/channels";
import { useSettings } from "../hooks/useSettings";
import { useUninstalledAppIds } from "../services/appInstallStore";
import { searchEpgSchedule, type EpgSearchResultItem } from "../services/epgService";
import {
  DEFAULT_GALLERY_ITEMS,
  galleryDB,
  type GalleryMediaItem,
} from "../services/galleryStorage";
import {
  canonicalPinRoute,
  isRoutePinnedToTaskbar,
  pinActions,
  usePinState,
} from "../services/pinStore";
import type { Channel } from "../types";
import {
  buildAdvancedSearchCorpus,
  clearSearchHistoryEntries,
  evaluateMathExpression,
  executeAdvancedSearch,
  loadSearchHistory,
  removeSearchHistoryEntry,
  saveSearchHistoryEntry,
  type AdvancedSearchHistoryEntry,
  type AdvancedSearchItem,
  type AdvancedSearchMatchMode,
  type AdvancedSearchScope,
  type AdvancedSearchSort,
} from "../utils/advancedSearchEngine";
import { buildStartSearchSuggestions } from "../utils/startSearchSuggestions";
import { showAppToast } from "../utils/toast";

interface ImmersiveSearchProps {
  navigate: (path: string, state?: unknown) => void;
  onLaunchNewWindow?: (path: string, state?: unknown) => void;
  onSelectChannel: (channel: Channel) => void;
  onClose?: () => void;
  routeState?: { query?: string; scope?: AdvancedSearchScope } | null;
}

const SCOPE_NAV_ITEMS: Array<{
  id: AdvancedSearchScope;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "all", label: "All Results", Icon: Search },
  { id: "apps", label: "Apps & Tools", Icon: AppWindow },
  { id: "settings", label: "Settings & Flags", Icon: SlidersHorizontal },
  { id: "files", label: "Files & Folders", Icon: Folder },
  { id: "notes", label: "Notes & Code", Icon: FileText },
  { id: "photos", label: "Photos & Media", Icon: ImageIcon },
  { id: "tv", label: "Live TV & EPG", Icon: Tv },
  { id: "web", label: "News & Web", Icon: Globe },
];

const QUICK_PROMPTS: Array<{ label: string; query: string; hint: string }> = [
  { label: "Velocity ID", query: "96642006", hint: "RefreshedSearchIcon flag" },
  { label: "Inline Math", query: "15% of 240", hint: "Instant calculation" },
  { label: "Command", query: "/task-run", hint: "Direct Command tools" },
  { label: "Dockbar", query: "Split dockbar", hint: "System toggle" },
  { label: "Regex", query: "/^VTV\\d/", hint: "Pattern match channels" },
];

function renderHighlightedText(
  text: string,
  query: string,
  caseSensitive: boolean,
): React.ReactNode {
  const cleanQ = query.trim();
  if (!cleanQ || cleanQ.startsWith("/")) return text;
  const hay = caseSensitive ? text : text.toLowerCase();
  const needle = caseSensitive ? cleanQ : cleanQ.toLowerCase();
  const idx = hay.indexOf(needle);
  if (idx === -1) return text;
  const before = text.slice(0, idx);
  const hit = text.slice(idx, idx + cleanQ.length);
  const after = text.slice(idx + cleanQ.length);
  return (
    <>
      {before}
      <mark className="bg-[#0067b8]/15 dark:bg-[#4cc2ff]/25 text-[#005fb8] dark:text-[#7dd3fc] rounded-[2px] px-0.5 font-semibold">
        {hit}
      </mark>
      {after}
    </>
  );
}

export const ImmersiveSearch: React.FC<ImmersiveSearchProps> = ({
  navigate,
  onLaunchNewWindow,
  onSelectChannel,
  onClose,
  routeState,
}) => {
  const { settings, updateSetting } = useSettings();
  const isDark = settings.theme !== "light";
  const uninstalledAppIds = useUninstalledAppIds();
  const pinState = usePinState();
  const { notes, createNote, setActiveNoteId, isStickyVisible, toggleSticky } = useNotes();

  const [query, setQuery] = useState(() => {
    if (routeState?.query) return routeState.query;
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get("q") || "";
    } catch {
      return "";
    }
  });
  const [scope, setScope] = useState<AdvancedSearchScope>(routeState?.scope || "all");
  const [matchMode, setMatchMode] = useState<AdvancedSearchMatchMode>("smart");
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [includeSystemDev, setIncludeSystemDev] = useState(Boolean(settings.developerMode));
  const [sortBy, setSortBy] = useState<AdvancedSearchSort>("relevance");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [suggestionSeed, setSuggestionSeed] = useState(0);
  const [history, setHistory] = useState<AdvancedSearchHistoryEntry[]>(() => loadSearchHistory());

  const [galleryItems, setGalleryItems] = useState<GalleryMediaItem[]>(DEFAULT_GALLERY_ITEMS);
  const [epgResults, setEpgResults] = useState<EpgSearchResultItem[]>([]);
  const [isSearchingEpg, setIsSearchingEpg] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (routeState?.query !== undefined && routeState.query !== query) {
      setQuery(routeState.query);
    }
    if (routeState?.scope) {
      setScope(routeState.scope);
    }
  }, [routeState?.query, routeState?.scope]);

  // Load saved gallery media (IndexedDB + defaults)
  useEffect(() => {
    let active = true;
    galleryDB
      .getAll()
      .then((items) => {
        if (!active) return;
        if (items && items.length > 0) {
          setGalleryItems(items);
        }
      })
      .catch(() => {
        // fallback to DEFAULT_GALLERY_ITEMS
      });
    return () => {
      active = false;
    };
  }, []);

  // Debounced live EPG TV schedule search
  useEffect(() => {
    const clean = query.trim();
    if (clean.length < 2 || clean.startsWith("/")) {
      setEpgResults([]);
      setIsSearchingEpg(false);
      return;
    }
    let cancelled = false;
    setIsSearchingEpg(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await searchEpgSchedule(clean);
        if (!cancelled) setEpgResults(res);
      } catch {
        if (!cancelled) setEpgResults([]);
      } finally {
        if (!cancelled) setIsSearchingEpg(false);
      }
    }, 220);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  // Build deep searchable corpus across entire OS
  const corpus = useMemo(
    () =>
      buildAdvancedSearchCorpus({
        settings,
        updateSetting,
        uninstalledAppIds,
        channels: CHANNELS_DATA,
        notes,
        galleryItems,
        epgResults,
        onNavigate: navigate,
        onLaunchNewWindow,
        onSelectChannel,
        onSelectNote: setActiveNoteId,
        onCreateNote: createNote,
        isStickyVisible,
        onToggleSticky: toggleSticky,
      }),
    [
      settings,
      updateSetting,
      uninstalledAppIds,
      notes,
      galleryItems,
      epgResults,
      navigate,
      onLaunchNewWindow,
      onSelectChannel,
      setActiveNoteId,
      createNote,
      isStickyVisible,
      toggleSticky,
    ],
  );

  // Evaluate inline math expression when query looks mathematical
  const mathEval = useMemo(() => evaluateMathExpression(query), [query]);

  // Execute search across corpus
  const {
    results: allMatchedResults,
    countsByScope,
    regexError,
  } = useMemo(
    () =>
      executeAdvancedSearch(corpus, {
        query,
        mode: matchMode,
        caseSensitive,
        includeSystemDev,
        sortBy,
      }),
    [corpus, query, matchMode, caseSensitive, includeSystemDev, sortBy],
  );

  const visibleResults = useMemo(() => {
    if (scope === "all") return allMatchedResults;
    return allMatchedResults.filter((item) => item.scope === scope);
  }, [allMatchedResults, scope]);

  // Zero-query taskbar-parity smart suggestions
  const smartSuggestions = useMemo<AdvancedSearchItem[]>(() => {
    void suggestionSeed;
    return buildStartSearchSuggestions({
      channels: CHANNELS_DATA,
      notes,
      galleryItems,
      developerMode: includeSystemDev,
      uninstalledAppIds,
      onLaunchRoute: navigate,
      onSelectChannel,
      onSelectNote: setActiveNoteId,
    }).map((item) => ({
      id: `sug-${item.id}`,
      scope:
        item.category === "channel"
          ? "tv"
          : item.category === "image"
            ? "photos"
            : item.category === "app"
              ? "apps"
              : "files",
      kind:
        item.category === "channel"
          ? "channel"
          : item.category === "image"
            ? "gallery"
            : item.category === "folder"
              ? "folder"
              : item.category === "file"
                ? "file"
                : "app",
      title: item.title,
      subtitle: item.subtitle,
      sourceLabel:
        item.category === "app"
          ? "Suggested App"
          : item.category === "channel"
            ? "Live TV"
            : item.category === "folder"
              ? "Folder"
              : item.category === "image"
                ? "Photos"
                : "File",
      keywords: `${item.title} ${item.subtitle}`,
      logo: item.logo,
      startAppId: item.startAppId,
      fileExt: item.fileExt,
      route: item.targetRoute,
      routeState: item.targetDirId ? { targetDirId: item.targetDirId } : undefined,
      externalUrl: item.externalUrl,
      onOpen: item.onSelect,
      onOpenNewWindow: item.targetRoute
        ? () => {
            if (onLaunchNewWindow) {
              onLaunchNewWindow(
                item.targetRoute!,
                item.targetDirId ? { targetDirId: item.targetDirId } : undefined,
              );
            } else {
              item.onSelect();
            }
          }
        : undefined,
    }));
  }, [
    suggestionSeed,
    notes,
    galleryItems,
    includeSystemDev,
    uninstalledAppIds,
    navigate,
    onSelectChannel,
    setActiveNoteId,
    onLaunchNewWindow,
  ]);

  const activeList = query.trim() ? visibleResults : smartSuggestions;

  const selectedItem = useMemo(() => {
    if (activeList.length === 0) return null;
    if (selectedId) {
      const found = activeList.find((item) => item.id === selectedId);
      if (found) return found;
    }
    return activeList[0] ?? null;
  }, [activeList, selectedId]);

  const handleOpenItem = useCallback((item: AdvancedSearchItem) => {
    const nextHist = saveSearchHistoryEntry(item.title, {
      type: item.kind,
      logo: item.logo,
      startAppId: item.startAppId,
      subtitle: item.subtitle,
    });
    setHistory(nextHist);
    item.onOpen();
  }, []);

  // Global keyboard shortcuts inside Advanced Search Features
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
        return;
      }
      if (e.key === "Escape") {
        if (query) {
          setQuery("");
          setSelectedId(null);
        } else if (onClose) {
          onClose();
        }
        return;
      }
      if (e.key === "ArrowDown" && activeList.length > 0) {
        e.preventDefault();
        const currentIdx = selectedItem
          ? activeList.findIndex((item) => item.id === selectedItem.id)
          : -1;
        const nextIdx = (currentIdx + 1) % activeList.length;
        setSelectedId(activeList[nextIdx]!.id);
        return;
      }
      if (e.key === "ArrowUp" && activeList.length > 0) {
        e.preventDefault();
        const currentIdx = selectedItem
          ? activeList.findIndex((item) => item.id === selectedItem.id)
          : 0;
        const nextIdx = (currentIdx - 1 + activeList.length) % activeList.length;
        setSelectedId(activeList[nextIdx]!.id);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [query, onClose, activeList, selectedItem]);

  const renderItemIcon = (item: AdvancedSearchItem, large = false) => {
    const boxSize = large ? "w-14 h-14" : "w-6 h-6";
    const iconSize = large ? "w-8 h-8" : "w-4 h-4";

    if (item.startAppId && START_APP_ICONS[item.startAppId]) {
      return (
        <div className={`${boxSize} flex items-center justify-center shrink-0`}>
          {START_APP_ICONS[item.startAppId](large ? "w-12 h-12" : "w-5 h-5")}
        </div>
      );
    }

    if (item.logo) {
      return (
        <img
          src={item.logo}
          alt=""
          className={`${boxSize} object-cover ${item.kind === "gallery" ? "rounded-[6px]" : "object-contain rounded-[5px]"} shrink-0`}
        />
      );
    }

    switch (item.kind) {
      case "command":
        return <Terminal className={`${iconSize} text-[#0067b8] dark:text-[#4cc2ff] shrink-0`} />;
      case "velocity":
      case "setting-toggle":
      case "setting-nav":
        return (
          <SlidersHorizontal
            className={`${iconSize} text-[#0067b8] dark:text-[#4cc2ff] shrink-0`}
          />
        );
      case "folder":
        return <Folder className={`${iconSize} text-amber-500 shrink-0`} />;
      case "html-doc":
        return <FileCode2 className={`${iconSize} text-sky-500 shrink-0`} />;
      case "note":
        return <StickyNote className={`${iconSize} text-amber-500 shrink-0`} />;
      case "notepad-tab":
      case "file":
        return <FileText className={`${iconSize} text-blue-500 shrink-0`} />;
      case "channel":
        return <Tv className={`${iconSize} text-[#0067b8] dark:text-[#4cc2ff] shrink-0`} />;
      case "epg":
        return <Calendar className={`${iconSize} text-emerald-500 shrink-0`} />;
      case "news":
        return <Newspaper className={`${iconSize} text-violet-500 shrink-0`} />;
      case "web":
        return <Globe className={`${iconSize} text-[#0067b8] dark:text-[#4cc2ff] shrink-0`} />;
      default:
        return <Search className={`${iconSize} text-black/70 dark:text-white/75 shrink-0`} />;
    }
  };

  const renderToggleControl = (item: AdvancedSearchItem) => {
    if (!item.settingKey && !item.customToggle) return null;
    const isChecked = item.customToggle
      ? item.customToggle.checked
      : Boolean(settings[item.settingKey!]);

    return (
      <button
        type="button"
        role="switch"
        aria-checked={isChecked}
        aria-label={`Toggle ${item.title}`}
        onClick={(e) => {
          e.stopPropagation();
          setSelectedId(item.id);
          if (item.customToggle) {
            item.customToggle.onToggle();
          } else if (item.settingKey) {
            const nextVal = !settings[item.settingKey];
            updateSetting(item.settingKey, nextVal);
            showAppToast(nextVal ? `Enabled ${item.title}` : `Disabled ${item.title}`, {
              appName: "Advanced Search Features",
            });
          }
        }}
        className="toggle-switch-btn shrink-0"
      >
        <span className="toggle-switch-thumb" />
      </button>
    );
  };

  const renderResultRow = (item: AdvancedSearchItem) => {
    const isSelected = selectedItem?.id === item.id;
    return (
      <div
        key={item.id}
        role="button"
        tabIndex={0}
        onMouseEnter={() => setSelectedId(item.id)}
        onFocus={() => setSelectedId(item.id)}
        onClick={() => handleOpenItem(item)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleOpenItem(item);
          }
        }}
        className={`relative w-full px-3 py-2.5 rounded-[7px] flex items-center gap-3 text-left transition-colors cursor-pointer select-none border ${
          isSelected
            ? "bg-white/95 dark:bg-white/[0.11] border-black/[0.08] dark:border-white/[0.12] shadow-2xs"
            : "bg-transparent border-transparent hover:bg-black/[0.04] dark:hover:bg-white/[0.055]"
        }`}
      >
        {isSelected && (
          <span
            aria-hidden="true"
            className="absolute left-0.5 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-full bg-[#0067b8] dark:bg-[#4cc2ff]"
          />
        )}
        <div className="w-7 h-7 flex items-center justify-center shrink-0">
          {renderItemIcon(item, false)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[13.5px] font-medium text-[#111827] dark:text-white truncate">
              {renderHighlightedText(item.title, query, caseSensitive)}
            </span>
          </div>
          <div className="text-[11.5px] text-[#52525b] dark:text-[#a1a1aa] truncate mt-0.5 tabular-nums">
            {item.subtitle}
            {item.matchedField && item.matchedField !== "Title"
              ? ` · Matched in ${item.matchedField}`
              : ""}
          </div>
          {item.snippet && item.matchedField === "Content" && (
            <div className="text-[11.5px] text-[#374151] dark:text-[#cbd5e1] truncate mt-1 font-normal opacity-90">
              {renderHighlightedText(item.snippet, query, caseSensitive)}
            </div>
          )}
        </div>
        {(item.settingKey || item.customToggle) && renderToggleControl(item)}
        <ChevronRight className="w-3.5 h-3.5 opacity-40 shrink-0" />
      </div>
    );
  };

  const renderInspectorPane = () => {
    if (!selectedItem) {
      return (
        <div className="h-full flex flex-col items-center justify-center text-center px-6 text-[#52525b] dark:text-[#9ca3af]">
          <RefreshedSearchAppIcon className="w-12 h-12 opacity-90 mb-3" />
          <div className="text-[14px] font-semibold text-[#111827] dark:text-white">
            Select a result to inspect
          </div>
          <p className="text-[12px] mt-1 max-w-[240px]">
            Preview content snippets, toggle Velocity flags, pin to Start or dockbar, and launch in
            a new window.
          </p>
        </div>
      );
    }

    const canPin = Boolean(selectedItem.startAppId || selectedItem.route);
    const isStartPinned = Boolean(
      selectedItem.startAppId && !pinState.startUnpinned.includes(selectedItem.startAppId),
    );
    const pinRouteTarget = selectedItem.route ? canonicalPinRoute(selectedItem.route) : "";
    const isTaskbarPinned = Boolean(
      pinRouteTarget && isRoutePinnedToTaskbar(pinState.taskbarPins, pinRouteTarget),
    );
    const actionBtnCls =
      "w-full h-[34px] px-3 rounded-[6px] flex items-center gap-2.5 text-[12.5px] font-medium text-[#111827] dark:text-white hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer text-left border-none bg-transparent";

    return (
      <div className="h-full flex flex-col overflow-y-auto px-4 py-4 space-y-4">
        {/* Identity Hero */}
        <div className="flex flex-col items-center text-center pt-1 pb-2">
          <div className="mb-3 flex items-center justify-center">
            {renderItemIcon(selectedItem, true)}
          </div>
          <h2 className="text-[16px] font-semibold text-[#111827] dark:text-white leading-snug max-w-full break-words">
            {selectedItem.title}
          </h2>
          <div className="text-[12px] text-[#52525b] dark:text-[#a1a1aa] mt-1 tabular-nums">
            {selectedItem.sourceLabel}
            {selectedItem.fileExt ? ` · ${selectedItem.fileExt}` : ""}
          </div>
        </div>

        {/* Content / Metadata Preview */}
        {(selectedItem.snippet || selectedItem.commandSyntax || selectedItem.route) && (
          <div className="rounded-[8px] p-3 bg-black/[0.035] dark:bg-white/[0.05] border border-black/[0.06] dark:border-white/[0.07] space-y-1.5 text-[12px]">
            {selectedItem.snippet && (
              <p className="text-[#27272a] dark:text-[#e4e4e7] leading-relaxed break-words">
                {selectedItem.snippet}
              </p>
            )}
            {selectedItem.commandSyntax && (
              <div className="font-mono text-[11.5px] text-[#0067b8] dark:text-[#4cc2ff] break-all">
                {selectedItem.commandSyntax}
              </div>
            )}
            {selectedItem.route && (
              <div className="text-[11px] text-[#6b7280] dark:text-[#9ca3af] font-mono truncate">
                {selectedItem.route}
              </div>
            )}
          </div>
        )}

        {/* Primary & Secondary Actions (Taskbar Search Parity + Extended) */}
        <div className="border-t border-black/[0.07] dark:border-white/[0.08] pt-3 space-y-1">
          <button
            type="button"
            onClick={() => handleOpenItem(selectedItem)}
            className="w-full h-[34px] px-3 rounded-[6px] flex items-center justify-center gap-2 text-[12.5px] font-semibold bg-[#0067b8] dark:bg-[#4cc2ff] text-white dark:text-[#0b1220] hover:opacity-95 transition-opacity cursor-pointer border-none mb-2"
          >
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            <span>{selectedItem.isUninstalledApp ? "Reinstall in Project Odion" : "Open"}</span>
          </button>

          {(selectedItem.settingKey || selectedItem.customToggle) && (
            <button
              type="button"
              onClick={() => {
                if (selectedItem.customToggle) {
                  selectedItem.customToggle.onToggle();
                } else if (selectedItem.settingKey) {
                  const next = !settings[selectedItem.settingKey];
                  updateSetting(selectedItem.settingKey, next);
                  showAppToast(
                    next ? `Enabled ${selectedItem.title}` : `Disabled ${selectedItem.title}`,
                    { appName: "Advanced Search Features" },
                  );
                }
              }}
              className={actionBtnCls}
            >
              <Check className="w-4 h-4 opacity-80 shrink-0" />
              <span>
                {(
                  selectedItem.customToggle
                    ? selectedItem.customToggle.checked
                    : Boolean(settings[selectedItem.settingKey!])
                )
                  ? "Turn off"
                  : "Turn on"}
              </span>
            </button>
          )}

          {selectedItem.onOpenNewWindow && (
            <button
              type="button"
              onClick={() => {
                saveSearchHistoryEntry(selectedItem.title, {
                  type: selectedItem.kind,
                  logo: selectedItem.logo,
                  startAppId: selectedItem.startAppId,
                  subtitle: selectedItem.subtitle,
                });
                setHistory(loadSearchHistory());
                selectedItem.onOpenNewWindow?.();
              }}
              className={actionBtnCls}
            >
              <Shield className="w-4 h-4 opacity-80 shrink-0" />
              <span>
                {selectedItem.scope === "apps"
                  ? "Run as administrator / New window"
                  : "Open in new window"}
              </span>
            </button>
          )}

          {canPin && selectedItem.startAppId && (
            <button
              type="button"
              onClick={() => {
                if (isStartPinned) {
                  pinActions.unpinFromStart(selectedItem.startAppId!);
                  showAppToast(`Unpinned ${selectedItem.title} from Start`, {
                    appName: "Advanced Search Features",
                  });
                } else {
                  pinActions.pinToStart(selectedItem.startAppId!);
                  showAppToast(`Pinned ${selectedItem.title} to Start`, {
                    appName: "Advanced Search Features",
                  });
                }
              }}
              className={actionBtnCls}
            >
              {isStartPinned ? (
                <PinOff className="w-4 h-4 opacity-80 shrink-0" />
              ) : (
                <Pin className="w-4 h-4 opacity-80 shrink-0" />
              )}
              <span>{isStartPinned ? "Unpin from Start" : "Pin to Start"}</span>
            </button>
          )}

          {canPin && selectedItem.route && (
            <button
              type="button"
              onClick={() => {
                if (isTaskbarPinned) {
                  pinActions.unpinFromTaskbar(pinRouteTarget);
                  showAppToast(`Unpinned ${selectedItem.title} from dockbar`, {
                    appName: "Advanced Search Features",
                  });
                } else {
                  pinActions.pinToTaskbar(pinRouteTarget, selectedItem.title);
                  showAppToast(`Pinned ${selectedItem.title} to dockbar`, {
                    appName: "Advanced Search Features",
                  });
                }
              }}
              className={actionBtnCls}
            >
              {isTaskbarPinned ? (
                <PinOff className="w-4 h-4 opacity-80 shrink-0" />
              ) : (
                <Pin className="w-4 h-4 opacity-80 shrink-0" />
              )}
              <span>{isTaskbarPinned ? "Unpin from dockbar" : "Pin to dockbar"}</span>
            </button>
          )}

          {selectedItem.scope === "apps" && (
            <button
              type="button"
              onClick={() => navigate("/project-odion", { appSection: "apps" })}
              className={actionBtnCls}
            >
              <SettingsIcon className="w-4 h-4 opacity-80 shrink-0" />
              <span>App settings</span>
            </button>
          )}

          {selectedItem.viveId && (
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(selectedItem.viveId!).catch(() => {});
                showAppToast(`Copied Velocity ID ${selectedItem.viveId}`, {
                  appName: "Advanced Search Features",
                });
              }}
              className={actionBtnCls}
            >
              <Copy className="w-4 h-4 opacity-80 shrink-0" />
              <span>Copy Velocity ID ({selectedItem.viveId})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              const copyPayload =
                selectedItem.commandSyntax ||
                selectedItem.externalUrl ||
                selectedItem.route ||
                selectedItem.title;
              navigator.clipboard?.writeText(copyPayload).catch(() => {});
              showAppToast(`Copied "${selectedItem.title}" to clipboard`, {
                appName: "Advanced Search Features",
              });
            }}
            className={actionBtnCls}
          >
            <Share2 className="w-4 h-4 opacity-80 shrink-0" />
            <span>Copy reference</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div
      id="advanced-search-features-app"
      className={`${isDark ? "dark" : ""} w-full h-full flex flex-col overflow-hidden select-none text-[#111827] dark:text-[#f3f3f3] ${
        isDark ? "bg-[#181b21]/85" : "bg-[#f5f7fa]/90"
      }`}
      style={{
        fontFamily:
          "'Segoe UI Variable Display', 'Segoe UI Variable Text', 'Segoe UI', 'Be Vietnam Pro', system-ui, sans-serif",
      }}
    >
      {/* WinUI 3 Command & AutoSuggest Header */}
      <header className="shrink-0 border-b border-black/[0.07] dark:border-white/[0.08] bg-white/75 dark:bg-[#20242c]/80 backdrop-blur-xl px-4 sm:px-6 pt-3.5 pb-3 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <RefreshedSearchAppIcon className="w-6 h-6" focused={Boolean(query.trim())} />
            <div className="min-w-0">
              <h1 className="text-[16px] sm:text-[18px] font-semibold tracking-[-0.015em] leading-tight truncate">
                Advanced Search Features
              </h1>
              <div className="text-[11.5px] text-[#52525b] dark:text-[#9ca3af] tabular-nums truncate">
                {query.trim()
                  ? `${visibleResults.length} results in ${SCOPE_NAV_ITEMS.find((s) => s.id === scope)?.label}`
                  : `${corpus.length} indexed items across apps, flags, files, notes & TV`}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isSearchingEpg && (
              <div className="flex items-center gap-1.5 text-[11.5px] text-[#0067b8] dark:text-[#4cc2ff]">
                <SpinningRing className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Searching EPG</span>
              </div>
            )}
            <button
              type="button"
              onClick={() => navigate("/direct-command")}
              className="h-[30px] px-2.5 rounded-[6px] flex items-center gap-1.5 text-[12px] font-medium bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.09] dark:hover:bg-white/[0.13] transition-colors cursor-pointer border-none"
            >
              <Terminal className="w-3.5 h-3.5 opacity-80" />
              <span className="hidden sm:inline">Direct Command</span>
            </button>
          </div>
        </div>

        {/* Fluent AutoSuggestBox + Advanced Query Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (selectedItem) {
                handleOpenItem(selectedItem);
              }
            }}
            className="app-search-box relative flex-1 h-[38px] px-3 rounded-[7px] flex items-center gap-2.5 bg-white dark:bg-[#2a2f38] border border-black/[0.1] dark:border-white/[0.12] focus-within:border-[#0067b8] dark:focus-within:border-[#4cc2ff] shadow-2xs transition-colors"
          >
            <RefreshedSearchAppIcon className="w-4 h-4" focused />
            <input
              ref={inputRef}
              type="text"
              aria-label="Search apps, files, notes, Velocity IDs, commands, or math"
              value={query}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              onChange={(e) => {
                setQuery(e.target.value);
                setSelectedId(null);
              }}
              placeholder="Search apps, settings, Velocity ID (e.g. 96642006), HTML/notes content, /commands, regex, or math..."
              className="flex-1 min-w-0 !bg-transparent text-[13.5px] text-[#111827] dark:text-white placeholder:text-[#6b7280] dark:placeholder:text-[#9ca3af] !outline-none !border-none !border-b-0 !shadow-none py-0"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setSelectedId(null);
                  inputRef.current?.focus();
                }}
                aria-label="Clear search query"
                className="w-6 h-6 rounded-[5px] flex items-center justify-center hover:bg-black/[0.07] dark:hover:bg-white/[0.12] text-[#52525b] dark:text-[#cbd5e1] cursor-pointer border-none bg-transparent shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </form>

          {/* WinUI 3 CommandBar Search Modifiers */}
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              aria-pressed={matchMode === "exact"}
              onClick={() => setMatchMode((m) => (m === "exact" ? "smart" : "exact"))}
              title="Match whole word only"
              className={`h-[32px] px-2.5 rounded-[6px] flex items-center gap-1.5 text-[12px] font-medium transition-colors cursor-pointer border ${
                matchMode === "exact"
                  ? "bg-[#0067b8] dark:bg-[#4cc2ff] text-white dark:text-[#0b1220] border-transparent"
                  : "bg-black/[0.045] dark:bg-white/[0.07] border-black/[0.07] dark:border-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.11]"
              }`}
            >
              <WholeWord className="w-3.5 h-3.5" />
              <span>Exact</span>
            </button>

            <button
              type="button"
              aria-pressed={matchMode === "regex"}
              onClick={() => setMatchMode((m) => (m === "regex" ? "smart" : "regex"))}
              title="Use regular expression pattern"
              className={`h-[32px] px-2.5 rounded-[6px] flex items-center gap-1.5 text-[12px] font-medium transition-colors cursor-pointer border ${
                matchMode === "regex"
                  ? "bg-[#0067b8] dark:bg-[#4cc2ff] text-white dark:text-[#0b1220] border-transparent"
                  : "bg-black/[0.045] dark:bg-white/[0.07] border-black/[0.07] dark:border-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.11]"
              }`}
            >
              <Regex className="w-3.5 h-3.5" />
              <span>Regex</span>
            </button>

            <button
              type="button"
              aria-pressed={caseSensitive}
              onClick={() => setCaseSensitive((prev) => !prev)}
              title="Case-sensitive match"
              className={`h-[32px] px-2.5 rounded-[6px] flex items-center gap-1 text-[12px] font-medium transition-colors cursor-pointer border ${
                caseSensitive
                  ? "bg-[#0067b8] dark:bg-[#4cc2ff] text-white dark:text-[#0b1220] border-transparent"
                  : "bg-black/[0.045] dark:bg-white/[0.07] border-black/[0.07] dark:border-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.11]"
              }`}
            >
              <CaseSensitive className="w-3.5 h-3.5" />
              <span>Aa</span>
            </button>

            <button
              type="button"
              aria-pressed={includeSystemDev}
              onClick={() => setIncludeSystemDev((prev) => !prev)}
              title="Include developer & system hidden items"
              className={`h-[32px] px-2.5 rounded-[6px] flex items-center gap-1.5 text-[12px] font-medium transition-colors cursor-pointer border ${
                includeSystemDev
                  ? "bg-[#0067b8] dark:bg-[#4cc2ff] text-white dark:text-[#0b1220] border-transparent"
                  : "bg-black/[0.045] dark:bg-white/[0.07] border-black/[0.07] dark:border-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.11]"
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>Dev</span>
            </button>

            <WinUISelect
              aria-label="Sort results by"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as AdvancedSearchSort)}
              className="h-[32px] px-2.5 rounded-[6px] bg-white dark:bg-[#2a2f38] border border-black/[0.08] dark:border-white/[0.1] text-[12px] font-medium outline-none cursor-pointer"
            >
              <option value="relevance">Sort: Relevance</option>
              <option value="title">Sort: Title (A–Z)</option>
              <option value="category">Sort: Category</option>
            </WinUISelect>
          </div>
        </div>

        {regexError && (
          <div className="text-[12px] text-rose-600 dark:text-rose-400 font-mono">
            Regex syntax error: {regexError}
          </div>
        )}
      </header>

      {/* Main Three-Region WinUI 3 Body: NavigationView Rail + Results Master + Inspector */}
      <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
        {/* Left NavigationView Scope Rail */}
        <nav
          aria-label="Search scopes"
          className="shrink-0 w-full md:w-[216px] border-b md:border-b-0 md:border-r border-black/[0.07] dark:border-white/[0.08] bg-white/40 dark:bg-[#1c2028]/60 px-2.5 py-2.5 flex md:flex-col gap-1 overflow-x-auto md:overflow-y-auto"
        >
          {SCOPE_NAV_ITEMS.map(({ id, label, Icon }) => {
            const active = scope === id;
            const count = query.trim() ? countsByScope[id] : undefined;
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => {
                  setScope(id);
                  setSelectedId(null);
                }}
                className={`relative shrink-0 h-[34px] px-3 rounded-[6px] flex items-center justify-between gap-2 text-[12.5px] transition-colors cursor-pointer border-none ${
                  active
                    ? "bg-black/[0.065] dark:bg-white/[0.095] font-semibold text-[#111827] dark:text-white"
                    : "bg-transparent hover:bg-black/[0.04] dark:hover:bg-white/[0.05] text-[#374151] dark:text-[#d1d5db] font-medium"
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="hidden md:block absolute left-1 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-full bg-[#0067b8] dark:bg-[#4cc2ff]"
                  />
                )}
                <span className="flex items-center gap-2.5 min-w-0 pl-1">
                  <Icon className="w-4 h-4 shrink-0 opacity-85" />
                  <span className="truncate">{label}</span>
                </span>
                {count !== undefined && (
                  <span className="text-[11.5px] font-medium text-[#52525b] dark:text-[#9ca3af] tabular-nums shrink-0">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Center Results Master Pane */}
        <main className="flex-1 min-w-0 min-h-0 overflow-y-auto px-4 sm:px-5 py-4 space-y-4">
          {/* Instant Inline Math Answer Card */}
          {mathEval && (
            <div className="rounded-[9px] p-3.5 bg-white/95 dark:bg-[#252a33] border border-[#0067b8]/25 dark:border-[#4cc2ff]/30 shadow-xs flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-[7px] bg-[#0067b8]/12 dark:bg-[#4cc2ff]/16 flex items-center justify-center text-[#0067b8] dark:text-[#4cc2ff] shrink-0">
                  <CalculatorIcon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11.5px] text-[#52525b] dark:text-[#9ca3af] truncate">
                    Instant Calculation · {mathEval.expression}
                  </div>
                  <div className="text-[20px] font-semibold tracking-tight tabular-nums text-[#111827] dark:text-white">
                    = {mathEval.formattedResult}
                  </div>
                  {(mathEval.hex || mathEval.binary) && (
                    <div className="text-[11px] font-mono text-[#52525b] dark:text-[#9ca3af] mt-0.5">
                      {[mathEval.hex, mathEval.binary].filter(Boolean).join(" · ")}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(mathEval.formattedResult).catch(() => {});
                    showAppToast(`Copied ${mathEval.formattedResult}`, {
                      appName: "Advanced Search Features",
                    });
                  }}
                  className="h-[30px] px-3 rounded-[6px] bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.1] dark:hover:bg-white/[0.16] text-[12px] font-medium cursor-pointer border-none"
                >
                  Copy
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/calculator")}
                  className="h-[30px] px-3 rounded-[6px] bg-[#0067b8] dark:bg-[#4cc2ff] text-white dark:text-[#0b1220] text-[12px] font-semibold cursor-pointer border-none"
                >
                  Calculator
                </button>
              </div>
            </div>
          )}

          {!query.trim() ? (
            <div className="space-y-5">
              {/* Recent Search History */}
              {history.length > 0 && (
                <section className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <h2 className="text-[12.5px] font-semibold text-[#111827] dark:text-white flex items-center gap-1.5">
                      <History className="w-3.5 h-3.5 opacity-75" />
                      <span>Recent Searches</span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => setHistory(clearSearchHistoryEntries())}
                      className="text-[11.5px] font-medium text-[#52525b] dark:text-[#9ca3af] hover:text-[#111827] dark:hover:text-white flex items-center gap-1 cursor-pointer border-none bg-transparent"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Clear all</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {history.slice(0, 8).map((entry) => (
                      <div
                        key={entry.query}
                        className="group h-[36px] px-2.5 rounded-[7px] bg-white/80 dark:bg-white/[0.05] border border-black/[0.06] dark:border-white/[0.08] hover:border-[#0067b8]/35 dark:hover:border-[#4cc2ff]/40 flex items-center justify-between gap-2 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => setQuery(entry.query)}
                          className="flex-1 min-w-0 flex items-center gap-2 text-left cursor-pointer border-none bg-transparent p-0"
                        >
                          <Clock className="w-3.5 h-3.5 opacity-55 shrink-0" />
                          <span className="text-[12.5px] font-medium truncate">{entry.query}</span>
                        </button>
                        <button
                          type="button"
                          aria-label={`Remove ${entry.query} from history`}
                          onClick={() => setHistory(removeSearchHistoryEntry(entry.query))}
                          className="w-5 h-5 rounded flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-black/10 dark:hover:bg-white/15 cursor-pointer border-none bg-transparent"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Suggested Items (Taskbar Search Parity) */}
              <section className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-[12.5px] font-semibold text-[#111827] dark:text-white flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#0067b8] dark:text-[#4cc2ff]" />
                    <span>Recommended across Sodium</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setSuggestionSeed((s) => s + 1)}
                    className="text-[11.5px] font-medium text-[#52525b] dark:text-[#9ca3af] hover:text-[#111827] dark:hover:text-white flex items-center gap-1 cursor-pointer border-none bg-transparent"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Refresh</span>
                  </button>
                </div>
                <div className="space-y-1">{smartSuggestions.map(renderResultRow)}</div>
              </section>

              {/* Power Search Examples */}
              <section className="space-y-2">
                <h2 className="text-[12.5px] font-semibold text-[#111827] dark:text-white px-1">
                  Advanced Query Examples
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {QUICK_PROMPTS.map((sample) => (
                    <button
                      key={sample.query}
                      type="button"
                      onClick={() => {
                        setQuery(sample.query);
                        if (sample.query.startsWith("/^")) {
                          setMatchMode("regex");
                        }
                        inputRef.current?.focus();
                      }}
                      className="p-2.5 rounded-[7px] bg-white/80 dark:bg-white/[0.05] border border-black/[0.06] dark:border-white/[0.08] hover:border-[#0067b8]/45 dark:hover:border-[#4cc2ff]/45 text-left transition-colors cursor-pointer"
                    >
                      <div className="text-[11px] font-semibold text-[#0067b8] dark:text-[#4cc2ff]">
                        {sample.label}
                      </div>
                      <div className="text-[12.5px] font-mono text-[#111827] dark:text-white mt-0.5 truncate">
                        {sample.query}
                      </div>
                      <div className="text-[11px] text-[#6b7280] dark:text-[#9ca3af] mt-0.5 truncate">
                        {sample.hint}
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            </div>
          ) : visibleResults.length === 0 ? (
            <div className="rounded-[10px] p-8 text-center bg-white/75 dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.07] space-y-2">
              <Search className="w-8 h-8 mx-auto opacity-45" />
              <div className="text-[14px] font-semibold">No matches in this scope</div>
              <p className="text-[12.5px] text-[#52525b] dark:text-[#9ca3af]">
                Try switching to All Results, disabling Exact/Case filters, or searching on the web.
              </p>
              {scope !== "all" && (
                <button
                  type="button"
                  onClick={() => setScope("all")}
                  className="mt-2 h-[30px] px-3.5 rounded-[6px] bg-[#0067b8] dark:bg-[#4cc2ff] text-white dark:text-[#0b1220] text-[12px] font-semibold cursor-pointer border-none"
                >
                  View All Results ({countsByScope.all})
                </button>
              )}
            </div>
          ) : scope === "all" ? (
            <div className="space-y-4">
              {/* Best Match Section */}
              <section className="space-y-1.5">
                <div className="px-1 text-[12px] font-semibold text-[#111827] dark:text-white">
                  Best match
                </div>
                {renderResultRow(visibleResults[0]!)}
              </section>

              {/* Remaining Ranked Results */}
              {visibleResults.length > 1 && (
                <section className="space-y-1.5">
                  <div className="px-1 flex items-center justify-between text-[12px] font-semibold text-[#111827] dark:text-white">
                    <span>More results</span>
                    <span className="font-normal text-[#52525b] dark:text-[#9ca3af] tabular-nums">
                      {visibleResults.length - 1}
                    </span>
                  </div>
                  <div className="space-y-1">{visibleResults.slice(1).map(renderResultRow)}</div>
                </section>
              )}
            </div>
          ) : (
            <div className="space-y-1">{visibleResults.map(renderResultRow)}</div>
          )}
        </main>

        {/* Right WinUI 3 Preview & Action Inspector Pane */}
        <aside
          aria-label="Result preview and actions"
          className="hidden lg:block w-[320px] xl:w-[348px] shrink-0 border-l border-black/[0.07] dark:border-white/[0.08] bg-white/55 dark:bg-[#1e222a]/70"
        >
          {renderInspectorPane()}
        </aside>
      </div>
    </div>
  );
};
