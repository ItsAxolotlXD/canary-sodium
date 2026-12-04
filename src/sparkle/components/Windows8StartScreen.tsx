import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Calendar,
  Check,
  Cloud,
  CloudRain,
  ExternalLink,
  LayoutGrid,
  Lock,
  Maximize2,
  Monitor,
  Moon,
  Palette,
  Pin,
  PinOff,
  Power,
  RotateCcw,
  Search,
  Settings as SettingsIcon,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Terminal,
  Tv,
  User,
  X,
} from "lucide-react";
import { NEWS_DATA } from "../data/news";
import { useCityWeather } from "../hooks/useCityWeather";
import {
  DEFAULT_GALLERY_ITEMS,
  galleryDB,
  type GalleryMediaItem,
} from "../services/galleryStorage";
import { pinActions, isRoutePinnedToTaskbar, usePinState } from "../services/pinStore";
import type { Channel } from "../types";
import { setSodiumDragData } from "../utils/sodiumDragData";
import { WindowsContextMenu, type WindowsContextMenuItem } from "./WindowsContextMenu";
import type { StartMenuAppItem } from "./WindowsStartMenu";

export type Win8TileSize = "small" | "medium" | "wide" | "large";

export type Win8PatternId = "floral" | "rings" | "chevrons" | "circuits" | "waves" | "solid";

export interface Win8TileConfig {
  id: string;
  size: Win8TileSize;
}

interface Win8PersonalizeState {
  backgroundColor: string;
  pattern: Win8PatternId;
}

interface LaunchTransitionState {
  flipKey: string;
  rect: { left: number; top: number; width: number; height: number };
  bg: string;
  label: string;
  app: StartMenuAppItem | undefined;
  isDesktop: boolean;
  channel: Channel | undefined;
}

interface Windows8StartScreenProps {
  menuRef: React.RefObject<HTMLDivElement | null>;
  powerMenuRef: React.RefObject<HTMLDivElement | null>;
  displayAccountName: string;
  displayAvatar?: string | null;
  uiScaleMult: number;
  reduceAllMotion: boolean;
  startPinnedApps: StartMenuAppItem[];
  allApps: StartMenuAppItem[];
  channels: Channel[];
  onClose: () => void;
  onLaunchApp: (app: StartMenuAppItem) => void;
  onLaunchRoute: (route: string) => void;
  onSelectChannel: (channel: Channel) => void;
  onLockScreen?: () => void;
  onRestartSystem?: () => void;
  onRestartOobe?: () => void;
  onOpenDirectCommand?: () => void;
}

const WIN8_TILES_STORAGE_KEY = "sparkle_win8_start_tiles_v1";
const WIN8_PERSONALIZE_STORAGE_KEY = "sparkle_win8_start_personalize_v1";
const DESKTOP_TILE_ID = "tile-desktop";

const METRO_TILE_COLORS: Record<string, string> = {
  "tile-desktop": "#1b1f24",
  "app-home": "#0086d1",
  "app-watch": "#d24726",
  "app-files-new": "#141414",
  "app-file-explorer": "#0072c6",
  "app-clock": "#5133ab",
  "app-feed": "#d9277a",
  "app-direct-command": "#0072c6",
  "app-notes": "#00a0d1",
  "app-project-odion": "#5133ab",
  "app-weather": "#0b3d70",
  "app-task-manager": "#008a00",
  "app-photos": "#008299",
  "app-notepad": "#0072c6",
  "app-html-writer": "#d24726",
  "app-calculator": "#217346",
  "app-text-detector": "#2b579a",
  "app-screenbox": "#ac193d",
  "app-camera": "#8c0095",
  "app-craftmine": "#008a00",
  "app-draws": "#5133ab",
  "app-winui3": "#0078d4",
  "app-photopea": "#0f766e",
  "app-discord": "#4f46e5",
  "app-feedback": "#0284c7",
  "app-sodver": "#1e3a8a",
  "app-insider": "#7c3aed",
};

const DEFAULT_TILE_LAYOUT: Win8TileConfig[] = [
  { id: "app-home", size: "wide" },
  { id: "app-clock", size: "wide" },
  { id: "app-direct-command", size: "medium" },
  { id: "app-screenbox", size: "small" },
  { id: "app-camera", size: "small" },
  { id: "app-craftmine", size: "small" },
  { id: "app-draws", size: "small" },
  { id: "app-weather", size: "large" },
  { id: "app-watch", size: "medium" },
  { id: "app-files-new", size: "medium" },
  { id: "app-feed", size: "large" },
  { id: "app-notes", size: "medium" },
  { id: "app-project-odion", size: "medium" },
  { id: "app-file-explorer", size: "medium" },
  { id: "app-notepad", size: "small" },
  { id: "app-html-writer", size: "small" },
  { id: "app-calculator", size: "small" },
  { id: "app-text-detector", size: "small" },
  { id: DESKTOP_TILE_ID, size: "wide" },
  { id: "app-photos", size: "wide" },
  { id: "app-task-manager", size: "wide" },
];

const WIN8_BG_COLORS: Array<{ id: string; label: string; hex: string }> = [
  { id: "crimson", label: "Crimson", hex: "#7e0404" },
  { id: "ruby", label: "Ruby", hex: "#9b111e" },
  { id: "cobalt", label: "Cobalt", hex: "#004b8b" },
  { id: "teal", label: "Teal", hex: "#005f6b" },
  { id: "emerald", label: "Emerald", hex: "#005a2b" },
  { id: "olive", label: "Olive", hex: "#3d6300" },
  { id: "purple", label: "Royal Purple", hex: "#3b1e6d" },
  { id: "indigo", label: "Indigo", hex: "#251c5a" },
  { id: "magenta", label: "Magenta", hex: "#7b124d" },
  { id: "amber", label: "Burnt Orange", hex: "#8f3b00" },
  { id: "slate", label: "Midnight Blue", hex: "#1f3347" },
  { id: "charcoal", label: "Charcoal", hex: "#1a1d21" },
];

const WIN8_PATTERNS: Array<{ id: Win8PatternId; label: string }> = [
  { id: "floral", label: "Botanical" },
  { id: "rings", label: "Rings" },
  { id: "chevrons", label: "Chevrons" },
  { id: "circuits", label: "Circuits" },
  { id: "waves", label: "Waves" },
  { id: "solid", label: "Solid" },
];

const TILE_SIZE_CYCLE: Win8TileSize[] = ["small", "medium", "wide", "large"];

const TILE_SIZE_LABELS: Record<Win8TileSize, string> = {
  small: "S",
  medium: "M",
  wide: "W",
  large: "L",
};

function isValidTileSize(val: unknown): val is Win8TileSize {
  return val === "small" || val === "medium" || val === "wide" || val === "large";
}

function loadPersonalizeState(): Win8PersonalizeState {
  if (typeof window === "undefined") {
    return { backgroundColor: "#7e0404", pattern: "floral" };
  }
  try {
    const raw = localStorage.getItem(WIN8_PERSONALIZE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Win8PersonalizeState>;
      const color =
        typeof parsed.backgroundColor === "string" &&
        /^#[0-9a-fA-F]{6}$/.test(parsed.backgroundColor)
          ? parsed.backgroundColor
          : "#7e0404";
      const pattern: Win8PatternId = WIN8_PATTERNS.some((p) => p.id === parsed.pattern)
        ? (parsed.pattern as Win8PatternId)
        : "floral";
      return { backgroundColor: color, pattern };
    }
  } catch {}
  return { backgroundColor: "#7e0404", pattern: "floral" };
}

function loadSavedTileLayout(): Win8TileConfig[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(WIN8_TILES_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const clean: Win8TileConfig[] = [];
    const seen = new Set<string>();
    for (const item of parsed) {
      if (!item || typeof item !== "object") continue;
      const id = (item as { id?: unknown }).id;
      const size = (item as { size?: unknown }).size;
      if (typeof id === "string" && !seen.has(id) && isValidTileSize(size)) {
        seen.add(id);
        clean.push({ id, size });
      }
    }
    return clean;
  } catch {
    return null;
  }
}

function reconcileTiles(
  saved: Win8TileConfig[] | null,
  pinnedApps: StartMenuAppItem[],
): Win8TileConfig[] {
  const validIds = new Set<string>([DESKTOP_TILE_ID, ...pinnedApps.map((a) => a.id)]);
  const defaultSizeById = new Map<string, Win8TileSize>(
    DEFAULT_TILE_LAYOUT.map((item) => [item.id, item.size]),
  );

  const result: Win8TileConfig[] = [];
  const seen = new Set<string>();

  const seed = saved ?? DEFAULT_TILE_LAYOUT;
  for (const item of seed) {
    if (validIds.has(item.id) && !seen.has(item.id)) {
      seen.add(item.id);
      result.push({ id: item.id, size: item.size });
    }
  }

  for (const def of DEFAULT_TILE_LAYOUT) {
    if (validIds.has(def.id) && !seen.has(def.id)) {
      seen.add(def.id);
      result.push({ id: def.id, size: def.size });
    }
  }

  for (const app of pinnedApps) {
    if (!seen.has(app.id)) {
      seen.add(app.id);
      result.push({
        id: app.id,
        size: defaultSizeById.get(app.id) ?? "medium",
      });
    }
  }

  return result;
}

function getWeatherGlyph(condition?: "cloudy" | "sunny" | "rain", isDay?: boolean) {
  if (condition === "rain") {
    return <CloudRain className="w-9 h-9 text-white" strokeWidth={1.6} />;
  }
  if (condition === "sunny") {
    return isDay === false ? (
      <Moon className="w-9 h-9 text-white" strokeWidth={1.5} />
    ) : (
      <Sun className="w-9 h-9 text-white" strokeWidth={1.6} />
    );
  }
  return isDay === false ? (
    <Moon className="w-9 h-9 text-white" strokeWidth={1.5} />
  ) : (
    <Cloud className="w-9 h-9 text-white" strokeWidth={1.6} />
  );
}

const Win8PatternBackdrop: React.FC<{ pattern: Win8PatternId; compact?: boolean }> = ({
  pattern,
  compact = false,
}) => {
  if (pattern === "solid") return null;

  return (
    <svg
      aria-hidden="true"
      data-win8-backdrop="true"
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full select-none"
    >
      {pattern === "floral" && (
        <>
          <g transform="translate(880, 290)" opacity={compact ? 0.9 : 0.85}>
            <path
              d="M-360,20 C-330,-110 -240,-210 -150,-280 C-170,-160 -205,-40 -260,55 Z"
              fill="#000000"
              fillOpacity="0.16"
            />
            <path
              d="M-210,-15 C-190,-155 -110,-260 -15,-340 C-20,-200 -45,-75 -115,25 Z"
              fill="#000000"
              fillOpacity="0.18"
            />
            <path
              d="M-45,-10 C-10,-170 75,-295 190,-380 C165,-215 110,-85 20,10 Z"
              fill="#ffffff"
              fillOpacity="0.16"
            />
            <path
              d="M15,-45 C42,-160 105,-250 175,-315 C155,-195 115,-105 45,-28 Z"
              fill="#ffffff"
              fillOpacity="0.14"
            />
            <path
              d="M140,-10 C205,-155 310,-265 445,-335 C385,-180 300,-65 180,22 Z"
              fill="#ffffff"
              fillOpacity="0.16"
            />
            <path
              d="M275,25 C340,-105 445,-195 570,-240 C495,-115 405,-18 295,62 Z"
              fill="#000000"
              fillOpacity="0.15"
            />
          </g>
          <g transform="translate(1205, 65) rotate(28)" opacity="0.85">
            <path
              d="M0,-95 C38,-40 44,40 0,95 C-44,40 -38,-40 0,-95 Z"
              fill="#ffffff"
              fillOpacity="0.16"
            />
            <path
              d="M0,-58 C22,-24 25,24 0,58 C-25,24 -22,-24 0,-58 Z"
              fill="#000000"
              fillOpacity="0.22"
            />
          </g>
          <g transform="translate(82, 795) rotate(-8)" opacity="0.88">
            <path
              d="M0,-125 C46,-55 52,55 0,125 C-52,55 -46,-55 0,-125 Z"
              fill="#ffffff"
              fillOpacity="0.18"
            />
            <path
              d="M0,-62 C22,-26 24,26 0,62 C-24,26 -22,-26 0,-62 Z"
              fill="#000000"
              fillOpacity="0.24"
            />
          </g>
          <circle cx="575" cy="128" r="10" fill="#ffffff" fillOpacity="0.14" />
          <circle cx="1310" cy="195" r="8" fill="#ffffff" fillOpacity="0.14" />
        </>
      )}

      {pattern === "rings" && (
        <g fill="none" stroke="#ffffff">
          <circle cx="1180" cy="180" r="140" strokeWidth="26" strokeOpacity="0.09" />
          <circle cx="1180" cy="180" r="260" strokeWidth="20" strokeOpacity="0.07" />
          <circle cx="1180" cy="180" r="390" strokeWidth="14" strokeOpacity="0.06" />
          <circle cx="240" cy="760" r="160" strokeWidth="24" strokeOpacity="0.08" />
          <circle cx="240" cy="760" r="290" strokeWidth="14" strokeOpacity="0.06" />
        </g>
      )}

      {pattern === "chevrons" && (
        <g fill="#ffffff">
          <polygon points="780,0 960,0 640,450 960,900 780,900 460,450" fillOpacity="0.07" />
          <polygon points="1040,0 1220,0 900,450 1220,900 1040,900 720,450" fillOpacity="0.09" />
          <polygon points="1300,0 1480,0 1160,450 1480,900 1300,900 980,450" fillOpacity="0.06" />
        </g>
      )}

      {pattern === "circuits" && (
        <g fill="none" stroke="#ffffff" strokeWidth="4" strokeOpacity="0.14">
          <path d="M0,180 H320 L400,260 H740" />
          <path d="M1600,140 H1220 L1120,240 H880 L800,320" />
          <path d="M0,740 H260 L360,640 H620" />
          <path d="M1600,720 H1260 L1140,600 H920" />
          <circle cx="740" cy="260" r="10" fill="#ffffff" fillOpacity="0.2" />
          <circle cx="800" cy="320" r="10" fill="#ffffff" fillOpacity="0.2" />
          <circle cx="620" cy="640" r="10" fill="#ffffff" fillOpacity="0.2" />
          <circle cx="920" cy="600" r="10" fill="#ffffff" fillOpacity="0.2" />
        </g>
      )}

      {pattern === "waves" && (
        <g fill="#ffffff">
          <path
            d="M0,580 C340,460 660,720 1020,560 C1280,445 1450,510 1600,460 L1600,900 L0,900 Z"
            fillOpacity="0.06"
          />
          <path
            d="M0,690 C380,580 740,810 1140,660 C1340,585 1480,620 1600,590 L1600,900 L0,900 Z"
            fillOpacity="0.08"
          />
          <path
            d="M0,120 C280,220 640,40 1040,160 C1300,240 1460,180 1600,120 L1600,0 L0,0 Z"
            fillOpacity="0.06"
          />
        </g>
      )}
    </svg>
  );
};

export const Windows8StartScreen: React.FC<Windows8StartScreenProps> = ({
  menuRef,
  powerMenuRef,
  displayAccountName,
  displayAvatar,
  uiScaleMult,
  reduceAllMotion,
  startPinnedApps,
  allApps,
  channels,
  onClose,
  onLaunchApp,
  onLaunchRoute,
  onSelectChannel,
  onLockScreen,
  onRestartSystem,
  onRestartOobe,
  onOpenDirectCommand,
}) => {
  const { startUnpinned, taskbarPins } = usePinState();

  const [viewMode, setViewMode] = useState<"tiles" | "all-apps">("tiles");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isPowerMenuOpen, setIsPowerMenuOpen] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [launchingKey, setLaunchingKey] = useState<string | null>(null);
  const [launchTransition, setLaunchTransition] = useState<LaunchTransitionState | null>(null);
  const [customizeMode, setCustomizeMode] = useState(false);
  const [charmsBarOpen, setCharmsBarOpen] = useState(false);
  const [personalizeOpen, setPersonalizeOpen] = useState(false);

  const [personalize, setPersonalize] = useState<Win8PersonalizeState>(loadPersonalizeState);
  const [savedTileLayout, setSavedTileLayout] = useState<Win8TileConfig[] | null>(
    loadSavedTileLayout,
  );
  const [draggedTileId, setDraggedTileId] = useState<string | null>(null);
  const [dropTargetTileId, setDropTargetTileId] = useState<string | null>(null);

  const [tileContextMenu, setTileContextMenu] = useState<{
    x: number;
    y: number;
    tileId: string;
  } | null>(null);
  const [bgContextMenu, setBgContextMenu] = useState<{ x: number; y: number } | null>(null);

  const [now, setNow] = useState(() => new Date());
  const [galleryItems, setGalleryItems] = useState<GalleryMediaItem[]>(DEFAULT_GALLERY_ITEMS);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const launchTimerRef = useRef<number | null>(null);

  const { data: weather } = useCityWeather("hanoi");

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    return () => {
      if (launchTimerRef.current) {
        window.clearTimeout(launchTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isAccountMenuOpen && !isPowerMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (isAccountMenuOpen && accountMenuRef.current && !accountMenuRef.current.contains(target)) {
        setIsAccountMenuOpen(false);
      }
      if (isPowerMenuOpen && powerMenuRef.current && !powerMenuRef.current.contains(target)) {
        setIsPowerMenuOpen(false);
      }
    };
    window.addEventListener("mousedown", handleOutside);
    return () => window.removeEventListener("mousedown", handleOutside);
  }, [isAccountMenuOpen, isPowerMenuOpen, powerMenuRef]);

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
    if (!searchOpen) return;
    const timer = window.setTimeout(() => searchInputRef.current?.focus(), 40);
    return () => window.clearTimeout(timer);
  }, [searchOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (tileContextMenu) {
          e.stopPropagation();
          setTileContextMenu(null);
          return;
        }
        if (bgContextMenu) {
          e.stopPropagation();
          setBgContextMenu(null);
          return;
        }
        if (personalizeOpen) {
          e.stopPropagation();
          setPersonalizeOpen(false);
          return;
        }
        if (charmsBarOpen) {
          e.stopPropagation();
          setCharmsBarOpen(false);
          return;
        }
        if (customizeMode) {
          e.stopPropagation();
          setCustomizeMode(false);
          return;
        }
        if (isAccountMenuOpen) {
          e.stopPropagation();
          setIsAccountMenuOpen(false);
          return;
        }
        if (isPowerMenuOpen) {
          e.stopPropagation();
          setIsPowerMenuOpen(false);
          return;
        }
        if (searchOpen || searchQuery) {
          e.stopPropagation();
          setSearchQuery("");
          setSearchOpen(false);
          return;
        }
        if (viewMode === "all-apps") {
          e.stopPropagation();
          setViewMode("tiles");
          return;
        }
        return;
      }

      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.key.length !== 1 ||
        !/[a-zA-Z0-9\s]/.test(e.key)
      ) {
        return;
      }

      const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
      if (activeTag === "INPUT" || activeTag === "TEXTAREA") return;

      if (!searchOpen) {
        setSearchOpen(true);
      }
      setSearchQuery((prev) => prev + e.key);
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [
    bgContextMenu,
    charmsBarOpen,
    customizeMode,
    isAccountMenuOpen,
    isPowerMenuOpen,
    personalizeOpen,
    searchOpen,
    searchQuery,
    tileContextMenu,
    viewMode,
  ]);

  const updatePersonalize = (patch: Partial<Win8PersonalizeState>) => {
    setPersonalize((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(WIN8_PERSONALIZE_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const commitTileLayout = (nextTiles: Win8TileConfig[]) => {
    setSavedTileLayout(nextTiles);
    try {
      localStorage.setItem(WIN8_TILES_STORAGE_KEY, JSON.stringify(nextTiles));
    } catch {}
  };

  const tiles = useMemo(
    () => reconcileTiles(savedTileLayout, startPinnedApps),
    [savedTileLayout, startPinnedApps],
  );

  const handleResizeTile = (tileId: string, nextSize: Win8TileSize) => {
    const updated = tiles.map((t) => (t.id === tileId ? { ...t, size: nextSize } : t));
    commitTileLayout(updated);
  };

  const handleCycleTileSize = (tileId: string) => {
    const target = tiles.find((t) => t.id === tileId);
    if (!target) return;
    const idx = TILE_SIZE_CYCLE.indexOf(target.size);
    const nextSize = TILE_SIZE_CYCLE[(idx + 1) % TILE_SIZE_CYCLE.length] ?? "medium";
    handleResizeTile(tileId, nextSize);
  };

  const handleMoveTileToTarget = (sourceId: string, targetId: string) => {
    if (sourceId === targetId) return;
    const current = [...tiles];
    const fromIdx = current.findIndex((t) => t.id === sourceId);
    const toIdx = current.findIndex((t) => t.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = current.splice(fromIdx, 1);
    if (!moved) return;
    current.splice(toIdx, 0, moved);
    commitTileLayout(current);
  };

  const handleNudgeTile = (tileId: string, delta: -1 | 1) => {
    const current = [...tiles];
    const idx = current.findIndex((t) => t.id === tileId);
    if (idx === -1) return;
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= current.length) return;
    const [moved] = current.splice(idx, 1);
    if (!moved) return;
    current.splice(targetIdx, 0, moved);
    commitTileLayout(current);
  };

  const handleResetTiles = () => {
    setSavedTileLayout(null);
    try {
      localStorage.removeItem(WIN8_TILES_STORAGE_KEY);
    } catch {}
  };

  const appById = useMemo(() => {
    const map = new Map<string, StartMenuAppItem>();
    allApps.forEach((app) => map.set(app.id, app));
    return map;
  }, [allApps]);

  const sortedAllApps = useMemo(
    () =>
      [...allApps].sort((a, b) => a.label.localeCompare(b.label, "en", { sensitivity: "base" })),
    [allApps],
  );

  const groupedAllApps = useMemo(() => {
    const groups: Array<{ letter: string; apps: StartMenuAppItem[] }> = [];
    const byLetter = new Map<string, StartMenuAppItem[]>();
    for (const app of sortedAllApps) {
      const ch = (app.label.trim().charAt(0) || "#").toUpperCase();
      const bucket = /[A-Z]/.test(ch) ? ch : "#";
      const list = byLetter.get(bucket) ?? [];
      list.push(app);
      byLetter.set(bucket, list);
    }
    for (const [letter, apps] of byLetter.entries()) {
      groups.push({ letter, apps });
    }
    return groups;
  }, [sortedAllApps]);

  const filteredSearchApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sortedAllApps.slice(0, 12);
    return sortedAllApps.filter(
      (app) => app.label.toLowerCase().includes(q) || app.keywords.toLowerCase().includes(q),
    );
  }, [searchQuery, sortedAllApps]);

  const matchedChannels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return channels
      .filter((c) => c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q))
      .slice(0, 5);
  }, [channels, searchQuery]);

  const matchedSodver = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return false;
    return (
      q === "sodver" ||
      q === "winver" ||
      (q.length >= 3 && "sodver".startsWith(q)) ||
      (q.length >= 4 && "about sodium".includes(q))
    );
  }, [searchQuery]);

  const getFallbackTileRect = () => {
    const w = typeof window !== "undefined" ? window.innerWidth : 1280;
    const h = typeof window !== "undefined" ? window.innerHeight : 720;
    const width = Math.min(248, Math.max(120, w * 0.24));
    const height = 120;
    return {
      left: (w - width) / 2,
      top: (h - height) / 2,
      width,
      height,
    };
  };

  const measureLaunchRect = (sourceEl?: HTMLElement | null, tileIdHint?: string) => {
    let el = sourceEl ?? null;
    if (!el && tileIdHint && menuRef.current) {
      el = menuRef.current.querySelector<HTMLElement>(
        `[data-win8-tile-id="${tileIdHint}"], [data-win8-search-id="${tileIdHint}"], [data-win8-allapp-id="${tileIdHint}"]`,
      );
    }
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        return { left: r.left, top: r.top, width: r.width, height: r.height };
      }
    }
    return getFallbackTileRect();
  };

  const getTileLaunchLabel = (tileId: string, app?: StartMenuAppItem) => {
    if (tileId === DESKTOP_TILE_ID) return "Desktop";
    if (tileId === "app-home") return "Discover";
    if (tileId === "app-project-odion") return "PC settings";
    return app?.label ?? tileId.replace(/^app-/, "");
  };

  const triggerFlipLaunch = (
    flipKey: string,
    meta: {
      bg: string;
      label: string;
      app?: StartMenuAppItem | undefined;
      isDesktop?: boolean;
      channel?: Channel | undefined;
      sourceEl?: HTMLElement | null;
      tileIdHint?: string;
    },
    action: () => void,
  ) => {
    if (launchingKey) return;
    if (reduceAllMotion) {
      action();
      return;
    }
    const rect = measureLaunchRect(meta.sourceEl, meta.tileIdHint);
    setLaunchingKey(flipKey);
    setLaunchTransition({
      flipKey,
      rect,
      bg: meta.bg,
      label: meta.label,
      app: meta.app,
      isDesktop: Boolean(meta.isDesktop),
      channel: meta.channel,
    });
    if (launchTimerRef.current) window.clearTimeout(launchTimerRef.current);
    launchTimerRef.current = window.setTimeout(() => {
      launchTimerRef.current = null;
      setLaunchingKey(null);
      setLaunchTransition(null);
      action();
    }, 400);
  };

  const launchTile = (tileId: string) => {
    if (tileId === DESKTOP_TILE_ID) {
      onClose();
      return;
    }
    const found = appById.get(tileId);
    if (found) {
      onLaunchApp(found);
    }
  };

  const launchTileWithFlip = (
    tileId: string,
    sourceEl?: HTMLElement | null,
    flipKey = `tile:${tileId}`,
  ) => {
    const found = appById.get(tileId);
    triggerFlipLaunch(
      flipKey,
      {
        bg: METRO_TILE_COLORS[tileId] ?? "#0072c6",
        label: getTileLaunchLabel(tileId, found),
        app: found,
        isDesktop: tileId === DESKTOP_TILE_ID,
        sourceEl,
        tileIdHint: tileId,
      },
      () => launchTile(tileId),
    );
  };

  const launchAppWithFlip = (
    app: StartMenuAppItem,
    flipKey: string,
    sourceEl?: HTMLElement | null,
  ) => {
    triggerFlipLaunch(
      flipKey,
      {
        bg: METRO_TILE_COLORS[app.id] ?? "#0072c6",
        label: app.label,
        app,
        sourceEl,
        tileIdHint: app.id,
      },
      () => onLaunchApp(app),
    );
  };

  const featuredNews = NEWS_DATA.slice(0, 3);
  const heroArticle = NEWS_DATA[0];
  const latestPhoto = galleryItems[0];

  const todayForecast = weather?.daily?.[0];
  const tomorrowForecast = weather?.daily?.[1];

  const dayName = now.toLocaleDateString("en-US", { weekday: "long" });
  const dayNumber = now.getDate();
  const monthName = now.toLocaleDateString("en-US", { month: "long" });
  const timeString = now.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });

  const renderStartMenuIcon = (app: StartMenuAppItem | undefined, size: Win8TileSize) => {
    if (!app) {
      return <Monitor className="w-10 h-10 text-white" />;
    }
    const boxSize =
      size === "small"
        ? "w-7 h-7"
        : size === "medium"
          ? "w-11 h-11"
          : size === "wide"
            ? "w-12 h-12"
            : "w-16 h-16";
    return (
      <div
        className={`${boxSize} flex items-center justify-center shrink-0 [&_img]:!w-full [&_img]:!h-full [&_svg]:!w-full [&_svg]:!h-full [&_.fluent-3d-icon]:!w-full [&_.fluent-3d-icon]:!h-full`}
      >
        {app.renderIcon(boxSize)}
      </div>
    );
  };

  const getTileSpanClass = (size: Win8TileSize) => {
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
  };

  const renderTileCard = (tile: Win8TileConfig) => {
    const app = appById.get(tile.id);
    const isDesktopTile = tile.id === DESKTOP_TILE_ID;
    const label = isDesktopTile
      ? "Desktop"
      : tile.id === "app-home"
        ? "Discover"
        : tile.id === "app-project-odion"
          ? "PC settings"
          : (app?.label ?? tile.id.replace(/^app-/, ""));

    const solidBg = METRO_TILE_COLORS[tile.id] ?? "#0072c6";
    const isDragged = draggedTileId === tile.id;
    const isDropTarget = dropTargetTileId === tile.id && draggedTileId !== tile.id;
    const spanClass = getTileSpanClass(tile.size);
    const flipKey = `tile:${tile.id}`;
    const isLaunching = launchingKey === flipKey;
    const ringClass = `${
      isDragged ? "opacity-45 scale-95" : ""
    } ${isDropTarget ? "ring-2 ring-white scale-[1.02]" : ""}`;

    const wrapWithMetroFlip = (frontNode: React.ReactNode) => (
      <div
        key={tile.id}
        data-win8-tile-id={tile.id}
        className={`${spanClass} ${ringClass} relative transition-opacity duration-75 ${
          isLaunching ? "opacity-0" : ""
        }`}
      >
        {frontNode}
      </div>
    );

    const customizeOverlay = customizeMode && (
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute top-1 right-1 z-30 flex items-center gap-0.5 bg-black/80 border border-white/40 px-1 py-0.5"
      >
        {tile.size !== "small" && (
          <button
            type="button"
            title="Move earlier"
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
          onClick={(e) => {
            e.stopPropagation();
            handleCycleTileSize(tile.id);
          }}
          className="px-1 h-4 text-[10px] font-semibold uppercase tracking-wide text-white hover:bg-white/20 bg-transparent border-none cursor-pointer"
        >
          {TILE_SIZE_LABELS[tile.size]}
        </button>
        {tile.size !== "small" && (
          <button
            type="button"
            title="Move later"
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

    const commonTileProps = {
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
        if (draggedTileId && draggedTileId !== tile.id) {
          handleMoveTileToTarget(draggedTileId, tile.id);
        }
        setDraggedTileId(null);
        setDropTargetTileId(null);
      },
      onDragEnd: () => {
        setDraggedTileId(null);
        setDropTargetTileId(null);
      },
      onContextMenu: (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setBgContextMenu(null);
        setIsAccountMenuOpen(false);
        setIsPowerMenuOpen(false);
        setTileContextMenu({ x: e.clientX, y: e.clientY, tileId: tile.id });
      },
    };

    // 1. Desktop Live Wallpaper Preview Tile
    if (isDesktopTile) {
      return wrapWithMetroFlip(
        <div
          {...commonTileProps}
          role="button"
          tabIndex={0}
          title="Desktop"
          onClick={(e) => {
            if (!customizeMode) launchTileWithFlip(tile.id, e.currentTarget, flipKey);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              if (!customizeMode) launchTileWithFlip(tile.id, e.currentTarget, flipKey);
            }
          }}
          style={{
            backgroundColor: solidBg,
            backgroundImage: "var(--windows-wallpaper-url)",
            backgroundSize: "cover",
            backgroundPosition: "center",
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
          }}
          className="group relative w-full h-full overflow-hidden rounded-none border border-white/20 hover:border-white hover:ring-1 hover:ring-white/75 active:scale-[0.98] transition-all duration-150 cursor-pointer text-left select-none"
        >
          {customizeOverlay}
          {tile.size === "small" ? (
            <div className="w-full h-full bg-black/35 flex items-center justify-center">
              <Monitor className="w-6 h-6 text-white" />
            </div>
          ) : (
            <div className="absolute inset-x-0 bottom-0 bg-black/60 px-2.5 py-1.5 flex items-center justify-between gap-2">
              <span className="text-[12px] font-normal text-white truncate">Desktop</span>
              <Monitor className="w-3.5 h-3.5 text-white shrink-0" />
            </div>
          )}
        </div>,
      );
    }

    // 2. Clock & Calendar Live Tile (wide / large shows live date + time)
    if (tile.id === "app-clock" && (tile.size === "wide" || tile.size === "large")) {
      return wrapWithMetroFlip(
        <div
          {...commonTileProps}
          role="button"
          tabIndex={0}
          title={label}
          onClick={(e) => {
            if (!customizeMode) launchTileWithFlip(tile.id, e.currentTarget, flipKey);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              if (!customizeMode) launchTileWithFlip(tile.id, e.currentTarget, flipKey);
            }
          }}
          style={{
            backgroundColor: solidBg,
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
          }}
          className="group relative w-full h-full overflow-hidden rounded-none border border-white/15 hover:border-white hover:ring-1 hover:ring-white/75 active:scale-[0.98] transition-all duration-150 cursor-pointer text-left select-none p-3 flex flex-col justify-between"
        >
          {customizeOverlay}
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[30px] font-light leading-none text-white">{dayNumber}</div>
              <div className="text-[12px] text-white mt-1">
                {dayName}, {monthName}
              </div>
              {tile.size === "large" && (
                <div className="text-[28px] font-extralight text-white mt-4">{timeString}</div>
              )}
            </div>
            <div className="flex flex-col items-end gap-1.5">
              {tile.size === "wide" && (
                <div className="text-[15px] font-light text-white">{timeString}</div>
              )}
              {renderStartMenuIcon(app, "medium")}
            </div>
          </div>
          <div className="text-[12px] font-normal text-white truncate">{label}</div>
        </div>,
      );
    }

    // 3. Weather Live Tile (solid color, NO gradient)
    if (tile.id === "app-weather" && (tile.size === "wide" || tile.size === "large")) {
      return wrapWithMetroFlip(
        <div
          {...commonTileProps}
          role="button"
          tabIndex={0}
          title="Weather"
          onClick={(e) => {
            if (!customizeMode) launchTileWithFlip(tile.id, e.currentTarget, flipKey);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              if (!customizeMode) launchTileWithFlip(tile.id, e.currentTarget, flipKey);
            }
          }}
          style={{
            backgroundColor: solidBg,
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
          }}
          className="group relative w-full h-full overflow-hidden rounded-none border border-white/15 hover:border-white hover:ring-1 hover:ring-white/75 active:scale-[0.98] transition-all duration-150 cursor-pointer text-left select-none p-3.5 flex flex-col justify-between"
        >
          {customizeOverlay}
          <div className="flex items-start justify-between gap-2">
            <div>
              <div
                className={`${tile.size === "large" ? "text-[52px]" : "text-[38px]"} font-extralight leading-none tracking-tight text-white`}
              >
                {weather ? `${weather.temp}°` : "28°"}
              </div>
              <div className="text-[15px] font-light text-white mt-1.5">Hanoi</div>
              <div className="text-[13px] font-light text-white leading-tight">
                {weather?.conditionLabel ?? "Partly Cloudy"}
              </div>
            </div>
            <div className="flex flex-col items-end gap-1 pt-1">
              {getWeatherGlyph(weather?.condition, weather?.isDay)}
            </div>
          </div>

          {tile.size === "large" ? (
            <div className="space-y-1.5">
              <div className="text-[11px] leading-tight text-white">
                <div className="font-medium text-white">Today</div>
                <div>
                  {todayForecast
                    ? `${todayForecast.high}°/${todayForecast.low}° · Rain ${todayForecast.rain}%`
                    : "30°/23° · Mostly Clear"}
                </div>
              </div>
              <div className="text-[11px] leading-tight text-white">
                <div className="font-medium text-white">Tomorrow</div>
                <div>
                  {tomorrowForecast
                    ? `${tomorrowForecast.high}°/${tomorrowForecast.low}° · Rain ${tomorrowForecast.rain}%`
                    : "31°/24° · Partly Cloudy"}
                </div>
              </div>
              <div className="pt-0.5 text-[12px] font-normal text-white">Weather</div>
            </div>
          ) : (
            <div className="flex items-center justify-between text-[12px] text-white">
              <span>Weather</span>
              <span>
                {todayForecast ? `${todayForecast.high}°/${todayForecast.low}°` : "30°/23°"}
              </span>
            </div>
          )}
        </div>,
      );
    }

    // 4. Update blogs Live Tile (large = 3 articles, wide = featured cover + headline)
    if (tile.id === "app-feed" && tile.size === "large") {
      return wrapWithMetroFlip(
        <div
          {...commonTileProps}
          style={{
            backgroundColor: solidBg,
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
          }}
          className="relative w-full h-full overflow-hidden rounded-none border border-white/15 hover:border-white hover:ring-1 hover:ring-white/75 transition-all duration-150 select-none flex flex-col justify-between p-2.5"
        >
          {customizeOverlay}
          <div className="flex flex-col gap-2">
            {featuredNews.map((article) => {
              const cleanTitle = article.title.replace(/^#\s*/, "");
              return (
                <button
                  key={article.id}
                  type="button"
                  onClick={(e) => {
                    if (customizeMode) return;
                    const tileEl =
                      e.currentTarget.closest<HTMLElement>("[data-win8-tile-id]") ??
                      e.currentTarget;
                    triggerFlipLaunch(
                      flipKey,
                      {
                        bg: solidBg,
                        label,
                        app,
                        sourceEl: tileEl,
                        tileIdHint: tile.id,
                      },
                      () => {
                        onLaunchRoute(`/news/${article.slug}`);
                        onClose();
                      },
                    );
                  }}
                  className="flex items-start gap-2.5 text-left hover:bg-white/10 p-1 transition-colors border-none bg-transparent cursor-pointer rounded-none"
                >
                  <img
                    src={article.coverImage}
                    alt={cleanTitle}
                    className="w-12 h-11 object-cover shrink-0 border border-white/25"
                  />
                  <span className="text-[11.5px] leading-[1.3] text-white font-normal line-clamp-3">
                    {cleanTitle}
                  </span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={(e) => {
              if (!customizeMode) {
                const tileEl =
                  e.currentTarget.closest<HTMLElement>("[data-win8-tile-id]") ?? e.currentTarget;
                launchTileWithFlip(tile.id, tileEl, flipKey);
              }
            }}
            className="flex items-center justify-between text-[12px] text-white bg-transparent border-none cursor-pointer px-1 pt-1"
          >
            <span>Update blogs</span>
            <span className="text-[10px] uppercase tracking-wider text-white">Live</span>
          </button>
        </div>,
      );
    }

    if (tile.id === "app-feed" && tile.size === "wide" && heroArticle) {
      return wrapWithMetroFlip(
        <div
          {...commonTileProps}
          role="button"
          tabIndex={0}
          onClick={(e) => {
            if (customizeMode) return;
            triggerFlipLaunch(
              flipKey,
              {
                bg: solidBg,
                label,
                app,
                sourceEl: e.currentTarget,
                tileIdHint: tile.id,
              },
              () => {
                onLaunchRoute(`/news/${heroArticle.slug}`);
                onClose();
              },
            );
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              if (!customizeMode) {
                triggerFlipLaunch(
                  flipKey,
                  {
                    bg: solidBg,
                    label,
                    app,
                    sourceEl: e.currentTarget,
                    tileIdHint: tile.id,
                  },
                  () => {
                    onLaunchRoute(`/news/${heroArticle.slug}`);
                    onClose();
                  },
                );
              }
            }
          }}
          style={{
            backgroundColor: solidBg,
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
          }}
          className="group relative w-full h-full overflow-hidden rounded-none border border-white/15 hover:border-white hover:ring-1 hover:ring-white/75 active:scale-[0.98] transition-all duration-150 cursor-pointer text-left select-none"
        >
          {customizeOverlay}
          <img
            src={heroArticle.coverImage}
            alt={heroArticle.title.replace(/^#\s*/, "")}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 bg-[#5c3e1f]/90 px-2.5 py-2 flex items-center gap-2">
            {renderStartMenuIcon(app, "small")}
            <span className="text-[11.5px] leading-tight text-white line-clamp-2">
              {heroArticle.title.replace(/^#\s*/, "")}
            </span>
          </div>
        </div>,
      );
    }

    // 5. Photos Live Tile (wide / large shows latest gallery photo)
    if (tile.id === "app-photos" && (tile.size === "wide" || tile.size === "large")) {
      return wrapWithMetroFlip(
        <div
          {...commonTileProps}
          role="button"
          tabIndex={0}
          onClick={(e) => {
            if (!customizeMode) launchTileWithFlip(tile.id, e.currentTarget, flipKey);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              if (!customizeMode) launchTileWithFlip(tile.id, e.currentTarget, flipKey);
            }
          }}
          style={{
            backgroundColor: solidBg,
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
          }}
          className="group relative w-full h-full overflow-hidden rounded-none border border-white/15 hover:border-white hover:ring-1 hover:ring-white/75 active:scale-[0.98] transition-all duration-150 cursor-pointer text-left select-none"
        >
          {customizeOverlay}
          {latestPhoto?.url ? (
            <img
              src={latestPhoto.url}
              alt={latestPhoto.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              {renderStartMenuIcon(app, tile.size)}
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 bg-black/55 px-2.5 py-1.5 flex items-center justify-between">
            <span className="text-[12px] text-white truncate">{label}</span>
          </div>
        </div>,
      );
    }

    // 6. Standard Solid Color App Tile (uses exact Start Menu app icon)
    return wrapWithMetroFlip(
      <div
        {...commonTileProps}
        role="button"
        tabIndex={0}
        title={label}
        onClick={(e) => {
          if (!customizeMode) launchTileWithFlip(tile.id, e.currentTarget, flipKey);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (!customizeMode) launchTileWithFlip(tile.id, e.currentTarget, flipKey);
          }
        }}
        style={{
          backgroundColor: solidBg,
          backfaceVisibility: "hidden",
          WebkitBackfaceVisibility: "hidden",
        }}
        className="group relative w-full h-full overflow-hidden rounded-none border border-white/15 hover:border-white hover:ring-1 hover:ring-white/75 active:scale-[0.98] transition-all duration-150 cursor-pointer text-left select-none"
      >
        {customizeOverlay}
        <div className="h-full w-full flex items-center justify-center">
          {renderStartMenuIcon(app, tile.size)}
        </div>
        {tile.size !== "small" && (
          <div className="absolute inset-x-2.5 bottom-1.5 flex items-end justify-between gap-1 pointer-events-none">
            <div className="min-w-0">
              <div className="text-[12px] font-normal text-white leading-tight truncate">
                {label}
              </div>
              {tile.id === "app-watch" && channels.length > 0 && (
                <div className="text-[10px] text-white/85 leading-tight truncate">
                  {channels.length} channels
                </div>
              )}
            </div>
          </div>
        )}
      </div>,
    );
  };

  const contextTile = tileContextMenu
    ? (tiles.find((t) => t.id === tileContextMenu.tileId) ?? null)
    : null;
  const contextApp = tileContextMenu ? appById.get(tileContextMenu.tileId) : undefined;

  const tileContextItems: WindowsContextMenuItem[] = useMemo(() => {
    if (!contextTile) return [];
    const tileIdx = tiles.findIndex((t) => t.id === contextTile.id);
    const isApp = Boolean(contextApp);
    const isOnStart = contextApp ? !startUnpinned.includes(contextApp.id) : false;
    const isOnTaskbar = contextApp?.route
      ? isRoutePinnedToTaskbar(taskbarPins, contextApp.route)
      : false;

    const resizeSubmenu: WindowsContextMenuItem[] = [
      {
        id: "resize-small",
        label: "Small (1×1)",
        icon: contextTile.size === "small" ? <Check className="w-4 h-4" /> : undefined,
        onSelect: () => handleResizeTile(contextTile.id, "small"),
      },
      {
        id: "resize-medium",
        label: "Medium (2×2)",
        icon: contextTile.size === "medium" ? <Check className="w-4 h-4" /> : undefined,
        onSelect: () => handleResizeTile(contextTile.id, "medium"),
      },
      {
        id: "resize-wide",
        label: "Wide (4×2)",
        icon: contextTile.size === "wide" ? <Check className="w-4 h-4" /> : undefined,
        onSelect: () => handleResizeTile(contextTile.id, "wide"),
      },
      {
        id: "resize-large",
        label: "Large (4×4)",
        icon: contextTile.size === "large" ? <Check className="w-4 h-4" /> : undefined,
        onSelect: () => handleResizeTile(contextTile.id, "large"),
      },
    ];

    const list: WindowsContextMenuItem[] = [
      {
        id: "tile-open",
        label: contextTile.id === DESKTOP_TILE_ID ? "Show desktop" : "Open",
        icon: <ExternalLink className="w-4 h-4" />,
        onSelect: () => launchTileWithFlip(contextTile.id, null, `tile:${contextTile.id}`),
      },
      {
        id: "tile-resize",
        label: "Resize",
        icon: <Maximize2 className="w-4 h-4" />,
        submenu: resizeSubmenu,
      },
      ...(tileIdx > 0
        ? [
            {
              id: "tile-move-earlier",
              label: "Move earlier",
              icon: <ArrowLeft className="w-4 h-4" />,
              onSelect: () => handleNudgeTile(contextTile.id, -1),
            },
          ]
        : []),
      ...(tileIdx >= 0 && tileIdx < tiles.length - 1
        ? [
            {
              id: "tile-move-later",
              label: "Move later",
              icon: <ArrowRight className="w-4 h-4" />,
              onSelect: () => handleNudgeTile(contextTile.id, 1),
            },
          ]
        : []),
      {
        id: "tile-customize-toggle",
        label: customizeMode ? "Finish customizing tiles" : "Customize tiles",
        icon: <SlidersHorizontal className="w-4 h-4" />,
        onSelect: () => setCustomizeMode((prev) => !prev),
      },
    ];

    if (isApp && contextApp) {
      list.push({ id: "tile-div-pin", divider: true });
      list.push({
        id: "tile-start-pin",
        label: isOnStart ? "Unpin from Start" : "Pin to Start",
        icon: isOnStart ? <PinOff className="w-4 h-4" /> : <Pin className="w-4 h-4" />,
        onSelect: () =>
          isOnStart
            ? pinActions.unpinFromStart(contextApp.id)
            : pinActions.pinToStart(contextApp.id),
      });
      if (contextApp.route) {
        const targetRoute = contextApp.route;
        list.push({
          id: "tile-taskbar-pin",
          label: isOnTaskbar ? "Unpin from taskbar" : "Pin to taskbar",
          icon: isOnTaskbar ? <PinOff className="w-4 h-4" /> : <Pin className="w-4 h-4" />,
          onSelect: () =>
            isOnTaskbar
              ? pinActions.unpinFromTaskbar(targetRoute)
              : pinActions.pinToTaskbar(targetRoute, contextApp.label),
        });
      }
    }

    return list;
  }, [contextApp, contextTile, customizeMode, startUnpinned, taskbarPins, tiles]);

  const bgContextItems: WindowsContextMenuItem[] = useMemo(
    () => [
      {
        id: "win8-ctx-personalize",
        label: "Personalize",
        icon: <Palette className="w-4 h-4" />,
        onSelect: () => {
          setCharmsBarOpen(false);
          setPersonalizeOpen(true);
        },
      },
      {
        id: "win8-ctx-customize",
        label: customizeMode ? "Finish customizing tiles" : "Customize tiles",
        icon: <SlidersHorizontal className="w-4 h-4" />,
        onSelect: () => setCustomizeMode((prev) => !prev),
      },
      {
        id: "win8-ctx-all-apps",
        label: viewMode === "all-apps" ? "Back to Start" : "All apps",
        icon: <LayoutGrid className="w-4 h-4" />,
        onSelect: () => setViewMode((prev) => (prev === "tiles" ? "all-apps" : "tiles")),
      },
      {
        id: "win8-ctx-reset-tiles",
        label: "Reset tile layout",
        icon: <RotateCcw className="w-4 h-4" />,
        onSelect: handleResetTiles,
      },
      { id: "win8-ctx-div", divider: true },
      {
        id: "win8-ctx-pc-settings",
        label: "PC settings",
        icon: <SettingsIcon className="w-4 h-4" />,
        onSelect: () => {
          onLaunchRoute("/project-odion");
          onClose();
        },
      },
      ...(onRestartOobe
        ? [
            {
              id: "win8-ctx-oobe",
              label: "Launch OOBE Setup",
              icon: <Sparkles className="w-4 h-4" />,
              onSelect: () => {
                onClose();
                onRestartOobe();
              },
            },
          ]
        : []),
    ],
    [customizeMode, onClose, onLaunchRoute, onRestartOobe, viewMode],
  );

  return (
    <>
      <motion.div
        ref={menuRef}
        id="windows-start-menu"
        data-start-screen="true"
        role="dialog"
        aria-label="Windows 8 Start Screen"
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setTileContextMenu(null);
          setIsAccountMenuOpen(false);
          setIsPowerMenuOpen(false);
          setBgContextMenu({ x: e.clientX, y: e.clientY });
        }}
        initial={reduceAllMotion ? false : { opacity: 0, scale: 1.03 }}
        animate={{
          opacity: 1,
          scale: 1,
          transition: reduceAllMotion
            ? { duration: 0 }
            : { duration: 0.24, ease: [0.16, 1, 0.3, 1] },
        }}
        {...(reduceAllMotion
          ? {}
          : {
              exit: {
                opacity: 0,
                scale: 0.97,
                transition: { duration: 0.18, ease: [0.4, 0, 1, 1] },
              },
            })}
        style={{
          zoom: uiScaleMult,
          backgroundColor: personalize.backgroundColor,
        }}
        className="pointer-events-auto relative w-full h-full overflow-hidden text-white select-none flex flex-col"
      >
        <Win8PatternBackdrop pattern={personalize.pattern} />

        {/* Top Start Screen Bar (uses <div> instead of <header> per styles.css rule) */}
        <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-14 pt-4 sm:pt-9 pb-3 shrink-0">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <h1 className="text-[32px] sm:text-[46px] font-light tracking-[-0.02em] text-white leading-none">
              {viewMode === "all-apps" ? "Apps" : "Start"}
            </h1>
            {viewMode === "all-apps" && (
              <button
                type="button"
                onClick={() => setViewMode("tiles")}
                className="mt-1 px-2.5 py-1 text-[12px] font-medium text-white bg-black/25 hover:bg-black/40 border border-white/30 rounded-none cursor-pointer transition-colors"
              >
                Back to Start
              </button>
            )}
            {customizeMode && viewMode === "tiles" && (
              <div className="mt-1 flex items-center gap-2 bg-black/35 border border-white/30 px-2.5 py-1">
                <span className="text-[12px] text-white">
                  Drag tiles to move · Click S/M/W/L to resize
                </span>
                <button
                  type="button"
                  onClick={handleResetTiles}
                  className="px-2 py-0.5 text-[11px] bg-white/15 hover:bg-white/25 text-white border border-white/25 cursor-pointer rounded-none"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => setCustomizeMode(false)}
                  className="px-2 py-0.5 text-[11px] bg-white/25 hover:bg-white/35 text-white border border-white/40 cursor-pointer rounded-none font-medium"
                >
                  Done
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {searchOpen && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const q = searchQuery.trim().toLowerCase();
                  const firstApp = filteredSearchApps[0];
                  const firstChannel = matchedChannels[0];
                  if (q === "sodver" || q === "winver") {
                    triggerFlipLaunch(
                      "search:sodver",
                      {
                        bg: "#1e3a8a",
                        label: "About Sodium",
                        tileIdHint: "sodver",
                      },
                      () => {
                        onLaunchRoute("/sodver");
                        onClose();
                      },
                    );
                  } else if (firstApp) {
                    launchAppWithFlip(firstApp, `search:${firstApp.id}`);
                  } else if (firstChannel) {
                    triggerFlipLaunch(
                      `channel:${firstChannel.id}`,
                      {
                        bg: "#d24726",
                        label: firstChannel.name,
                        channel: firstChannel,
                        tileIdHint: `channel-${firstChannel.id}`,
                      },
                      () => {
                        onSelectChannel(firstChannel);
                        onLaunchRoute(`/live-tv?channel=${firstChannel.slug}`);
                        onClose();
                      },
                    );
                  }
                }}
                className="flex items-center h-9 w-[190px] sm:w-[260px] bg-black/45 text-white px-2.5 border border-white/60 rounded-none"
              >
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search apps & channels..."
                  className="flex-1 min-w-0 !bg-transparent text-[13px] text-white placeholder-white/75 !outline-none !border-0"
                />
                <button
                  type="button"
                  aria-label="Close search"
                  onClick={() => {
                    setSearchQuery("");
                    setSearchOpen(false);
                  }}
                  className="p-1 text-white hover:bg-white/15 bg-transparent border-none cursor-pointer"
                >
                  <X className="w-3.5 h-3.5 text-white" />
                </button>
              </form>
            )}

            {/* Account Dropdown (Windows 8 Top-Right Profile with Sharp White Menu, No Animation) */}
            <div className="relative" ref={accountMenuRef}>
              <button
                type="button"
                aria-label="Account options"
                aria-haspopup="menu"
                aria-expanded={isAccountMenuOpen}
                onClick={() => {
                  setIsPowerMenuOpen(false);
                  setTileContextMenu(null);
                  setBgContextMenu(null);
                  setIsAccountMenuOpen((prev) => !prev);
                }}
                className={`flex items-center gap-2.5 px-2 py-1 rounded-none border transition-colors cursor-pointer bg-transparent text-white ${
                  isAccountMenuOpen
                    ? "bg-black/45 border-white"
                    : "border-transparent hover:bg-white/15 hover:border-white/25 active:bg-white/20"
                }`}
              >
                <span className="hidden sm:inline text-[17px] font-light tracking-tight text-white">
                  {displayAccountName}
                </span>
                <div className="w-9 h-9 bg-[#3f3f46] border border-white/35 flex items-center justify-center overflow-hidden shrink-0">
                  {displayAvatar ? (
                    <img
                      src={displayAvatar}
                      alt={displayAccountName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-5 h-5 text-white" strokeWidth={1.8} />
                  )}
                </div>
              </button>

              {isAccountMenuOpen && (
                <div
                  role="menu"
                  aria-label="Account menu"
                  data-win8-context-menu="true"
                  style={{
                    backdropFilter: "none",
                    WebkitBackdropFilter: "none",
                    borderRadius: "0px",
                    backgroundColor: "#ffffff",
                  }}
                  className="absolute right-0 top-full mt-1.5 z-40 w-[238px] py-1.5 rounded-none bg-white border border-[#1a1a1a] text-[#111111] shadow-none select-none flex flex-col"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsAccountMenuOpen(false);
                      onLaunchRoute("/auth");
                      onClose();
                    }}
                    className="w-full h-[38px] px-5 rounded-none flex items-center text-[13.5px] font-normal text-[#111111] text-left bg-transparent border-none cursor-pointer hover:bg-[#d4d4d4] active:bg-[#c2c2c2]"
                  >
                    <span>Change account picture</span>
                  </button>
                  {onLockScreen && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsAccountMenuOpen(false);
                        onClose();
                        onLockScreen();
                      }}
                      className="w-full h-[38px] px-5 rounded-none flex items-center text-[13.5px] font-normal text-[#111111] text-left bg-transparent border-none cursor-pointer hover:bg-[#d4d4d4] active:bg-[#c2c2c2]"
                    >
                      <span>Lock</span>
                    </button>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsAccountMenuOpen(false);
                      onClose();
                      if (onRestartSystem) {
                        onRestartSystem();
                      } else {
                        onLaunchRoute("/auth");
                      }
                    }}
                    className="w-full h-[38px] px-5 rounded-none flex items-center text-[13.5px] font-normal text-[#111111] text-left bg-transparent border-none cursor-pointer hover:bg-[#d4d4d4] active:bg-[#c2c2c2]"
                  >
                    <span>Sign out</span>
                  </button>
                  <div className="h-px bg-[#cccccc] my-1.5 mx-5" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsAccountMenuOpen(false);
                      onLaunchRoute("/project-odion");
                      onClose();
                    }}
                    className="w-full px-5 py-2 rounded-none flex items-center gap-3 text-[13.5px] font-normal text-[#111111] text-left bg-transparent border-none cursor-pointer hover:bg-[#d4d4d4] active:bg-[#c2c2c2]"
                  >
                    <span className="w-9 h-9 bg-[#52525b] flex items-center justify-center shrink-0">
                      <User className="w-5 h-5 text-white" strokeWidth={1.8} />
                    </span>
                    <span className="truncate">PC settings</span>
                  </button>
                </div>
              )}
            </div>

            {/* Customize Tiles Toggle */}
            <button
              type="button"
              id="btn-win8-customize-tiles"
              aria-label="Customize tiles"
              title="Resize & rearrange tiles"
              onClick={() => setCustomizeMode((prev) => !prev)}
              className={`w-9 h-9 flex items-center justify-center rounded-none border transition-colors cursor-pointer text-white ${
                customizeMode
                  ? "bg-black/45 border-white"
                  : "bg-transparent border-transparent hover:bg-white/15 hover:border-white/25"
              }`}
            >
              <SlidersHorizontal className="w-[18px] h-[18px] text-white" strokeWidth={1.8} />
            </button>

            {/* Search Icon Button */}
            <button
              type="button"
              aria-label="Search Start screen"
              title="Search"
              onClick={() => setSearchOpen((prev) => !prev)}
              className={`w-9 h-9 flex items-center justify-center rounded-none border transition-colors cursor-pointer text-white ${
                searchOpen
                  ? "bg-black/45 border-white"
                  : "bg-transparent border-transparent hover:bg-white/15 hover:border-white/25"
              }`}
            >
              <Search className="w-[18px] h-[18px] text-white" strokeWidth={1.8} />
            </button>

            {/* Settings Charmbar / Personalize Button */}
            <button
              type="button"
              id="btn-win8-settings-charm"
              aria-label="Personalize Start screen"
              title="Settings & Personalize (Charms)"
              onClick={() => {
                setCharmsBarOpen(false);
                setPersonalizeOpen((prev) => !prev);
              }}
              className={`w-9 h-9 flex items-center justify-center rounded-none border transition-colors cursor-pointer text-white ${
                personalizeOpen || charmsBarOpen
                  ? "bg-black/45 border-white"
                  : "bg-transparent border-transparent hover:bg-white/15 hover:border-white/25"
              }`}
            >
              <Palette className="w-[18px] h-[18px] text-white" strokeWidth={1.8} />
            </button>

            {/* Power Menu Button (Windows 8 Sharp White Metro Menu, No Animation) */}
            <div className="relative" ref={powerMenuRef}>
              <button
                type="button"
                aria-label="Power options"
                title="Power"
                onClick={() => {
                  setIsAccountMenuOpen(false);
                  setTileContextMenu(null);
                  setBgContextMenu(null);
                  setIsPowerMenuOpen((prev) => !prev);
                }}
                className={`w-9 h-9 flex items-center justify-center rounded-none border transition-colors cursor-pointer text-white ${
                  isPowerMenuOpen
                    ? "bg-black/45 border-white"
                    : "bg-transparent border-transparent hover:bg-white/15 hover:border-white/25"
                }`}
              >
                <Power className="w-[18px] h-[18px] text-white" strokeWidth={1.8} />
              </button>

              {isPowerMenuOpen && (
                <div
                  role="menu"
                  aria-label="Power menu"
                  data-win8-context-menu="true"
                  style={{
                    backdropFilter: "none",
                    WebkitBackdropFilter: "none",
                    borderRadius: "0px",
                    backgroundColor: "#ffffff",
                  }}
                  className="absolute right-0 top-11 z-40 w-[216px] py-1.5 rounded-none bg-white border border-[#1a1a1a] text-[#111111] shadow-none select-none flex flex-col"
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
                      className="w-full h-[38px] px-4 rounded-none flex items-center gap-3 text-[13.5px] font-normal text-[#111111] text-left bg-transparent border-none cursor-pointer hover:bg-[#d4d4d4] active:bg-[#c2c2c2]"
                    >
                      <Lock className="w-4 h-4 text-[#111111]" />
                      <span>Lock</span>
                    </button>
                  )}
                  {onRestartSystem && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsPowerMenuOpen(false);
                        onClose();
                        onRestartSystem();
                      }}
                      className="w-full h-[38px] px-4 rounded-none flex items-center gap-3 text-[13.5px] font-normal text-[#111111] text-left bg-transparent border-none cursor-pointer hover:bg-[#d4d4d4] active:bg-[#c2c2c2]"
                    >
                      <RotateCcw className="w-4 h-4 text-[#111111]" />
                      <span>Restart</span>
                    </button>
                  )}
                  {onRestartOobe && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsPowerMenuOpen(false);
                        onClose();
                        onRestartOobe();
                      }}
                      className="w-full h-[38px] px-4 rounded-none flex items-center gap-3 text-[13.5px] font-normal text-[#111111] text-left bg-transparent border-none cursor-pointer hover:bg-[#d4d4d4] active:bg-[#c2c2c2]"
                    >
                      <Sparkles className="w-4 h-4 text-[#111111]" />
                      <span>Launch OOBE</span>
                    </button>
                  )}
                  <div className="h-px bg-[#cccccc] my-1.5 mx-4" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsPowerMenuOpen(false);
                      onLaunchRoute("/project-odion");
                      onClose();
                    }}
                    className="w-full h-[38px] px-4 rounded-none flex items-center gap-3 text-[13.5px] font-normal text-[#111111] text-left bg-transparent border-none cursor-pointer hover:bg-[#d4d4d4] active:bg-[#c2c2c2]"
                  >
                    <SettingsIcon className="w-4 h-4 text-[#111111]" />
                    <span>PC settings</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsPowerMenuOpen(false);
                      onClose();
                      if (onOpenDirectCommand) {
                        onOpenDirectCommand();
                      } else {
                        window.dispatchEvent(new CustomEvent("vplay:open-direct-command"));
                      }
                    }}
                    className="w-full h-[38px] px-4 rounded-none flex items-center gap-3 text-[13.5px] font-normal text-[#111111] text-left bg-transparent border-none cursor-pointer hover:bg-[#d4d4d4] active:bg-[#c2c2c2]"
                  >
                    <Terminal className="w-4 h-4 text-[#111111]" />
                    <span>Direct Command</span>
                  </button>
                </div>
              )}
            </div>

            {/* Desktop Exit Button */}
            <button
              type="button"
              aria-label="Return to Desktop"
              title="Show desktop (Esc)"
              onClick={onClose}
              className="w-9 h-9 flex items-center justify-center rounded-none bg-transparent text-white border border-transparent hover:bg-white/15 hover:border-white/25 transition-colors cursor-pointer"
            >
              <Monitor className="w-[18px] h-[18px] text-white" strokeWidth={1.8} />
            </button>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="relative z-10 flex-1 min-h-0 flex flex-col">
          {searchOpen && searchQuery.trim() ? (
            <div className="flex-1 overflow-y-auto px-6 sm:px-14 py-4">
              <div className="text-[18px] font-light text-white mb-4">
                Search results for &ldquo;{searchQuery.trim()}&rdquo;
              </div>

              {matchedSodver && (
                <div className="mb-5">
                  <button
                    type="button"
                    data-win8-tile-id="sodver"
                    onClick={(e) =>
                      triggerFlipLaunch(
                        "search:sodver",
                        {
                          bg: "#1e3a8a",
                          label: "About Sodium",
                          sourceEl: e.currentTarget,
                          tileIdHint: "sodver",
                        },
                        () => {
                          onLaunchRoute("/sodver");
                          onClose();
                        },
                      )
                    }
                    className={`px-4 py-3 bg-[#1e3a8a] border border-white/25 hover:border-white flex items-center gap-3.5 rounded-none cursor-pointer transition-all text-white ${
                      launchingKey === "search:sodver" ? "opacity-0" : ""
                    }`}
                  >
                    <img
                      src="/assets/aistudio/image_3602759f.png"
                      alt="About Sodium"
                      className="w-8 h-8 object-contain"
                    />
                    <div className="text-left">
                      <div className="text-[14px] font-medium text-white">
                        About Sodium (sodver)
                      </div>
                      <div className="text-[11px] text-white/80">System build information</div>
                    </div>
                  </button>
                </div>
              )}

              {filteredSearchApps.length > 0 && (
                <div className="mb-6">
                  <div className="text-[13px] uppercase tracking-wider text-white/85 mb-2.5">
                    Apps
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {filteredSearchApps.map((app) => {
                      const flipKey = `search:${app.id}`;
                      const isLaunching = launchingKey === flipKey;
                      const solidBg = METRO_TILE_COLORS[app.id] ?? "#0072c6";
                      return (
                        <button
                          key={app.id}
                          type="button"
                          data-win8-search-id={app.id}
                          onClick={(e) => launchAppWithFlip(app, flipKey, e.currentTarget)}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setTileContextMenu({ x: e.clientX, y: e.clientY, tileId: app.id });
                          }}
                          style={{ backgroundColor: solidBg }}
                          className={`w-[128px] h-[128px] relative overflow-hidden rounded-none border border-white/15 hover:border-white p-2 flex flex-col items-center justify-center cursor-pointer text-white transition-opacity duration-75 ${
                            isLaunching ? "opacity-0" : ""
                          }`}
                        >
                          {renderStartMenuIcon(app, "medium")}
                          <span className="absolute left-2.5 bottom-1.5 right-2.5 text-[12px] text-white truncate text-left">
                            {app.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {matchedChannels.length > 0 && (
                <div>
                  <div className="text-[13px] uppercase tracking-wider text-white/85 mb-2.5">
                    Live TV Channels
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {matchedChannels.map((ch) => {
                      const flipKey = `channel:${ch.id}`;
                      const isLaunching = launchingKey === flipKey;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          data-win8-tile-id={`channel-${ch.id}`}
                          onClick={(e) =>
                            triggerFlipLaunch(
                              flipKey,
                              {
                                bg: "#d24726",
                                label: ch.name,
                                channel: ch,
                                sourceEl: e.currentTarget,
                                tileIdHint: `channel-${ch.id}`,
                              },
                              () => {
                                onSelectChannel(ch);
                                onLaunchRoute(`/live-tv?channel=${ch.slug}`);
                                onClose();
                              },
                            )
                          }
                          className={`w-[180px] h-[96px] bg-[#d24726] border border-white/20 hover:border-white p-3 flex items-center gap-3 rounded-none cursor-pointer text-left text-white overflow-hidden transition-opacity duration-75 ${
                            isLaunching ? "opacity-0" : ""
                          }`}
                        >
                          {ch.logo ? (
                            <img
                              src={ch.logo}
                              alt={ch.name}
                              className="w-9 h-9 object-contain bg-white/90 p-1 shrink-0"
                            />
                          ) : (
                            <Tv className="w-8 h-8 text-white shrink-0" />
                          )}
                          <div className="min-w-0">
                            <div className="text-[13px] font-medium text-white truncate">
                              {ch.name}
                            </div>
                            <div className="text-[11px] text-white/85 truncate">
                              {ch.category || "Live TV"}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {filteredSearchApps.length === 0 &&
                matchedChannels.length === 0 &&
                !matchedSodver && (
                  <div className="py-12 text-[16px] font-light text-white">
                    No apps or channels match &ldquo;{searchQuery.trim()}&rdquo;.
                  </div>
                )}
            </div>
          ) : viewMode === "all-apps" ? (
            <div className="flex-1 overflow-y-auto overflow-x-auto px-4 sm:px-14 pt-2 pb-16">
              <div className="columns-1 sm:columns-2 md:columns-3 lg:columns-4 gap-8 space-y-6">
                {groupedAllApps.map((group) => (
                  <div key={group.letter} className="break-inside-avoid space-y-2">
                    <div className="text-[22px] font-light text-white border-b border-white/20 pb-1">
                      {group.letter}
                    </div>
                    <div className="space-y-1">
                      {group.apps.map((app) => {
                        const flipKey = `all:${app.id}`;
                        const isLaunching = launchingKey === flipKey;
                        const solidBg = METRO_TILE_COLORS[app.id] ?? "#0072c6";
                        return (
                          <button
                            key={app.id}
                            type="button"
                            onClick={(e) => {
                              const iconTileEl =
                                e.currentTarget.querySelector<HTMLElement>(
                                  "[data-win8-allapp-id]",
                                ) ?? e.currentTarget;
                              launchAppWithFlip(app, flipKey, iconTileEl);
                            }}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setTileContextMenu({ x: e.clientX, y: e.clientY, tileId: app.id });
                            }}
                            className="w-full px-2 py-1.5 flex items-center gap-3 hover:bg-white/15 active:bg-white/20 transition-colors cursor-pointer text-left border-none rounded-none bg-transparent text-white"
                          >
                            <div
                              data-win8-allapp-id={app.id}
                              style={{ backgroundColor: solidBg }}
                              className={`w-9 h-9 shrink-0 flex items-center justify-center border border-white/25 transition-opacity duration-75 ${
                                isLaunching ? "opacity-0" : ""
                              }`}
                            >
                              {renderStartMenuIcon(app, "small")}
                            </div>
                            <span className="text-[14px] font-normal text-white truncate">
                              {app.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            /* Unified Dense Metro Grid supporting Resize (S/M/W/L) & Drag-and-Drop Rearrange */
            <div className="flex-1 overflow-y-auto overflow-x-auto px-4 sm:px-14 pt-2 pb-16">
              <div className="mb-3 text-[20px] font-light text-white">Home</div>
              <div className="grid grid-cols-[repeat(4,60px)] sm:grid-cols-[repeat(8,60px)] md:grid-cols-[repeat(12,60px)] lg:grid-cols-[repeat(16,60px)] auto-rows-[60px] grid-flow-dense gap-2 w-max pb-4">
                {tiles.map((tile) => renderTileCard(tile))}
              </div>
            </div>
          )}
        </div>

        {/* Bottom-left Windows 8.1 Apps Toggle Arrow */}
        {(!searchOpen || !searchQuery.trim()) && (
          <div className="relative z-20 px-6 sm:px-14 pb-6 pt-2 flex items-center justify-between shrink-0">
            <button
              type="button"
              id="btn-win8-all-apps"
              onClick={() => setViewMode((prev) => (prev === "tiles" ? "all-apps" : "tiles"))}
              aria-label={viewMode === "tiles" ? "View all apps" : "Back to Start tiles"}
              title={viewMode === "tiles" ? "All apps" : "Start tiles"}
              className="w-9 h-9 rounded-full border-2 border-white hover:bg-white/15 active:scale-95 flex items-center justify-center transition-all cursor-pointer bg-transparent text-white"
            >
              {viewMode === "tiles" ? (
                <ArrowDown className="w-4 h-4 text-white" strokeWidth={2.2} />
              ) : (
                <ArrowUp className="w-4 h-4 text-white" strokeWidth={2.2} />
              )}
            </button>

            <div className="text-[11.5px] text-white/85 hidden sm:block">
              Drag tiles to rearrange · Right-click to resize · Move cursor to right edge for Charms
            </div>
          </div>
        )}

        {/* Right-edge invisible hotspot to summon Windows 8 Charms Bar */}
        <div
          aria-hidden="true"
          onMouseEnter={() => {
            if (!personalizeOpen) setCharmsBarOpen(true);
          }}
          className="absolute right-0 top-16 bottom-16 w-3 z-30"
        />

        {/* Windows 8 Charms Bar Strip */}
        <AnimatePresence>
          {charmsBarOpen && !personalizeOpen && (
            <motion.div
              key="win8-charms-bar"
              onMouseLeave={() => setCharmsBarOpen(false)}
              initial={reduceAllMotion ? false : { x: 80, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              {...(reduceAllMotion ? {} : { exit: { x: 80, opacity: 0 } })}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="absolute right-0 inset-y-0 w-[86px] z-40 bg-[#111111] border-l border-white/15 flex flex-col items-center justify-center gap-4 py-6 text-white"
            >
              <button
                type="button"
                onClick={() => {
                  setCharmsBarOpen(false);
                  setSearchOpen(true);
                }}
                className="w-full py-2.5 flex flex-col items-center gap-1 hover:bg-white/10 cursor-pointer border-none bg-transparent text-white"
              >
                <Search className="w-5 h-5 text-white" strokeWidth={1.7} />
                <span className="text-[11px] text-white">Search</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCharmsBarOpen(false);
                  setViewMode((prev) => (prev === "tiles" ? "all-apps" : "tiles"));
                }}
                className="w-full py-2.5 flex flex-col items-center gap-1 hover:bg-white/10 cursor-pointer border-none bg-transparent text-white"
              >
                <LayoutGrid className="w-5 h-5 text-white" strokeWidth={1.7} />
                <span className="text-[11px] text-white">Apps</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCharmsBarOpen(false);
                  onClose();
                }}
                className="w-full py-2.5 flex flex-col items-center gap-1 hover:bg-white/10 cursor-pointer border-none bg-transparent text-white"
              >
                <Monitor className="w-5 h-5 text-white" strokeWidth={1.7} />
                <span className="text-[11px] text-white">Desktop</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCharmsBarOpen(false);
                  setCustomizeMode((prev) => !prev);
                }}
                className="w-full py-2.5 flex flex-col items-center gap-1 hover:bg-white/10 cursor-pointer border-none bg-transparent text-white"
              >
                <SlidersHorizontal className="w-5 h-5 text-white" strokeWidth={1.7} />
                <span className="text-[11px] text-white">Customize</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCharmsBarOpen(false);
                  setPersonalizeOpen(true);
                }}
                className="w-full py-2.5 flex flex-col items-center gap-1 hover:bg-white/10 cursor-pointer border-none bg-transparent text-white"
              >
                <SettingsIcon className="w-5 h-5 text-white" strokeWidth={1.7} />
                <span className="text-[11px] text-white">Settings</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Windows 8 Settings Charmbar Sidebar -> Personalize */}
        <AnimatePresence>
          {personalizeOpen && (
            <>
              <div
                onClick={() => setPersonalizeOpen(false)}
                className="absolute inset-0 z-40 bg-black/25"
              />
              <motion.aside
                key="win8-personalize-charmbar"
                aria-label="Personalize Start screen"
                initial={reduceAllMotion ? false : { x: 360 }}
                animate={{ x: 0 }}
                {...(reduceAllMotion ? {} : { exit: { x: 360 } })}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="absolute right-0 inset-y-0 z-50 w-[340px] max-w-[92vw] bg-[#141416] border-l border-white/20 p-6 flex flex-col gap-6 overflow-y-auto text-white"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      aria-label="Close Personalize"
                      onClick={() => setPersonalizeOpen(false)}
                      className="w-8 h-8 rounded-full border border-white/60 hover:bg-white/15 flex items-center justify-center cursor-pointer bg-transparent text-white"
                    >
                      <ArrowLeft className="w-4 h-4 text-white" />
                    </button>
                    <h2 className="text-[24px] font-light tracking-tight text-white">
                      Personalize
                    </h2>
                  </div>
                  <button
                    type="button"
                    aria-label="Close sidebar"
                    onClick={() => setPersonalizeOpen(false)}
                    className="w-8 h-8 flex items-center justify-center hover:bg-white/15 cursor-pointer bg-transparent border-none text-white"
                  >
                    <X className="w-4 h-4 text-white" />
                  </button>
                </div>

                {/* Background Pattern Picker */}
                <div>
                  <div className="text-[13px] font-medium text-white mb-2.5">
                    Background pattern
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {WIN8_PATTERNS.map((p) => {
                      const active = personalize.pattern === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => updatePersonalize({ pattern: p.id })}
                          style={{ backgroundColor: personalize.backgroundColor }}
                          className={`relative h-[62px] overflow-hidden border transition-all cursor-pointer rounded-none text-left p-1.5 flex items-end ${
                            active
                              ? "border-2 border-white ring-1 ring-white"
                              : "border-white/25 hover:border-white/80"
                          }`}
                        >
                          <Win8PatternBackdrop pattern={p.id} compact />
                          <span className="relative z-10 text-[11px] font-normal text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.65)]">
                            {p.label}
                          </span>
                          {active && (
                            <span className="absolute top-1 right-1 z-10 w-4 h-4 bg-white/25 flex items-center justify-center">
                              <Check className="w-3 h-3 text-white" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Background Color Picker */}
                <div>
                  <div className="text-[13px] font-medium text-white mb-2.5">Background color</div>
                  <div className="grid grid-cols-6 gap-2">
                    {WIN8_BG_COLORS.map((swatch) => {
                      const active =
                        personalize.backgroundColor.toLowerCase() === swatch.hex.toLowerCase();
                      return (
                        <button
                          key={swatch.id}
                          type="button"
                          title={swatch.label}
                          aria-label={swatch.label}
                          onClick={() => updatePersonalize({ backgroundColor: swatch.hex })}
                          style={{ backgroundColor: swatch.hex }}
                          className={`h-9 w-full rounded-none border cursor-pointer flex items-center justify-center transition-transform hover:scale-105 ${
                            active ? "border-2 border-white" : "border-white/25"
                          }`}
                        >
                          {active && <Check className="w-4 h-4 text-white" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Tile Customization Actions */}
                <div className="pt-2 border-t border-white/15 space-y-2.5">
                  <div className="text-[13px] font-medium text-white">Start tiles</div>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomizeMode((prev) => !prev);
                      setPersonalizeOpen(false);
                    }}
                    className="w-full px-3 py-2.5 text-[13px] bg-white/10 hover:bg-white/20 border border-white/25 text-white text-left flex items-center justify-between cursor-pointer rounded-none"
                  >
                    <span>
                      {customizeMode ? "Finish customizing tiles" : "Resize & move tiles"}
                    </span>
                    <SlidersHorizontal className="w-4 h-4 text-white" />
                  </button>
                  <button
                    type="button"
                    onClick={handleResetTiles}
                    className="w-full px-3 py-2.5 text-[13px] bg-white/10 hover:bg-white/20 border border-white/25 text-white text-left flex items-center justify-between cursor-pointer rounded-none"
                  >
                    <span>Reset tile layout</span>
                    <RotateCcw className="w-4 h-4 text-white" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPersonalizeOpen(false);
                      onLaunchRoute("/project-odion");
                      onClose();
                    }}
                    className="w-full px-3 py-2.5 text-[13px] bg-transparent hover:bg-white/10 border border-white/20 text-white text-left flex items-center justify-between cursor-pointer rounded-none"
                  >
                    <span>Change PC settings</span>
                    <SettingsIcon className="w-4 h-4 text-white" />
                  </button>
                </div>
              </motion.aside>
            </>
          )}
        </AnimatePresence>
      </motion.div>

      {tileContextMenu && (
        <WindowsContextMenu
          key={`win8-tile-ctx-${tileContextMenu.tileId}-${tileContextMenu.x}-${tileContextMenu.y}`}
          x={tileContextMenu.x}
          y={tileContextMenu.y}
          ariaLabel="Tile actions"
          win8Metro
          onClose={() => setTileContextMenu(null)}
          items={tileContextItems}
        />
      )}

      {bgContextMenu && (
        <WindowsContextMenu
          key={`win8-bg-ctx-${bgContextMenu.x}-${bgContextMenu.y}`}
          x={bgContextMenu.x}
          y={bgContextMenu.y}
          ariaLabel="Start screen actions"
          win8Metro
          onClose={() => setBgContextMenu(null)}
          items={bgContextItems}
        />
      )}

      {typeof document !== "undefined" &&
        launchTransition &&
        createPortal(
          <div
            aria-hidden="true"
            style={{ perspective: "1400px" }}
            className="fixed inset-0 z-[99999] pointer-events-none overflow-hidden"
          >
            <motion.div
              key={launchTransition.flipKey}
              initial={{
                left: launchTransition.rect.left,
                top: launchTransition.rect.top,
                width: launchTransition.rect.width,
                height: launchTransition.rect.height,
                rotateY: 0,
              }}
              animate={{
                left: 0,
                top: 0,
                width: "100vw",
                height: "100vh",
                rotateY: 180,
              }}
              transition={{
                duration: 0.4,
                ease: [0.22, 1, 0.36, 1],
              }}
              style={{
                position: "fixed",
                transformStyle: "preserve-3d",
              }}
            >
              {/* Front Face (Tile face as it lifts off Start Screen) */}
              <div
                style={{
                  backfaceVisibility: "hidden",
                  WebkitBackfaceVisibility: "hidden",
                  backgroundColor: launchTransition.bg,
                }}
                className="absolute inset-0 border border-white flex flex-col items-center justify-center overflow-hidden"
              >
                {launchTransition.isDesktop ? (
                  <Monitor className="w-10 h-10 text-white" />
                ) : launchTransition.channel ? (
                  launchTransition.channel.logo ? (
                    <img
                      src={launchTransition.channel.logo}
                      alt={launchTransition.channel.name}
                      className="w-12 h-12 object-contain bg-white/95 p-1.5"
                    />
                  ) : (
                    <Tv className="w-10 h-10 text-white" />
                  )
                ) : launchTransition.app ? (
                  renderStartMenuIcon(launchTransition.app, "medium")
                ) : (
                  <Monitor className="w-10 h-10 text-white" />
                )}
              </div>

              {/* Back Face (Full-viewport Windows 8 Metro App Splash Screen) */}
              <div
                style={{
                  backfaceVisibility: "hidden",
                  WebkitBackfaceVisibility: "hidden",
                  transform: "rotateY(180deg)",
                  backgroundColor: launchTransition.bg,
                }}
                className="absolute inset-0 flex flex-col items-center justify-center gap-5 overflow-hidden"
              >
                <div className="flex items-center justify-center">
                  {launchTransition.isDesktop ? (
                    <Monitor className="w-24 h-24 text-white" strokeWidth={1.4} />
                  ) : launchTransition.channel ? (
                    launchTransition.channel.logo ? (
                      <img
                        src={launchTransition.channel.logo}
                        alt={launchTransition.channel.name}
                        className="w-24 h-24 object-contain bg-white/95 p-2.5"
                      />
                    ) : (
                      <Tv className="w-24 h-24 text-white" strokeWidth={1.4} />
                    )
                  ) : launchTransition.app ? (
                    <div className="w-24 h-24 flex items-center justify-center [&_img]:!w-full [&_img]:!h-full [&_svg]:!w-full [&_svg]:!h-full [&_.fluent-3d-icon]:!w-full [&_.fluent-3d-icon]:!h-full">
                      {launchTransition.app.renderIcon("w-24 h-24")}
                    </div>
                  ) : (
                    <Monitor className="w-24 h-24 text-white" strokeWidth={1.4} />
                  )}
                </div>
                <div className="text-[28px] sm:text-[34px] font-light tracking-[-0.01em] text-white px-6 text-center truncate max-w-[90vw]">
                  {launchTransition.label}
                </div>
              </div>
            </motion.div>
          </div>,
          document.body,
        )}
    </>
  );
};
