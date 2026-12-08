import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Activity,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Cloud,
  CloudRain,
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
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
  ShoppingBag,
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
import { resolveDesktopWallpaper, useSettings } from "../hooks/useSettings";
import { isAppUninstalled, useUninstalledAppIds } from "../services/appInstallStore";
import {
  DEFAULT_GALLERY_ITEMS,
  galleryDB,
  type GalleryMediaItem,
} from "../services/galleryStorage";
import {
  DEFAULT_WIN8_PERSONALIZE_STATE,
  WIN8_BG_COLORS,
  WIN8_PATTERNS,
  WIN8_PERSONALIZE_STORAGE_KEY,
  WIN8_TILES_RESET_EVENT,
  WIN8_TILES_STORAGE_KEY,
  isTileLiveModeEnabled,
  resetWin8TileLayoutStorage,
  setAllTilesLiveMode,
  toggleTileLiveMode,
  updateWin8PersonalizeState,
  useWin8PersonalizeState,
  type Win8PatternId,
} from "../services/win8PersonalizeStore";
import { pinActions, isRoutePinnedToTaskbar, usePinState } from "../services/pinStore";
import type { Channel } from "../types";
import { setSodiumDragData } from "../utils/sodiumDragData";
import {
  FLIP_LAUNCH_DURATION_MS,
  MetroFlipLaunchOverlay,
  TILE_BLOCK_COLOR_PRESETS,
  getMetroTileColor,
  markStartScreenFlipHandled,
  setCustomTileColor,
  useCustomTileColors,
  type LaunchTransitionState,
} from "./MetroFlipLaunchOverlay";
import { WindowsContextMenu, type WindowsContextMenuItem } from "./WindowsContextMenu";
import { FluentAdaptiveIcon } from "./FluentRegularIcons";
import { searchViveFeatures } from "../utils/viveFeatures";
import { showAppToast } from "../utils/toast";
import type { StartMenuAppItem } from "./WindowsStartMenu";

export { WIN8_PERSONALIZE_STORAGE_KEY, WIN8_TILES_STORAGE_KEY };
export type { Win8PatternId };

export type Win8TileSize = "small" | "medium" | "wide" | "large";

export interface Win8TileConfig {
  id: string;
  size: Win8TileSize;
  group?: 1 | 2;
}

interface LatestNoteSummary {
  title: string;
  snippet: string;
  count: number;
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

const DESKTOP_TILE_ID = "tile-desktop";

export const DEFAULT_TILE_LAYOUT: Win8TileConfig[] = [
  // Group 1 (12x6 Windows 8.1 primary block matching reference screenshot)
  { id: "app-notes", size: "wide", group: 1 },
  { id: "app-home", size: "wide", group: 1 },
  { id: "app-files-new", size: "medium", group: 1 },
  { id: "app-calculator", size: "small", group: 1 },
  { id: "app-html-writer", size: "small", group: 1 },
  { id: "app-notepad", size: "small", group: 1 },
  { id: "app-draws", size: "small", group: 1 },
  { id: "app-clock", size: "wide", group: 1 },
  { id: "app-weather", size: "large", group: 1 },
  { id: "app-photos", size: "medium", group: 1 },
  { id: "app-file-explorer", size: "medium", group: 1 },
  { id: "app-store", size: "wide", group: 1 },
  { id: "app-screenbox", size: "small", group: 1 },
  { id: "app-craftmine", size: "small", group: 1 },
  { id: "app-feedback", size: "medium", group: 1 },
  { id: "app-watch", size: "small", group: 1 },
  { id: "app-camera", size: "small", group: 1 },

  // Group 2 (secondary horizontal group)
  { id: "app-feed", size: "wide", group: 2 },
  { id: DESKTOP_TILE_ID, size: "wide", group: 2 },
  { id: "app-project-odion", size: "medium", group: 2 },
  { id: "app-direct-command", size: "medium", group: 2 },
  { id: "app-task-manager", size: "wide", group: 2 },
  { id: "app-winui3", size: "wide", group: 2 },
  { id: "app-sodver", size: "medium", group: 2 },
  { id: "app-photopea", size: "medium", group: 2 },
  { id: "app-text-detector", size: "medium", group: 2 },
  { id: "app-discord", size: "medium", group: 2 },
  { id: "app-insider", size: "medium", group: 2 },
  { id: "app-sandbox", size: "wide", group: 2 },
  { id: "app-spotify", size: "medium", group: 2 },
  { id: "app-google-workspace", size: "medium", group: 2 },
  { id: "app-eaglercraft", size: "small", group: 2 },
  { id: "app-what-beats-rock", size: "small", group: 2 },
  { id: "app-infinite-crafts", size: "small", group: 2 },
  { id: "app-design-next-iphone", size: "small", group: 2 },
  { id: "app-yt-quicksaves", size: "medium", group: 2 },
  { id: "app-element", size: "wide", group: 2 },
  { id: "app-control-panel", size: "medium", group: 2 },
  { id: "app-cleanup-recovery", size: "medium", group: 2 },
  { id: "app-registry-editor", size: "small", group: 2 },
  { id: "app-local-security-policy", size: "small", group: 2 },
  { id: "app-calculator-win32", size: "small", group: 2 },
  { id: "app-sodver-win32", size: "small", group: 2 },
  { id: "app-cleanup-recovery-win32", size: "small", group: 2 },
  { id: "app-win32", size: "medium", group: 2 },
  { id: "app-notepad-win32", size: "small", group: 2 },
  { id: "app-direct-command-win32", size: "small", group: 2 },
  { id: "app-watch-win32", size: "small", group: 2 },
  { id: "app-feedback-win32", size: "small", group: 2 },
  { id: "app-settings-uwp", size: "medium", group: 2 },
];

const DEFAULT_GROUP_BY_ID = new Map<string, 1 | 2>(
  DEFAULT_TILE_LAYOUT.map((item) => [item.id, item.group ?? 2]),
);

const TILE_SIZE_CYCLE: Win8TileSize[] = ["small", "medium", "wide", "large"];

const TILE_SIZE_LABELS: Record<Win8TileSize, string> = {
  small: "S",
  medium: "M",
  wide: "W",
  large: "L",
};

export const LIVE_TILE_SCHEDULES: Record<string, { initialDelayMs: number; intervalMs: number }> = {
  "app-photos": { initialDelayMs: 2400, intervalMs: 6100 },
  "app-weather": { initialDelayMs: 3700, intervalMs: 7300 },
  "app-notes": { initialDelayMs: 4600, intervalMs: 6700 },
  "app-feed": { initialDelayMs: 5800, intervalMs: 7900 },
  "app-task-manager": { initialDelayMs: 6900, intervalMs: 5300 },
  "app-store": { initialDelayMs: 8100, intervalMs: 8300 },
  "app-clock": { initialDelayMs: 9200, intervalMs: 8900 },
  "app-watch": { initialDelayMs: 10300, intervalMs: 7100 },
  "app-home": { initialDelayMs: 11400, intervalMs: 9700 },
  "app-sodver": { initialDelayMs: 12600, intervalMs: 10100 },
};

function isValidTileSize(val: unknown): val is Win8TileSize {
  return val === "small" || val === "medium" || val === "wide" || val === "large";
}

function loadLatestNoteSummary(): LatestNoteSummary {
  if (typeof window === "undefined") {
    return {
      title: "Sodium Notes",
      snippet: "Capture ideas, checklists & pinned notes",
      count: 0,
    };
  }
  try {
    const raw = localStorage.getItem("vone_notes_multi_v1");
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const sorted = [...parsed]
          .filter((n): n is { title?: unknown; content?: unknown; updatedAt?: unknown } =>
            Boolean(n && typeof n === "object"),
          )
          .sort(
            (a, b) =>
              (typeof b.updatedAt === "number" ? b.updatedAt : 0) -
              (typeof a.updatedAt === "number" ? a.updatedAt : 0),
          );
        const top = sorted[0];
        if (top) {
          const rawTitle = typeof top.title === "string" ? top.title.trim() : "";
          const rawContent = typeof top.content === "string" ? top.content : "";
          const plain = rawContent
            .replace(/<[^>]+>/g, " ")
            .replace(/&nbsp;/g, " ")
            .replace(/\s+/g, " ")
            .trim();
          return {
            title: rawTitle || "Untitled note",
            snippet: plain || "Quick thoughts & rich text notes",
            count: sorted.length,
          };
        }
      }
    }
  } catch {}
  return {
    title: "Sodium Notes",
    snippet: "Capture ideas, checklists & pinned notes",
    count: 3,
  };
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
      const groupRaw = (item as { group?: unknown }).group;
      const group: 1 | 2 =
        groupRaw === 1 || groupRaw === 2
          ? groupRaw
          : typeof id === "string"
            ? (DEFAULT_GROUP_BY_ID.get(id) ?? 2)
            : 2;
      if (typeof id === "string" && !seen.has(id) && isValidTileSize(size)) {
        seen.add(id);
        clean.push({ id, size, group });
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
      result.push({
        id: item.id,
        size: item.size,
        group: item.group ?? DEFAULT_GROUP_BY_ID.get(item.id) ?? 2,
      });
    }
  }

  for (const def of DEFAULT_TILE_LAYOUT) {
    if (validIds.has(def.id) && !seen.has(def.id)) {
      seen.add(def.id);
      result.push({ id: def.id, size: def.size, group: def.group ?? 2 });
    }
  }

  for (const app of pinnedApps) {
    if (!seen.has(app.id)) {
      seen.add(app.id);
      result.push({
        id: app.id,
        size: defaultSizeById.get(app.id) ?? "medium",
        group: DEFAULT_GROUP_BY_ID.get(app.id) ?? 2,
      });
    }
  }

  return result;
}

function getWeatherGlyph(condition?: "cloudy" | "sunny" | "rain", isDay?: boolean) {
  if (condition === "rain") {
    return <CloudRain className="w-9 h-9 text-white shrink-0" strokeWidth={1.6} />;
  }
  if (condition === "sunny") {
    return isDay === false ? (
      <Moon className="w-9 h-9 text-white shrink-0" strokeWidth={1.5} />
    ) : (
      <Sun className="w-9 h-9 text-white shrink-0" strokeWidth={1.6} />
    );
  }
  return isDay === false ? (
    <Moon className="w-9 h-9 text-white shrink-0" strokeWidth={1.5} />
  ) : (
    <Cloud className="w-9 h-9 text-white shrink-0" strokeWidth={1.6} />
  );
}

interface MetroLiveSwapProps {
  swapKey: string | number;
  reduceAllMotion: boolean;
  className?: string;
  children: React.ReactNode;
}

const MetroLiveSwap: React.FC<MetroLiveSwapProps> = ({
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
        transition={reduceAllMotion ? { duration: 0 } : { duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className={`absolute inset-0 w-full h-full min-w-0 min-h-0 overflow-hidden ${className}`}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  </div>
);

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
  const { settings, updateSetting } = useSettings();
  const uninstalledAppIds = useUninstalledAppIds();
  const customTileColors = useCustomTileColors();

  const [viewMode, setViewMode] = useState<"tiles" | "all-apps">("tiles");
  const [hasSwitchedView, setHasSwitchedView] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isPowerMenuOpen, setIsPowerMenuOpen] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [launchingKey, setLaunchingKey] = useState<string | null>(null);
  const [launchTransition, setLaunchTransition] = useState<LaunchTransitionState | null>(null);
  const [customizeMode, setCustomizeMode] = useState(false);
  const [charmsBarOpen, setCharmsBarOpen] = useState(false);
  const [personalizeOpen, setPersonalizeOpen] = useState(false);
  const [editingColorTileId, setEditingColorTileId] = useState<string | null>(null);

  const personalize = useWin8PersonalizeState();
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
  const [liveTicks, setLiveTicks] = useState<Record<string, number>>({});
  const [noteSummary, setNoteSummary] = useState<LatestNoteSummary>(loadLatestNoteSummary);
  const [galleryItems, setGalleryItems] = useState<GalleryMediaItem[]>(DEFAULT_GALLERY_ITEMS);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const launchTimerRef = useRef<number | null>(null);

  const { data: weather } = useCityWeather("hanoi");
  const desktopWallpaperUrl = resolveDesktopWallpaper(settings).image;

  const changeViewMode = (
    next: "tiles" | "all-apps" | ((prev: "tiles" | "all-apps") => "tiles" | "all-apps"),
  ) => {
    setHasSwitchedView(true);
    setViewMode(next);
  };

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const timeoutIds: number[] = [];
    const intervalIds: number[] = [];

    for (const [tileId, schedule] of Object.entries(LIVE_TILE_SCHEDULES)) {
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
    const syncNotes = () => setNoteSummary(loadLatestNoteSummary());
    window.addEventListener("storage", syncNotes);
    return () => window.removeEventListener("storage", syncNotes);
  }, []);

  useEffect(() => {
    const onTilesReset = () => setSavedTileLayout(null);
    window.addEventListener(WIN8_TILES_RESET_EVENT, onTilesReset);
    return () => window.removeEventListener(WIN8_TILES_RESET_EVENT, onTilesReset);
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
        if (editingColorTileId) {
          e.stopPropagation();
          setEditingColorTileId(null);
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
          changeViewMode("tiles");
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
    editingColorTileId,
    isAccountMenuOpen,
    isPowerMenuOpen,
    personalizeOpen,
    searchOpen,
    searchQuery,
    tileContextMenu,
    viewMode,
  ]);

  const updatePersonalize = (patch: Partial<typeof DEFAULT_WIN8_PERSONALIZE_STATE>) => {
    updateWin8PersonalizeState(patch);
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

  const groupedTileSections = useMemo(() => {
    const g1 = tiles.filter((t) => (t.group ?? 2) === 1);
    const g2 = tiles.filter((t) => (t.group ?? 2) === 2);
    return { g1, g2 };
  }, [tiles]);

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
    const targetTile = current[toIdx];
    const [moved] = current.splice(fromIdx, 1);
    if (!moved) return;
    const relocated: Win8TileConfig = targetTile?.group
      ? { ...moved, group: targetTile.group }
      : moved;
    current.splice(toIdx, 0, relocated);
    commitTileLayout(current);
  };

  const handleNudgeTile = (tileId: string, delta: -1 | 1) => {
    const current = [...tiles];
    const idx = current.findIndex((t) => t.id === tileId);
    if (idx === -1) return;
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= current.length) return;
    const targetTile = current[targetIdx];
    const [moved] = current.splice(idx, 1);
    if (!moved) return;
    const relocated: Win8TileConfig = targetTile?.group
      ? { ...moved, group: targetTile.group }
      : moved;
    current.splice(targetIdx, 0, relocated);
    commitTileLayout(current);
  };

  const handleResetTiles = () => {
    setSavedTileLayout(null);
    resetWin8TileLayoutStorage();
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

  const matchedViveFeatures = useMemo(() => searchViveFeatures(searchQuery), [searchQuery]);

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
      isDesktop?: boolean | undefined;
      channel?: Channel | undefined;
      sourceEl?: HTMLElement | null | undefined;
      tileIdHint?: string | undefined;
    },
    action: () => void,
  ) => {
    if (launchingKey) return;
    if (reduceAllMotion) {
      markStartScreenFlipHandled();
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
      markStartScreenFlipHandled();
      action();
    }, FLIP_LAUNCH_DURATION_MS);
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
        bg: getMetroTileColor(tileId, customTileColors),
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
        bg: getMetroTileColor(app.id, customTileColors),
        label: app.label,
        app,
        sourceEl,
        tileIdHint: app.id,
      },
      () => onLaunchApp(app),
    );
  };

  const getLiveTick = (tileId: string) => liveTicks[tileId] ?? 0;
  const clockTick = getLiveTick("app-clock");
  const weatherTick = getLiveTick("app-weather");
  const feedTick = getLiveTick("app-feed");
  const photosTick = getLiveTick("app-photos");
  const storeTick = getLiveTick("app-store");
  const taskMgrTick = getLiveTick("app-task-manager");
  const notesTick = getLiveTick("app-notes");
  const watchTick = getLiveTick("app-watch");
  const homeTick = getLiveTick("app-home");
  const sodverTick = getLiveTick("app-sodver");

  const featuredNews = NEWS_DATA.slice(0, 3);
  const feedHeroArticle = featuredNews[feedTick % featuredNews.length] ?? NEWS_DATA[0];
  const homeHeroArticle = featuredNews[homeTick % featuredNews.length] ?? NEWS_DATA[0];
  const photoGalleryItems = useMemo(
    () => galleryItems.filter((item) => item.type === "image" || Boolean(item.thumbnailUrl)),
    [galleryItems],
  );
  const latestPhoto =
    photoGalleryItems.length > 0
      ? photoGalleryItems[photosTick % photoGalleryItems.length]
      : undefined;
  const latestPhotoSrc = latestPhoto
    ? latestPhoto.type === "image"
      ? latestPhoto.url
      : (latestPhoto.thumbnailUrl ?? latestPhoto.url)
    : undefined;
  const uninstalledAppsOnStart = allApps.filter((a) => isAppUninstalled(a.id, uninstalledAppIds));
  const storeSpotlightPool = uninstalledAppsOnStart.length > 0 ? uninstalledAppsOnStart : allApps;
  const storeSpotlightApp =
    storeSpotlightPool.length > 0
      ? storeSpotlightPool[storeTick % storeSpotlightPool.length]
      : undefined;
  const liveChannel = channels.length > 0 ? channels[watchTick % channels.length] : undefined;
  const cpuLoadPct = 14 + ((taskMgrTick * 7) % 19);
  const memLoadPct = 38 + ((taskMgrTick * 3) % 9);
  const activeProcessesCount = 42 + ((taskMgrTick * 2) % 7);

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

  const renderTileCard = (tile: Win8TileConfig, staggerIndex = 0) => {
    const app = appById.get(tile.id);
    const isDesktopTile = tile.id === DESKTOP_TILE_ID;
    const label = isDesktopTile
      ? "Desktop"
      : tile.id === "app-home"
        ? "Discover"
        : tile.id === "app-project-odion"
          ? "PC settings"
          : (app?.label ?? tile.id.replace(/^app-/, ""));

    const solidBg = getMetroTileColor(tile.id, customTileColors);
    const isUninstalled = !isDesktopTile && isAppUninstalled(tile.id, uninstalledAppIds);
    const isDragged = draggedTileId === tile.id;
    const isDropTarget = dropTargetTileId === tile.id && draggedTileId !== tile.id;
    const spanClass = getTileSpanClass(tile.size);
    const flipKey = `tile:${tile.id}`;
    const isLaunching = launchingKey === flipKey;
    const tileLive = isTileLiveModeEnabled(tile.id, personalize);
    const dragFeedbackClass = `${isDragged ? "opacity-45 scale-95" : ""} ${
      isDropTarget ? "scale-[1.02] brightness-125" : ""
    }`;

    const wrapWithMetroFlip = (frontNode: React.ReactNode) => (
      <motion.div
        key={tile.id}
        data-win8-tile-id={tile.id}
        data-tile-size={tile.size}
        data-tile-color={solidBg}
        data-tile-group={tile.group ?? 2}
        data-tile-stagger-index={staggerIndex}
        data-live-active={tileLive ? "true" : "false"}
        data-borderless-tile="true"
        initial={reduceAllMotion ? false : { opacity: 0, x: 180 }}
        animate={{ opacity: isLaunching ? 0 : 1, x: 0 }}
        transition={
          reduceAllMotion
            ? { duration: 0 }
            : {
                duration: 0.42,
                delay: Math.min(staggerIndex * 0.022, 0.52),
                ease: [0.16, 1, 0.3, 1],
              }
        }
        className={`${spanClass} ${dragFeedbackClass} relative w-full h-full min-w-0 min-h-0 overflow-hidden border-0 outline-none ${
          isLaunching ? "opacity-0" : ""
        }`}
      >
        {frontNode}
      </motion.div>
    );

    const uninstalledCornerBadge = isUninstalled && !customizeMode && (
      <span
        data-uninstalled-badge="true"
        title="Available in Sodium Store"
        className="absolute top-1.5 right-1.5 z-20 w-4 h-4 bg-black/50 flex items-center justify-center pointer-events-none"
      >
        <Download className="w-2.5 h-2.5 text-white" />
      </span>
    );

    const customizeOverlay = customizeMode && (
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute top-1 right-1 z-30 flex items-center gap-0.5 bg-black/80 px-1 py-0.5"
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
        <button
          type="button"
          title="Change block color"
          aria-label="Change block color"
          onClick={(e) => {
            e.stopPropagation();
            setEditingColorTileId(tile.id);
          }}
          className="w-4 h-4 flex items-center justify-center hover:bg-white/20 text-white bg-transparent border-none cursor-pointer"
        >
          <Palette className="w-2.5 h-2.5" />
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

    const borderlessInteractiveTileClass =
      "group relative w-full h-full min-w-0 min-h-0 overflow-hidden rounded-none border-0 outline-none hover:brightness-110 active:scale-[0.98] transition-[filter,transform] duration-150 cursor-pointer text-left select-none";

    // 1. Desktop Live Wallpaper Preview Tile
    if (isDesktopTile && tileLive) {
      return wrapWithMetroFlip(
        <div
          {...commonTileProps}
          role="button"
          tabIndex={0}
          title="Desktop"
          data-live-tile="desktop"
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
          className={borderlessInteractiveTileClass}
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

    // 2. Clock & Calendar Live Tile (matches Windows 8.1 Calendar/Clock wide tile)
    if (tileLive && tile.id === "app-clock" && tile.size !== "small") {
      const clockPhase = clockTick % 2;
      return wrapWithMetroFlip(
        <div
          {...commonTileProps}
          role="button"
          tabIndex={0}
          title={label}
          data-live-tile="clock"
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
          className={borderlessInteractiveTileClass}
        >
          {customizeOverlay}
          <MetroLiveSwap
            swapKey={`clock-${clockPhase}-${timeString}`}
            reduceAllMotion={reduceAllMotion}
            className="p-3 flex flex-col justify-between"
          >
            {tile.size === "medium" ? (
              <>
                <div className="flex items-start justify-between min-w-0">
                  <div className="min-w-0">
                    <div className="text-[28px] font-light leading-none text-white">
                      {clockPhase === 0 ? dayNumber : timeString}
                    </div>
                    <div className="text-[11px] text-white/90 mt-1 truncate">
                      {clockPhase === 0 ? dayName : `${monthName} ${dayNumber}`}
                    </div>
                  </div>
                  {clockPhase === 0 && (
                    <div className="text-[12px] font-light text-white shrink-0">{timeString}</div>
                  )}
                </div>
                <div className="text-[12px] font-normal text-white truncate">{label}</div>
              </>
            ) : (
              <>
                <div className="flex items-start justify-between gap-3 min-w-0">
                  <div className="min-w-0 flex-1">
                    <div className="text-[12.5px] font-medium text-white truncate">
                      {clockPhase === 0
                        ? `Today in ${monthName}`
                        : `${dayName}, ${monthName} ${dayNumber}`}
                    </div>
                    <div className="text-[11.5px] text-white/90 truncate mt-0.5">{timeString}</div>
                    <div className="text-[11px] text-white/80 truncate mt-0.5">
                      {clockPhase === 0 ? "Focus & alarms ready" : "World clock & timer"}
                    </div>
                  </div>
                  <div className="text-right shrink-0 pr-0.5">
                    <div className="text-[36px] font-light leading-none text-white">
                      {dayNumber}
                    </div>
                    <div className="text-[11.5px] text-white/90 mt-0.5">{dayName}</div>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[12px] text-white min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {renderStartMenuIcon(app, "small")}
                    <span className="truncate">{label}</span>
                  </div>
                  {tile.size === "large" && (
                    <span className="text-[13px] font-light text-white/90 shrink-0">
                      {timeString}
                    </span>
                  )}
                </div>
              </>
            )}
          </MetroLiveSwap>
        </div>,
      );
    }

    // 3. Weather Live Tile (solid color, NO gradient)
    if (tileLive && tile.id === "app-weather" && tile.size !== "small") {
      const weatherPhase = weatherTick % 2;
      return wrapWithMetroFlip(
        <div
          {...commonTileProps}
          role="button"
          tabIndex={0}
          title="Weather"
          data-live-tile="weather"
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
          className={borderlessInteractiveTileClass}
        >
          {customizeOverlay}
          <MetroLiveSwap
            swapKey={`weather-${weatherPhase}-${weather?.temp ?? "28"}`}
            reduceAllMotion={reduceAllMotion}
            className="p-3.5 flex flex-col justify-between"
          >
            {tile.size !== "large" && weatherPhase === 1 ? (
              <>
                <div className="min-w-0 space-y-1">
                  <div className="text-[12px] font-medium text-white truncate">Hanoi Forecast</div>
                  <div className="text-[12px] text-white/90 truncate">
                    Today:{" "}
                    {todayForecast ? `${todayForecast.high}°/${todayForecast.low}°` : "30°/23°"}
                  </div>
                  <div className="text-[11.5px] text-white/85 truncate">
                    Tomorrow:{" "}
                    {tomorrowForecast
                      ? `${tomorrowForecast.high}°/${tomorrowForecast.low}°`
                      : "31°/24°"}
                  </div>
                </div>
                <div className="flex items-center justify-between text-[12px] text-white min-w-0">
                  <span className="truncate">Weather</span>
                  <span className="shrink-0">{weather ? `${weather.temp}°` : "28°"}</span>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-start justify-between gap-2 min-w-0">
                  <div className="min-w-0 flex-1">
                    <div
                      className={`${
                        tile.size === "large"
                          ? "text-[52px]"
                          : tile.size === "wide"
                            ? "text-[38px]"
                            : "text-[30px]"
                      } font-extralight leading-none tracking-tight text-white`}
                    >
                      {weather ? `${weather.temp}°` : "28°"}
                    </div>
                    <div className="text-[15px] font-light text-white mt-1.5 truncate">Hanoi</div>
                    <div className="text-[13px] font-light text-white leading-tight truncate">
                      {weather?.conditionLabel ?? "Partly Cloudy"}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 pt-1 shrink-0">
                    {getWeatherGlyph(weather?.condition, weather?.isDay)}
                  </div>
                </div>

                {tile.size === "large" ? (
                  <div className="space-y-1.5 min-w-0">
                    <div className="text-[11px] leading-tight text-white min-w-0">
                      <div className="font-medium text-white truncate">
                        {weatherPhase === 0 ? "Today" : "This Afternoon"}
                      </div>
                      <div className="truncate">
                        {todayForecast
                          ? `${todayForecast.high}°/${todayForecast.low}° · Rain ${todayForecast.rain}%`
                          : "30°/23° · Mostly Clear"}
                      </div>
                    </div>
                    <div className="text-[11px] leading-tight text-white min-w-0">
                      <div className="font-medium text-white truncate">Tomorrow</div>
                      <div className="truncate">
                        {tomorrowForecast
                          ? `${tomorrowForecast.high}°/${tomorrowForecast.low}° · Rain ${tomorrowForecast.rain}%`
                          : "31°/24° · Partly Cloudy"}
                      </div>
                    </div>
                    <div className="pt-0.5 text-[12px] font-normal text-white truncate">
                      Weather
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between text-[12px] text-white min-w-0">
                    <span className="truncate">Weather</span>
                    <span className="shrink-0">
                      {todayForecast ? `${todayForecast.high}°/${todayForecast.low}°` : "30°/23°"}
                    </span>
                  </div>
                )}
              </>
            )}
          </MetroLiveSwap>
        </div>,
      );
    }

    // 4. Update blogs Live Tile (large = 3 articles, wide/medium = featured cover + headline)
    if (tileLive && tile.id === "app-feed" && tile.size === "large") {
      const feedOffset = featuredNews.length > 0 ? feedTick % featuredNews.length : 0;
      const rotatedNews = [...featuredNews.slice(feedOffset), ...featuredNews.slice(0, feedOffset)];
      return wrapWithMetroFlip(
        <div
          {...commonTileProps}
          style={{
            backgroundColor: solidBg,
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
          }}
          data-live-tile="feed"
          className="relative w-full h-full min-w-0 min-h-0 overflow-hidden rounded-none border-0 outline-none transition-all duration-150 select-none"
        >
          {customizeOverlay}
          <MetroLiveSwap
            swapKey={`feed-lg-${feedOffset}`}
            reduceAllMotion={reduceAllMotion}
            className="p-2.5 flex flex-col justify-between gap-1.5"
          >
            <div className="flex-1 min-h-0 overflow-hidden flex flex-col gap-1.5">
              {rotatedNews.map((article) => {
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
                    className="flex items-start gap-2.5 text-left hover:bg-white/10 p-1 transition-colors border-none bg-transparent cursor-pointer rounded-none min-w-0 shrink-0"
                  >
                    <img
                      src={article.coverImage}
                      alt={cleanTitle}
                      className="w-12 h-11 object-cover shrink-0"
                    />
                    <span className="text-[11.5px] leading-[1.3] text-white font-normal line-clamp-2 min-w-0">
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
              className="flex items-center justify-between text-[12px] text-white bg-transparent border-none cursor-pointer px-1 pt-1 shrink-0"
            >
              <span className="truncate">Update blogs</span>
              <span className="text-[10px] uppercase tracking-wider text-white shrink-0">Live</span>
            </button>
          </MetroLiveSwap>
        </div>,
      );
    }

    if (
      tileLive &&
      tile.id === "app-feed" &&
      (tile.size === "wide" || tile.size === "medium") &&
      feedHeroArticle
    ) {
      return wrapWithMetroFlip(
        <div
          {...commonTileProps}
          role="button"
          tabIndex={0}
          data-live-tile="feed"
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
                onLaunchRoute(`/news/${feedHeroArticle.slug}`);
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
                    onLaunchRoute(`/news/${feedHeroArticle.slug}`);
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
          className={borderlessInteractiveTileClass}
        >
          {customizeOverlay}
          <MetroLiveSwap swapKey={`feed-${feedHeroArticle.id}`} reduceAllMotion={reduceAllMotion}>
            <img
              src={feedHeroArticle.coverImage}
              alt={feedHeroArticle.title.replace(/^#\s*/, "")}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-[#8b183a]/95 px-2.5 py-1.5 flex items-center gap-2">
              {tile.size === "wide" && renderStartMenuIcon(app, "small")}
              <span className="text-[11px] leading-tight text-white line-clamp-2 min-w-0">
                {feedHeroArticle.title.replace(/^#\s*/, "")}
              </span>
            </div>
          </MetroLiveSwap>
        </div>,
      );
    }

    // 5. Photos Live Tile (medium / wide / large shows live gallery photo just like Windows 8.1 reference)
    if (tileLive && tile.id === "app-photos" && tile.size !== "small") {
      return wrapWithMetroFlip(
        <div
          {...commonTileProps}
          role="button"
          tabIndex={0}
          data-live-tile="photos"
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
          className={borderlessInteractiveTileClass}
        >
          {customizeOverlay}
          {uninstalledCornerBadge}
          <MetroLiveSwap
            swapKey={`photos-${latestPhoto?.id ?? photosTick}`}
            reduceAllMotion={reduceAllMotion}
          >
            {latestPhotoSrc ? (
              <img
                src={latestPhotoSrc}
                alt={latestPhoto?.title ?? "Photos"}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                {renderStartMenuIcon(app, tile.size)}
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-black/45 px-2.5 py-1 flex items-center justify-between">
              <span className="text-[12px] text-white truncate">{label}</span>
            </div>
          </MetroLiveSwap>
        </div>,
      );
    }

    // 6. Sodium Store Live Tile
    if (tileLive && tile.id === "app-store" && tile.size !== "small") {
      const availableCount = uninstalledAppsOnStart.length;
      const installedCount = Math.max(0, allApps.length - availableCount);
      return wrapWithMetroFlip(
        <div
          {...commonTileProps}
          role="button"
          tabIndex={0}
          title={label}
          data-live-tile="store"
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
          className={borderlessInteractiveTileClass}
        >
          {customizeOverlay}
          <MetroLiveSwap
            swapKey={`store-${storeSpotlightApp?.id ?? storeTick}`}
            reduceAllMotion={reduceAllMotion}
            className="p-3 flex flex-col justify-between"
          >
            <div className="flex items-start justify-between gap-2.5 min-w-0">
              <div className="min-w-0 flex-1">
                <div className="text-[20px] font-light leading-tight text-white truncate">
                  {availableCount > 0 ? `${availableCount} Apps` : `${installedCount} Installed`}
                </div>
                <div className="text-[11.5px] text-white/90 mt-1 truncate">
                  {storeSpotlightApp
                    ? availableCount > 0
                      ? `Get ${storeSpotlightApp.label}`
                      : `Featured: ${storeSpotlightApp.label}`
                    : "Browse apps & updates"}
                </div>
                {tile.size === "large" && (
                  <div className="mt-3 text-[11px] text-white/85 leading-snug line-clamp-2">
                    {installedCount} installed · {availableCount} ready to install
                  </div>
                )}
              </div>
              {tile.size !== "medium" && (
                <div className="shrink-0">
                  {app ? (
                    renderStartMenuIcon(app, "medium")
                  ) : (
                    <ShoppingBag className="w-9 h-9 text-white" />
                  )}
                </div>
              )}
            </div>
            <div className="flex items-center justify-between text-[12px] text-white min-w-0">
              <span className="truncate">{label}</span>
              <span className="text-[10px] uppercase tracking-wider text-white/85 shrink-0">
                Store
              </span>
            </div>
          </MetroLiveSwap>
        </div>,
      );
    }

    // 7. Task Manager Live Tile
    if (tileLive && tile.id === "app-task-manager" && tile.size !== "small") {
      const bars = [
        Math.max(18, cpuLoadPct),
        Math.max(24, (cpuLoadPct * 2) % 85),
        Math.max(20, memLoadPct),
        Math.max(28, (cpuLoadPct + 25) % 90),
        Math.max(22, (memLoadPct + 14) % 88),
      ];
      return wrapWithMetroFlip(
        <div
          {...commonTileProps}
          role="button"
          tabIndex={0}
          title={label}
          data-live-tile="task-manager"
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
          className={borderlessInteractiveTileClass}
        >
          {customizeOverlay}
          <MetroLiveSwap
            swapKey={`taskmgr-${cpuLoadPct}-${memLoadPct}`}
            reduceAllMotion={reduceAllMotion}
            className="p-3 flex flex-col justify-between"
          >
            <div className="flex items-start justify-between gap-2 min-w-0">
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="text-[26px] font-light leading-none text-white">
                    {cpuLoadPct}%
                  </span>
                  <span className="text-[11px] uppercase tracking-wide text-white/85">CPU</span>
                </div>
                <div className="text-[11.5px] text-white/90 mt-1 truncate">
                  RAM {memLoadPct}% · {activeProcessesCount} tasks
                </div>
              </div>
              {tile.size !== "medium" && (
                <div className="flex items-end gap-1 h-9 pt-1 shrink-0">
                  {bars.map((pct, i) => (
                    <span
                      key={i}
                      style={{ height: `${Math.min(100, Math.max(20, pct))}%` }}
                      className="w-1.5 bg-white/85 inline-block transition-all duration-300"
                    />
                  ))}
                </div>
              )}
            </div>
            <div className="flex items-center justify-between text-[12px] text-white min-w-0">
              <span className="truncate">{label}</span>
              <Activity className="w-3.5 h-3.5 text-white shrink-0" />
            </div>
          </MetroLiveSwap>
        </div>,
      );
    }

    // 8. Notes Live Tile (matches Mail/Notes teal live tile in Windows 8.1 reference)
    if (tileLive && tile.id === "app-notes" && tile.size !== "small") {
      const notesPhase = notesTick % 2;
      return wrapWithMetroFlip(
        <div
          {...commonTileProps}
          role="button"
          tabIndex={0}
          title={label}
          data-live-tile="notes"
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
          className={borderlessInteractiveTileClass}
        >
          {customizeOverlay}
          {uninstalledCornerBadge}
          <MetroLiveSwap
            swapKey={`notes-${notesPhase}-${noteSummary.title}`}
            reduceAllMotion={reduceAllMotion}
            className="p-3 flex flex-col justify-between"
          >
            <div className="flex items-start justify-between gap-2 min-w-0">
              <div className="min-w-0 flex-1 pr-2">
                <div className="text-[17px] font-light text-white leading-snug truncate">
                  {notesPhase === 0 ? noteSummary.title : "Pinned Notes"}
                </div>
                <div className="text-[11.5px] text-white/90 mt-1 line-clamp-2 leading-snug">
                  {notesPhase === 0
                    ? noteSummary.snippet
                    : `${noteSummary.count > 0 ? noteSummary.count : 3} synced notes · Ready to edit`}
                </div>
              </div>
              {tile.size !== "medium" && (
                <FileText className="w-5 h-5 text-white/90 shrink-0 mt-0.5" />
              )}
            </div>
            <div className="flex items-center justify-between text-[12px] text-white min-w-0">
              <span className="truncate">{label}</span>
              <span className="text-[12px] font-semibold text-white shrink-0">
                {noteSummary.count > 0 ? noteSummary.count : 3}
              </span>
            </div>
          </MetroLiveSwap>
        </div>,
      );
    }

    // 9. Watch Live TV Tile
    if (tileLive && tile.id === "app-watch" && tile.size !== "small") {
      return wrapWithMetroFlip(
        <div
          {...commonTileProps}
          role="button"
          tabIndex={0}
          title={label}
          data-live-tile="watch"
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
          className={borderlessInteractiveTileClass}
        >
          {customizeOverlay}
          {uninstalledCornerBadge}
          <MetroLiveSwap
            swapKey={`watch-${liveChannel?.id ?? watchTick}`}
            reduceAllMotion={reduceAllMotion}
            className="p-3 flex flex-col justify-between"
          >
            <div className="flex items-start justify-between gap-2.5 min-w-0">
              <div className="min-w-0 flex-1 pr-3">
                <div className="text-[10px] uppercase tracking-wider text-white/85 truncate">
                  On Air
                </div>
                <div className="text-[15px] font-light text-white mt-0.5 truncate">
                  {liveChannel ? liveChannel.name : "Live TV & Streams"}
                </div>
                <div className="text-[11px] text-white/85 truncate">
                  {liveChannel
                    ? `${liveChannel.category || "Broadcast"} · ${channels.length} channels`
                    : "Browse channels"}
                </div>
              </div>
              {tile.size !== "medium" &&
                (liveChannel?.logo ? (
                  <img
                    src={liveChannel.logo}
                    alt={liveChannel.name}
                    className="w-9 h-9 object-contain bg-white/95 p-1 shrink-0"
                  />
                ) : (
                  <Tv className="w-8 h-8 text-white shrink-0" />
                ))}
            </div>
            <div className="flex items-center justify-between text-[12px] text-white min-w-0">
              <span className="truncate">{label}</span>
              <span className="text-[10px] uppercase tracking-wider text-white/85 shrink-0">
                Live
              </span>
            </div>
          </MetroLiveSwap>
        </div>,
      );
    }

    // 10. Discover / Home Live Tile
    if (tileLive && tile.id === "app-home" && tile.size !== "small") {
      return wrapWithMetroFlip(
        <div
          {...commonTileProps}
          role="button"
          tabIndex={0}
          title={label}
          data-live-tile="home"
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
          className={borderlessInteractiveTileClass}
        >
          {customizeOverlay}
          <MetroLiveSwap
            swapKey={`home-${homeHeroArticle?.id ?? homeTick}`}
            reduceAllMotion={reduceAllMotion}
            className="p-3 flex flex-col justify-between"
          >
            <div className="flex items-start justify-between gap-2.5 min-w-0">
              <div className="min-w-0 flex-1">
                <div className="text-[10px] uppercase tracking-wider text-white/85 truncate">
                  Sodium Spotlight
                </div>
                <div className="text-[15px] font-light text-white mt-0.5 line-clamp-2 leading-snug">
                  {homeHeroArticle
                    ? homeHeroArticle.title.replace(/^#\s*/, "")
                    : "Welcome to Sodium OS"}
                </div>
              </div>
              {tile.size !== "medium" && (
                <div className="shrink-0">{renderStartMenuIcon(app, "medium")}</div>
              )}
            </div>
            <div className="flex items-center justify-between text-[12px] text-white min-w-0">
              <span className="truncate">{label}</span>
              <span className="text-[10px] uppercase tracking-wider text-white/85 shrink-0">
                Featured
              </span>
            </div>
          </MetroLiveSwap>
        </div>,
      );
    }

    // 11. About Sodium Live Tile
    if (tileLive && tile.id === "app-sodver" && tile.size !== "small") {
      const sodverPhase = sodverTick % 2;
      return wrapWithMetroFlip(
        <div
          {...commonTileProps}
          role="button"
          tabIndex={0}
          title={label}
          data-live-tile="sodver"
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
          className={borderlessInteractiveTileClass}
        >
          {customizeOverlay}
          <MetroLiveSwap
            swapKey={`sodver-${sodverPhase}`}
            reduceAllMotion={reduceAllMotion}
            className="p-3 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between gap-2 min-w-0">
              <div className="min-w-0">
                <div className="text-[18px] font-light text-white leading-none truncate">
                  {sodverPhase === 0 ? "26H2" : "Sodium"}
                </div>
                <div className="text-[11px] text-white/85 mt-1 truncate">
                  {sodverPhase === 0 ? "Sodium OS" : "Metro Shell"}
                </div>
              </div>
              {renderStartMenuIcon(app, "small")}
            </div>
            <div className="text-[12px] text-white truncate">{label}</div>
          </MetroLiveSwap>
        </div>,
      );
    }

    // 12. Standard Solid Color App Tile (borderless Metro icon + optional label)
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
        className={borderlessInteractiveTileClass}
      >
        {customizeOverlay}
        {uninstalledCornerBadge}
        <div className="h-full w-full flex items-center justify-center">
          {isDesktopTile ? (
            <Monitor
              className={tile.size === "small" ? "w-6 h-6 text-white" : "w-11 h-11 text-white"}
            />
          ) : (
            renderStartMenuIcon(app, tile.size)
          )}
        </div>
        {tile.size !== "small" && (
          <div className="absolute inset-x-2.5 bottom-1.5 flex items-end justify-between gap-1 pointer-events-none">
            <div className="min-w-0">
              <div className="text-[12px] font-normal text-white leading-tight truncate">
                {label}
              </div>
              {tileLive && tile.id === "app-watch" && channels.length > 0 && (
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

    const currentBlockColor = getMetroTileColor(contextTile.id, customTileColors);
    const hasCustomBlockColor = Boolean(customTileColors[contextTile.id]);
    const isContextTileLive = isTileLiveModeEnabled(contextTile.id, personalize);

    const resizeSubmenu: WindowsContextMenuItem[] = [
      {
        id: "resize-small",
        label: "Small (1×1)",
        ...(contextTile.size === "small" ? { checked: true } : {}),
        onSelect: () => handleResizeTile(contextTile.id, "small"),
      },
      {
        id: "resize-medium",
        label: "Medium (2×2)",
        ...(contextTile.size === "medium" ? { checked: true } : {}),
        onSelect: () => handleResizeTile(contextTile.id, "medium"),
      },
      {
        id: "resize-wide",
        label: "Wide (4×2)",
        ...(contextTile.size === "wide" ? { checked: true } : {}),
        onSelect: () => handleResizeTile(contextTile.id, "wide"),
      },
      {
        id: "resize-large",
        label: "Large (4×4)",
        ...(contextTile.size === "large" ? { checked: true } : {}),
        onSelect: () => handleResizeTile(contextTile.id, "large"),
      },
    ];

    const colorSubmenu: WindowsContextMenuItem[] = [
      ...TILE_BLOCK_COLOR_PRESETS.map((preset) => ({
        id: `tile-color-${preset.id}`,
        label: preset.label,
        icon: (
          <span
            className="w-3.5 h-3.5 inline-block border border-[#1a1a1a]"
            style={{ backgroundColor: preset.hex }}
          />
        ),
        ...(currentBlockColor.toLowerCase() === preset.hex.toLowerCase() ? { checked: true } : {}),
        onSelect: () => setCustomTileColor(contextTile.id, preset.hex),
      })),
      { id: "tile-color-div", divider: true },
      {
        id: "tile-color-custom",
        label: "Custom color...",
        icon: <Palette className="w-4 h-4" />,
        onSelect: () => setEditingColorTileId(contextTile.id),
      },
      ...(hasCustomBlockColor
        ? [
            {
              id: "tile-color-reset",
              label: "Reset default color",
              icon: <RotateCcw className="w-4 h-4" />,
              onSelect: () => setCustomTileColor(contextTile.id, null),
            },
          ]
        : []),
    ];

    const list: WindowsContextMenuItem[] = [
      {
        id: "tile-open",
        label: contextTile.id === DESKTOP_TILE_ID ? "Show desktop" : "Open",
        icon: <ExternalLink className="w-4 h-4" />,
        onSelect: () => launchTileWithFlip(contextTile.id, null, `tile:${contextTile.id}`),
      },
      {
        id: "tile-live-toggle",
        label: isContextTileLive ? "Show App Icons" : "Show Live Tiles",
        icon: isContextTileLive ? (
          <LayoutGrid className="w-4 h-4" />
        ) : (
          <Sparkles className="w-4 h-4" />
        ),
        onSelect: () => toggleTileLiveMode(contextTile.id),
      },
      {
        id: "tile-resize",
        label: "Resize",
        icon: <Maximize2 className="w-4 h-4" />,
        submenu: resizeSubmenu,
      },
      {
        id: "tile-change-block-color",
        label: "Change block color",
        icon: <Palette className="w-4 h-4" />,
        submenu: colorSubmenu,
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
  }, [
    contextApp,
    contextTile,
    customTileColors,
    customizeMode,
    personalize,
    startUnpinned,
    taskbarPins,
    tiles,
  ]);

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
        id: "win8-ctx-toggle-live-all",
        label: personalize.showLiveTiles ? "Show App Icons" : "Show Live Tiles",
        icon: personalize.showLiveTiles ? (
          <LayoutGrid className="w-4 h-4" />
        ) : (
          <Sparkles className="w-4 h-4" />
        ),
        onSelect: () => setAllTilesLiveMode(!personalize.showLiveTiles),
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
        onSelect: () => changeViewMode((prev) => (prev === "tiles" ? "all-apps" : "tiles")),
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
    [customizeMode, onClose, onLaunchRoute, onRestartOobe, personalize.showLiveTiles, viewMode],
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
          ...(personalize.useDesktopWallpaper
            ? {
                backgroundImage: `url('${desktopWallpaperUrl}')`,
                backgroundSize: "cover",
                backgroundPosition: "center",
                backgroundRepeat: "no-repeat",
              }
            : {}),
        }}
        data-use-desktop-wallpaper={personalize.useDesktopWallpaper ? "true" : "false"}
        className="pointer-events-auto relative w-full h-full overflow-hidden text-white select-none flex flex-col"
      >
        {personalize.useDesktopWallpaper ? (
          <div
            aria-hidden="true"
            data-win8-wallpaper-scrim="true"
            className="pointer-events-none absolute inset-0 bg-black/25"
          />
        ) : (
          <Win8PatternBackdrop pattern={personalize.pattern} />
        )}

        {/* Top Start Screen Bar (uses <div> instead of <header> per styles.css rule) */}
        <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-14 pt-4 sm:pt-9 pb-3 shrink-0">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <h1 className="text-[32px] sm:text-[46px] font-light tracking-[-0.02em] text-white leading-none">
              {viewMode === "all-apps" ? "Apps" : "Start"}
            </h1>
            {viewMode === "all-apps" && (
              <button
                type="button"
                onClick={() => changeViewMode("tiles")}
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
              <FluentAdaptiveIcon
                glyph="toggle"
                legacy={
                  <SlidersHorizontal className="w-[18px] h-[18px] text-white" strokeWidth={1.8} />
                }
                className="w-[18px] h-[18px] text-white"
              />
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
              <FluentAdaptiveIcon
                glyph="search"
                legacy={<Search className="w-[18px] h-[18px] text-white" strokeWidth={1.8} />}
                className="w-[18px] h-[18px] text-white"
              />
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
              <FluentAdaptiveIcon
                glyph="color"
                legacy={<Palette className="w-[18px] h-[18px] text-white" strokeWidth={1.8} />}
                className="w-[18px] h-[18px] text-white"
              />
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
                <FluentAdaptiveIcon
                  glyph="power"
                  legacy={<Power className="w-[18px] h-[18px] text-white" strokeWidth={1.8} />}
                  className="w-[18px] h-[18px] text-white"
                />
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
                      const solidBg = getMetroTileColor(app.id, customTileColors);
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
                          className={`w-[128px] h-[128px] relative overflow-hidden rounded-none border-0 outline-none hover:brightness-110 p-2 flex flex-col items-center justify-center cursor-pointer text-white transition-opacity duration-75 ${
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
                          className={`w-[180px] h-[96px] bg-[#d24726] border-0 outline-none hover:brightness-110 p-3 flex items-center gap-3 rounded-none cursor-pointer text-left text-white overflow-hidden transition-opacity duration-75 ${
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

              {matchedViveFeatures.length > 0 && (
                <div className="mb-6">
                  <div className="text-[13px] uppercase tracking-wider text-white/85 mb-2.5">
                    Velocity Features
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-w-4xl">
                    {matchedViveFeatures.map((feat) => {
                      const enabled = Boolean(settings[feat.key]);
                      const toggle = () => {
                        const nextVal = !enabled;
                        updateSetting(feat.key, nextVal);
                        showAppToast(
                          nextVal
                            ? `Enabled ${feat.name} (ID ${feat.id})`
                            : `Disabled ${feat.name} (ID ${feat.id})`,
                          { source: "search" },
                        );
                      };
                      return (
                        <div
                          key={feat.id}
                          role="button"
                          tabIndex={0}
                          onClick={toggle}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              toggle();
                            }
                          }}
                          className="px-4 py-3 bg-white/10 hover:bg-white/18 border border-white/25 hover:border-white rounded-none flex items-center justify-between gap-3 cursor-pointer transition-colors text-white select-none"
                        >
                          <div className="min-w-0 flex-1 text-left">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[14px] font-medium truncate">{feat.name}</span>
                              <span className="text-[10px] font-mono px-1.5 py-0.5 bg-white/15 text-white/90">
                                ID {feat.id}
                              </span>
                            </div>
                            <div className="text-[11px] text-white/75 mt-0.5 truncate">
                              {feat.description}
                            </div>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-label={`Toggle ${feat.name}`}
                            aria-checked={enabled}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggle();
                            }}
                            className="toggle-switch-btn shrink-0 border-none"
                          >
                            <span className="toggle-switch-thumb" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {filteredSearchApps.length === 0 &&
                matchedChannels.length === 0 &&
                matchedViveFeatures.length === 0 &&
                !matchedSodver && (
                  <div className="py-12 text-[16px] font-light text-white">
                    No apps, channels, or Velocity features match &ldquo;{searchQuery.trim()}
                    &rdquo;.
                  </div>
                )}
            </div>
          ) : (
            <div className="relative flex-1 min-h-0 overflow-hidden">
              <AnimatePresence>
                {viewMode === "all-apps" ? (
                  <motion.div
                    key="win8-view-all-apps"
                    data-win8-view="all-apps"
                    initial={reduceAllMotion ? false : { y: "-100%", opacity: 0.35 }}
                    animate={{ y: 0, opacity: 1 }}
                    {...(reduceAllMotion ? {} : { exit: { y: "-100%", opacity: 0 } })}
                    transition={
                      reduceAllMotion
                        ? { duration: 0 }
                        : { duration: 0.34, ease: [0.16, 1, 0.3, 1] }
                    }
                    className="absolute inset-0 overflow-y-auto overflow-x-auto px-4 sm:px-14 pt-2 pb-16"
                  >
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
                              const solidBg = getMetroTileColor(app.id, customTileColors);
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
                                    setTileContextMenu({
                                      x: e.clientX,
                                      y: e.clientY,
                                      tileId: app.id,
                                    });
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
                  </motion.div>
                ) : (
                  /* Windows 8.1 Horizontal Grouped Metro Grid supporting Fixed Tile Track Sizes, Resize & Rearrange */
                  <motion.div
                    key="win8-view-tiles"
                    data-win8-view="tiles"
                    initial={
                      !reduceAllMotion && hasSwitchedView ? { y: "100%", opacity: 0.35 } : false
                    }
                    animate={{ y: 0, opacity: 1 }}
                    {...(reduceAllMotion ? {} : { exit: { y: "100%", opacity: 0 } })}
                    transition={
                      reduceAllMotion
                        ? { duration: 0 }
                        : { duration: 0.34, ease: [0.16, 1, 0.3, 1] }
                    }
                    className="absolute inset-0 overflow-y-auto overflow-x-auto px-4 sm:px-14 pt-3 pb-16"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start gap-8 sm:gap-11 w-max pb-4">
                      {groupedTileSections.g1.length > 0 && (
                        <section
                          data-win8-tile-group="1"
                          aria-label="Pinned group 1"
                          className="grid grid-cols-[repeat(4,60px)] sm:grid-cols-none sm:grid-rows-[repeat(6,62px)] auto-rows-[60px] sm:auto-rows-[62px] sm:auto-cols-[62px] grid-flow-dense sm:grid-flow-col-dense gap-2 w-max"
                        >
                          {groupedTileSections.g1.map((tile, idx) => renderTileCard(tile, idx))}
                        </section>
                      )}
                      {groupedTileSections.g2.length > 0 && (
                        <section
                          data-win8-tile-group="2"
                          aria-label="Pinned group 2"
                          className="grid grid-cols-[repeat(4,60px)] sm:grid-cols-none sm:grid-rows-[repeat(6,62px)] auto-rows-[60px] sm:auto-rows-[62px] sm:auto-cols-[62px] grid-flow-dense sm:grid-flow-col-dense gap-2 w-max"
                        >
                          {groupedTileSections.g2.map((tile, idx) =>
                            renderTileCard(tile, groupedTileSections.g1.length + idx),
                          )}
                        </section>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Bottom-left Windows 8.1 Apps Toggle Arrow */}
        {(!searchOpen || !searchQuery.trim()) && (
          <div className="relative z-20 px-6 sm:px-14 pb-6 pt-2 flex items-center justify-between shrink-0">
            <button
              type="button"
              id="btn-win8-all-apps"
              onClick={() => changeViewMode((prev) => (prev === "tiles" ? "all-apps" : "tiles"))}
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
                  changeViewMode((prev) => (prev === "tiles" ? "all-apps" : "tiles"));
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

                {/* Use Desktop Wallpaper as Start Background */}
                <div className="border-b border-white/15 pb-4">
                  <div className="text-[13px] font-medium text-white mb-2.5">Start background</div>
                  <button
                    type="button"
                    role="switch"
                    id="toggle-win8-desktop-wallpaper"
                    aria-checked={personalize.useDesktopWallpaper}
                    onClick={() =>
                      updatePersonalize({
                        useDesktopWallpaper: !personalize.useDesktopWallpaper,
                      })
                    }
                    className={`w-full p-2.5 border transition-colors cursor-pointer rounded-none flex items-center gap-3 text-left ${
                      personalize.useDesktopWallpaper
                        ? "bg-white/15 border-white"
                        : "bg-white/5 border-white/25 hover:border-white/70"
                    }`}
                  >
                    <div
                      style={{
                        backgroundImage: `url('${desktopWallpaperUrl}')`,
                        backgroundSize: "cover",
                        backgroundPosition: "center",
                      }}
                      className="w-14 h-9 shrink-0 border border-white/30 bg-[#1a1d21] flex items-center justify-center"
                    >
                      {!desktopWallpaperUrl && <ImageIcon className="w-4 h-4 text-white/70" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[12.5px] font-normal text-white leading-snug">
                        Use desktop wallpaper as Start background
                      </div>
                      <div className="text-[11px] text-white/75 mt-0.5">
                        {personalize.useDesktopWallpaper ? "On" : "Off"}
                      </div>
                    </div>
                  </button>
                </div>

                {/* Background Pattern Picker */}
                <div className={personalize.useDesktopWallpaper ? "opacity-55" : ""}>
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
                          onClick={() =>
                            updatePersonalize({ pattern: p.id, useDesktopWallpaper: false })
                          }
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
                <div className={personalize.useDesktopWallpaper ? "opacity-55" : ""}>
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
                          onClick={() =>
                            updatePersonalize({
                              backgroundColor: swatch.hex,
                              useDesktopWallpaper: false,
                            })
                          }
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

                {/* Apps open from Start Screen always appear full-screen */}
                <div className="pt-2 border-t border-white/15 space-y-2.5">
                  <div className="text-[13px] font-medium text-white">App launch behavior</div>
                  <button
                    type="button"
                    role="switch"
                    id="toggle-win8-apps-fullscreen"
                    aria-checked={personalize.appsOpenFullscreen}
                    onClick={() =>
                      updatePersonalize({
                        appsOpenFullscreen: !personalize.appsOpenFullscreen,
                      })
                    }
                    className={`w-full px-3 py-2.5 border transition-colors cursor-pointer rounded-none flex items-center justify-between gap-3 text-left ${
                      personalize.appsOpenFullscreen
                        ? "bg-white/15 border-white"
                        : "bg-white/5 border-white/25 hover:border-white/70"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-[12.5px] font-normal text-white leading-snug">
                        Apps open from Start Screen always appear full-screen
                      </div>
                      <div className="text-[11px] text-white/75 mt-0.5">
                        {personalize.appsOpenFullscreen
                          ? "On · Drag from top edge to close"
                          : "Off"}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 text-[11px] font-medium shrink-0 ${
                        personalize.appsOpenFullscreen
                          ? "bg-white text-[#141416]"
                          : "bg-white/15 text-white"
                      }`}
                    >
                      {personalize.appsOpenFullscreen ? "On" : "Off"}
                    </span>
                  </button>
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

      {editingColorTileId &&
        (() => {
          const targetApp = appById.get(editingColorTileId);
          const targetLabel = getTileLaunchLabel(editingColorTileId, targetApp);
          const activeColor = getMetroTileColor(editingColorTileId, customTileColors);
          const hasCustom = Boolean(customTileColors[editingColorTileId]);
          return (
            <div
              role="dialog"
              aria-label="Change block color"
              data-win8-tile-color-dialog="true"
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
                    ) : (
                      renderStartMenuIcon(targetApp, "small")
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

      <MetroFlipLaunchOverlay transition={launchTransition} />
    </>
  );
};
