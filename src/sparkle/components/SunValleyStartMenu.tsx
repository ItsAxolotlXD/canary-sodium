import React, { useState, useMemo, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Check,
  Cloud,
  CloudRain,
  ExternalLink,
  FileText,
  FolderOutput,
  Image as ImageIcon,
  LayoutGrid,
  Lock,
  Maximize2,
  Menu,
  Monitor,
  Moon,
  Palette,
  Pin,
  PinOff,
  Power,
  RotateCcw,
  Settings as SettingsIcon,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Tv,
} from "lucide-react";
import type { StartMenuAppItem } from "./WindowsStartMenu";
import type { Channel } from "../types";
import { Fluent3DGalleryIcon, Fluent3DArticlesIcon, Fluent3DNotesIcon } from "./Fluent3DIcons";
import { useNotes } from "../context/NotesContext";
import { NEWS_DATA } from "../data/news";
import {
  DEFAULT_GALLERY_ITEMS,
  galleryDB,
  type GalleryMediaItem,
} from "../services/galleryStorage";
import { useCityWeather } from "../hooks/useCityWeather";
import { CITY_WEATHER_DATA, loadWidgetsPrefs } from "./WindowsWidgetsBoard";
import { FluentAdaptiveIcon } from "./FluentRegularIcons";
import { useSettings } from "../hooks/useSettings";
import { isAppUninstalled, useUninstalledAppIds } from "../services/appInstallStore";
import { isRoutePinnedToTaskbar, pinActions, usePinState } from "../services/pinStore";
import { setSodiumDragData } from "../utils/sodiumDragData";
import {
  toggleTileLiveMode,
  isTileLiveModeEnabled,
  useWin8PersonalizeState,
} from "../services/win8PersonalizeStore";
import {
  TILE_BLOCK_COLOR_PRESETS,
  getMetroTileColor,
  setCustomTileColor,
  useCustomTileColors,
} from "./MetroFlipLaunchOverlay";
import { WindowsContextMenu, type WindowsContextMenuItem } from "./WindowsContextMenu";

export type SunValleyTileSize = "small" | "medium" | "wide" | "large";
export type SunValleyTileGroup = 1 | 2;

export interface SunValleyTileConfig {
  id: string;
  size: SunValleyTileSize;
  group: SunValleyTileGroup;
}

export const SUN_VALLEY_TILES_STORAGE_KEY = "sparkle_sun_valley_tiles_v1";
export const SUN_VALLEY_TILES_RESET_EVENT = "sparkle:sun-valley-tiles-reset";
export const SUN_VALLEY_CUSTOMIZE_TOGGLE_EVENT = "sparkle:sun-valley-customize-toggle";
export const SUN_VALLEY_PIN_TILE_EVENT = "sparkle:sun-valley-pin-tile";

const DESKTOP_TILE_ID = "tile-desktop";

export const DEFAULT_SUN_VALLEY_TILES: SunValleyTileConfig[] = [
  // Group 1: Office & Productivity (8-column dense layout: 2x4 wide cards + medium + 1x1 quad)
  { id: "app-notes", size: "wide", group: 1 },
  { id: "app-feed", size: "wide", group: 1 },
  { id: "app-notepad", size: "medium", group: 1 },
  { id: "app-html-writer", size: "medium", group: 1 },
  { id: "app-watch", size: "medium", group: 1 },
  { id: "app-file-explorer", size: "small", group: 1 },
  { id: "app-calculator", size: "small", group: 1 },
  { id: "app-project-odion", size: "small", group: 1 },
  { id: "app-direct-command", size: "small", group: 1 },

  // Group 2: Entertainment & Media
  { id: "app-photos", size: "wide", group: 2 },
  { id: "app-weather", size: "wide", group: 2 },
  { id: "app-clock", size: "wide", group: 2 },
  { id: "app-craftmine", size: "medium", group: 2 },
  { id: "app-photopea", size: "small", group: 2 },
  { id: "app-draws", size: "small", group: 2 },
  { id: "app-camera", size: "small", group: 2 },
  { id: "app-spotify", size: "small", group: 2 },
];

const SV_TILE_SIZE_CYCLE: SunValleyTileSize[] = ["small", "medium", "wide", "large"];

const SV_TILE_SIZE_LABELS: Record<SunValleyTileSize, string> = {
  small: "S",
  medium: "M",
  wide: "W",
  large: "L",
};

const SV_LIVE_TILE_SCHEDULES: Record<string, { initialDelayMs: number; intervalMs: number }> = {
  "app-photos": { initialDelayMs: 2600, intervalMs: 6200 },
  "app-weather": { initialDelayMs: 3600, intervalMs: 7400 },
  "app-notes": { initialDelayMs: 4500, intervalMs: 6800 },
  "app-feed": { initialDelayMs: 5600, intervalMs: 7800 },
  "app-task-manager": { initialDelayMs: 6600, intervalMs: 5200 },
  "app-store": { initialDelayMs: 7600, intervalMs: 8200 },
  "app-clock": { initialDelayMs: 8600, intervalMs: 8800 },
  "app-watch": { initialDelayMs: 9600, intervalMs: 7000 },
  "app-home": { initialDelayMs: 10600, intervalMs: 9400 },
  __generic: { initialDelayMs: 6400, intervalMs: 7600 },
};

function isValidSvTileSize(val: unknown): val is SunValleyTileSize {
  return val === "small" || val === "medium" || val === "wide" || val === "large";
}

export function loadSavedSunValleyTiles(): SunValleyTileConfig[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SUN_VALLEY_TILES_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const clean: SunValleyTileConfig[] = [];
    const seen = new Set<string>();
    for (const item of parsed) {
      if (!item || typeof item !== "object") continue;
      const id = (item as { id?: unknown }).id;
      const size = (item as { size?: unknown }).size;
      const groupRaw = (item as { group?: unknown }).group;
      const group: SunValleyTileGroup = groupRaw === 1 || groupRaw === 2 ? groupRaw : 1;
      if (typeof id === "string" && !seen.has(id) && isValidSvTileSize(size)) {
        seen.add(id);
        clean.push({ id, size, group });
      }
    }
    return clean;
  } catch {
    return null;
  }
}

export function saveSunValleyTiles(tiles: SunValleyTileConfig[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SUN_VALLEY_TILES_STORAGE_KEY, JSON.stringify(tiles));
  } catch {
    // ignore storage errors
  }
}

export function resetSunValleyTilesStorage(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(SUN_VALLEY_TILES_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(SUN_VALLEY_TILES_RESET_EVENT));
  } catch {
    // ignore storage errors
  }
}

export function pinAppToSunValleyTiles(appId: string): void {
  if (typeof window === "undefined" || !appId) return;
  const current = loadSavedSunValleyTiles() ?? [...DEFAULT_SUN_VALLEY_TILES];
  if (!current.some((t) => t.id === appId)) {
    saveSunValleyTiles([...current, { id: appId, size: "medium", group: 1 }]);
  }
  window.dispatchEvent(new CustomEvent(SUN_VALLEY_PIN_TILE_EVENT, { detail: { appId } }));
}

function reconcileSunValleyTiles(
  saved: SunValleyTileConfig[] | null,
  allApps: StartMenuAppItem[],
  startUnpinned: readonly string[],
): SunValleyTileConfig[] {
  const validIds = new Set<string>([DESKTOP_TILE_ID, ...allApps.map((a) => a.id)]);
  const unpinnedSet = new Set(startUnpinned);
  const source = saved ?? DEFAULT_SUN_VALLEY_TILES;
  const result: SunValleyTileConfig[] = [];
  const seen = new Set<string>();

  for (const tile of source) {
    if (validIds.has(tile.id) && !unpinnedSet.has(tile.id) && !seen.has(tile.id)) {
      seen.add(tile.id);
      result.push(tile);
    }
  }
  return result;
}

interface SunValleyStartMenuProps {
  menuRef: React.RefObject<HTMLDivElement | null>;
  powerMenuRef: React.RefObject<HTMLDivElement | null>;
  isLightMode: boolean;
  uiScaleMult: number;
  reduceAllMotion: boolean;
  displayAccountName: string;
  displayAvatar?: string | null;
  allApps: StartMenuAppItem[];
  tileApps?: StartMenuAppItem[];
  suggestedApps: StartMenuAppItem[];
  pinnedApps: StartMenuAppItem[];
  channels?: Channel[];
  coloredTiles?: boolean;
  onToggleColoredTiles?: (next: boolean) => void;
  onClose: () => void;
  onLaunchApp: (app: StartMenuAppItem) => void;
  onLaunchRoute: (route: string, state?: Record<string, unknown>) => void;
  onSelectChannel?: (channel: Channel) => void;
  onLockScreen?: () => void;
  onRestartSystem?: () => void;
  onOpenStartContextMenu: (e: React.MouseEvent) => void;
  onOpenAppContextMenu: (e: React.MouseEvent, app: StartMenuAppItem) => void;
}

const ALPHABET_KEYS = [
  "#",
  "A",
  "B",
  "C",
  "D",
  "E",
  "F",
  "G",
  "H",
  "I",
  "J",
  "K",
  "L",
  "M",
  "N",
  "O",
  "P",
  "Q",
  "R",
  "S",
  "T",
  "U",
  "V",
  "W",
  "X",
  "Y",
  "Z",
];

function getBucketLetter(label: string): string {
  const ch = label.trim().charAt(0).toUpperCase();
  return ch >= "A" && ch <= "Z" ? ch : "#";
}

function getSvTileSpanClass(size: SunValleyTileSize): string {
  switch (size) {
    case "small":
      return "col-span-1 row-span-1";
    case "medium":
      return "col-span-2 row-span-2";
    case "wide":
      return "col-span-4 row-span-2";
    case "large":
      return "col-span-4 row-span-4";
  }
}

function getWeatherGlyph(condition?: "cloudy" | "sunny" | "rain", isDay?: boolean) {
  if (condition === "rain") {
    return <CloudRain className="w-7 h-7 shrink-0" strokeWidth={1.6} />;
  }
  if (condition === "sunny") {
    return isDay === false ? (
      <Moon className="w-7 h-7 shrink-0" strokeWidth={1.5} />
    ) : (
      <Sun className="w-7 h-7 shrink-0" strokeWidth={1.6} />
    );
  }
  return isDay === false ? (
    <Moon className="w-7 h-7 shrink-0" strokeWidth={1.5} />
  ) : (
    <Cloud className="w-7 h-7 shrink-0" strokeWidth={1.6} />
  );
}

interface SunValleyLiveSwapProps {
  swapKey: string | number;
  reduceAllMotion: boolean;
  className?: string;
  children: React.ReactNode;
}

const SunValleyLiveSwap: React.FC<SunValleyLiveSwapProps> = ({
  swapKey,
  reduceAllMotion,
  className = "",
  children,
}) => (
  <div className="relative w-full h-full min-w-0 min-h-0 overflow-hidden">
    <AnimatePresence initial={false}>
      <motion.div
        key={swapKey}
        data-live-swap-key={String(swapKey)}
        initial={reduceAllMotion ? false : { y: "100%", opacity: 0.25 }}
        animate={{ y: 0, opacity: 1 }}
        {...(reduceAllMotion ? {} : { exit: { y: "-100%", opacity: 0.25 } })}
        transition={reduceAllMotion ? { duration: 0 } : { duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
        className={`absolute inset-0 w-full h-full min-w-0 min-h-0 overflow-hidden ${className}`}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  </div>
);

export const SunValleyStartMenu: React.FC<SunValleyStartMenuProps> = ({
  menuRef,
  powerMenuRef,
  isLightMode,
  uiScaleMult,
  reduceAllMotion,
  displayAccountName,
  displayAvatar,
  allApps,
  tileApps,
  suggestedApps,
  pinnedApps,
  channels = [],
  coloredTiles: coloredTilesProp,
  onToggleColoredTiles,
  onClose,
  onLaunchApp,
  onLaunchRoute,
  onSelectChannel,
  onLockScreen,
  onRestartSystem,
  onOpenStartContextMenu,
  onOpenAppContextMenu,
}) => {
  const { settings, updateSetting } = useSettings();
  const isColoredTiles =
    typeof coloredTilesProp === "boolean" ? coloredTilesProp : Boolean(settings.coloredTiles);
  const handleToggleColoredTiles = () => {
    const next = !isColoredTiles;
    if (onToggleColoredTiles) {
      onToggleColoredTiles(next);
    } else {
      updateSetting("coloredTiles", next);
    }
  };

  const [isRailExpanded, setIsRailExpanded] = useState(false);
  const [isPowerMenuOpen, setIsPowerMenuOpen] = useState(false);
  const [showLetterGrid, setShowLetterGrid] = useState(false);
  const [customizeMode, setCustomizeMode] = useState(false);
  const [editingColorTileId, setEditingColorTileId] = useState<string | null>(null);
  const [savedTiles, setSavedTiles] = useState<SunValleyTileConfig[] | null>(
    loadSavedSunValleyTiles,
  );
  const [draggedTileId, setDraggedTileId] = useState<string | null>(null);
  const [dropTargetTileId, setDropTargetTileId] = useState<string | null>(null);
  const [dropTargetGroup, setDropTargetGroup] = useState<SunValleyTileGroup | null>(null);
  const [tileContextMenu, setTileContextMenu] = useState<{
    x: number;
    y: number;
    tileId: string;
  } | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [liveTicks, setLiveTicks] = useState<Record<string, number>>({});
  const [galleryItems, setGalleryItems] = useState<GalleryMediaItem[]>(DEFAULT_GALLERY_ITEMS);
  const appListRef = useRef<HTMLDivElement>(null);

  const { notes, setActiveNoteId } = useNotes();
  const { startUnpinned, taskbarPins } = usePinState();
  const uninstalledAppIds = useUninstalledAppIds();
  const personalize = useWin8PersonalizeState();
  const customTileColors = useCustomTileColors();

  const [widgetsPrefs] = useState(() => loadWidgetsPrefs());
  const { data: liveCityWeather } = useCityWeather(widgetsPrefs.selectedCityId);

  const activeCityWeather = useMemo(() => {
    const selected =
      CITY_WEATHER_DATA.find((c) => c.id === widgetsPrefs.selectedCityId) ||
      CITY_WEATHER_DATA.find((c) => c.id === "hanoi") ||
      CITY_WEATHER_DATA[0];
    return liveCityWeather ? { ...selected, ...liveCityWeather } : selected;
  }, [widgetsPrefs.selectedCityId, liveCityWeather]);

  useEffect(() => {
    const clockTimer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(clockTimer);
  }, []);

  useEffect(() => {
    const timeoutIds: number[] = [];
    const intervalIds: number[] = [];

    for (const [tileId, schedule] of Object.entries(SV_LIVE_TILE_SCHEDULES)) {
      const bump = () =>
        setLiveTicks((prev) => ({
          ...prev,
          [tileId]: (prev[tileId] ?? 0) + 1,
        }));
      const tId = window.setTimeout(() => {
        bump();
        const iId = window.setInterval(bump, schedule.intervalMs);
        intervalIds.push(iId);
      }, schedule.initialDelayMs);
      timeoutIds.push(tId);
    }

    return () => {
      timeoutIds.forEach((id) => window.clearTimeout(id));
      intervalIds.forEach((id) => window.clearInterval(id));
    };
  }, []);

  useEffect(() => {
    let active = true;
    galleryDB
      .getAll()
      .then((items) => {
        if (active && items.length > 0) {
          setGalleryItems(items);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onReset = () => setSavedTiles(null);
    const onCustomizeToggle = () => setCustomizeMode((prev) => !prev);
    const onPinSync = () => setSavedTiles(loadSavedSunValleyTiles());
    window.addEventListener(SUN_VALLEY_TILES_RESET_EVENT, onReset);
    window.addEventListener(SUN_VALLEY_CUSTOMIZE_TOGGLE_EVENT, onCustomizeToggle);
    window.addEventListener(SUN_VALLEY_PIN_TILE_EVENT, onPinSync);
    return () => {
      window.removeEventListener(SUN_VALLEY_TILES_RESET_EVENT, onReset);
      window.removeEventListener(SUN_VALLEY_CUSTOMIZE_TOGGLE_EVENT, onCustomizeToggle);
      window.removeEventListener(SUN_VALLEY_PIN_TILE_EVENT, onPinSync);
    };
  }, []);

  const sortedApps = useMemo(
    () =>
      [...allApps].sort((a, b) => a.label.localeCompare(b.label, "en", { sensitivity: "base" })),
    [allApps],
  );

  const groupedApps = useMemo(() => {
    const groups = new Map<string, StartMenuAppItem[]>();
    sortedApps.forEach((app) => {
      const bucket = getBucketLetter(app.label);
      const list = groups.get(bucket);
      if (list) list.push(app);
      else groups.set(bucket, [app]);
    });
    return Array.from(groups.entries());
  }, [sortedApps]);

  const availableLetters = useMemo(
    () => new Set(groupedApps.map(([letter]) => letter)),
    [groupedApps],
  );

  const effectiveTileApps = tileApps ?? allApps;

  const appById = useMemo(() => {
    const map = new Map<string, StartMenuAppItem>();
    effectiveTileApps.forEach((a) => map.set(a.id, a));
    allApps.forEach((a) => map.set(a.id, a));
    return map;
  }, [effectiveTileApps, allApps]);

  const tiles = useMemo(
    () => reconcileSunValleyTiles(savedTiles, effectiveTileApps, startUnpinned),
    [savedTiles, effectiveTileApps, startUnpinned],
  );

  const groupedTiles = useMemo(
    () => ({
      1: tiles.filter((t) => t.group === 1),
      2: tiles.filter((t) => t.group === 2),
    }),
    [tiles],
  );

  const commitTiles = (nextTiles: SunValleyTileConfig[]) => {
    setSavedTiles(nextTiles);
    saveSunValleyTiles(nextTiles);
  };

  const handleResizeTile = (tileId: string, nextSize: SunValleyTileSize) => {
    const next = tiles.map((t) => (t.id === tileId ? { ...t, size: nextSize } : t));
    commitTiles(next);
  };

  const handleCycleTileSize = (tileId: string) => {
    const target = tiles.find((t) => t.id === tileId);
    if (!target) return;
    const idx = SV_TILE_SIZE_CYCLE.indexOf(target.size);
    const nextSize = SV_TILE_SIZE_CYCLE[(idx + 1) % SV_TILE_SIZE_CYCLE.length] ?? "medium";
    handleResizeTile(tileId, nextSize);
  };

  const handleMoveTileToTarget = (sourceId: string, targetId: string) => {
    if (sourceId === targetId) return;
    const current = [...tiles];
    const fromIdx = current.findIndex((t) => t.id === sourceId);
    const toIdx = current.findIndex((t) => t.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const targetTile = current[toIdx];
    const [moved] = current.splice(fromIdx, 1);
    if (!moved) return;
    const relocated: SunValleyTileConfig = targetTile
      ? { ...moved, group: targetTile.group }
      : moved;
    current.splice(toIdx, 0, relocated);
    commitTiles(current);
  };

  const handleMoveTileToGroup = (sourceId: string, targetGroup: SunValleyTileGroup) => {
    const current = [...tiles];
    const fromIdx = current.findIndex((t) => t.id === sourceId);
    if (fromIdx === -1) return;
    const [moved] = current.splice(fromIdx, 1);
    if (!moved) return;
    current.push({ ...moved, group: targetGroup });
    commitTiles(current);
  };

  const handleNudgeTile = (tileId: string, delta: -1 | 1) => {
    const target = tiles.find((t) => t.id === tileId);
    if (!target) return;
    const groupList = tiles.filter((t) => t.group === target.group);
    const groupIdx = groupList.findIndex((t) => t.id === tileId);
    const swapPartner = groupList[groupIdx + delta];
    if (!swapPartner) return;
    const current = [...tiles];
    const aIdx = current.findIndex((t) => t.id === tileId);
    const bIdx = current.findIndex((t) => t.id === swapPartner.id);
    if (aIdx === -1 || bIdx === -1) return;
    const tmp = current[aIdx];
    const partner = current[bIdx];
    if (!tmp || !partner) return;
    current[aIdx] = partner;
    current[bIdx] = tmp;
    commitTiles(current);
  };

  const handleResetTiles = () => {
    setSavedTiles(null);
    resetSunValleyTilesStorage();
  };

  const topSuggested = useMemo(() => {
    const source = suggestedApps.length > 0 ? suggestedApps : pinnedApps;
    return source.slice(0, 5);
  }, [suggestedApps, pinnedApps]);

  const latestNote = useMemo(() => {
    if (!notes || notes.length === 0) return null;
    return [...notes].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0] ?? null;
  }, [notes]);

  const notePlainSnippet = useMemo(() => {
    const raw = latestNote?.content || "";
    return raw
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }, [latestNote]);

  const photoGalleryItems = useMemo(
    () => galleryItems.filter((item) => item.type === "image" || Boolean(item.thumbnailUrl)),
    [galleryItems],
  );

  const getLiveTick = (tileId: string) => liveTicks[tileId] ?? liveTicks.__generic ?? 0;

  const dayName = now.toLocaleDateString("en-US", { weekday: "long" });
  const dayNumber = now.getDate();
  const monthName = now.toLocaleDateString("en-US", { month: "long" });
  const timeString = now.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });

  const uninstalledApps = useMemo(
    () => effectiveTileApps.filter((a) => isAppUninstalled(a.id, uninstalledAppIds)),
    [effectiveTileApps, uninstalledAppIds],
  );

  const scrollToLetter = (letter: string) => {
    setShowLetterGrid(false);
    const container = appListRef.current;
    if (!container) return;
    const el = container.querySelector<HTMLElement>(`[data-sv-letter="${letter}"]`);
    if (el) {
      el.scrollIntoView({ block: "start", behavior: reduceAllMotion ? "auto" : "smooth" });
    }
  };

  const neutralTileSurfaceClass = isLightMode
    ? "bg-white/85 hover:bg-white border border-black/[0.06] hover:border-black/[0.18] text-[#1a1a1a]"
    : "bg-[#323234]/90 hover:bg-[#3c3c3e] border border-white/[0.06] hover:border-white/[0.18] text-white";

  const coloredTileSurfaceClass =
    "border border-white/15 hover:border-white/45 hover:brightness-110 text-white";

  const accountInitial = displayAccountName.trim().charAt(0).toUpperCase() || "S";

  const launchTile = (tileId: string) => {
    if (tileId === DESKTOP_TILE_ID) {
      onClose();
      return;
    }
    const app = appById.get(tileId);
    if (app) {
      onLaunchApp(app);
    }
  };

  const renderTileCard = (tile: SunValleyTileConfig) => {
    const app = appById.get(tile.id);
    const isDesktopTile = tile.id === DESKTOP_TILE_ID;
    const label = isDesktopTile ? "Desktop" : (app?.label ?? tile.id.replace(/^app-/, ""));
    const spanClass = getSvTileSpanClass(tile.size);
    const tileLive = isTileLiveModeEnabled(tile.id, personalize);
    const tick = getLiveTick(tile.id);
    const tileColor = getMetroTileColor(tile.id, customTileColors);
    const isDragged = draggedTileId === tile.id;
    const isDropTarget = dropTargetTileId === tile.id && draggedTileId !== tile.id;
    const useColorSurface = isColoredTiles;
    const showLiveContent = tileLive && (tile.size === "wide" || tile.size === "large");

    const dragProps = {
      draggable: true,
      onDragStart: (e: React.DragEvent<HTMLElement>) => {
        setDraggedTileId(tile.id);
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", tile.id);
        if (app) {
          setSodiumDragData(
            e,
            {
              kind: "app",
              appId: app.id,
              label: app.label,
              route: app.route || "/",
              externalUrl: app.externalUrl,
            },
            { preserveTextPlain: true },
          );
        }
      },
      onDragOver: (e: React.DragEvent<HTMLElement>) => {
        if (!draggedTileId || draggedTileId === tile.id) return;
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = "move";
        if (dropTargetTileId !== tile.id) {
          setDropTargetTileId(tile.id);
        }
      },
      onDragLeave: (e: React.DragEvent<HTMLElement>) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setDropTargetTileId((prev) => (prev === tile.id ? null : prev));
        }
      },
      onDrop: (e: React.DragEvent<HTMLElement>) => {
        e.preventDefault();
        e.stopPropagation();
        if (draggedTileId && draggedTileId !== tile.id) {
          handleMoveTileToTarget(draggedTileId, tile.id);
        }
        setDraggedTileId(null);
        setDropTargetTileId(null);
        setDropTargetGroup(null);
      },
      onDragEnd: () => {
        setDraggedTileId(null);
        setDropTargetTileId(null);
        setDropTargetGroup(null);
      },
      onContextMenu: (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setTileContextMenu({ x: e.clientX, y: e.clientY, tileId: tile.id });
      },
    };

    const customizeOverlay = customizeMode && (
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute top-1 right-1 z-30 flex items-center gap-0.5 bg-black/80 px-1 py-0.5 rounded-[2px]"
      >
        {tile.size !== "small" && (
          <button
            type="button"
            title="Move earlier"
            aria-label={`Move ${label} earlier`}
            onClick={(e) => {
              e.stopPropagation();
              handleNudgeTile(tile.id, -1);
            }}
            className="w-4 h-4 flex items-center justify-center hover:bg-white/20 text-white bg-transparent border-none cursor-pointer"
          >
            <ArrowLeft className="w-3 h-3" />
          </button>
        )}
        <button
          type="button"
          title={`Size: ${tile.size} (click to resize)`}
          aria-label={`Resize ${label} (${tile.size})`}
          onClick={(e) => {
            e.stopPropagation();
            handleCycleTileSize(tile.id);
          }}
          className="px-1 h-4 text-[10px] font-semibold uppercase tracking-wide text-white hover:bg-white/20 bg-transparent border-none cursor-pointer"
        >
          {SV_TILE_SIZE_LABELS[tile.size]}
        </button>
        {isColoredTiles && (
          <button
            type="button"
            title="Change block color"
            aria-label={`Change block color for ${label}`}
            onClick={(e) => {
              e.stopPropagation();
              setEditingColorTileId(tile.id);
            }}
            className="w-4 h-4 flex items-center justify-center hover:bg-white/20 text-white bg-transparent border-none cursor-pointer"
          >
            <Palette className="w-2.5 h-2.5" />
          </button>
        )}
        {tile.size !== "small" && (
          <button
            type="button"
            title="Move later"
            aria-label={`Move ${label} later`}
            onClick={(e) => {
              e.stopPropagation();
              handleNudgeTile(tile.id, 1);
            }}
            className="w-4 h-4 flex items-center justify-center hover:bg-white/20 text-white bg-transparent border-none cursor-pointer"
          >
            <ArrowRight className="w-3 h-3" />
          </button>
        )}
      </div>
    );

    const dragStateClass = `${isDragged ? "opacity-45 scale-95" : ""} ${
      isDropTarget ? "ring-2 ring-[#0078d4] dark:ring-[#4cc2ff] scale-[1.02]" : ""
    }`;

    const surfaceStyle: React.CSSProperties | undefined = useColorSurface
      ? { backgroundColor: tileColor }
      : undefined;

    const surfaceClass = useColorSurface ? coloredTileSurfaceClass : neutralTileSurfaceClass;

    const renderInnerBody = (): {
      node: React.ReactNode;
      liveKind?: string;
      customBg?: React.CSSProperties;
      onActivate?: () => void;
    } => {
      // 1. Notes Live Tile (2x4 / 4x4)
      if (showLiveContent && tile.id === "app-notes") {
        const phase = tick % 2;
        const noteCount = notes?.length || 0;
        return {
          liveKind: "notes",
          node: (
            <SunValleyLiveSwap
              swapKey={`sv-notes-${phase}-${latestNote?.id ?? "none"}`}
              reduceAllMotion={reduceAllMotion}
              className="p-2.5 flex flex-col justify-between text-left"
            >
              <div className="min-w-0">
                <div className="text-[12.5px] font-semibold truncate">
                  {phase === 0 ? latestNote?.title?.trim() || "Quick workspace note" : "Notes"}
                </div>
                <div className="text-[10.5px] opacity-80 line-clamp-2 mt-0.5 leading-snug">
                  {phase === 0
                    ? notePlainSnippet ||
                      "Capture tasks, scratchpad ideas, and meeting highlights in Notes."
                    : `${noteCount > 0 ? noteCount : 3} synced notes · Ready to edit`}
                </div>
              </div>
              <div className="flex items-center justify-between text-[10px] opacity-80">
                <span className="inline-flex items-center gap-1">
                  <Fluent3DNotesIcon className="w-3.5 h-3.5" />
                  <span>Notes</span>
                </span>
                <span>{noteCount > 0 ? `${noteCount} notes` : "Pinned"}</span>
              </div>
            </SunValleyLiveSwap>
          ),
          onActivate: () => {
            if (latestNote) setActiveNoteId(latestNote.id);
            onLaunchRoute("/notes");
            onClose();
          },
        };
      }

      // 2. Feed / News Live Tile (2x4 / 4x4)
      if (showLiveContent && tile.id === "app-feed") {
        const pool = NEWS_DATA.slice(0, 4);
        const article = pool[tick % pool.length] ?? NEWS_DATA[0];
        const cleanTitle = article?.title?.replace(/^#\s*/, "") || "Sodium Platform Updates";
        if (tile.size === "large") {
          const offset = pool.length > 0 ? tick % pool.length : 0;
          const rotated = [...pool.slice(offset), ...pool.slice(0, offset)].slice(0, 3);
          return {
            liveKind: "feed",
            node: (
              <SunValleyLiveSwap
                swapKey={`sv-feed-lg-${offset}`}
                reduceAllMotion={reduceAllMotion}
                className="p-2.5 flex flex-col justify-between text-left"
              >
                <div className="space-y-1.5 min-h-0 overflow-hidden">
                  {rotated.map((item) => (
                    <div key={item.id} className="flex items-start gap-2 min-w-0">
                      <img
                        src={item.coverImage}
                        alt={item.title.replace(/^#\s*/, "")}
                        className="w-10 h-9 object-cover shrink-0 rounded-[1px]"
                        draggable={false}
                      />
                      <span className="text-[11px] leading-snug line-clamp-2 min-w-0">
                        {item.title.replace(/^#\s*/, "")}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between text-[10px] opacity-80 pt-1">
                  <span>Sodium Feed</span>
                  <Fluent3DArticlesIcon className="w-3.5 h-3.5" />
                </div>
              </SunValleyLiveSwap>
            ),
            onActivate: () => {
              onLaunchRoute(article ? `/news/${article.slug}` : "/news");
              onClose();
            },
          };
        }
        return {
          liveKind: "feed",
          node: (
            <SunValleyLiveSwap
              swapKey={`sv-feed-${article?.id ?? tick}`}
              reduceAllMotion={reduceAllMotion}
              className="p-2.5 flex flex-col justify-between text-left"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="min-w-0 flex-1">
                  <div className="text-[12px] font-semibold line-clamp-2 leading-snug">
                    {cleanTitle}
                  </div>
                  <div className="text-[10px] opacity-75 mt-0.5 truncate">
                    {article?.publishedAt || "Latest update"}
                  </div>
                </div>
                {article?.coverImage && (
                  <img
                    src={article.coverImage}
                    alt={cleanTitle}
                    className="w-11 h-11 object-cover shrink-0 rounded-[1px]"
                    draggable={false}
                  />
                )}
              </div>
              <div className="flex items-center justify-between text-[10px] opacity-80">
                <span>Sodium Feed</span>
                <Fluent3DArticlesIcon className="w-3.5 h-3.5" />
              </div>
            </SunValleyLiveSwap>
          ),
          onActivate: () => {
            onLaunchRoute(article ? `/news/${article.slug}` : "/news");
            onClose();
          },
        };
      }

      // 3. Photos Live Tile (2x4 / 4x4)
      if (showLiveContent && tile.id === "app-photos") {
        const photoItem =
          photoGalleryItems.length > 0
            ? photoGalleryItems[tick % photoGalleryItems.length]
            : undefined;
        const photoSrc = photoItem
          ? photoItem.type === "image"
            ? photoItem.url
            : (photoItem.thumbnailUrl ?? photoItem.url)
          : "/assets/aistudio/IMG_1571_bc7bdac1.webp";
        return {
          liveKind: "photos",
          node: (
            <SunValleyLiveSwap
              swapKey={`sv-photos-${photoItem?.id ?? tick}`}
              reduceAllMotion={reduceAllMotion}
            >
              <img
                src={photoSrc}
                alt={photoItem?.title || "Photos"}
                className="w-full h-full object-cover"
                draggable={false}
              />
              <div
                style={useColorSurface ? { backgroundColor: `${tileColor}cc` } : undefined}
                className={`absolute inset-x-0 bottom-0 px-2.5 py-1.5 flex items-center justify-between text-white ${
                  useColorSurface
                    ? ""
                    : "bg-gradient-to-t from-black/75 via-black/35 to-transparent"
                }`}
              >
                <span className="text-[11px] font-medium truncate">
                  {photoItem?.title || "Photos"}
                </span>
                <Fluent3DGalleryIcon className="w-4 h-4 shrink-0" />
              </div>
            </SunValleyLiveSwap>
          ),
        };
      }

      // 4. Weather Live Tile (2x4 / 4x4)
      if (showLiveContent && tile.id === "app-weather") {
        const phase = tick % 2;
        const weatherBg: React.CSSProperties = useColorSurface
          ? { backgroundColor: tileColor }
          : {
              background: isLightMode
                ? "linear-gradient(135deg, #627d8a 0%, #869ea8 100%)"
                : "linear-gradient(135deg, #4b616b 0%, #6d838e 100%)",
            };
        return {
          liveKind: "weather",
          customBg: weatherBg,
          node: (
            <SunValleyLiveSwap
              swapKey={`sv-weather-${phase}-${activeCityWeather.temp}`}
              reduceAllMotion={reduceAllMotion}
              className="p-2.5 flex flex-col justify-between text-left text-white"
            >
              {phase === 1 && tile.size === "wide" ? (
                <>
                  <div className="min-w-0">
                    <div className="text-[11.5px] font-semibold truncate">
                      {activeCityWeather.city} Forecast
                    </div>
                    <div className="text-[10.5px] opacity-90 mt-0.5 truncate">
                      {activeCityWeather.conditionLabel} · Live conditions
                    </div>
                    <div className="text-[10px] opacity-80 mt-0.5 truncate">
                      Feels comfortable · Click for detailed radar
                    </div>
                  </div>
                  <div className="flex items-end justify-between">
                    <span className="text-[10px] opacity-85">Weather</span>
                    <span className="text-[22px] font-light leading-none tabular-nums">
                      {activeCityWeather.temp}°
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                      <div className="text-[11.5px] font-medium truncate">
                        {activeCityWeather.city}
                      </div>
                      <div className="text-[10.5px] opacity-85 truncate">
                        {activeCityWeather.conditionLabel}
                      </div>
                    </div>
                    {getWeatherGlyph()}
                  </div>
                  <div className="flex items-end justify-between">
                    <span className="text-[10px] opacity-85">Weather</span>
                    <span className="text-[26px] font-light leading-none tabular-nums">
                      {activeCityWeather.temp}°
                    </span>
                  </div>
                </>
              )}
            </SunValleyLiveSwap>
          ),
        };
      }

      // 5. Clock Live Tile (2x4 / 4x4)
      if (showLiveContent && tile.id === "app-clock") {
        const phase = tick % 2;
        return {
          liveKind: "clock",
          node: (
            <SunValleyLiveSwap
              swapKey={`sv-clock-${phase}-${timeString}`}
              reduceAllMotion={reduceAllMotion}
              className="p-2.5 flex flex-col justify-between text-left"
            >
              <div className="flex items-start justify-between gap-2 min-w-0">
                <div className="min-w-0">
                  <div className="text-[12px] font-semibold truncate">
                    {phase === 0 ? `Today in ${monthName}` : `${dayName}, ${monthName}`}
                  </div>
                  <div className="text-[11px] opacity-85 tabular-nums mt-0.5">{timeString}</div>
                  <div className="text-[10px] opacity-70 truncate mt-0.5">
                    {phase === 0 ? "World clock & alarms ready" : "Focus sessions & timer"}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[26px] font-light leading-none tabular-nums">
                    {dayNumber}
                  </div>
                  <div className="text-[10px] opacity-80">{dayName.slice(0, 3)}</div>
                </div>
              </div>
              <div className="flex items-center justify-between text-[10px] opacity-80">
                <span className="truncate">{label}</span>
                <span>Live</span>
              </div>
            </SunValleyLiveSwap>
          ),
        };
      }

      // 6. Task Manager Live Tile (2x4 / 4x4)
      if (showLiveContent && tile.id === "app-task-manager") {
        const cpuPct = 14 + ((tick * 7) % 19);
        const memPct = 38 + ((tick * 3) % 9);
        const bars = [
          Math.max(20, cpuPct),
          Math.max(25, (cpuPct * 2) % 85),
          Math.max(22, memPct),
          Math.max(28, (cpuPct + 24) % 90),
          Math.max(20, (memPct + 12) % 88),
        ];
        return {
          liveKind: "task-manager",
          node: (
            <SunValleyLiveSwap
              swapKey={`sv-taskmgr-${cpuPct}-${memPct}`}
              reduceAllMotion={reduceAllMotion}
              className="p-2.5 flex flex-col justify-between text-left"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-[22px] font-light leading-none tabular-nums">
                      {cpuPct}%
                    </span>
                    <span className="text-[10px] uppercase opacity-80">CPU</span>
                  </div>
                  <div className="text-[10.5px] opacity-80 mt-1 tabular-nums">
                    Memory {memPct}% · {40 + ((tick * 2) % 8)} tasks
                  </div>
                </div>
                <div className="flex items-end gap-1 h-8 pt-1 shrink-0">
                  {bars.map((pct, i) => (
                    <span
                      key={i}
                      style={{ height: `${Math.min(100, Math.max(20, pct))}%` }}
                      className="w-1.5 bg-current opacity-80 inline-block"
                    />
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between text-[10px] opacity-80">
                <span className="truncate">{label}</span>
                <Activity className="w-3.5 h-3.5 shrink-0" />
              </div>
            </SunValleyLiveSwap>
          ),
        };
      }

      // 7. Sodium Store Live Tile (2x4 / 4x4)
      if (showLiveContent && tile.id === "app-store") {
        const pool = uninstalledApps.length > 0 ? uninstalledApps : allApps;
        const spotlight = pool.length > 0 ? pool[tick % pool.length] : undefined;
        return {
          liveKind: "store",
          node: (
            <SunValleyLiveSwap
              swapKey={`sv-store-${spotlight?.id ?? tick}`}
              reduceAllMotion={reduceAllMotion}
              className="p-2.5 flex flex-col justify-between text-left"
            >
              <div className="flex items-start justify-between gap-2 min-w-0">
                <div className="min-w-0 flex-1">
                  <div className="text-[15px] font-light truncate">
                    {uninstalledApps.length > 0
                      ? `${uninstalledApps.length} Apps Available`
                      : `${allApps.length} Installed`}
                  </div>
                  <div className="text-[10.5px] opacity-85 truncate mt-0.5">
                    {spotlight ? `Featured: ${spotlight.label}` : "Browse apps & updates"}
                  </div>
                </div>
                {spotlight ? (
                  <div className="w-8 h-8 flex items-center justify-center shrink-0">
                    {spotlight.renderIcon("w-7 h-7")}
                  </div>
                ) : (
                  <ShoppingBag className="w-6 h-6 shrink-0" />
                )}
              </div>
              <div className="flex items-center justify-between text-[10px] opacity-80">
                <span className="truncate">{label}</span>
                <span>Store</span>
              </div>
            </SunValleyLiveSwap>
          ),
        };
      }

      // 8. Watch Live TV Tile (2x4 / 4x4)
      if (showLiveContent && tile.id === "app-watch") {
        const ch = channels.length > 0 ? channels[tick % channels.length] : undefined;
        return {
          liveKind: "watch",
          node: (
            <SunValleyLiveSwap
              swapKey={`sv-watch-${ch?.id ?? tick}`}
              reduceAllMotion={reduceAllMotion}
              className="p-2.5 flex flex-col justify-between text-left"
            >
              <div className="flex items-start justify-between gap-2 min-w-0">
                <div className="min-w-0 flex-1">
                  <div className="text-[12.5px] font-semibold truncate">
                    {ch ? ch.name : "Live TV & Streams"}
                  </div>
                  <div className="text-[10.5px] opacity-80 truncate mt-0.5">
                    {ch
                      ? `${ch.category || "Broadcast"} · On Air`
                      : "Watch live broadcasts and streams"}
                  </div>
                </div>
                {ch?.logo ? (
                  <img
                    src={ch.logo}
                    alt={ch.name}
                    className="w-8 h-8 object-contain bg-white/90 p-0.5 rounded-[1px] shrink-0"
                  />
                ) : (
                  <Tv className="w-6 h-6 shrink-0 opacity-90" />
                )}
              </div>
              <div className="flex items-center justify-between text-[10px] opacity-80">
                <span className="truncate">{label}</span>
                <span>Live</span>
              </div>
            </SunValleyLiveSwap>
          ),
          onActivate: () => {
            if (ch && onSelectChannel) {
              onSelectChannel(ch);
              onClose();
            } else {
              launchTile(tile.id);
            }
          },
        };
      }

      // 9. Desktop Tile (2x4 / 4x4)
      if (showLiveContent && isDesktopTile) {
        return {
          liveKind: "desktop",
          customBg: {
            backgroundColor: tileColor,
            backgroundImage: "var(--windows-wallpaper-url)",
            backgroundSize: "cover",
            backgroundPosition: "center",
          },
          node: (
            <div className="relative w-full h-full">
              <div className="absolute inset-x-0 bottom-0 bg-black/55 px-2.5 py-1 flex items-center justify-between text-white">
                <span className="text-[11px] font-medium">Desktop</span>
                <Monitor className="w-3.5 h-3.5" />
              </div>
            </div>
          ),
        };
      }

      // 10. Generic 2x4 (Wide) / 4x4 (Large) Live Tile for ANY app!
      if (showLiveContent) {
        const phase = tick % 2;
        return {
          liveKind: "generic",
          node: (
            <SunValleyLiveSwap
              swapKey={`sv-gen-${tile.id}-${phase}`}
              reduceAllMotion={reduceAllMotion}
              className="p-2.5 flex flex-col justify-between text-left"
            >
              {phase === 0 ? (
                <>
                  <div className="flex items-center gap-3 min-w-0 my-auto">
                    <div className="w-10 h-10 flex items-center justify-center shrink-0">
                      {app ? app.renderIcon("w-9 h-9") : <Monitor className="w-8 h-8" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-semibold truncate">{label}</div>
                      <div className="text-[10.5px] opacity-75 truncate mt-0.5">
                        Pinned to Start · Ready
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[10px] opacity-75">
                    <span className="truncate">{label}</span>
                    <span>Live</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-semibold truncate">{label}</div>
                    <div className="text-[10.5px] opacity-80 line-clamp-2 mt-0.5 leading-snug">
                      Quick access from Sun Valley Start · Click to launch {label}
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[10px] opacity-80">
                    <span className="inline-flex items-center gap-1.5 min-w-0">
                      <span className="w-4 h-4 flex items-center justify-center shrink-0">
                        {app ? app.renderIcon("w-4 h-4") : <Monitor className="w-3.5 h-3.5" />}
                      </span>
                      <span className="truncate">{label}</span>
                    </span>
                    <span>Active</span>
                  </div>
                </>
              )}
            </SunValleyLiveSwap>
          ),
        };
      }

      // 11. Small (1x1) Tile
      if (tile.size === "small") {
        return {
          node: (
            <div className="w-full h-full flex items-center justify-center">
              <div className="w-5 h-5 flex items-center justify-center">
                {isDesktopTile ? (
                  <Monitor className="w-4 h-4" />
                ) : app ? (
                  app.renderIcon("w-5 h-5")
                ) : (
                  <Monitor className="w-4 h-4" />
                )}
              </div>
            </div>
          ),
        };
      }

      // 12. Medium (2x2) or non-live Wide/Large App Icon Tile
      const iconClass = tile.size === "large" ? "w-14 h-14" : "w-9 h-9";
      return {
        node: (
          <div className="relative w-full h-full flex flex-col items-center justify-center p-2">
            <div className="flex items-center justify-center">
              {isDesktopTile ? (
                <Monitor className={tile.size === "large" ? "w-12 h-12" : "w-8 h-8"} />
              ) : app ? (
                app.renderIcon(iconClass)
              ) : (
                <Monitor className={tile.size === "large" ? "w-12 h-12" : "w-8 h-8"} />
              )}
            </div>
            <span className="absolute bottom-1.5 left-2 right-2 text-[10.5px] font-normal truncate text-left opacity-90">
              {label}
            </span>
          </div>
        ),
      };
    };

    const body = renderInnerBody();

    return (
      <div
        key={tile.id}
        {...dragProps}
        role={customizeMode ? undefined : "button"}
        tabIndex={customizeMode ? undefined : 0}
        title={label}
        aria-label={label}
        data-sv-tile-id={tile.id}
        data-tile-size={tile.size}
        data-tile-group={tile.group}
        data-live-active={tileLive ? "true" : "false"}
        data-colored-tile={useColorSurface ? "true" : "false"}
        data-tile-color={useColorSurface ? tileColor : undefined}
        {...(body.liveKind ? { "data-live-tile": body.liveKind } : {})}
        style={body.customBg ?? surfaceStyle}
        onClick={() => {
          if (customizeMode) return;
          if (body.onActivate) {
            body.onActivate();
          } else {
            launchTile(tile.id);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (customizeMode) return;
            if (body.onActivate) {
              body.onActivate();
            } else {
              launchTile(tile.id);
            }
          }
        }}
        className={`${spanClass} ${dragStateClass} relative w-full h-full min-w-0 min-h-0 overflow-hidden rounded-[2px] transition-all duration-150 cursor-pointer select-none active:scale-[0.98] ${
          body.customBg ? "" : surfaceClass
        }`}
      >
        {customizeOverlay}
        {body.node}
      </div>
    );
  };

  const contextTile = tileContextMenu
    ? (tiles.find((t) => t.id === tileContextMenu.tileId) ?? null)
    : null;
  const contextApp = tileContextMenu ? appById.get(tileContextMenu.tileId) : undefined;

  const tileContextItems: WindowsContextMenuItem[] = useMemo(() => {
    if (!contextTile) return [];
    const groupTiles = tiles.filter((t) => t.group === contextTile.group);
    const groupIdx = groupTiles.findIndex((t) => t.id === contextTile.id);
    const isOnStart = contextApp ? !startUnpinned.includes(contextApp.id) : false;
    const isOnTaskbar = contextApp?.route
      ? isRoutePinnedToTaskbar(taskbarPins, contextApp.route)
      : false;
    const currentBlockColor = getMetroTileColor(contextTile.id, customTileColors);
    const hasCustomBlockColor = Boolean(customTileColors[contextTile.id]);
    const isContextTileLive = isTileLiveModeEnabled(contextTile.id, personalize);
    const otherGroup: SunValleyTileGroup = contextTile.group === 1 ? 2 : 1;

    const resizeSubmenu: WindowsContextMenuItem[] = [
      {
        id: "sv-resize-small",
        label: "Small (1×1)",
        ...(contextTile.size === "small" ? { checked: true } : {}),
        onSelect: () => handleResizeTile(contextTile.id, "small"),
      },
      {
        id: "sv-resize-medium",
        label: "Medium (2×2)",
        ...(contextTile.size === "medium" ? { checked: true } : {}),
        onSelect: () => handleResizeTile(contextTile.id, "medium"),
      },
      {
        id: "sv-resize-wide",
        label: "Wide (2×4)",
        ...(contextTile.size === "wide" ? { checked: true } : {}),
        onSelect: () => handleResizeTile(contextTile.id, "wide"),
      },
      {
        id: "sv-resize-large",
        label: "Large (4×4)",
        ...(contextTile.size === "large" ? { checked: true } : {}),
        onSelect: () => handleResizeTile(contextTile.id, "large"),
      },
    ];

    const colorSubmenu: WindowsContextMenuItem[] = [
      ...TILE_BLOCK_COLOR_PRESETS.map((preset) => ({
        id: `sv-tile-color-${preset.id}`,
        label: preset.label,
        icon: (
          <span
            className="w-3.5 h-3.5 inline-block border border-black/25 dark:border-white/30"
            style={{ backgroundColor: preset.hex }}
          />
        ),
        ...(currentBlockColor.toLowerCase() === preset.hex.toLowerCase() ? { checked: true } : {}),
        onSelect: () => setCustomTileColor(contextTile.id, preset.hex),
      })),
      { id: "sv-tile-color-div", divider: true },
      {
        id: "sv-tile-color-custom",
        label: "Custom color...",
        icon: <Palette className="w-4 h-4" />,
        onSelect: () => setEditingColorTileId(contextTile.id),
      },
      ...(hasCustomBlockColor
        ? [
            {
              id: "sv-tile-color-reset",
              label: "Reset default color",
              icon: <RotateCcw className="w-4 h-4" />,
              onSelect: () => setCustomTileColor(contextTile.id, null),
            },
          ]
        : []),
    ];

    const items: WindowsContextMenuItem[] = [
      {
        id: "sv-tile-open",
        label: contextTile.id === DESKTOP_TILE_ID ? "Show desktop" : "Open",
        icon: <ExternalLink className="w-4 h-4" />,
        onSelect: () => launchTile(contextTile.id),
      },
      {
        id: "sv-tile-live-toggle",
        label: isContextTileLive ? "Show App Icons" : "Show Live Tiles",
        icon: isContextTileLive ? (
          <LayoutGrid className="w-4 h-4" />
        ) : (
          <Sparkles className="w-4 h-4" />
        ),
        onSelect: () => toggleTileLiveMode(contextTile.id),
      },
      {
        id: "sv-tile-resize",
        label: "Resize",
        icon: <Maximize2 className="w-4 h-4" />,
        submenu: resizeSubmenu,
      },
      ...(isColoredTiles
        ? [
            {
              id: "sv-tile-change-block-color",
              label: "Change block color",
              icon: <Palette className="w-4 h-4" />,
              submenu: colorSubmenu,
            },
          ]
        : []),
      ...(groupIdx > 0
        ? [
            {
              id: "sv-tile-move-earlier",
              label: "Move earlier",
              icon: <ArrowLeft className="w-4 h-4" />,
              onSelect: () => handleNudgeTile(contextTile.id, -1),
            },
          ]
        : []),
      ...(groupIdx >= 0 && groupIdx < groupTiles.length - 1
        ? [
            {
              id: "sv-tile-move-later",
              label: "Move later",
              icon: <ArrowRight className="w-4 h-4" />,
              onSelect: () => handleNudgeTile(contextTile.id, 1),
            },
          ]
        : []),
      {
        id: "sv-tile-move-group",
        label: otherGroup === 2 ? "Move to Entertainment & Media" : "Move to Office & Productivity",
        icon: <FolderOutput className="w-4 h-4" />,
        onSelect: () => handleMoveTileToGroup(contextTile.id, otherGroup),
      },
      {
        id: "sv-tile-customize-toggle",
        label: customizeMode ? "Finish customizing tiles" : "Customize tiles",
        icon: <SlidersHorizontal className="w-4 h-4" />,
        onSelect: () => setCustomizeMode((prev) => !prev),
      },
    ];

    if (contextApp) {
      items.push({ id: "sv-tile-div-pin", divider: true });
      items.push({
        id: "sv-tile-start-pin",
        label: isOnStart ? "Unpin from Start" : "Pin to Start",
        icon: isOnStart ? <PinOff className="w-4 h-4" /> : <Pin className="w-4 h-4" />,
        onSelect: () => {
          if (isOnStart) {
            pinActions.unpinFromStart(contextApp.id);
          } else {
            pinActions.pinToStart(contextApp.id);
          }
        },
      });
      if (contextApp.route) {
        const targetRoute = contextApp.route;
        items.push({
          id: "sv-tile-taskbar-pin",
          label: isOnTaskbar ? "Unpin from dockbar" : "Pin to dockbar",
          icon: isOnTaskbar ? <PinOff className="w-4 h-4" /> : <Pin className="w-4 h-4" />,
          onSelect: () =>
            isOnTaskbar
              ? pinActions.unpinFromTaskbar(targetRoute)
              : pinActions.pinToTaskbar(targetRoute, contextApp.label),
        });
      }
    }

    return items;
  }, [
    contextTile,
    contextApp,
    tiles,
    startUnpinned,
    taskbarPins,
    customTileColors,
    personalize,
    isColoredTiles,
    customizeMode,
  ]);

  return (
    <div
      ref={menuRef}
      id="windows-start-menu"
      data-sun-valley-start="true"
      data-colored-tiles={isColoredTiles ? "true" : "false"}
      role="dialog"
      aria-label="Start Menu"
      onContextMenu={onOpenStartContextMenu}
      style={{
        backgroundColor: isLightMode ? "rgba(241, 240, 239, 0.94)" : "rgba(36, 36, 38, 0.94)",
        backdropFilter: "blur(42px) saturate(165%)",
        WebkitBackdropFilter: "blur(42px) saturate(165%)",
        borderTop: isLightMode
          ? "1px solid rgba(0, 0, 0, 0.09)"
          : "1px solid rgba(255, 255, 255, 0.08)",
        borderRight: isLightMode
          ? "1px solid rgba(0, 0, 0, 0.09)"
          : "1px solid rgba(255, 255, 255, 0.08)",
        zoom: uiScaleMult,
      }}
      className={`pointer-events-auto relative w-[736px] max-w-[calc(100vw-8px)] h-[min(572px,calc(100vh-58px))] rounded-none shadow-[0_18px_48px_rgba(0,0,0,0.34)] flex overflow-hidden select-none ${
        isLightMode ? "text-[#1a1a1a]" : "text-white"
      }`}
    >
      {/* 1. Left Compact Navigation Rail (expands overlay on hamburger click) */}
      <div className="relative w-[48px] shrink-0 h-full z-20">
        <div
          style={{
            backgroundColor: isRailExpanded
              ? isLightMode
                ? "rgba(241, 240, 239, 0.98)"
                : "rgba(32, 32, 34, 0.98)"
              : "transparent",
          }}
          className={`absolute left-0 top-0 bottom-0 flex flex-col justify-between py-1.5 transition-[width,box-shadow] duration-150 ${
            isRailExpanded
              ? `w-[196px] shadow-[8px_0_24px_rgba(0,0,0,0.22)] ${
                  isLightMode ? "border-r border-black/10" : "border-r border-white/10"
                }`
              : "w-[48px]"
          }`}
        >
          <div>
            <button
              type="button"
              onClick={() => setIsRailExpanded((prev) => !prev)}
              aria-label="Expand Start navigation"
              aria-expanded={isRailExpanded}
              className="w-full h-[42px] px-3.5 flex items-center gap-3.5 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-none bg-transparent text-left"
            >
              <Menu className="w-[17px] h-[17px] shrink-0" strokeWidth={1.75} />
              {isRailExpanded && (
                <span className="text-[12px] font-semibold tracking-wider uppercase truncate">
                  Start
                </span>
              )}
            </button>
          </div>

          <div className="flex flex-col">
            <button
              type="button"
              onClick={() => {
                onLaunchRoute("/auth");
                onClose();
              }}
              aria-label={displayAccountName}
              title={displayAccountName}
              className="w-full h-[42px] px-3 flex items-center gap-3 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-none bg-transparent text-left"
            >
              <span className="w-[24px] h-[24px] rounded-full overflow-hidden shrink-0 bg-[#0078d4] text-white flex items-center justify-center text-[11px] font-semibold">
                {displayAvatar ? (
                  <img
                    src={displayAvatar}
                    alt={displayAccountName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  accountInitial
                )}
              </span>
              {isRailExpanded && (
                <span className="text-[12.5px] font-normal truncate">{displayAccountName}</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                onLaunchRoute("/file-explorer", { targetDirId: "dir-documents" });
                onClose();
              }}
              aria-label="Documents"
              title="Documents"
              className="w-full h-[42px] px-3.5 flex items-center gap-3.5 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-none bg-transparent text-left"
            >
              <FileText className="w-[17px] h-[17px] shrink-0" strokeWidth={1.65} />
              {isRailExpanded && <span className="text-[12.5px] truncate">Documents</span>}
            </button>

            <button
              type="button"
              onClick={() => {
                onLaunchRoute("/photos");
                onClose();
              }}
              aria-label="Pictures"
              title="Pictures"
              className="w-full h-[42px] px-3.5 flex items-center gap-3.5 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-none bg-transparent text-left"
            >
              <ImageIcon className="w-[17px] h-[17px] shrink-0" strokeWidth={1.65} />
              {isRailExpanded && <span className="text-[12.5px] truncate">Pictures</span>}
            </button>

            <button
              type="button"
              onClick={() => {
                onLaunchRoute("/project-odion");
                onClose();
              }}
              aria-label="Settings"
              title="Settings"
              className="w-full h-[42px] px-3.5 flex items-center gap-3.5 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-none bg-transparent text-left"
            >
              <SettingsIcon className="w-[17px] h-[17px] shrink-0" strokeWidth={1.65} />
              {isRailExpanded && <span className="text-[12.5px] truncate">Settings</span>}
            </button>

            <div ref={powerMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setIsPowerMenuOpen((prev) => !prev)}
                aria-label="Power"
                aria-haspopup="menu"
                aria-expanded={isPowerMenuOpen}
                title="Power"
                className={`w-full h-[42px] px-3.5 flex items-center gap-3.5 transition-colors cursor-pointer border-none text-left ${
                  isPowerMenuOpen
                    ? "bg-black/10 dark:bg-white/15"
                    : "bg-transparent hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
                }`}
              >
                <Power className="w-[17px] h-[17px] shrink-0" strokeWidth={1.65} />
                {isRailExpanded && <span className="text-[12.5px] truncate">Power</span>}
              </button>

              <AnimatePresence>
                {isPowerMenuOpen && (
                  <motion.div
                    initial={reduceAllMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.12 }}
                    role="menu"
                    aria-label="Power"
                    style={{
                      backgroundColor: isLightMode
                        ? "rgba(242, 242, 242, 0.96)"
                        : "rgba(43, 43, 43, 0.96)",
                      backdropFilter: "blur(28px)",
                    }}
                    className={`absolute left-1 bottom-full mb-1 w-[190px] py-1 rounded-none border shadow-[0_8px_24px_rgba(0,0,0,0.32)] z-40 ${
                      isLightMode ? "border-black/12 text-[#1a1a1a]" : "border-white/15 text-white"
                    }`}
                  >
                    {onLockScreen && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setIsPowerMenuOpen(false);
                          onClose();
                          onLockScreen();
                        }}
                        className="w-full h-9 px-3.5 flex items-center gap-3 text-[13px] font-normal text-left cursor-pointer border-none bg-transparent hover:bg-black/[0.06] dark:hover:bg-white/[0.1]"
                      >
                        <FluentAdaptiveIcon
                          glyph="lock"
                          legacy={<Lock className="w-4 h-4" />}
                          className="w-4 h-4"
                        />
                        <span>Lock session</span>
                      </button>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsPowerMenuOpen(false);
                        onClose();
                        if (onRestartSystem) {
                          onRestartSystem();
                        } else {
                          window.location.reload();
                        }
                      }}
                      className="w-full h-9 px-3.5 flex items-center gap-3 text-[13px] font-normal text-left cursor-pointer border-none bg-transparent hover:bg-black/[0.06] dark:hover:bg-white/[0.1]"
                    >
                      <FluentAdaptiveIcon
                        glyph="refresh"
                        legacy={<RotateCcw className="w-4 h-4" />}
                        className="w-4 h-4"
                      />
                      <span>Restart session</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Middle Column: Suggested + A-Z Apps List */}
      <div
        ref={appListRef}
        className="relative w-[224px] sm:w-[236px] shrink-0 h-full overflow-y-auto px-2 py-3 no-scrollbar"
      >
        {showLetterGrid ? (
          <div className="p-2">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11.5px] font-medium opacity-75">Jump to letter</span>
              <button
                type="button"
                onClick={() => setShowLetterGrid(false)}
                className="text-[11px] px-2 py-0.5 hover:bg-black/10 dark:hover:bg-white/10 border-none bg-transparent cursor-pointer"
              >
                Back
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {ALPHABET_KEYS.map((letter) => {
                const enabled = availableLetters.has(letter);
                return (
                  <button
                    key={letter}
                    type="button"
                    disabled={!enabled}
                    onClick={() => scrollToLetter(letter)}
                    className={`h-9 rounded-none border text-[12px] font-medium flex items-center justify-center transition-colors ${
                      enabled
                        ? isLightMode
                          ? "border-black/15 hover:bg-black/[0.06] text-[#1a1a1a] cursor-pointer"
                          : "border-white/15 hover:bg-white/[0.1] text-white cursor-pointer"
                        : "border-transparent opacity-25 cursor-default"
                    } bg-transparent`}
                  >
                    {letter}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {/* Suggested Section */}
            <div>
              <div className="px-2 pb-1 text-[11.5px] font-normal opacity-85">Suggested</div>
              <div className="space-y-0.5">
                {topSuggested.map((app) => (
                  <button
                    key={`sv-sug-${app.id}`}
                    type="button"
                    onClick={() => onLaunchApp(app)}
                    onContextMenu={(e) => onOpenAppContextMenu(e, app)}
                    className="w-full h-[34px] px-2 rounded-none flex items-center gap-3 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors text-left cursor-pointer border-none bg-transparent"
                  >
                    <div className="w-[22px] h-[22px] flex items-center justify-center shrink-0">
                      {app.renderIcon("w-[22px] h-[22px]")}
                    </div>
                    <span className="text-[12.5px] font-normal truncate">{app.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* A-Z Grouped Sections with Boxed Square Letter Headers */}
            <div className="space-y-1.5">
              {groupedApps.map(([letter, apps]) => (
                <div key={`sv-grp-${letter}`} data-sv-letter={letter}>
                  <button
                    type="button"
                    onClick={() => setShowLetterGrid(true)}
                    aria-label={`Letter ${letter}`}
                    className="w-full py-1 px-2 flex items-center text-left hover:bg-black/[0.05] dark:hover:bg-white/[0.06] cursor-pointer border-none bg-transparent"
                  >
                    <span
                      className={`w-[26px] h-[26px] border flex items-center justify-center text-[11px] font-normal ${
                        isLightMode
                          ? "border-black/15 text-[#1a1a1a]"
                          : "border-white/15 text-white/95"
                      }`}
                    >
                      {letter}
                    </span>
                  </button>
                  <div className="space-y-0.5">
                    {apps.map((app) => (
                      <button
                        key={`sv-az-${app.id}`}
                        type="button"
                        onClick={() => onLaunchApp(app)}
                        onContextMenu={(e) => onOpenAppContextMenu(e, app)}
                        className="w-full h-[34px] px-2 rounded-none flex items-center gap-3 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors text-left cursor-pointer border-none bg-transparent"
                      >
                        <div className="w-[22px] h-[22px] flex items-center justify-center shrink-0">
                          {app.renderIcon("w-[22px] h-[22px]")}
                        </div>
                        <span className="text-[12.5px] font-normal truncate">{app.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3. Right Column: Editable Sun Valley Live Tiles + Colored Tiles Toggle */}
      <div className="flex-1 min-w-0 h-full overflow-y-auto px-3.5 py-3 no-scrollbar space-y-4">
        {/* Compact Tile Controls Bar (Colored Tiles toggle & Customize tiles) */}
        <div className="flex items-center justify-between gap-2 pb-0.5">
          <button
            type="button"
            role="switch"
            aria-label="Colored Tiles"
            aria-checked={isColoredTiles}
            onClick={handleToggleColoredTiles}
            className="inline-flex items-center gap-2 text-[11px] font-normal cursor-pointer border-none bg-transparent px-0 py-0.5 select-none opacity-85 hover:opacity-100"
          >
            <span>Colored Tiles</span>
            <span
              className={`relative inline-flex items-center w-7 h-3.5 rounded-full transition-colors ${
                isColoredTiles
                  ? "bg-[#0078d4] dark:bg-[#4cc2ff]"
                  : isLightMode
                    ? "bg-black/20"
                    : "bg-white/25"
              }`}
            >
              <span
                className={`inline-block w-2.5 h-2.5 rounded-full bg-white transition-transform ${
                  isColoredTiles ? "translate-x-[15px]" : "translate-x-[2px]"
                }`}
              />
            </span>
          </button>

          <div className="flex items-center gap-1.5">
            {customizeMode && (
              <button
                type="button"
                onClick={handleResetTiles}
                aria-label="Reset tiles"
                title="Reset tile layout"
                className={`h-6 px-2 rounded-[2px] inline-flex items-center gap-1 text-[11px] cursor-pointer border transition-colors ${
                  isLightMode
                    ? "border-black/15 hover:bg-black/[0.06] text-[#1a1a1a]"
                    : "border-white/15 hover:bg-white/[0.1] text-white"
                } bg-transparent`}
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setCustomizeMode((prev) => !prev)}
              aria-label="Customize tiles"
              aria-pressed={customizeMode}
              title="Resize & rearrange tiles"
              className={`h-6 px-2 rounded-[2px] inline-flex items-center gap-1 text-[11px] cursor-pointer border transition-colors ${
                customizeMode
                  ? "bg-[#0078d4] border-[#0078d4] text-white"
                  : isLightMode
                    ? "border-transparent hover:bg-black/[0.06] text-[#1a1a1a]/80"
                    : "border-transparent hover:bg-white/[0.08] text-white/80"
              }`}
            >
              <SlidersHorizontal className="w-3 h-3" />
              <span>{customizeMode ? "Done" : "Customize"}</span>
            </button>
          </div>
        </div>

        {/* Group 1: Office & Productivity */}
        <section
          aria-label="Office & Productivity"
          onDragOver={(e) => {
            if (!draggedTileId) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = "move";
            if (dropTargetGroup !== 1) setDropTargetGroup(1);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) {
              setDropTargetGroup((prev) => (prev === 1 ? null : prev));
            }
          }}
          onDrop={(e) => {
            e.preventDefault();
            if (draggedTileId) {
              handleMoveTileToGroup(draggedTileId, 1);
            }
            setDraggedTileId(null);
            setDropTargetTileId(null);
            setDropTargetGroup(null);
          }}
          className={
            dropTargetGroup === 1 ? "ring-1 ring-[#0078d4]/60 dark:ring-[#4cc2ff]/60 p-0.5" : ""
          }
        >
          <h3 className="text-[11.5px] font-normal opacity-90 mb-2">Office &amp; Productivity</h3>
          <div className="grid grid-cols-8 gap-1 auto-rows-[46px] grid-flow-dense">
            {groupedTiles[1].map((tile) => renderTileCard(tile))}
          </div>
        </section>

        {/* Group 2: Entertainment & Media */}
        <section
          aria-label="Entertainment & Media"
          onDragOver={(e) => {
            if (!draggedTileId) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = "move";
            if (dropTargetGroup !== 2) setDropTargetGroup(2);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) {
              setDropTargetGroup((prev) => (prev === 2 ? null : prev));
            }
          }}
          onDrop={(e) => {
            e.preventDefault();
            if (draggedTileId) {
              handleMoveTileToGroup(draggedTileId, 2);
            }
            setDraggedTileId(null);
            setDropTargetTileId(null);
            setDropTargetGroup(null);
          }}
          className={
            dropTargetGroup === 2 ? "ring-1 ring-[#0078d4]/60 dark:ring-[#4cc2ff]/60 p-0.5" : ""
          }
        >
          <h3 className="text-[11.5px] font-normal opacity-90 mb-2">Entertainment &amp; Media</h3>
          <div className="grid grid-cols-8 gap-1 auto-rows-[46px] grid-flow-dense">
            {groupedTiles[2].map((tile) => renderTileCard(tile))}
          </div>
        </section>
      </div>

      {/* Block Color Picker Dialog (mirrors Metro Start Screen) */}
      {editingColorTileId &&
        (() => {
          const targetApp = appById.get(editingColorTileId);
          const targetLabel =
            editingColorTileId === DESKTOP_TILE_ID
              ? "Desktop"
              : (targetApp?.label ?? editingColorTileId.replace(/^app-/, ""));
          const activeColor = getMetroTileColor(editingColorTileId, customTileColors);
          const hasCustom = Boolean(customTileColors[editingColorTileId]);
          return (
            <div
              role="dialog"
              aria-label="Change block color"
              data-sv-color-dialog="true"
              onClick={() => setEditingColorTileId(null)}
              className="fixed inset-0 z-[9100] bg-black/55 flex items-center justify-center p-4 select-none"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-[360px] max-w-[94vw] bg-[#141416] border border-white/35 p-5 rounded-none text-white flex flex-col gap-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[18px] font-light text-white leading-tight">
                      Change block color
                    </div>
                    <div className="text-[12px] text-white/75 truncate mt-0.5">{targetLabel}</div>
                  </div>
                  <div
                    style={{ backgroundColor: activeColor }}
                    className="w-9 h-9 border border-white/50 flex items-center justify-center shrink-0"
                  >
                    {editingColorTileId === DESKTOP_TILE_ID ? (
                      <Monitor className="w-5 h-5 text-white" />
                    ) : targetApp ? (
                      targetApp.renderIcon("w-5 h-5")
                    ) : (
                      <Monitor className="w-5 h-5 text-white" />
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-6 gap-2">
                  {TILE_BLOCK_COLOR_PRESETS.map((preset) => {
                    const selected = activeColor.toLowerCase() === preset.hex.toLowerCase();
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        title={preset.label}
                        aria-label={preset.label}
                        onClick={() => setCustomTileColor(editingColorTileId, preset.hex)}
                        style={{ backgroundColor: preset.hex }}
                        className={`h-9 w-full rounded-none border cursor-pointer flex items-center justify-center transition-transform hover:scale-105 ${
                          selected ? "border-2 border-white" : "border-white/25"
                        }`}
                      >
                        {selected && <Check className="w-4 h-4 text-white" />}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-white/15 pt-3">
                  <label className="flex items-center gap-2.5 text-[12.5px] text-white cursor-pointer">
                    <input
                      type="color"
                      aria-label="Custom tile color"
                      value={activeColor}
                      onChange={(e) => setCustomTileColor(editingColorTileId, e.target.value)}
                      className="w-8 h-8 p-0 border border-white/40 bg-transparent cursor-pointer rounded-none"
                    />
                    <span className="font-mono uppercase">{activeColor}</span>
                  </label>
                  <div className="flex items-center gap-2">
                    {hasCustom && (
                      <button
                        type="button"
                        onClick={() => setCustomTileColor(editingColorTileId, null)}
                        className="px-2.5 py-1 text-[12px] bg-white/10 hover:bg-white/20 text-white border border-white/25 cursor-pointer rounded-none"
                      >
                        Reset
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setEditingColorTileId(null)}
                      className="px-3 py-1 text-[12px] font-medium bg-white/20 hover:bg-white/30 text-white border border-white/45 cursor-pointer rounded-none"
                    >
                      Done
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

      {tileContextMenu && (
        <WindowsContextMenu
          key={`sv-tile-ctx-${tileContextMenu.tileId}-${tileContextMenu.x}-${tileContextMenu.y}`}
          x={tileContextMenu.x}
          y={tileContextMenu.y}
          ariaLabel="Tile actions"
          onClose={() => setTileContextMenu(null)}
          items={tileContextItems}
        />
      )}
    </div>
  );
};
