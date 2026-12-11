// @ts-nocheck -- ported as-is from the original Sparkle project, which was not written for this strict TypeScript setup.
import React, { useState, useEffect, useRef, useMemo, useCallback, useId } from "react";
import { createPortal } from "react-dom";
import { getAppLaunchRoute } from "../utils/windowInstances";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import {
  Activity,
  ChevronUp,
  ChevronRight,
  Wifi,
  Volume2,
  VolumeX,
  Plus,
  X,
  Minus,
  Square,
  Copy,
  Sun,
  Moon,
  Sparkles,
  Keyboard,
  Settings as SettingsIcon,
  Search,
  Globe,
  Layers,
  Monitor,
  Pin,
  PinOff,
  ExternalLink,
  PanelBottom,
  PanelTop,
  PanelLeft,
  PanelRight,
  Plane,
  Leaf,
  Share2,
  Sunset,
  Pencil,
  Gauge,
  Paintbrush,
  FolderOpen,
  StickyNote,
  Camera,
  Terminal,
  Bluetooth,
  RotateCcw,
  Check,
  ChevronLeft,
  ChevronDown,
  Smartphone,
  Calculator as CalculatorIcon,
  FileText,
  FileSpreadsheet,
  Presentation,
  Code2,
  Image as ImageIcon,
  Tv,
  RefreshCw,
  ArrowLeft,
  Trophy,
  MoreHorizontal,
  Shield,
  Star,
  Trash2,
} from "lucide-react";
import { WindowsContextMenu } from "./WindowsContextMenu";
import { TaskViewSwitcher, type VirtualDesktop } from "./TaskViewSwitcher";
import {
  contextMenuMotionProps,
  contextMenuUpMotionProps,
  flyoutPanelClassName,
  flyoutPanelStyle,
} from "./FlyoutDropdown";
import {
  useSettings,
  SystemSettings,
  getTaskbarThicknessPx,
  resolveDesktopWallpaper,
  FLOAT_BAR_BOTTOM_GAP_PX,
  MOBILE_TOP_BAR_HEIGHT_PX,
  MOBILE_TASKBAR_HEIGHT_PX,
} from "../hooks/useSettings";
import { useNotes } from "../context/NotesContext";
import { useChristmasHoliday, useUltimateCustomization } from "../services/addOnStore";
import { type AppTab } from "./SparkleTabBar";
import { StartMenuRouteIcon, START_APP_ICONS } from "./StartAppIcons";
import { type AppWindowState } from "./WindowFrame";
import {
  Fluent3DWatchIcon,
  Fluent3DWatchPreviewIcon,
  Fluent3DArticlesIcon,
  Fluent3DGalleryIcon,
  Fluent3DNotesIcon,
  Fluent3DSettingsIcon,
  Fluent3DCraftmineIcon,
  Fluent3DPhotopeaIcon,
  Fluent3DScreenbugIcon,
  Fluent3DDrawsIcon,
  Fluent3DFolderSearchIcon,
  Fluent3DCalculatorIcon,
  Fluent3DMapsIcon,
  Fluent3DMailIcon,
  Fluent3DUpdatesIcon,
  Fluent3DDiscordIcon,
  Fluent3DFileExplorerIcon,
  Fluent3DClockIcon,
} from "./Fluent3DIcons";
import { FluentHomeIcon, FluentSearchIcon } from "./FluentIcons";
import { FluentAdaptiveIcon, FluentRegularBadgeIcon } from "./FluentRegularIcons";
import { FluentEmojiText } from "./FluentEmoji";
import { NEWS_DATA } from "../data/news";
import { Channel } from "../types";
import { DEFAULT_GALLERY_ITEMS, galleryDB, GalleryMediaItem } from "../services/galleryStorage";
import { showAppToast } from "../utils/toast";
import { useCityWeather } from "../hooks/useCityWeather";
import { getViveFeatures } from "../utils/viveFeatures";
import {
  usePinState,
  pinActions,
  isRoutePinnedToTaskbar,
  findStartAppForRoute,
  canonicalPinRoute,
  taskbarPinId,
} from "../services/pinStore";
import { WindowsWidgetsBoard, CITY_WEATHER_DATA, loadWidgetsPrefs } from "./WindowsWidgetsBoard";
import { setSodiumDragData, type SodiumDragPayload } from "../utils/sodiumDragData";
import {
  buildStartSearchSuggestions,
  type StartSearchSuggestionCategory,
} from "../utils/startSearchSuggestions";
import {
  isAppUninstalled,
  useUninstalledAppIds,
  uninstallApp,
  isAppUninstallable,
} from "../services/appInstallStore";
import { useAuthSession, getAccountLabel } from "../services/authSession";
import { ODION_STORAGE_KEY } from "../services/odionStorage";
import { START_APPS } from "../data/startApps";
import {
  getEffectiveDefaultSettingsRoute,
  getOpenDefaultRoute,
} from "../services/openDefaultsStore";

interface TaskbarWeatherIconProps {
  temp?: number;
  condition?: "cloudy" | "sunny" | "rain" | "partly";
  weatherCode?: number;
  isDay?: boolean;
  className?: string;
}

export const TaskbarWeatherIcon: React.FC<TaskbarWeatherIconProps> = ({
  temp = 23,
  condition = "cloudy",
  weatherCode,
  isDay = true,
  className = "w-6 h-6",
}) => {
  const uid = useId().replace(/:/g, "");
  const sunHot = temp >= 30;
  const sunCool = temp <= 17;
  const sunTop = sunHot ? "#FDBA74" : sunCool ? "#FEF9C3" : "#FEF08A";
  const sunMid = sunHot ? "#F97316" : sunCool ? "#FACC15" : "#F59E0B";
  const sunBot = sunHot ? "#DC2626" : sunCool ? "#EAB308" : "#EA580C";
  const cloudTop = temp <= 16 ? "#F0F9FF" : "#FFFFFF";
  const cloudBot = temp <= 16 ? "#93C5FD" : "#CBD5E1";

  const isStorm = typeof weatherCode === "number" && weatherCode >= 90;
  const isRain = condition === "rain" || (typeof weatherCode === "number" && weatherCode >= 51);
  const isFog = typeof weatherCode === "number" && weatherCode >= 45 && weatherCode < 50;
  const isPartly = condition === "partly" || weatherCode === 2;
  const isClear = condition === "sunny" || (typeof weatherCode === "number" && weatherCode <= 1);

  if (isStorm) {
    return (
      <svg className={`${className} fluent-3d-icon shrink-0`} viewBox="0 0 48 48" fill="none">
        <defs>
          <linearGradient
            id={`${uid}_storm_c`}
            x1="12"
            y1="10"
            x2="36"
            y2="34"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#CBD5E1" />
            <stop offset="100%" stopColor="#64748B" />
          </linearGradient>
        </defs>
        <path
          d="M14 32h20a7.5 7.5 0 0 0 1.3-14.88A10.2 10.2 0 0 0 15.2 15.5a8.2 8.2 0 0 0-1.2 16.5Z"
          fill={`url(#${uid}_storm_c)`}
        />
        <path d="M25.5 27l-4.5 8h4.2l-1.7 7 6.5-9.5h-4.3L28 27h-2.5Z" fill="#FACC15" />
        <path
          d="M16 36l-1.5 4.5M34 36l-1.5 4.5"
          stroke="#38BDF8"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (isRain) {
    return (
      <svg className={`${className} fluent-3d-icon shrink-0`} viewBox="0 0 48 48" fill="none">
        <defs>
          <radialGradient id={`${uid}_rsun`} cx="40%" cy="40%" r="60%">
            <stop offset="0%" stopColor={sunTop} />
            <stop offset="100%" stopColor={sunMid} />
          </radialGradient>
          <linearGradient
            id={`${uid}_rcloud`}
            x1="12"
            y1="12"
            x2="36"
            y2="34"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor={cloudTop} />
            <stop offset="100%" stopColor={cloudBot} />
          </linearGradient>
        </defs>
        {isDay && typeof weatherCode === "number" && weatherCode >= 80 && (
          <circle cx="32" cy="14" r="7.5" fill={`url(#${uid}_rsun)`} />
        )}
        <path
          d="M14.5 32h20a7.5 7.5 0 0 0 1.4-14.87A10.2 10.2 0 0 0 15.5 15.6a8.2 8.2 0 0 0-1 16.4Z"
          fill={`url(#${uid}_rcloud)`}
        />
        <path
          d="M17.5 36.5l-2 5.2M24.5 36.5l-2 5.2M31.5 36.5l-2 5.2"
          stroke="#38BDF8"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (isClear) {
    if (!isDay) {
      return (
        <svg className={`${className} fluent-3d-icon shrink-0`} viewBox="0 0 48 48" fill="none">
          <defs>
            <linearGradient
              id={`${uid}_moon`}
              x1="12"
              y1="8"
              x2="36"
              y2="40"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
          </defs>
          <path
            d="M23.9 8.8A16.5 16.5 0 1 0 34.5 34.5a14.2 14.2 0 0 1-10.6-25.7Z"
            fill={`url(#${uid}_moon)`}
          />
          <circle cx="35.5" cy="12.5" r="2.1" fill="#FEF08A" />
          <circle cx="39" cy="19.5" r="1.5" fill="#FDE047" />
        </svg>
      );
    }
    return (
      <svg className={`${className} fluent-3d-icon shrink-0`} viewBox="0 0 48 48" fill="none">
        <defs>
          <radialGradient id={`${uid}_sun`} cx="36%" cy="32%" r="68%">
            <stop offset="0%" stopColor={sunTop} />
            <stop offset="55%" stopColor={sunMid} />
            <stop offset="100%" stopColor={sunBot} />
          </radialGradient>
        </defs>
        {sunHot && <circle cx="24" cy="24" r="20" fill={sunMid} fillOpacity="0.22" />}
        <circle cx="24" cy="24" r="14.5" fill={`url(#${uid}_sun)`} />
      </svg>
    );
  }

  if (isFog) {
    return (
      <svg className={`${className} fluent-3d-icon shrink-0`} viewBox="0 0 48 48" fill="none">
        <defs>
          <linearGradient
            id={`${uid}_fcloud`}
            x1="12"
            y1="12"
            x2="36"
            y2="30"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor={cloudTop} />
            <stop offset="100%" stopColor={cloudBot} />
          </linearGradient>
        </defs>
        <path
          d="M14 29h20a7 7 0 0 0 1.2-13.9A9.6 9.6 0 0 0 15.8 14a7.5 7.5 0 0 0-1.8 15Z"
          fill={`url(#${uid}_fcloud)`}
        />
        <path d="M11 34.5h26M14 39.5h20" stroke="#94A3B8" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
    );
  }

  if (isPartly) {
    return (
      <svg className={`${className} fluent-3d-icon shrink-0`} viewBox="0 0 48 48" fill="none">
        <defs>
          <radialGradient id={`${uid}_psun`} cx="35%" cy="35%" r="65%">
            <stop offset="0%" stopColor={sunTop} />
            <stop offset="58%" stopColor={sunMid} />
            <stop offset="100%" stopColor={sunBot} />
          </radialGradient>
          <linearGradient
            id={`${uid}_pcloud`}
            x1="12"
            y1="16"
            x2="36"
            y2="36"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor={cloudTop} />
            <stop offset="100%" stopColor={cloudBot} />
          </linearGradient>
        </defs>
        {isDay ? (
          <circle cx="30" cy="17" r="9.5" fill={`url(#${uid}_psun)`} />
        ) : (
          <path d="M33.5 8.3A9.5 9.5 0 1 0 39.2 22.3a7.9 7.9 0 0 1-5.7-14Z" fill="#FDE047" />
        )}
        <path
          d="M14 35h19.5a7.5 7.5 0 0 0 1.3-14.88A10 10 0 0 0 15.1 19a8 8 0 0 0-1.1 16Z"
          fill={`url(#${uid}_pcloud)`}
        />
      </svg>
    );
  }

  // Overcast / Cloudy
  return (
    <svg className={`${className} fluent-3d-icon shrink-0`} viewBox="0 0 48 48" fill="none">
      <defs>
        <linearGradient
          id={`${uid}_cfront`}
          x1="10"
          y1="14"
          x2="38"
          y2="36"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={cloudTop} />
          <stop offset="100%" stopColor={cloudBot} />
        </linearGradient>
        <linearGradient
          id={`${uid}_cback`}
          x1="20"
          y1="10"
          x2="40"
          y2="28"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#E2E8F0" />
          <stop offset="100%" stopColor="#94A3B8" />
        </linearGradient>
      </defs>
      <path
        d="M20 27h16a6 6 0 0 0 1-11.9 8.2 8.2 0 0 0-15.6-1.4A6.5 6.5 0 0 0 20 27Z"
        fill={`url(#${uid}_cback)`}
      />
      <path
        d="M13 35h20a7.2 7.2 0 0 0 1.2-14.3 9.5 9.5 0 0 0-18.3-1.2A7.6 7.6 0 0 0 13 35Z"
        fill={`url(#${uid}_cfront)`}
      />
    </svg>
  );
};

interface PcQuickState {
  brightness: number;
  nightLight: boolean;
  airplaneMode: boolean;
  energySaver: boolean;
  nearbySharing: boolean;
  wifiEnabled: boolean;
  bluetoothEnabled: boolean;
  soundVolume: number;
  soundMuted: boolean;
}

const PC_SETTINGS_KEY = "sparkle_pc_settings_v1";

function readPcQuickState(): PcQuickState {
  try {
    const raw = localStorage.getItem(PC_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PcQuickState & { powerMode?: string }>;
      return {
        brightness: typeof parsed.brightness === "number" ? parsed.brightness : 82,
        nightLight: Boolean(parsed.nightLight),
        airplaneMode: Boolean(parsed.airplaneMode),
        energySaver: typeof parsed.energySaver === "boolean" ? parsed.energySaver : true,
        nearbySharing: Boolean(parsed.nearbySharing),
        wifiEnabled: typeof parsed.wifiEnabled === "boolean" ? parsed.wifiEnabled : true,
        bluetoothEnabled:
          typeof parsed.bluetoothEnabled === "boolean" ? parsed.bluetoothEnabled : true,
        soundVolume: typeof parsed.soundVolume === "number" ? parsed.soundVolume : 72,
        soundMuted: Boolean(parsed.soundMuted),
      };
    }
  } catch {}
  return {
    brightness: 82,
    nightLight: false,
    airplaneMode: false,
    energySaver: true,
    nearbySharing: false,
    wifiEnabled: true,
    bluetoothEnabled: true,
    soundVolume: 72,
    soundMuted: false,
  };
}

type ControlCenterItemId =
  | "theme"
  | "night-light"
  | "airplane-mode"
  | "energy-saver"
  | "nearby-sharing"
  | "touch-keyboard"
  | "speedtest"
  | "pc-settings"
  | "customize"
  | "wifi"
  | "bluetooth"
  | "personalization"
  | "file-explorer"
  | "notes"
  | "camera"
  | "direct-command"
  | "show-desktop"
  | "mute-audio"
  | "calculator"
  | "mobile-mode";

const CONTROL_CENTER_LAYOUT_KEY = "sparkle_control_center_layout_v1";
const CC_MOBILE_TILE_MIGRATED_KEY = "sparkle_cc_mobile_tile_migrated_v1";

const DEFAULT_CONTROL_CENTER_IDS: ControlCenterItemId[] = [
  "theme",
  "night-light",
  "airplane-mode",
  "energy-saver",
  "nearby-sharing",
  "touch-keyboard",
  "mobile-mode",
  "speedtest",
  "pc-settings",
  "customize",
];

const ALL_CONTROL_CENTER_ITEMS: ReadonlyArray<{
  id: ControlCenterItemId;
  label: string;
  removable: boolean;
}> = [
  { id: "theme", label: "Dark / Light", removable: true },
  { id: "night-light", label: "Night light", removable: true },
  { id: "airplane-mode", label: "Airplane mode", removable: true },
  { id: "energy-saver", label: "Energy saver", removable: true },
  { id: "nearby-sharing", label: "Nearby sharing", removable: true },
  { id: "touch-keyboard", label: "Touch keyboard", removable: true },
  { id: "mobile-mode", label: "Mobile mode", removable: true },
  { id: "speedtest", label: "Speedtest", removable: true },
  { id: "pc-settings", label: "Settings", removable: true },
  { id: "customize", label: "Customize controls", removable: false },
  { id: "wifi", label: "Wi-Fi", removable: true },
  { id: "bluetooth", label: "Bluetooth", removable: true },
  { id: "personalization", label: "Personalization", removable: true },
  { id: "file-explorer", label: "Flow Explorer", removable: true },
  { id: "notes", label: "Notes", removable: true },
  { id: "camera", label: "Camera", removable: true },
  { id: "calculator", label: "Calculator", removable: true },
  { id: "direct-command", label: "Direct Command", removable: true },
  { id: "show-desktop", label: "Show desktop", removable: true },
  { id: "mute-audio", label: "Mute audio", removable: true },
];

const VALID_CONTROL_CENTER_SET = new Set<string>(ALL_CONTROL_CENTER_ITEMS.map((item) => item.id));

function readControlCenterLayout(): ControlCenterItemId[] {
  try {
    const raw = localStorage.getItem(CONTROL_CENTER_LAYOUT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const cleaned = parsed.filter(
          (id, idx): id is ControlCenterItemId =>
            typeof id === "string" &&
            VALID_CONTROL_CENTER_SET.has(id) &&
            parsed.indexOf(id) === idx,
        );
        if (!localStorage.getItem(CC_MOBILE_TILE_MIGRATED_KEY)) {
          if (!cleaned.includes("mobile-mode")) {
            const customIdx = cleaned.indexOf("customize");
            if (customIdx >= 0) cleaned.splice(customIdx, 0, "mobile-mode");
            else cleaned.push("mobile-mode");
          }
          localStorage.setItem(CONTROL_CENTER_LAYOUT_KEY, JSON.stringify(cleaned));
          localStorage.setItem(CC_MOBILE_TILE_MIGRATED_KEY, "1");
        }
        if (!cleaned.includes("customize")) cleaned.push("customize");
        if (cleaned.length > 0) return cleaned;
      }
    }
  } catch {}
  return [...DEFAULT_CONTROL_CENTER_IDS];
}

function stripHtml(html: string): string {
  return (html || "")
    .replace(/<[^>]*>?/gm, " ")
    .replace(/\s+/g, " ")
    .trim();
}

interface SearchHistoryItem {
  query: string;
  type?: SearchAspectItem["type"];
  logo?: string;
  startAppId?: string;
  subtitle?: string;
  timestamp?: number;
}

interface SearchAspectItem {
  id: string;
  title: string;
  subtitle?: string;
  type:
    | "history"
    | "page"
    | "channel"
    | "news"
    | "setting"
    | "tool"
    | "setting-toggle"
    | "setting-action"
    | "note"
    | "gallery"
    | "web-search";
  logo?: string;
  startAppId?: string;
  suggestionCategory?: StartSearchSuggestionCategory;
  fileExt?: string;
  dragPayload?: SodiumDragPayload;
  keywords?: string;
  timestamp?: number;
  settingKey?: keyof SystemSettings;
  customToggle?: {
    checked: boolean;
    onToggle: () => void;
  };
  customAction?: {
    label: string;
    onAction: () => void;
  };
  externalUrl?: string;
  onSelect: () => void;
}

interface PinnedAppDef {
  id: string;
  title: string;
  route: string;
  matchPrefixes: string[];
}

interface WindowsTaskbarProps {
  tabs: AppTab[];
  activeTabId: string;
  windowStates: Record<string, AppWindowState>;
  isDesktopRevealed?: boolean;
  isHiddenByMetroFullscreen?: boolean;
  isStartMenuOpen: boolean;
  onToggleStartMenu: () => void;
  onCloseStartMenu: () => void;
  isDirectCommandOpen: boolean;
  onToggleDirectCommand: () => void;
  onCloseDirectCommand: () => void;
  onTaskbarWindowClick: (tabId: string) => void;
  onFocusWindow?: (tabId: string) => void;
  onLaunchRoute: (route: string, state?: any) => void;
  onLaunchNewWindow: (route: string) => void;
  onCreateNewWindow: (route?: string) => void;
  onCloseWindow: (tabId: string) => void;
  onCloseAllWindows?: () => void;
  onMinimizeWindow: (tabId: string) => void;
  onToggleMaximizeWindow: (tabId: string) => void;
  onDuplicateWindow: (tabId: string) => void;
  onShowDesktop: () => void;
  virtualDesktops?: VirtualDesktop[];
  activeDesktopId?: string;
  onSwitchDesktop?: (desktopId: string) => void;
  onCreateDesktop?: () => string;
  onCloseDesktop?: (desktopId: string) => void;
  onRenameDesktop?: (desktopId: string, name: string) => void;
  onMoveWindowToDesktop?: (tabId: string, desktopId: string) => void;
  onTaskViewOpenChange?: (isOpen: boolean) => void;
  channels: Channel[];
  onSelectChannel: (channel: Channel) => void;
}

interface TaskbarClockProps {
  clockTextSizeClass: string;
  heightClass: string;
  isVertical?: boolean;
  isMobileTopBar?: boolean;
  isSunValley?: boolean;
  onClick: () => void;
}

interface ClockFormatPrefs {
  use24HourClock: boolean;
  showSecondsInClock: boolean;
  setTimeZoneAutomatically: boolean;
  timeZone: string;
}

const readClockFormatPrefs = (): ClockFormatPrefs => {
  try {
    const raw = localStorage.getItem(ODION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ClockFormatPrefs>;
      return {
        use24HourClock: Boolean(parsed.use24HourClock),
        showSecondsInClock: Boolean(parsed.showSecondsInClock),
        setTimeZoneAutomatically:
          typeof parsed.setTimeZoneAutomatically === "boolean"
            ? parsed.setTimeZoneAutomatically
            : true,
        timeZone: typeof parsed.timeZone === "string" ? parsed.timeZone : "",
      };
    }
  } catch {}
  return {
    use24HourClock: false,
    showSecondsInClock: false,
    setTimeZoneAutomatically: true,
    timeZone: "",
  };
};

const formatClockDisplay = (prefs: ClockFormatPrefs) => {
  const now = new Date();
  const tzOpt = !prefs.setTimeZoneAutomatically && prefs.timeZone ? prefs.timeZone : undefined;
  const timeOpts: Intl.DateTimeFormatOptions = {
    hour: prefs.use24HourClock ? "2-digit" : "numeric",
    minute: "2-digit",
    ...(prefs.showSecondsInClock ? { second: "2-digit" } : {}),
    hour12: !prefs.use24HourClock,
    ...(tzOpt ? { timeZone: tzOpt } : {}),
  };
  let time = "";
  let date = "";
  let weekday = "";
  try {
    time = now.toLocaleTimeString("en-US", timeOpts);
    if (tzOpt) {
      date = new Intl.DateTimeFormat("en-US", {
        month: "numeric",
        day: "numeric",
        year: "numeric",
        timeZone: tzOpt,
      }).format(now);
      weekday = now.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        timeZone: tzOpt,
      });
    } else {
      date = `${now.getMonth() + 1}/${now.getDate()}/${now.getFullYear()}`;
      weekday = now.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
      });
    }
  } catch {
    time = now.toLocaleTimeString("en-US", {
      hour: prefs.use24HourClock ? "2-digit" : "numeric",
      minute: "2-digit",
      ...(prefs.showSecondsInClock ? { second: "2-digit" } : {}),
      hour12: !prefs.use24HourClock,
    });
    date = `${now.getMonth() + 1}/${now.getDate()}/${now.getFullYear()}`;
    weekday = now.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  }
  return { time, date, weekday };
};

const TaskbarClock: React.FC<TaskbarClockProps> = React.memo(
  ({
    clockTextSizeClass,
    heightClass,
    isVertical = false,
    isMobileTopBar = false,
    isSunValley = false,
    onClick,
  }) => {
    const [clockPrefs, setClockPrefs] = useState<ClockFormatPrefs>(() => readClockFormatPrefs());
    const [clockText, setClockText] = useState(() => formatClockDisplay(readClockFormatPrefs()));

    useEffect(() => {
      const syncPrefs = () => {
        const nextPrefs = readClockFormatPrefs();
        setClockPrefs(nextPrefs);
        setClockText(formatClockDisplay(nextPrefs));
      };
      window.addEventListener("sparkle:pc-settings-updated", syncPrefs);
      window.addEventListener("storage", syncPrefs);
      return () => {
        window.removeEventListener("sparkle:pc-settings-updated", syncPrefs);
        window.removeEventListener("storage", syncPrefs);
      };
    }, []);

    useEffect(() => {
      const updateClock = () => {
        const next = formatClockDisplay(clockPrefs);
        setClockText((prev) =>
          prev.time === next.time && prev.date === next.date && prev.weekday === next.weekday
            ? prev
            : next,
        );
      };
      updateClock();
      const timer = setInterval(updateClock, clockPrefs.showSecondsInClock ? 1000 : 5000);
      return () => clearInterval(timer);
    }, [clockPrefs]);

    if (isMobileTopBar) {
      return (
        <button
          id="btn-taskbar-clock-tray"
          type="button"
          onClick={onClick}
          className="taskbar-press-btn h-[28px] px-2.5 rounded-[7px] flex items-center gap-2 hover:bg-black/[0.06] dark:hover:bg-white/[0.09] transition-colors cursor-pointer border-none text-left shrink-0"
        >
          <span className="taskbar-press-icon inline-flex items-center gap-2">
            <span className="text-[12.5px] font-semibold tabular-nums leading-none">
              {clockText.time}
            </span>
            <span className="text-[11px] opacity-70 font-medium leading-none">
              {clockText.weekday}
            </span>
          </span>
        </button>
      );
    }

    if (isVertical) {
      return (
        <button
          id="btn-taskbar-clock-tray"
          type="button"
          onClick={onClick}
          className="taskbar-press-btn w-full py-1 px-0.5 rounded-[5px] flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-none text-center shrink-0"
        >
          <span className="taskbar-press-icon flex flex-col items-center justify-center leading-[1.15]">
            <span className="text-[10px] font-normal tabular-nums">
              {clockText.time.replace(/\s*(AM|PM)$/i, "")}
            </span>
            <span className="text-[9px] opacity-75 tabular-nums">
              {clockText.date.replace(/\/\d{4}$/, "")}
            </span>
          </span>
        </button>
      );
    }

    return (
      <button
        id="btn-taskbar-clock-tray"
        type="button"
        onClick={onClick}
        className={`taskbar-press-btn ${isSunValley ? "h-full px-2.5 rounded-none" : `${heightClass} pl-2 pr-1 rounded-[5px]`} flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-none ${isSunValley ? "text-center" : "text-right"} shrink-0`}
      >
        <span
          className={`taskbar-press-icon flex flex-col ${isSunValley ? "items-center" : "items-end"} justify-center leading-[1.18]`}
        >
          <span className={`${clockTextSizeClass} font-normal tabular-nums`}>{clockText.time}</span>
          <span className={`${clockTextSizeClass} font-normal tabular-nums`}>{clockText.date}</span>
        </span>
      </button>
    );
  },
);

const WindowsTaskbarInner: React.FC<WindowsTaskbarProps> = ({
  tabs,
  activeTabId,
  windowStates,
  isDesktopRevealed = true,
  isHiddenByMetroFullscreen = false,
  isStartMenuOpen,
  onToggleStartMenu,
  onCloseStartMenu,
  isDirectCommandOpen,
  onToggleDirectCommand,
  onCloseDirectCommand,
  onTaskbarWindowClick,
  onFocusWindow,
  onLaunchRoute,
  onLaunchNewWindow,
  onCreateNewWindow,
  onCloseWindow,
  onCloseAllWindows,
  onMinimizeWindow,
  onToggleMaximizeWindow,
  onDuplicateWindow,
  onShowDesktop,
  virtualDesktops = [{ id: "desktop-1", name: "Desktop 1" }],
  activeDesktopId = "desktop-1",
  onSwitchDesktop,
  onCreateDesktop,
  onCloseDesktop,
  onRenameDesktop,
  onMoveWindowToDesktop,
  onTaskViewOpenChange,
  channels,
  onSelectChannel,
}) => {
  const { settings, updateSetting } = useSettings();
  const { notes, setActiveNoteId, isStickyVisible, toggleSticky, createNote } = useNotes();
  const isLightMode = settings.theme === "light";
  const isMobileMode = Boolean(settings.mobileMode);
  const isSunValleyLayout = !isMobileMode && Boolean(settings.sunValleyLayout);
  const taskbarScale = settings.taskbarScale || "default";
  const rawTaskbarLocation = settings.taskbarLocation || "bottom";
  const taskbarLocation = isMobileMode || isSunValleyLayout ? "bottom" : rawTaskbarLocation;
  const isVertical = !isMobileMode && (taskbarLocation === "left" || taskbarLocation === "right");
  const fallbackDesktopId = virtualDesktops[0]?.id || "desktop-1";
  const desktopTabs = useMemo(
    () => tabs.filter((t) => (t.desktopId || fallbackDesktopId) === activeDesktopId),
    [tabs, fallbackDesktopId, activeDesktopId],
  );
  const hasMaximizedWindow = desktopTabs.some((t) => {
    const ws = windowStates[t.id];
    return Boolean(ws && ws.isMaximized && !ws.isMinimized);
  });
  const isFloating =
    !isMobileMode && !isSunValleyLayout && Boolean(settings.floatBar) && !hasMaximizedWindow;
  const isSplitFloating = !isSunValleyLayout && isFloating && Boolean(settings.splitTaskbar);
  const ult = useUltimateCustomization();
  const christmas = useChristmasHoliday();
  const hasUltTaskbar = !isMobileMode && ult.isInstalled && ult.config.taskbar.enabled;
  const showTaskbarLabels = hasUltTaskbar && ult.config.taskbar.showLabels && !isVertical;
  const isChristmasGarland =
    !isMobileMode &&
    christmas.isInstalled &&
    christmas.config.enabled &&
    christmas.config.taskbarGarland;
  const taskbarThickness = isMobileMode
    ? MOBILE_TASKBAR_HEIGHT_PX
    : hasUltTaskbar
      ? ult.config.taskbar.heightPx
      : isSunValleyLayout
        ? taskbarScale === "small"
          ? 40
          : taskbarScale === "large"
            ? 52
            : 44
        : getTaskbarThicknessPx(taskbarScale, isFloating, taskbarLocation);
  const effectiveTaskbarBottom = hasUltTaskbar
    ? isFloating
      ? ult.config.taskbar.floatingGapPx
      : 0
    : isFloating
      ? FLOAT_BAR_BOTTOM_GAP_PX
      : 0;
  const flyoutBottomOffset = isSunValleyLayout
    ? taskbarThickness
    : taskbarThickness + effectiveTaskbarBottom + 8;
  const isLeftAligned =
    !isMobileMode && (isSunValleyLayout || settings.taskbarAlignment === "left");
  const isSearchButtonMode =
    isMobileMode || isVertical || (!isSunValleyLayout && settings.taskbarSearchStyle === "button");

  // Widgets Dashboard state & synced city weather
  const [isWidgetsOpen, setIsWidgetsOpen] = useState(false);
  const [widgetsPrefs, setWidgetsPrefs] = useState(() => loadWidgetsPrefs());
  const { data: liveCityWeather } = useCityWeather(widgetsPrefs.selectedCityId);
  const weatherHoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onPrefsChanged = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail) setWidgetsPrefs(detail);
      else setWidgetsPrefs(loadWidgetsPrefs());
    };
    window.addEventListener("sparkle:widgets-prefs-changed", onPrefsChanged);
    return () => window.removeEventListener("sparkle:widgets-prefs-changed", onPrefsChanged);
  }, []);

  useEffect(() => {
    const onOpenWidgetsBoard = () => {
      onCloseStartMenu();
      onCloseDirectCommand();
      setIsSearchOpen(false);
      setIsQuickSettingsOpen(false);
      setIsTrayOverflowOpen(false);
      setIsTaskViewOpen(false);
      setHoverTooltip(null);
      setIsWidgetsOpen(true);
    };
    window.addEventListener("sodium:open-widgets-board", onOpenWidgetsBoard);
    return () => window.removeEventListener("sodium:open-widgets-board", onOpenWidgetsBoard);
  }, [onCloseDirectCommand, onCloseStartMenu]);

  useEffect(() => {
    return () => {
      if (weatherHoverTimerRef.current) clearTimeout(weatherHoverTimerRef.current);
    };
  }, []);

  const activeCityWeather = useMemo(() => {
    const selected =
      CITY_WEATHER_DATA.find((city) => city.id === widgetsPrefs.selectedCityId) ||
      CITY_WEATHER_DATA.find((city) => city.id === "hanoi")!;
    return liveCityWeather ? { ...selected, ...liveCityWeather } : selected;
  }, [widgetsPrefs.selectedCityId, liveCityWeather]);

  const handleToggleWidgets = () => {
    onCloseStartMenu();
    onCloseDirectCommand();
    setIsSearchOpen(false);
    setIsQuickSettingsOpen(false);
    setIsTrayOverflowOpen(false);
    setIsTaskViewOpen(false);
    setHoverTooltip(null);
    setIsWidgetsOpen((prev) => !prev);
  };

  const handleWeatherMouseEnter = (e: React.MouseEvent<HTMLElement>) => {
    showTooltip("Widgets", e);
    if (widgetsPrefs.openOnHover && !isWidgetsOpen) {
      if (weatherHoverTimerRef.current) clearTimeout(weatherHoverTimerRef.current);
      weatherHoverTimerRef.current = setTimeout(() => {
        onCloseStartMenu();
        onCloseDirectCommand();
        setIsSearchOpen(false);
        setIsQuickSettingsOpen(false);
        setIsTrayOverflowOpen(false);
        setIsTaskViewOpen(false);
        setHoverTooltip(null);
        setIsWidgetsOpen(true);
      }, 300);
    }
  };

  const handleWeatherMouseLeave = () => {
    setHoverTooltip(null);
    if (weatherHoverTimerRef.current) {
      clearTimeout(weatherHoverTimerRef.current);
      weatherHoverTimerRef.current = null;
    }
  };

  const btnSizeClass = isFloating
    ? taskbarScale === "small"
      ? "w-[32px] h-[32px]"
      : taskbarScale === "large"
        ? "w-[44px] h-[44px]"
        : "w-[38px] h-[38px]"
    : taskbarScale === "small"
      ? "w-[34px] h-[34px]"
      : taskbarScale === "large"
        ? "w-[46px] h-[46px]"
        : "w-[40px] h-[40px]";
  const directCmdBtnSizeClass = isFloating
    ? taskbarScale === "small"
      ? "w-[28px] h-[32px]"
      : taskbarScale === "large"
        ? "w-[38px] h-[44px]"
        : "w-[34px] h-[38px]"
    : taskbarScale === "small"
      ? "w-[30px] h-[32px]"
      : taskbarScale === "large"
        ? "w-[40px] h-[44px]"
        : "w-[34px] h-[38px]";
  const startIconSizeClass =
    taskbarScale === "small"
      ? "w-[20px] h-[20px]"
      : taskbarScale === "large"
        ? "w-[28px] h-[28px]"
        : "w-[24px] h-[24px]";
  const appIconSizeClass =
    taskbarScale === "small"
      ? "w-[19px] h-[19px]"
      : taskbarScale === "large"
        ? "w-[27px] h-[27px]"
        : "w-[23px] h-[23px]";
  const searchBoxHeightClass = isFloating
    ? taskbarScale === "small"
      ? "h-[28px]"
      : taskbarScale === "large"
        ? "h-[36px]"
        : "h-[32px]"
    : taskbarScale === "small"
      ? "h-[28px]"
      : taskbarScale === "large"
        ? "h-[36px]"
        : "h-[32px]";
  const clockTextSizeClass =
    taskbarScale === "small"
      ? "text-[10.5px]"
      : taskbarScale === "large"
        ? "text-[12.5px]"
        : "text-[11.5px]";

  // Search box & Suggested Search UI state
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [showAllResults, setShowAllResults] = useState(false);
  const [isClearingHistory, setIsClearingHistory] = useState(false);
  const [searchSuggestionSeed, setSearchSuggestionSeed] = useState(0);
  const [showRecentHistory, setShowRecentHistory] = useState(false);
  const [searchFilterTab, setSearchFilterTab] = useState<
    "all" | "apps" | "documents" | "web" | "settings" | "folders" | "photos"
  >("all");
  const [selectedSearchResultId, setSelectedSearchResultId] = useState<string | null>(null);
  const [isSearchMoreMenuOpen, setIsSearchMoreMenuOpen] = useState(false);
  const authSession = useAuthSession();
  const [galleryItems, setGalleryItems] = useState<GalleryMediaItem[]>(DEFAULT_GALLERY_ITEMS);
  const galleryDirtyRef = useRef(true);
  const prevSearchOpenRef = useRef(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const searchFlyoutRef = useRef<HTMLDivElement>(null);
  const searchFlyoutInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isSearchOpen && !prevSearchOpenRef.current) {
      setSearchSuggestionSeed((s) => s + 1);
      setShowRecentHistory(false);
      setSearchFilterTab("all");
      setSelectedSearchResultId(null);
      setIsSearchMoreMenuOpen(false);
    }
    prevSearchOpenRef.current = isSearchOpen;
  }, [isSearchOpen]);

  useEffect(() => {
    const onFsUpdated = () => setSearchSuggestionSeed((s) => s + 1);
    window.addEventListener("sparkle:file-explorer-fs-updated", onFsUpdated);
    return () => window.removeEventListener("sparkle:file-explorer-fs-updated", onFsUpdated);
  }, []);

  useEffect(() => {
    const unsubscribe = galleryDB.subscribe(() => {
      galleryDirtyRef.current = true;
      if (isSearchOpen) {
        galleryDB
          .getAll()
          .then((items) => {
            galleryDirtyRef.current = false;
            setGalleryItems(items);
          })
          .catch(() => {});
      }
    });
    return () => unsubscribe();
  }, [isSearchOpen]);

  useEffect(() => {
    if (!isSearchOpen || !galleryDirtyRef.current) return;
    galleryDB
      .getAll()
      .then((items) => {
        galleryDirtyRef.current = false;
        setGalleryItems(items);
      })
      .catch(() => {});
  }, [isSearchOpen]);

  const formatRelativeTime = (timestamp?: number): string => {
    if (!timestamp) return "Just now";
    const elapsed = Math.max(0, Date.now() - timestamp);
    const seconds = Math.floor(elapsed / 1000);
    if (seconds < 60) return "Just now";
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} minute${minutes > 1 ? "s" : ""} ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days} day${days > 1 ? "s" : ""} ago`;
    const months = Math.floor(days / 30);
    if (months < 12) return `${months} month${months > 1 ? "s" : ""} ago`;
    const years = Math.floor(days / 365);
    return `${years} year${years > 1 ? "s" : ""} ago`;
  };

  const [searchHistory, setSearchHistory] = useState<SearchHistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem("vone_search_history");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const now = Date.now();
          return parsed
            .map((item: any, idx: number) => {
              if (typeof item === "string") {
                return { query: item, timestamp: now - (idx + 1) * 300000 };
              }
              const rawSubtitle =
                item.subtitle === "Do action" || item.subtitle === "Switch page"
                  ? "Open"
                  : item.subtitle;
              return {
                query: item.query || item.title || "",
                type: item.type,
                logo: item.logo,
                startAppId: item.startAppId,
                subtitle: rawSubtitle,
                timestamp: item.timestamp || now - (idx + 1) * 300000,
              };
            })
            .filter((item: SearchHistoryItem) => Boolean(item.query.trim()));
        }
      }
    } catch {}
    return [];
  });

  const saveToHistory = (
    query: string,
    meta?: {
      type?: SearchAspectItem["type"];
      logo?: string;
      startAppId?: string;
      subtitle?: string;
      timestamp?: number;
    },
  ) => {
    const trimmed = query.trim();
    if (!trimmed) return;
    const now = Date.now();
    const cleanSubtitle =
      meta?.subtitle === "Do action" || meta?.subtitle === "Switch page" ? "Open" : meta?.subtitle;
    setSearchHistory((prev) => {
      const next = [
        {
          query: trimmed,
          type: meta?.type,
          logo: meta?.logo,
          startAppId: meta?.startAppId,
          subtitle: cleanSubtitle,
          timestamp: meta?.timestamp || now,
        },
        ...prev.filter((item) => item.query.toLowerCase() !== trimmed.toLowerCase()),
      ].slice(0, 20);
      try {
        localStorage.setItem("vone_search_history", JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const removeFromHistory = (queryToRemove: string) => {
    setSearchHistory((prev) => {
      const next = prev.filter((item) => item.query.toLowerCase() !== queryToRemove.toLowerCase());
      try {
        localStorage.setItem("vone_search_history", JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const clearAllHistory = () => {
    setSearchHistory([]);
    try {
      localStorage.setItem("vone_search_history", JSON.stringify([]));
    } catch {}
  };

  // Taskbar popovers & Control Center quick state
  const [isQuickSettingsOpen, setIsQuickSettingsOpen] = useState(false);
  const [isCustomizingControls, setIsCustomizingControls] = useState(false);
  const [controlCenterIds, setControlCenterIds] = useState<ControlCenterItemId[]>(() =>
    readControlCenterLayout(),
  );
  const [draggedControlId, setDraggedControlId] = useState<ControlCenterItemId | null>(null);
  const [isTrayOverflowOpen, setIsTrayOverflowOpen] = useState(false);
  const [isTaskViewOpen, setIsTaskViewOpen] = useState(false);

  useEffect(() => {
    onTaskViewOpenChange?.(isTaskViewOpen);
  }, [isTaskViewOpen, onTaskViewOpenChange]);
  const [pcQuickState, setPcQuickState] = useState<PcQuickState>(() => readPcQuickState());
  const isMuted = pcQuickState.soundMuted;
  const volume = pcQuickState.soundVolume;

  useEffect(() => {
    if (!isQuickSettingsOpen) {
      setIsCustomizingControls(false);
      setDraggedControlId(null);
    }
  }, [isQuickSettingsOpen]);

  const persistControlCenterIds = useCallback((next: ControlCenterItemId[]) => {
    setControlCenterIds(next);
    try {
      localStorage.setItem(CONTROL_CENTER_LAYOUT_KEY, JSON.stringify(next));
    } catch {}
  }, []);

  const moveControlIndex = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (toIndex < 0 || toIndex >= controlCenterIds.length || fromIndex === toIndex) return;
      const next = [...controlCenterIds];
      const [moved] = next.splice(fromIndex, 1);
      if (!moved) return;
      next.splice(toIndex, 0, moved);
      persistControlCenterIds(next);
    },
    [controlCenterIds, persistControlCenterIds],
  );

  const removeControlId = useCallback(
    (id: ControlCenterItemId) => {
      if (id === "customize") return;
      persistControlCenterIds(controlCenterIds.filter((item) => item !== id));
    },
    [controlCenterIds, persistControlCenterIds],
  );

  const addControlId = useCallback(
    (id: ControlCenterItemId) => {
      if (controlCenterIds.includes(id)) return;
      const customizeIdx = controlCenterIds.indexOf("customize");
      const next = [...controlCenterIds];
      if (customizeIdx >= 0) {
        next.splice(customizeIdx, 0, id);
      } else {
        next.push(id);
      }
      persistControlCenterIds(next);
    },
    [controlCenterIds, persistControlCenterIds],
  );

  const resetControlLayout = useCallback(() => {
    persistControlCenterIds([...DEFAULT_CONTROL_CENTER_IDS]);
  }, [persistControlCenterIds]);

  useEffect(() => {
    const syncQuick = (e: Event) => {
      const detail = (e as CustomEvent<{ source?: string }>).detail;
      if (detail?.source === "quick-settings") return;
      setPcQuickState(readPcQuickState());
    };
    window.addEventListener("sparkle:pc-settings-updated", syncQuick);
    window.addEventListener("storage", syncQuick);
    return () => {
      window.removeEventListener("sparkle:pc-settings-updated", syncQuick);
      window.removeEventListener("storage", syncQuick);
    };
  }, []);

  const updatePcQuickState = useCallback(
    (patch: Partial<PcQuickState> & { powerMode?: string }) => {
      setPcQuickState((prev) => {
        const next: PcQuickState = {
          brightness: patch.brightness ?? prev.brightness,
          nightLight: patch.nightLight ?? prev.nightLight,
          airplaneMode: patch.airplaneMode ?? prev.airplaneMode,
          energySaver: patch.energySaver ?? prev.energySaver,
          nearbySharing: patch.nearbySharing ?? prev.nearbySharing,
          wifiEnabled: patch.wifiEnabled ?? prev.wifiEnabled,
          bluetoothEnabled: patch.bluetoothEnabled ?? prev.bluetoothEnabled,
          soundVolume: patch.soundVolume ?? prev.soundVolume,
          soundMuted: patch.soundMuted ?? prev.soundMuted,
        };
        try {
          const raw = localStorage.getItem(PC_SETTINGS_KEY);
          const existing = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
          const merged = { ...existing, ...patch };
          localStorage.setItem(PC_SETTINGS_KEY, JSON.stringify(merged));
          window.dispatchEvent(
            new CustomEvent("sparkle:pc-settings-updated", {
              detail: { source: "quick-settings" },
            }),
          );
        } catch {}
        return next;
      });
    },
    [],
  );

  // Hover tooltip
  const [hoverTooltip, setHoverTooltip] = useState<{
    label: string;
    left: number;
    top: number;
  } | null>(null);

  // Taskbar icon right-click menu & empty taskbar context menu
  const [taskMenu, setTaskMenu] = useState<{
    tabId?: string;
    route: string;
    title: string;
    x: number;
    y: number;
  } | null>(null);
  const [taskbarContextMenu, setTaskbarContextMenu] = useState<{ x: number; y: number } | null>(
    null,
  );

  const quickSettingsRef = useRef<HTMLDivElement>(null);
  const trayOverflowRef = useRef<HTMLDivElement>(null);
  const taskViewRef = useRef<HTMLDivElement>(null);
  const taskMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("[data-windows-context-menu]")) return;
      if (
        isSearchOpen &&
        searchBoxRef.current &&
        !searchBoxRef.current.contains(target) &&
        !target.closest("#windows-taskbar-search-btn") &&
        (!searchFlyoutRef.current || !searchFlyoutRef.current.contains(target))
      ) {
        setIsSearchOpen(false);
        setShowAllResults(false);
      }
      if (
        isQuickSettingsOpen &&
        quickSettingsRef.current &&
        !quickSettingsRef.current.contains(target) &&
        !target.closest("#btn-taskbar-quick-settings") &&
        !target.closest("#btn-taskbar-clock-tray")
      ) {
        setIsQuickSettingsOpen(false);
      }
      if (
        isTrayOverflowOpen &&
        trayOverflowRef.current &&
        !trayOverflowRef.current.contains(target) &&
        !target.closest("#btn-taskbar-tray-overflow")
      ) {
        setIsTrayOverflowOpen(false);
      }
      if (
        isTaskViewOpen &&
        taskViewRef.current &&
        !taskViewRef.current.contains(target) &&
        !target.closest("#windows-taskbar-taskview-overlay") &&
        !target.closest("#btn-taskbar-taskview")
      ) {
        setIsTaskViewOpen(false);
      }
      if (taskMenu && taskMenuRef.current && !taskMenuRef.current.contains(target)) {
        setTaskMenu(null);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsSearchOpen(false);
        setShowAllResults(false);
        setIsQuickSettingsOpen(false);
        setIsTrayOverflowOpen(false);
        setIsTaskViewOpen(false);
        setTaskMenu(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [isSearchOpen, isQuickSettingsOpen, isTrayOverflowOpen, isTaskViewOpen, taskMenu]);

  // Listen to vplay:focus-topbar-search shortcut
  useEffect(() => {
    const onFocusSearch = () => {
      setIsSearchOpen(true);
      onCloseStartMenu();
      onCloseDirectCommand();
      setTimeout(() => {
        searchFlyoutInputRef.current?.focus();
      }, 60);
    };
    window.addEventListener("vplay:focus-topbar-search", onFocusSearch);
    return () => window.removeEventListener("vplay:focus-topbar-search", onFocusSearch);
  }, [onCloseStartMenu, onCloseDirectCommand]);

  useEffect(() => {
    if (!isSearchOpen) return;
    const t = setTimeout(() => {
      searchFlyoutInputRef.current?.focus();
    }, 50);
    return () => clearTimeout(t);
  }, [isSearchOpen]);

  // Pinned taskbar apps (File Explorer and Watch by default), editable via right-click
  const { taskbarPins, startUnpinned } = usePinState();
  const uninstalledAppIds = useUninstalledAppIds();
  const pinnedApps: PinnedAppDef[] = useMemo(
    () =>
      taskbarPins
        .filter((pin) => {
          const matchedApp = findStartAppForRoute(pin.route);
          return !matchedApp || !isAppUninstalled(matchedApp.id, uninstalledAppIds);
        })
        .map((pin) => ({
          id: taskbarPinId(pin.route),
          title: pin.title,
          route: pin.route,
          matchPrefixes: [pin.route],
        })),
    [taskbarPins, uninstalledAppIds],
  );

  const routeMatchesPinned = (route: string, pinned: PinnedAppDef) => {
    const base = route.split("?")[0];
    return pinned.matchPrefixes.some((p) =>
      p === "/" ? base === "/" : base === p || base.startsWith(`${p}/`),
    );
  };

  // Build extra open tabs that aren't in pinnedApps
  const extraOpenTabs = useMemo(() => {
    return desktopTabs.filter((t) => !pinnedApps.some((p) => routeMatchesPinned(t.route, p)));
  }, [desktopTabs, pinnedApps]);

  // Unified draggable taskbar app slots (pinned + extra open tabs) persisted in localStorage
  const TASKBAR_ORDER_KEY = "sparkle_taskbar_order_v1";
  const [taskbarOrder, setTaskbarOrder] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(TASKBAR_ORDER_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });
  const [draggedSlotKey, setDraggedSlotKey] = useState<string | null>(null);
  const [taskbarDropTarget, setTaskbarDropTarget] = useState<{
    key: string;
    side: "before" | "after";
  } | null>(null);

  type TaskbarSlot =
    | { key: string; kind: "pinned"; pinned: PinnedAppDef; matchingTabs: AppTab[] }
    | { key: string; kind: "tab"; tab: AppTab };

  const orderedTaskbarSlots: TaskbarSlot[] = useMemo(() => {
    const slotMap = new Map<string, TaskbarSlot>();
    const defaultKeys: string[] = [];

    pinnedApps.forEach((pinned) => {
      const key = `pin:${pinned.id}`;
      defaultKeys.push(key);
      slotMap.set(key, {
        key,
        kind: "pinned",
        pinned,
        matchingTabs: desktopTabs.filter((t) => routeMatchesPinned(t.route, pinned)),
      });
    });

    extraOpenTabs.forEach((tab) => {
      const key = `tab:${tab.id}`;
      defaultKeys.push(key);
      slotMap.set(key, {
        key,
        kind: "tab",
        tab,
      });
    });

    const orderedKeys: string[] = [];
    const used = new Set<string>();

    taskbarOrder.forEach((k) => {
      if (slotMap.has(k) && !used.has(k)) {
        used.add(k);
        orderedKeys.push(k);
      }
    });

    defaultKeys.forEach((k) => {
      if (!used.has(k)) {
        used.add(k);
        orderedKeys.push(k);
      }
    });

    return orderedKeys.map((k) => slotMap.get(k)!);
  }, [pinnedApps, extraOpenTabs, desktopTabs, taskbarOrder]);

  const handleTaskbarSlotDrop = (targetKey: string, side: "before" | "after") => {
    if (!draggedSlotKey || draggedSlotKey === targetKey) return;
    const keys = orderedTaskbarSlots.map((s) => s.key);
    const filtered = keys.filter((k) => k !== draggedSlotKey);
    const destIdx = filtered.indexOf(targetKey);
    if (destIdx === -1) return;
    filtered.splice(side === "after" ? destIdx + 1 : destIdx, 0, draggedSlotKey);
    setTaskbarOrder(filtered);
    try {
      localStorage.setItem(TASKBAR_ORDER_KEY, JSON.stringify(filtered));
    } catch {}
  };

  const taskbarLayoutTransition = (settings.reduceAllMotion || settings.animateDock === false)
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 460, damping: 34, mass: 0.85 };

  const TASKBAR_BOUNCE_DURATION_SEC = 0.85;
  const TASKBAR_BOUNCE_TIMEOUT_MS = 920;
  const taskbarBounceKeyframes = {
    y: [0, -11, 2, -4, 0],
    scale: [1, 1.06, 0.98, 1.02, 1],
  };
  const taskbarBounceTransition = {
    duration: TASKBAR_BOUNCE_DURATION_SEC,
    times: [0, 0.32, 0.64, 0.84, 1],
    ease: "easeInOut" as const,
  };

  // Track newly opened app tabs to trigger an upward bounce animation on their taskbar icon
  const prevTabIdsRef = useRef<Set<string> | null>(null);
  const [bouncingKeys, setBouncingKeys] = useState<Record<string, boolean>>({});
  const bounceTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const triggerBounceForKey = useCallback((key: string) => {
    setBouncingKeys((prev) => ({ ...prev, [key]: true }));
    if (bounceTimersRef.current[key]) {
      clearTimeout(bounceTimersRef.current[key]);
    }
    bounceTimersRef.current[key] = setTimeout(() => {
      setBouncingKeys((prev) => {
        if (!prev[key]) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });
      delete bounceTimersRef.current[key];
    }, TASKBAR_BOUNCE_TIMEOUT_MS);
  }, []);

  useEffect(() => {
    const timers = bounceTimersRef.current;
    return () => {
      Object.values(timers).forEach((t) => clearTimeout(t));
    };
  }, []);

  useEffect(() => {
    const currentIds = new Set(desktopTabs.map((t) => t.id));
    if (prevTabIdsRef.current === null) {
      prevTabIdsRef.current = currentIds;
      return;
    }
    desktopTabs.forEach((tab) => {
      if (!prevTabIdsRef.current!.has(tab.id)) {
        const matchedPinned = pinnedApps.find((p) => routeMatchesPinned(tab.route, p));
        if (matchedPinned) {
          const matchedForPin = desktopTabs.filter((t) =>
            routeMatchesPinned(t.route, matchedPinned),
          );
          const key =
            matchedForPin.length > 1 && matchedForPin[0]?.id !== tab.id
              ? `tab:${tab.id}`
              : `pin:${matchedPinned.id}`;
          triggerBounceForKey(key);
        } else {
          triggerBounceForKey(`tab:${tab.id}`);
        }
      }
    });
    prevTabIdsRef.current = currentIds;
  }, [desktopTabs, pinnedApps, triggerBounceForKey]);

  // Pre-configured App Aspects matching TopBar Search UI
  const appAspects = useMemo(() => {
    const aspects: SearchAspectItem[] = [
      {
        id: "page-home",
        title: "Home",
        subtitle: "Open",
        startAppId: "app-home",
        keywords: "trang chủ home overview",
        type: "page",
        onSelect: () => onLaunchRoute("/"),
      },
      {
        id: "page-watch",
        title: "Watch",
        subtitle: "Open",
        startAppId: "app-watch",
        keywords: "live tv xem truyền hình trực tuyến watch",
        type: "page",
        onSelect: () => onLaunchRoute("/live-tv"),
      },
      {
        id: "page-news",
        title: "Feed",
        subtitle: "Open",
        startAppId: "app-feed",
        keywords: "tin tức bài viết news articles feed update blogs changelog cập nhật",
        type: "page",
        onSelect: () => onLaunchRoute("/news"),
      },
      {
        id: "page-channels",
        title: "Channels",
        subtitle: "Open",
        startAppId: "app-channels",
        keywords: "danh sách kênh channels channel directory",
        type: "page",
        onSelect: () => onLaunchRoute("/channels"),
      },
      {
        id: "page-favs",
        title: "Favorites",
        subtitle: "Open",
        startAppId: "app-favorites",
        keywords: "kênh yêu thích favorites favs",
        type: "page",
        onSelect: () => onLaunchRoute("/favorites"),
      },
      {
        id: "page-craftmine",
        title: "Craftmine",
        subtitle: "Open",
        startAppId: "app-craftmine",
        keywords: "minecraft preview web game",
        type: "page",
        onSelect: () => onLaunchRoute("/craftmine"),
      },
      {
        id: "page-photopea",
        title: "Photopea",
        subtitle: "Open",
        startAppId: "app-photopea",
        keywords: "photopea photoshop chỉnh sửa ảnh biên tập ảnh psd photo editor web app",
        type: "page",
        onSelect: () => onLaunchRoute("/photopea"),
      },
      {
        id: "page-photos",
        title: "Photos",
        subtitle: "Open",
        startAppId: "app-photos",
        keywords: "photos winui 3 pictures videos albums memories import onedrive icloud anh",
        type: "page",
        onSelect: () => onLaunchRoute("/photos"),
      },
      {
        id: "page-draws",
        title: "Ink Canvas",
        subtitle: "Open",
        startAppId: "app-draws",
        keywords: "ink canvas draws paint vẽ hội họa bút cọ sketch ms paint canvas",
        type: "page",
        onSelect: () => onLaunchRoute("/draws"),
      },
      {
        id: "page-notes",
        title: "Notes",
        subtitle: "Open",
        startAppId: "app-notes",
        keywords: "ghi chú soạn thảo notes office",
        type: "page",
        onSelect: () => onLaunchRoute("/notes"),
      },
      {
        id: "page-screenbox",
        title: "Screenbox",
        subtitle: "Open",
        startAppId: "app-screenbox",
        keywords:
          "screenbox screenbug vlc media player phát video âm thanh stream disc network equalizer open url",
        type: "page",
        onSelect: () => onLaunchRoute("/screenbox"),
      },
      {
        id: "page-camera",
        title: "Camera",
        subtitle: "Open",
        startAppId: "app-camera",
        keywords: "camera máy ảnh chụp ảnh camera rolls webcam snapshot photo insider",
        type: "page",
        onSelect: () => onLaunchRoute("/camera"),
      },
      {
        id: "page-calculator",
        title: "Calculator",
        subtitle: "Open",
        startAppId: "app-calculator",
        keywords: "calculator calc máy tính standard scientific math tính toán",
        type: "page",
        onSelect: () => onLaunchRoute("/calculator"),
      },
      {
        id: "page-weather",
        title: "Weather",
        subtitle: "Open",
        startAppId: "app-weather",
        keywords: "weather forecast thời tiết dự báo nhiệt độ mưa gió fluentweather",
        type: "page",
        onSelect: () => onLaunchRoute("/weather"),
      },
      {
        id: "page-clock",
        title: "Clock",
        subtitle: "Open",
        startAppId: "app-clock",
        keywords: "clock alarm timer stopwatch world clock focus sessions đồng hồ báo thức hẹn giờ",
        type: "page",
        onSelect: () => onLaunchRoute("/clock"),
      },
      {
        id: "page-file-explorer",
        title: "Flow Explorer",
        subtitle: "Open",
        startAppId: "app-file-explorer",
        keywords:
          "flow explorer file explorer files folders drives documents downloads pictures explorer tep tin thu muc",
        type: "page",
        onSelect: () => onLaunchRoute("/file-explorer"),
      },
      {
        id: "page-files-new",
        title: "Flow",
        subtitle: "Open",
        startAppId: "app-files-new",
        keywords:
          "flow files new onedrive modern explorer cloud sync local disk documents pictures tep tin moi",
        type: "page",
        onSelect: () => onLaunchRoute("/files-new"),
      },
      {
        id: "page-task-manager",
        title: "Task Manager",
        subtitle: "Open",
        startAppId: "app-task-manager",
        keywords:
          "task manager taskmgr processes performance cpu gpu memory disk network startup services tasks quan ly tac vu",
        type: "page",
        onSelect: () => onLaunchRoute("/task-manager"),
      },
      {
        id: "page-direct-command",
        title: "Direct Command",
        subtitle: "Open",
        startAppId: "app-direct-command",
        keywords:
          "direct command terminal cmd shell console prompt task-run element.exe vivetool winui 3 lenh",
        type: "page",
        onSelect: () => onLaunchRoute("/direct-command"),
      },
      {
        id: "page-notepad",
        title: "Slateboard",
        subtitle: "Open",
        startAppId: "app-notepad",
        keywords: "slateboard notepad text editor markdown plain text ghi chu winui 3",
        type: "page",
        onSelect: () => onLaunchRoute("/notepad"),
      },
      {
        id: "page-html-writer",
        title: "HTML Writer",
        subtitle: "Open",
        startAppId: "app-html-writer",
        keywords: "html writer code editor css js preview winui 3 viet chay html",
        type: "page",
        onSelect: () => onLaunchRoute("/html-writer"),
      },
      {
        id: "page-text-detector",
        title: "Screensight",
        subtitle: "Open",
        startAppId: "app-text-detector",
        keywords:
          "screensight text detector ocr screen capture scan copy find on screen snipping extract text trich xuat van ban man hinh",
        type: "page",
        onSelect: () => onLaunchRoute("/text-detector"),
      },
      {
        id: "page-project-odion",
        title: "Project Odion",
        subtitle: "Open",
        startAppId: "app-project-odion",
        keywords:
          "project odion settings cài đặt hệ thống preferences windows 11 system bluetooth network personalization",
        type: "page",
        onSelect: () => onLaunchRoute("/project-odion"),
      },
      {
        id: "page-watch-metro",
        title: "Watch (Metro)",
        subtitle: "Metro Full-Screen App",
        startAppId: "app-watch-metro",
        keywords: "watch metro full screen live tv channels truyen hinh",
        type: "page",
        onSelect: () => onLaunchRoute("/watch-metro"),
      },
      {
        id: "page-camera-metro",
        title: "Camera (Metro)",
        subtitle: "Metro Full-Screen App",
        startAppId: "app-camera-metro",
        keywords: "camera metro full screen photo webcam may anh",
        type: "page",
        onSelect: () => onLaunchRoute("/camera-metro"),
      },
      {
        id: "page-store-metro",
        title: "Sodium Store (Metro)",
        subtitle: "Metro Full-Screen App",
        startAppId: "app-store-metro",
        keywords: "store metro full screen apps install download cua hang",
        type: "page",
        onSelect: () => onLaunchRoute("/store-metro"),
      },
      {
        id: "page-photos-metro",
        title: "Photos (Metro)",
        subtitle: "Metro Full-Screen App",
        startAppId: "app-photos-metro",
        keywords: "photos metro full screen gallery albums pictures anh",
        type: "page",
        onSelect: () => onLaunchRoute("/photos-metro"),
      },
      {
        id: "page-html-writer-metro",
        title: "HTML Writer (Metro)",
        subtitle: "Metro Full-Screen App",
        startAppId: "app-html-writer-metro",
        keywords: "html writer metro full screen code editor css js preview",
        type: "page",
        onSelect: () => onLaunchRoute("/html-writer-metro"),
      },
      {
        id: "page-feedback-metro",
        title: "Feedback (Metro)",
        subtitle: "Metro Full-Screen App",
        startAppId: "app-feedback-metro",
        keywords: "feedback metro full screen hub report bug suggestion gop y",
        type: "page",
        onSelect: () => onLaunchRoute("/feedback-metro"),
      },
      {
        id: "page-slateboard-metro",
        title: "Slateboard (Metro)",
        subtitle: "Metro Full-Screen App",
        startAppId: "app-slateboard-metro",
        keywords: "slateboard notepad metro full screen text editor markdown",
        type: "page",
        onSelect: () => onLaunchRoute("/slateboard-metro"),
      },
      {
        id: "page-search",
        title: "Advanced Search Features",
        subtitle: "Open",
        startAppId: "app-search",
        keywords:
          "advanced search features spotlight search deep files regex commands calculator velocity",
        type: "page",
        onSelect: () => onLaunchRoute("/search"),
      },
      {
        id: "page-store",
        title: "Sodium Store",
        subtitle: "Open",
        startAppId: "app-store",
        keywords:
          "sodium store microsoft store apps install download updates games essentials productivity entertainment",
        type: "page",
        onSelect: () => onLaunchRoute("/store"),
      },
      {
        id: "flag-theme-toggle",
        title: "Dark / Light Mode",
        subtitle: "System Setting",
        keywords: "dark light mode theme sáng tối giao diện ban đêm ban ngày",
        type: "setting-toggle",
        customToggle: {
          checked: settings.theme === "light",
          onToggle: () => updateSetting("theme", settings.theme === "light" ? "dark" : "light"),
        },
        onSelect: () => onLaunchRoute("/project-odion"),
      },
      {
        id: "flag-mobile-mode",
        title: "Mobile mode",
        subtitle: "Control Center",
        keywords: "mobile mode phone touch ui responsive tablet taskbar clock",
        type: "setting-toggle",
        settingKey: "mobileMode",
        onSelect: () => updateSetting("mobileMode", !settings.mobileMode),
      },
      ...getViveFeatures().map((feat) => {
        const isEnabled = Boolean(settings[feat.key]);
        return {
          id: `vive-${String(feat.key)}`,
          title: feat.name,
          subtitle: `Velocity · ID ${feat.id} · ${isEnabled ? "Enabled" : "Disabled"}`,
          keywords: `${feat.name} ${feat.id} ${String(feat.key)} ${feat.description} vive velocity vivetool feature flag`,
          type: "setting-toggle" as const,
          settingKey: feat.key,
          onSelect: () => {
            const nextVal = !settings[feat.key];
            updateSetting(feat.key, nextVal);
            showAppToast(
              nextVal
                ? `Enabled ${feat.name} (ID ${feat.id})`
                : `Disabled ${feat.name} (ID ${feat.id})`,
              { source: "search" },
            );
          },
        };
      }),
      {
        id: "tool-direct-command",
        title: "Direct Command",
        subtitle: "Command Prompt UI",
        keywords: "direct command cmd terminal prompt cli vivetool session taskbar",
        type: "tool",
        logo: "/assets/aistudio/direct_command_6240d59d.png",
        onSelect: () => window.dispatchEvent(new CustomEvent("vplay:open-direct-command")),
      },
      {
        id: "tool-sodver",
        title: "About Sodium",
        subtitle: "Run command · sodver",
        startAppId: "app-sodver",
        keywords: "sodver winver about sodium version os build vnext system info",
        type: "tool",
        onSelect: () => onLaunchRoute("/sodver"),
      },
      {
        id: "flag-spatial-glass",
        title: "Spatial Glass & Blur (Acrylic)",
        subtitle: "System Setting",
        keywords: "settings spatial glass acrylic blur kính mờ hiệu ứng mờ",
        type: "setting-toggle",
        settingKey: "spatialGlass",
        onSelect: () => onLaunchRoute("/project-odion"),
      },
      {
        id: "flag-super-dark",
        title: "Super Dark Mode (OLED Black)",
        subtitle: "System Setting",
        keywords: "settings super dark mode oled black đen hoàn toàn",
        type: "setting-toggle",
        settingKey: "superDarkMode",
        onSelect: () => onLaunchRoute("/project-odion"),
      },
      {
        id: "action-toggle-sticky-widget",
        title: "Sticky Note Widget",
        subtitle: "Direct Action",
        keywords: "sticky note stickies ghi chú dán mở stickies",
        type: "setting-toggle",
        customToggle: {
          checked: isStickyVisible,
          onToggle: () => toggleSticky(),
        },
        onSelect: () => onLaunchRoute("/notes"),
      },
      {
        id: "action-create-new-note",
        title: "Tạo ghi chú mới (Create Note)",
        subtitle: "Direct Action",
        keywords: "tạo ghi chú mới create note new note notion apple notes",
        type: "setting-action",
        customAction: {
          label: "+ Tạo note",
          onAction: () => {
            createNote("Ghi chú mới", "<p></p>");
            onLaunchRoute("/notes");
            setIsSearchOpen(false);
          },
        },
        onSelect: () => {
          createNote("Ghi chú mới", "<p></p>");
          onLaunchRoute("/notes");
        },
      },
      {
        id: "flag-native-keyboard",
        title: "Touch keyboard",
        subtitle: "Insider Flags",
        keywords:
          "insider flags experimental touch keyboard native keyboard on-screen keyboard bàn phím cảm ứng",
        type: "setting-toggle",
        settingKey: "nativeKeyboard",
        onSelect: () => onLaunchRoute("/test"),
      },
      {
        id: "flag-fluent-icons",
        title: "Fluent icons (3D)",
        subtitle: "Insider Flags",
        keywords: "insider flags experimental fluent icons 3d icon biểu tượng",
        type: "setting-toggle",
        settingKey: "fluentIcons",
        onSelect: () => onLaunchRoute("/test"),
      },
      {
        id: "flag-developer-mode",
        title: "Developer Mode",
        subtitle: "Insider Flags",
        keywords: "developer mode chế độ nhà phát triển debug",
        type: "setting-toggle",
        settingKey: "developerMode",
        onSelect: () => onLaunchRoute("/test"),
      },
      {
        id: "tool-discord",
        title: "Discord Community",
        subtitle: "Open",
        startAppId: "app-discord",
        keywords: "community discord sodium",
        type: "tool",
        onSelect: () => window.open("https://discord.gg/wcdjaDDayK", "_blank"),
      },
    ];

    (channels || []).forEach((ch) => {
      aspects.push({
        id: `channel-${ch.id}`,
        title: ch.name,
        subtitle: ch.category || "Live Channel",
        keywords: `${ch.category} ${ch.shortName || ""} ${ch.slug}`,
        type: "channel",
        logo: ch.logo,
        onSelect: () => {
          onSelectChannel(ch);
          onLaunchRoute(`/live-tv?channel=${ch.slug}`);
        },
      });
    });

    NEWS_DATA.forEach((art) => {
      aspects.push({
        id: `article-${art.id}`,
        title: art.title,
        subtitle: "Sodium News",
        keywords: `${art.category} ${art.excerpt || ""}`,
        type: "news",
        onSelect: () => onLaunchRoute(`/article/${art.id}`),
      });
    });

    (notes || []).forEach((note) => {
      const plainText = stripHtml(note.content).trim();
      aspects.push({
        id: `note-${note.id}`,
        title: note.title.trim() || "Ghi chú không có tiêu đề",
        subtitle: `Note • ${formatRelativeTime(note.updatedAt)}`,
        keywords: `note notes ghi chú notion apple notes ${plainText}`,
        type: "note",
        customAction: {
          label: "Mở",
          onAction: () => {
            setActiveNoteId(note.id);
            saveToHistory(note.title, { subtitle: "Note", type: "note" });
            onLaunchRoute("/notes");
            setIsSearchOpen(false);
          },
        },
        onSelect: () => {
          setActiveNoteId(note.id);
          saveToHistory(note.title, { subtitle: "Note", type: "note" });
          onLaunchRoute("/notes");
        },
      });
    });

    (galleryItems || []).forEach((media) => {
      aspects.push({
        id: `gallery-${media.id}`,
        title: media.title,
        subtitle:
          media.type === "document"
            ? "Gallery Document"
            : media.type === "video"
              ? "Gallery Video"
              : media.type === "audio"
                ? "Gallery Audio"
                : "Gallery Image",
        keywords: `gallery ${media.type} ${media.tags ? media.tags.join(" ") : ""} ${media.description || ""}`,
        type: "gallery",
        logo: media.thumbnailUrl || (media.type === "image" ? media.url : undefined),
        customAction: {
          label: "Xem",
          onAction: () => {
            saveToHistory(media.title, { subtitle: "Photos", type: "gallery" });
            onLaunchRoute("/photos");
            setIsSearchOpen(false);
          },
        },
        onSelect: () => {
          saveToHistory(media.title, { subtitle: "Photos", type: "gallery" });
          onLaunchRoute("/photos");
        },
      });
    });

    return aspects.filter(
      (item) => !item.startAppId || !isAppUninstalled(item.startAppId, uninstalledAppIds),
    );
  }, [
    channels,
    onLaunchRoute,
    onSelectChannel,
    settings,
    updateSetting,
    isStickyVisible,
    toggleSticky,
    createNote,
    notes,
    galleryItems,
    setActiveNoteId,
    uninstalledAppIds,
  ]);

  // Random 7 suggested results when search input is empty: 2 apps, 2 channels, 1 file, 1 image, 1 folder
  const suggestedSearchItems: SearchAspectItem[] = useMemo(() => {
    void searchSuggestionSeed;
    return buildStartSearchSuggestions({
      channels,
      notes,
      galleryItems,
      developerMode: Boolean(settings.developerMode),
      uninstalledAppIds,
      onLaunchRoute,
      onSelectChannel,
      onSelectNote: setActiveNoteId,
    }).map((item) => ({
      id: item.id,
      title: item.title,
      subtitle: item.subtitle,
      type:
        item.category === "channel"
          ? "channel"
          : item.category === "image"
            ? "gallery"
            : item.category === "app"
              ? "page"
              : "tool",
      logo: item.logo,
      startAppId: item.startAppId,
      suggestionCategory: item.category,
      fileExt: item.fileExt,
      dragPayload: item.dragPayload,
      externalUrl: item.externalUrl,
      onSelect: item.onSelect,
    }));
  }, [
    searchSuggestionSeed,
    channels,
    notes,
    galleryItems,
    settings.developerMode,
    uninstalledAppIds,
    onLaunchRoute,
    onSelectChannel,
    setActiveNoteId,
  ]);

  const searchResults: SearchAspectItem[] = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      if (!showRecentHistory || searchHistory.length === 0) {
        return suggestedSearchItems;
      }
      return searchHistory.map((hist, idx) => ({
        id: `history-${idx}`,
        title: hist.query,
        subtitle: hist.subtitle || "Search history",
        type: "history" as const,
        logo: hist.logo,
        startAppId: hist.startAppId,
        timestamp: hist.timestamp,
        onSelect: () => {
          setSearchQuery(hist.query);
          saveToHistory(hist.query, {
            type: hist.type,
            logo: hist.logo,
            startAppId: hist.startAppId,
            subtitle: hist.subtitle,
            timestamp: hist.timestamp,
          });
          const found =
            appAspects.find((a) => a.title.toLowerCase() === hist.query.toLowerCase()) ||
            suggestedSearchItems.find((t) => t.title.toLowerCase() === hist.query.toLowerCase());
          if (found) {
            found.onSelect();
          }
          setIsSearchOpen(false);
          setShowAllResults(false);
        },
      }));
    }

    const matches: SearchAspectItem[] = [];

    searchHistory.forEach((hist, idx) => {
      if (hist.query.toLowerCase().includes(q)) {
        matches.push({
          id: `hist-match-${idx}`,
          title: hist.query,
          subtitle: hist.subtitle || "Search history",
          type: "history",
          logo: hist.logo,
          startAppId: hist.startAppId,
          timestamp: hist.timestamp,
          onSelect: () => {
            saveToHistory(hist.query, {
              type: hist.type,
              logo: hist.logo,
              startAppId: hist.startAppId,
              subtitle: hist.subtitle,
              timestamp: hist.timestamp,
            });
            const found =
              appAspects.find((a) => a.title.toLowerCase() === hist.query.toLowerCase()) ||
              suggestedSearchItems.find((t) => t.title.toLowerCase() === hist.query.toLowerCase());
            if (found) found.onSelect();
            setIsSearchOpen(false);
            setShowAllResults(false);
          },
        });
      }
    });

    const compactQ = q.replace(/\s+/g, "");
    appAspects.forEach((item) => {
      const titleLower = item.title.toLowerCase();
      const keywordsLower = (item.keywords || "").toLowerCase();
      const isVive = item.id.startsWith("vive-");
      if (
        titleLower.includes(q) ||
        keywordsLower.includes(q) ||
        (isVive &&
          compactQ.length > 0 &&
          (titleLower.replace(/\s+/g, "").includes(compactQ) ||
            keywordsLower.replace(/\s+/g, "").includes(compactQ)))
      ) {
        matches.push(item);
      }
    });

    // Prioritize exact/prefix Velocity feature name or ID matches right at the top
    const exactViveMatches: SearchAspectItem[] = [];
    const otherMatches: SearchAspectItem[] = [];
    for (const m of matches) {
      if (m.id.startsWith("vive-")) {
        const titleCompact = m.title.toLowerCase().replace(/\s+/g, "");
        const idMatch = m.subtitle.match(/ID\s+(\d{8})/)?.[1] || "";
        if (
          idMatch === q ||
          idMatch.startsWith(q) ||
          titleCompact === compactQ ||
          titleCompact.startsWith(compactQ)
        ) {
          exactViveMatches.push(m);
          continue;
        }
      }
      otherMatches.push(m);
    }
    matches.length = 0;
    matches.push(...exactViveMatches, ...otherMatches);

    if (q === "sodver" || q.startsWith("sodv") || q === "winver") {
      const sodverIdx = matches.findIndex((m) => m.id === "tool-sodver");
      if (sodverIdx > 0) {
        const [sodverItem] = matches.splice(sodverIdx, 1);
        matches.unshift(sodverItem);
      }
    }

    if (matches.length === 0 && q) {
      return [
        {
          id: "web-google",
          title: "Find on Google",
          subtitle: `Search "${searchQuery.trim()}" on Google`,
          type: "web-search" as const,
          externalUrl: `https://www.google.com/search?q=${encodeURIComponent(searchQuery.trim())}`,
          onSelect: () => {
            window.open(
              `https://www.google.com/search?q=${encodeURIComponent(searchQuery.trim())}`,
              "_blank",
            );
            saveToHistory(searchQuery.trim(), { subtitle: "Find on Google", type: "web-search" });
            setIsSearchOpen(false);
            setShowAllResults(false);
          },
        },
        {
          id: "web-coccoc",
          title: "Find on Cốc Cốc Search",
          subtitle: `Search "${searchQuery.trim()}" on Cốc Cốc`,
          type: "web-search" as const,
          externalUrl: `https://coccoc.com/search?query=${encodeURIComponent(searchQuery.trim())}`,
          onSelect: () => {
            window.open(
              `https://coccoc.com/search?query=${encodeURIComponent(searchQuery.trim())}`,
              "_blank",
            );
            saveToHistory(searchQuery.trim(), {
              subtitle: "Find on Cốc Cốc Search",
              type: "web-search",
            });
            setIsSearchOpen(false);
            setShowAllResults(false);
          },
        },
        {
          id: "web-bing",
          title: "Find on Bing",
          subtitle: `Search "${searchQuery.trim()}" on Bing`,
          type: "web-search" as const,
          externalUrl: `https://www.bing.com/search?q=${encodeURIComponent(searchQuery.trim())}`,
          onSelect: () => {
            window.open(
              `https://www.bing.com/search?q=${encodeURIComponent(searchQuery.trim())}`,
              "_blank",
            );
            saveToHistory(searchQuery.trim(), { subtitle: "Find on Bing", type: "web-search" });
            setIsSearchOpen(false);
            setShowAllResults(false);
          },
        },
      ];
    }

    return matches;
  }, [searchQuery, searchHistory, appAspects, suggestedSearchItems, showRecentHistory]);

  const isWebSearch = Boolean(
    searchQuery.trim() && searchResults.length > 0 && searchResults[0]?.type === "web-search",
  );

  const handleClearAllWithAnimation = () => {
    if (isClearingHistory || searchHistory.length === 0) return;
    setIsClearingHistory(true);
    const count = showAllResults ? searchResults.length : Math.min(searchResults.length, 6);
    const totalDuration = Math.max(count * 45 + 260, 320);

    setTimeout(() => {
      clearAllHistory();
      setIsClearingHistory(false);
      setShowAllResults(false);
      setShowRecentHistory(false);
      setSearchSuggestionSeed((s) => s + 1);
    }, totalDuration);
  };

  const handleSelectSearchResult = (item: SearchAspectItem) => {
    saveToHistory(item.title, {
      type: item.type,
      logo: item.logo,
      startAppId:
        item.startAppId || (item.suggestionCategory === "folder" ? "app-file-explorer" : undefined),
      subtitle: item.subtitle,
    });
    item.onSelect();
    if (item.id.startsWith("vive-")) {
      return;
    }
    setIsSearchOpen(false);
    setShowAllResults(false);
    setSearchQuery("");
  };

  const getRecentSearchIcon = (query: string, logo?: string) => {
    if (logo) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <img src={logo} alt="" className="w-6.5 h-6.5 object-contain rounded-[4px]" />
        </div>
      );
    }

    const q = query.trim().toLowerCase();
    const cleanQ = q.replace(/[-_\s]/g, "");

    const matchedChannel = channels.find((c) => {
      const cName = c.name.toLowerCase().replace(/[-_\s]/g, "");
      const cShort = c.shortName ? c.shortName.toLowerCase().replace(/[-_\s]/g, "") : "";
      const cSlug = c.slug.toLowerCase().replace(/[-_\s]/g, "");
      return (
        cleanQ === cName ||
        cleanQ === cSlug ||
        (cShort && cleanQ === cShort) ||
        cleanQ.includes(cName) ||
        (cShort && cleanQ.includes(cShort)) ||
        cName.includes(cleanQ) ||
        (cShort && cShort.includes(cleanQ))
      );
    });
    if (matchedChannel?.logo) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <img
            src={matchedChannel.logo}
            alt=""
            className="w-6.5 h-6.5 object-contain rounded-[4px]"
          />
        </div>
      );
    }

    if (
      q.includes("file explorer") ||
      q.includes("explorer") ||
      q.includes("thu muc") ||
      q.includes("tệp tin")
    ) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DFileExplorerIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (
      q.includes("minecraft") ||
      q.includes("craftmine") ||
      q.includes("game") ||
      q.includes("play") ||
      q.includes("chơi")
    ) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DCraftmineIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (
      q.includes("calculator") ||
      q.includes("calc") ||
      q.includes("máy tính") ||
      q.includes("math")
    ) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DCalculatorIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (
      q.includes("clock") ||
      q.includes("alarm") ||
      q.includes("timer") ||
      q.includes("stopwatch") ||
      q.includes("đồng hồ") ||
      q.includes("báo thức")
    ) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DClockIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (
      q.includes("mail") ||
      q.includes("calendar") ||
      q.includes("email") ||
      q.includes("outlook")
    ) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DMailIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (q.includes("maps") || q.includes("map") || q.includes("bản đồ")) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DMapsIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (
      q.includes("notepad") ||
      q.includes("notes") ||
      q.includes("note") ||
      q.includes("ghi chú")
    ) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DNotesIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (
      q.includes("tv") ||
      q.includes("watch") ||
      q.includes("live") ||
      q.includes("vtv") ||
      q.includes("htv") ||
      q.includes("stream")
    ) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DWatchIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (
      q.includes("news") ||
      q.includes("article") ||
      q.includes("thời sự") ||
      q.includes("tin tức") ||
      q.includes("feed")
    ) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DArticlesIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (
      q.includes("photo") ||
      q.includes("gallery") ||
      q.includes("image") ||
      q.includes("ảnh") ||
      q.includes("album") ||
      q.includes("memories")
    ) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DGalleryIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (
      q.includes("draw") ||
      q.includes("paint") ||
      q.includes("vẽ") ||
      q.includes("sketch") ||
      q.includes("canvas")
    ) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DDrawsIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (q.includes("photopea") || q.includes("photoshop") || q.includes("psd")) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DPhotopeaIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (q.includes("screenbug") || q.includes("vlc") || q.includes("screenbox")) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DScreenbugIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (
      q.includes("setting") ||
      q.includes("cài đặt") ||
      q.includes("experimental") ||
      q.includes("flag")
    ) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DSettingsIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (q.includes("update") || q.includes("cập nhật")) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DUpdatesIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (q.includes("discord")) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DDiscordIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (q.includes("home") || q.includes("trang chủ")) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <FluentHomeIcon className="w-6 h-6" />
        </div>
      );
    }

    return (
      <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
        <Fluent3DFolderSearchIcon className="w-7 h-7 drop-shadow-sm" />
      </div>
    );
  };

  const renderItemIcon = (item: SearchAspectItem) => {
    if (item.id === "trending-vtv1-hd" || item.title === "VTV1 HD") {
      const vtv1Logo =
        channels.find((c) => c.slug.includes("vtv1") || c.name.toLowerCase().includes("vtv1"))
          ?.logo ||
        "https://img.vtvprime.vn/CK-rS1WbUz0mcRIodGxvvpqXiQB6XhphIkl2z7F_S_4/rs:fit:836:468/czM6Ly9wcmQtc24taW1hZ2VzL2NoYW5uZWwvM2ZlMDdhZmQtYzIyZS00M2QwLTgyZTgtOWNkMGUyYTc3ZTRkLnBuZw==.png";
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <img src={vtv1Logo} alt="VTV1 HD" className="w-7 h-7 object-contain rounded-[4px]" />
        </div>
      );
    }
    if (item.id === "trending-craftmine" || item.title === "The Craftmine") {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DCraftmineIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (item.id === "trending-memories" || item.title === "View memories") {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DGalleryIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (item.id === "trending-settings" || item.title === "Flag experimental") {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DSettingsIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }

    if (item.type === "web-search") {
      if (item.id === "web-google") {
        return (
          <div className="w-8.5 h-8.5 rounded-full bg-[#4285F4]/10 dark:bg-[#4285F4]/20 flex items-center justify-center shrink-0">
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
          </div>
        );
      }
      if (item.id === "web-coccoc") {
        return (
          <div className="w-8.5 h-8.5 rounded-full bg-[#189947]/10 dark:bg-[#189947]/20 flex items-center justify-center shrink-0">
            <div className="w-6 h-6 rounded-full bg-[#189947] flex items-center justify-center text-white font-bold text-xs shadow-xs">
              C
            </div>
          </div>
        );
      }
      if (item.id === "web-bing") {
        return (
          <div className="w-8.5 h-8.5 rounded-full bg-[#008373]/10 dark:bg-[#008373]/20 flex items-center justify-center shrink-0">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="#008373">
              <path d="M5 3v18l5.5-3.2L15 21l4-2.3V11l-8.5-3.2V3L5 3zm6 6.8l5 1.9v4.9l-2.4 1.4-2.6-1.5V9.8z" />
            </svg>
          </div>
        );
      }
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <div className="w-7 h-7 rounded-full bg-[#005fb8]/10 dark:bg-[#4cc2ff]/15 flex items-center justify-center text-[#005fb8] dark:text-[#4cc2ff] shadow-xs">
            <Globe className="w-4 h-4" />
          </div>
        </div>
      );
    }

    if (item.type === "history") {
      return getRecentSearchIcon(item.title, item.logo);
    }

    if (item.logo) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <img src={item.logo} alt="" className="w-6.5 h-6.5 object-contain rounded-[4px]" />
        </div>
      );
    }

    if (item.type === "note") {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          {settings.newFluentIcons ? (
            <FluentRegularBadgeIcon
              glyph="notebook"
              sizeClass="w-7 h-7"
              accentClass="bg-amber-500/15 text-amber-600 dark:text-amber-400"
            />
          ) : (
            <Fluent3DNotesIcon className="w-7 h-7 drop-shadow-sm" />
          )}
        </div>
      );
    }

    if (item.type === "gallery") {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          {settings.newFluentIcons ? (
            <FluentRegularBadgeIcon
              glyph="imageMultiple"
              sizeClass="w-7 h-7"
              accentClass="bg-cyan-500/15 text-cyan-600 dark:text-cyan-400"
            />
          ) : (
            <Fluent3DGalleryIcon className="w-7 h-7 drop-shadow-sm" />
          )}
        </div>
      );
    }

    if (
      item.type === "setting-toggle" ||
      item.type === "setting" ||
      item.type === "setting-action"
    ) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          {settings.newFluentIcons ? (
            <FluentRegularBadgeIcon
              glyph={item.id.startsWith("vive-") ? "beaker" : "settings"}
              sizeClass="w-7 h-7"
              accentClass={
                item.id.startsWith("vive-")
                  ? "bg-violet-500/15 text-violet-600 dark:text-violet-400"
                  : undefined
              }
            />
          ) : (
            <Fluent3DSettingsIcon className="w-7 h-7 drop-shadow-sm" />
          )}
        </div>
      );
    }

    if (item.type === "news") {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          {settings.newFluentIcons ? (
            <FluentRegularBadgeIcon glyph="news" sizeClass="w-7 h-7" />
          ) : (
            <Fluent3DArticlesIcon className="w-7 h-7 drop-shadow-sm" />
          )}
        </div>
      );
    }

    if (item.type === "channel") {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          {settings.newFluentIcons ? (
            <FluentRegularBadgeIcon glyph="moviesAndTv" sizeClass="w-7 h-7" />
          ) : (
            <Fluent3DWatchPreviewIcon className="w-7 h-7 drop-shadow-sm" />
          )}
        </div>
      );
    }

    return (
      <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
        {settings.newFluentIcons ? (
          <FluentRegularBadgeIcon glyph="folderSearch" sizeClass="w-7 h-7" />
        ) : (
          <Fluent3DFolderSearchIcon className="w-7 h-7 drop-shadow-sm" />
        )}
      </div>
    );
  };

  const showTooltip = (label: string, e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setHoverTooltip({
      label,
      left: rect.left + rect.width / 2,
      top: rect.top + rect.height / 2,
    });
  };

  const taskbarHideOffset = taskbarThickness + effectiveTaskbarBottom + 16;
  const hiddenAxisPose =
    taskbarLocation === "top"
      ? { x: 0, y: -taskbarHideOffset }
      : taskbarLocation === "left"
        ? { x: -taskbarHideOffset, y: 0 }
        : taskbarLocation === "right"
          ? { x: taskbarHideOffset, y: 0 }
          : { x: 0, y: taskbarHideOffset };

  const startButtonEl = (
    <motion.button
      id="btn-taskbar-start"
      type="button"
      layout="position"
      transition={{ layout: taskbarLayoutTransition }}
      onClick={() => {
        setIsWidgetsOpen(false);
        setIsQuickSettingsOpen(false);
        setIsTrayOverflowOpen(false);
        setIsTaskViewOpen(false);
        setIsSearchOpen(false);
        onCloseDirectCommand();
        onToggleStartMenu();
      }}
      onMouseEnter={(e) => {
        if (!isMobileMode) showTooltip("Start", e);
      }}
      onMouseLeave={() => setHoverTooltip(null)}
      aria-label="Start"
      aria-expanded={isStartMenuOpen}
      className={`taskbar-press-btn ${
        isMobileMode
          ? "min-w-[60px] h-[42px] rounded-[10px]"
          : isSunValleyLayout
            ? "w-[48px] h-full rounded-none"
            : `${btnSizeClass} rounded-[6px]`
      } flex items-center justify-center shrink-0 transition-colors duration-150 cursor-pointer border-none ${
        isStartMenuOpen
          ? isSunValleyLayout
            ? "bg-black/[0.08] dark:bg-white/[0.12]"
            : "bg-black/10 dark:bg-white/[0.14]"
          : "hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
      }`}
    >
      <span className="taskbar-press-icon inline-flex items-center justify-center">
        {isSunValleyLayout ? (
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="w-[17px] h-[17px] text-[#111827] dark:text-white select-none pointer-events-none"
            fill="currentColor"
          >
            <path d="M3 5.45 10.94 4.3v7.23H3V5.45Zm0 13.1 7.94 1.15v-7.17H3v6.02Zm8.88 1.29L21 21.17v-8.64h-9.12v7.31Zm0-15.68v7.37H21V2.83l-9.12 1.33Z" />
          </svg>
        ) : (
          <img
            src="/assets/aistudio/image_3602759f.png"
            alt="Start"
            draggable={false}
            className={`${isMobileMode ? "w-[25px] h-[25px]" : startIconSizeClass} object-contain select-none pointer-events-none`}
          />
        )}
      </span>
    </motion.button>
  );

  return (
    <>
      {!isHiddenByMetroFullscreen && isMobileMode && (
        <motion.header
          id="windows-mobile-topbar"
          role="region"
          aria-label="Sodium Mobile Status Bar"
          initial={(settings.reduceAllMotion || settings.animateDock === false) ? false : { x: 0, y: -(MOBILE_TOP_BAR_HEIGHT_PX + 12) }}
          animate={
            isDesktopRevealed ? { x: 0, y: 0 } : { x: 0, y: -(MOBILE_TOP_BAR_HEIGHT_PX + 12) }
          }
          transition={
            (settings.reduceAllMotion || settings.animateDock === false)
              ? { duration: 0 }
              : {
                  duration: 0.48,
                  delay: isDesktopRevealed ? 0.1 : 0,
                  ease: [0.22, 1, 0.36, 1],
                }
          }
          style={{
            height: `${MOBILE_TOP_BAR_HEIGHT_PX}px`,
            top: "0px",
            left: "0px",
            right: "0px",
            backgroundColor: isLightMode ? "rgba(226, 233, 243, 0.80)" : "rgba(28, 30, 36, 0.84)",
            backdropFilter: "blur(36px) saturate(165%)",
            WebkitBackdropFilter: "blur(36px) saturate(165%)",
            borderBottom: isLightMode
              ? "1px solid rgba(0, 0, 0, 0.06)"
              : "1px solid rgba(255, 255, 255, 0.07)",
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setHoverTooltip(null);
            setTaskMenu(null);
            setTaskbarContextMenu({ x: e.clientX, y: e.clientY });
          }}
          className={`fixed z-[9000] px-2.5 flex items-center justify-between select-none text-[#111827] dark:text-white ${
            isDesktopRevealed ? "" : "pointer-events-none"
          }`}
        >
          <div className="flex items-center gap-1 min-w-0">
            <TaskbarClock
              clockTextSizeClass={clockTextSizeClass}
              heightClass="h-[28px]"
              isMobileTopBar
              onClick={() => {
                onCloseDirectCommand();
                setIsTrayOverflowOpen(false);
                setIsSearchOpen(false);
                setIsTaskViewOpen(false);
                setIsQuickSettingsOpen((prev) => !prev);
              }}
            />
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <div className="relative">
              <button
                id="btn-taskbar-tray-overflow"
                type="button"
                onClick={() => {
                  onCloseDirectCommand();
                  setIsQuickSettingsOpen(false);
                  setIsTrayOverflowOpen((prev) => !prev);
                }}
                aria-label="Show hidden icons"
                className="taskbar-press-btn w-7 h-[28px] rounded-[7px] flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.09] transition-colors cursor-pointer border-none"
              >
                <span className="taskbar-press-icon inline-flex items-center justify-center">
                  <FluentAdaptiveIcon
                    glyph="chevronDown"
                    legacy={
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${isTrayOverflowOpen ? "rotate-180" : ""}`}
                      />
                    }
                    className={`w-3.5 h-3.5 transition-transform ${isTrayOverflowOpen ? "rotate-180" : ""}`}
                  />
                </span>
              </button>

              <AnimatePresence>
                {isTrayOverflowOpen && (
                  <motion.div
                    ref={trayOverflowRef}
                    initial={{ opacity: 0, y: -10, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.96 }}
                    transition={{ duration: 0.14 }}
                    style={{
                      top: `${MOBILE_TOP_BAR_HEIGHT_PX + 8}px`,
                      right: "12px",
                      backgroundColor: isLightMode
                        ? "rgba(245, 245, 247, 0.92)"
                        : "rgba(30, 32, 37, 0.92)",
                      backdropFilter: "blur(28px)",
                    }}
                    className="fixed w-[210px] p-1.5 rounded-[12px] border border-black/10 dark:border-white/[0.12] shadow-2xl space-y-0.5 z-[9500]"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        updateSetting("nativeKeyboard", !settings.nativeKeyboard);
                        setIsTrayOverflowOpen(false);
                      }}
                      className="w-full h-10 px-3 rounded-[8px] flex items-center gap-2.5 text-[12.5px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer text-left border-none"
                    >
                      <FluentAdaptiveIcon
                        glyph="keyboard"
                        legacy={<Keyboard className="w-4 h-4" />}
                        className="w-4 h-4"
                      />
                      <span>
                        {settings.nativeKeyboard ? "Hide touch keyboard" : "Touch keyboard"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onLaunchRoute(
                          getEffectiveDefaultSettingsRoute(Boolean(settings.settingsImmersive)),
                        );
                        setIsTrayOverflowOpen(false);
                      }}
                      className="w-full h-10 px-3 rounded-[8px] flex items-center gap-2.5 text-[12.5px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer text-left border-none"
                    >
                      <FluentAdaptiveIcon
                        glyph="settings"
                        legacy={<SettingsIcon className="w-4 h-4" />}
                        className="w-4 h-4"
                      />
                      <span>SodiumOS Settings</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateSetting("mobileMode", false);
                        setIsTrayOverflowOpen(false);
                      }}
                      className="w-full h-10 px-3 rounded-[8px] flex items-center gap-2.5 text-[12.5px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer text-left border-none"
                    >
                      <FluentAdaptiveIcon
                        glyph="desktop"
                        legacy={<Monitor className="w-4 h-4" />}
                        className="w-4 h-4"
                      />
                      <span>Switch to Desktop mode</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              id="btn-taskbar-quick-settings"
              type="button"
              onClick={() => {
                onCloseDirectCommand();
                setIsTrayOverflowOpen(false);
                setIsSearchOpen(false);
                setIsTaskViewOpen(false);
                setIsQuickSettingsOpen((prev) => !prev);
              }}
              aria-label="Quick settings"
              className={`taskbar-press-btn h-[28px] px-2.5 rounded-[7px] flex items-center transition-colors cursor-pointer border-none ${
                isQuickSettingsOpen
                  ? "bg-black/10 dark:bg-white/[0.14]"
                  : "hover:bg-black/[0.06] dark:hover:bg-white/[0.09]"
              }`}
            >
              <span className="taskbar-press-icon inline-flex items-center gap-2">
                {pcQuickState.airplaneMode ? (
                  <FluentAdaptiveIcon
                    glyph="wifiOff"
                    legacy={<Plane className="w-3.5 h-3.5" />}
                    className="w-3.5 h-3.5"
                  />
                ) : (
                  <FluentAdaptiveIcon
                    glyph="wifi"
                    legacy={<Wifi className="w-3.5 h-3.5" />}
                    className="w-3.5 h-3.5"
                  />
                )}
                {isMuted ? (
                  <FluentAdaptiveIcon
                    glyph="speakerMute"
                    legacy={<VolumeX className="w-3.5 h-3.5" />}
                    className="w-3.5 h-3.5"
                  />
                ) : (
                  <FluentAdaptiveIcon
                    glyph="speaker"
                    legacy={<Volume2 className="w-3.5 h-3.5" />}
                    className="w-3.5 h-3.5"
                  />
                )}
              </span>
            </button>

            <button
              id="btn-taskbar-direct-command"
              type="button"
              onClick={() => {
                onCloseStartMenu();
                setIsSearchOpen(false);
                setIsQuickSettingsOpen(false);
                setIsTrayOverflowOpen(false);
                setIsTaskViewOpen(false);
                onToggleDirectCommand();
              }}
              aria-label="Direct Command"
              aria-expanded={isDirectCommandOpen}
              className={`taskbar-press-btn w-[28px] h-[28px] rounded-[7px] flex items-center justify-center shrink-0 transition-colors duration-150 cursor-pointer border-none ${
                isDirectCommandOpen
                  ? "bg-black/10 dark:bg-white/[0.14]"
                  : "hover:bg-black/[0.06] dark:hover:bg-white/[0.09]"
              }`}
            >
              <span className="taskbar-press-icon inline-flex items-center justify-center">
                <FluentAdaptiveIcon
                  glyph="windowConsole"
                  legacy={
                    <img
                      src="/assets/aistudio/direct_command_6240d59d.png"
                      alt="Direct Command"
                      draggable={false}
                      className="w-[18px] h-[18px] object-contain select-none pointer-events-none"
                    />
                  }
                  className="w-[18px] h-[18px] text-[#111827] dark:text-white"
                />
              </span>
            </button>
          </div>
        </motion.header>
      )}

      {!isHiddenByMetroFullscreen && (
        <motion.footer
          id="windows-taskbar"
          role="region"
          aria-label="Sodium Taskbar"
          data-sun-valley-layout={isSunValleyLayout ? "true" : undefined}
          data-christmas-garland={isChristmasGarland ? "true" : undefined}
          initial={(settings.reduceAllMotion || settings.animateDock === false) ? false : hiddenAxisPose}
          animate={isDesktopRevealed ? { x: 0, y: 0 } : hiddenAxisPose}
          transition={
            (settings.reduceAllMotion || settings.animateDock === false)
              ? { duration: 0 }
              : {
                  duration: 0.48,
                  delay: isDesktopRevealed ? 0.1 : 0,
                  ease: [0.22, 1, 0.36, 1],
                }
          }
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setHoverTooltip(null);
            setTaskMenu(null);
            setTaskbarContextMenu({ x: e.clientX, y: e.clientY });
          }}
          style={{
            height: isVertical ? undefined : `${taskbarThickness}px`,
            width: isVertical ? `${taskbarThickness}px` : undefined,
            bottom:
              taskbarLocation === "bottom"
                ? `${effectiveTaskbarBottom}px`
                : isVertical
                  ? isFloating
                    ? "12px"
                    : "0px"
                  : undefined,
            top:
              taskbarLocation === "top"
                ? `${effectiveTaskbarBottom}px`
                : isVertical
                  ? isFloating
                    ? "12px"
                    : "0px"
                  : undefined,
            left:
              taskbarLocation === "left"
                ? `${effectiveTaskbarBottom}px`
                : !isVertical
                  ? isFloating
                    ? "12px"
                    : "0px"
                  : undefined,
            right:
              taskbarLocation === "right"
                ? `${effectiveTaskbarBottom}px`
                : !isVertical
                  ? isFloating
                    ? "12px"
                    : "0px"
                  : undefined,
            borderRadius:
              isSunValleyLayout || isSplitFloating ? "0px" : isFloating ? "10px" : "0px",
            backgroundColor: isSplitFloating
              ? "transparent"
              : isSunValleyLayout
                ? isLightMode
                  ? "rgba(235, 236, 239, 0.90)"
                  : "rgba(24, 24, 26, 0.92)"
                : isLightMode
                  ? "rgba(226, 233, 243, 0.76)"
                  : "rgba(28, 30, 36, 0.80)",
            backdropFilter: isSplitFloating ? "none" : "blur(36px) saturate(165%)",
            WebkitBackdropFilter: isSplitFloating ? "none" : "blur(36px) saturate(165%)",
            border: "none",
            borderTop: isSunValleyLayout
              ? isLightMode
                ? "1px solid rgba(0, 0, 0, 0.08)"
                : "1px solid rgba(255, 255, 255, 0.08)"
              : undefined,
            outline: "none",
            boxShadow: "none",
          }}
          className={`fixed z-[9000] border-0 outline-none flex ${
            isMobileMode
              ? "flex-row items-center justify-center px-4"
              : isVertical
                ? `flex-col items-center justify-between ${isSplitFloating ? "py-0 px-0 gap-2.5" : "py-2 px-1"}`
                : `flex-row items-center justify-between ${
                    isSplitFloating
                      ? "px-0 gap-2 sm:gap-3"
                      : isSunValleyLayout
                        ? "px-0 pr-1.5"
                        : "px-2 sm:px-3"
                  }`
          } select-none text-[#111827] dark:text-white transition-[left,right,top,bottom,border-radius,height,width,box-shadow] duration-200 ease-out ${
            isFloating ? "windows-taskbar-floating" : ""
          } ${isSplitFloating ? "windows-taskbar-split pointer-events-none" : ""} ${
            isDesktopRevealed ? "" : "pointer-events-none"
          }`}
        >
          {/* 1. Left / Top: Weather Widget (hidden in SunValleyLayout; standalone island when Split taskbar is active) */}
          {!isMobileMode && !isSunValleyLayout && (!isLeftAligned || isSplitFloating) && (
            <div
              style={
                isSplitFloating
                  ? {
                      backgroundColor: isLightMode
                        ? "rgba(226, 233, 243, 0.76)"
                        : "rgba(28, 30, 36, 0.80)",
                      backdropFilter: "blur(36px) saturate(165%)",
                      WebkitBackdropFilter: "blur(36px) saturate(165%)",
                      borderRadius: "10px",
                    }
                  : undefined
              }
              onContextMenu={
                isSplitFloating
                  ? (e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setHoverTooltip(null);
                      setTaskMenu(null);
                      setTaskbarContextMenu({ x: e.clientX, y: e.clientY });
                    }
                  : undefined
              }
              className={
                isSplitFloating
                  ? `windows-taskbar-split-island pointer-events-auto flex items-center shrink-0 ${
                      isVertical ? "w-full justify-center p-1" : "h-full px-1.5"
                    }`
                  : "contents"
              }
            >
              <button
                id="btn-taskbar-weather"
                type="button"
                onClick={handleToggleWidgets}
                onMouseEnter={handleWeatherMouseEnter}
                onMouseLeave={handleWeatherMouseLeave}
                aria-expanded={isWidgetsOpen}
                className={`taskbar-press-btn ${
                  isVertical
                    ? "flex flex-col items-center justify-center w-full py-1 px-0.5"
                    : `${isSplitFloating ? "flex" : "hidden md:flex"} items-center ${isFloating ? (taskbarScale === "small" ? "h-[32px]" : "h-[38px]") : "h-[40px]"} px-2.5`
                } rounded-[6px] transition-colors duration-150 cursor-pointer border-0 outline-none focus:outline-none shrink-0 text-left ${
                  isWidgetsOpen
                    ? "bg-black/[0.08] dark:bg-white/[0.12]"
                    : "hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
                }`}
              >
                {isVertical ? (
                  <span className="taskbar-press-icon flex flex-col items-center gap-0.5">
                    <div
                      id="windows-taskbar-weather-sun"
                      className="w-7 h-7 shrink-0 flex items-center justify-center"
                    >
                      <TaskbarWeatherIcon
                        temp={activeCityWeather.temp}
                        condition={activeCityWeather.condition}
                        weatherCode={activeCityWeather.weatherCode}
                        isDay={activeCityWeather.isDay}
                        className="w-7 h-7"
                      />
                    </div>
                    <span className="text-[10px] font-medium tabular-nums leading-none">
                      {activeCityWeather.temp}°
                    </span>
                  </span>
                ) : (
                  <span className="taskbar-press-icon flex items-center gap-2.5">
                    <div
                      id="windows-taskbar-weather-sun"
                      className={`${taskbarScale === "small" ? "w-7 h-7" : "w-8 h-8"} shrink-0 flex items-center justify-center`}
                    >
                      <TaskbarWeatherIcon
                        temp={activeCityWeather.temp}
                        condition={activeCityWeather.condition}
                        weatherCode={activeCityWeather.weatherCode}
                        isDay={activeCityWeather.isDay}
                        className={taskbarScale === "small" ? "w-7 h-7" : "w-8 h-8"}
                      />
                    </div>
                    <div className="leading-tight">
                      <div className="text-[12px] font-medium tabular-nums">
                        {activeCityWeather.temp}°C
                      </div>
                      <div className="hidden sm:block text-[11px] text-black/65 dark:text-white/70">
                        {activeCityWeather.conditionLabel}
                      </div>
                    </div>
                  </span>
                )}
              </button>
            </div>
          )}

          {/* 2. Main Cluster: Start + Search + Task View + App Icons (or Mobile: Search - Start - Task View) */}
          <LayoutGroup id="windows-taskbar-icons">
            <div
              style={
                isSplitFloating
                  ? {
                      backgroundColor: isLightMode
                        ? "rgba(226, 233, 243, 0.76)"
                        : "rgba(28, 30, 36, 0.80)",
                      backdropFilter: "blur(36px) saturate(165%)",
                      WebkitBackdropFilter: "blur(36px) saturate(165%)",
                      borderRadius: "10px",
                    }
                  : undefined
              }
              onContextMenu={
                isSplitFloating
                  ? (e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setHoverTooltip(null);
                      setTaskMenu(null);
                      setTaskbarContextMenu({ x: e.clientX, y: e.clientY });
                    }
                  : undefined
              }
              className={
                isMobileMode
                  ? "flex items-center justify-center gap-7 w-full max-w-[340px] mx-auto"
                  : `flex items-center ${isSunValleyLayout ? "gap-0 h-full" : "gap-1"} ${
                      isSplitFloating
                        ? `windows-taskbar-split-island pointer-events-auto ${
                            isVertical
                              ? `flex-col w-full flex-none max-h-[60vh] overflow-y-auto overflow-x-hidden no-scrollbar py-1.5 px-1 justify-center`
                              : `sm:gap-1.5 h-full px-1.5 sm:px-2 min-w-0 max-w-full max-md:overflow-x-auto md:overflow-visible no-scrollbar ${
                                  isLeftAligned
                                    ? "justify-start mr-auto flex-none"
                                    : "justify-center flex-none md:absolute md:left-1/2 md:-translate-x-1/2"
                                }`
                          }`
                        : isVertical
                          ? `flex-col w-full flex-1 min-h-0 max-h-full overflow-y-auto overflow-x-hidden no-scrollbar ${
                              isLeftAligned ? "justify-start" : "justify-center"
                            }`
                          : `${isSunValleyLayout ? "gap-0" : "sm:gap-1.5"} flex-1 min-w-0 max-w-full max-md:overflow-x-auto md:overflow-visible no-scrollbar ${
                              isLeftAligned
                                ? "justify-start"
                                : "justify-center md:flex-none md:absolute md:left-1/2 md:-translate-x-1/2"
                            }`
                    }`
              }
            >
              {/* Desktop order: Start first */}
              {!isMobileMode && startButtonEl}

              {/* Search Box or Search Icon Button based on taskbarSearchStyle */}
              <motion.div
                ref={searchBoxRef}
                layout="position"
                transition={{ layout: taskbarLayoutTransition }}
                className={`relative shrink-0 ${isSunValleyLayout ? "h-full flex items-center" : ""}`}
              >
                {isSearchButtonMode ? (
                  <button
                    id="windows-taskbar-search-btn"
                    type="button"
                    onClick={() => {
                      onCloseStartMenu();
                      onCloseDirectCommand();
                      setIsQuickSettingsOpen(false);
                      setIsTrayOverflowOpen(false);
                      setIsTaskViewOpen(false);
                      setIsSearchOpen((prev) => !prev);
                    }}
                    onMouseEnter={(e) => {
                      if (!isMobileMode) showTooltip("Search", e);
                    }}
                    onMouseLeave={() => setHoverTooltip(null)}
                    aria-label="Search"
                    aria-expanded={isSearchOpen}
                    className={`taskbar-press-btn ${
                      isMobileMode
                        ? "min-w-[60px] h-[42px] rounded-[10px]"
                        : `${btnSizeClass} rounded-[6px]`
                    } flex items-center justify-center shrink-0 transition-colors duration-150 cursor-pointer border-none ${
                      isSearchOpen
                        ? "bg-black/10 dark:bg-white/[0.14]"
                        : "hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
                    }`}
                  >
                    <span className="taskbar-press-icon inline-flex items-center justify-center">
                      <FluentSearchIcon
                        className={`${isMobileMode ? "w-[22px] h-[22px]" : appIconSizeClass} text-[#374151] dark:text-white/90 shrink-0`}
                      />
                    </span>
                  </button>
                ) : isSunValleyLayout ? (
                  <form
                    id="windows-taskbar-search-box"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (searchQuery.trim() && searchResults.length > 0) {
                        handleSelectSearchResult(searchResults[0]);
                      } else {
                        setIsSearchOpen(true);
                      }
                    }}
                    style={{
                      backgroundColor: isLightMode
                        ? "#ffffff"
                        : isSearchOpen
                          ? "#3f3f42"
                          : "#38383a",
                      border: isLightMode
                        ? isSearchOpen
                          ? "1px solid rgba(0, 120, 212, 0.75)"
                          : "1px solid rgba(0, 0, 0, 0.16)"
                        : isSearchOpen
                          ? "1px solid rgba(255, 255, 255, 0.3)"
                          : "1px solid rgba(255, 255, 255, 0.1)",
                      outline: "none",
                      boxShadow: "none",
                    }}
                    className="h-[calc(100%-6px)] my-[3px] w-[195px] sm:w-[270px] rounded-none flex items-center px-3 gap-2 transition-colors focus-within:ring-0"
                  >
                    <input
                      type="text"
                      value={searchQuery}
                      onFocus={() => {
                        onCloseStartMenu();
                        onCloseDirectCommand();
                        setIsQuickSettingsOpen(false);
                        setIsTrayOverflowOpen(false);
                        setIsTaskViewOpen(false);
                        setIsSearchOpen(true);
                      }}
                      onClick={() => {
                        onCloseStartMenu();
                        onCloseDirectCommand();
                        setIsSearchOpen(true);
                      }}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setShowAllResults(false);
                        setIsSearchOpen(true);
                      }}
                      placeholder="Type here to search"
                      className="flex-1 min-w-0 !bg-transparent text-[13px] text-[#111827] dark:text-white placeholder-[#52525b] dark:placeholder-white/65 !outline-none focus:!outline-none !border-none !border-b-0 !shadow-none"
                    />
                    {searchQuery ? (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        aria-label="Clear search"
                        className="w-5 h-5 rounded-none flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/15 cursor-pointer border-none bg-transparent shrink-0"
                      >
                        <FluentAdaptiveIcon
                          glyph="dismiss"
                          legacy={<X className="w-3.5 h-3.5" />}
                          className="w-3.5 h-3.5"
                        />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onCloseStartMenu();
                          onCloseDirectCommand();
                          setIsQuickSettingsOpen(false);
                          setIsTrayOverflowOpen(false);
                          setIsTaskViewOpen(false);
                          setIsSearchOpen(true);
                        }}
                        aria-label="Search"
                        className="w-5 h-5 flex items-center justify-center border-none bg-transparent cursor-pointer shrink-0 p-0"
                      >
                        <FluentSearchIcon className="w-[15px] h-[15px] text-[#52525b] dark:text-white/80 shrink-0" />
                      </button>
                    )}
                  </form>
                ) : (
                  <form
                    id="windows-taskbar-search-box"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (searchQuery.trim() && searchResults.length > 0) {
                        handleSelectSearchResult(searchResults[0]);
                      } else {
                        setIsSearchOpen(true);
                      }
                    }}
                    style={{
                      backgroundColor: isLightMode
                        ? isSearchOpen
                          ? "rgba(255, 255, 255, 0.85)"
                          : "rgba(255, 255, 255, 0.80)"
                        : "rgba(255, 255, 255, 0.10)",
                      border: "none",
                      outline: "none",
                      boxShadow: "none",
                    }}
                    className={`${searchBoxHeightClass} w-[118px] sm:w-[168px] rounded-full flex items-center pl-3 pr-1 gap-2 transition-colors !border-0 !outline-none focus:!outline-none focus-within:!outline-none ring-0 focus-within:ring-0`}
                  >
                    {settings.refreshedSearchIcon ? (
                      <img
                        src={
                          isSearchOpen
                            ? "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Focused.png-C6h07cJuZkQ7qxr3AwmqXxINQya0tI.x-icon"
                            : isLightMode
                              ? "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Light.png-HoVpbl8N1AMI4rRIqBouhKXe4NoTxd.x-icon"
                              : "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Dark.png-5e1aw6TgUECnUtZ4mPQmegFRSvNg6x.x-icon"
                        }
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                        className="w-[16px] h-[16px] object-contain shrink-0 pointer-events-none select-none"
                      />
                    ) : (
                      <FluentSearchIcon className="w-[12px] h-[12px] text-[#374151] dark:text-white/90 shrink-0" />
                    )}
                    <input
                      type="text"
                      value={searchQuery}
                      onFocus={() => {
                        onCloseStartMenu();
                        onCloseDirectCommand();
                        setIsQuickSettingsOpen(false);
                        setIsTrayOverflowOpen(false);
                        setIsTaskViewOpen(false);
                        setIsSearchOpen(true);
                      }}
                      onClick={() => {
                        onCloseStartMenu();
                        onCloseDirectCommand();
                        setIsSearchOpen(true);
                      }}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setShowAllResults(false);
                        setIsSearchOpen(true);
                      }}
                      placeholder="Search"
                      className="flex-1 min-w-0 !bg-transparent text-[12.5px] text-[#111827] dark:text-white placeholder-[#111827] dark:placeholder-white/80 !outline-none focus:!outline-none !border-none !border-b-0 !shadow-none"
                    />
                    {searchQuery ? (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        aria-label="Clear search"
                        className="w-5 h-5 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/15 cursor-pointer border-none bg-transparent"
                      >
                        <FluentAdaptiveIcon
                          glyph="dismiss"
                          legacy={<X className="w-3 h-3" />}
                          className="w-3 h-3"
                        />
                      </button>
                    ) : (
                      <div
                        aria-hidden="true"
                        className="hidden sm:block w-[38px] h-[22px] rounded-full overflow-hidden shrink-0"
                      >
                        <img
                          src="/__l5e/assets-v1/8a5b6632-d756-4612-9389-90cdf9883685/image_4ca107ee.png"
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                  </form>
                )}

                {/* Windows 11 Search Flyout matching reference two-column split layout */}
                {typeof document !== "undefined" &&
                  createPortal(
                    <AnimatePresence>
                      {isSearchOpen && (
                        <motion.div
                          key="windows-taskbar-search-flyout-wrapper"
                          initial={
                            (settings.reduceAllMotion || settings.animateDockFlyouts === false)
                              ? false
                              : taskbarLocation === "top"
                                ? { y: "-100%" }
                                : taskbarLocation === "left"
                                  ? { x: "-100%" }
                                  : taskbarLocation === "right"
                                    ? { x: "100%" }
                                    : { y: "100%" }
                          }
                          animate={{
                            x: 0,
                            y: 0,
                            transition: (settings.reduceAllMotion || settings.animateDockFlyouts === false)
                              ? { duration: 0 }
                              : { duration: 0.34, ease: [0.22, 1, 0.36, 1] },
                          }}
                          exit={
                            (settings.reduceAllMotion || settings.animateDockFlyouts === false)
                              ? undefined
                              : {
                                  ...(taskbarLocation === "top"
                                    ? { y: "-100%" }
                                    : taskbarLocation === "left"
                                      ? { x: "-100%" }
                                      : taskbarLocation === "right"
                                        ? { x: "100%" }
                                        : { y: "100%" }),
                                  transition: { duration: 0.26, ease: [0.4, 0, 0.2, 1] },
                                }
                          }
                          style={{
                            zIndex: 8990,
                            paddingBottom:
                              taskbarLocation === "bottom" ? `${flyoutBottomOffset}px` : undefined,
                            paddingTop: isMobileMode
                              ? `${MOBILE_TOP_BAR_HEIGHT_PX + 8}px`
                              : taskbarLocation === "top"
                                ? `${flyoutBottomOffset}px`
                                : undefined,
                            paddingLeft:
                              taskbarLocation === "left" ? `${flyoutBottomOffset}px` : undefined,
                            paddingRight:
                              taskbarLocation === "right" ? `${flyoutBottomOffset}px` : undefined,
                          }}
                          className={`fixed pointer-events-none flex ${
                            taskbarLocation === "top"
                              ? `top-0 inset-x-0 px-3 ${isLeftAligned ? "justify-center md:justify-start" : "justify-center"}`
                              : taskbarLocation === "left"
                                ? `left-0 inset-y-0 py-3 ${isLeftAligned ? "items-start" : "items-center"}`
                                : taskbarLocation === "right"
                                  ? `right-0 inset-y-0 py-3 justify-end ${isLeftAligned ? "items-start" : "items-center"}`
                                  : `bottom-0 inset-x-0 ${isSunValleyLayout ? "px-0 justify-start" : `px-3 ${isLeftAligned ? "justify-center md:justify-start" : "justify-center"}`}`
                          }`}
                        >
                          {(() => {
                            type SearchBucket =
                              "apps" | "documents" | "web" | "settings" | "folders" | "photos";

                            const getItemBucket = (item: SearchAspectItem): SearchBucket => {
                              if (item.type === "web-search") return "web";
                              if (
                                item.type === "setting-toggle" ||
                                item.type === "setting" ||
                                item.type === "setting-action" ||
                                item.id.startsWith("vive-") ||
                                item.id.startsWith("flag-")
                              ) {
                                return "settings";
                              }
                              if (item.suggestionCategory === "folder") return "folders";
                              if (item.type === "gallery" || item.suggestionCategory === "image") {
                                return "photos";
                              }
                              if (
                                item.type === "note" ||
                                item.type === "news" ||
                                item.suggestionCategory === "file"
                              ) {
                                return "documents";
                              }
                              return "apps";
                            };

                            const routeMap: Record<string, { route: string; appId?: string }> = {
                              "page-home": { route: "/", appId: "app-home" },
                              "page-watch": { route: "/live-tv", appId: "app-watch" },
                              "page-news": { route: "/news", appId: "app-feed" },
                              "page-channels": { route: "/channels", appId: "app-channels" },
                              "page-favs": { route: "/favorites", appId: "app-favorites" },
                              "page-craftmine": { route: "/craftmine", appId: "app-craftmine" },
                              "page-photopea": { route: "/photopea", appId: "app-photopea" },
                              "page-what-beats-rock": {
                                route: "/what-beats-rock",
                                appId: "app-what-beats-rock",
                              },
                              "page-yt-quicksaves": {
                                route: "/yt-quicksaves",
                                appId: "app-yt-quicksaves",
                              },
                              "page-infinite-crafts": {
                                route: "/infinite-crafts",
                                appId: "app-infinite-crafts",
                              },
                              "page-design-next-iphone": {
                                route: "/design-next-iphone",
                                appId: "app-design-next-iphone",
                              },
                              "page-sandbox": { route: "/sandbox", appId: "app-sandbox" },
                              "page-spotify": { route: "/spotify", appId: "app-spotify" },
                              "page-eaglercraft": {
                                route: "/eaglercraft",
                                appId: "app-eaglercraft",
                              },
                              "page-google-workspace": {
                                route: "/google-workspace",
                                appId: "app-google-workspace",
                              },
                              "page-photos": { route: "/photos", appId: "app-photos" },
                              "page-draws": { route: "/draws", appId: "app-draws" },
                              "page-notes": { route: "/notes", appId: "app-notes" },
                              "page-screenbox": { route: "/screenbox", appId: "app-screenbox" },
                              "page-camera": { route: "/camera", appId: "app-camera" },
                              "page-calculator": { route: "/calculator", appId: "app-calculator" },
                              "page-weather": { route: "/weather", appId: "app-weather" },
                              "page-clock": { route: "/clock", appId: "app-clock" },
                              "page-file-explorer": {
                                route: "/file-explorer",
                                appId: "app-file-explorer",
                              },
                              "page-files-new": { route: "/files-new", appId: "app-files-new" },
                              "page-task-manager": {
                                route: "/task-manager",
                                appId: "app-task-manager",
                              },
                              "page-direct-command": {
                                route: "/direct-command",
                                appId: "app-direct-command",
                              },
                              "page-notepad": { route: "/notepad", appId: "app-notepad" },
                              "page-html-writer": {
                                route: "/html-writer",
                                appId: "app-html-writer",
                              },
                              "page-text-detector": {
                                route: "/text-detector",
                                appId: "app-text-detector",
                              },
                              "page-project-odion": {
                                route: "/project-odion",
                                appId: "app-project-odion",
                              },
                              "page-element": { route: "/element", appId: "app-element" },
                              "page-cleanup-recovery": {
                                route: "/cleanup-recovery",
                                appId: "app-cleanup-recovery",
                              },
                              "page-watch-metro": {
                                route: "/watch-metro",
                                appId: "app-watch-metro",
                              },
                              "page-camera-metro": {
                                route: "/camera-metro",
                                appId: "app-camera-metro",
                              },
                              "page-store-metro": {
                                route: "/store-metro",
                                appId: "app-store-metro",
                              },
                              "page-photos-metro": {
                                route: "/photos-metro",
                                appId: "app-photos-metro",
                              },
                              "page-html-writer-metro": {
                                route: "/html-writer-metro",
                                appId: "app-html-writer-metro",
                              },
                              "page-feedback-metro": {
                                route: "/feedback-metro",
                                appId: "app-feedback-metro",
                              },
                              "page-slateboard-metro": {
                                route: "/slateboard-metro",
                                appId: "app-slateboard-metro",
                              },
                              "page-registry-editor": {
                                route: "/registry-editor",
                                appId: "app-registry-editor",
                              },
                              "page-local-security-policy": {
                                route: "/local-security-policy",
                                appId: "app-local-security-policy",
                              },
                              "page-control-panel": {
                                route: "/control-panel",
                                appId: "app-control-panel",
                              },
                              "page-store": { route: "/store", appId: "app-store" },
                              "trending-craftmine": {
                                route: "/craftmine",
                                appId: "app-craftmine",
                              },
                              "trending-memories": { route: "/photos", appId: "app-photos" },
                              "action-create-new-note": { route: "/notes", appId: "app-notes" },
                              "action-toggle-sticky-widget": {
                                route: "/notes",
                                appId: "app-notes",
                              },
                              "tool-sodver": { route: "/sodver", appId: "app-sodver" },
                            };

                            const resolveRouteAndApp = (item: SearchAspectItem) => {
                              const mapped = routeMap[item.id];
                              const startAppId =
                                item.startAppId ||
                                mapped?.appId ||
                                (item.suggestionCategory === "folder"
                                  ? "app-file-explorer"
                                  : undefined);
                              const matchedStartApp = startAppId
                                ? START_APPS.find((a) => a.id === startAppId)
                                : undefined;
                              const route =
                                mapped?.route ||
                                matchedStartApp?.route ||
                                (item.type === "note"
                                  ? "/notes"
                                  : item.type === "gallery"
                                    ? "/photos"
                                    : item.id.startsWith("vive-")
                                      ? "/pc-settings"
                                      : item.type === "setting" || item.type === "setting-toggle"
                                        ? "/project-odion"
                                        : undefined);
                              return { route, startAppId, matchedStartApp };
                            };

                            const qTrim = searchQuery.trim();
                            const qLower = qTrim.toLowerCase();

                            const folderBrowseItems: SearchAspectItem[] = [
                              {
                                id: "folder-documents",
                                title: "Documents",
                                subtitle: "Folder · This PC",
                                type: "tool",
                                suggestionCategory: "folder",
                                onSelect: () =>
                                  onLaunchRoute(getOpenDefaultRoute("files"), {
                                    targetDirId: "dir-documents",
                                  }),
                              },
                              {
                                id: "folder-downloads",
                                title: "Downloads",
                                subtitle: "Folder · This PC",
                                type: "tool",
                                suggestionCategory: "folder",
                                onSelect: () =>
                                  onLaunchRoute(getOpenDefaultRoute("files"), {
                                    targetDirId: "dir-downloads",
                                  }),
                              },
                              {
                                id: "folder-pictures",
                                title: "Pictures",
                                subtitle: "Folder · This PC",
                                type: "tool",
                                suggestionCategory: "folder",
                                onSelect: () =>
                                  onLaunchRoute(getOpenDefaultRoute("files"), {
                                    targetDirId: "dir-pictures",
                                  }),
                              },
                              {
                                id: "folder-desktop",
                                title: "Desktop",
                                subtitle: "Folder · This PC",
                                type: "tool",
                                suggestionCategory: "folder",
                                onSelect: () =>
                                  onLaunchRoute(getOpenDefaultRoute("files"), {
                                    targetDirId: "dir-desktop",
                                  }),
                              },
                            ];

                            const webSearchQuery = qTrim || "Sodium OS";
                            const webEngineItems: SearchAspectItem[] = [
                              {
                                id: "web-google",
                                title: qTrim ? `Search "${qTrim}" on Google` : "Find on Google",
                                subtitle: "Web search · Google",
                                type: "web-search",
                                externalUrl: `https://www.google.com/search?q=${encodeURIComponent(webSearchQuery)}`,
                                onSelect: () => {
                                  window.open(
                                    `https://www.google.com/search?q=${encodeURIComponent(webSearchQuery)}`,
                                    "_blank",
                                  );
                                  saveToHistory(webSearchQuery, {
                                    subtitle: "Find on Google",
                                    type: "web-search",
                                  });
                                },
                              },
                              {
                                id: "web-coccoc",
                                title: qTrim
                                  ? `Search "${qTrim}" on Cốc Cốc`
                                  : "Find on Cốc Cốc Search",
                                subtitle: "Web search · Cốc Cốc",
                                type: "web-search",
                                externalUrl: `https://coccoc.com/search?query=${encodeURIComponent(webSearchQuery)}`,
                                onSelect: () => {
                                  window.open(
                                    `https://coccoc.com/search?query=${encodeURIComponent(webSearchQuery)}`,
                                    "_blank",
                                  );
                                  saveToHistory(webSearchQuery, {
                                    subtitle: "Find on Cốc Cốc Search",
                                    type: "web-search",
                                  });
                                },
                              },
                              {
                                id: "web-bing",
                                title: qTrim ? `Search "${qTrim}" on Bing` : "Find on Bing",
                                subtitle: "Web search · Bing",
                                type: "web-search",
                                externalUrl: `https://www.bing.com/search?q=${encodeURIComponent(webSearchQuery)}`,
                                onSelect: () => {
                                  window.open(
                                    `https://www.bing.com/search?q=${encodeURIComponent(webSearchQuery)}`,
                                    "_blank",
                                  );
                                  saveToHistory(webSearchQuery, {
                                    subtitle: "Find on Bing",
                                    type: "web-search",
                                  });
                                },
                              },
                            ];

                            const fullAspectPool: SearchAspectItem[] = qTrim
                              ? searchResults
                              : [
                                  ...searchResults,
                                  ...appAspects.filter(
                                    (a) => !searchResults.some((sr) => sr.id === a.id),
                                  ),
                                  ...folderBrowseItems.filter(
                                    (f) => !searchResults.some((sr) => sr.id === f.id),
                                  ),
                                ];

                            const appsList = fullAspectPool.filter(
                              (item) => getItemBucket(item) === "apps",
                            );
                            const documentsList = fullAspectPool.filter(
                              (item) => getItemBucket(item) === "documents",
                            );
                            const settingsList = fullAspectPool.filter(
                              (item) => getItemBucket(item) === "settings",
                            );
                            const foldersList = [
                              ...fullAspectPool.filter((item) => getItemBucket(item) === "folders"),
                              ...(qTrim
                                ? folderBrowseItems.filter((f) =>
                                    f.title.toLowerCase().includes(qLower),
                                  )
                                : []),
                            ].filter(
                              (item, idx, arr) => arr.findIndex((x) => x.id === item.id) === idx,
                            );
                            const photosList = fullAspectPool.filter(
                              (item) => getItemBucket(item) === "photos",
                            );
                            const webList = webEngineItems;

                            const bestMatchSource = qTrim
                              ? searchResults.filter((r) => r.type !== "web-search")
                              : searchResults;
                            const bestMatchItems =
                              bestMatchSource.length > 0
                                ? bestMatchSource.slice(0, 2)
                                : webEngineItems.slice(0, 1);

                            const bestMatchIds = new Set(bestMatchItems.map((b) => b.id));

                            const activeFilteredItems: SearchAspectItem[] = (() => {
                              switch (searchFilterTab) {
                                case "apps":
                                  return appsList;
                                case "documents":
                                  return documentsList;
                                case "web":
                                  return webList;
                                case "settings":
                                  return settingsList;
                                case "folders":
                                  return foldersList;
                                case "photos":
                                  return photosList;
                                default:
                                  return [
                                    ...bestMatchItems,
                                    ...appsList.filter((i) => !bestMatchIds.has(i.id)),
                                    ...settingsList.filter((i) => !bestMatchIds.has(i.id)),
                                    ...documentsList.filter((i) => !bestMatchIds.has(i.id)),
                                    ...foldersList.filter((i) => !bestMatchIds.has(i.id)),
                                    ...photosList.filter((i) => !bestMatchIds.has(i.id)),
                                    ...webList,
                                  ];
                              }
                            })();

                            const selectedItem =
                              activeFilteredItems.find((i) => i.id === selectedSearchResultId) ||
                              (searchFilterTab === "all" && bestMatchItems.length > 1
                                ? bestMatchItems[0]
                                : activeFilteredItems[0]) ||
                              null;

                            const renderResultIcon = (item: SearchAspectItem, large = false) => {
                              const boxSize = large ? "w-14 h-14" : "w-5 h-5";
                              const iconSize = large ? "w-13 h-13" : "w-5 h-5";
                              const matchedChannelLogo =
                                item.logo ||
                                channels.find((c) => {
                                  const q = item.title
                                    .trim()
                                    .toLowerCase()
                                    .replace(/[-_\s]/g, "");
                                  return (
                                    q === c.name.toLowerCase().replace(/[-_\s]/g, "") ||
                                    q === c.slug.toLowerCase().replace(/[-_\s]/g, "")
                                  );
                                })?.logo;

                              const normalizedSubtitle =
                                item.subtitle === "Switch page" ? "Open" : item.subtitle;
                              const isOpenItem = normalizedSubtitle === "Open";
                              const matchedAspectAppId =
                                item.startAppId ||
                                (isOpenItem
                                  ? appAspects.find(
                                      (a) => a.title.toLowerCase() === item.title.toLowerCase(),
                                    )?.startAppId
                                  : undefined);
                              const startAppIconRenderer = matchedAspectAppId
                                ? START_APP_ICONS[matchedAspectAppId]
                                : undefined;
                              const startAppIconCls =
                                !large &&
                                (matchedAspectAppId === "app-craftmine" ||
                                  matchedAspectAppId === "app-settings")
                                  ? "w-5 h-5 [&_img]:!w-[88%] [&_img]:!h-[88%] [&_svg]:!w-[88%] [&_svg]:!h-[88%]"
                                  : iconSize;

                              if (item.type === "web-search") {
                                if (item.id === "web-google") {
                                  return (
                                    <div
                                      className={`${boxSize} rounded-full bg-[#4285F4]/10 dark:bg-[#4285F4]/20 flex items-center justify-center shrink-0`}
                                    >
                                      <svg
                                        className={large ? "w-8 h-8" : "w-4 h-4"}
                                        viewBox="0 0 24 24"
                                      >
                                        <path
                                          fill="#4285F4"
                                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                                        />
                                        <path
                                          fill="#34A853"
                                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                                        />
                                        <path
                                          fill="#FBBC05"
                                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                                        />
                                        <path
                                          fill="#EA4335"
                                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                                        />
                                      </svg>
                                    </div>
                                  );
                                }
                                if (item.id === "web-coccoc") {
                                  return (
                                    <div
                                      className={`${boxSize} rounded-full bg-[#189947]/15 flex items-center justify-center shrink-0`}
                                    >
                                      <div
                                        className={`${large ? "w-10 h-10 text-lg" : "w-4.5 h-4.5 text-[10px]"} rounded-full bg-[#189947] flex items-center justify-center text-white font-bold`}
                                      >
                                        C
                                      </div>
                                    </div>
                                  );
                                }
                                return (
                                  <div
                                    className={`${boxSize} rounded-full bg-[#008373]/15 flex items-center justify-center shrink-0`}
                                  >
                                    <Globe
                                      className={`${large ? "w-7 h-7" : "w-4 h-4"} text-[#0078d4] dark:text-[#4cc2ff]`}
                                    />
                                  </div>
                                );
                              }

                              if (item.suggestionCategory === "folder") {
                                return (
                                  <svg className={boxSize} viewBox="0 0 24 24" fill="none">
                                    <path
                                      d="M2.5 6.5C2.5 5.4 3.4 4.5 4.5 4.5H9.4L11.2 6.5H19.5C20.6 6.5 21.5 7.4 21.5 8.5V17.5C21.5 18.6 20.6 19.5 19.5 19.5H4.5C3.4 19.5 2.5 18.6 2.5 17.5V6.5Z"
                                      fill="#F6D052"
                                      stroke="#D99B1E"
                                      strokeWidth="0.9"
                                    />
                                    <path
                                      d="M2.5 9.5H21.5V17.5C21.5 18.6 20.6 19.5 19.5 19.5H4.5C3.4 19.5 2.5 18.6 2.5 17.5V9.5Z"
                                      fill="#FBE178"
                                    />
                                  </svg>
                                );
                              }

                              if (item.suggestionCategory === "image") {
                                return matchedChannelLogo ? (
                                  <img
                                    src={matchedChannelLogo}
                                    alt=""
                                    className={`${boxSize} object-cover rounded-[6px]`}
                                  />
                                ) : (
                                  <ImageIcon
                                    className={`${large ? "w-10 h-10" : "w-4 h-4"} text-[#0ea5e9]`}
                                    strokeWidth={1.8}
                                  />
                                );
                              }

                              if (item.suggestionCategory === "file") {
                                const docCls = large ? "w-10 h-10" : "w-4 h-4";
                                if (item.fileExt === "XLSX") {
                                  return (
                                    <FileSpreadsheet
                                      className={`${docCls} text-[#16a34a]`}
                                      strokeWidth={1.85}
                                    />
                                  );
                                }
                                if (item.fileExt === "PPTX") {
                                  return (
                                    <Presentation
                                      className={`${docCls} text-[#ea580c]`}
                                      strokeWidth={1.85}
                                    />
                                  );
                                }
                                if (item.fileExt === "HTML") {
                                  return (
                                    <Code2
                                      className={`${docCls} text-[#0284c7]`}
                                      strokeWidth={1.85}
                                    />
                                  );
                                }
                                if (item.fileExt === "NOTE") {
                                  return (
                                    <StickyNote
                                      className={`${docCls} text-[#d97706]`}
                                      strokeWidth={1.85}
                                    />
                                  );
                                }
                                return (
                                  <FileText
                                    className={`${docCls} text-[#2563eb]`}
                                    strokeWidth={1.85}
                                  />
                                );
                              }

                              if (matchedChannelLogo) {
                                return (
                                  <img
                                    src={matchedChannelLogo}
                                    alt=""
                                    className={`${boxSize} object-contain rounded-[6px]`}
                                  />
                                );
                              }

                              if (item.suggestionCategory === "channel") {
                                return (
                                  <Tv
                                    className={`${large ? "w-10 h-10" : "w-4 h-4"} text-[#005fb8] dark:text-[#60cdff]`}
                                    strokeWidth={1.85}
                                  />
                                );
                              }

                              if (startAppIconRenderer) {
                                return (
                                  <div className={`${boxSize} flex items-center justify-center`}>
                                    {startAppIconRenderer(startAppIconCls)}
                                  </div>
                                );
                              }

                              if (
                                item.type === "setting-toggle" ||
                                item.type === "setting" ||
                                item.type === "setting-action"
                              ) {
                                return (
                                  <div className={`${boxSize} flex items-center justify-center`}>
                                    <Fluent3DSettingsIcon className={iconSize} />
                                  </div>
                                );
                              }

                              if (item.type === "note") {
                                return (
                                  <div className={`${boxSize} flex items-center justify-center`}>
                                    <Fluent3DNotesIcon className={iconSize} />
                                  </div>
                                );
                              }

                              if (item.type === "news") {
                                return (
                                  <div className={`${boxSize} flex items-center justify-center`}>
                                    <Fluent3DArticlesIcon className={iconSize} />
                                  </div>
                                );
                              }

                              return (
                                <Search
                                  className={`${large ? "w-9 h-9" : "w-4 h-4"} text-black/75 dark:text-white/80`}
                                  strokeWidth={1.75}
                                />
                              );
                            };

                            const FILTER_TABS: Array<{
                              id:
                                | "all"
                                | "apps"
                                | "documents"
                                | "web"
                                | "settings"
                                | "folders"
                                | "photos";
                              label: string;
                            }> = [
                              { id: "all", label: "All" },
                              { id: "apps", label: "Apps" },
                              { id: "documents", label: "Documents" },
                              { id: "web", label: "Web" },
                              { id: "settings", label: "Settings" },
                              { id: "folders", label: "Folders" },
                              { id: "photos", label: "Photos" },
                            ];

                            const cycleFilterNext = () => {
                              const idx = FILTER_TABS.findIndex((t) => t.id === searchFilterTab);
                              const nextTab = FILTER_TABS[(idx + 1) % FILTER_TABS.length]!;
                              setSearchFilterTab(nextTab.id);
                              setSelectedSearchResultId(null);
                            };

                            const accountLabel = getAccountLabel(authSession) || "Sodium";
                            const accountInitial =
                              accountLabel.trim().charAt(0).toUpperCase() || "S";

                            const renderSearchRow = (item: SearchAspectItem, idxKey: string) => {
                              const isSelected = selectedItem?.id === item.id;
                              const normalizedSub =
                                item.subtitle === "Switch page" ? "Open" : item.subtitle || "App";

                              return (
                                <div
                                  key={idxKey}
                                  role="button"
                                  tabIndex={0}
                                  onMouseEnter={() => setSelectedSearchResultId(item.id)}
                                  onFocus={() => setSelectedSearchResultId(item.id)}
                                  onClick={() => {
                                    setSelectedSearchResultId(item.id);
                                    if (!isClearingHistory) {
                                      handleSelectSearchResult(item);
                                    }
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter" || e.key === " ") {
                                      e.preventDefault();
                                      handleSelectSearchResult(item);
                                    }
                                  }}
                                  className={`relative w-full min-h-[42px] px-3 py-1.5 rounded-[7px] flex items-center gap-3 text-left transition-colors cursor-pointer group select-none ${
                                    isSelected
                                      ? isLightMode
                                        ? "bg-white/95 shadow-[0_1px_3px_rgba(0,0,0,0.08)]"
                                        : "bg-white/[0.11] shadow-[0_1px_3px_rgba(0,0,0,0.22)]"
                                      : "hover:bg-black/[0.045] dark:hover:bg-white/[0.06]"
                                  }`}
                                >
                                  {isSelected && (
                                    <span
                                      aria-hidden="true"
                                      className="absolute left-0.5 top-1/2 -translate-y-1/2 w-[3.5px] h-[20px] rounded-full bg-[#0067b8] dark:bg-[#4cc2ff]"
                                    />
                                  )}
                                  <div className="w-6 h-6 flex items-center justify-center shrink-0">
                                    {renderResultIcon(item, false)}
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="search-result-title text-[13px] font-medium text-[#111827] dark:text-white truncate leading-[1.25]">
                                      <FluentEmojiText>{item.title}</FluentEmojiText>
                                    </div>
                                    <div className="text-[11px] text-black/55 dark:text-white/55 truncate leading-[1.2] mt-0.5">
                                      <FluentEmojiText>{normalizedSub}</FluentEmojiText>
                                    </div>
                                  </div>
                                  {item.type === "setting-toggle" &&
                                    (item.settingKey || item.customToggle) && (
                                      <button
                                        type="button"
                                        role="switch"
                                        aria-checked={
                                          item.customToggle
                                            ? item.customToggle.checked
                                            : Boolean(settings[item.settingKey!])
                                        }
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setSelectedSearchResultId(item.id);
                                          if (item.customToggle) {
                                            item.customToggle.onToggle();
                                          } else if (item.settingKey) {
                                            const currentVal = Boolean(settings[item.settingKey]);
                                            const nextVal = !currentVal;
                                            updateSetting(item.settingKey, nextVal);
                                            showAppToast(
                                              nextVal
                                                ? `Enable ${item.title}`
                                                : `Disable ${item.title}`,
                                              { source: "search" },
                                            );
                                          }
                                        }}
                                        className="toggle-switch-btn shrink-0"
                                      >
                                        <span className="toggle-switch-thumb" />
                                      </button>
                                    )}
                                </div>
                              );
                            };

                            const renderCategoryHeader = (
                              title: string,
                              countLabel: string,
                              targetTab:
                                "apps" | "documents" | "web" | "settings" | "folders" | "photos",
                            ) => (
                              <button
                                type="button"
                                onClick={() => {
                                  setSearchFilterTab(targetTab);
                                  setSelectedSearchResultId(null);
                                }}
                                className="w-full px-2.5 pt-2.5 pb-1 flex items-center justify-between text-left hover:opacity-85 transition-opacity cursor-pointer border-none bg-transparent"
                              >
                                <span className="text-[12px] font-semibold text-[#111827] dark:text-white flex items-center gap-1.5">
                                  <span>{title}</span>
                                  <span className="font-normal text-black/55 dark:text-white/55">
                                    {countLabel}
                                  </span>
                                </span>
                                <ChevronRight className="w-3.5 h-3.5 text-black/50 dark:text-white/55 shrink-0" />
                              </button>
                            );

                            return (
                              <div
                                ref={searchFlyoutRef}
                                id="windows-taskbar-search-flyout"
                                style={{
                                  backgroundColor: isLightMode
                                    ? "rgba(235, 241, 249, 0.88)"
                                    : "rgba(32, 35, 42, 0.90)",
                                  backdropFilter: "blur(42px) saturate(180%)",
                                  WebkitBackdropFilter: "blur(42px) saturate(180%)",
                                }}
                                className={`pointer-events-auto w-full ${
                                  isMobileMode
                                    ? "max-w-[460px] max-h-[calc(100vh-110px)]"
                                    : "max-w-[748px] h-[min(560px,calc(100vh-110px))]"
                                } ${
                                  isSunValleyLayout ? "rounded-none" : "rounded-[12px]"
                                } border border-black/[0.08] dark:border-white/[0.12] shadow-[0_20px_54px_rgba(0,0,0,0.34)] overflow-hidden flex flex-col text-[#111827] dark:text-white`}
                              >
                                {/* Top Header: Back arrow + Filter pills + Rewards / Profile / Options */}
                                <div className="px-3.5 pt-3 pb-2 flex items-center justify-between gap-2 shrink-0">
                                  <div className="flex items-center gap-1.5 min-w-0 overflow-x-auto no-scrollbar">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (searchFilterTab !== "all") {
                                          setSearchFilterTab("all");
                                          setSelectedSearchResultId(null);
                                        } else if (searchQuery) {
                                          setSearchQuery("");
                                          searchFlyoutInputRef.current?.focus();
                                        } else {
                                          setIsSearchOpen(false);
                                        }
                                      }}
                                      aria-label="Back"
                                      className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] text-[#111827] dark:text-white shrink-0 cursor-pointer border-none bg-transparent"
                                    >
                                      <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
                                    </button>

                                    <div className="flex items-center gap-1.5 min-w-0">
                                      {FILTER_TABS.map((tab) => {
                                        const isActive = searchFilterTab === tab.id;
                                        return (
                                          <button
                                            key={tab.id}
                                            type="button"
                                            onClick={() => {
                                              setSearchFilterTab(tab.id);
                                              setSelectedSearchResultId(null);
                                            }}
                                            aria-pressed={isActive}
                                            className={`h-[28px] px-3 rounded-full text-[12px] font-medium transition-colors shrink-0 cursor-pointer border ${
                                              isActive
                                                ? "bg-[#0067b8] dark:bg-[#4cc2ff] text-white dark:text-[#0b1220] border-transparent shadow-xs"
                                                : isLightMode
                                                  ? "bg-white/65 hover:bg-white/95 text-[#111827] border-black/[0.07]"
                                                  : "bg-white/[0.07] hover:bg-white/[0.13] text-white/90 border-white/[0.08]"
                                            }`}
                                          >
                                            {tab.label}
                                          </button>
                                        );
                                      })}

                                      <button
                                        type="button"
                                        onClick={cycleFilterNext}
                                        aria-label="Next filter"
                                        title="Next filter"
                                        className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] text-black/70 dark:text-white/75 shrink-0 cursor-pointer border-none bg-transparent"
                                      >
                                        <ChevronRight className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>

                                  <div className="relative flex items-center gap-1.5 shrink-0">
                                    <div
                                      title="Search Rewards"
                                      className="hidden sm:flex items-center gap-1 px-2 h-7 rounded-full text-[12px] font-medium text-black/75 dark:text-white/80"
                                    >
                                      <span className="tabular-nums">222</span>
                                      <Trophy className="w-3.5 h-3.5 opacity-80" />
                                    </div>

                                    <button
                                      type="button"
                                      onClick={() => {
                                        const settingsRoute = getEffectiveDefaultSettingsRoute(
                                          Boolean(settings.settingsImmersive),
                                        );
                                        onLaunchRoute(
                                          settingsRoute,
                                          settingsRoute === "/settings-uwp"
                                            ? {
                                                uwpCategory: "accounts",
                                                uwpSubPage: "your-account",
                                                sectionNonce: Date.now(),
                                              }
                                            : { appSection: "accounts" },
                                        );
                                        setIsSearchOpen(false);
                                      }}
                                      title={accountLabel}
                                      aria-label={`Account ${accountLabel}`}
                                      className="w-7 h-7 rounded-full bg-black/[0.09] dark:bg-white/[0.14] hover:bg-black/[0.14] dark:hover:bg-white/[0.2] flex items-center justify-center text-[12px] font-semibold text-[#111827] dark:text-white cursor-pointer border-none"
                                    >
                                      {accountInitial}
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => setIsSearchMoreMenuOpen((prev) => !prev)}
                                      aria-label="Search options"
                                      className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] text-[#111827] dark:text-white cursor-pointer border-none bg-transparent"
                                    >
                                      <MoreHorizontal className="w-4 h-4" />
                                    </button>

                                    {isSearchMoreMenuOpen && (
                                      <div
                                        style={{
                                          backgroundColor: isLightMode
                                            ? "rgba(255,255,255,0.96)"
                                            : "rgba(38,41,49,0.96)",
                                        }}
                                        className="absolute right-0 top-9 w-48 p-1 rounded-[8px] border border-black/10 dark:border-white/12 shadow-xl z-20 space-y-0.5"
                                      >
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setSearchSuggestionSeed((s) => s + 1);
                                            setIsSearchMoreMenuOpen(false);
                                          }}
                                          className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2 text-[12px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] text-left cursor-pointer border-none bg-transparent"
                                        >
                                          <RefreshCw className="w-3.5 h-3.5" />
                                          <span>Refresh suggestions</span>
                                        </button>
                                        {searchHistory.length > 0 && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              handleClearAllWithAnimation();
                                              setIsSearchMoreMenuOpen(false);
                                            }}
                                            className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2 text-[12px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] text-left cursor-pointer border-none bg-transparent"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                            <span>Clear search history</span>
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          onClick={() => {
                                            onLaunchRoute("/search");
                                            setIsSearchMoreMenuOpen(false);
                                            setIsSearchOpen(false);
                                          }}
                                          className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2 text-[12px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] text-left cursor-pointer border-none bg-transparent"
                                        >
                                          <Search className="w-3.5 h-3.5" />
                                          <span>Open Advanced Search Features</span>
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                </div>

                                {/* Optional integrated search bar when taskbar input box is hidden (button/mobile/vertical) */}
                                {isSearchButtonMode && (
                                  <form
                                    onSubmit={(e) => {
                                      e.preventDefault();
                                      if (selectedItem) {
                                        handleSelectSearchResult(selectedItem);
                                      }
                                    }}
                                    className="mx-3.5 mb-2 h-[36px] px-3 rounded-full bg-white/80 dark:bg-white/[0.08] border border-black/[0.08] dark:border-white/[0.1] flex items-center gap-2 shrink-0"
                                  >
                                    <FluentSearchIcon className="w-3.5 h-3.5 text-[#374151] dark:text-white/85 shrink-0" />
                                    <input
                                      ref={searchFlyoutInputRef}
                                      type="text"
                                      value={searchQuery}
                                      onChange={(e) => {
                                        setSearchQuery(e.target.value);
                                        setSelectedSearchResultId(null);
                                      }}
                                      placeholder="Search"
                                      className="flex-1 min-w-0 !bg-transparent text-[13px] text-[#111827] dark:text-white placeholder-black/55 dark:placeholder-white/55 !outline-none !border-none !shadow-none"
                                    />
                                    {searchQuery && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setSearchQuery("");
                                          searchFlyoutInputRef.current?.focus();
                                        }}
                                        aria-label="Clear search"
                                        className="w-5 h-5 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/15 cursor-pointer border-none bg-transparent"
                                      >
                                        <X className="w-3 h-3" />
                                      </button>
                                    )}
                                  </form>
                                )}

                                {/* Split Two-Column Body */}
                                <div className="flex-1 min-h-0 flex flex-col sm:flex-row px-3.5 pb-3.5 gap-3 overflow-hidden">
                                  {/* Left Pane: Best match + Grouped Sections */}
                                  <div className="w-full sm:w-[46%] min-h-0 overflow-y-auto sidebar-scroller pr-1 space-y-1">
                                    {searchFilterTab === "all" ? (
                                      <>
                                        <div className="px-2.5 pt-1 pb-1 text-[12px] font-semibold text-[#111827] dark:text-white flex items-center justify-between">
                                          <span>Best match</span>
                                          {!qTrim && (
                                            <button
                                              type="button"
                                              onClick={() => setSearchSuggestionSeed((s) => s + 1)}
                                              title="Refresh suggestions"
                                              aria-label="Refresh suggestions"
                                              className="p-1 rounded-[5px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] text-black/50 dark:text-white/55 cursor-pointer border-none bg-transparent"
                                            >
                                              <RefreshCw className="w-3 h-3" />
                                            </button>
                                          )}
                                        </div>

                                        <div className="space-y-0.5">
                                          {bestMatchItems.map((item, i) =>
                                            renderSearchRow(item, `best-${item.id}-${i}`),
                                          )}
                                        </div>

                                        {(() => {
                                          const groupedApps = appsList
                                            .filter((i) => !bestMatchIds.has(i.id))
                                            .slice(0, 4);
                                          if (groupedApps.length === 0) return null;
                                          return (
                                            <div>
                                              {renderCategoryHeader(
                                                "Apps",
                                                String(appsList.length),
                                                "apps",
                                              )}
                                              <div className="space-y-0.5">
                                                {groupedApps.map((item, i) =>
                                                  renderSearchRow(item, `grp-app-${item.id}-${i}`),
                                                )}
                                              </div>
                                            </div>
                                          );
                                        })()}

                                        {(() => {
                                          const groupedSettings = settingsList
                                            .filter((i) => !bestMatchIds.has(i.id))
                                            .slice(0, 4);
                                          if (groupedSettings.length === 0) return null;
                                          return (
                                            <div>
                                              {renderCategoryHeader(
                                                "Settings",
                                                String(settingsList.length),
                                                "settings",
                                              )}
                                              <div className="space-y-0.5">
                                                {groupedSettings.map((item, i) =>
                                                  renderSearchRow(item, `grp-set-${item.id}-${i}`),
                                                )}
                                              </div>
                                            </div>
                                          );
                                        })()}

                                        {(() => {
                                          const groupedDocs = documentsList
                                            .filter((i) => !bestMatchIds.has(i.id))
                                            .slice(0, 3);
                                          if (groupedDocs.length === 0) return null;
                                          return (
                                            <div>
                                              {renderCategoryHeader(
                                                "Documents",
                                                String(documentsList.length),
                                                "documents",
                                              )}
                                              <div className="space-y-0.5">
                                                {groupedDocs.map((item, i) =>
                                                  renderSearchRow(item, `grp-doc-${item.id}-${i}`),
                                                )}
                                              </div>
                                            </div>
                                          );
                                        })()}

                                        {(() => {
                                          const groupedFolders = foldersList
                                            .filter((i) => !bestMatchIds.has(i.id))
                                            .slice(0, 3);
                                          if (groupedFolders.length === 0) return null;
                                          return (
                                            <div>
                                              {renderCategoryHeader(
                                                "Folders",
                                                String(foldersList.length),
                                                "folders",
                                              )}
                                              <div className="space-y-0.5">
                                                {groupedFolders.map((item, i) =>
                                                  renderSearchRow(item, `grp-fld-${item.id}-${i}`),
                                                )}
                                              </div>
                                            </div>
                                          );
                                        })()}

                                        {(() => {
                                          const groupedPhotos = photosList
                                            .filter((i) => !bestMatchIds.has(i.id))
                                            .slice(0, 2);
                                          if (groupedPhotos.length === 0) return null;
                                          return (
                                            <div>
                                              {renderCategoryHeader(
                                                "Photos",
                                                String(photosList.length),
                                                "photos",
                                              )}
                                              <div className="space-y-0.5">
                                                {groupedPhotos.map((item, i) =>
                                                  renderSearchRow(item, `grp-pho-${item.id}-${i}`),
                                                )}
                                              </div>
                                            </div>
                                          );
                                        })()}

                                        <div>
                                          {renderCategoryHeader("Search the web", "3+", "web")}
                                          <div className="space-y-0.5">
                                            {webList.map((item, i) =>
                                              renderSearchRow(item, `grp-web-${item.id}-${i}`),
                                            )}
                                          </div>
                                        </div>
                                      </>
                                    ) : (
                                      <>
                                        <div className="px-2.5 pt-1 pb-1 text-[12px] font-semibold text-[#111827] dark:text-white flex items-center justify-between">
                                          <span>
                                            {FILTER_TABS.find((t) => t.id === searchFilterTab)
                                              ?.label || "Results"}{" "}
                                            <span className="font-normal text-black/55 dark:text-white/55">
                                              {activeFilteredItems.length}
                                            </span>
                                          </span>
                                        </div>
                                        {activeFilteredItems.length === 0 ? (
                                          <div className="px-3 py-8 text-center text-[12.5px] text-black/55 dark:text-white/55">
                                            No matching items found
                                          </div>
                                        ) : (
                                          <div className="space-y-0.5">
                                            {activeFilteredItems.map((item, i) =>
                                              renderSearchRow(
                                                item,
                                                `tab-${searchFilterTab}-${item.id}-${i}`,
                                              ),
                                            )}
                                          </div>
                                        )}
                                      </>
                                    )}
                                  </div>

                                  {/* Right Pane: Selected Result Preview & Action Menu Card */}
                                  <div
                                    style={{
                                      backgroundColor: isLightMode
                                        ? "rgba(255, 255, 255, 0.78)"
                                        : "rgba(255, 255, 255, 0.055)",
                                    }}
                                    className="hidden sm:flex flex-1 min-w-0 rounded-[10px] border border-black/[0.06] dark:border-white/[0.08] p-5 flex-col overflow-y-auto sidebar-scroller"
                                  >
                                    {selectedItem ? (
                                      (() => {
                                        const { route, startAppId, matchedStartApp } =
                                          resolveRouteAndApp(selectedItem);
                                        const isStartPinned = Boolean(
                                          startAppId && !startUnpinned.includes(startAppId),
                                        );
                                        const isTaskbarPinned = Boolean(
                                          route && isRoutePinnedToTaskbar(taskbarPins, route),
                                        );
                                        const canPin = Boolean(
                                          route &&
                                          getItemBucket(selectedItem) === "apps" &&
                                          selectedItem.type !== "channel",
                                        );
                                        const canUninstall = Boolean(
                                          startAppId &&
                                          matchedStartApp &&
                                          isAppUninstallable(matchedStartApp),
                                        );
                                        const actionBtnCls =
                                          "w-full h-[34px] px-3 rounded-[6px] flex items-center gap-3 text-[12.5px] text-[#111827] dark:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors cursor-pointer text-left border-none bg-transparent";

                                        const viveIdMatch = selectedItem.id.startsWith("vive-")
                                          ? selectedItem.subtitle?.match(/ID\s+(\d{8})/)?.[1]
                                          : undefined;

                                        return (
                                          <>
                                            <div className="flex flex-col items-center text-center pt-2 pb-4">
                                              <div className="mb-3 flex items-center justify-center">
                                                {renderResultIcon(selectedItem, true)}
                                              </div>
                                              <div className="text-[17px] font-semibold text-[#111827] dark:text-white leading-snug max-w-full break-words">
                                                <FluentEmojiText>
                                                  {selectedItem.title}
                                                </FluentEmojiText>
                                              </div>
                                              <div className="text-[12px] text-black/60 dark:text-white/60 mt-0.5">
                                                <FluentEmojiText>
                                                  {selectedItem.subtitle === "Switch page"
                                                    ? "App"
                                                    : selectedItem.subtitle || "App"}
                                                </FluentEmojiText>
                                              </div>
                                            </div>

                                            <div className="border-t border-black/[0.08] dark:border-white/[0.08] pt-3 space-y-0.5">
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  handleSelectSearchResult(selectedItem)
                                                }
                                                className={actionBtnCls}
                                              >
                                                <ExternalLink className="w-4 h-4 opacity-80 shrink-0" />
                                                <span>Open</span>
                                              </button>

                                              {selectedItem.type === "setting-toggle" &&
                                                selectedItem.settingKey && (
                                                  <button
                                                    type="button"
                                                    onClick={() => {
                                                      const nextVal =
                                                        !settings[selectedItem.settingKey!];
                                                      updateSetting(
                                                        selectedItem.settingKey!,
                                                        nextVal,
                                                      );
                                                      showAppToast(
                                                        nextVal
                                                          ? `Enabled ${selectedItem.title}`
                                                          : `Disabled ${selectedItem.title}`,
                                                        { source: "search" },
                                                      );
                                                    }}
                                                    className={actionBtnCls}
                                                  >
                                                    <Check className="w-4 h-4 opacity-80 shrink-0" />
                                                    <span>
                                                      {settings[selectedItem.settingKey]
                                                        ? "Turn off"
                                                        : "Turn on"}
                                                    </span>
                                                  </button>
                                                )}

                                              {(getItemBucket(selectedItem) === "apps" ||
                                                selectedItem.type === "tool") && (
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    if (route) {
                                                      onLaunchNewWindow(route);
                                                      saveToHistory(selectedItem.title, {
                                                        type: selectedItem.type,
                                                        logo: selectedItem.logo,
                                                        startAppId,
                                                        subtitle: selectedItem.subtitle,
                                                      });
                                                      setIsSearchOpen(false);
                                                    } else {
                                                      handleSelectSearchResult(selectedItem);
                                                    }
                                                    showAppToast(
                                                      `Running ${selectedItem.title} as administrator`,
                                                      { source: "search" },
                                                    );
                                                  }}
                                                  className={actionBtnCls}
                                                >
                                                  <Shield className="w-4 h-4 opacity-80 shrink-0" />
                                                  <span>Run as administrator</span>
                                                </button>
                                              )}

                                              {canPin && startAppId && (
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    if (isStartPinned) {
                                                      pinActions.unpinFromStart(startAppId);
                                                      showAppToast(
                                                        `Unpinned ${selectedItem.title} from Start`,
                                                        { source: "search" },
                                                      );
                                                    } else {
                                                      pinActions.pinToStart(startAppId);
                                                      showAppToast(
                                                        `Pinned ${selectedItem.title} to Start`,
                                                        { source: "search" },
                                                      );
                                                    }
                                                  }}
                                                  className={actionBtnCls}
                                                >
                                                  {isStartPinned ? (
                                                    <PinOff className="w-4 h-4 opacity-80 shrink-0" />
                                                  ) : (
                                                    <Pin className="w-4 h-4 opacity-80 shrink-0" />
                                                  )}
                                                  <span>
                                                    {isStartPinned
                                                      ? "Unpin from Start"
                                                      : "Pin to Start"}
                                                  </span>
                                                </button>
                                              )}

                                              {canPin && route && (
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    if (isTaskbarPinned) {
                                                      pinActions.unpinFromTaskbar(route);
                                                      showAppToast(
                                                        `Unpinned ${selectedItem.title} from taskbar`,
                                                        { source: "search" },
                                                      );
                                                    } else {
                                                      pinActions.pinToTaskbar(
                                                        route,
                                                        selectedItem.title,
                                                      );
                                                      showAppToast(
                                                        `Pinned ${selectedItem.title} to taskbar`,
                                                        { source: "search" },
                                                      );
                                                    }
                                                  }}
                                                  className={actionBtnCls}
                                                >
                                                  {isTaskbarPinned ? (
                                                    <PinOff className="w-4 h-4 opacity-80 shrink-0" />
                                                  ) : (
                                                    <Pin className="w-4 h-4 opacity-80 shrink-0" />
                                                  )}
                                                  <span>
                                                    {isTaskbarPinned
                                                      ? "Unpin from taskbar"
                                                      : "Pin to taskbar"}
                                                  </span>
                                                </button>
                                              )}

                                              {getItemBucket(selectedItem) === "apps" && (
                                                <>
                                                  <button
                                                    type="button"
                                                    onClick={() => {
                                                      const settingsRoute =
                                                        getEffectiveDefaultSettingsRoute(
                                                          Boolean(settings.settingsImmersive),
                                                        );
                                                      onLaunchRoute(
                                                        settingsRoute,
                                                        settingsRoute === "/settings-uwp"
                                                          ? {
                                                              uwpCategory: "search-apps",
                                                              uwpSubPage: "apps",
                                                              sectionNonce: Date.now(),
                                                            }
                                                          : { appSection: "apps" },
                                                      );
                                                      setIsSearchOpen(false);
                                                    }}
                                                    className={actionBtnCls}
                                                  >
                                                    <SettingsIcon className="w-4 h-4 opacity-80 shrink-0" />
                                                    <span>App settings</span>
                                                  </button>
                                                  <button
                                                    type="button"
                                                    onClick={() => {
                                                      onLaunchRoute("/feedback");
                                                      setIsSearchOpen(false);
                                                    }}
                                                    className={actionBtnCls}
                                                  >
                                                    <Star className="w-4 h-4 opacity-80 shrink-0" />
                                                    <span>Rate and review</span>
                                                  </button>
                                                </>
                                              )}

                                              {viveIdMatch && (
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    navigator.clipboard
                                                      ?.writeText(viveIdMatch)
                                                      .catch(() => {});
                                                    showAppToast(
                                                      `Copied Velocity ID ${viveIdMatch}`,
                                                      { source: "search" },
                                                    );
                                                  }}
                                                  className={actionBtnCls}
                                                >
                                                  <Copy className="w-4 h-4 opacity-80 shrink-0" />
                                                  <span>Copy ID ({viveIdMatch})</span>
                                                </button>
                                              )}

                                              <button
                                                type="button"
                                                onClick={() => {
                                                  const shareValue =
                                                    selectedItem.externalUrl ||
                                                    route ||
                                                    selectedItem.title;
                                                  navigator.clipboard
                                                    ?.writeText(shareValue)
                                                    .catch(() => {});
                                                  showAppToast(
                                                    `Copied "${selectedItem.title}" to clipboard`,
                                                    { source: "search" },
                                                  );
                                                }}
                                                className={actionBtnCls}
                                              >
                                                <Share2 className="w-4 h-4 opacity-80 shrink-0" />
                                                <span>Share</span>
                                              </button>

                                              {canUninstall && startAppId && (
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    uninstallApp(startAppId);
                                                    setSelectedSearchResultId(null);
                                                    showAppToast(
                                                      `Uninstalled ${selectedItem.title}`,
                                                      { source: "search" },
                                                    );
                                                  }}
                                                  className={actionBtnCls}
                                                >
                                                  <Trash2 className="w-4 h-4 opacity-80 shrink-0" />
                                                  <span>Uninstall</span>
                                                </button>
                                              )}
                                            </div>
                                          </>
                                        );
                                      })()
                                    ) : (
                                      <div className="flex-1 flex flex-col items-center justify-center text-center text-black/55 dark:text-white/55 text-[12.5px]">
                                        <Search className="w-8 h-8 mb-2 opacity-40" />
                                        <span>Select a search result to view actions</span>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })()}
                        </motion.div>
                      )}
                    </AnimatePresence>,
                    document.body,
                  )}
              </motion.div>

              {/* Mobile order: Start in the middle between Search and Task view */}
              {isMobileMode && startButtonEl}

              {/* Task View / Open Windows Button */}
              <motion.div
                layout="position"
                transition={{ layout: taskbarLayoutTransition }}
                className={`relative shrink-0 ${isSunValleyLayout ? "h-full flex items-center" : ""}`}
              >
                <button
                  id="btn-taskbar-taskview"
                  type="button"
                  onClick={() => {
                    onCloseStartMenu();
                    onCloseDirectCommand();
                    setIsSearchOpen(false);
                    setIsTaskViewOpen((prev) => !prev);
                  }}
                  onMouseEnter={(e) => {
                    if (!isMobileMode) showTooltip("Task view", e);
                  }}
                  onMouseLeave={() => setHoverTooltip(null)}
                  aria-label="Task view"
                  className={`taskbar-press-btn ${
                    isMobileMode
                      ? "min-w-[60px] h-[42px] rounded-[10px]"
                      : isSunValleyLayout
                        ? "w-[44px] h-full rounded-none"
                        : `${btnSizeClass} rounded-[6px]`
                  } flex items-center justify-center transition-colors duration-150 cursor-pointer border-none ${
                    isTaskViewOpen
                      ? "bg-white/55 dark:bg-white/[0.14]"
                      : "hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
                  }`}
                >
                  <span className="taskbar-press-icon inline-flex items-center justify-center">
                    <FluentAdaptiveIcon
                      glyph="windowMultiple"
                      legacy={
                        <img
                          src="/assets/aistudio/new_taskview_b01f63c9.png"
                          alt=""
                          draggable={false}
                          className={`${isMobileMode ? "w-[22px] h-[22px]" : appIconSizeClass} object-contain select-none pointer-events-none`}
                        />
                      }
                      className={`${isMobileMode ? "w-[22px] h-[22px]" : appIconSizeClass} select-none pointer-events-none`}
                    />
                  </span>
                </button>

                {typeof document !== "undefined" &&
                  createPortal(
                    <TaskViewSwitcher
                      ref={taskViewRef}
                      isOpen={isTaskViewOpen}
                      tabs={tabs}
                      activeTabId={activeTabId}
                      windowStates={windowStates}
                      virtualDesktops={virtualDesktops}
                      activeDesktopId={activeDesktopId}
                      wallpaperUrl={resolveDesktopWallpaper(settings).image}
                      isMobileMode={isMobileMode}
                      isLightMode={isLightMode}
                      reduceMotion={Boolean(settings.reduceAllMotion || settings.animateDockFlyouts === false)}
                      topInsetPx={
                        isMobileMode
                          ? MOBILE_TOP_BAR_HEIGHT_PX
                          : taskbarLocation === "top"
                            ? taskbarThickness + effectiveTaskbarBottom
                            : 0
                      }
                      bottomInsetPx={
                        isMobileMode
                          ? MOBILE_TASKBAR_HEIGHT_PX
                          : taskbarLocation === "bottom"
                            ? taskbarThickness + effectiveTaskbarBottom
                            : 0
                      }
                      leftInsetPx={
                        !isMobileMode && taskbarLocation === "left"
                          ? taskbarThickness + effectiveTaskbarBottom
                          : 0
                      }
                      rightInsetPx={
                        !isMobileMode && taskbarLocation === "right"
                          ? taskbarThickness + effectiveTaskbarBottom
                          : 0
                      }
                      onSelectWindow={(tabId) => {
                        if (onFocusWindow) {
                          onFocusWindow(tabId);
                        } else {
                          onTaskbarWindowClick(tabId);
                        }
                      }}
                      onCloseWindow={onCloseWindow}
                      onCloseAllWindows={() => {
                        if (onCloseAllWindows) {
                          onCloseAllWindows();
                        } else {
                          desktopTabs.forEach((t) => onCloseWindow(t.id));
                        }
                      }}
                      onCreateNewWindow={onCreateNewWindow}
                      onSwitchDesktop={(id) => onSwitchDesktop?.(id)}
                      onCreateDesktop={() =>
                        onCreateDesktop ? onCreateDesktop() : activeDesktopId
                      }
                      onCloseDesktop={(id) => onCloseDesktop?.(id)}
                      onRenameDesktop={(id, name) => onRenameDesktop?.(id, name)}
                      onMoveWindowToDesktop={(tabId, deskId) =>
                        onMoveWindowToDesktop?.(tabId, deskId)
                      }
                      onClose={() => setIsTaskViewOpen(false)}
                    />,
                    document.body,
                  )}
              </motion.div>

              {/* Unified Draggable Taskbar App Icons (pinned + open windows — hidden in Mobile mode) */}
              {!isMobileMode && (
                <AnimatePresence mode="popLayout" initial={false}>
                  {orderedTaskbarSlots.map((slot) => {
                    const isSlotDragged = draggedSlotKey === slot.key;
                    const dropSide =
                      taskbarDropTarget?.key === slot.key ? taskbarDropTarget.side : null;

                    if (slot.kind === "pinned") {
                      const { pinned, matchingTabs } = slot;
                      if (matchingTabs.length === 0) {
                        const isBouncing = Boolean(bouncingKeys[slot.key]);
                        return (
                          <motion.div
                            key={slot.key}
                            role="button"
                            layout="position"
                            initial={
                              (settings.reduceAllMotion || settings.animateDock === false) ? false : { opacity: 0, scale: 0.72, y: 12 }
                            }
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={
                              (settings.reduceAllMotion || settings.animateDock === false)
                                ? undefined
                                : { opacity: 0, scale: 0.72, y: 12 }
                            }
                            transition={{ layout: taskbarLayoutTransition, duration: 0.2 }}
                            tabIndex={0}
                            draggable
                            onClick={() => {
                              if (!draggedSlotKey) {
                                onCloseStartMenu();
                                onCloseDirectCommand();
                                setIsSearchOpen(false);
                                onLaunchRoute(pinned.route);
                              }
                            }}
                            onMouseDown={(e) => {
                              if (e.button === 1) e.preventDefault();
                            }}
                            onAuxClick={(e) => {
                              if (e.button !== 1) return;
                              e.preventDefault();
                              onCloseStartMenu();
                              onCloseDirectCommand();
                              setIsSearchOpen(false);
                              onLaunchNewWindow(pinned.route);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                onCloseStartMenu();
                                onCloseDirectCommand();
                                setIsSearchOpen(false);
                                onLaunchRoute(pinned.route);
                              }
                            }}
                            onDragStart={(e) => {
                              e.dataTransfer.effectAllowed = "move";
                              e.dataTransfer.setData("text/plain", slot.key);
                              setHoverTooltip(null);
                              setDraggedSlotKey(slot.key);
                            }}
                            onDragOver={(e) => {
                              if (!draggedSlotKey || draggedSlotKey === slot.key) return;
                              e.preventDefault();
                              const rect = e.currentTarget.getBoundingClientRect();
                              const side = isVertical
                                ? e.clientY < rect.top + rect.height / 2
                                  ? "before"
                                  : "after"
                                : e.clientX < rect.left + rect.width / 2
                                  ? "before"
                                  : "after";
                              setTaskbarDropTarget({ key: slot.key, side });
                            }}
                            onDragLeave={(e) => {
                              if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                                setTaskbarDropTarget((prev) =>
                                  prev?.key === slot.key ? null : prev,
                                );
                              }
                            }}
                            onDrop={(e) => {
                              e.preventDefault();
                              const side =
                                taskbarDropTarget?.key === slot.key
                                  ? taskbarDropTarget.side
                                  : "before";
                              handleTaskbarSlotDrop(slot.key, side);
                              setDraggedSlotKey(null);
                              setTaskbarDropTarget(null);
                            }}
                            onDragEnd={() => {
                              setDraggedSlotKey(null);
                              setTaskbarDropTarget(null);
                            }}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setTaskMenu({
                                route: pinned.route,
                                title: pinned.title,
                                x: e.clientX,
                                y: e.clientY,
                              });
                            }}
                            onMouseEnter={(e) => !draggedSlotKey && showTooltip(pinned.title, e)}
                            onMouseLeave={() => setHoverTooltip(null)}
                            aria-label={pinned.title}
                            className={`taskbar-press-btn relative ${
                              showTaskbarLabels
                                ? "h-[36px] px-2.5 w-auto max-w-[148px] gap-1.5 rounded-[6px]"
                                : isSunValleyLayout
                                  ? "w-[46px] h-full rounded-none"
                                  : `${btnSizeClass} rounded-[6px]`
                            } flex items-center justify-center shrink-0 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors duration-150 cursor-pointer border-0 outline-none select-none ${
                              isSlotDragged ? "opacity-45 scale-90" : ""
                            }`}
                          >
                            {dropSide === "before" && (
                              <span
                                className={
                                  isVertical
                                    ? "absolute -top-[2px] left-1.5 right-1.5 h-[2.5px] rounded-full bg-[#0078d4] dark:bg-[#4cc2ff] pointer-events-none"
                                    : "absolute -left-[2px] top-1.5 bottom-1.5 w-[2.5px] rounded-full bg-[#0078d4] dark:bg-[#4cc2ff] pointer-events-none"
                                }
                              />
                            )}
                            {dropSide === "after" && (
                              <span
                                className={
                                  isVertical
                                    ? "absolute -bottom-[2px] left-1.5 right-1.5 h-[2.5px] rounded-full bg-[#0078d4] dark:bg-[#4cc2ff] pointer-events-none"
                                    : "absolute -right-[2px] top-1.5 bottom-1.5 w-[2.5px] rounded-full bg-[#0078d4] dark:bg-[#4cc2ff] pointer-events-none"
                                }
                              />
                            )}
                            <span className="taskbar-press-icon inline-flex items-center justify-center">
                              <motion.span
                                className="inline-flex items-center justify-center"
                                animate={
                                  !(settings.reduceAllMotion || settings.animateDock === false) && isBouncing
                                    ? taskbarBounceKeyframes
                                    : { y: 0, scale: 1 }
                                }
                                transition={taskbarBounceTransition}
                              >
                                <StartMenuRouteIcon
                                  route={pinned.route}
                                  className={`${appIconSizeClass} shrink-0`}
                                />
                              </motion.span>
                            </span>
                            {showTaskbarLabels && (
                              <span className="text-[11.5px] font-medium truncate max-w-[96px]">
                                {pinned.title}
                              </span>
                            )}
                          </motion.div>
                        );
                      }

                      return matchingTabs.map((tab, tabIdx) => {
                        const ws = windowStates[tab.id];
                        const isFocused = tab.id === activeTabId && !ws?.isMinimized;
                        const itemKey = tabIdx === 0 ? slot.key : tab.id;
                        const bounceLookupKey = tabIdx === 0 ? slot.key : `tab:${tab.id}`;
                        const isBouncing = Boolean(bouncingKeys[bounceLookupKey]);
                        return (
                          <motion.div
                            key={itemKey}
                            role="button"
                            layout="position"
                            initial={
                              (settings.reduceAllMotion || settings.animateDock === false) ? false : { opacity: 0, scale: 0.72, y: 12 }
                            }
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={
                              (settings.reduceAllMotion || settings.animateDock === false)
                                ? undefined
                                : { opacity: 0, scale: 0.72, y: 12 }
                            }
                            transition={{ layout: taskbarLayoutTransition, duration: 0.2 }}
                            tabIndex={0}
                            draggable
                            onClick={(e) => {
                              if (!draggedSlotKey) {
                                onCloseStartMenu();
                                onCloseDirectCommand();
                                setIsSearchOpen(false);
                                if (e.shiftKey) {
                                  onLaunchNewWindow(getAppLaunchRoute(tab.route));
                                } else {
                                  onTaskbarWindowClick(tab.id);
                                }
                              }
                            }}
                            onMouseDown={(e) => {
                              if (e.button === 1) e.preventDefault();
                            }}
                            onAuxClick={(e) => {
                              if (e.button !== 1) return;
                              e.preventDefault();
                              onCloseStartMenu();
                              onCloseDirectCommand();
                              setIsSearchOpen(false);
                              onLaunchNewWindow(getAppLaunchRoute(tab.route));
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                onCloseStartMenu();
                                onCloseDirectCommand();
                                setIsSearchOpen(false);
                                onTaskbarWindowClick(tab.id);
                              }
                            }}
                            onDragStart={(e) => {
                              e.dataTransfer.effectAllowed = "move";
                              e.dataTransfer.setData("text/plain", slot.key);
                              setHoverTooltip(null);
                              setDraggedSlotKey(slot.key);
                            }}
                            onDragOver={(e) => {
                              if (!draggedSlotKey || draggedSlotKey === slot.key) return;
                              e.preventDefault();
                              const rect = e.currentTarget.getBoundingClientRect();
                              const side = isVertical
                                ? e.clientY < rect.top + rect.height / 2
                                  ? "before"
                                  : "after"
                                : e.clientX < rect.left + rect.width / 2
                                  ? "before"
                                  : "after";
                              setTaskbarDropTarget({ key: slot.key, side });
                            }}
                            onDragLeave={(e) => {
                              if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                                setTaskbarDropTarget((prev) =>
                                  prev?.key === slot.key ? null : prev,
                                );
                              }
                            }}
                            onDrop={(e) => {
                              e.preventDefault();
                              const side =
                                taskbarDropTarget?.key === slot.key
                                  ? taskbarDropTarget.side
                                  : "before";
                              handleTaskbarSlotDrop(slot.key, side);
                              setDraggedSlotKey(null);
                              setTaskbarDropTarget(null);
                            }}
                            onDragEnd={() => {
                              setDraggedSlotKey(null);
                              setTaskbarDropTarget(null);
                            }}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setTaskMenu({
                                tabId: tab.id,
                                route: tab.route,
                                title: tab.title,
                                x: e.clientX,
                                y: e.clientY,
                              });
                            }}
                            onMouseEnter={(e) => !draggedSlotKey && showTooltip(tab.title, e)}
                            onMouseLeave={() => setHoverTooltip(null)}
                            aria-label={tab.title}
                            className={`taskbar-press-btn relative ${
                              showTaskbarLabels
                                ? "h-[36px] px-2.5 w-auto max-w-[148px] gap-1.5 rounded-[6px]"
                                : isSunValleyLayout
                                  ? "w-[46px] h-full rounded-none"
                                  : `${btnSizeClass} rounded-[6px]`
                            } flex items-center justify-center shrink-0 transition-colors duration-150 cursor-pointer border-0 outline-none select-none ${
                              isFocused
                                ? isSunValleyLayout
                                  ? "bg-black/[0.09] dark:bg-white/[0.14]"
                                  : "bg-black/[0.08] dark:bg-white/[0.12]"
                                : "hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
                            } ${isSlotDragged ? "opacity-45 scale-90" : ""}`}
                          >
                            {tabIdx === 0 && dropSide === "before" && (
                              <span
                                className={
                                  isVertical
                                    ? "absolute -top-[2px] left-1.5 right-1.5 h-[2.5px] rounded-full bg-[#0078d4] dark:bg-[#4cc2ff] pointer-events-none"
                                    : "absolute -left-[2px] top-1.5 bottom-1.5 w-[2.5px] rounded-full bg-[#0078d4] dark:bg-[#4cc2ff] pointer-events-none"
                                }
                              />
                            )}
                            {tabIdx === matchingTabs.length - 1 && dropSide === "after" && (
                              <span
                                className={
                                  isVertical
                                    ? "absolute -bottom-[2px] left-1.5 right-1.5 h-[2.5px] rounded-full bg-[#0078d4] dark:bg-[#4cc2ff] pointer-events-none"
                                    : "absolute -right-[2px] top-1.5 bottom-1.5 w-[2.5px] rounded-full bg-[#0078d4] dark:bg-[#4cc2ff] pointer-events-none"
                                }
                              />
                            )}
                            <span className="taskbar-press-icon inline-flex items-center justify-center">
                              <motion.span
                                className="inline-flex items-center justify-center"
                                animate={
                                  !(settings.reduceAllMotion || settings.animateDock === false) && isBouncing
                                    ? taskbarBounceKeyframes
                                    : { y: 0, scale: 1 }
                                }
                                transition={taskbarBounceTransition}
                              >
                                <StartMenuRouteIcon
                                  route={tab.route}
                                  className={`${appIconSizeClass} shrink-0`}
                                />
                              </motion.span>
                            </span>
                            {showTaskbarLabels && (
                              <span className="text-[11.5px] font-medium truncate max-w-[96px]">
                                {tab.title}
                              </span>
                            )}
                            <span
                              data-taskbar-indicator="true"
                              data-focused={isFocused ? "true" : "false"}
                              className={`ult-tb-indicator absolute transition-all duration-200 ${
                                isVertical
                                  ? `rounded-full ${taskbarLocation === "right" ? "right-[2px]" : "left-[2px]"} top-1/2 -translate-y-1/2 w-[3px] ${
                                      isFocused
                                        ? "h-[16px] bg-[#0078d4] dark:bg-[#4cc2ff]"
                                        : "h-[6px] bg-black/40 dark:bg-white/50"
                                    }`
                                  : isSunValleyLayout
                                    ? `bottom-0 left-1/2 -translate-x-1/2 h-[2.5px] rounded-none ${
                                        isFocused
                                          ? "w-[calc(100%-6px)] bg-[#0078d4] dark:bg-[#4cc2ff]"
                                          : "w-[26px] bg-black/45 dark:bg-white/60"
                                      }`
                                    : `rounded-full bottom-[2px] left-1/2 -translate-x-1/2 h-[3px] ${
                                        isFocused
                                          ? "w-[16px] bg-[#0078d4] dark:bg-[#4cc2ff]"
                                          : "w-[6px] bg-black/40 dark:bg-white/50"
                                      }`
                              }`}
                            />
                          </motion.div>
                        );
                      });
                    }

                    const { tab } = slot;
                    const ws = windowStates[tab.id];
                    const isFocused = tab.id === activeTabId && !ws?.isMinimized;
                    const isBouncing = Boolean(bouncingKeys[slot.key]);
                    return (
                      <motion.div
                        key={slot.key}
                        role="button"
                        layout="position"
                        initial={
                          (settings.reduceAllMotion || settings.animateDock === false) ? false : { opacity: 0, scale: 0.72, y: 12 }
                        }
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={
                          (settings.reduceAllMotion || settings.animateDock === false) ? undefined : { opacity: 0, scale: 0.72, y: 12 }
                        }
                        transition={{ layout: taskbarLayoutTransition, duration: 0.2 }}
                        tabIndex={0}
                        draggable
                        onClick={(e) => {
                          if (!draggedSlotKey) {
                            onCloseStartMenu();
                            onCloseDirectCommand();
                            setIsSearchOpen(false);
                            if (e.shiftKey) {
                              onLaunchNewWindow(getAppLaunchRoute(tab.route));
                            } else {
                              onTaskbarWindowClick(tab.id);
                            }
                          }
                        }}
                        onMouseDown={(e) => {
                          if (e.button === 1) e.preventDefault();
                        }}
                        onAuxClick={(e) => {
                          if (e.button !== 1) return;
                          e.preventDefault();
                          onCloseStartMenu();
                          onCloseDirectCommand();
                          setIsSearchOpen(false);
                          onLaunchNewWindow(getAppLaunchRoute(tab.route));
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            onCloseStartMenu();
                            onCloseDirectCommand();
                            setIsSearchOpen(false);
                            onTaskbarWindowClick(tab.id);
                          }
                        }}
                        onDragStart={(e) => {
                          e.dataTransfer.effectAllowed = "move";
                          e.dataTransfer.setData("text/plain", slot.key);
                          setHoverTooltip(null);
                          setDraggedSlotKey(slot.key);
                        }}
                        onDragOver={(e) => {
                          if (!draggedSlotKey || draggedSlotKey === slot.key) return;
                          e.preventDefault();
                          const rect = e.currentTarget.getBoundingClientRect();
                          const side = isVertical
                            ? e.clientY < rect.top + rect.height / 2
                              ? "before"
                              : "after"
                            : e.clientX < rect.left + rect.width / 2
                              ? "before"
                              : "after";
                          setTaskbarDropTarget({ key: slot.key, side });
                        }}
                        onDragLeave={(e) => {
                          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                            setTaskbarDropTarget((prev) => (prev?.key === slot.key ? null : prev));
                          }
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          const side =
                            taskbarDropTarget?.key === slot.key ? taskbarDropTarget.side : "before";
                          handleTaskbarSlotDrop(slot.key, side);
                          setDraggedSlotKey(null);
                          setTaskbarDropTarget(null);
                        }}
                        onDragEnd={() => {
                          setDraggedSlotKey(null);
                          setTaskbarDropTarget(null);
                        }}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setTaskMenu({
                            tabId: tab.id,
                            route: tab.route,
                            title: tab.title,
                            x: e.clientX,
                            y: e.clientY,
                          });
                        }}
                        onMouseEnter={(e) => !draggedSlotKey && showTooltip(tab.title, e)}
                        onMouseLeave={() => setHoverTooltip(null)}
                        aria-label={tab.title}
                        className={`taskbar-press-btn relative ${
                          showTaskbarLabels
                            ? "h-[36px] px-2.5 w-auto max-w-[148px] gap-1.5 rounded-[6px]"
                            : isSunValleyLayout
                              ? "w-[46px] h-full rounded-none"
                              : `${btnSizeClass} rounded-[6px]`
                        } flex items-center justify-center shrink-0 transition-colors duration-150 cursor-pointer border-0 outline-none select-none ${
                          isFocused
                            ? isSunValleyLayout
                              ? "bg-black/[0.09] dark:bg-white/[0.14]"
                              : "bg-black/[0.08] dark:bg-white/[0.12]"
                            : "hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
                        } ${isSlotDragged ? "opacity-45 scale-90" : ""}`}
                      >
                        {dropSide === "before" && (
                          <span
                            className={
                              isVertical
                                ? "absolute -top-[2px] left-1.5 right-1.5 h-[2.5px] rounded-full bg-[#0078d4] dark:bg-[#4cc2ff] pointer-events-none"
                                : "absolute -left-[2px] top-1.5 bottom-1.5 w-[2.5px] rounded-full bg-[#0078d4] dark:bg-[#4cc2ff] pointer-events-none"
                            }
                          />
                        )}
                        {dropSide === "after" && (
                          <span
                            className={
                              isVertical
                                ? "absolute -bottom-[2px] left-1.5 right-1.5 h-[2.5px] rounded-full bg-[#0078d4] dark:bg-[#4cc2ff] pointer-events-none"
                                : "absolute -right-[2px] top-1.5 bottom-1.5 w-[2.5px] rounded-full bg-[#0078d4] dark:bg-[#4cc2ff] pointer-events-none"
                            }
                          />
                        )}
                        <span className="taskbar-press-icon inline-flex items-center justify-center">
                          <motion.span
                            className="inline-flex items-center justify-center"
                            animate={
                              !(settings.reduceAllMotion || settings.animateDock === false) && isBouncing
                                ? taskbarBounceKeyframes
                                : { y: 0, scale: 1 }
                            }
                            transition={taskbarBounceTransition}
                          >
                            <StartMenuRouteIcon
                              route={tab.route}
                              className={`${appIconSizeClass} shrink-0`}
                            />
                          </motion.span>
                        </span>
                        {showTaskbarLabels && (
                          <span className="text-[11.5px] font-medium truncate max-w-[96px]">
                            {tab.title}
                          </span>
                        )}
                        <span
                          data-taskbar-indicator="true"
                          data-focused={isFocused ? "true" : "false"}
                          className={`ult-tb-indicator absolute transition-all duration-200 ${
                            isVertical
                              ? `rounded-full ${taskbarLocation === "right" ? "right-[2px]" : "left-[2px]"} top-1/2 -translate-y-1/2 w-[3px] ${
                                  isFocused
                                    ? "h-[16px] bg-[#0078d4] dark:bg-[#4cc2ff]"
                                    : "h-[6px] bg-black/40 dark:bg-white/50"
                                }`
                              : isSunValleyLayout
                                ? `bottom-0 left-1/2 -translate-x-1/2 h-[2.5px] rounded-none ${
                                    isFocused
                                      ? "w-[calc(100%-6px)] bg-[#0078d4] dark:bg-[#4cc2ff]"
                                      : "w-[26px] bg-black/45 dark:bg-white/60"
                                  }`
                                : `rounded-full bottom-[2px] left-1/2 -translate-x-1/2 h-[3px] ${
                                    isFocused
                                      ? "w-[16px] bg-[#0078d4] dark:bg-[#4cc2ff]"
                                      : "w-[6px] bg-black/40 dark:bg-white/50"
                                  }`
                          }`}
                        />
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              )}
            </div>
          </LayoutGroup>

          {/* 3. Right / Bottom System Tray (Desktop mode only; moved to top bar in Mobile mode) */}
          {!isMobileMode && (
            <div
              style={
                isSplitFloating
                  ? {
                      backgroundColor: isLightMode
                        ? "rgba(226, 233, 243, 0.76)"
                        : "rgba(28, 30, 36, 0.80)",
                      backdropFilter: "blur(36px) saturate(165%)",
                      WebkitBackdropFilter: "blur(36px) saturate(165%)",
                      borderRadius: "10px",
                    }
                  : undefined
              }
              onContextMenu={
                isSplitFloating
                  ? (e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setHoverTooltip(null);
                      setTaskMenu(null);
                      setTaskbarContextMenu({ x: e.clientX, y: e.clientY });
                    }
                  : undefined
              }
              className={`flex items-center shrink-0 ${
                isSplitFloating
                  ? `windows-taskbar-split-island pointer-events-auto ${
                      isVertical
                        ? "flex-col gap-1 w-full p-1"
                        : "gap-0.5 sm:gap-1 h-full px-1.5 sm:px-2"
                    }`
                  : isVertical
                    ? "flex-col gap-1 w-full"
                    : "gap-0.5 sm:gap-1 h-full"
              }`}
            >
              {isLeftAligned && !isSplitFloating && !isSunValleyLayout && (
                <button
                  id="btn-taskbar-weather"
                  type="button"
                  onClick={handleToggleWidgets}
                  onMouseEnter={handleWeatherMouseEnter}
                  onMouseLeave={handleWeatherMouseLeave}
                  aria-expanded={isWidgetsOpen}
                  className={`taskbar-press-btn ${
                    isVertical
                      ? "flex flex-col items-center justify-center w-full py-1 px-0.5"
                      : "hidden lg:flex items-center h-[34px] px-2 mr-0.5"
                  } rounded-[5px] transition-colors duration-150 cursor-pointer border-0 outline-none focus:outline-none shrink-0 text-left ${
                    isWidgetsOpen
                      ? "bg-black/[0.08] dark:bg-white/[0.12]"
                      : "hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
                  }`}
                >
                  <span
                    className={`taskbar-press-icon inline-flex items-center ${isVertical ? "flex-col gap-0.5" : "gap-2"}`}
                  >
                    <div
                      id="windows-taskbar-weather-sun"
                      className="w-7 h-7 shrink-0 flex items-center justify-center"
                    >
                      <TaskbarWeatherIcon
                        temp={activeCityWeather.temp}
                        condition={activeCityWeather.condition}
                        weatherCode={activeCityWeather.weatherCode}
                        isDay={activeCityWeather.isDay}
                        className="w-7 h-7"
                      />
                    </div>
                    <span
                      className={`${isVertical ? "text-[10px] leading-none" : "text-[11.5px]"} font-medium tabular-nums`}
                    >
                      {isVertical ? `${activeCityWeather.temp}°` : `${activeCityWeather.temp}°C`}
                    </span>
                  </span>
                </button>
              )}

              <div className={`relative hidden sm:block ${isSunValleyLayout ? "h-full" : ""}`}>
                <button
                  id="btn-taskbar-tray-overflow"
                  type="button"
                  onClick={() => {
                    onCloseDirectCommand();
                    setIsQuickSettingsOpen(false);
                    setIsTrayOverflowOpen((prev) => !prev);
                  }}
                  aria-label="Show hidden icons"
                  className={`taskbar-press-btn ${
                    isVertical
                      ? "w-8 h-7 rounded-[5px]"
                      : isSunValleyLayout
                        ? "w-7 h-full rounded-none"
                        : "w-7 h-[34px] rounded-[5px]"
                  } flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-none`}
                >
                  <span className="taskbar-press-icon inline-flex items-center justify-center">
                    <FluentAdaptiveIcon
                      glyph="chevronUp"
                      legacy={
                        <ChevronUp
                          className={`w-3.5 h-3.5 transition-transform ${isTrayOverflowOpen ? "rotate-180" : ""}`}
                        />
                      }
                      className={`w-3.5 h-3.5 transition-transform ${isTrayOverflowOpen ? "rotate-180" : ""}`}
                    />
                  </span>
                </button>

                <AnimatePresence>
                  {isTrayOverflowOpen && (
                    <motion.div
                      ref={trayOverflowRef}
                      initial={{ opacity: 0, y: taskbarLocation === "top" ? -10 : 10, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: taskbarLocation === "top" ? -10 : 10, scale: 0.96 }}
                      transition={{ duration: 0.14 }}
                      style={{
                        bottom:
                          taskbarLocation === "top"
                            ? undefined
                            : taskbarLocation === "bottom"
                              ? `${flyoutBottomOffset}px`
                              : "12px",
                        top: taskbarLocation === "top" ? `${flyoutBottomOffset}px` : undefined,
                        left: taskbarLocation === "left" ? `${flyoutBottomOffset}px` : undefined,
                        right:
                          taskbarLocation === "left"
                            ? undefined
                            : taskbarLocation === "right"
                              ? `${flyoutBottomOffset}px`
                              : "48px",
                        backgroundColor: isLightMode
                          ? "rgba(245, 245, 247, 0.92)"
                          : "rgba(30, 32, 37, 0.92)",
                        backdropFilter: "blur(28px)",
                      }}
                      className={`fixed w-[195px] p-1.5 ${
                        isSunValleyLayout ? "rounded-none" : "rounded-[10px]"
                      } border border-black/10 dark:border-white/[0.12] shadow-2xl space-y-0.5 z-[9500]`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          updateSetting("nativeKeyboard", !settings.nativeKeyboard);
                          setIsTrayOverflowOpen(false);
                        }}
                        className="w-full h-8 px-2.5 rounded-[6px] flex items-center gap-2.5 text-[12px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer text-left border-none"
                      >
                        <FluentAdaptiveIcon
                          glyph="keyboard"
                          legacy={<Keyboard className="w-3.5 h-3.5" />}
                          className="w-3.5 h-3.5"
                        />
                        <span>
                          {settings.nativeKeyboard ? "Hide touch keyboard" : "Touch keyboard"}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onLaunchRoute(
                            getEffectiveDefaultSettingsRoute(Boolean(settings.settingsImmersive)),
                          );
                          setIsTrayOverflowOpen(false);
                        }}
                        className="w-full h-8 px-2.5 rounded-[6px] flex items-center gap-2.5 text-[12px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer text-left border-none"
                      >
                        <FluentAdaptiveIcon
                          glyph="settings"
                          legacy={<SettingsIcon className="w-3.5 h-3.5" />}
                          className="w-3.5 h-3.5"
                        />
                        <span>SodiumOS Settings</span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className={`relative ${isSunValleyLayout ? "h-full" : ""}`}>
                <button
                  id="btn-taskbar-quick-settings"
                  type="button"
                  onClick={() => {
                    onCloseDirectCommand();
                    setIsTrayOverflowOpen(false);
                    setIsQuickSettingsOpen((prev) => !prev);
                  }}
                  aria-label="Quick settings"
                  className={`taskbar-press-btn ${
                    isVertical
                      ? "w-9 py-1.5 px-1 justify-center rounded-[5px]"
                      : isSunValleyLayout
                        ? "h-full px-2.5 rounded-none"
                        : "h-[34px] px-2 rounded-[5px]"
                  } flex items-center transition-colors cursor-pointer border-none ${
                    isQuickSettingsOpen
                      ? "bg-black/10 dark:bg-white/[0.14]"
                      : "hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
                  }`}
                >
                  <span
                    className={`taskbar-press-icon inline-flex items-center ${isVertical ? "flex-col gap-1" : "gap-2"}`}
                  >
                    {pcQuickState.airplaneMode ? (
                      <Plane className="w-3.5 h-3.5" />
                    ) : (
                      <FluentAdaptiveIcon
                        glyph="wifi"
                        legacy={<Wifi className="w-3.5 h-3.5" />}
                        className="w-3.5 h-3.5"
                      />
                    )}
                    {isMuted ? (
                      <FluentAdaptiveIcon
                        glyph="speakerMute"
                        legacy={<VolumeX className="w-3.5 h-3.5" />}
                        className="w-3.5 h-3.5"
                      />
                    ) : (
                      <FluentAdaptiveIcon
                        glyph="speaker"
                        legacy={<Volume2 className="w-3.5 h-3.5" />}
                        className="w-3.5 h-3.5"
                      />
                    )}
                  </span>
                </button>
              </div>

              <div
                className={`flex items-center shrink-0 ${
                  isVertical
                    ? "flex-col gap-1 w-full"
                    : isSunValleyLayout
                      ? "gap-0 h-full"
                      : "gap-0"
                }`}
              >
                <TaskbarClock
                  clockTextSizeClass={clockTextSizeClass}
                  heightClass={
                    isFloating ? (taskbarScale === "small" ? "h-[30px]" : "h-[36px]") : "h-[36px]"
                  }
                  isVertical={isVertical}
                  isSunValley={isSunValleyLayout}
                  onClick={() => {
                    onCloseDirectCommand();
                    setIsQuickSettingsOpen((prev) => !prev);
                  }}
                />

                {/* Direct Command icon placed tightly to the right / below Clock Tray */}
                <button
                  id="btn-taskbar-direct-command"
                  type="button"
                  onClick={() => {
                    onCloseStartMenu();
                    setIsSearchOpen(false);
                    setIsQuickSettingsOpen(false);
                    setIsTrayOverflowOpen(false);
                    setIsTaskViewOpen(false);
                    onToggleDirectCommand();
                  }}
                  onMouseEnter={(e) => showTooltip("Direct Command", e)}
                  onMouseLeave={() => setHoverTooltip(null)}
                  aria-label="Direct Command"
                  aria-expanded={isDirectCommandOpen}
                  className={`taskbar-press-btn ${
                    isSunValleyLayout
                      ? "w-[36px] h-full rounded-none"
                      : `${directCmdBtnSizeClass} rounded-[6px]`
                  } flex items-center justify-center shrink-0 transition-colors duration-150 cursor-pointer border-none ${
                    isDirectCommandOpen
                      ? "bg-black/10 dark:bg-white/[0.14]"
                      : "hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
                  }`}
                >
                  <span className="taskbar-press-icon inline-flex items-center justify-center">
                    <FluentAdaptiveIcon
                      glyph="windowConsole"
                      legacy={
                        <img
                          src="/assets/aistudio/direct_command_6240d59d.png"
                          alt="Direct Command"
                          draggable={false}
                          className={`${appIconSizeClass} object-contain select-none pointer-events-none`}
                        />
                      }
                      className={`${appIconSizeClass} select-none pointer-events-none`}
                    />
                  </span>
                </button>
              </div>
            </div>
          )}
        </motion.footer>
      )}

      {/* Portaled Control Center (outside #windows-taskbar so backdropFilter blurs the desktop/windows cleanly) */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isQuickSettingsOpen && (
              <motion.div
                key="windows-control-center"
                ref={quickSettingsRef}
                initial={
                  (settings.reduceAllMotion || settings.animateDockFlyouts === false)
                    ? false
                    : isMobileMode
                      ? { y: -24, opacity: 0 }
                      : { x: taskbarLocation === "left" ? "-110%" : "110%", opacity: 0 }
                }
                animate={{
                  x: 0,
                  y: 0,
                  opacity: 1,
                  transition: (settings.reduceAllMotion || settings.animateDockFlyouts === false)
                    ? { duration: 0 }
                    : { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
                }}
                exit={
                  (settings.reduceAllMotion || settings.animateDockFlyouts === false)
                    ? undefined
                    : isMobileMode
                      ? {
                          y: -20,
                          opacity: 0,
                          transition: { duration: 0.2, ease: [0.4, 0, 1, 1] },
                        }
                      : {
                          x: taskbarLocation === "left" ? "-110%" : "110%",
                          opacity: 0,
                          transition: { duration: 0.2, ease: [0.4, 0, 1, 1] },
                        }
                }
                style={
                  isMobileMode
                    ? {
                        top: `${MOBILE_TOP_BAR_HEIGHT_PX + 8}px`,
                        right: "10px",
                        left: "10px",
                        marginLeft: "auto",
                        marginRight: "auto",
                        zIndex: 9500,
                      }
                    : {
                        bottom:
                          taskbarLocation === "top"
                            ? undefined
                            : taskbarLocation === "bottom"
                              ? `${flyoutBottomOffset}px`
                              : "12px",
                        top: taskbarLocation === "top" ? `${flyoutBottomOffset}px` : undefined,
                        left: taskbarLocation === "left" ? `${flyoutBottomOffset}px` : undefined,
                        right:
                          taskbarLocation === "left"
                            ? undefined
                            : taskbarLocation === "right"
                              ? `${flyoutBottomOffset}px`
                              : "12px",
                        zIndex: 9500,
                      }
                }
                className={
                  isMobileMode
                    ? "fixed w-[calc(100vw-20px)] max-w-[396px]"
                    : "fixed w-[356px] max-w-[calc(100vw-24px)]"
                }
              >
                <div
                  id="windows-control-center"
                  role="dialog"
                  aria-label="Control Center"
                  style={{
                    backgroundColor: isLightMode
                      ? "rgba(243, 243, 243, 0.76)"
                      : "rgba(30, 32, 37, 0.76)",
                    backdropFilter: "blur(42px) saturate(180%)",
                    WebkitBackdropFilter: "blur(42px) saturate(180%)",
                    maxHeight: isMobileMode
                      ? `calc(100vh - ${MOBILE_TOP_BAR_HEIGHT_PX + MOBILE_TASKBAR_HEIGHT_PX + 16}px)`
                      : undefined,
                    overflowY: isMobileMode ? "auto" : undefined,
                  }}
                  className="w-full rounded-[12px] border border-black/10 dark:border-white/[0.12] shadow-[0_16px_42px_rgba(0,0,0,0.28)] p-3.5 space-y-3 select-none text-[#111827] dark:text-white no-scrollbar"
                >
                  {isCustomizingControls ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 pb-1 border-b border-black/[0.07] dark:border-white/[0.08]">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Pencil className="w-3.5 h-3.5 opacity-80 shrink-0" />
                          <span className="text-[12px] font-semibold truncate">
                            Customize controls
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={resetControlLayout}
                            title="Reset to default layout"
                            className="h-6 px-2 rounded-[5px] bg-transparent hover:bg-black/[0.06] dark:hover:bg-white/[0.08] text-[11px] font-medium inline-flex items-center gap-1 border border-black/10 dark:border-white/15 cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Reset</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setIsCustomizingControls(false);
                              setDraggedControlId(null);
                            }}
                            className="cc-control-tile h-6 px-2.5 rounded-[5px] bg-[#0067b8] dark:bg-[#4cc2ff] text-white dark:text-[#0b1220] text-[11px] font-semibold inline-flex items-center gap-1 border-none cursor-pointer shadow-none"
                            data-colored="true"
                          >
                            <Check className="w-3 h-3" />
                            <span>Done</span>
                          </button>
                        </div>
                      </div>

                      <div className="text-[10.5px] opacity-70">
                        Drag tiles or use arrows to rearrange, and add or remove shortcuts.
                      </div>

                      <div className="grid grid-cols-3 gap-2 max-h-[224px] overflow-y-auto pr-0.5 no-scrollbar">
                        {controlCenterIds.map((id, idx) => {
                          const meta = ALL_CONTROL_CENTER_ITEMS.find((item) => item.id === id);
                          if (!meta) return null;
                          const renderCustomIcon = () => {
                            switch (id) {
                              case "theme":
                                return settings.theme === "light" ? (
                                  <Sun className="w-3.5 h-3.5 shrink-0" />
                                ) : (
                                  <Moon className="w-3.5 h-3.5 shrink-0" />
                                );
                              case "night-light":
                                return <Sunset className="w-3.5 h-3.5 shrink-0" />;
                              case "airplane-mode":
                                return <Plane className="w-3.5 h-3.5 shrink-0" />;
                              case "energy-saver":
                                return <Leaf className="w-3.5 h-3.5 shrink-0" />;
                              case "nearby-sharing":
                                return <Share2 className="w-3.5 h-3.5 shrink-0" />;
                              case "touch-keyboard":
                                return <Keyboard className="w-3.5 h-3.5 shrink-0" />;
                              case "mobile-mode":
                                return <Smartphone className="w-3.5 h-3.5 shrink-0" />;
                              case "speedtest":
                                return <Gauge className="w-3.5 h-3.5 shrink-0" />;
                              case "pc-settings":
                                return <SettingsIcon className="w-3.5 h-3.5 shrink-0" />;
                              case "customize":
                                return <Pencil className="w-3.5 h-3.5 shrink-0" />;
                              case "wifi":
                                return <Wifi className="w-3.5 h-3.5 shrink-0" />;
                              case "bluetooth":
                                return <Bluetooth className="w-3.5 h-3.5 shrink-0" />;
                              case "personalization":
                                return <Paintbrush className="w-3.5 h-3.5 shrink-0" />;
                              case "file-explorer":
                                return <FolderOpen className="w-3.5 h-3.5 shrink-0" />;
                              case "notes":
                                return <StickyNote className="w-3.5 h-3.5 shrink-0" />;
                              case "camera":
                                return <Camera className="w-3.5 h-3.5 shrink-0" />;
                              case "calculator":
                                return <CalculatorIcon className="w-3.5 h-3.5 shrink-0" />;
                              case "direct-command":
                                return <Terminal className="w-3.5 h-3.5 shrink-0" />;
                              case "show-desktop":
                                return <Monitor className="w-3.5 h-3.5 shrink-0" />;
                              case "mute-audio":
                                return <VolumeX className="w-3.5 h-3.5 shrink-0" />;
                            }
                          };
                          return (
                            <div
                              key={id}
                              draggable
                              onDragStart={() => setDraggedControlId(id)}
                              onDragOver={(e) => {
                                e.preventDefault();
                              }}
                              onDrop={(e) => {
                                e.preventDefault();
                                if (!draggedControlId || draggedControlId === id) return;
                                const fromIdx = controlCenterIds.indexOf(draggedControlId);
                                if (fromIdx >= 0) moveControlIndex(fromIdx, idx);
                                setDraggedControlId(null);
                              }}
                              onDragEnd={() => setDraggedControlId(null)}
                              className={`relative h-[68px] p-1.5 rounded-[8px] bg-black/[0.05] dark:bg-white/[0.08] border-none flex flex-col items-center justify-between cursor-grab active:cursor-grabbing transition-opacity ${
                                draggedControlId === id ? "opacity-45" : "opacity-100"
                              }`}
                            >
                              <div className="w-full flex items-center justify-between gap-0.5">
                                <div className="flex items-center gap-0.5">
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    onClick={() => moveControlIndex(idx, idx - 1)}
                                    aria-label={`Move ${meta.label} back`}
                                    className="w-4 h-4 rounded-[4px] flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-25 border-none bg-transparent cursor-pointer"
                                  >
                                    <ChevronLeft className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === controlCenterIds.length - 1}
                                    onClick={() => moveControlIndex(idx, idx + 1)}
                                    aria-label={`Move ${meta.label} forward`}
                                    className="w-4 h-4 rounded-[4px] flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-25 border-none bg-transparent cursor-pointer"
                                  >
                                    <ChevronRight className="w-3 h-3" />
                                  </button>
                                </div>
                                {meta.removable && (
                                  <button
                                    type="button"
                                    onClick={() => removeControlId(id)}
                                    aria-label={`Remove ${meta.label}`}
                                    className="w-4 h-4 rounded-[4px] flex items-center justify-center hover:bg-red-500/20 text-red-500 dark:text-red-400 border-none bg-transparent cursor-pointer"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                              <div className="flex flex-col items-center justify-center gap-0.5 pb-0.5 w-full min-w-0">
                                {renderCustomIcon()}
                                <span className="text-[10px] font-medium leading-[1.15] text-center line-clamp-1 max-w-full px-0.5">
                                  {id === "theme"
                                    ? settings.theme === "light"
                                      ? "Light"
                                      : "Dark"
                                    : meta.label}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {ALL_CONTROL_CENTER_ITEMS.some(
                        (item) => !controlCenterIds.includes(item.id),
                      ) && (
                        <div className="pt-2 border-t border-black/[0.07] dark:border-white/[0.08] space-y-1.5">
                          <div className="text-[11px] font-semibold opacity-80">Add shortcuts</div>
                          <div className="flex flex-wrap gap-1.5 max-h-[104px] overflow-y-auto no-scrollbar">
                            {ALL_CONTROL_CENTER_ITEMS.filter(
                              (item) => !controlCenterIds.includes(item.id),
                            ).map((item) => (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => addControlId(item.id)}
                                className="h-[26px] px-2 rounded-[6px] bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.09] dark:hover:bg-white/[0.13] border-none outline-none text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Plus className="w-3 h-3 shrink-0" />
                                <span>{item.label}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-3 gap-2">
                        {controlCenterIds.map((id) => {
                          const tileBaseClass =
                            "cc-control-tile h-[64px] px-1.5 rounded-[8px] flex flex-col items-center justify-center gap-1.5 text-[11px] font-medium transition-colors cursor-pointer border-0 outline-none shadow-none no-underline";
                          const coloredClass =
                            "bg-[#0067b8] dark:bg-[#4cc2ff] text-white dark:text-[#0b1220] hover:opacity-95";
                          const plainClass =
                            "bg-black/[0.05] dark:bg-white/[0.08] text-[#111827] dark:text-white hover:bg-black/[0.09] dark:hover:bg-white/[0.14]";

                          if (id === "speedtest") {
                            return (
                              <a
                                key={id}
                                href="https://www.speedtest.net"
                                target="_blank"
                                rel="noopener noreferrer"
                                data-colored="false"
                                onClick={() => setIsQuickSettingsOpen(false)}
                                className={`${tileBaseClass} ${plainClass}`}
                              >
                                <Gauge className="w-4 h-4 shrink-0" />
                                <span className="leading-[1.15] text-center line-clamp-2 max-w-full">
                                  Speedtest
                                </span>
                              </a>
                            );
                          }

                          let label = "";
                          let icon: React.ReactNode = null;
                          let isColored = false;
                          let ariaPressed: boolean | undefined;
                          let onClick: () => void = () => {};

                          switch (id) {
                            case "theme":
                              label = settings.theme === "light" ? "Light" : "Dark";
                              icon =
                                settings.theme === "light" ? (
                                  <Sun className="w-4 h-4 shrink-0" />
                                ) : (
                                  <Moon className="w-4 h-4 shrink-0" />
                                );
                              isColored = true;
                              onClick = () =>
                                updateSetting(
                                  "theme",
                                  settings.theme === "light" ? "dark" : "light",
                                );
                              break;
                            case "night-light":
                              label = "Night light";
                              icon = <Sunset className="w-4 h-4 shrink-0" />;
                              isColored = pcQuickState.nightLight;
                              ariaPressed = pcQuickState.nightLight;
                              onClick = () =>
                                updatePcQuickState({ nightLight: !pcQuickState.nightLight });
                              break;
                            case "airplane-mode":
                              label = "Airplane mode";
                              icon = <Plane className="w-4 h-4 shrink-0" />;
                              isColored = pcQuickState.airplaneMode;
                              ariaPressed = pcQuickState.airplaneMode;
                              onClick = () =>
                                updatePcQuickState({ airplaneMode: !pcQuickState.airplaneMode });
                              break;
                            case "energy-saver":
                              label = "Energy saver";
                              icon = <Leaf className="w-4 h-4 shrink-0" />;
                              isColored = pcQuickState.energySaver;
                              ariaPressed = pcQuickState.energySaver;
                              onClick = () => {
                                const next = !pcQuickState.energySaver;
                                updatePcQuickState({
                                  energySaver: next,
                                  powerMode: next ? "Best power efficiency" : "Balanced",
                                });
                              };
                              break;
                            case "nearby-sharing":
                              label = "Nearby sharing";
                              icon = <Share2 className="w-4 h-4 shrink-0" />;
                              isColored = pcQuickState.nearbySharing;
                              ariaPressed = pcQuickState.nearbySharing;
                              onClick = () =>
                                updatePcQuickState({ nearbySharing: !pcQuickState.nearbySharing });
                              break;
                            case "touch-keyboard":
                              label = "Touch keyboard";
                              icon = <Keyboard className="w-4 h-4 shrink-0" />;
                              isColored = Boolean(settings.nativeKeyboard);
                              ariaPressed = Boolean(settings.nativeKeyboard);
                              onClick = () =>
                                updateSetting("nativeKeyboard", !settings.nativeKeyboard);
                              break;
                            case "mobile-mode":
                              label = "Mobile mode";
                              icon = <Smartphone className="w-4 h-4 shrink-0" />;
                              isColored = Boolean(settings.mobileMode);
                              ariaPressed = Boolean(settings.mobileMode);
                              onClick = () => updateSetting("mobileMode", !settings.mobileMode);
                              break;
                            case "pc-settings":
                              label = "Settings";
                              icon = <SettingsIcon className="w-4 h-4 shrink-0" />;
                              onClick = () => {
                                setIsQuickSettingsOpen(false);
                                onLaunchRoute(
                                  getEffectiveDefaultSettingsRoute(
                                    Boolean(settings.settingsImmersive),
                                  ),
                                );
                              };
                              break;
                            case "customize":
                              label = "Customize controls";
                              icon = <Pencil className="w-4 h-4 shrink-0" />;
                              onClick = () => setIsCustomizingControls(true);
                              break;
                            case "wifi":
                              label = "Wi-Fi";
                              icon = <Wifi className="w-4 h-4 shrink-0" />;
                              isColored = pcQuickState.wifiEnabled && !pcQuickState.airplaneMode;
                              ariaPressed = isColored;
                              onClick = () =>
                                updatePcQuickState({
                                  wifiEnabled: !pcQuickState.wifiEnabled,
                                  airplaneMode: pcQuickState.wifiEnabled
                                    ? pcQuickState.airplaneMode
                                    : false,
                                });
                              break;
                            case "bluetooth":
                              label = "Bluetooth";
                              icon = <Bluetooth className="w-4 h-4 shrink-0" />;
                              isColored =
                                pcQuickState.bluetoothEnabled && !pcQuickState.airplaneMode;
                              ariaPressed = isColored;
                              onClick = () =>
                                updatePcQuickState({
                                  bluetoothEnabled: !pcQuickState.bluetoothEnabled,
                                });
                              break;
                            case "personalization":
                              label = "Personalization";
                              icon = <Paintbrush className="w-4 h-4 shrink-0" />;
                              onClick = () => {
                                setIsQuickSettingsOpen(false);
                                const settingsRoute = getEffectiveDefaultSettingsRoute(
                                  Boolean(settings.settingsImmersive),
                                );
                                onLaunchRoute(
                                  settingsRoute,
                                  settingsRoute === "/settings-uwp"
                                    ? {
                                        uwpCategory: "personalization",
                                        uwpSubPage: "background",
                                        sectionNonce: Date.now(),
                                      }
                                    : { appSection: "personalization" },
                                );
                              };
                              break;
                            case "file-explorer":
                              label = "Flow Explorer";
                              icon = <FolderOpen className="w-4 h-4 shrink-0" />;
                              onClick = () => {
                                setIsQuickSettingsOpen(false);
                                onLaunchRoute(getOpenDefaultRoute("files"));
                              };
                              break;
                            case "notes":
                              label = "Notes";
                              icon = <StickyNote className="w-4 h-4 shrink-0" />;
                              onClick = () => {
                                setIsQuickSettingsOpen(false);
                                onLaunchRoute("/notes");
                              };
                              break;
                            case "camera":
                              label = "Camera";
                              icon = <Camera className="w-4 h-4 shrink-0" />;
                              onClick = () => {
                                setIsQuickSettingsOpen(false);
                                onLaunchRoute("/camera");
                              };
                              break;
                            case "calculator":
                              label = "Calculator";
                              icon = <CalculatorIcon className="w-4 h-4 shrink-0" />;
                              onClick = () => {
                                setIsQuickSettingsOpen(false);
                                onLaunchRoute("/calculator");
                              };
                              break;
                            case "direct-command":
                              label = "Direct Command";
                              icon = <Terminal className="w-4 h-4 shrink-0" />;
                              onClick = () => {
                                setIsQuickSettingsOpen(false);
                                onToggleDirectCommand();
                              };
                              break;
                            case "show-desktop":
                              label = "Show desktop";
                              icon = <Monitor className="w-4 h-4 shrink-0" />;
                              onClick = () => {
                                setIsQuickSettingsOpen(false);
                                onShowDesktop();
                              };
                              break;
                            case "mute-audio":
                              label = "Mute audio";
                              icon = <VolumeX className="w-4 h-4 shrink-0" />;
                              isColored = pcQuickState.soundMuted;
                              ariaPressed = pcQuickState.soundMuted;
                              onClick = () =>
                                updatePcQuickState({ soundMuted: !pcQuickState.soundMuted });
                              break;
                          }

                          return (
                            <button
                              key={id}
                              type="button"
                              aria-pressed={ariaPressed}
                              data-colored={isColored ? "true" : "false"}
                              onClick={onClick}
                              className={`${tileBaseClass} ${isColored ? coloredClass : plainClass}`}
                            >
                              {icon}
                              <span className="leading-[1.15] text-center line-clamp-2 max-w-full">
                                {label}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Brightness & Volume Sliders */}
                      <div className="space-y-2.5 pt-1 border-t border-black/[0.07] dark:border-white/[0.08]">
                        <div className="flex items-center gap-2.5">
                          <div
                            className="w-7 h-7 rounded-[5px] flex items-center justify-center shrink-0"
                            aria-hidden="true"
                          >
                            <Sun className="w-4 h-4 opacity-85" />
                          </div>
                          <input
                            type="range"
                            min={20}
                            max={100}
                            value={pcQuickState.brightness}
                            onChange={(e) =>
                              updatePcQuickState({ brightness: Number(e.target.value) })
                            }
                            aria-label="Brightness"
                            className="flex-1 accent-[#0067b8] dark:accent-[#4cc2ff] cursor-pointer"
                          />
                          <span className="text-[11px] w-7 text-right tabular-nums">
                            {pcQuickState.brightness}
                          </span>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              updatePcQuickState({ soundMuted: !pcQuickState.soundMuted })
                            }
                            aria-label={isMuted ? "Unmute" : "Mute"}
                            className="w-7 h-7 rounded-[5px] flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer border-none shrink-0"
                          >
                            {isMuted ? (
                              <VolumeX className="w-4 h-4" />
                            ) : (
                              <Volume2 className="w-4 h-4" />
                            )}
                          </button>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={isMuted ? 0 : volume}
                            onChange={(e) =>
                              updatePcQuickState({
                                soundMuted: false,
                                soundVolume: Number(e.target.value),
                              })
                            }
                            aria-label="Volume"
                            className="flex-1 accent-[#0067b8] dark:accent-[#4cc2ff] cursor-pointer"
                          />
                          <span className="text-[11px] w-7 text-right tabular-nums">
                            {isMuted ? 0 : volume}
                          </span>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}

      {/* WinUI 3 Acrylic Tooltip matching Sidebar tooltip */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {hoverTooltip && (
              <motion.div
                key="taskbar-hover-tooltip"
                role="tooltip"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                style={{
                  position: "fixed",
                  bottom: taskbarLocation === "bottom" ? `${flyoutBottomOffset}px` : undefined,
                  top: taskbarLocation === "top" ? `${flyoutBottomOffset}px` : undefined,
                  left:
                    taskbarLocation === "left"
                      ? `${flyoutBottomOffset}px`
                      : !isVertical
                        ? `${Math.max(48, Math.min(hoverTooltip.left, (typeof window !== "undefined" ? window.innerWidth : 1200) - 48))}px`
                        : undefined,
                  right: taskbarLocation === "right" ? `${flyoutBottomOffset}px` : undefined,
                  ...(isVertical
                    ? {
                        top: `${Math.max(32, Math.min(hoverTooltip.top, (typeof window !== "undefined" ? window.innerHeight : 800) - 32))}px`,
                        transform: "translateY(-50%)",
                      }
                    : {
                        transform: "translateX(-50%)",
                      }),
                  backgroundColor: isLightMode
                    ? "rgba(255, 255, 255, 0.50)"
                    : "rgba(24, 24, 28, 0.50)",
                  backdropFilter: "blur(16px) saturate(140%)",
                  WebkitBackdropFilter: "blur(16px) saturate(140%)",
                }}
                className="fluent-tooltip z-[2147483647] px-3 py-1.5 min-h-[30px] flex items-center rounded-[6px] text-[#111827] dark:text-white text-xs font-medium shadow-[0_4px_20px_rgba(0,0,0,0.18)] border-0 outline-none pointer-events-none whitespace-nowrap select-none"
              >
                {hoverTooltip.label}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {taskMenu && (
              <div
                key={`task-menu-${taskMenu.tabId ?? taskMenu.route}-${taskMenu.x}`}
                ref={taskMenuRef}
                data-windows-context-menu="true"
                style={{
                  position: "fixed",
                  left:
                    taskbarLocation === "left"
                      ? `${flyoutBottomOffset}px`
                      : taskbarLocation === "right"
                        ? undefined
                        : Math.max(8, Math.min(taskMenu.x, window.innerWidth - 190)),
                  right: taskbarLocation === "right" ? `${flyoutBottomOffset}px` : undefined,
                  bottom:
                    taskbarLocation === "bottom"
                      ? `${taskbarThickness + effectiveTaskbarBottom + 6}px`
                      : undefined,
                  top:
                    taskbarLocation === "top"
                      ? `${taskbarThickness + effectiveTaskbarBottom + 6}px`
                      : isVertical
                        ? Math.max(8, Math.min(taskMenu.y, window.innerHeight - 220))
                        : undefined,
                  zIndex: 2147483647,
                  overflow: "clip",
                }}
                className="fluent-context-menu-wrapper pointer-events-auto"
              >
                <motion.div
                  {...(taskbarLocation === "top"
                    ? contextMenuMotionProps
                    : contextMenuUpMotionProps)}
                >
                  <div
                    role="menu"
                    style={flyoutPanelStyle}
                    className={`w-[180px] p-1 ${flyoutPanelClassName} fluent-context-menu shadow-none space-y-0.5 text-[#111827] dark:text-white`}
                  >
                    {taskMenu.tabId && (
                      <>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            onTaskbarWindowClick(taskMenu.tabId);
                            setTaskMenu(null);
                          }}
                          className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2 text-[12px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer text-left border-none"
                        >
                          <Minus className="w-3.5 h-3.5" />
                          <span>
                            {windowStates[taskMenu.tabId]?.isMinimized ? "Restore" : "Minimize"}
                          </span>
                        </button>
                        {!(
                          taskMenu.route === "/sodver" || taskMenu.route?.startsWith("/sodver/")
                        ) && (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              onToggleMaximizeWindow(taskMenu.tabId);
                              setTaskMenu(null);
                            }}
                            className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2 text-[12px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer text-left border-none"
                          >
                            <Square className="w-3.5 h-3.5" />
                            <span>
                              {windowStates[taskMenu.tabId]?.isMaximized
                                ? "Restore size"
                                : "Maximize"}
                            </span>
                          </button>
                        )}
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            onLaunchNewWindow(getAppLaunchRoute(taskMenu.route));
                            setTaskMenu(null);
                          }}
                          className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2 text-[12px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer text-left border-none"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>New window</span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            onDuplicateWindow(taskMenu.tabId);
                            setTaskMenu(null);
                          }}
                          className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2 text-[12px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer text-left border-none"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>Duplicate window</span>
                        </button>
                        <div className="h-[1px] my-1 bg-black/10 dark:bg-white/10" />
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            onCloseWindow(taskMenu.tabId);
                            setTaskMenu(null);
                          }}
                          className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2 text-[12px] text-[#c42b1c] dark:text-[#ff99a4] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer text-left border-none"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Close window</span>
                        </button>
                        <div className="h-[1px] my-1 bg-black/10 dark:bg-white/10" />
                      </>
                    )}
                    {(() => {
                      const startApp = findStartAppForRoute(taskMenu.route);
                      const onTaskbar = isRoutePinnedToTaskbar(taskbarPins, taskMenu.route);
                      const onStart = startApp ? !startUnpinned.includes(startApp.id) : false;
                      const itemClass =
                        "w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2 text-[12px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer text-left border-none";
                      return (
                        <>
                          {!taskMenu.tabId && (
                            <>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  onCloseStartMenu();
                                  onCloseDirectCommand();
                                  setIsSearchOpen(false);
                                  onLaunchRoute(taskMenu.route);
                                  setTaskMenu(null);
                                }}
                                className={itemClass}
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span className="truncate">{taskMenu.title}</span>
                              </button>
                              <div className="h-[1px] my-1 bg-black/10 dark:bg-white/10" />
                            </>
                          )}
                          {startApp && (
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                if (onStart) pinActions.unpinFromStart(startApp.id);
                                else pinActions.pinToStart(startApp.id);
                                setTaskMenu(null);
                              }}
                              className={itemClass}
                            >
                              {onStart ? (
                                <PinOff className="w-3.5 h-3.5" />
                              ) : (
                                <Pin className="w-3.5 h-3.5" />
                              )}
                              <span>{onStart ? "Unpin from Start" : "Pin to Start"}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              if (onTaskbar) {
                                pinActions.unpinFromTaskbar(taskMenu.route);
                              } else {
                                pinActions.pinToTaskbar(taskMenu.route, taskMenu.title);
                                // Keep the icon where it was: swap its open-window slot for the new pinned slot
                                if (taskMenu.tabId) {
                                  const tabKey = `tab:${taskMenu.tabId}`;
                                  const pinKey = `pin:${taskbarPinId(canonicalPinRoute(taskMenu.route))}`;
                                  const keys = orderedTaskbarSlots.map((slot) => slot.key);
                                  const idx = keys.indexOf(tabKey);
                                  if (idx !== -1) {
                                    keys.splice(idx, 1, pinKey);
                                    setTaskbarOrder(keys);
                                    try {
                                      localStorage.setItem(TASKBAR_ORDER_KEY, JSON.stringify(keys));
                                    } catch {}
                                  }
                                }
                              }
                              setTaskMenu(null);
                            }}
                            className={itemClass}
                          >
                            {onTaskbar ? (
                              <PinOff className="w-3.5 h-3.5" />
                            ) : (
                              <Pin className="w-3.5 h-3.5" />
                            )}
                            <span>{onTaskbar ? "Unpin from taskbar" : "Pin to taskbar"}</span>
                          </button>
                        </>
                      );
                    })()}
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )}

      <AnimatePresence>
        {taskbarContextMenu && (
          <WindowsContextMenu
            key={`tb-ctx-${taskbarContextMenu.x}-${taskbarContextMenu.y}`}
            x={taskbarContextMenu.x}
            y={taskbarContextMenu.y}
            ariaLabel="Taskbar actions"
            onClose={() => setTaskbarContextMenu(null)}
            items={[
              {
                id: "tb-theme-mode",
                label: "Theme mode",
                icon: isLightMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />,
                submenu: [
                  {
                    id: "tb-theme-light",
                    label: "Light",
                    icon: <Sun className="w-4 h-4" />,
                    checked: isLightMode,
                    onSelect: () => updateSetting("theme", "light"),
                  },
                  {
                    id: "tb-theme-dark",
                    label: "Dark",
                    icon: <Moon className="w-4 h-4" />,
                    checked: !isLightMode,
                    onSelect: () => updateSetting("theme", "dark"),
                  },
                ],
              },
              {
                id: "tb-mobile-mode",
                label: isMobileMode ? "Exit Mobile mode" : "Mobile mode",
                icon: <Smartphone className="w-4 h-4" />,
                checked: isMobileMode,
                onSelect: () => updateSetting("mobileMode", !isMobileMode),
              },
              ...(!isMobileMode
                ? [
                    {
                      id: "tb-split-taskbar",
                      label: "Split taskbar",
                      icon: <Layers className="w-4 h-4" />,
                      checked: Boolean(settings.splitTaskbar),
                      onSelect: () => updateSetting("splitTaskbar", !settings.splitTaskbar),
                    },
                  ]
                : []),
              { id: "tb-div-1", divider: true },
              ...(!isMobileMode
                ? [
                    {
                      id: "tb-location",
                      label: "Location",
                      icon:
                        taskbarLocation === "top" ? (
                          <PanelTop className="w-4 h-4" />
                        ) : taskbarLocation === "left" ? (
                          <PanelLeft className="w-4 h-4" />
                        ) : taskbarLocation === "right" ? (
                          <PanelRight className="w-4 h-4" />
                        ) : (
                          <PanelBottom className="w-4 h-4" />
                        ),
                      submenu: [
                        {
                          id: "tb-loc-bottom",
                          label: "Bottom",
                          icon: <PanelBottom className="w-4 h-4" />,
                          checked: taskbarLocation === "bottom",
                          onSelect: () => updateSetting("taskbarLocation", "bottom"),
                        },
                        {
                          id: "tb-loc-top",
                          label: "Top",
                          icon: <PanelTop className="w-4 h-4" />,
                          checked: taskbarLocation === "top",
                          onSelect: () => updateSetting("taskbarLocation", "top"),
                        },
                        {
                          id: "tb-loc-left",
                          label: "Left",
                          icon: <PanelLeft className="w-4 h-4" />,
                          checked: taskbarLocation === "left",
                          onSelect: () => updateSetting("taskbarLocation", "left"),
                        },
                        {
                          id: "tb-loc-right",
                          label: "Right",
                          icon: <PanelRight className="w-4 h-4" />,
                          checked: taskbarLocation === "right",
                          onSelect: () => updateSetting("taskbarLocation", "right"),
                        },
                      ],
                    },
                  ]
                : []),
              {
                id: "tb-task-manager",
                label: "Task Manager",
                icon: <Activity className="w-4 h-4" />,
                onSelect: () => {
                  onLaunchRoute("/task-manager");
                  setTaskbarContextMenu(null);
                },
              },
              {
                id: "tb-settings",
                label: "Floatbar settings",
                icon: <SettingsIcon className="w-4 h-4" />,
                onSelect: () => {
                  const settingsRoute = getEffectiveDefaultSettingsRoute(
                    Boolean(settings.settingsImmersive),
                  );
                  onLaunchRoute(
                    settingsRoute,
                    settingsRoute === "/settings-uwp"
                      ? {
                          uwpCategory: "personalization",
                          uwpSubPage: "background",
                          sectionNonce: Date.now(),
                        }
                      : { appSection: "personalization" },
                  );
                },
              },
            ]}
          />
        )}
      </AnimatePresence>

      <WindowsWidgetsBoard
        isOpen={isWidgetsOpen}
        onClose={() => setIsWidgetsOpen(false)}
        onLaunchRoute={onLaunchRoute}
        channels={channels}
        onSelectChannel={onSelectChannel}
        taskbarBottomGap={effectiveTaskbarBottom}
        isTaskbarFloating={isFloating}
      />
    </>
  );
};

export const WindowsTaskbar = React.memo(WindowsTaskbarInner);
