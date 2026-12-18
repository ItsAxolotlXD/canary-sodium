import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AnimationSettings } from "../components/AnimationSettings";
import { HandSelectCursorSvg, NormalCursorSvg } from "../components/CustomMouseCursor";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  Bluetooth,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Cloud,
  Copy,
  Cpu,
  ExternalLink,
  Eye,
  FlaskConical,
  Gauge,
  Globe,
  HardDrive,
  Info,
  Keyboard,
  Laptop,
  LayoutGrid,
  Maximize2,
  Menu,
  Moon,
  Music,
  Play,
  MousePointer2,
  Paintbrush,
  Plane,
  Printer,
  Radio,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Subtitles,
  Sun,
  Trash2,
  Type,
  User,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { resolveDesktopWallpaper, useSettings } from "../hooks/useSettings";
import { WindowTitleBarPortalContext } from "../components/WindowFrame";
import { WindowAppSidebar, getWindowMainContentSurfaceStyle } from "../components/WindowAppSidebar";
import {
  SettingsTitleBarSearch,
  type SettingsSearchEntry,
} from "../components/SettingsTitleBarSearch";
import { WinUISelect } from "../components/WinUISelect";
import {
  SODIUM_BRANCH,
  SODIUM_BUILD,
  SODIUM_EDITION,
  SODIUM_PRODUCT_SHORT,
  SODIUM_SDK_VERSION_LABEL,
  SODIUM_VERSION,
} from "../constants/buildInfo";
import { Fluent3DProjectOdionIcon } from "../components/Fluent3DIcons";
import {
  FluentAccessibilityIcon,
  FluentAppsIcon,
  FluentDateTimeIcon,
  FluentInfoIcon,
  FluentPersonalizationIcon,
  FluentSystemMonitorIcon,
  FluentUserIcon,
  FluentWifiIcon,
} from "../components/FluentIcons";
import { START_APP_ICONS } from "../components/StartAppIcons";
import {
  DEFAULT_WALLPAPER_ID,
  SPOTLIGHT_COLLECTION_THEME_ID,
  WINDOWS_WALLPAPERS,
  type WallpaperOption,
} from "../constants/wallpapers";
import { useSpotlightCollection } from "../services/spotlightService";
import { useAuthSession } from "../services/authSession";
import {
  getOsAppCatalog,
  isAppUninstallable,
  isAppUninstalled,
  reinstallApp,
  resetInstalledApps,
  uninstallApp,
  useUninstalledAppIds,
} from "../services/appInstallStore";
import { pinActions } from "../services/pinStore";
import { modalBackdropVariants, modalDialogVariants } from "../utils/animations";
import { showAppToast } from "../utils/toast";
import {
  DEFAULT_ODION_BLUETOOTH_CATEGORIES,
  PC_SETTINGS_STORAGE_KEY,
  type OdionBluetoothCategory,
  type OdionBluetoothCategoryId,
  type OdionNavSection,
  type OdionSettingsState,
  loadOdionSettings,
  normalizeOdionSection,
  resolveAccountProfile,
  saveOdionSettings,
} from "../services/odionStorage";
import {
  WIN8_BG_COLORS,
  WIN8_PATTERNS,
  resetWin8TileLayoutStorage,
  setAllTilesLiveMode,
  updateWin8PersonalizeState,
  useWin8PersonalizeState,
} from "../services/win8PersonalizeStore";
import { AddOnCustomizationsPanel } from "../components/AddOnCustomizationsPanel";
import { useIsAddOnInstalled } from "../services/addOnStore";
import { getViveFeatures } from "../utils/viveFeatures";
import {
  loadSystemSoundProfile,
  playSystemSound,
  saveSystemSoundProfile,
  SYSTEM_SOUND_NAMES,
  SYSTEM_SOUND_STYLES,
  type SystemSoundName,
  type SystemSoundStyle,
} from "../utils/systemSounds";

interface ProjectOdionProps {
  navigate: (path: string, state?: unknown) => void;
  routeState?: { appSection?: string; sectionNonce?: number } | null;
}

const BLUETOOTH_CATEGORY_ICONS: Record<
  OdionBluetoothCategoryId,
  React.ComponentType<{ className?: string }>
> = {
  printers: Printer,
  mouse: MousePointer2,
  keyboard: Keyboard,
  cameras: Camera,
  mobile: Smartphone,
};

const ODION_TIME_ZONE_OPTIONS: { value: string; label: string }[] = [
  { value: "Asia/Ho_Chi_Minh", label: "(UTC+07:00) Bangkok, Hanoi, Jakarta" },
  { value: "Asia/Tokyo", label: "(UTC+09:00) Osaka, Sapporo, Tokyo" },
  { value: "Asia/Singapore", label: "(UTC+08:00) Kuala Lumpur, Singapore" },
  { value: "America/Los_Angeles", label: "(UTC-08:00) Pacific Time (US & Canada)" },
  { value: "America/New_York", label: "(UTC-05:00) Eastern Time (US & Canada)" },
  { value: "Europe/London", label: "(UTC+00:00) Dublin, Edinburgh, Lisbon, London" },
  { value: "Europe/Berlin", label: "(UTC+01:00) Amsterdam, Berlin, Rome, Vienna" },
  { value: "UTC", label: "(UTC+00:00) Coordinated Universal Time" },
];

const FONT_SCALE_LABELS = [
  "Smallest (78%)",
  "Small (88%)",
  "Default (100%)",
  "Large (112%)",
  "Largest (124%)",
];

const WinUIToggleSwitch: React.FC<{
  checked: boolean;
  onToggle: () => void;
  label: string;
  showStateText?: boolean;
}> = ({ checked, onToggle, label, showStateText = true }) => (
  <div className="flex items-center gap-2.5 shrink-0">
    {showStateText && (
      <span className="text-[12.5px] font-medium text-[#4b5563] dark:text-[#e5e7eb] min-w-[24px] text-right">
        {checked ? "On" : "Off"}
      </span>
    )}
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={`relative inline-flex items-center w-[40px] h-[20px] rounded-full transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0067b8] dark:focus-visible:outline-[#4cc2ff] ${
        checked
          ? "bg-[#0067b8] dark:bg-[#4cc2ff] border border-transparent"
          : "bg-black/[0.04] dark:bg-white/[0.08] border border-black/45 dark:border-white/50 hover:bg-black/[0.08] dark:hover:bg-white/[0.14]"
      }`}
    >
      <span
        className={`block w-[12px] h-[12px] rounded-full transition-transform duration-150 ${
          checked
            ? "translate-x-[22px] bg-white dark:bg-[#0f172a]"
            : "translate-x-[3px] bg-black/65 dark:bg-white/80"
        }`}
      />
    </button>
  </div>
);

const WinUISlider: React.FC<{
  value: number;
  min: number;
  max: number;
  label: string;
  onChange: (nextValue: number) => void;
}> = ({ value, min, max, label, onChange }) => {
  const pct = max > min ? Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100)) : 0;
  return (
    <div className="relative flex items-center w-full h-6">
      <div className="w-full h-[4px] rounded-full bg-black/15 dark:bg-white/25 overflow-hidden pointer-events-none">
        <div
          className="h-full rounded-full bg-[#0067b8] dark:bg-[#4cc2ff] transition-[width] duration-75"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div
        aria-hidden="true"
        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[18px] h-[18px] rounded-full bg-white dark:bg-[#2b2f37] border border-black/20 dark:border-white/30 shadow-sm flex items-center justify-center pointer-events-none transition-[left] duration-75"
        style={{ left: `${pct}%` }}
      >
        <span className="w-[10px] h-[10px] rounded-full bg-[#0067b8] dark:bg-[#4cc2ff]" />
      </div>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
      />
    </div>
  );
};

export const ProjectOdion: React.FC<ProjectOdionProps> = ({ navigate, routeState }) => {
  const { settings, updateSetting } = useSettings();
  const isDark = settings.theme !== "light";
  const { isInsideWindowFrame, titleBarCenterSlotEl } = useContext(WindowTitleBarPortalContext);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const session = useAuthSession();
  const spotlight = useSpotlightCollection();
  const uninstalledAppIds = useUninstalledAppIds();
  const isUltimateInstalled = useIsAddOnInstalled("addon-ultimate-customization");

  const [activePage, setActivePage] = useState<OdionNavSection>(() => {
    const mapped = normalizeOdionSection(routeState?.appSection);
    if (mapped === "addons" && !isUltimateInstalled) return "home";
    return mapped || "home";
  });

  useEffect(() => {
    const mapped = normalizeOdionSection(routeState?.appSection);
    if (mapped) {
      if (mapped === "addons" && !isUltimateInstalled) {
        setActivePage("home");
      } else {
        setActivePage(mapped);
      }
    }
  }, [routeState?.appSection, routeState?.sectionNonce, isUltimateInstalled]);

  useEffect(() => {
    if (activePage === "addons" && !isUltimateInstalled) {
      setActivePage("home");
    }
  }, [activePage, isUltimateInstalled]);

  const [odionState, setOdionState] = useState<OdionSettingsState>(() => loadOdionSettings());
  const [systemSoundProfile, setSystemSoundProfile] = useState(loadSystemSoundProfile);

  const updateSystemSoundStyle = (name: SystemSoundName, style: SystemSoundStyle) => {
    const next = { ...systemSoundProfile, [name]: style };
    setSystemSoundProfile(next);
    saveSystemSoundProfile(next);
  };
  const [btCategories, setBtCategories] = useState<OdionBluetoothCategory[]>(
    () => DEFAULT_ODION_BLUETOOTH_CATEGORIES,
  );
  const [expandedBtCategory, setExpandedBtCategory] = useState<OdionBluetoothCategoryId | null>(
    null,
  );
  const [isStandaloneSidebarCollapsed, setIsStandaloneSidebarCollapsed] = useState(false);
  const [showAnimationSettings, setShowAnimationSettings] = useState(false);

  // Home rename PC modal state
  const [isRenamePcOpen, setIsRenamePcOpen] = useState(false);
  const [renamePcDraft, setRenamePcDraft] = useState("");

  // Title bar search + Apps & Vive tab filter state
  const [titleSearchQuery, setTitleSearchQuery] = useState("");
  const [appsSearchQuery, setAppsSearchQuery] = useState("");
  const [appsFilter, setAppsFilter] = useState<"all" | "installed" | "uninstalled">("all");
  const [viveSearchQuery, setViveSearchQuery] = useState("");
  const win8Personalize = useWin8PersonalizeState();

  // Accounts tab form drafts
  const resolvedProfile = useMemo(
    () => resolveAccountProfile(session, odionState),
    [session, odionState],
  );
  const [accountNameDraft, setAccountNameDraft] = useState(() => resolvedProfile.displayName);
  const [accountEmailDraft, setAccountEmailDraft] = useState(() => odionState.userEmail);

  useEffect(() => {
    setAccountNameDraft(resolvedProfile.displayName);
  }, [resolvedProfile.displayName]);

  useEffect(() => {
    setAccountEmailDraft(odionState.userEmail);
  }, [odionState.userEmail]);

  useEffect(() => {
    const syncExternal = (e: Event) => {
      const detail = (e as CustomEvent<{ source?: string }>).detail;
      if (detail?.source === "project-odion") return;
      setOdionState(loadOdionSettings());
    };
    window.addEventListener("sparkle:pc-settings-updated", syncExternal);
    window.addEventListener("storage", syncExternal);
    return () => {
      window.removeEventListener("sparkle:pc-settings-updated", syncExternal);
      window.removeEventListener("storage", syncExternal);
    };
  }, []);

  const updateOdionState = useCallback((patch: Partial<OdionSettingsState>) => {
    setOdionState((prev) => {
      const next = { ...prev, ...patch };
      saveOdionSettings(next);
      return next;
    });
  }, []);

  const scrollContainerToTop = useCallback(() => {
    const scrollParent = rootRef.current?.closest(".window-content-area");
    if (scrollParent) {
      scrollParent.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    }
  }, []);

  const selectPage = useCallback(
    (page: OdionNavSection) => {
      setActivePage(page);
      navigate("/project-odion", { appSection: page, sectionNonce: Date.now() });
    },
    [navigate],
  );

  const handleStandaloneSidebarNavigate = useCallback(
    (path: string, state?: unknown) => {
      const st = state as { appSection?: string } | undefined;
      const mapped = normalizeOdionSection(st?.appSection);
      if (mapped) setActivePage(mapped);
      navigate(path, state);
    },
    [navigate],
  );

  const palette = useMemo(
    () =>
      isDark
        ? {
            card: "rgba(255, 255, 255, 0.1)",
            divider: "rgba(255, 255, 255, 0.1)",
            text: "#ffffff",
            textMuted: "#cbd5e1",
            accent: "#4cc2ff",
            buttonBg: "rgba(255, 255, 255, 0.1)",
            inputBg: "rgba(255, 255, 255, 0.08)",
          }
        : {
            card: "rgba(255, 255, 255, 0.72)",
            divider: "rgba(0, 0, 0, 0.065)",
            text: "#18181b",
            textMuted: "#52525b",
            accent: "#0067b8",
            buttonBg: "rgba(0, 0, 0, 0.06)",
            inputBg: "rgba(0, 0, 0, 0.04)",
          },
    [isDark],
  );

  const borderlessBlockStyle: React.CSSProperties = {
    backgroundColor: palette.card,
    borderStyle: "none",
    borderWidth: 0,
    outlineStyle: "none",
    outlineWidth: 0,
  };

  const toggleBtItemConnection = (catId: OdionBluetoothCategoryId, itemId: string) => {
    setBtCategories((prev) =>
      prev.map((cat) => {
        if (cat.id !== catId) return cat;
        return {
          ...cat,
          items: cat.items.map((item) => {
            if (item.id !== itemId) return item;
            const nextConnected = !item.connected;
            showAppToast(
              nextConnected ? `Connected to ${item.name}` : `Disconnected ${item.name}`,
              { appName: "Project Odion" },
            );
            return { ...item, connected: nextConnected };
          }),
        };
      }),
    );
  };

  const currentWallpaperId = settings.windowsWallpaper || DEFAULT_WALLPAPER_ID;
  const activeWallpaper = resolveDesktopWallpaper(settings);

  const handleSelectWallpaper = (theme: WallpaperOption) => {
    updateSetting("windowsWallpaper", theme.id);
    try {
      const rawPc = localStorage.getItem(PC_SETTINGS_STORAGE_KEY);
      const parsed = rawPc ? (JSON.parse(rawPc) as Record<string, unknown>) : {};
      localStorage.setItem(
        PC_SETTINGS_STORAGE_KEY,
        JSON.stringify({ ...parsed, selectedThemeId: theme.id }),
      );
      window.dispatchEvent(
        new CustomEvent("sparkle:pc-settings-updated", {
          detail: { source: "project-odion" },
        }),
      );
    } catch {
      // ignore storage errors
    }
    if (theme.id === SPOTLIGHT_COLLECTION_THEME_ID) {
      void spotlight.ensureLoaded(false);
    } else if (theme.mode !== settings.theme) {
      updateSetting("theme", theme.mode);
    }
    showAppToast(`Applied wallpaper ${theme.label}`, { appName: "Project Odion" });
  };

  const handleRenamePcSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const clean = renamePcDraft.trim();
    if (!clean) return;
    updateOdionState({ deviceName: clean });
    setIsRenamePcOpen(false);
    showAppToast(`Renamed device to ${clean}`, { appName: "Project Odion" });
  };

  const totalBtDevices = useMemo(
    () => btCategories.reduce((sum, cat) => sum + cat.items.length, 0),
    [btCategories],
  );

  const osAppCatalog = useMemo(
    () => getOsAppCatalog({ includeDevOnly: Boolean(settings.developerMode) }),
    [settings.developerMode],
  );

  const odionSearchEntries = useMemo<SettingsSearchEntry[]>(() => {
    const jumpTo = (section: OdionNavSection, label: string) => {
      selectPage(section);
      setTitleSearchQuery("");
      showAppToast(`Opened ${label}`, { appName: "Project Odion" });
    };

    const baseEntries: SettingsSearchEntry[] = [
      {
        id: "odion-sec-home",
        title: "Home",
        sectionLabel: "Settings page",
        description: "Device overview, recommended settings & quick controls",
        keywords: "home overview device rename pc bluetooth cloud apps",
        onSelect: () => jumpTo("home", "Home"),
      },
      {
        id: "odion-sec-system",
        title: "System",
        sectionLabel: "Settings page",
        description: "Display brightness, sound volume, energy saver, night light",
        keywords: "system display audio sound brightness power energy battery",
        onSelect: () => jumpTo("system", "System"),
      },
      {
        id: "odion-sec-sounds",
        title: "Sounds control panel",
        sectionLabel: "Settings page",
        description: "Preview and customize Alert, Notification, hardware, and other system sounds",
        keywords:
          "sounds sound panel notification toast alert beep hardware connected disconnected failed battery navigation proximity audio",
        onSelect: () => jumpTo("sounds", "Sounds control panel"),
      },
      {
        id: "odion-sys-brightness",
        title: "Display brightness",
        sectionLabel: "System",
        description: "Adjust brightness of the built-in display",
        keywords: "brightness screen backlight display monitor slider",
        onSelect: () => jumpTo("system", "Display brightness"),
      },
      {
        id: "odion-sys-volume",
        title: "Sound output volume",
        sectionLabel: "System",
        description: "Speakers volume and mute control",
        keywords: "sound audio volume speaker mute realtek",
        onSelect: () => jumpTo("system", "Sound output volume"),
      },
      {
        id: "odion-sys-energy",
        title: "Energy saver",
        sectionLabel: "System",
        description: "Extend battery life by limiting background activity",
        keywords: "energy saver battery power efficiency",
        onSelect: () => jumpTo("system", "Energy saver"),
      },
      {
        id: "odion-sys-nightlight",
        title: "Night light",
        sectionLabel: "System",
        description: "Use warmer colors to help block blue light",
        keywords: "night light blue light warm display eye comfort",
        onSelect: () => jumpTo("system", "Night light"),
      },
      {
        id: "odion-sec-network",
        title: "Network and connection",
        sectionLabel: "Settings page",
        description: "Wi-Fi, Ethernet, Bluetooth devices, airplane mode",
        keywords: "network wifi ethernet bluetooth hotspot airplane metered devices",
        onSelect: () => jumpTo("network", "Network and connection"),
      },
      {
        id: "odion-net-bluetooth",
        title: "Bluetooth & paired devices",
        sectionLabel: "Network and connection",
        description: "Printers, mouse, keyboard, cameras, mobile devices",
        keywords: "bluetooth pair printers scanners mouse touchpad keyboard cameras mobile",
        onSelect: () => jumpTo("network", "Bluetooth devices"),
      },
      {
        id: "odion-net-hotspot",
        title: "Mobile hotspot",
        sectionLabel: "Network and connection",
        description: "Share internet connection with other devices",
        keywords: "hotspot tethering wifi share internet",
        onSelect: () => jumpTo("network", "Mobile hotspot"),
      },
      {
        id: "odion-net-airplane",
        title: "Airplane mode",
        sectionLabel: "Network and connection",
        description: "Stop all wireless communication",
        keywords: "airplane flight mode wireless offline",
        onSelect: () => jumpTo("network", "Airplane mode"),
      },
      {
        id: "odion-sec-personalization",
        title: "Personalization",
        sectionLabel: "Settings page",
        description: "Desktop wallpaper, color mode, and Start Screen appearance",
        keywords: "personalization theme wallpaper background color mode light dark start screen",
        onSelect: () => jumpTo("personalization", "Personalization"),
      },
      {
        id: "odion-pers-theme",
        title: "Color mode (Light / Dark)",
        sectionLabel: "Personalization",
        description: "Switch between Light and Dark theme across Sodium OS",
        keywords: "theme light dark color mode appearance",
        onSelect: () => jumpTo("personalization", "Color mode"),
      },
      {
        id: "odion-pers-wallpaper",
        title: "Desktop theme & background",
        sectionLabel: "Personalization",
        description: "Choose desktop wallpaper or Windows Spotlight collection",
        keywords: "wallpaper background spotlight desktop photo theme",
        onSelect: () => jumpTo("personalization", "Desktop theme & background"),
      },
      {
        id: "odion-pers-startscreen",
        title: "Start Screen layout & Live Tiles",
        sectionLabel: "Personalization",
        description: "Start background color, pattern, Live Tiles, Colored Tiles, full-screen apps",
        keywords:
          "start screen live tiles colored tiles sun valley pattern background color metro windows 8 reset layout",
        onSelect: () => jumpTo("personalization", "Start Screen"),
      },
      {
        id: "odion-sec-apps",
        title: "Apps and Features",
        sectionLabel: "Settings page",
        description: "View, search, uninstall, and reinstall OS applications",
        keywords: "apps features installed uninstalled remove reinstall software",
        onSelect: () => jumpTo("apps", "Apps and Features"),
      },
      {
        id: "odion-sec-accounts",
        title: "Accounts",
        sectionLabel: "Settings page",
        description: "Manage running account display name, email, and avatar",
        keywords: "account profile picture avatar display name email user sign in",
        onSelect: () => jumpTo("accounts", "Accounts"),
      },
      {
        id: "odion-home-rename",
        title: "Rename your PC",
        sectionLabel: "Home",
        description: `Current name: ${odionState.deviceName}`,
        keywords: "rename pc computer device name hostname",
        onSelect: () => {
          setTitleSearchQuery("");
          setRenamePcDraft(odionState.deviceName);
          setIsRenamePcOpen(true);
        },
      },
      {
        id: "odion-sec-datetime",
        title: "Date and time",
        sectionLabel: "Settings page",
        description: "Time zone, 24-hour clock, seconds display, and clock sync",
        keywords: "date time clock timezone calendar 24 hour seconds sync",
        onSelect: () => jumpTo("datetime", "Date and time"),
      },
      {
        id: "odion-dt-timezone",
        title: "Time zone & automatic clock sync",
        sectionLabel: "Date and time",
        description: "Set time automatically, pick time zone, and sync clock now",
        keywords: "time zone utc sync ntp clock automatic",
        onSelect: () => jumpTo("datetime", "Time zone"),
      },
      {
        id: "odion-dt-format",
        title: "24-hour clock & dockbar seconds",
        sectionLabel: "Date and time",
        description: "Use 24-hour format and show seconds on system clock",
        keywords: "24 hour am pm seconds dockbar clock format first day week",
        onSelect: () => jumpTo("datetime", "24-hour clock"),
      },
      {
        id: "odion-sec-mouse-cursors",
        title: "Mouse cursors",
        sectionLabel: "Settings page",
        description: "Enable and customize cursor size, color, and style",
        keywords: "mouse pointer cursor custom size color style accessibility",
        onSelect: () => jumpTo("mouse-cursors", "Mouse cursors"),
      },
      {
        id: "odion-sec-accessibility",
        title: "Accessibility",
        sectionLabel: "Settings page",
        description: "Text scaling, visual contrast, transparency, animation, and keyboard aids",
        keywords: "accessibility contrast text scaling vision assistive",
        onSelect: () => jumpTo("accessibility", "Accessibility"),
      },
      {
        id: "odion-acc-text",
        title: "Text size & UI scaling",
        sectionLabel: "Accessibility",
        description: "Adjust OS typography scale and Windows UI density",
        keywords: "text size font scale zoom larger text ui scale",
        onSelect: () => jumpTo("accessibility", "Text size"),
      },
      {
        id: "odion-acc-visual",
        title: "Contrast, grayscale & visual effects",
        sectionLabel: "Accessibility",
        description: "Grayscale filter, high contrast, transparency, and animation effects",
        keywords: "high contrast grayscale transparency animation motion blur scrollbars",
        onSelect: () => jumpTo("accessibility", "Visual effects"),
      },
      {
        id: "odion-acc-interaction",
        title: "Keyboard & captions",
        sectionLabel: "Accessibility",
        description: "Touch keyboard, sticky keys, mono audio, and captions",
        keywords: "touch keyboard sticky keys captions mono audio flash",
        onSelect: () => jumpTo("accessibility", "Interaction"),
      },
      {
        id: "odion-sec-insider",
        title: "Insider Program",
        sectionLabel: "Settings page",
        description: "Sodium Insider Program, Sodium Canary builds, and Vive experimental features",
        keywords: "insider program canary preview experimental vive features flags",
        onSelect: () => jumpTo("insider-program", "Insider Program"),
      },
      {
        id: "odion-insider-vive",
        title: "Vive Features",
        sectionLabel: "Insider Program",
        description: "Toggle experimental Vive feature flags in Sodium",
        keywords: "vive vivetool features flags toggle experimental canary insider",
        onSelect: () => jumpTo("insider-program", "Vive Features"),
      },
      {
        id: "odion-sec-about",
        title: "About Sodium",
        sectionLabel: "Settings page",
        description: "Device specifications, Sodium build diagnostics, release info",
        keywords: "about sodium version build specs system info sodver rename copy",
        onSelect: () => jumpTo("about-sodium", "About Sodium"),
      },
      {
        id: "odion-about-specs",
        title: "Device & Sodium specifications",
        sectionLabel: "About Sodium",
        description: `${odionState.deviceName} · ${SODIUM_EDITION}`,
        keywords: "cpu ram display resolution edition version build sodver copy specs",
        onSelect: () => jumpTo("about-sodium", "Device specifications"),
      },
    ];

    const appEntries: SettingsSearchEntry[] = osAppCatalog.map((app) => ({
      id: `odion-app-${app.id}`,
      title: app.label,
      sectionLabel: "Apps and Features",
      description: isAppUninstalled(app.id, uninstalledAppIds)
        ? "Uninstalled app · Reinstall"
        : "Installed app · Manage",
      keywords: `app ${app.keywords} ${app.route || ""}`,
      onSelect: () => {
        setAppsFilter("all");
        setAppsSearchQuery(app.label);
        setTitleSearchQuery("");
        selectPage("apps");
      },
    }));

    const viveEntries: SettingsSearchEntry[] = getViveFeatures().map((feat) => ({
      id: `odion-vive-${String(feat.key)}`,
      title: `${feat.name} (${feat.id})`,
      sectionLabel: "Vive Features",
      description: feat.description,
      keywords: `vive velocity feature ${feat.name} ${feat.id} ${String(feat.key)} ${feat.description}`,
      onSelect: () => {
        setViveSearchQuery(feat.id);
        setTitleSearchQuery("");
        selectPage("insider-program");
        showAppToast(`Filtered Vive Features for ${feat.name}`, { appName: "Project Odion" });
      },
    }));

    const addOnEntries: SettingsSearchEntry[] = isUltimateInstalled
      ? [
          {
            id: "odion-sec-addons",
            title: "Add-ons — Ultimate Customization Tool",
            sectionLabel: "Add-ons",
            description:
              "Deep Linux-inspired customization for Dockbar, Start Menu, Control Center, Widgets, Menus & Icons",
            keywords:
              "addons add-ons ultimate customization linux dockbar start control center widgets context menu search icons",
            onSelect: () => {
              setTitleSearchQuery("");
              selectPage("addons");
            },
          },
        ]
      : [];

    return [...baseEntries, ...addOnEntries, ...viveEntries, ...appEntries];
  }, [odionState.deviceName, osAppCatalog, selectPage, uninstalledAppIds, isUltimateInstalled]);

  const installedWorkspaceQuickApps = useMemo(
    () =>
      [
        { id: "app-notepad", label: "Slateboard", route: "/notepad" },
        { id: "app-html-writer", label: "HTML Writer", route: "/html-writer" },
        { id: "app-notes", label: "Notes", route: "/notes" },
        { id: "app-draws", label: "Ink Canvas", route: "/draws" },
        { id: "app-photos", label: "Photos", route: "/photos" },
      ].filter((item) => !isAppUninstalled(item.id, uninstalledAppIds)),
    [uninstalledAppIds],
  );

  const filteredOsApps = useMemo(() => {
    const q = appsSearchQuery.trim().toLowerCase();
    return osAppCatalog
      .filter((app) => {
        const uninstalled = isAppUninstalled(app.id, uninstalledAppIds);
        if (appsFilter === "installed" && uninstalled) return false;
        if (appsFilter === "uninstalled" && !uninstalled) return false;
        if (!q) return true;
        return (
          app.label.toLowerCase().includes(q) ||
          app.keywords.toLowerCase().includes(q) ||
          (app.route || "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.label.localeCompare(b.label, "en", { sensitivity: "base" }));
  }, [osAppCatalog, uninstalledAppIds, appsSearchQuery, appsFilter]);

  const installedAppCount = useMemo(
    () => osAppCatalog.filter((app) => !isAppUninstalled(app.id, uninstalledAppIds)).length,
    [osAppCatalog, uninstalledAppIds],
  );

  const handleUninstallApp = (appId: string, appLabel: string, route?: string) => {
    uninstallApp(appId);
    if (route) {
      pinActions.unpinFromTaskbar(route);
    }
    showAppToast(`Uninstalled ${appLabel}`, { appName: "Project Odion" });
  };

  const handleReinstallApp = (appId: string, appLabel: string) => {
    reinstallApp(appId);
    showAppToast(`Reinstalled ${appLabel}`, { appName: "Project Odion" });
  };

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (!result) return;
      // Save immediately so both browser & non-canvas test environments reflect the avatar cleanly
      updateOdionState({ userAvatar: result });
      showAppToast("Profile picture updated", { appName: "Project Odion" });

      if (typeof Image !== "undefined" && typeof document !== "undefined") {
        const img = new Image();
        img.onload = () => {
          try {
            const size = 256;
            const canvas = document.createElement("canvas");
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext("2d");
            if (!ctx || img.width <= 0 || img.height <= 0) return;
            const minSide = Math.min(img.width, img.height);
            const sx = (img.width - minSide) / 2;
            const sy = (img.height - minSide) / 2;
            ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
            const cropped = canvas.toDataURL("image/jpeg", 0.88);
            if (cropped && cropped.startsWith("data:image/")) {
              updateOdionState({ userAvatar: cropped });
            }
          } catch {
            // Keep original data URL when canvas cropping is unavailable
          }
        };
        img.src = result;
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleSaveAccountProfile = (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleanName = accountNameDraft.trim();
    if (!cleanName) {
      showAppToast("Display name cannot be empty", { appName: "Project Odion" });
      return;
    }
    const cleanEmail = session?.user?.email
      ? odionState.userEmail
      : accountEmailDraft.trim() || "Unregistered Account";

    updateOdionState({
      userName: cleanName,
      userNameCustomized: true,
      userEmail: cleanEmail,
    });

    if (session?.user) {
      void supabase.auth
        .updateUser({
          data: {
            display_name: cleanName,
            full_name: cleanName,
            name: cleanName,
          },
        })
        .catch(() => {});
    }

    showAppToast(`Account renamed to ${cleanName}`, { appName: "Project Odion" });
  };

  const renderHome = () => (
    <div className="max-w-[940px] space-y-5">
      <div>
        <h1 className="text-[26px] font-semibold tracking-[-0.015em] leading-tight">Home</h1>
      </div>

      {/* Top Device & Status Bar matching Settings (Legacy 2) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-1">
        <div className="flex items-center gap-3.5">
          <div className="w-[82px] h-[52px] rounded-[6px] overflow-hidden border border-black/15 dark:border-white/20 shadow-sm shrink-0 bg-[#111827]">
            <img
              src={activeWallpaper.image}
              alt={odionState.deviceName}
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <div className="text-[16px] font-semibold leading-tight">{odionState.deviceName}</div>
            <div style={{ color: palette.textMuted }} className="text-[12px]">
              {odionState.deviceModel}
            </div>
            <button
              type="button"
              onClick={() => {
                setRenamePcDraft(odionState.deviceName);
                setIsRenamePcOpen(true);
              }}
              className="text-[12px] font-medium hover:underline cursor-pointer mt-0.5 border-none bg-transparent p-0 text-black dark:text-white"
            >
              Rename
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <button
            type="button"
            onClick={() => selectPage("network")}
            className="flex items-center gap-2.5 text-left hover:opacity-80 transition-opacity cursor-pointer border-none bg-transparent p-0"
          >
            <div className="w-8 h-8 rounded-[6px] bg-black/[0.06] dark:bg-white/[0.1] flex items-center justify-center text-black dark:text-white shrink-0">
              {odionState.airplaneMode ? (
                <Plane className="w-4 h-4 text-black dark:text-white" />
              ) : (
                <FluentWifiIcon className="w-4 h-4 text-black dark:text-white" />
              )}
            </div>
            <div>
              <div className="text-[13px] font-medium leading-tight">
                {odionState.airplaneMode ? "Airplane mode" : "Ethernet 10Gb"}
              </div>
              <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                {odionState.airplaneMode ? "Offline" : "Connected"}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => selectPage("accounts")}
            className="flex items-center gap-2.5 text-left hover:opacity-80 transition-opacity cursor-pointer border-none bg-transparent p-0"
          >
            <div className="w-8 h-8 rounded-full bg-black/[0.06] dark:bg-white/[0.1] flex items-center justify-center text-black dark:text-white overflow-hidden shrink-0">
              {resolvedProfile.avatarUrl ? (
                <img
                  src={resolvedProfile.avatarUrl}
                  alt={resolvedProfile.displayName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <FluentUserIcon className="w-4 h-4 text-black dark:text-white" />
              )}
            </div>
            <div>
              <div className="text-[13px] font-medium leading-tight">
                {resolvedProfile.displayName}
              </div>
              <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                {resolvedProfile.email}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => selectPage("system")}
            className="flex items-center gap-2.5 text-left hover:opacity-80 transition-opacity cursor-pointer border-none bg-transparent p-0"
          >
            <div className="w-8 h-8 rounded-[6px] bg-black/[0.06] dark:bg-white/[0.1] flex items-center justify-center text-black dark:text-white shrink-0">
              <Gauge className="w-4 h-4 text-black dark:text-white" />
            </div>
            <div>
              <div className="text-[13px] font-medium leading-tight tabular-nums">
                Display {odionState.brightness}%
              </div>
              <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                System settings
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Two-Column Card Grid matching Settings (Legacy 2) Home */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {/* Left Column */}
        <div className="space-y-4">
          {/* Recommended settings Card */}
          <section
            data-odion-block="true"
            style={borderlessBlockStyle}
            className="rounded-[8px] overflow-hidden border-0 outline-none"
          >
            <div className="px-4 pt-4 pb-2.5">
              <h2 className="text-[15.5px] font-semibold">Recommended settings</h2>
              <p style={{ color: palette.textMuted }} className="text-[12px] mt-0.5">
                Recent and commonly used settings
              </p>
            </div>
            <div style={{ borderTop: `1px solid ${palette.divider}` }}>
              {[
                {
                  label: "Display & sound",
                  Icon: FluentSystemMonitorIcon,
                  target: "system" as OdionNavSection,
                },
                {
                  label: "Network & Bluetooth",
                  Icon: FluentWifiIcon,
                  target: "network" as OdionNavSection,
                },
                {
                  label: "Installed apps",
                  Icon: FluentAppsIcon,
                  target: "apps" as OdionNavSection,
                },
                {
                  label: "Your account",
                  Icon: FluentUserIcon,
                  target: "accounts" as OdionNavSection,
                },
              ].map((item, idx) => {
                const RowIcon = item.Icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => selectPage(item.target)}
                    style={idx > 0 ? { borderTop: `1px solid ${palette.divider}` } : undefined}
                    className="w-full px-4 py-3 flex items-center justify-between hover:bg-black/[0.03] dark:hover:bg-white/[0.06] transition-colors cursor-pointer border-none bg-transparent text-left"
                  >
                    <div className="flex items-center gap-3">
                      <RowIcon className="w-4 h-4 text-black dark:text-white shrink-0" />
                      <span className="text-[13px] font-medium">{item.label}</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-black/65 dark:text-white/65" />
                  </button>
                );
              })}
            </div>
          </section>

          {/* Personalize your device Card */}
          <section
            data-odion-block="true"
            style={borderlessBlockStyle}
            className="rounded-[8px] p-4 space-y-3.5 border-0 outline-none"
          >
            <h2 className="text-[15.5px] font-semibold">Personalize your device</h2>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {WINDOWS_WALLPAPERS.map((theme) => {
                const selected = currentWallpaperId === theme.id;
                const previewSrc = theme.isSpotlight
                  ? spotlight.currentPhoto.thumbnailUrl || spotlight.currentPhoto.imageUrl
                  : theme.image;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => handleSelectWallpaper(theme)}
                    title={theme.label}
                    className={`relative aspect-[16/10] rounded-[6px] overflow-hidden border-2 transition-all cursor-pointer group ${
                      selected
                        ? "border-[#0067b8] dark:border-[#4cc2ff] ring-2 ring-[#0067b8]/25 dark:ring-[#4cc2ff]/25"
                        : "border-black/10 dark:border-white/10 hover:border-black/30 dark:hover:border-white/30"
                    }`}
                  >
                    <img
                      src={previewSrc}
                      alt={theme.label}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    {theme.isSpotlight && (
                      <span className="absolute left-1.5 top-1.5 px-1.5 py-0.5 rounded-[4px] bg-black/60 text-white text-[9.5px] font-semibold flex items-center gap-1 backdrop-blur-sm">
                        <Sparkles className="w-2.5 h-2.5 text-white" />
                        Spotlight
                      </span>
                    )}
                    <div
                      className={`absolute right-1.5 bottom-1.5 w-[38%] h-[42%] rounded-[3px] ${theme.taskbarBg} border border-black/15 dark:border-white/20 shadow-xs flex items-end p-1`}
                    >
                      <span
                        className="w-full h-[3px] rounded-full"
                        style={{ backgroundColor: theme.accent }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            <div
              style={{ borderTop: `1px solid ${palette.divider}` }}
              className="pt-2.5 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5">
                <Paintbrush className="w-4 h-4 text-black dark:text-white" />
                <span className="text-[13px] font-medium">Color mode</span>
              </div>
              <WinUISelect
                value={settings.theme}
                onChange={(e) => {
                  const mode = e.target.value as "light" | "dark";
                  updateSetting("theme", mode);
                  showAppToast(`Switched color mode to ${mode === "light" ? "Light" : "Dark"}`, {
                    appName: "Project Odion",
                  });
                }}
                aria-label="Color mode"
                className="h-[30px] px-2.5 rounded-[5px] bg-white dark:bg-[#1f2329] border border-black/15 dark:border-white/15 text-[12.5px] font-medium outline-none cursor-pointer"
              >
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </WinUISelect>
            </div>
          </section>
        </div>

        {/* Right Column */}
        <div className="space-y-4">
          {/* Bluetooth devices Card */}
          <section
            data-odion-block="true"
            style={borderlessBlockStyle}
            className="rounded-[8px] overflow-hidden border-0 outline-none"
          >
            <div className="px-4 pt-4 pb-2.5">
              <h2 className="text-[15.5px] font-semibold">Bluetooth devices</h2>
              <p style={{ color: palette.textMuted }} className="text-[12px] mt-0.5">
                Manage, add, and remove devices
              </p>
            </div>

            <div
              style={{ borderTop: `1px solid ${palette.divider}` }}
              className="px-4 py-3 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Bluetooth className="w-4 h-4 text-black dark:text-white shrink-0" />
                <div className="min-w-0">
                  <div className="text-[13px] font-medium">Bluetooth</div>
                  <div style={{ color: palette.textMuted }} className="text-[11.5px] truncate">
                    {odionState.bluetoothEnabled
                      ? `Discoverable as "${odionState.deviceName.toUpperCase()}"`
                      : "Bluetooth is turned off"}
                  </div>
                </div>
              </div>
              <WinUIToggleSwitch
                checked={odionState.bluetoothEnabled}
                label="Bluetooth"
                onToggle={() =>
                  updateOdionState({ bluetoothEnabled: !odionState.bluetoothEnabled })
                }
              />
            </div>

            <div
              style={{ borderTop: `1px solid ${palette.divider}` }}
              className="px-4 py-3 flex items-center justify-between gap-3"
            >
              <button
                type="button"
                onClick={() => selectPage("network")}
                className="text-[13px] font-medium hover:underline cursor-pointer border-none bg-transparent p-0"
              >
                View all devices ({totalBtDevices})
              </button>
              <button
                type="button"
                onClick={() => selectPage("network")}
                className="p-1 rounded hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer border-none bg-transparent"
                aria-label="Open Bluetooth and devices"
              >
                <ChevronRight className="w-4 h-4 text-black/65 dark:text-white/65" />
              </button>
            </div>
          </section>

          {/* Cloud storage Card */}
          <section
            data-odion-block="true"
            style={borderlessBlockStyle}
            className="rounded-[8px] p-4 space-y-2.5 border-0 outline-none"
          >
            <div className="w-8 h-8 rounded-[6px] bg-black/[0.06] dark:bg-white/[0.1] flex items-center justify-center text-black dark:text-white">
              <Cloud className="w-4 h-4 text-black dark:text-white" />
            </div>
            <div>
              <h2 className="text-[15.5px] font-semibold">Cloud storage</h2>
              <p
                style={{ color: palette.textMuted }}
                className="text-[12.5px] mt-1 leading-relaxed"
              >
                Make sure Cloud Drive is synced and running on your PC so you can see your storage
                details here.
              </p>
            </div>
            <div className="pt-1 flex items-center gap-2">
              <button
                type="button"
                onClick={() => selectPage("system")}
                style={{
                  backgroundColor: palette.buttonBg,
                  border: "none",
                  color: palette.text,
                }}
                className="h-[30px] px-3 rounded-[5px] text-[12.5px] font-medium cursor-pointer hover:opacity-90 transition-opacity"
              >
                Open System
              </button>
            </div>
          </section>

          {/* Sodium Workspace Apps Card */}
          <section
            data-odion-block="true"
            style={borderlessBlockStyle}
            className="rounded-[8px] p-4 space-y-2.5 border-0 outline-none"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[15.5px] font-semibold">Sodium Workspace Apps</h2>
              <button
                type="button"
                onClick={() => selectPage("apps")}
                className="text-[12px] font-medium hover:underline cursor-pointer border-none bg-transparent p-0 text-black dark:text-white"
              >
                All apps
              </button>
            </div>
            <p style={{ color: palette.textMuted }} className="text-[12.5px] leading-relaxed">
              Create documents, edit HTML & CSS, draw on Ink Canvas, and manage media right inside
              your workstation.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {installedWorkspaceQuickApps.length > 0 ? (
                installedWorkspaceQuickApps.map((app) => (
                  <button
                    key={app.route}
                    type="button"
                    onClick={() => navigate(app.route)}
                    style={{
                      backgroundColor: palette.buttonBg,
                      border: "none",
                      color: palette.text,
                    }}
                    className="h-[28px] px-2.5 rounded-[5px] text-[12px] font-medium transition-opacity hover:opacity-85 cursor-pointer"
                  >
                    {app.label}
                  </button>
                ))
              ) : (
                <span style={{ color: palette.textMuted }} className="text-[12px]">
                  All quick workspace apps are uninstalled. Reinstall them from Apps and Features.
                </span>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );

  const renderSystem = () => (
    <div className="max-w-[780px] space-y-5">
      <div>
        <h1 className="text-[26px] font-semibold tracking-[-0.015em] leading-tight">System</h1>
        <p style={{ color: palette.textMuted }} className="text-[13px] mt-1">
          Display, audio output, and power controls
        </p>
      </div>

      {/* Block 1: Sliders */}
      <section
        data-odion-block="true"
        aria-label="Display and sound sliders"
        style={borderlessBlockStyle}
        className="rounded-[8px] overflow-hidden border-0 outline-none"
      >
        <div className="px-4 py-4 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Sun className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
              <div className="min-w-0">
                <div className="text-[13.5px] font-medium">Display brightness</div>
                <div style={{ color: palette.textMuted }} className="text-[12px]">
                  Adjust brightness of the built-in display
                </div>
              </div>
            </div>
            <span className="text-[13px] font-semibold tabular-nums shrink-0">
              {odionState.brightness}%
            </span>
          </div>
          <div className="pl-7 pr-1">
            <WinUISlider
              label="Display brightness"
              min={20}
              max={100}
              value={odionState.brightness}
              onChange={(val) => updateOdionState({ brightness: val })}
            />
          </div>
        </div>

        <div
          style={{ borderTop: `1px solid ${palette.divider}` }}
          className="px-4 py-4 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => updateOdionState({ soundMuted: !odionState.soundMuted })}
                aria-label={odionState.soundMuted ? "Unmute sound" : "Mute sound"}
                className="w-7 h-7 -ml-1.5 rounded-[5px] flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-black dark:text-white transition-colors cursor-pointer border-none bg-transparent shrink-0"
              >
                {odionState.soundMuted || odionState.soundVolume === 0 ? (
                  <VolumeX className="w-[18px] h-[18px] text-black dark:text-white" />
                ) : (
                  <Volume2 className="w-[18px] h-[18px] text-black dark:text-white" />
                )}
              </button>
              <div className="min-w-0">
                <div className="text-[13.5px] font-medium">Sound output volume</div>
                <div style={{ color: palette.textMuted }} className="text-[12px]">
                  Speakers (Realtek High Definition Audio)
                </div>
              </div>
            </div>
            <span className="text-[13px] font-semibold tabular-nums shrink-0">
              {odionState.soundMuted ? "Muted" : `${odionState.soundVolume}%`}
            </span>
          </div>
          <div className="pl-7 pr-1">
            <WinUISlider
              label="Sound output volume"
              min={0}
              max={100}
              value={odionState.soundMuted ? 0 : odionState.soundVolume}
              onChange={(val) =>
                updateOdionState({
                  soundVolume: val,
                  soundMuted: val === 0,
                })
              }
            />
          </div>
        </div>
      </section>

      {/* Block 2: Toggles */}
      <section
        data-odion-block="true"
        aria-label="Power and display toggles"
        style={borderlessBlockStyle}
        className="rounded-[8px] overflow-hidden border-0 outline-none"
      >
        <div className="px-4 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Gauge className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
            <div className="min-w-0">
              <div className="text-[13.5px] font-medium">Energy saver</div>
              <div style={{ color: palette.textMuted }} className="text-[12px]">
                Extend battery life by limiting background activity and notifications
              </div>
            </div>
          </div>
          <WinUIToggleSwitch
            checked={odionState.energySaver}
            label="Energy saver"
            onToggle={() => updateOdionState({ energySaver: !odionState.energySaver })}
          />
        </div>

        <div
          style={{ borderTop: `1px solid ${palette.divider}` }}
          className="px-4 py-3.5 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3 min-w-0">
            <Moon className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
            <div className="min-w-0">
              <div className="text-[13.5px] font-medium">Night light</div>
              <div style={{ color: palette.textMuted }} className="text-[12px]">
                Use warmer colors to help block blue light
              </div>
            </div>
          </div>
          <WinUIToggleSwitch
            checked={odionState.nightLight}
            label="Night light"
            onToggle={() => updateOdionState({ nightLight: !odionState.nightLight })}
          />
        </div>
      </section>
    </div>
  );

  const renderSounds = () => (
    <div className="max-w-[780px] space-y-5">
      <div>
        <h1 className="text-[26px] font-semibold tracking-[-0.015em] leading-tight">
          Sounds control panel
        </h1>
        <p style={{ color: palette.textMuted }} className="text-[13px] mt-1">
          Preview and customize the sounds used by system events and notification toasts.
        </p>
      </div>

      <section
        data-odion-block="true"
        aria-label="System sounds"
        style={borderlessBlockStyle}
        className="rounded-[8px] overflow-hidden border-0 outline-none"
      >
        {SYSTEM_SOUND_NAMES.map((name, index) => {
          const options =
            name === "Notification"
              ? SYSTEM_SOUND_STYLES
              : SYSTEM_SOUND_STYLES.filter((option) => option.value !== "funk");
          return (
            <div
              key={name}
              style={index > 0 ? { borderTop: `1px solid ${palette.divider}` } : undefined}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="w-9 h-9 rounded-[7px] bg-black/[0.06] dark:bg-white/[0.08] flex items-center justify-center shrink-0">
                  <Music className="w-4 h-4 text-black dark:text-white" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="text-[13.5px] font-medium">{name}</div>
                  <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                    {name === "Notification"
                      ? "Plays with new notification toasts"
                      : "System event sound"}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 pl-12 sm:pl-0">
                <select
                  aria-label={`${name} sound`}
                  value={systemSoundProfile[name]}
                  onChange={(event) =>
                    updateSystemSoundStyle(name, event.target.value as SystemSoundStyle)
                  }
                  className="h-[32px] min-w-[148px] px-2.5 rounded-[5px] bg-white dark:bg-[#1f2329] border border-black/15 dark:border-white/15 text-[12px] font-medium outline-none cursor-pointer"
                >
                  {options.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => playSystemSound(name)}
                  aria-label={`Play ${name} sound`}
                  className="h-8 px-3 rounded-[5px] flex items-center gap-1.5 bg-black/[0.06] dark:bg-white/[0.08] hover:bg-black/[0.1] dark:hover:bg-white/[0.14] text-current text-[12px] font-medium transition-colors cursor-pointer border-none"
                >
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  Play
                </button>
              </div>
            </div>
          );
        })}
      </section>
      <p style={{ color: palette.textMuted }} className="text-[11.5px] leading-relaxed">
        Sound choices are saved in this browser. Funk is the default Notification sound; other
        presets include Chime, Digital, Marimba, and Retro.
      </p>
    </div>
  );

  const renderNetwork = () => (
    <div className="max-w-[780px] space-y-6">
      <div>
        <h1 className="text-[26px] font-semibold tracking-[-0.015em] leading-tight">
          Network and connection
        </h1>
      </div>

      {/* Section 1: Network connection */}
      <section className="space-y-3">
        <h2 className="text-[15px] font-semibold">Network connection</h2>

        {/* Block 1: Banner */}
        <div
          data-odion-block="true"
          style={borderlessBlockStyle}
          className="rounded-[8px] p-4 flex flex-wrap items-center justify-between gap-4 border-0 outline-none"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-[8px] bg-black/[0.06] dark:bg-white/[0.1] text-black dark:text-white flex items-center justify-center shrink-0">
              {odionState.airplaneMode ? (
                <WifiOff className="w-5 h-5 text-black dark:text-white" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-black dark:text-white" />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-[15px] font-semibold leading-snug">
                {odionState.airplaneMode ? "Airplane mode is on" : "You are all connected!"}
              </div>
              <div style={{ color: palette.textMuted }} className="text-[12.5px] mt-0.5">
                {odionState.airplaneMode
                  ? "Wireless radios are turned off · Turn off Airplane mode to reconnect"
                  : odionState.meteredConnection
                    ? "Ethernet 10Gb · Internet access · Metered connection"
                    : "Ethernet 10Gb · Internet access available"}
              </div>
            </div>
          </div>

          {odionState.airplaneMode && (
            <button
              type="button"
              onClick={() => updateOdionState({ airplaneMode: false })}
              className="fluent-btn-primary h-[32px] px-3.5 rounded-[6px] text-[12.5px] font-semibold cursor-pointer shrink-0 border-none"
            >
              Turn off
            </button>
          )}
        </div>

        {/* Block 2: Toggle */}
        <div
          data-odion-block="true"
          style={borderlessBlockStyle}
          className="rounded-[8px] overflow-hidden border-0 outline-none"
        >
          <div className="px-4 py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <Radio className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
              <div className="min-w-0">
                <div className="text-[13.5px] font-medium">Mobile hotspot</div>
                <div style={{ color: palette.textMuted }} className="text-[12px]">
                  Share your internet connection over Wi-Fi with nearby devices
                </div>
              </div>
            </div>
            <WinUIToggleSwitch
              checked={odionState.mobileHotspot}
              label="Mobile hotspot"
              onToggle={() =>
                updateOdionState({
                  mobileHotspot: !odionState.mobileHotspot,
                  airplaneMode: !odionState.mobileHotspot ? false : odionState.airplaneMode,
                })
              }
            />
          </div>

          <div
            style={{ borderTop: `1px solid ${palette.divider}` }}
            className="px-4 py-3.5 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Plane className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
              <div className="min-w-0">
                <div className="text-[13.5px] font-medium">Airplane mode</div>
                <div style={{ color: palette.textMuted }} className="text-[12px]">
                  Stop all wireless communication
                </div>
              </div>
            </div>
            <WinUIToggleSwitch
              checked={odionState.airplaneMode}
              label="Airplane mode"
              onToggle={() =>
                updateOdionState({
                  airplaneMode: !odionState.airplaneMode,
                  mobileHotspot: !odionState.airplaneMode ? false : odionState.mobileHotspot,
                })
              }
            />
          </div>

          <div
            style={{ borderTop: `1px solid ${palette.divider}` }}
            className="px-4 py-3.5 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3 min-w-0">
              <FluentWifiIcon className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
              <div className="min-w-0">
                <div className="text-[13.5px] font-medium">Metered connection</div>
                <div style={{ color: palette.textMuted }} className="text-[12px]">
                  Some apps might work differently to reduce data usage
                </div>
              </div>
            </div>
            <WinUIToggleSwitch
              checked={odionState.meteredConnection}
              label="Metered connection"
              onToggle={() =>
                updateOdionState({ meteredConnection: !odionState.meteredConnection })
              }
            />
          </div>
        </div>
      </section>

      {/* Section 2: Bluetooth devices */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[15px] font-semibold">Bluetooth devices</h2>
          <div className="flex items-center gap-2 text-[12px]">
            <Bluetooth className="w-3.5 h-3.5 text-black dark:text-white" />
            <WinUIToggleSwitch
              checked={odionState.bluetoothEnabled}
              label="Bluetooth"
              onToggle={() => updateOdionState({ bluetoothEnabled: !odionState.bluetoothEnabled })}
            />
          </div>
        </div>

        {/* Block 3: Bluetooth device categories */}
        <div
          data-odion-block="true"
          style={borderlessBlockStyle}
          className="rounded-[8px] overflow-hidden border-0 outline-none"
        >
          {btCategories.map((cat, idx) => {
            const CatIcon = BLUETOOTH_CATEGORY_ICONS[cat.id];
            const isExpanded = expandedBtCategory === cat.id;
            const connectedCount = cat.items.filter((i) => i.connected).length;

            return (
              <div
                key={cat.id}
                style={idx > 0 ? { borderTop: `1px solid ${palette.divider}` } : undefined}
              >
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() => setExpandedBtCategory(isExpanded ? null : cat.id)}
                  className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-black/[0.03] dark:hover:bg-white/[0.06] transition-colors cursor-pointer border-none bg-transparent text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <CatIcon className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-medium truncate">{cat.label}</div>
                      <div style={{ color: palette.textMuted }} className="text-[12px] truncate">
                        {cat.subtitle} · {connectedCount} connected
                      </div>
                    </div>
                  </div>
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4 shrink-0 text-black/70 dark:text-white/70" />
                  ) : (
                    <ChevronRight className="w-4 h-4 shrink-0 text-black/70 dark:text-white/70" />
                  )}
                </button>

                {isExpanded && (
                  <div
                    style={{ borderTop: `1px solid ${palette.divider}` }}
                    className="px-4 py-2.5 pl-11 space-y-2 bg-black/[0.02] dark:bg-white/[0.05]"
                  >
                    {cat.items.map((item) => (
                      <div key={item.id} className="py-1.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-[13px] font-medium truncate">{item.name}</div>
                          <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                            {item.detail} · {item.connected ? "Connected" : "Paired"}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleBtItemConnection(cat.id, item.id)}
                          style={{
                            backgroundColor: palette.buttonBg,
                            border: "none",
                            color: palette.text,
                          }}
                          className="h-[28px] px-3 rounded-[5px] text-[12px] font-medium cursor-pointer shrink-0 hover:opacity-90 transition-opacity"
                        >
                          {item.connected ? "Disconnect" : "Connect"}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );

  const renderApps = () => (
    <div className="max-w-[820px] space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.015em] leading-tight">
            Apps and Features
          </h1>
          <p style={{ color: palette.textMuted }} className="text-[13px] mt-1">
            {installedAppCount} of {osAppCatalog.length} OS apps installed · Manage or uninstall
            apps
          </p>
        </div>

        {uninstalledAppIds.length > 0 && (
          <button
            type="button"
            onClick={() => {
              resetInstalledApps();
              showAppToast("Restored all OS apps", { appName: "Project Odion" });
            }}
            style={{
              backgroundColor: palette.buttonBg,
              border: "none",
              color: palette.text,
            }}
            className="h-[32px] px-3 rounded-[6px] text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity"
          >
            <RotateCcw className="w-3.5 h-3.5 text-black dark:text-white" />
            <span>Restore all</span>
          </button>
        )}
      </div>

      {/* Search & Filter block */}
      <section
        data-odion-block="true"
        style={borderlessBlockStyle}
        className="rounded-[8px] p-3.5 flex flex-wrap items-center justify-between gap-3 border-0 outline-none"
      >
        <div
          style={{ backgroundColor: palette.inputBg }}
          className="flex-1 min-w-[200px] h-[34px] px-3 rounded-[6px] flex items-center gap-2"
        >
          <Search className="w-3.5 h-3.5 text-black dark:text-white opacity-75 shrink-0" />
          <input
            type="text"
            aria-label="Search apps"
            value={appsSearchQuery}
            onChange={(e) => setAppsSearchQuery(e.target.value)}
            placeholder="Search apps in Sodium OS"
            className="flex-1 min-w-0 bg-transparent text-[13px] outline-none border-none text-black dark:text-white placeholder:text-black/45 dark:placeholder:text-white/45"
          />
          {appsSearchQuery && (
            <button
              type="button"
              aria-label="Clear app search"
              onClick={() => setAppsSearchQuery("")}
              className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer border-none bg-transparent"
            >
              <X className="w-3.5 h-3.5 text-black dark:text-white" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {(
            [
              { id: "all", label: `All (${osAppCatalog.length})` },
              { id: "installed", label: `Installed (${installedAppCount})` },
              {
                id: "uninstalled",
                label: `Uninstalled (${osAppCatalog.length - installedAppCount})`,
              },
            ] as const
          ).map((tab) => {
            const active = appsFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setAppsFilter(tab.id)}
                style={{
                  backgroundColor: active
                    ? isDark
                      ? "rgba(255, 255, 255, 0.2)"
                      : "rgba(0, 0, 0, 0.11)"
                    : "transparent",
                  border: "none",
                  color: palette.text,
                }}
                className="h-[30px] px-3 rounded-[5px] text-[12px] font-medium cursor-pointer transition-colors hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Apps catalog list */}
      <section
        data-odion-block="true"
        style={borderlessBlockStyle}
        className="rounded-[8px] overflow-hidden border-0 outline-none"
      >
        {filteredOsApps.length === 0 ? (
          <div className="p-8 text-center space-y-1.5">
            <FluentAppsIcon className="w-6 h-6 mx-auto text-black dark:text-white opacity-75" />
            <div className="text-[14px] font-medium">No matching apps found</div>
            <p style={{ color: palette.textMuted }} className="text-[12.5px]">
              Try adjusting your search or filter.
            </p>
          </div>
        ) : (
          filteredOsApps.map((app, idx) => {
            const uninstalled = isAppUninstalled(app.id, uninstalledAppIds);
            const uninstallable = isAppUninstallable(app);
            const iconRenderer = START_APP_ICONS[app.id];

            return (
              <div
                key={app.id}
                style={idx > 0 ? { borderTop: `1px solid ${palette.divider}` } : undefined}
                className="px-4 py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-[7px] bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-center shrink-0 ${
                      uninstalled ? "opacity-45 grayscale" : ""
                    }`}
                  >
                    {iconRenderer ? (
                      iconRenderer("w-6 h-6")
                    ) : (
                      <FluentAppsIcon className="w-5 h-5 text-black dark:text-white" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[13.5px] font-medium truncate">{app.label}</span>
                      {!uninstallable && (
                        <span
                          style={{
                            backgroundColor: palette.buttonBg,
                            color: palette.textMuted,
                          }}
                          className="px-1.5 py-0.5 rounded-[4px] text-[10.5px] font-medium shrink-0"
                        >
                          System app
                        </span>
                      )}
                      {uninstalled && (
                        <span
                          style={{
                            backgroundColor: palette.buttonBg,
                            color: palette.textMuted,
                          }}
                          className="px-1.5 py-0.5 rounded-[4px] text-[10.5px] font-medium shrink-0"
                        >
                          Uninstalled
                        </span>
                      )}
                    </div>
                    <div style={{ color: palette.textMuted }} className="text-[11.5px] truncate">
                      {app.route || app.externalUrl || "Sodium OS Application"}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!uninstalled && (app.route || app.externalUrl) && (
                    <button
                      type="button"
                      onClick={() => {
                        if (app.externalUrl) {
                          showAppToast(`External link: ${app.externalUrl}`, { appName: app.label });
                          return;
                        }
                        if (app.route) navigate(app.route);
                      }}
                      style={{
                        backgroundColor: palette.buttonBg,
                        border: "none",
                        color: palette.text,
                      }}
                      className="h-[30px] px-3 rounded-[5px] text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity"
                    >
                      <span>Open</span>
                      <ExternalLink className="w-3 h-3 text-black dark:text-white" />
                    </button>
                  )}

                  {uninstalled ? (
                    <button
                      type="button"
                      onClick={() => handleReinstallApp(app.id, app.label)}
                      style={{
                        backgroundColor: palette.buttonBg,
                        border: "none",
                        color: palette.text,
                      }}
                      className="h-[30px] px-3 rounded-[5px] text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-black dark:text-white" />
                      <span>Reinstall</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!uninstallable}
                      aria-label={`Uninstall ${app.label}`}
                      onClick={() => handleUninstallApp(app.id, app.label, app.route)}
                      style={{
                        backgroundColor: palette.buttonBg,
                        border: "none",
                        color: palette.text,
                      }}
                      className={`h-[30px] px-3 rounded-[5px] text-[12px] font-medium inline-flex items-center gap-1.5 transition-opacity ${
                        uninstallable
                          ? "cursor-pointer hover:opacity-90"
                          : "opacity-40 cursor-not-allowed"
                      }`}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-black dark:text-white" />
                      <span>Uninstall</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </section>
    </div>
  );

  const renderAccounts = () => (
    <div className="max-w-[780px] space-y-5">
      <div>
        <h1 className="text-[26px] font-semibold tracking-[-0.015em] leading-tight">Accounts</h1>
        <p style={{ color: palette.textMuted }} className="text-[13px] mt-1">
          Manage display name and profile picture for your running Sodium account
        </p>
      </div>

      {/* Block 1: Running account & avatar */}
      <section
        data-odion-block="true"
        style={borderlessBlockStyle}
        className="rounded-[8px] p-5 space-y-4 border-0 outline-none"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-16 rounded-full bg-black/[0.08] dark:bg-white/[0.12] flex items-center justify-center overflow-hidden shrink-0">
              {resolvedProfile.avatarUrl ? (
                <img
                  src={resolvedProfile.avatarUrl}
                  alt={resolvedProfile.displayName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-7 h-7 text-black dark:text-white" />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-[17px] font-semibold truncate">
                {resolvedProfile.displayName}
              </div>
              <div style={{ color: palette.textMuted }} className="text-[12.5px] truncate">
                {resolvedProfile.email}
              </div>
              <div style={{ color: palette.textMuted }} className="text-[11.5px] mt-0.5">
                {session?.user
                  ? "Signed-in account · Local profile synced"
                  : "Local administrator account"}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label
              style={{
                backgroundColor: palette.buttonBg,
                border: "none",
                color: palette.text,
              }}
              className="h-[32px] px-3.5 rounded-[6px] text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity"
            >
              <Camera className="w-3.5 h-3.5 text-black dark:text-white" />
              <span>Change picture</span>
              <input
                type="file"
                accept="image/*"
                aria-label="Change profile picture"
                onChange={handleAvatarFileChange}
                className="sr-only"
              />
            </label>

            {(odionState.userAvatar || resolvedProfile.avatarUrl) && (
              <button
                type="button"
                onClick={() => {
                  updateOdionState({ userAvatar: "" });
                  showAppToast("Profile picture removed", { appName: "Project Odion" });
                }}
                style={{
                  backgroundColor: palette.buttonBg,
                  border: "none",
                  color: palette.text,
                }}
                className="h-[32px] px-3 rounded-[6px] text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity"
              >
                <Trash2 className="w-3.5 h-3.5 text-black dark:text-white" />
                <span>Remove</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Block 2: Rename running account */}
      <form
        onSubmit={handleSaveAccountProfile}
        data-odion-block="true"
        style={borderlessBlockStyle}
        className="rounded-[8px] p-5 space-y-4 border-0 outline-none"
      >
        <div>
          <h2 className="text-[15px] font-semibold">Profile details</h2>
          <p style={{ color: palette.textMuted }} className="text-[12px] mt-0.5">
            Changes update across Start menu, Lock screen, and About Sodium immediately
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="odion-account-display-name"
              style={{ color: palette.textMuted }}
              className="block text-[12px] font-medium mb-1.5"
            >
              Display name
            </label>
            <input
              id="odion-account-display-name"
              type="text"
              aria-label="Display name"
              value={accountNameDraft}
              onChange={(e) => setAccountNameDraft(e.target.value)}
              style={{ backgroundColor: palette.inputBg }}
              className="w-full h-[36px] px-3 rounded-[6px] text-[13.5px] outline-none border-none text-black dark:text-white"
              placeholder="Enter display name"
            />
          </div>

          <div>
            <label
              htmlFor="odion-account-email"
              style={{ color: palette.textMuted }}
              className="block text-[12px] font-medium mb-1.5"
            >
              Account email
            </label>
            <input
              id="odion-account-email"
              type="text"
              aria-label="Account email"
              disabled={Boolean(session?.user?.email)}
              value={session?.user?.email || accountEmailDraft}
              onChange={(e) => setAccountEmailDraft(e.target.value)}
              style={{ backgroundColor: palette.inputBg }}
              className={`w-full h-[36px] px-3 rounded-[6px] text-[13.5px] outline-none border-none text-black dark:text-white ${
                session?.user?.email ? "opacity-65 cursor-not-allowed" : ""
              }`}
              placeholder="Unregistered Account"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={() => navigate("/auth")}
            style={{
              backgroundColor: palette.buttonBg,
              border: "none",
              color: palette.text,
            }}
            className="h-[32px] px-3.5 rounded-[6px] text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity"
          >
            <FluentUserIcon className="w-3.5 h-3.5 text-black dark:text-white" />
            <span>{session?.user ? "Manage sign-in" : "Sign in with account"}</span>
          </button>

          <button
            type="submit"
            className="fluent-btn-primary h-[32px] px-4 rounded-[6px] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer border-none"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Save changes</span>
          </button>
        </div>
      </form>
    </div>
  );

  const renderPersonalization = () => (
    <div className="max-w-[820px] space-y-5">
      <div>
        <h1 className="text-[26px] font-semibold tracking-[-0.015em] leading-tight">
          Personalization
        </h1>
        <p style={{ color: palette.textMuted }} className="text-[13px] mt-1">
          Customize your desktop wallpaper, theme mode, and Windows 8 Start Screen
        </p>
      </div>

      {/* Block 1: Desktop Wallpaper & Color Mode */}
      <section
        data-odion-block="true"
        style={borderlessBlockStyle}
        className="rounded-[8px] p-5 space-y-4 border-0 outline-none"
      >
        <div>
          <h2 className="text-[15.5px] font-semibold">Desktop theme & background</h2>
          <p style={{ color: palette.textMuted }} className="text-[12px] mt-0.5">
            Choose a desktop wallpaper and Light or Dark window appearance
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {WINDOWS_WALLPAPERS.map((theme) => {
            const selected = currentWallpaperId === theme.id;
            const previewSrc = theme.isSpotlight
              ? spotlight.currentPhoto.thumbnailUrl || spotlight.currentPhoto.imageUrl
              : theme.image;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => handleSelectWallpaper(theme)}
                title={theme.label}
                aria-label={`Desktop wallpaper ${theme.label}`}
                className={`relative aspect-[16/10] rounded-[6px] overflow-hidden border-2 transition-all cursor-pointer group ${
                  selected
                    ? "border-[#0067b8] dark:border-[#4cc2ff] ring-2 ring-[#0067b8]/25 dark:ring-[#4cc2ff]/25"
                    : "border-black/10 dark:border-white/10 hover:border-black/30 dark:hover:border-white/30"
                }`}
              >
                <img
                  src={previewSrc}
                  alt={theme.label}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                {theme.isSpotlight && (
                  <span className="absolute left-1.5 top-1.5 px-1.5 py-0.5 rounded-[4px] bg-black/60 text-white text-[9.5px] font-semibold flex items-center gap-1 backdrop-blur-sm">
                    <Sparkles className="w-2.5 h-2.5 text-white" />
                    Spotlight
                  </span>
                )}
                <div
                  className={`absolute right-1.5 bottom-1.5 w-[38%] h-[42%] rounded-[3px] ${theme.taskbarBg} border border-black/15 dark:border-white/20 shadow-xs flex items-end p-1`}
                >
                  <span
                    className="w-full h-[3px] rounded-full"
                    style={{ backgroundColor: theme.accent }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        <div
          style={{ borderTop: `1px solid ${palette.divider}` }}
          className="pt-3 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5">
            <Paintbrush className="w-4 h-4 text-black dark:text-white shrink-0" />
            <div>
              <div className="text-[13px] font-medium">Choose your mode</div>
              <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                Switch system apps and surfaces between Light and Dark
              </div>
            </div>
          </div>
          <WinUISelect
            value={settings.theme}
            onChange={(e) => {
              const mode = e.target.value as "light" | "dark";
              updateSetting("theme", mode);
              showAppToast(`Switched color mode to ${mode === "light" ? "Light" : "Dark"}`, {
                appName: "Project Odion",
              });
            }}
            aria-label="Personalization color mode"
            className="h-[30px] px-2.5 rounded-[5px] bg-white dark:bg-[#1f2329] border border-black/15 dark:border-white/15 text-[12.5px] font-medium outline-none cursor-pointer"
          >
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </WinUISelect>
        </div>
      </section>

      {/* Block 2: Start Screen Personalization */}
      <section
        data-odion-block="true"
        data-odion-start-personalize="true"
        style={borderlessBlockStyle}
        className="rounded-[8px] overflow-hidden border-0 outline-none"
      >
        <div className="px-5 pt-4 pb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FluentPersonalizationIcon className="w-4 h-4 text-black dark:text-white shrink-0" />
            <div>
              <h2 className="text-[15.5px] font-semibold">Start Screen</h2>
              <p style={{ color: palette.textMuted }} className="text-[12px] mt-0.5">
                Configure Start Screen background, Live Tiles, and Metro full-screen app behavior
              </p>
            </div>
          </div>
        </div>

        {/* Toggle: Use desktop wallpaper as Start background */}
        <div
          style={{ borderTop: `1px solid ${palette.divider}` }}
          className="px-5 py-3.5 flex items-center justify-between gap-4"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <LayoutGrid className="w-4 h-4 mt-0.5 text-black dark:text-white shrink-0" />
            <div className="min-w-0">
              <div className="text-[13px] font-medium">
                Use desktop wallpaper as Start background
              </div>
              <div style={{ color: palette.textMuted }} className="text-[11.5px] mt-0.5">
                Show your desktop background behind Start Screen tiles instead of solid color
              </div>
            </div>
          </div>
          <WinUIToggleSwitch
            checked={win8Personalize.useDesktopWallpaper}
            onToggle={() => {
              const next = !win8Personalize.useDesktopWallpaper;
              updateWin8PersonalizeState({ useDesktopWallpaper: next });
              showAppToast(
                next
                  ? "Using desktop wallpaper on Start Screen"
                  : "Using Start Screen color & pattern",
                { appName: "Project Odion" },
              );
            }}
            label="Use desktop wallpaper as Start background"
          />
        </div>

        {/* Toggle: Apps open from Start Screen always appear full-screen */}
        <div
          style={{ borderTop: `1px solid ${palette.divider}` }}
          className="px-5 py-3.5 flex items-center justify-between gap-4"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <Maximize2 className="w-4 h-4 mt-0.5 text-black dark:text-white shrink-0" />
            <div className="min-w-0">
              <div className="text-[13px] font-medium">
                Apps open from Start Screen always appear full-screen
              </div>
              <div style={{ color: palette.textMuted }} className="text-[11.5px] mt-0.5">
                Launch apps without the dockbar or window buttons; drag down from the top edge to
                exit
              </div>
            </div>
          </div>
          <WinUIToggleSwitch
            checked={win8Personalize.appsOpenFullscreen}
            onToggle={() => {
              const next = !win8Personalize.appsOpenFullscreen;
              updateWin8PersonalizeState({ appsOpenFullscreen: next });
              showAppToast(
                next
                  ? "Start Screen apps will always open full-screen"
                  : "Start Screen apps will open as windows",
                { appName: "Project Odion" },
              );
            }}
            label="Apps open from Start Screen always appear full-screen"
          />
        </div>

        {/* Toggle: Show Live Tiles */}
        <div
          style={{ borderTop: `1px solid ${palette.divider}` }}
          className="px-5 py-3.5 flex items-center justify-between gap-4"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <Sparkles className="w-4 h-4 mt-0.5 text-black dark:text-white shrink-0" />
            <div className="min-w-0">
              <div className="text-[13px] font-medium">Show Live Tiles on Start Screen</div>
              <div style={{ color: palette.textMuted }} className="text-[11.5px] mt-0.5">
                Display live Weather, Photos, News, and Store updates or switch all tiles to app
                icons
              </div>
            </div>
          </div>
          <WinUIToggleSwitch
            checked={win8Personalize.showLiveTiles}
            onToggle={() => {
              const next = !win8Personalize.showLiveTiles;
              setAllTilesLiveMode(next);
              showAppToast(next ? "Showing Live Tiles" : "Showing static App Icons", {
                appName: "Project Odion",
              });
            }}
            label="Show Live Tiles on Start Screen"
          />
        </div>

        {/* Toggle: Colored Tiles (Sun Valley Start Menu) */}
        <div
          style={{ borderTop: `1px solid ${palette.divider}` }}
          className="px-5 py-3.5 flex items-center justify-between gap-4"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <Paintbrush className="w-4 h-4 mt-0.5 text-black dark:text-white shrink-0" />
            <div className="min-w-0">
              <div className="text-[13px] font-medium">Colored Tiles</div>
              <div style={{ color: palette.textMuted }} className="text-[11.5px] mt-0.5">
                Colorize Sun Valley Start menu tiles and allow per-tile custom block colors
              </div>
            </div>
          </div>
          <WinUIToggleSwitch
            checked={Boolean(settings.coloredTiles)}
            onToggle={() => {
              const next = !settings.coloredTiles;
              updateSetting("coloredTiles", next);
              showAppToast(next ? "Colored Tiles enabled" : "Colored Tiles disabled", {
                appName: "Project Odion",
              });
            }}
            label="Colored Tiles"
          />
        </div>

        {/* Start Screen Background Color */}
        <div
          style={{ borderTop: `1px solid ${palette.divider}` }}
          className="px-5 py-4 space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium">Start Screen background color</span>
            {win8Personalize.useDesktopWallpaper && (
              <span style={{ color: palette.textMuted }} className="text-[11px]">
                Overridden while desktop wallpaper is active
              </span>
            )}
          </div>
          <div className="grid grid-cols-6 sm:grid-cols-12 gap-2">
            {WIN8_BG_COLORS.map((swatch) => {
              const selected =
                win8Personalize.backgroundColor.toLowerCase() === swatch.hex.toLowerCase();
              return (
                <button
                  key={swatch.id}
                  type="button"
                  onClick={() => updateWin8PersonalizeState({ backgroundColor: swatch.hex })}
                  aria-label={`Start background color ${swatch.label}`}
                  aria-pressed={selected}
                  title={swatch.label}
                  style={{ backgroundColor: swatch.hex }}
                  className={`h-8 w-full rounded-[4px] flex items-center justify-center transition-transform cursor-pointer border-0 outline-none hover:scale-105 ${
                    selected ? "ring-2 ring-[#0067b8] dark:ring-white ring-offset-1" : ""
                  }`}
                >
                  {selected && <Check className="w-3.5 h-3.5 text-white drop-shadow" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Start Screen Background Pattern */}
        <div
          style={{ borderTop: `1px solid ${palette.divider}` }}
          className="px-5 py-4 space-y-2.5"
        >
          <div className="text-[13px] font-medium">Start Screen background pattern</div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {WIN8_PATTERNS.map((pat) => {
              const selected = win8Personalize.pattern === pat.id;
              return (
                <button
                  key={pat.id}
                  type="button"
                  onClick={() => updateWin8PersonalizeState({ pattern: pat.id })}
                  aria-pressed={selected}
                  style={{
                    backgroundColor: selected
                      ? isDark
                        ? "rgba(76, 194, 255, 0.22)"
                        : "rgba(0, 103, 184, 0.14)"
                      : palette.buttonBg,
                    color: palette.text,
                  }}
                  className={`h-9 px-2.5 rounded-[5px] text-[12px] font-medium cursor-pointer transition-colors border-0 outline-none ${
                    selected ? "ring-2 ring-[#0067b8] dark:ring-[#4cc2ff]" : "hover:opacity-85"
                  }`}
                >
                  {pat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Reset Start Screen Layout */}
        <div
          style={{ borderTop: `1px solid ${palette.divider}` }}
          className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
        >
          <div>
            <div className="text-[13px] font-medium">Reset Start Screen layout</div>
            <div style={{ color: palette.textMuted }} className="text-[11.5px]">
              Restore default Windows 8.1 tile groups, sizes, and positions
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              resetWin8TileLayoutStorage();
              showAppToast("Start Screen tile layout reset", { appName: "Project Odion" });
            }}
            style={{
              backgroundColor: palette.buttonBg,
              border: "none",
              color: palette.text,
            }}
            className="h-[32px] px-3.5 rounded-[6px] text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity"
          >
            <RotateCcw className="w-3.5 h-3.5 text-black dark:text-white" />
            <span>Reset tile layout</span>
          </button>
        </div>
      </section>
    </div>
  );

  const [liveNow, setLiveNow] = useState<Date>(() => new Date());
  useEffect(() => {
    if (activePage !== "datetime") return;
    setLiveNow(new Date());
    const id = setInterval(() => setLiveNow(new Date()), 1000);
    return () => clearInterval(id);
  }, [activePage]);

  const [isSyncingTime, setIsSyncingTime] = useState(false);

  const renderDateTime = () => {
    const resolvedTz =
      !odionState.setTimeZoneAutomatically && odionState.timeZone ? odionState.timeZone : undefined;
    const formattedClock = liveNow.toLocaleTimeString("en-US", {
      hour: odionState.use24HourClock ? "2-digit" : "numeric",
      minute: "2-digit",
      second: odionState.showSecondsInClock ? "2-digit" : undefined,
      hour12: !odionState.use24HourClock,
      timeZone: resolvedTz,
    });
    const formattedDate = liveNow.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: resolvedTz,
    });

    const selectedTzOption =
      ODION_TIME_ZONE_OPTIONS.find((tz) => tz.value === odionState.timeZone) ||
      ODION_TIME_ZONE_OPTIONS[0];

    const handleSyncTimeNow = () => {
      setIsSyncingTime(true);
      const stamp = new Date().toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit",
        hour12: !odionState.use24HourClock,
      });
      setTimeout(() => {
        setIsSyncingTime(false);
        updateOdionState({ lastTimeSyncAt: stamp });
        setLiveNow(new Date());
        showAppToast(`Clock synchronized with time.sodium.internal at ${stamp}`, {
          appName: "Project Odion",
        });
      }, 220);
    };

    return (
      <div className="max-w-[780px] space-y-5">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.015em] leading-tight">
            Date and time
          </h1>
          <p style={{ color: palette.textMuted }} className="text-[12.5px] mt-1">
            Configure current system clock, time zone, and dockbar display format
          </p>
        </div>

        {/* Live Clock Banner */}
        <section
          data-odion-block="true"
          style={borderlessBlockStyle}
          className="rounded-[8px] p-5 flex flex-wrap items-center justify-between gap-4 border-0 outline-none"
        >
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-12 h-12 rounded-[8px] bg-black/[0.06] dark:bg-white/[0.1] flex items-center justify-center shrink-0">
              <FluentDateTimeIcon className="w-6 h-6 text-[#0067b8] dark:text-[#4cc2ff]" />
            </div>
            <div className="min-w-0">
              <div className="text-[26px] font-semibold leading-tight tabular-nums tracking-tight">
                {formattedClock}
              </div>
              <div style={{ color: palette.textMuted }} className="text-[12.5px] mt-0.5 truncate">
                {formattedDate}
              </div>
              <div style={{ color: palette.textMuted }} className="text-[11.5px] mt-0.5">
                {odionState.setTimeZoneAutomatically
                  ? `Automatic zone · ${odionState.timeZone}`
                  : selectedTzOption.label}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSyncTimeNow}
              disabled={isSyncingTime}
              style={{
                backgroundColor: palette.buttonBg,
                border: "none",
                color: palette.text,
              }}
              className="h-[34px] px-4 rounded-[6px] text-[12.5px] font-medium inline-flex items-center gap-2 cursor-pointer hover:opacity-90 transition-opacity disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingTime ? "animate-spin" : ""}`} />
              <span>Sync now</span>
            </button>
          </div>
        </section>

        {/* Automatic Time & Zone */}
        <section
          data-odion-block="true"
          style={borderlessBlockStyle}
          className="rounded-[8px] overflow-hidden border-0 outline-none"
        >
          <div className="px-5 py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <Clock className="w-4 h-4 text-black dark:text-white shrink-0" />
              <div className="min-w-0">
                <div className="text-[13.5px] font-medium">Set time automatically</div>
                <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                  {odionState.lastTimeSyncAt
                    ? `Last synced at ${odionState.lastTimeSyncAt} · time.sodium.internal`
                    : "Synchronize clock automatically with network time servers"}
                </div>
              </div>
            </div>
            <WinUIToggleSwitch
              checked={odionState.setTimeAutomatically}
              onToggle={() =>
                updateOdionState({ setTimeAutomatically: !odionState.setTimeAutomatically })
              }
              label="Set time automatically"
            />
          </div>

          <div
            style={{ borderTop: `1px solid ${palette.divider}` }}
            className="px-5 py-3.5 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Globe className="w-4 h-4 text-black dark:text-white shrink-0" />
              <div className="min-w-0">
                <div className="text-[13.5px] font-medium">Set time zone automatically</div>
                <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                  Use browser/device location region for daylight saving and zone detection
                </div>
              </div>
            </div>
            <WinUIToggleSwitch
              checked={odionState.setTimeZoneAutomatically}
              onToggle={() =>
                updateOdionState({ setTimeZoneAutomatically: !odionState.setTimeZoneAutomatically })
              }
              label="Set time zone automatically"
            />
          </div>

          <div
            style={{ borderTop: `1px solid ${palette.divider}` }}
            className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-4"
          >
            <div>
              <div className="text-[13.5px] font-medium">Time zone</div>
              <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                {odionState.setTimeZoneAutomatically
                  ? "Turn off automatic time zone to choose manually"
                  : "Applied to Dockbar clock and Date & time preview"}
              </div>
            </div>
            <div className="min-w-[260px] max-w-full">
              <WinUISelect
                aria-label="Time zone"
                disabled={odionState.setTimeZoneAutomatically}
                value={
                  ODION_TIME_ZONE_OPTIONS.some((o) => o.value === odionState.timeZone)
                    ? odionState.timeZone
                    : ODION_TIME_ZONE_OPTIONS[0].value
                }
                onChange={(e) => updateOdionState({ timeZone: e.target.value })}
                className="w-full h-[32px] px-3 rounded-[6px] text-[12.5px] bg-black/[0.04] dark:bg-white/[0.08] border border-black/10 dark:border-white/15 outline-none cursor-pointer disabled:opacity-50"
              >
                {ODION_TIME_ZONE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </WinUISelect>
            </div>
          </div>
        </section>

        {/* Format & Dockbar Clock */}
        <section
          data-odion-block="true"
          style={borderlessBlockStyle}
          className="rounded-[8px] overflow-hidden border-0 outline-none"
        >
          <div className="px-5 py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <Calendar className="w-4 h-4 text-black dark:text-white shrink-0" />
              <div className="min-w-0">
                <div className="text-[13.5px] font-medium">24-hour clock</div>
                <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                  Display time in 24-hour notation on the Dockbar and lock screen
                </div>
              </div>
            </div>
            <WinUIToggleSwitch
              checked={odionState.use24HourClock}
              onToggle={() => updateOdionState({ use24HourClock: !odionState.use24HourClock })}
              label="24-hour clock"
            />
          </div>

          <div
            style={{ borderTop: `1px solid ${palette.divider}` }}
            className="px-5 py-3.5 flex items-center justify-between gap-4"
          >
            <div>
              <div className="text-[13.5px] font-medium">Show seconds in dockbar clock</div>
              <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                Updates the system tray clock every second (uses slightly more power)
              </div>
            </div>
            <WinUIToggleSwitch
              checked={odionState.showSecondsInClock}
              onToggle={() =>
                updateOdionState({ showSecondsInClock: !odionState.showSecondsInClock })
              }
              label="Show seconds in dockbar clock"
            />
          </div>

          <div
            style={{ borderTop: `1px solid ${palette.divider}` }}
            className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-4"
          >
            <div>
              <div className="text-[13.5px] font-medium">First day of week</div>
              <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                Starting weekday shown in calendar popouts and schedules
              </div>
            </div>
            <div className="inline-flex rounded-[6px] p-0.5 bg-black/[0.05] dark:bg-white/[0.07]">
              {(["Monday", "Sunday"] as const).map((day) => {
                const active = odionState.firstDayOfWeek === day;
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => updateOdionState({ firstDayOfWeek: day })}
                    className={`h-[28px] px-3 rounded-[5px] text-[12px] font-medium cursor-pointer border-none transition-colors ${
                      active
                        ? "bg-white dark:bg-[#3a4048] text-[#111827] dark:text-white shadow-xs"
                        : "bg-transparent text-[#6b7280] dark:text-[#9ca3af] hover:text-[#111827] dark:hover:text-white"
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    );
  };

  const renderMouseCursors = () => {
    const cursorColors = [
      { value: "#38bdf8", label: "Sky blue" },
      { value: "#ffffff", label: "White" },
      { value: "#facc15", label: "Yellow" },
      { value: "#fb7185", label: "Rose" },
      { value: "#a3e635", label: "Lime" },
      { value: "#c084fc", label: "Violet" },
    ];
    const cursorStyleOptions = [
      { value: "classic" as const, label: "Classic", description: "Filled with a clear dark edge" },
      { value: "solid" as const, label: "Solid", description: "Bold color with a crisp outline" },
      { value: "outline" as const, label: "Outline", description: "Lightweight, unfilled shape" },
    ];

    return (
      <div className="max-w-[780px] space-y-5">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.015em] leading-tight">
            Mouse cursors
          </h1>
          <p style={{ color: palette.textMuted }} className="text-[12.5px] mt-1">
            Choose how the pointer looks across your Sodium desktop and apps.
          </p>
        </div>

        <section
          style={borderlessBlockStyle}
          className="rounded-[8px] overflow-hidden border-0 outline-none"
        >
          <div className="px-5 py-4 flex items-center justify-between gap-4">
            <div>
              <div className="text-[13.5px] font-medium">Use custom mouse cursor</div>
              <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                Replace the system pointer with Sodium&apos;s custom arrow and hand cursors
              </div>
            </div>
            <WinUIToggleSwitch
              checked={Boolean(settings.customMouseCursor)}
              onToggle={() => updateSetting("customMouseCursor", !settings.customMouseCursor)}
              label="Use custom mouse cursor"
            />
          </div>
        </section>

        <section
          aria-label="Cursor preview"
          style={borderlessBlockStyle}
          className="rounded-[8px] min-h-[150px] px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-5 overflow-hidden"
        >
          <div>
            <div className="text-[13px] font-semibold">Preview</div>
            <p style={{ color: palette.textMuted }} className="text-[11.5px] mt-1">
              Arrow for the desktop · hand for interactive controls
            </p>
          </div>
          <div className="flex items-center gap-10 rounded-[8px] px-8 py-5 bg-black/[0.04] dark:bg-white/[0.06]">
            <div className="flex flex-col items-center gap-2">
              <NormalCursorSvg
                color={settings.customMouseCursorColor}
                style={settings.customMouseCursorStyle}
                width={(24 * settings.customMouseCursorSize) / 100}
                height={(24 * settings.customMouseCursorSize) / 100}
              />
              <span style={{ color: palette.textMuted }} className="text-[11px]">
                Default
              </span>
            </div>
            <div className="flex flex-col items-center gap-2">
              <HandSelectCursorSvg
                color={settings.customMouseCursorColor}
                style={settings.customMouseCursorStyle}
                width={(26 * settings.customMouseCursorSize) / 100}
                height={(26 * settings.customMouseCursorSize) / 100}
              />
              <span style={{ color: palette.textMuted }} className="text-[11px]">
                Select
              </span>
            </div>
          </div>
        </section>

        <section
          style={borderlessBlockStyle}
          className="rounded-[8px] overflow-hidden border-0 outline-none"
        >
          <div className="px-5 py-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-[13.5px] font-medium">Cursor size</div>
                <p style={{ color: palette.textMuted }} className="text-[11.5px] mt-1">
                  Adjust pointer size from compact to extra large
                </p>
              </div>
              <span className="text-[12px] font-medium tabular-nums">
                {settings.customMouseCursorSize}%
              </span>
            </div>
            <div className="mt-3">
              <WinUISlider
                value={settings.customMouseCursorSize}
                min={70}
                max={160}
                label="Cursor size"
                onChange={(value) => updateSetting("customMouseCursorSize", value)}
              />
            </div>
          </div>
          <div style={{ borderTop: `1px solid ${palette.divider}` }} className="px-5 py-4">
            <div className="text-[13.5px] font-medium">Cursor color</div>
            <p style={{ color: palette.textMuted }} className="text-[11.5px] mt-1">
              Pick a high-visibility color or choose your own
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {cursorColors.map((cursorColor) => (
                <button
                  key={cursorColor.value}
                  type="button"
                  aria-label={`${cursorColor.label} cursor color`}
                  aria-pressed={settings.customMouseCursorColor === cursorColor.value}
                  onClick={() => updateSetting("customMouseCursorColor", cursorColor.value)}
                  className={`size-8 rounded-full border-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0067b8] ${
                    settings.customMouseCursorColor === cursorColor.value
                      ? "border-[#0067b8] dark:border-[#4cc2ff] ring-2 ring-[#0067b8]/25"
                      : "border-black/15 dark:border-white/25"
                  }`}
                  style={{ backgroundColor: cursorColor.value }}
                />
              ))}
              <label className="flex items-center gap-2 text-[12px] font-medium cursor-pointer">
                Custom
                <input
                  type="color"
                  aria-label="Custom cursor color"
                  value={settings.customMouseCursorColor}
                  onChange={(event) => updateSetting("customMouseCursorColor", event.target.value)}
                  className="size-8 rounded-md border-0 bg-transparent cursor-pointer"
                />
              </label>
            </div>
          </div>
        </section>

        <section style={borderlessBlockStyle} className="rounded-[8px] px-5 py-4">
          <div className="text-[13.5px] font-medium">Cursor style</div>
          <p style={{ color: palette.textMuted }} className="text-[11.5px] mt-1">
            Select a shape treatment for both pointer states
          </p>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
            {cursorStyleOptions.map((option) => {
              const selected = settings.customMouseCursorStyle === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-label={`${option.label} cursor style`}
                  aria-pressed={selected}
                  onClick={() => updateSetting("customMouseCursorStyle", option.value)}
                  className={`rounded-[7px] p-3 text-left border cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0067b8] ${
                    selected
                      ? "border-[#0067b8] dark:border-[#4cc2ff] bg-[#0067b8]/[0.07] dark:bg-[#4cc2ff]/[0.1]"
                      : "border-black/10 dark:border-white/10 bg-transparent hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                  }`}
                >
                  <span className="block text-[12.5px] font-semibold">{option.label}</span>
                  <span style={{ color: palette.textMuted }} className="block text-[11px] mt-1">
                    {option.description}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    );
  };

  const renderAccessibility = () => {
    if (showAnimationSettings)
      return <AnimationSettings onBack={() => setShowAnimationSettings(false)} />;
    const scaleIndex = typeof settings.fontScale === "number" ? settings.fontScale : 2;
    const scaleLabel = FONT_SCALE_LABELS[scaleIndex] || FONT_SCALE_LABELS[2];

    return (
      <div className="max-w-[780px] space-y-5">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.015em] leading-tight">
            Accessibility
          </h1>
          <p style={{ color: palette.textMuted }} className="text-[12.5px] mt-1">
            Make Sodium easier to see, hear, and navigate across desktop and apps
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAnimationSettings(true)}
          className="w-full rounded-lg px-5 py-4 text-left flex items-center justify-between"
          style={borderlessBlockStyle}
        >
          <span className="font-semibold">Animations</span>
          <ChevronRight className="w-4 h-4" />
        </button>

        {/* Vision: Text size & UI scale */}
        <section
          data-odion-block="true"
          style={borderlessBlockStyle}
          className="rounded-[8px] overflow-hidden border-0 outline-none"
        >
          <div className="px-5 py-3.5 flex items-center gap-3">
            <Type className="w-4 h-4 text-[#0067b8] dark:text-[#4cc2ff] shrink-0" />
            <div>
              <div className="text-[14px] font-semibold">Text size &amp; visual display</div>
              <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                Live text preview · {scaleLabel}
              </div>
            </div>
          </div>

          <div
            style={{ borderTop: `1px solid ${palette.divider}` }}
            className="px-5 py-4 space-y-3"
          >
            <div className="rounded-[6px] px-4 py-3 bg-black/[0.03] dark:bg-white/[0.04]">
              <div
                style={{
                  fontSize: `${Math.round(13 * [0.78, 0.88, 1, 1.12, 1.24][scaleIndex])}px`,
                }}
                className="font-medium leading-snug"
              >
                Sample system text preview — Clear, legible Fluent typography across apps
              </div>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-[12px]" style={{ color: palette.textMuted }}>
                Text size
              </span>
              <div className="w-[240px] sm:w-[300px]">
                <WinUISlider
                  value={scaleIndex}
                  min={0}
                  max={4}
                  label="Text size"
                  onChange={(val) => updateSetting("fontScale", val)}
                />
              </div>
              <span className="text-[12px] font-medium tabular-nums min-w-[92px] text-right">
                {scaleLabel}
              </span>
            </div>
          </div>

          <div
            style={{ borderTop: `1px solid ${palette.divider}` }}
            className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-4"
          >
            <div>
              <div className="text-[13.5px] font-medium">Windows UI scale</div>
              <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                Adjust taskbar, Start menu, and desktop window chrome size
              </div>
            </div>
            <div className="inline-flex rounded-[6px] p-0.5 bg-black/[0.05] dark:bg-white/[0.07]">
              {(["small", "default", "large"] as const).map((sz) => {
                const active = (settings.windowsUiScale || "default") === sz;
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => updateSetting("windowsUiScale", sz)}
                    className={`h-[28px] px-3 rounded-[5px] text-[12px] font-medium capitalize cursor-pointer border-none transition-colors ${
                      active
                        ? "bg-white dark:bg-[#3a4048] text-[#111827] dark:text-white shadow-xs"
                        : "bg-transparent text-[#6b7280] dark:text-[#9ca3af] hover:text-[#111827] dark:hover:text-white"
                    }`}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Visual Effects & Color Filters */}
        <section
          data-odion-block="true"
          style={borderlessBlockStyle}
          className="rounded-[8px] overflow-hidden border-0 outline-none"
        >
          <div className="px-5 py-3.5 flex items-center gap-3">
            <Eye className="w-4 h-4 text-[#0067b8] dark:text-[#4cc2ff] shrink-0" />
            <div className="text-[14px] font-semibold">Visual effects &amp; filters</div>
          </div>

          <div
            style={{ borderTop: `1px solid ${palette.divider}` }}
            className="px-5 py-3.5 flex items-center justify-between gap-4"
          >
            <div>
              <div className="text-[13.5px] font-medium">Grayscale color filter</div>
              <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                Remove color saturation across desktop and windows to reduce visual strain
              </div>
            </div>
            <WinUIToggleSwitch
              checked={odionState.grayscaleFilter}
              onToggle={() => updateOdionState({ grayscaleFilter: !odionState.grayscaleFilter })}
              label="Grayscale color filter"
            />
          </div>

          <div
            style={{ borderTop: `1px solid ${palette.divider}` }}
            className="px-5 py-3.5 flex items-center justify-between gap-4"
          >
            <div>
              <div className="text-[13.5px] font-medium">High contrast mode</div>
              <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                Strengthens borders, focus outlines, and control contrast across Sodium UI
              </div>
            </div>
            <WinUIToggleSwitch
              checked={odionState.highContrast}
              onToggle={() => updateOdionState({ highContrast: !odionState.highContrast })}
              label="High contrast mode"
            />
          </div>

          <div
            style={{ borderTop: `1px solid ${palette.divider}` }}
            className="px-5 py-3.5 flex items-center justify-between gap-4"
          >
            <div>
              <div className="text-[13.5px] font-medium">Transparency effects</div>
              <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                Enable Acrylic &amp; Mica translucency in surfaces, Start, and Dockbar
              </div>
            </div>
            <WinUIToggleSwitch
              checked={settings.spatialGlass !== false}
              onToggle={() => updateSetting("spatialGlass", settings.spatialGlass === false)}
              label="Transparency effects"
            />
          </div>

          <div
            style={{ borderTop: `1px solid ${palette.divider}` }}
            className="px-5 py-3.5 flex items-center justify-between gap-4"
          >
            <div>
              <div className="text-[13.5px] font-medium">Reduce animation effects</div>
              <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                Minimize window transitions, menu motion, and spring animations
              </div>
            </div>
            <WinUIToggleSwitch
              checked={Boolean(settings.reduceAllMotion)}
              onToggle={() => updateSetting("reduceAllMotion", !settings.reduceAllMotion)}
              label="Reduce animation effects"
            />
          </div>
        </section>

        {/* Keyboard & Captions */}
        <section
          data-odion-block="true"
          style={borderlessBlockStyle}
          className="rounded-[8px] overflow-hidden border-0 outline-none"
        >
          <div
            style={{ borderTop: `1px solid ${palette.divider}` }}
            className="px-5 py-3.5 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Keyboard className="w-4 h-4 text-black dark:text-white shrink-0" />
              <div className="min-w-0">
                <div className="text-[13.5px] font-medium">On-screen touch keyboard</div>
                <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                  Show virtual keyboard automatically when focusing text inputs
                </div>
              </div>
            </div>
            <WinUIToggleSwitch
              checked={Boolean(settings.nativeKeyboard)}
              onToggle={() => updateSetting("nativeKeyboard", !settings.nativeKeyboard)}
              label="On-screen touch keyboard"
            />
          </div>

          <div
            style={{ borderTop: `1px solid ${palette.divider}` }}
            className="px-5 py-3.5 flex items-center justify-between gap-4"
          >
            <div>
              <div className="text-[13.5px] font-medium">Sticky Keys</div>
              <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                Press one key at a time for modifier shortcuts (Ctrl, Alt, Shift)
              </div>
            </div>
            <WinUIToggleSwitch
              checked={odionState.stickyKeys}
              onToggle={() => updateOdionState({ stickyKeys: !odionState.stickyKeys })}
              label="Sticky Keys"
            />
          </div>

          <div
            style={{ borderTop: `1px solid ${palette.divider}` }}
            className="px-5 py-3.5 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Subtitles className="w-4 h-4 text-black dark:text-white shrink-0" />
              <div className="min-w-0">
                <div className="text-[13.5px] font-medium">Live captions &amp; mono audio</div>
                <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                  Combine stereo channels and prioritize accessibility audio cues
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <WinUIToggleSwitch
                checked={odionState.monoAudio}
                onToggle={() => updateOdionState({ monoAudio: !odionState.monoAudio })}
                label="Mono audio"
              />
            </div>
          </div>

          <div
            style={{ borderTop: `1px solid ${palette.divider}` }}
            className="px-5 py-3.5 flex items-center justify-between gap-4"
          >
            <div>
              <div className="text-[13.5px] font-medium">Keyboard typing audio cues</div>
              <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                Audible click feedback when typing on the virtual touch keyboard
              </div>
            </div>
            <WinUIToggleSwitch
              checked={Boolean(settings.keyboardSoundEnabled)}
              onToggle={() => updateSetting("keyboardSoundEnabled", !settings.keyboardSoundEnabled)}
              label="Keyboard typing audio cues"
            />
          </div>
        </section>
      </div>
    );
  };

  const renderInsiderProgram = () => {
    const viveFeatures = getViveFeatures();
    const enabledCount = viveFeatures.filter((feat) => Boolean(settings[feat.key])).length;
    const trimmedViveQuery = viveSearchQuery.trim().toLowerCase();
    const compactViveQuery = trimmedViveQuery.replace(/\s+/g, "");
    const filteredViveFeatures = trimmedViveQuery
      ? viveFeatures.filter((feat) => {
          const nameLower = feat.name.toLowerCase();
          const compactName = nameLower.replace(/\s+/g, "");
          const keyLower = String(feat.key).toLowerCase();
          const descLower = feat.description.toLowerCase();
          return (
            feat.id.toLowerCase().includes(trimmedViveQuery) ||
            nameLower.includes(trimmedViveQuery) ||
            compactName.includes(compactViveQuery) ||
            keyLower.includes(compactViveQuery) ||
            descLower.includes(trimmedViveQuery)
          );
        })
      : viveFeatures;

    return (
      <div className="max-w-[780px] space-y-5">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.015em] leading-tight">
            Insider Program
          </h1>
          <p style={{ color: palette.textMuted }} className="text-[12.5px] mt-1">
            Explore pre-release Sodium builds, Canary previews, and Vive experimental features
          </p>
        </div>

        {/* Block Title 1: Introduction */}
        <div className="space-y-2.5">
          <h2 className="text-[15px] font-semibold tracking-[-0.01em] px-0.5">Introduction</h2>

          {/* Block 1: What is Sodium Insider Program */}
          <section
            data-odion-block="true"
            style={borderlessBlockStyle}
            className="rounded-[8px] p-5 space-y-2.5 border-0 outline-none"
          >
            <div className="flex items-center gap-2.5">
              <FlaskConical className="w-4 h-4 text-[#0067b8] dark:text-[#4cc2ff] shrink-0" />
              <h3 className="text-[14px] font-semibold">What is Sodium Insider Program</h3>
            </div>
            <p
              style={{ color: palette.textMuted }}
              className="text-[12.5px] leading-relaxed select-text"
            >
              The Sodium Insider Program is an open testing program that gives users early access to
              pre-release features and builds of Sodium before they become publicly available.
            </p>
            <p
              style={{ color: palette.textMuted }}
              className="text-[12.5px] leading-relaxed select-text"
            >
              By joining the program, users can explore upcoming changes, test experimental
              features, and get an exclusive opportunity to access additional, more experimental and
              occasionally unconventional Sodium builds through Sodium Canary.
            </p>
          </section>

          {/* Block 2: Functional purpose */}
          <section
            data-odion-block="true"
            style={borderlessBlockStyle}
            className="rounded-[8px] p-5 space-y-2.5 border-0 outline-none"
          >
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-[#0067b8] dark:text-[#4cc2ff] shrink-0" />
              <h3 className="text-[14px] font-semibold">Functional purpose</h3>
            </div>
            <p
              style={{ color: palette.textMuted }}
              className="text-[12.5px] leading-relaxed select-text"
            >
              <span className="font-semibold text-[#18181b] dark:text-white">
                Early access to new stuff:
              </span>{" "}
              Get an early look at new Sodium features, user interface updates, and performance
              improvements before their official release.
            </p>
            <p
              style={{ color: palette.textMuted }}
              className="text-[12.5px] leading-relaxed select-text"
            >
              <span className="font-semibold text-[#18181b] dark:text-white">
                Feedback are welcome:
              </span>{" "}
              Share your thoughts and experiences with our early builds. You can also submit bug
              reports, suggest improvements, and vote on ideas to help shape the future of Sodium.
            </p>
          </section>

          {/* Block 3: Have I joined Sodium Insider Program yet? */}
          <section
            data-odion-block="true"
            style={borderlessBlockStyle}
            className="rounded-[8px] p-5 space-y-2 border-0 outline-none"
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <h3 className="text-[14px] font-semibold">
                Have I joined Sodium Insider Program yet?
              </h3>
            </div>
            <p className="text-[12.5px] leading-relaxed font-medium text-emerald-700 dark:text-emerald-300 select-text">
              Great, you have joined Sodium Insider Program and currently running the latest build
              of Sodium!
            </p>
          </section>
        </div>

        {/* Block Title 2: Vive Features */}
        <div className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between gap-3 px-0.5">
            <h2 className="text-[15px] font-semibold tracking-[-0.01em]">Vive Features</h2>
            <span
              style={{ color: palette.textMuted }}
              className="text-[12px] font-medium tabular-nums"
            >
              {enabledCount} of {viveFeatures.length} enabled
            </span>
          </div>

          <div
            data-odion-block="true"
            style={borderlessBlockStyle}
            className="rounded-[8px] px-3.5 py-2 flex items-center gap-2.5 border-0 outline-none"
          >
            <Search
              style={{ color: palette.textMuted }}
              className="w-4 h-4 shrink-0"
              aria-hidden="true"
            />
            <input
              type="text"
              value={viveSearchQuery}
              onChange={(e) => setViveSearchQuery(e.target.value)}
              aria-label="Search Vive Features"
              placeholder="Search Vive features by velocity name or ID..."
              className="flex-1 min-w-0 bg-transparent text-[13px] outline-none placeholder:text-black/45 dark:placeholder:text-white/45"
            />
            {viveSearchQuery && (
              <button
                type="button"
                onClick={() => setViveSearchQuery("")}
                aria-label="Clear Vive Features search"
                className="w-6 h-6 rounded-[4px] flex items-center justify-center hover:bg-black/[0.08] dark:hover:bg-white/[0.12] cursor-pointer border-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <section
            data-odion-block="true"
            style={borderlessBlockStyle}
            className="rounded-[8px] overflow-hidden border-0 outline-none"
          >
            {filteredViveFeatures.length === 0 ? (
              <div
                style={{ color: palette.textMuted }}
                className="px-5 py-8 text-center text-[13px]"
              >
                No Vive features matching &ldquo;{viveSearchQuery.trim()}&rdquo;
              </div>
            ) : (
              filteredViveFeatures.map((feat, idx) => {
                const enabled = Boolean(settings[feat.key]);
                return (
                  <div
                    key={feat.id}
                    style={idx > 0 ? { borderTop: `1px solid ${palette.divider}` } : undefined}
                    className="px-5 py-3.5 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[13.5px] font-medium">{feat.name}</span>
                        <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-[4px] bg-black/[0.06] dark:bg-white/[0.1] text-[#0067b8] dark:text-[#4cc2ff] tabular-nums">
                          {feat.id}
                        </span>
                      </div>
                      <div style={{ color: palette.textMuted }} className="text-[11.5px] mt-0.5">
                        {feat.description}
                      </div>
                    </div>
                    <WinUIToggleSwitch
                      checked={enabled}
                      onToggle={() => {
                        const nextEnabled = !enabled;
                        updateSetting(feat.key, nextEnabled as never);
                        showAppToast(
                          `${nextEnabled ? "Enabled" : "Disabled"} ${feat.name} (${feat.id})`,
                          { appName: "Project Odion" },
                        );
                      }}
                      label={feat.name}
                    />
                  </div>
                );
              })
            )}
          </section>
        </div>
      </div>
    );
  };

  const renderAboutSodium = () => {
    const hardwareCores =
      typeof navigator !== "undefined" && typeof navigator.hardwareConcurrency === "number"
        ? navigator.hardwareConcurrency
        : 8;
    const deviceMemGb =
      typeof navigator !== "undefined" &&
      typeof (navigator as unknown as { deviceMemory?: number }).deviceMemory === "number"
        ? `${(navigator as unknown as { deviceMemory: number }).deviceMemory} GB`
        : "16.0 GB";
    const viewportSpec =
      typeof window !== "undefined"
        ? `${window.innerWidth} × ${window.innerHeight} (${Math.round((window.devicePixelRatio || 1) * 100)}% scale)`
        : "1920 × 1080 (100% scale)";

    const specRows = [
      { label: "Device name", value: odionState.deviceName },
      { label: "Processor", value: `Sodium Virtual x64 CPU (${hardwareCores} logical cores)` },
      { label: "Installed RAM", value: `${deviceMemGb} (usable)` },
      { label: "Display viewport", value: viewportSpec },
      { label: "System type", value: "64-bit operating system, x64-based processor" },
    ];

    const osRows = [
      { label: "Edition", value: SODIUM_EDITION },
      { label: "Version", value: SODIUM_VERSION },
      { label: "Release branch", value: `${SODIUM_BRANCH} (${SODIUM_SDK_VERSION_LABEL})` },
      { label: "OS build", value: SODIUM_BUILD },
      { label: "Experience", value: `${SODIUM_PRODUCT_SHORT} Desktop Shell · Project Odion` },
    ];

    const handleCopySpecs = () => {
      const text = [
        "Device specifications",
        ...specRows.map((r) => `${r.label}: ${r.value}`),
        "",
        "Sodium specifications",
        ...osRows.map((r) => `${r.label}: ${r.value}`),
      ].join("\n");
      navigator.clipboard?.writeText(text).catch(() => {});
      showAppToast("System specifications copied to clipboard", { appName: "Project Odion" });
    };

    return (
      <div className="max-w-[780px] space-y-5">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.015em] leading-tight">
            About Sodium
          </h1>
          <p style={{ color: palette.textMuted }} className="text-[12.5px] mt-1">
            Monitor device health, hardware specifications, and Sodium build diagnostics
          </p>
        </div>

        {/* Device Identity Header Card */}
        <section
          data-odion-block="true"
          style={borderlessBlockStyle}
          className="rounded-[8px] p-5 flex flex-wrap items-center justify-between gap-4 border-0 outline-none"
        >
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-[76px] h-[48px] rounded-[6px] overflow-hidden border border-black/15 dark:border-white/20 shrink-0 bg-[#111827]">
              <img
                src={activeWallpaper.image}
                alt={odionState.deviceName}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="text-[17px] font-semibold leading-tight truncate">
                {odionState.deviceName}
              </div>
              <div style={{ color: palette.textMuted }} className="text-[12.5px] mt-0.5">
                {SODIUM_EDITION} · {SODIUM_SDK_VERSION_LABEL}
              </div>
              <div className="flex items-center gap-1.5 mt-1 text-[11.5px] text-emerald-600 dark:text-emerald-400 font-medium">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>System integrity verified</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setRenamePcDraft(odionState.deviceName);
                setIsRenamePcOpen(true);
              }}
              style={{
                backgroundColor: palette.buttonBg,
                border: "none",
                color: palette.text,
              }}
              className="h-[32px] px-3.5 rounded-[6px] text-[12.5px] font-medium cursor-pointer hover:opacity-90 transition-opacity"
            >
              Rename this PC
            </button>
            <button
              type="button"
              onClick={handleCopySpecs}
              style={{
                backgroundColor: palette.buttonBg,
                border: "none",
                color: palette.text,
              }}
              className="h-[32px] px-3.5 rounded-[6px] text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy</span>
            </button>
          </div>
        </section>

        {/* Device specifications */}
        <section
          data-odion-block="true"
          style={borderlessBlockStyle}
          className="rounded-[8px] overflow-hidden border-0 outline-none"
        >
          <div className="px-5 py-3.5 flex items-center gap-2.5">
            <Cpu className="w-4 h-4 text-[#0067b8] dark:text-[#4cc2ff] shrink-0" />
            <h2 className="text-[14px] font-semibold">Device specifications</h2>
          </div>
          {specRows.map((row) => (
            <div
              key={row.label}
              style={{ borderTop: `1px solid ${palette.divider}` }}
              className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 text-[13px]"
            >
              <span style={{ color: palette.textMuted }} className="shrink-0 sm:w-[190px]">
                {row.label}
              </span>
              <span className="font-medium tabular-nums sm:text-right break-words">
                {row.value}
              </span>
            </div>
          ))}
        </section>

        {/* Sodium specifications */}
        <section
          data-odion-block="true"
          style={borderlessBlockStyle}
          className="rounded-[8px] overflow-hidden border-0 outline-none"
        >
          <div className="px-5 py-3.5 flex items-center gap-2.5">
            <Info className="w-4 h-4 text-[#0067b8] dark:text-[#4cc2ff] shrink-0" />
            <h2 className="text-[14px] font-semibold">Sodium specifications</h2>
          </div>
          {osRows.map((row) => (
            <div
              key={row.label}
              style={{ borderTop: `1px solid ${palette.divider}` }}
              className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 text-[13px]"
            >
              <span style={{ color: palette.textMuted }} className="shrink-0 sm:w-[190px]">
                {row.label}
              </span>
              <span className="font-medium tabular-nums sm:text-right break-words">
                {row.value}
              </span>
            </div>
          ))}
        </section>

        {/* Related actions */}
        <section
          data-odion-block="true"
          style={borderlessBlockStyle}
          className="rounded-[8px] overflow-hidden border-0 outline-none"
        >
          <button
            type="button"
            onClick={() => navigate("/sodver")}
            className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-black/[0.03] dark:hover:bg-white/[0.04] transition-colors cursor-pointer border-none bg-transparent"
          >
            <div>
              <div className="text-[13.5px] font-medium">Open About Sodium dialog (Sodver)</div>
              <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                Launch classic build verification window
              </div>
            </div>
            <ExternalLink className="w-4 h-4 opacity-60 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => navigate("/settings", { appSection: "settings-section-version" })}
            style={{ borderTop: `1px solid ${palette.divider}` }}
            className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-black/[0.03] dark:hover:bg-white/[0.04] transition-colors cursor-pointer border-none bg-transparent"
          >
            <div>
              <div className="text-[13.5px] font-medium">Sodium Update &amp; Insider Flags</div>
              <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                Check for updates, manage Velocity experiments, or open recovery
              </div>
            </div>
            <ChevronRight className="w-4 h-4 opacity-60 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => navigate("/cleanup-recovery")}
            style={{ borderTop: `1px solid ${palette.divider}` }}
            className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-black/[0.03] dark:hover:bg-white/[0.04] transition-colors cursor-pointer border-none bg-transparent"
          >
            <div className="flex items-center gap-3 min-w-0">
              <HardDrive className="w-4 h-4 text-black dark:text-white shrink-0" />
              <div>
                <div className="text-[13.5px] font-medium">Recovery &amp; restore checkpoints</div>
                <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                  Create system restore points or reset desktop state
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 opacity-60 shrink-0" />
          </button>
        </section>
      </div>
    );
  };

  const renderPageContent = () => (
    <div className="w-full max-w-[960px] mx-auto px-5 sm:px-10 py-6 sm:py-8">
      <AnimatePresence mode="wait" initial={false} onExitComplete={scrollContainerToTop}>
        <motion.div
          key={activePage}
          initial={settings.reduceAllMotion ? false : { opacity: 0, y: 44 }}
          animate={{ opacity: 1, y: 0 }}
          exit={
            settings.reduceAllMotion
              ? undefined
              : {
                  opacity: 0,
                  y: -10,
                  transition: { duration: 0.11, ease: [0.4, 0, 1, 1] },
                }
          }
          transition={
            settings.reduceAllMotion ? { duration: 0 } : { duration: 0.32, ease: [0.16, 1, 0.3, 1] }
          }
        >
          {activePage === "home" && renderHome()}
          {activePage === "system" && renderSystem()}
          {activePage === "sounds" && renderSounds()}
          {activePage === "network" && renderNetwork()}
          {activePage === "personalization" && renderPersonalization()}
          {activePage === "apps" && renderApps()}
          {activePage === "accounts" && renderAccounts()}
          {activePage === "datetime" && renderDateTime()}
          {activePage === "mouse-cursors" && renderMouseCursors()}
          {activePage === "accessibility" && renderAccessibility()}
          {activePage === "addons" && isUltimateInstalled && (
            <AddOnCustomizationsPanel variant="odion" />
          )}
          {activePage === "insider-program" && renderInsiderProgram()}
          {activePage === "about-sodium" && renderAboutSodium()}
        </motion.div>
      </AnimatePresence>
    </div>
  );

  const renamePcDialog =
    typeof document !== "undefined"
      ? createPortal(
          <AnimatePresence>
            {isRenamePcOpen && (
              <div className="fixed inset-0 z-[9995] flex items-center justify-center p-4">
                <motion.div
                  variants={modalBackdropVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  onClick={() => setIsRenamePcOpen(false)}
                  className="fixed inset-0 bg-black/45 backdrop-blur-xs"
                />
                <motion.form
                  onSubmit={handleRenamePcSubmit}
                  role="dialog"
                  aria-modal="true"
                  aria-label="Rename your PC"
                  variants={modalDialogVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="fluent-modal-dialog relative w-full max-w-md rounded-[10px] bg-white dark:bg-[#2b2f36] border border-black/10 dark:border-white/12 shadow-2xl overflow-hidden text-[#18181b] dark:text-[#f3f3f3]"
                >
                  <div className="p-5">
                    <div className="flex items-center gap-2.5">
                      <Laptop className="w-5 h-5 text-black dark:text-white" />
                      <h3 className="text-[17px] font-semibold">Rename your PC</h3>
                    </div>
                    <p className="text-[12.5px] text-[#6b7280] dark:text-[#9ca3af] mt-1.5">
                      Current PC name: <strong>{odionState.deviceName}</strong>
                    </p>
                    <input
                      type="text"
                      autoFocus
                      aria-label="New PC name"
                      value={renamePcDraft}
                      onChange={(e) => setRenamePcDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") setIsRenamePcOpen(false);
                      }}
                      className="mt-3 w-full h-[36px] px-3 rounded-[6px] bg-black/[0.04] dark:bg-black/25 border border-black/15 dark:border-white/15 focus:border-[#0067b8] dark:focus:border-[#4cc2ff] outline-none text-[13.5px]"
                      placeholder="Enter a new PC name"
                    />
                  </div>
                  <div className="fluent-modal-footer px-5 py-3.5 bg-black/[0.03] dark:bg-black/20 border-t border-black/[0.08] dark:border-white/[0.08] flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsRenamePcOpen(false)}
                      className="h-[32px] px-4 rounded-[6px] border border-black/15 dark:border-white/15 text-[13px] font-medium cursor-pointer bg-transparent"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="fluent-btn-primary h-[32px] px-4 rounded-[6px] text-[13px] font-semibold cursor-pointer border-none"
                    >
                      Save
                    </button>
                  </div>
                </motion.form>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )
      : null;

  if (isInsideWindowFrame) {
    return (
      <div
        ref={rootRef}
        data-odion-theme={settings.theme}
        className={`${isDark ? "dark" : ""} w-full min-h-full bg-transparent text-[#18181b] dark:text-[#f3f3f3] select-none flex flex-col`}
        style={{
          fontFamily:
            "'Segoe UI Variable Display', 'Segoe UI Variable Text', 'Segoe UI', 'Be Vietnam Pro', system-ui, sans-serif",
        }}
      >
        {titleBarCenterSlotEl && (
          <SettingsTitleBarSearch
            value={titleSearchQuery}
            onChange={(next) => {
              setTitleSearchQuery(next);
              if (activePage === "apps") {
                setAppsSearchQuery(next);
              }
            }}
            placeholder="Find a setting"
            ariaLabel="Search Settings"
            entries={odionSearchEntries}
            portalTarget={titleBarCenterSlotEl}
          />
        )}
        {renderPageContent()}
        {renamePcDialog}
      </div>
    );
  }

  // Standalone / non-Windows mode fallback using the shared WindowAppSidebar
  return (
    <div
      ref={rootRef}
      data-odion-theme={settings.theme}
      className={`${isDark ? "dark" : ""} w-full h-full relative flex flex-col overflow-hidden text-[#18181b] dark:text-[#f3f3f3] select-none`}
      style={{
        backgroundColor: isDark ? "rgba(30, 33, 38, 0.9)" : "#f3f3f3",
        fontFamily:
          "'Segoe UI Variable Display', 'Segoe UI Variable Text', 'Segoe UI', 'Be Vietnam Pro', system-ui, sans-serif",
      }}
    >
      <header
        style={{
          backgroundColor: isDark ? "rgba(30, 33, 38, 0.95)" : "rgba(255, 255, 255, 0.8)",
        }}
        className="relative h-11 px-2.5 border-b border-black/[0.06] dark:border-white/[0.06] backdrop-blur-xl flex items-center justify-between gap-2 shrink-0 z-30"
      >
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsStandaloneSidebarCollapsed((v) => !v)}
            aria-label={isStandaloneSidebarCollapsed ? "Expand navigation" : "Collapse navigation"}
            className="w-8 h-8 rounded-[5px] flex items-center justify-center hover:bg-black/[0.07] dark:hover:bg-white/[0.09] text-current transition-colors cursor-pointer border-none bg-transparent shrink-0"
          >
            <Menu className="w-4 h-4 stroke-[1.75]" />
          </button>
          <Fluent3DProjectOdionIcon className="w-4 h-4 shrink-0" />
          <span className="text-[13px] font-semibold">Project Odion</span>
        </div>

        <div className="flex-1 max-w-[360px] flex justify-center mx-auto">
          <SettingsTitleBarSearch
            value={titleSearchQuery}
            onChange={(next) => {
              setTitleSearchQuery(next);
              if (activePage === "apps") {
                setAppsSearchQuery(next);
              }
            }}
            placeholder="Find a setting"
            ariaLabel="Search Settings"
            entries={odionSearchEntries}
          />
        </div>

        <div className="w-8 sm:w-[110px] shrink-0" aria-hidden="true" />
      </header>

      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        <WindowAppSidebar
          currentRoute="/project-odion"
          routeState={{ appSection: activePage }}
          appTitle="Project Odion"
          navigate={handleStandaloneSidebarNavigate}
          isCollapsed={isStandaloneSidebarCollapsed}
          onToggleCollapse={() => setIsStandaloneSidebarCollapsed((v) => !v)}
        />
        <div
          style={getWindowMainContentSurfaceStyle(settings.theme)}
          className="window-content-area flex-1 min-w-0 h-full overflow-y-auto overflow-x-hidden rounded-tl-[8px]"
        >
          {renderPageContent()}
        </div>
      </div>
      {renamePcDialog}
    </div>
  );
};
