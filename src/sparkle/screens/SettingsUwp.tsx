import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AnimationSettings } from "../components/AnimationSettings";
import { SettingsUwp2Shell } from "./SettingsUwp2Shell";
import { motion } from "motion/react";
import {
  ArrowLeft,
  Camera,
  Check,
  Cpu,
  Gamepad2,
  Globe,
  HardDrive,
  Keyboard,
  MousePointer2,
  Plane,
  Plus,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  User,
  Volume2,
  VolumeX,
  Wifi,
  X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  FONT_SCALE_CONFIG,
  resetGlobalSettingsToDefault,
  resolveDesktopWallpaper,
  resolveLockWallpaper,
  useSettings,
} from "../hooks/useSettings";
import {
  SODIUM_BRANCH,
  SODIUM_BUILD,
  SODIUM_EDITION,
  SODIUM_SDK_VERSION_LABEL,
  SODIUM_VERSION,
} from "../constants/buildInfo";
import {
  DEFAULT_WALLPAPER_ID,
  SPOTLIGHT_COLLECTION_THEME_ID,
  WINDOWS_WALLPAPERS,
  type WallpaperOption,
} from "../constants/wallpapers";
import {
  SPOTLIGHT_INTERVAL_OPTIONS,
  SPOTLIGHT_TARGET_OPTIONS,
  useSpotlightCollection,
  type SpotlightInterval,
  type SpotlightTarget,
} from "../services/spotlightService";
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
import {
  DEFAULT_ODION_BLUETOOTH_CATEGORIES,
  DEFAULT_ODION_SETTINGS,
  PC_SETTINGS_STORAGE_KEY,
  type OdionBluetoothCategory,
  type OdionBluetoothCategoryId,
  type OdionSettingsState,
  loadOdionSettings,
  resolveAccountProfile,
  saveOdionSettings,
} from "../services/odionStorage";
import {
  DEFAULT_WIN8_PERSONALIZE_STATE,
  WIN8_BG_COLORS,
  WIN8_PATTERNS,
  resetWin8TileLayoutStorage,
  setAllTilesLiveMode,
  updateWin8PersonalizeState,
  useWin8PersonalizeState,
} from "../services/win8PersonalizeStore";
import { resetCustomTileColors } from "../components/MetroFlipLaunchOverlay";
import {
  OPEN_DEFAULT_CATEGORIES,
  getOpenDefaultRoute,
  resetOpenDefaults,
  updateOpenDefault,
  useOpenDefaults,
} from "../services/openDefaultsStore";
import { START_APP_ICONS } from "../components/StartAppIcons";
import {
  AddOnCustomizationsPanel,
  type AddOnCustomizerCategory,
} from "../components/AddOnCustomizationsPanel";
import { useIsAddOnInstalled } from "../services/addOnStore";
import { getViveFeatures } from "../utils/viveFeatures";
import { START_OOBE_EVENT } from "../utils/directCommandEngine";
import { showAppToast } from "../utils/toast";

interface SettingsUwpProps {
  navigate: (path: string, state?: unknown) => void;
  routeState?: {
    uwpCategory?: UwpCategoryId | "personalise" | "about-pc-settings";
    uwpSubPage?: string;
    sectionNonce?: number;
  } | null;
  onRestartOobe?: (style?: "metro" | "fluent" | null) => void;
  variant?: "metro" | "windows10";
}

export type UwpCategoryId =
  | "personalization"
  | "devices"
  | "accounts"
  | "search-apps"
  | "privacy"
  | "network"
  | "time-language"
  | "ease-of-access"
  | "addons"
  | "update-recovery";

interface UwpSubPageDef {
  id: string;
  label: string;
}

interface UwpCategoryDef {
  id: UwpCategoryId;
  label: string;
  subPages: UwpSubPageDef[];
}

const UWP_CATEGORIES: UwpCategoryDef[] = [
  {
    id: "personalization",
    label: "Personalization",
    subPages: [
      { id: "lockscreen", label: "Lock screen" },
      { id: "background", label: "Desktop, Dockbar & Color mode" },
      { id: "startscreen", label: "Start Screen & Tiles" },
    ],
  },
  {
    id: "devices",
    label: "PC and devices",
    subPages: [
      { id: "display", label: "Display & Storage" },
      { id: "power-audio", label: "Power and audio" },
      { id: "bluetooth", label: "Bluetooth & devices" },
      { id: "pc-info", label: "PC info" },
    ],
  },
  {
    id: "accounts",
    label: "Accounts",
    subPages: [
      { id: "your-account", label: "Your account" },
      { id: "sign-in", label: "Sign-in options" },
      { id: "other-accounts", label: "Other accounts" },
    ],
  },
  {
    id: "search-apps",
    label: "Search and apps",
    subPages: [
      { id: "apps", label: "Apps and features" },
      { id: "open-defaults", label: "Open defaults" },
      { id: "gaming", label: "Gaming" },
      { id: "search", label: "Search" },
      { id: "optional-features", label: "Optional Features" },
    ],
  },
  {
    id: "privacy",
    label: "Privacy",
    subPages: [
      { id: "general", label: "Privacy & Security" },
      { id: "location", label: "Location" },
      { id: "webcam", label: "Webcam" },
      { id: "microphone", label: "Microphone" },
    ],
  },
  {
    id: "network",
    label: "Network",
    subPages: [
      { id: "connections", label: "Connections" },
      { id: "airplane", label: "Airplane mode" },
    ],
  },
  {
    id: "time-language",
    label: "Time and language",
    subPages: [
      { id: "date-time", label: "Date and time" },
      { id: "region-language", label: "Region and language" },
    ],
  },
  {
    id: "ease-of-access",
    label: "Ease of Access",
    subPages: [
      { id: "vision", label: "Display & Vision" },
      { id: "animations", label: "Animations" },
      { id: "keyboard-mouse", label: "Keyboard & Cursor" },
      { id: "other-options", label: "Other options" },
    ],
  },
  {
    id: "update-recovery",
    label: "Update and recovery",
    subPages: [
      { id: "sodium-update", label: "Sodium Update" },
      { id: "optional-features", label: "Optional Features" },
      { id: "recovery", label: "Recovery" },
      { id: "about-pc-settings", label: "About PC Settings" },
    ],
  },
];

const UWP_ADDONS_CATEGORY: UwpCategoryDef = {
  id: "addons",
  label: "Add-ons",
  subPages: [
    { id: "presets", label: "Linux Presets & Shell" },
    { id: "taskbar", label: "Dockbar" },
    { id: "startMenu", label: "Start Menu" },
    { id: "controlCenter", label: "Control Center" },
    { id: "widgets", label: "Widgets" },
    { id: "contextMenu", label: "Context Menu" },
    { id: "searchMenu", label: "Search Menu" },
    { id: "appIcons", label: "App Icons" },
    { id: "json", label: "Import / Export JSON" },
  ],
};

interface PcBluetoothDeviceItem {
  id: string;
  name: string;
  kind: "Audio" | "Input" | "Phone";
  connected: boolean;
  battery: number;
}

interface PcLegacySyncFields {
  displayScale: string;
  powerMode: "Balanced" | "Best power efficiency" | "Best performance";
  bluetoothDevices: PcBluetoothDeviceItem[];
  wifiEnabled: boolean;
  nearbySharing: boolean;
  taskbarCentered: boolean;
  taskbarAutoHide: boolean;
  transparencyEffects: boolean;
  windowsHelloPin: boolean;
  syncSettings: boolean;
  autoTimeZone: boolean;
  displayLanguage: string;
  gameMode: boolean;
  gameBarCaptures: boolean;
  pcTextScale: number;
  pauseUpdates: boolean;
  tempFilesGb: number;
}

const DEFAULT_PC_LEGACY_SYNC: PcLegacySyncFields = {
  displayScale: "100% (Recommended)",
  powerMode: "Balanced",
  bluetoothDevices: [
    { id: "bt-1", name: "Surface Precision Mouse", kind: "Input", connected: true, battery: 92 },
    { id: "bt-2", name: "WH-1000XM5 Studio", kind: "Audio", connected: true, battery: 78 },
    { id: "bt-3", name: "Mechanical Keychron K2", kind: "Input", connected: false, battery: 64 },
  ],
  wifiEnabled: true,
  nearbySharing: false,
  taskbarCentered: true,
  taskbarAutoHide: false,
  transparencyEffects: true,
  windowsHelloPin: true,
  syncSettings: true,
  autoTimeZone: true,
  displayLanguage: "English (United States)",
  gameMode: true,
  gameBarCaptures: true,
  pcTextScale: 100,
  pauseUpdates: false,
  tempFilesGb: 2.4,
};

function loadPcLegacySync(): PcLegacySyncFields {
  if (typeof window === "undefined") return { ...DEFAULT_PC_LEGACY_SYNC };
  try {
    const raw = localStorage.getItem(PC_SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PcLegacySyncFields>;
      return {
        ...DEFAULT_PC_LEGACY_SYNC,
        ...parsed,
        bluetoothDevices: Array.isArray(parsed.bluetoothDevices)
          ? parsed.bluetoothDevices
          : DEFAULT_PC_LEGACY_SYNC.bluetoothDevices,
      };
    }
  } catch {
    // ignore storage errors
  }
  return { ...DEFAULT_PC_LEGACY_SYNC };
}

function normalizeUwpRouteTarget(
  rawCat?: string | null,
  rawSub?: string | null,
  allowAddons = false,
): { category: UwpCategoryId | null; subPage: string } {
  if (!rawCat) return { category: null, subPage: "" };
  let cat = rawCat;
  let sub = rawSub ?? "";
  if (cat === "personalise") cat = "personalization";
  if (cat === "add-ons") cat = "addons";
  if (cat === "about-pc-settings") {
    cat = "update-recovery";
    sub = "about-pc-settings";
  }
  if (sub === "insider-vive") sub = "optional-features";
  const allCats = allowAddons ? [...UWP_CATEGORIES, UWP_ADDONS_CATEGORY] : UWP_CATEGORIES;
  const def = allCats.find((c) => c.id === cat);
  if (!def) return { category: null, subPage: "" };
  const validSub = sub && def.subPages.some((s) => s.id === sub) ? sub : def.subPages[0].id;
  return { category: def.id, subPage: validSub };
}

const UWP_TIME_ZONE_OPTIONS: { value: string; label: string }[] = [
  { value: "Asia/Ho_Chi_Minh", label: "(UTC+07:00) Bangkok, Hanoi, Jakarta" },
  { value: "Asia/Tokyo", label: "(UTC+09:00) Osaka, Sapporo, Tokyo" },
  { value: "Asia/Singapore", label: "(UTC+08:00) Kuala Lumpur, Singapore" },
  { value: "America/Los_Angeles", label: "(UTC-08:00) Pacific Time (US & Canada)" },
  { value: "America/New_York", label: "(UTC-05:00) Eastern Time (US & Canada)" },
  { value: "Europe/London", label: "(UTC+00:00) Dublin, Edinburgh, Lisbon, London" },
  { value: "Europe/Berlin", label: "(UTC+01:00) Amsterdam, Berlin, Rome, Vienna" },
  { value: "UTC", label: "(UTC+00:00) Coordinated Universal Time" },
];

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

const UWP_PRIVACY_STORAGE_KEY = "sparkle_uwp_privacy_v1";
const UWP_SIGNIN_STORAGE_KEY = "sparkle_uwp_signin_v1";

interface UwpPrivacyState {
  accountInfoAccess: boolean;
  advertisingId: boolean;
  smartScreenFilter: boolean;
  textSuggestions: boolean;
  languageListAccess: boolean;
  locationEnabled: boolean;
  webcamEnabled: boolean;
  microphoneEnabled: boolean;
}

const DEFAULT_PRIVACY_STATE: UwpPrivacyState = {
  accountInfoAccess: true,
  advertisingId: true,
  smartScreenFilter: true,
  textSuggestions: true,
  languageListAccess: true,
  locationEnabled: true,
  webcamEnabled: true,
  microphoneEnabled: true,
};

function loadPrivacyState(): UwpPrivacyState {
  if (typeof window === "undefined") return { ...DEFAULT_PRIVACY_STATE };
  try {
    const raw = localStorage.getItem(UWP_PRIVACY_STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_PRIVACY_STATE, ...(JSON.parse(raw) as Partial<UwpPrivacyState>) };
    }
  } catch {
    // ignore storage errors
  }
  return { ...DEFAULT_PRIVACY_STATE };
}

interface UwpSignInPrefs {
  hasPassword: boolean;
  hasPin: boolean;
  pinHint: string;
  hasPicturePassword: boolean;
  wakePolicy: "Always require" | "After 5 minutes" | "Never";
}

const DEFAULT_SIGNIN_PREFS: UwpSignInPrefs = {
  hasPassword: true,
  hasPin: false,
  pinHint: "",
  hasPicturePassword: false,
  wakePolicy: "Always require",
};

function loadSignInPrefs(): UwpSignInPrefs {
  if (typeof window === "undefined") return { ...DEFAULT_SIGNIN_PREFS };
  try {
    const raw = localStorage.getItem(UWP_SIGNIN_STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_SIGNIN_PREFS, ...(JSON.parse(raw) as Partial<UwpSignInPrefs>) };
    }
  } catch {
    // ignore storage errors
  }
  return { ...DEFAULT_SIGNIN_PREFS };
}

/** Authentic Windows 8.1 Metro Switch: "On"/"Off" label on the left + purple/black rectangular track. */
const MetroSwitch: React.FC<{
  checked: boolean;
  onToggle: () => void;
  label: string;
  description?: string;
}> = ({ checked, onToggle, label, description }) => (
  <div className="space-y-1.5">
    {description && <div className="text-[13.5px] leading-snug text-[#111111]">{description}</div>}
    <div className="flex items-center gap-7">
      <span className="text-[13.5px] font-bold text-[#111111] w-[28px] select-none">
        {checked ? "On" : "Off"}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={onToggle}
        className="relative inline-flex items-center w-[52px] h-[20px] rounded-none border-2 border-[#a6a6a6] hover:border-[#808080] bg-white p-[2px] cursor-pointer transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5b2be0]"
      >
        <span
          aria-hidden="true"
          className={`block w-full h-full rounded-none transition-colors duration-150 ${
            checked ? "bg-[#5b2be0]" : "bg-[#a6a6a6]"
          }`}
        />
        <span
          aria-hidden="true"
          className={`absolute -top-[2px] w-[12px] h-[20px] rounded-none bg-[#111111] transition-all duration-150 ${
            checked ? "left-[38px]" : "left-[-2px]"
          }`}
        />
      </button>
    </div>
  </div>
);

const MetroActionButton: React.FC<{
  onClick?: () => void;
  children: React.ReactNode;
  disabled?: boolean;
  type?: "button" | "submit";
}> = ({ onClick, children, disabled, type = "button" }) => (
  <button
    type={type}
    disabled={disabled}
    onClick={onClick}
    className="px-5 py-1.5 bg-[#cccccc] hover:bg-[#bdbdbd] active:bg-[#a6a6a6] disabled:opacity-50 text-[#111111] text-[13px] font-semibold rounded-none border-0 cursor-pointer transition-colors"
  >
    {children}
  </button>
);

export const SettingsUwp: React.FC<SettingsUwpProps> = ({
  navigate,
  routeState,
  onRestartOobe,
  variant = "metro",
}) => {
  const { settings, updateSetting } = useSettings();

  const launchOobe = useCallback(
    (style?: "metro" | "fluent") => {
      const targetStyle = style ?? (settings.metroOobe ? "metro" : "fluent");
      if (onRestartOobe) {
        onRestartOobe(targetStyle);
      } else {
        try {
          localStorage.removeItem("sparkle_oobe_completed");
        } catch {
          // ignore storage errors
        }
        window.dispatchEvent(new CustomEvent(START_OOBE_EVENT, { detail: { style: targetStyle } }));
      }
    },
    [onRestartOobe, settings.metroOobe],
  );
  const session = useAuthSession();
  const spotlight = useSpotlightCollection();
  const uninstalledAppIds = useUninstalledAppIds();
  const win8Personalize = useWin8PersonalizeState();
  const openDefaults = useOpenDefaults();
  const isUltimateInstalled = useIsAddOnInstalled("addon-ultimate-customization");

  const availableCategories = useMemo(
    () =>
      isUltimateInstalled
        ? [
            ...UWP_CATEGORIES.slice(0, -1),
            UWP_ADDONS_CATEGORY,
            UWP_CATEGORIES[UWP_CATEGORIES.length - 1],
          ]
        : UWP_CATEGORIES,
    [isUltimateInstalled],
  );

  const [activeCategory, setActiveCategory] = useState<UwpCategoryId | null>(
    () =>
      normalizeUwpRouteTarget(routeState?.uwpCategory, routeState?.uwpSubPage, isUltimateInstalled)
        .category,
  );
  const [activeSubPage, setActiveSubPage] = useState<string>(
    () =>
      normalizeUwpRouteTarget(routeState?.uwpCategory, routeState?.uwpSubPage, isUltimateInstalled)
        .subPage,
  );

  useEffect(() => {
    if (routeState?.uwpCategory) {
      const normalized = normalizeUwpRouteTarget(
        routeState.uwpCategory,
        routeState.uwpSubPage,
        isUltimateInstalled,
      );
      setActiveCategory(normalized.category);
      setActiveSubPage(normalized.subPage);
    }
  }, [
    routeState?.uwpCategory,
    routeState?.uwpSubPage,
    routeState?.sectionNonce,
    isUltimateInstalled,
  ]);

  useEffect(() => {
    if (activeCategory === "addons" && !isUltimateInstalled) {
      setActiveCategory(null);
      setActiveSubPage("");
    }
  }, [activeCategory, isUltimateInstalled]);

  const [odionState, setOdionState] = useState<OdionSettingsState>(() => loadOdionSettings());
  const [pcSync, setPcSync] = useState<PcLegacySyncFields>(() => loadPcLegacySync());
  const [btCategories, setBtCategories] = useState<OdionBluetoothCategory[]>(
    () => DEFAULT_ODION_BLUETOOTH_CATEGORIES,
  );
  const [expandedBtCategory, setExpandedBtCategory] = useState<OdionBluetoothCategoryId | null>(
    null,
  );
  const [newBtName, setNewBtName] = useState("");
  const [isAddingBt, setIsAddingBt] = useState(false);
  const [privacyState, setPrivacyState] = useState<UwpPrivacyState>(() => loadPrivacyState());
  const [signInPrefs, setSignInPrefs] = useState<UwpSignInPrefs>(() => loadSignInPrefs());
  const [activeSignInModal, setActiveSignInModal] = useState<
    null | "password" | "picture" | "pin" | "policy"
  >(null);
  const [pinDraft, setPinDraft] = useState("");
  const [passwordDraft, setPasswordDraft] = useState("");
  const [isScanningSecurity, setIsScanningSecurity] = useState(false);
  const [securityScanProgress, setSecurityScanProgress] = useState(0);

  // Search state inside left purple rail
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [appsSearchQuery, setAppsSearchQuery] = useState("");
  const [appsFilter, setAppsFilter] = useState<"all" | "installed" | "uninstalled">("all");
  const [viveSearchQuery, setViveSearchQuery] = useState("");
  const [deviceNameDraft, setDeviceNameDraft] = useState(() => loadOdionSettings().deviceName);
  const [isEditingDeviceName, setIsEditingDeviceName] = useState(false);
  const [lastUpdateCheckedAt, setLastUpdateCheckedAt] = useState<string>("");
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [lastResetAt, setLastResetAt] = useState<string>("");
  const [clockNow, setClockNow] = useState(() => new Date());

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
      if (detail?.source === "settings-uwp") return;
      const loaded = loadOdionSettings();
      setOdionState(loaded);
      setDeviceNameDraft(loaded.deviceName);
      setPcSync(loadPcLegacySync());
    };
    window.addEventListener("sparkle:pc-settings-updated", syncExternal);
    window.addEventListener("storage", syncExternal);
    return () => {
      window.removeEventListener("sparkle:pc-settings-updated", syncExternal);
      window.removeEventListener("storage", syncExternal);
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setClockNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const updateOdionState = useCallback((patch: Partial<OdionSettingsState>) => {
    setOdionState((prev) => {
      const next = { ...prev, ...patch };
      saveOdionSettings(next);
      return next;
    });
  }, []);

  const updatePcSync = useCallback(
    <K extends keyof PcLegacySyncFields>(key: K, val: PcLegacySyncFields[K]) => {
      setPcSync((prev) => {
        const next = { ...prev, [key]: val };
        try {
          const rawPc = localStorage.getItem(PC_SETTINGS_STORAGE_KEY);
          const parsed = rawPc ? (JSON.parse(rawPc) as Record<string, unknown>) : {};
          localStorage.setItem(PC_SETTINGS_STORAGE_KEY, JSON.stringify({ ...parsed, [key]: val }));
          window.dispatchEvent(
            new CustomEvent("sparkle:pc-settings-updated", { detail: { source: "settings-uwp" } }),
          );
        } catch {
          // ignore storage errors
        }
        return next;
      });
    },
    [],
  );

  const updatePrivacy = useCallback((key: keyof UwpPrivacyState) => {
    setPrivacyState((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(UWP_PRIVACY_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const saveSignInPrefs = useCallback((patch: Partial<UwpSignInPrefs>) => {
    setSignInPrefs((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(UWP_SIGNIN_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const openCategory = useCallback(
    (catId: UwpCategoryId | "personalise" | "about-pc-settings", subPageId?: string) => {
      const normalized = normalizeUwpRouteTarget(catId, subPageId, isUltimateInstalled);
      if (!normalized.category) return;
      setActiveCategory(normalized.category);
      setActiveSubPage(normalized.subPage);
      setIsSearchOpen(false);
      setSearchQuery("");
    },
    [isUltimateInstalled],
  );

  const activeCategoryDef = useMemo(
    () => availableCategories.find((c) => c.id === activeCategory) ?? null,
    [availableCategories, activeCategory],
  );

  const activeWallpaper = resolveDesktopWallpaper(settings);
  const lockWallpaper = resolveLockWallpaper(settings);
  const osAppCatalog = useMemo(
    () => getOsAppCatalog({ includeDevOnly: Boolean(settings.developerMode) }),
    [settings.developerMode],
  );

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
        new CustomEvent("sparkle:pc-settings-updated", { detail: { source: "settings-uwp" } }),
      );
    } catch {
      // ignore storage errors
    }
    if (theme.id === SPOTLIGHT_COLLECTION_THEME_ID) {
      void spotlight.ensureLoaded(false);
    } else if (theme.mode !== settings.theme) {
      updateSetting("theme", theme.mode);
    }
    showAppToast(`Applied ${theme.label}`, { appName: "Settings (UWP)" });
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
              { appName: "Settings (UWP)" },
            );
            return { ...item, connected: nextConnected };
          }),
        };
      }),
    );
  };

  const searchItems = useMemo(() => {
    const base: Array<{
      id: string;
      label: string;
      categoryLabel: string;
      keywords: string;
      onSelect: () => void;
    }> = [
      {
        id: "uwp-s-lockscreen",
        label: "Lock screen, Wallpaper & Spotlight Collection",
        categoryLabel: "Personalization",
        keywords: "lock screen wallpaper spotlight background theme rotation interval",
        onSelect: () => openCategory("personalization", "lockscreen"),
      },
      {
        id: "uwp-s-color",
        label: "Desktop theme, Dockbar & Color mode",
        categoryLabel: "Personalization",
        keywords: "light dark color mode spatial glass transparency mica dockbar alignment scale",
        onSelect: () => openCategory("personalization", "background"),
      },
      {
        id: "uwp-s-start",
        label: "Start Screen & Live Tiles",
        categoryLabel: "Personalization",
        keywords: "start screen live tiles colored tiles background pattern",
        onSelect: () => openCategory("personalization", "startscreen"),
      },
      {
        id: "uwp-s-display",
        label: "Display brightness, Scale & Storage",
        categoryLabel: "PC and devices",
        keywords: "brightness screen display scale storage disk temp files night light",
        onSelect: () => openCategory("devices", "display"),
      },
      {
        id: "uwp-s-audio",
        label: "Sound volume, Power mode & Energy saver",
        categoryLabel: "PC and devices",
        keywords: "sound volume mute battery energy saver power mode performance",
        onSelect: () => openCategory("devices", "power-audio"),
      },
      {
        id: "uwp-s-bluetooth",
        label: "Bluetooth & peripherals",
        categoryLabel: "PC and devices",
        keywords: "bluetooth printers mouse keyboard camera mobile add device",
        onSelect: () => openCategory("devices", "bluetooth"),
      },
      {
        id: "uwp-s-pcinfo",
        label: "PC info & Rename PC",
        categoryLabel: "PC and devices",
        keywords: "pc info device name cpu ram version build about sodium",
        onSelect: () => openCategory("devices", "pc-info"),
      },
      {
        id: "uwp-s-account",
        label: "Your account, Picture & Sodium Hello PIN",
        categoryLabel: "Accounts",
        keywords: "account name email avatar picture sync hello pin",
        onSelect: () => openCategory("accounts", "your-account"),
      },
      {
        id: "uwp-s-signin",
        label: "Sign-in options (Password, PIN, Picture)",
        categoryLabel: "Accounts",
        keywords: "password pin picture password policy sign in",
        onSelect: () => openCategory("accounts", "sign-in"),
      },
      {
        id: "uwp-s-apps",
        label: "Apps and features",
        categoryLabel: "Search and apps",
        keywords: "apps uninstall reinstall features store",
        onSelect: () => openCategory("search-apps", "apps"),
      },
      {
        id: "uwp-s-open-defaults",
        label: "Open defaults",
        categoryLabel: "Search and apps",
        keywords:
          "open defaults settings winui uwp legacy start menu start screen oobe metro fluent default app",
        onSelect: () => openCategory("search-apps", "open-defaults"),
      },
      {
        id: "uwp-s-gaming",
        label: "Gaming (Game Mode & Captures)",
        categoryLabel: "Search and apps",
        keywords: "gaming game mode game bar captures screenshots",
        onSelect: () => openCategory("search-apps", "gaming"),
      },
      {
        id: "uwp-s-search",
        label: "Search settings",
        categoryLabel: "Search and apps",
        keywords: "search categories news tv channel number",
        onSelect: () => openCategory("search-apps", "search"),
      },
      {
        id: "uwp-s-optional-search",
        label: "Optional Features (Search and apps)",
        categoryLabel: "Search and apps",
        keywords: "optional features insider canary vive velocity flags metro oobe",
        onSelect: () => openCategory("search-apps", "optional-features"),
      },
      {
        id: "uwp-s-privacy",
        label: "Privacy & Sodium Security Quick Scan",
        categoryLabel: "Privacy",
        keywords:
          "privacy security scan antivirus general advertising smartscreen location webcam microphone",
        onSelect: () => openCategory("privacy", "general"),
      },
      {
        id: "uwp-s-network",
        label: "Wi-Fi, Nearby Sharing, Hotspot & Airplane mode",
        categoryLabel: "Network",
        keywords: "network wifi hotspot nearby sharing airplane metered connection",
        onSelect: () => openCategory("network", "connections"),
      },
      {
        id: "uwp-s-datetime",
        label: "Date, time, Time zone & Language",
        categoryLabel: "Time and language",
        keywords: "date time clock timezone display language english vietnamese sync",
        onSelect: () => openCategory("time-language", "date-time"),
      },
      {
        id: "uwp-s-ease",
        label: "Text size, High contrast & Keyboard",
        categoryLabel: "Ease of Access",
        keywords: "ease of access accessibility contrast grayscale cursor keyboard sticky keys",
        onSelect: () => openCategory("ease-of-access", "vision"),
      },
      {
        id: "uwp-s-optional-update",
        label: "Optional Features (Update and recovery)",
        categoryLabel: "Update and recovery",
        keywords: "optional features insider canary vive velocity features flags update recovery",
        onSelect: () => openCategory("update-recovery", "optional-features"),
      },
      {
        id: "uwp-s-recovery-reset",
        label: "Recover & Reset Sodium to defaults",
        categoryLabel: "Update and recovery",
        keywords: "recover reset factory defaults restore sodium pc settings",
        onSelect: () => openCategory("update-recovery", "recovery"),
      },
      {
        id: "uwp-s-launch-oobe",
        label: "Launch Out-of-Box Experience (OOBE)",
        categoryLabel: "Update and recovery",
        keywords: "launch out of box experience oobe setup wizard metro fluent recovery",
        onSelect: () => openCategory("update-recovery", "recovery"),
      },
      {
        id: "uwp-s-about-pc-settings",
        label: "About PC Settings",
        categoryLabel: "Update and recovery",
        keywords: "about pc settings version uwp build update recovery",
        onSelect: () => openCategory("update-recovery", "about-pc-settings"),
      },
      ...(isUltimateInstalled
        ? [
            {
              id: "uwp-s-addons",
              label: "Add-ons — Ultimate Customization Tool",
              categoryLabel: "Add-ons",
              keywords:
                "addons add-ons ultimate customization linux dockbar start menu control center widgets context menu search icons",
              onSelect: () => openCategory("addons", "presets"),
            },
          ]
        : []),
    ];
    return base;
  }, [openCategory, isUltimateInstalled]);

  const filteredSearchItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return searchItems;
    return searchItems.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q),
    );
  }, [searchItems, searchQuery]);

  const renderOptionalFeaturesContent = () => {
    const viveFeatures = getViveFeatures();
    const q = viveSearchQuery.trim().toLowerCase();
    const compactQ = q.replace(/\s+/g, "");
    const filtered = q
      ? viveFeatures.filter((f) => {
          const nameLower = f.name.toLowerCase();
          return (
            f.id.toLowerCase().includes(q) ||
            nameLower.includes(q) ||
            nameLower.replace(/\s+/g, "").includes(compactQ) ||
            String(f.key).toLowerCase().includes(compactQ) ||
            f.description.toLowerCase().includes(q)
          );
        })
      : viveFeatures;

    return (
      <div className="max-w-[700px] space-y-5">
        <h2 className="text-[26px] font-light text-[#5b2be0]">Optional Features</h2>
        <p className="text-[13.5px] text-[#333333]">
          You are enrolled in the Sodium Insider Program. Manage optional components and Vive
          experimental features by name or 8-digit velocity ID below.
        </p>

        <div className="flex items-center gap-2 border border-[#767676] px-2.5 h-9 bg-transparent rounded-none">
          <Search className="w-4 h-4 text-[#555555] shrink-0" />
          <input
            id="uwp-optional-features-search"
            type="text"
            value={viveSearchQuery}
            onChange={(e) => setViveSearchQuery(e.target.value)}
            aria-label="Search Optional Vive Features in Settings UWP"
            placeholder="Search optional features by velocity name or ID..."
            className="flex-1 min-w-0 bg-transparent text-[#111111] placeholder:text-[#666666] text-[13px] outline-none border-0 rounded-none"
          />
          {viveSearchQuery && (
            <button
              type="button"
              onClick={() => setViveSearchQuery("")}
              className="p-1 hover:bg-black/10 cursor-pointer border-0 bg-transparent"
              aria-label="Clear Vive search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="divide-y divide-black/10 border border-black/15">
          {filtered.map((feat) => {
            const checked = Boolean(settings[feat.key]);
            return (
              <div key={feat.id} className="p-4 flex items-center justify-between gap-4 bg-white">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[14px] font-semibold">{feat.name}</span>
                    <span className="font-mono text-[11.5px] text-[#5b2be0] bg-[#5b2be0]/10 px-1.5 py-0.5 tabular-nums">
                      {feat.id}
                    </span>
                  </div>
                  <div className="text-[12.5px] text-[#555555] mt-0.5">{feat.description}</div>
                </div>
                <MetroSwitch
                  checked={checked}
                  onToggle={() => updateSetting(feat.key, !checked as never)}
                  label={feat.name}
                />
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderRightContent = () => {
    // Root view: Personalization collage matching Screenshot 1 (image_305083b1.png)
    if (!activeCategory) {
      return (
        <div className="max-w-[680px] space-y-6">
          <h2 className="text-[28px] font-light text-[#5b2be0] tracking-[-0.01em] leading-tight">
            Personalization
          </h2>

          <div className="space-y-2.5">
            {/* Large Lock Screen Preview Tile */}
            <button
              type="button"
              onClick={() => openCategory("personalization", "lockscreen")}
              className="group relative w-full h-[210px] sm:h-[240px] overflow-hidden text-left cursor-pointer border-0 bg-[#1a1a1a] block"
            >
              <img
                src={lockWallpaper.image}
                alt="Lock screen preview"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
              <span className="absolute left-3.5 bottom-2.5 text-[14px] font-normal text-white drop-shadow">
                Lock screen
              </span>
            </button>

            {/* Bottom 2-column row: Account picture + Picture password */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <button
                type="button"
                onClick={() => openCategory("accounts", "your-account")}
                className="sm:col-span-5 relative h-[180px] bg-[#555555] hover:bg-[#4b4b4b] transition-colors overflow-hidden text-left cursor-pointer border-0"
              >
                {resolvedProfile.avatarUrl ? (
                  <img
                    src={resolvedProfile.avatarUrl}
                    alt={resolvedProfile.displayName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-end justify-center bg-[#555555]">
                    <svg viewBox="0 0 120 120" className="w-[140px] h-[140px]" aria-hidden="true">
                      <circle cx="60" cy="40" r="24" fill="#d9d9d9" />
                      <path d="M18 120 C18 84 102 84 102 120 Z" fill="#d9d9d9" />
                    </svg>
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/55 to-transparent" />
                <span className="absolute left-3 bottom-2.5 text-[14px] font-normal text-white drop-shadow">
                  Account picture
                </span>
              </button>

              <button
                type="button"
                onClick={() => openCategory("accounts", "sign-in")}
                className="sm:col-span-7 relative h-[180px] overflow-hidden text-left cursor-pointer border-0 group"
              >
                <img
                  src={activeWallpaper.image}
                  alt="Picture password"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent" />
                <span className="absolute left-3.5 bottom-2.5 text-[14px] font-normal text-white drop-shadow">
                  Picture password
                </span>
              </button>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={() => openCategory("personalization", "background")}
              className="text-[14px] text-[#5b2be0] hover:underline cursor-pointer bg-transparent border-0 p-0"
            >
              View recently used settings
            </button>
            <button
              type="button"
              onClick={() => openCategory("update-recovery", "optional-features")}
              className="text-[14px] text-[#5b2be0] hover:underline cursor-pointer bg-transparent border-0 p-0"
            >
              Optional Features
            </button>
            <button
              type="button"
              onClick={() => navigate("/project-odion")}
              className="text-[14px] text-[#5b2be0] hover:underline cursor-pointer bg-transparent border-0 p-0"
            >
              Open Project Odion
            </button>
          </div>
        </div>
      );
    }

    if (activeCategory === "addons" && isUltimateInstalled) {
      const validTab: AddOnCustomizerCategory = (
        [
          "presets",
          "taskbar",
          "startMenu",
          "controlCenter",
          "widgets",
          "contextMenu",
          "searchMenu",
          "appIcons",
          "json",
        ] as const
      ).includes(activeSubPage as AddOnCustomizerCategory)
        ? (activeSubPage as AddOnCustomizerCategory)
        : "presets";
      return <AddOnCustomizationsPanel variant="uwp" initialCategory={validTab} />;
    }

    if (activeCategory === "personalization") {
      if (activeSubPage === "lockscreen") {
        const isSpotlightActive =
          (settings.windowsWallpaper || DEFAULT_WALLPAPER_ID) === SPOTLIGHT_COLLECTION_THEME_ID;
        return (
          <div className="max-w-[700px] space-y-6">
            <h2 className="text-[26px] font-light text-[#5b2be0]">Lock screen &amp; Wallpaper</h2>

            <div className="space-y-2">
              <div className="text-[13.5px] font-semibold text-[#111111]">
                Current preview: {lockWallpaper.label}
              </div>
              <div className="w-full max-w-[460px] h-[220px] overflow-hidden border border-black/15 bg-black">
                <img
                  src={lockWallpaper.image}
                  alt={lockWallpaper.label}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="text-[18px] font-light text-[#5b2be0]">Select a theme to apply</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {WINDOWS_WALLPAPERS.map((wp) => {
                  const isSelected = (settings.windowsWallpaper || DEFAULT_WALLPAPER_ID) === wp.id;
                  const thumbSrc = wp.isSpotlight
                    ? spotlight.currentPhoto.thumbnailUrl || spotlight.currentPhoto.imageUrl
                    : wp.image;
                  return (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() => handleSelectWallpaper(wp)}
                      className={`relative h-[92px] overflow-hidden text-left cursor-pointer border-2 transition-all ${
                        isSelected
                          ? "border-[#5b2be0]"
                          : "border-transparent hover:border-[#5b2be0]/50"
                      }`}
                    >
                      <img src={thumbSrc} alt={wp.label} className="w-full h-full object-cover" />
                      {wp.isSpotlight && (
                        <span className="absolute left-1.5 top-1.5 px-1.5 py-0.5 bg-black/65 text-white text-[10px] font-semibold inline-flex items-center gap-1">
                          <Sparkles className="w-2.5 h-2.5 text-[#a78bfa]" />
                          Spotlight
                        </span>
                      )}
                      <div className="absolute inset-x-0 bottom-0 px-2 py-1 bg-black/60 text-white text-[11px] flex items-center justify-between">
                        <span className="truncate">{wp.label}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-4 border border-black/15 bg-[#f7f7f7] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[16px] font-light text-[#5b2be0]">
                    Spotlight Collection {isSpotlightActive ? "(Active)" : ""}
                  </div>
                  <div className="text-[12px] text-[#555555]">
                    {spotlight.currentPhoto.title} · Photo {spotlight.currentIndex + 1} of{" "}
                    {spotlight.photos.length}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {!isSpotlightActive && (
                    <MetroActionButton
                      onClick={() => {
                        const sp = WINDOWS_WALLPAPERS.find((w) => w.isSpotlight);
                        if (sp) handleSelectWallpaper(sp);
                      }}
                    >
                      Use Spotlight Collection
                    </MetroActionButton>
                  )}
                  <MetroActionButton
                    onClick={() => {
                      const next = spotlight.rotateNext();
                      showAppToast(`Switched Spotlight photo: ${next.title}`, {
                        appName: "Settings (UWP)",
                      });
                    }}
                  >
                    Next photo
                  </MetroActionButton>
                  <MetroActionButton
                    disabled={spotlight.isFetching}
                    onClick={() => void spotlight.ensureLoaded(true)}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${spotlight.isFetching ? "animate-spin" : ""}`}
                      />
                      Refresh
                    </span>
                  </MetroActionButton>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1 text-[13px]">
                  <span className="font-semibold">Change picture every</span>
                  <select
                    aria-label="Spotlight change interval"
                    value={settings.spotlightInterval || "1m"}
                    onChange={(e) =>
                      updateSetting("spotlightInterval", e.target.value as SpotlightInterval)
                    }
                    className="w-full h-8 px-2.5 border border-[#767676] bg-white text-[#111111] text-[13px]"
                  >
                    {SPOTLIGHT_INTERVAL_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1 text-[13px]">
                  <span className="font-semibold">Apply Spotlight to</span>
                  <select
                    aria-label="Spotlight wallpaper target"
                    value={settings.spotlightTarget || "both"}
                    onChange={(e) =>
                      updateSetting("spotlightTarget", e.target.value as SpotlightTarget)
                    }
                    className="w-full h-8 px-2.5 border border-[#767676] bg-white text-[#111111] text-[13px]"
                  >
                    {SPOTLIGHT_TARGET_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {spotlight.photos.length > 1 && (
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {spotlight.photos.slice(0, 6).map((photo) => {
                    const selected = spotlight.currentPhoto.id === photo.id;
                    return (
                      <button
                        key={photo.id}
                        type="button"
                        title={photo.title}
                        onClick={() => {
                          if (!isSpotlightActive) {
                            const sp = WINDOWS_WALLPAPERS.find((w) => w.isSpotlight);
                            if (sp) handleSelectWallpaper(sp);
                          }
                          spotlight.selectPhoto(photo.id);
                        }}
                        className={`aspect-[16/10] overflow-hidden border-2 cursor-pointer ${
                          selected ? "border-[#5b2be0]" : "border-transparent"
                        }`}
                      >
                        <img
                          src={photo.thumbnailUrl || photo.imageUrl}
                          alt={photo.title}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      }

      if (activeSubPage === "background") {
        return (
          <div className="max-w-[680px] space-y-6">
            <h2 className="text-[26px] font-light text-[#5b2be0]">
              Desktop, Dockbar &amp; Color mode
            </h2>

            <div className="space-y-2.5">
              <div className="text-[18px] font-light text-[#5b2be0]">Choose your mode</div>
              <div className="flex items-center gap-2.5">
                <MetroActionButton
                  onClick={() => {
                    updateSetting("theme", "light");
                    showAppToast("Switched to Light theme", { appName: "Settings (UWP)" });
                  }}
                >
                  Light {settings.theme === "light" ? "(Active)" : ""}
                </MetroActionButton>
                <MetroActionButton
                  onClick={() => {
                    updateSetting("theme", "dark");
                    showAppToast("Switched to Dark theme", { appName: "Settings (UWP)" });
                  }}
                >
                  Dark {settings.theme === "dark" ? "(Active)" : ""}
                </MetroActionButton>
              </div>
            </div>

            <MetroSwitch
              checked={pcSync.transparencyEffects}
              onToggle={() => updatePcSync("transparencyEffects", !pcSync.transparencyEffects)}
              label="Transparency & Mica effects"
              description="Sodium and surfaces appear translucent with desktop wallpaper"
            />

            <MetroSwitch
              checked={Boolean(settings.superDarkMode)}
              onToggle={() => updateSetting("superDarkMode", !settings.superDarkMode)}
              label="Super Dark Mode"
              description="Use pure black OLED surfaces when Dark theme is active"
            />

            <MetroSwitch
              checked={settings.spatialGlass !== false}
              onToggle={() => updateSetting("spatialGlass", settings.spatialGlass === false)}
              label="Spatial Glass effects"
              description="Enable translucent Acrylic & Mica glass outlines across Sodium OS"
            />

            <div className="space-y-3 pt-1">
              <label className="block space-y-1 text-[13px]">
                <span className="font-semibold">
                  Glass opacity: {settings.spatialGlassOpacity}%
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={settings.spatialGlassOpacity}
                  onChange={(e) => updateSetting("spatialGlassOpacity", Number(e.target.value))}
                  className="w-full max-w-[340px] accent-[#5b2be0]"
                />
              </label>
              <label className="block space-y-1 text-[13px]">
                <span className="font-semibold">Glass blur: {settings.spatialGlassBlur}%</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={settings.spatialGlassBlur}
                  onChange={(e) => updateSetting("spatialGlassBlur", Number(e.target.value))}
                  className="w-full max-w-[340px] accent-[#5b2be0]"
                />
              </label>
            </div>

            <div className="pt-2 border-t border-black/10 space-y-5">
              <div className="text-[18px] font-light text-[#5b2be0]">Dockbar &amp; Shell Scale</div>

              <MetroSwitch
                checked={pcSync.taskbarCentered}
                onToggle={() => updatePcSync("taskbarCentered", !pcSync.taskbarCentered)}
                label="Center dockbar icons"
                description="Sodium 27 centered dockbar alignment"
              />

              <MetroSwitch
                checked={pcSync.taskbarAutoHide}
                onToggle={() => updatePcSync("taskbarAutoHide", !pcSync.taskbarAutoHide)}
                label="Auto-hide dockbar"
                description="Automatically collapse the dockbar when inactive"
              />

              <MetroSwitch
                checked={Boolean(settings.splitTaskbar)}
                onToggle={() => updateSetting("splitTaskbar", !settings.splitTaskbar)}
                label="Split dockbar"
                description="Separate floating dockbar into Weather, App icons, and Tray icons"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1 text-[13px]">
                  <span className="font-semibold">Global interface scale</span>
                  <select
                    aria-label="Global interface scale"
                    value={settings.windowsUiScale || "default"}
                    onChange={(e) => updateSetting("windowsUiScale", e.target.value as never)}
                    className="w-full h-8 px-2.5 border border-[#767676] bg-white text-[13px]"
                  >
                    <option value="small">Small</option>
                    <option value="default">Default</option>
                    <option value="large">Large</option>
                  </select>
                </label>

                <label className="block space-y-1 text-[13px]">
                  <span className="font-semibold">Dockbar size</span>
                  <select
                    aria-label="Dockbar size"
                    value={settings.taskbarScale || "default"}
                    onChange={(e) => updateSetting("taskbarScale", e.target.value as never)}
                    className="w-full h-8 px-2.5 border border-[#767676] bg-white text-[13px]"
                  >
                    <option value="small">Small</option>
                    <option value="default">Default</option>
                    <option value="large">Large</option>
                  </select>
                </label>

                <label className="block space-y-1 text-[13px]">
                  <span className="font-semibold">Dockbar alignment</span>
                  <select
                    aria-label="Dockbar alignment"
                    value={settings.taskbarAlignment || "center"}
                    onChange={(e) => updateSetting("taskbarAlignment", e.target.value as never)}
                    className="w-full h-8 px-2.5 border border-[#767676] bg-white text-[13px]"
                  >
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                  </select>
                </label>

                <label className="block space-y-1 text-[13px]">
                  <span className="font-semibold">Dockbar location</span>
                  <select
                    aria-label="Dockbar location"
                    value={settings.taskbarLocation || "bottom"}
                    onChange={(e) => updateSetting("taskbarLocation", e.target.value as never)}
                    className="w-full h-8 px-2.5 border border-[#767676] bg-white text-[13px]"
                  >
                    <option value="bottom">Bottom</option>
                    <option value="top">Top</option>
                    <option value="left">Left</option>
                    <option value="right">Right</option>
                  </select>
                </label>
              </div>
            </div>
          </div>
        );
      }

      return (
        <div className="max-w-[660px] space-y-6">
          <h2 className="text-[26px] font-light text-[#5b2be0]">Start Screen &amp; Tiles</h2>

          <MetroSwitch
            checked={Boolean(settings.startScreen)}
            onToggle={() => updateSetting("startScreen", !settings.startScreen)}
            label="Full-screen Metro Start Screen"
            description="Replace the floating Start menu with the full-screen Windows 8 Start Screen"
          />

          <MetroSwitch
            checked={Boolean(settings.coloredTiles)}
            onToggle={() => updateSetting("coloredTiles", !settings.coloredTiles)}
            label="Colored Metro tiles"
            description="Render vibrant colored tile blocks on Start"
          />

          <MetroSwitch
            checked={win8Personalize.useDesktopWallpaper}
            onToggle={() =>
              updateWin8PersonalizeState({
                useDesktopWallpaper: !win8Personalize.useDesktopWallpaper,
              })
            }
            label="Show desktop background on Start"
            description="Show my desktop wallpaper behind the Start Screen tiles"
          />

          <MetroSwitch
            checked={win8Personalize.appsOpenFullscreen}
            onToggle={() =>
              updateWin8PersonalizeState({
                appsOpenFullscreen: !win8Personalize.appsOpenFullscreen,
              })
            }
            label="Open Start apps full screen"
            description="Launch apps from the Metro Start Screen in full-screen view"
          />

          <div className="space-y-2">
            <div className="text-[18px] font-light text-[#5b2be0]">Start background color</div>
            <div className="flex flex-wrap gap-2">
              {WIN8_BG_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  title={c.label}
                  aria-label={c.label}
                  onClick={() => updateWin8PersonalizeState({ backgroundColor: c.hex })}
                  style={{ backgroundColor: c.hex }}
                  className={`w-8 h-8 cursor-pointer border-2 ${
                    win8Personalize.backgroundColor === c.hex
                      ? "border-[#111111] scale-105"
                      : "border-black/20"
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-[18px] font-light text-[#5b2be0]">Start pattern</div>
            <div className="flex flex-wrap gap-2">
              {WIN8_PATTERNS.map((pat) => (
                <MetroActionButton
                  key={pat.id}
                  onClick={() => updateWin8PersonalizeState({ pattern: pat.id })}
                >
                  {pat.label} {win8Personalize.pattern === pat.id ? "✓" : ""}
                </MetroActionButton>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <MetroActionButton
              onClick={() => {
                setAllTilesLiveMode(true);
                showAppToast("Enabled Live Tiles for all apps", { appName: "Settings (UWP)" });
              }}
            >
              Enable all Live Tiles
            </MetroActionButton>
            <MetroActionButton
              onClick={() => {
                resetWin8TileLayoutStorage();
                showAppToast("Reset Start tile layout", { appName: "Settings (UWP)" });
              }}
            >
              Reset tile layout
            </MetroActionButton>
          </div>
        </div>
      );
    }

    if (activeCategory === "devices") {
      if (activeSubPage === "display") {
        return (
          <div className="max-w-[660px] space-y-6">
            <h2 className="text-[26px] font-light text-[#5b2be0]">Display &amp; Storage</h2>
            <div className="space-y-2">
              <div className="text-[14px] font-semibold">
                Adjust screen brightness ({odionState.brightness}%)
              </div>
              <input
                type="range"
                aria-label="Display brightness"
                min={20}
                max={100}
                value={odionState.brightness}
                onChange={(e) => updateOdionState({ brightness: Number(e.target.value) })}
                className="w-full max-w-[360px] accent-[#5b2be0]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[13.5px] font-semibold">
                Scale &amp; layout (Display scale)
              </label>
              <select
                aria-label="Display scale"
                value={pcSync.displayScale}
                onChange={(e) => updatePcSync("displayScale", e.target.value)}
                className="h-8 px-2.5 border border-[#767676] bg-white text-[13px] min-w-[230px]"
              >
                <option>100% (Recommended)</option>
                <option>125%</option>
                <option>150%</option>
              </select>
            </div>

            <MetroSwitch
              checked={odionState.nightLight}
              onToggle={() => updateOdionState({ nightLight: !odionState.nightLight })}
              label="Night light"
              description="Use warmer colors to help block blue light at night"
            />

            <div className="p-4 border border-black/15 bg-[#f7f7f7] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <HardDrive className="w-4 h-4 text-[#5b2be0]" />
                  <div>
                    <div className="text-[13.5px] font-semibold">
                      Local Disk (C:) — 256 GB NVMe SSD
                    </div>
                    <div className="text-[12px] text-[#555555]">
                      {(98.4 + pcSync.tempFilesGb).toFixed(1)} GB used ·{" "}
                      {(157.6 - pcSync.tempFilesGb).toFixed(1)} GB free (Temp files:{" "}
                      {pcSync.tempFilesGb.toFixed(1)} GB)
                    </div>
                  </div>
                </div>
                <MetroActionButton
                  disabled={pcSync.tempFilesGb <= 0.1}
                  onClick={() => {
                    updatePcSync("tempFilesGb", 0.1);
                    showAppToast("Cleaned temporary files", { appName: "Settings (UWP)" });
                  }}
                >
                  Clean temporary files
                </MetroActionButton>
              </div>
              <div className="h-2.5 bg-black/10 overflow-hidden">
                <div
                  className="h-full bg-[#5b2be0] transition-all"
                  style={{
                    width: `${Math.min(95, ((98.4 + pcSync.tempFilesGb) / 256) * 100)}%`,
                  }}
                />
              </div>
            </div>
          </div>
        );
      }

      if (activeSubPage === "power-audio") {
        return (
          <div className="max-w-[660px] space-y-6">
            <h2 className="text-[26px] font-light text-[#5b2be0]">Power and audio</h2>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-[14px] font-semibold">
                {odionState.soundMuted ? (
                  <VolumeX className="w-4 h-4 text-[#5b2be0]" />
                ) : (
                  <Volume2 className="w-4 h-4 text-[#5b2be0]" />
                )}
                <span>
                  Master volume ({odionState.soundMuted ? "Muted" : `${odionState.soundVolume}%`})
                </span>
              </div>
              <input
                type="range"
                aria-label="Master volume"
                min={0}
                max={100}
                value={odionState.soundMuted ? 0 : odionState.soundVolume}
                onChange={(e) =>
                  updateOdionState({ soundVolume: Number(e.target.value), soundMuted: false })
                }
                className="w-full max-w-[360px] accent-[#5b2be0]"
              />
            </div>

            <MetroSwitch
              checked={odionState.soundMuted}
              onToggle={() => updateOdionState({ soundMuted: !odionState.soundMuted })}
              label="Mute output audio"
              description="Mute speaker audio across Sodium applications"
            />

            <div className="space-y-1.5">
              <label className="block text-[13.5px] font-semibold">Power mode</label>
              <select
                aria-label="Power mode"
                value={pcSync.powerMode}
                onChange={(e) =>
                  updatePcSync("powerMode", e.target.value as PcLegacySyncFields["powerMode"])
                }
                className="h-8 px-2.5 border border-[#767676] bg-white text-[13px] min-w-[230px]"
              >
                <option value="Best power efficiency">Best power efficiency</option>
                <option value="Balanced">Balanced</option>
                <option value="Best performance">Best performance</option>
              </select>
            </div>

            <MetroSwitch
              checked={odionState.energySaver}
              onToggle={() => updateOdionState({ energySaver: !odionState.energySaver })}
              label="Energy saver"
              description="Conserve battery by limiting background activity and notifications"
            />
          </div>
        );
      }

      if (activeSubPage === "bluetooth") {
        return (
          <div className="max-w-[680px] space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[26px] font-light text-[#5b2be0]">Bluetooth &amp; devices</h2>
              <MetroActionButton onClick={() => setIsAddingBt((v) => !v)}>
                <span className="inline-flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5" />
                  Add device
                </span>
              </MetroActionButton>
            </div>

            <MetroSwitch
              checked={odionState.bluetoothEnabled}
              onToggle={() => updateOdionState({ bluetoothEnabled: !odionState.bluetoothEnabled })}
              label="Bluetooth radio"
              description="Discover and connect wireless printers, mice, keyboards, and cameras"
            />

            {isAddingBt && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const clean = newBtName.trim();
                  if (!clean) return;
                  const nextItem: PcBluetoothDeviceItem = {
                    id: `bt-${Date.now()}`,
                    name: clean,
                    kind: "Audio",
                    connected: true,
                    battery: 100,
                  };
                  updatePcSync("bluetoothDevices", [nextItem, ...pcSync.bluetoothDevices]);
                  setNewBtName("");
                  setIsAddingBt(false);
                  showAppToast(`Paired ${clean}`, { appName: "Settings (UWP)" });
                }}
                className="p-3 bg-[#f7f7f7] border border-black/15 flex flex-wrap items-center gap-2"
              >
                <input
                  type="text"
                  value={newBtName}
                  onChange={(e) => setNewBtName(e.target.value)}
                  placeholder="Enter Bluetooth device name..."
                  className="flex-1 min-w-[200px] h-8 px-2.5 border border-[#767676] bg-white text-[13px]"
                />
                <MetroActionButton type="submit">Pair</MetroActionButton>
                <MetroActionButton onClick={() => setIsAddingBt(false)}>Cancel</MetroActionButton>
              </form>
            )}

            <div className="space-y-2">
              <div className="text-[16px] font-light text-[#5b2be0]">Paired Bluetooth devices</div>
              <div className="divide-y divide-black/10 border border-black/15">
                {pcSync.bluetoothDevices.map((dev) => (
                  <div
                    key={dev.id}
                    className="px-4 py-3 bg-white flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-[13.5px] font-medium">{dev.name}</div>
                      <div className="text-[11.5px] text-[#555555]">
                        {dev.kind} · {dev.connected ? "Connected" : "Paired"} · Battery{" "}
                        {dev.battery}%
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <MetroActionButton
                        onClick={() =>
                          updatePcSync(
                            "bluetoothDevices",
                            pcSync.bluetoothDevices.map((d) =>
                              d.id === dev.id ? { ...d, connected: !d.connected } : d,
                            ),
                          )
                        }
                      >
                        {dev.connected ? "Disconnect" : "Connect"}
                      </MetroActionButton>
                      <MetroActionButton
                        onClick={() =>
                          updatePcSync(
                            "bluetoothDevices",
                            pcSync.bluetoothDevices.filter((d) => d.id !== dev.id),
                          )
                        }
                      >
                        Remove
                      </MetroActionButton>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div className="text-[16px] font-light text-[#5b2be0]">Device categories</div>
              {btCategories.map((cat) => {
                const Icon = BLUETOOTH_CATEGORY_ICONS[cat.id];
                const isOpen = expandedBtCategory === cat.id;
                return (
                  <div key={cat.id} className="border border-black/15">
                    <button
                      type="button"
                      onClick={() => setExpandedBtCategory(isOpen ? null : cat.id)}
                      className="w-full px-4 py-3 flex items-center justify-between bg-[#f4f4f4] hover:bg-[#eaeaea] text-left cursor-pointer border-0"
                    >
                      <div className="flex items-center gap-3">
                        <Icon className="w-4 h-4 text-[#5b2be0]" />
                        <div>
                          <div className="text-[13.5px] font-semibold">{cat.label}</div>
                          <div className="text-[12px] text-[#555555]">{cat.subtitle}</div>
                        </div>
                      </div>
                      <span className="text-[12px] font-semibold text-[#5b2be0]">
                        {isOpen ? "Hide" : `${cat.items.length} devices`}
                      </span>
                    </button>
                    {isOpen && (
                      <div className="divide-y divide-black/10 bg-white">
                        {cat.items.map((item) => (
                          <div
                            key={item.id}
                            className="px-4 py-2.5 flex items-center justify-between gap-3"
                          >
                            <div>
                              <div className="text-[13px] font-medium">{item.name}</div>
                              <div className="text-[11.5px] text-[#555555]">{item.detail}</div>
                            </div>
                            <MetroActionButton
                              onClick={() => toggleBtItemConnection(cat.id, item.id)}
                            >
                              {item.connected ? "Disconnect" : "Connect"}
                            </MetroActionButton>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      }

      const hardwareCores =
        typeof navigator !== "undefined" && typeof navigator.hardwareConcurrency === "number"
          ? navigator.hardwareConcurrency
          : 8;
      return (
        <div className="max-w-[660px] space-y-6">
          <h2 className="text-[26px] font-light text-[#5b2be0]">PC info</h2>

          <div className="space-y-2">
            <div className="text-[18px] font-light text-[#5b2be0]">PC</div>
            <div className="text-[13.5px]">
              <span className="text-[#555555]">PC name: </span>
              <span className="font-semibold">{odionState.deviceName}</span>
            </div>
            {isEditingDeviceName ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const clean = deviceNameDraft.trim();
                  if (!clean) return;
                  updateOdionState({ deviceName: clean });
                  setIsEditingDeviceName(false);
                  showAppToast(`Renamed PC to ${clean}`, { appName: "Settings (UWP)" });
                }}
                className="flex flex-wrap items-center gap-2 pt-1"
              >
                <input
                  type="text"
                  value={deviceNameDraft}
                  onChange={(e) => setDeviceNameDraft(e.target.value)}
                  className="h-8 px-2.5 border border-[#767676] text-[13px]"
                />
                <MetroActionButton type="submit">Save</MetroActionButton>
                <MetroActionButton onClick={() => setIsEditingDeviceName(false)}>
                  Cancel
                </MetroActionButton>
              </form>
            ) : (
              <div>
                <MetroActionButton
                  onClick={() => {
                    setDeviceNameDraft(odionState.deviceName);
                    setIsEditingDeviceName(true);
                  }}
                >
                  Rename PC
                </MetroActionButton>
              </div>
            )}
          </div>

          <div className="space-y-1.5 text-[13.5px]">
            <div className="text-[18px] font-light text-[#5b2be0]">Sodium</div>
            <div>
              <span className="text-[#555555]">Edition: </span>
              <span>{SODIUM_EDITION}</span>
            </div>
            <div>
              <span className="text-[#555555]">Version: </span>
              <span>{SODIUM_VERSION}</span>
            </div>
            <div>
              <span className="text-[#555555]">OS build: </span>
              <span>{SODIUM_BUILD}</span>
            </div>
            <div>
              <span className="text-[#555555]">Branch: </span>
              <span>
                {SODIUM_BRANCH} ({SODIUM_SDK_VERSION_LABEL})
              </span>
            </div>
            <div>
              <span className="text-[#555555]">Processor: </span>
              <span>Sodium Virtual x64 CPU ({hardwareCores} logical cores)</span>
            </div>
          </div>

          <div>
            <MetroActionButton onClick={() => navigate("/sodver")}>
              Open About Sodium
            </MetroActionButton>
          </div>
        </div>
      );
    }

    if (activeCategory === "accounts") {
      if (activeSubPage === "your-account") {
        const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === "string") {
              updateOdionState({ userAvatar: reader.result });
              showAppToast("Updated account picture", { appName: "Settings (UWP)" });
            }
          };
          reader.readAsDataURL(file);
        };

        return (
          <div className="max-w-[660px] space-y-6">
            <h2 className="text-[26px] font-light text-[#5b2be0]">Your account</h2>

            <div className="flex flex-wrap items-center gap-4">
              <div className="w-[84px] h-[84px] bg-[#555555] flex items-center justify-center overflow-hidden shrink-0">
                {resolvedProfile.avatarUrl ? (
                  <img
                    src={resolvedProfile.avatarUrl}
                    alt={resolvedProfile.displayName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-10 h-10 text-[#d9d9d9]" />
                )}
              </div>
              <div className="space-y-1">
                <div className="text-[18px] font-light">{resolvedProfile.displayName}</div>
                <div className="text-[13px] text-[#555555]">{resolvedProfile.email}</div>
                <div className="text-[12px] text-[#5b2be0]">
                  {session ? "Cloud account signed in" : "Local administrator account"}
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <label className="px-3 py-1 bg-[#cccccc] hover:bg-[#bdbdbd] text-[#111111] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                    <Camera className="w-3.5 h-3.5" />
                    <span>Choose a file</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      className="sr-only"
                    />
                  </label>
                  {odionState.userAvatar && (
                    <MetroActionButton onClick={() => updateOdionState({ userAvatar: "" })}>
                      <span className="inline-flex items-center gap-1.5">
                        <Trash2 className="w-3.5 h-3.5" />
                        Reset default
                      </span>
                    </MetroActionButton>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-3 max-w-[380px]">
              <label className="block space-y-1 text-[13px]">
                <span className="font-semibold">Display name</span>
                <input
                  type="text"
                  value={accountNameDraft}
                  onChange={(e) => setAccountNameDraft(e.target.value)}
                  className="w-full h-8 px-2.5 border border-[#767676] text-[13px] bg-white"
                />
              </label>
              <label className="block space-y-1 text-[13px]">
                <span className="font-semibold">Account email</span>
                <input
                  type="email"
                  value={accountEmailDraft}
                  onChange={(e) => setAccountEmailDraft(e.target.value)}
                  className="w-full h-8 px-2.5 border border-[#767676] text-[13px] bg-white"
                />
              </label>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <MetroActionButton
                  onClick={() => {
                    updateOdionState({
                      userName: accountNameDraft.trim() || "Sodium User",
                      userNameCustomized: true,
                      userEmail: accountEmailDraft.trim() || "Unregistered Account",
                    });
                    showAppToast("Saved account details", { appName: "Settings (UWP)" });
                  }}
                >
                  Save changes
                </MetroActionButton>
                {session ? (
                  <MetroActionButton
                    onClick={async () => {
                      await supabase.auth.signOut();
                      showAppToast("Signed out", { appName: "Settings (UWP)" });
                    }}
                  >
                    Sign out
                  </MetroActionButton>
                ) : (
                  <MetroActionButton onClick={() => navigate("/auth")}>Sign in</MetroActionButton>
                )}
              </div>
            </div>

            <div className="pt-2 border-t border-black/10 space-y-4">
              <MetroSwitch
                checked={pcSync.windowsHelloPin}
                onToggle={() => updatePcSync("windowsHelloPin", !pcSync.windowsHelloPin)}
                label="Sodium Hello PIN"
                description="Sign in securely to your PC using Windows Hello credentials"
              />
              <MetroSwitch
                checked={pcSync.syncSettings}
                onToggle={() => updatePcSync("syncSettings", !pcSync.syncSettings)}
                label="Remember my preferences"
                description="Back up PC Settings locally across Sodium sessions"
              />
            </div>
          </div>
        );
      }

      if (activeSubPage === "sign-in") {
        // Matches Screenshot 3 (image_b21c602c.png) directly!
        return (
          <div className="max-w-[660px] space-y-7">
            <div className="space-y-2">
              <h2 className="text-[24px] font-light text-[#5b2be0]">Password</h2>
              <p className="text-[13.5px] text-[#333333]">
                {signInPrefs.hasPassword
                  ? "A strong password helps keep your account more secure"
                  : "Set a password to sign in to your account"}
              </p>
              <MetroActionButton
                onClick={() => {
                  setPasswordDraft("");
                  setActiveSignInModal(activeSignInModal === "password" ? null : "password");
                }}
              >
                {signInPrefs.hasPassword ? "Change" : "Add"}
              </MetroActionButton>
              {activeSignInModal === "password" && (
                <div className="mt-2 p-3 bg-[#f4f4f4] border border-black/15 max-w-[360px] space-y-2">
                  <input
                    type="password"
                    value={passwordDraft}
                    onChange={(e) => setPasswordDraft(e.target.value)}
                    placeholder="Enter new password"
                    className="w-full h-8 px-2.5 border border-[#767676] bg-white text-[13px]"
                  />
                  <div className="flex gap-2">
                    <MetroActionButton
                      onClick={() => {
                        saveSignInPrefs({ hasPassword: true });
                        setActiveSignInModal(null);
                        showAppToast("Account password updated", { appName: "Settings (UWP)" });
                      }}
                    >
                      Save
                    </MetroActionButton>
                    <MetroActionButton onClick={() => setActiveSignInModal(null)}>
                      Cancel
                    </MetroActionButton>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <h2 className="text-[24px] font-light text-[#5b2be0]">Picture password</h2>
              <p className="text-[13.5px] text-[#333333]">
                {signInPrefs.hasPicturePassword
                  ? "Picture password gestures are configured for this account"
                  : "Sign in to your PC using a favorite photo"}
              </p>
              <MetroActionButton
                onClick={() => {
                  saveSignInPrefs({ hasPicturePassword: !signInPrefs.hasPicturePassword });
                  showAppToast(
                    !signInPrefs.hasPicturePassword
                      ? "Picture password configured"
                      : "Picture password removed",
                    { appName: "Settings (UWP)" },
                  );
                }}
              >
                {signInPrefs.hasPicturePassword ? "Remove" : "Add"}
              </MetroActionButton>
            </div>

            <div className="space-y-2">
              <h2 className="text-[24px] font-light text-[#5b2be0]">PIN</h2>
              <p className="text-[13.5px] text-[#333333]">
                {signInPrefs.hasPin
                  ? "Four-digit PIN sign-in is enabled for this device"
                  : "Sign in quickly with a four-digit number"}
              </p>
              <MetroActionButton
                onClick={() => {
                  setPinDraft("");
                  setActiveSignInModal(activeSignInModal === "pin" ? null : "pin");
                }}
              >
                {signInPrefs.hasPin ? "Change" : "Add"}
              </MetroActionButton>
              {activeSignInModal === "pin" && (
                <div className="mt-2 p-3 bg-[#f4f4f4] border border-black/15 max-w-[300px] space-y-2">
                  <input
                    type="password"
                    maxLength={4}
                    inputMode="numeric"
                    value={pinDraft}
                    onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, "").slice(0, 4))}
                    placeholder="4-digit PIN"
                    className="w-full h-8 px-2.5 border border-[#767676] bg-white text-[13px] tracking-widest"
                  />
                  <div className="flex gap-2">
                    <MetroActionButton
                      onClick={() => {
                        if (pinDraft.length < 4) return;
                        saveSignInPrefs({ hasPin: true, pinHint: pinDraft });
                        setActiveSignInModal(null);
                        showAppToast("4-digit PIN saved", { appName: "Settings (UWP)" });
                      }}
                    >
                      Save
                    </MetroActionButton>
                    <MetroActionButton onClick={() => setActiveSignInModal(null)}>
                      Cancel
                    </MetroActionButton>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <h2 className="text-[24px] font-light text-[#5b2be0]">Password policy</h2>
              <p className="text-[13.5px] text-[#333333]">
                {signInPrefs.wakePolicy === "Always require"
                  ? "Password required when waking this PC from sleep"
                  : `Wake policy: ${signInPrefs.wakePolicy}`}
              </p>
              <MetroActionButton
                onClick={() => {
                  const next =
                    signInPrefs.wakePolicy === "Always require"
                      ? "After 5 minutes"
                      : signInPrefs.wakePolicy === "After 5 minutes"
                        ? "Never"
                        : "Always require";
                  saveSignInPrefs({ wakePolicy: next });
                  showAppToast(`Password policy: ${next}`, { appName: "Settings (UWP)" });
                }}
              >
                Change
              </MetroActionButton>
            </div>
          </div>
        );
      }

      return (
        <div className="max-w-[660px] space-y-5">
          <h2 className="text-[26px] font-light text-[#5b2be0]">Other accounts</h2>
          <p className="text-[13.5px] text-[#333333]">
            Manage local user profiles and security policies for this Sodium workstation.
          </p>
          <div className="p-4 border border-black/15 bg-[#f7f7f7] flex items-center justify-between gap-4">
            <div>
              <div className="text-[14px] font-semibold">{resolvedProfile.displayName}</div>
              <div className="text-[12.5px] text-[#555555]">Administrator · Local &amp; Cloud</div>
            </div>
            <MetroActionButton onClick={() => navigate("/local-security-policy")}>
              Security policy
            </MetroActionButton>
          </div>
        </div>
      );
    }

    if (activeCategory === "search-apps") {
      if (activeSubPage === "apps") {
        const q = appsSearchQuery.trim().toLowerCase();
        const filteredApps = osAppCatalog.filter((app) => {
          const uninstalled = isAppUninstalled(app.id, uninstalledAppIds);
          if (appsFilter === "installed" && uninstalled) return false;
          if (appsFilter === "uninstalled" && !uninstalled) return false;
          if (!q) return true;
          return (
            app.label.toLowerCase().includes(q) ||
            app.keywords.toLowerCase().includes(q) ||
            (app.route || "").toLowerCase().includes(q)
          );
        });

        return (
          <div className="max-w-[700px] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[26px] font-light text-[#5b2be0]">Apps and features</h2>
              <MetroActionButton
                onClick={() => {
                  resetInstalledApps();
                  showAppToast("Installed all OS apps", { appName: "Settings (UWP)" });
                }}
              >
                Install all apps
              </MetroActionButton>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <input
                type="text"
                value={appsSearchQuery}
                onChange={(e) => setAppsSearchQuery(e.target.value)}
                placeholder="Search installed or available apps..."
                className="flex-1 min-w-[200px] h-8 px-2.5 border border-[#767676] bg-white text-[13px]"
              />
              {(["all", "installed", "uninstalled"] as const).map((f) => (
                <MetroActionButton key={f} onClick={() => setAppsFilter(f)}>
                  {f.charAt(0).toUpperCase() + f.slice(1)} {appsFilter === f ? "✓" : ""}
                </MetroActionButton>
              ))}
            </div>

            <div className="divide-y divide-black/10 border border-black/15">
              {filteredApps.map((app) => {
                const uninstalled = isAppUninstalled(app.id, uninstalledAppIds);
                const uninstallable = isAppUninstallable(app);
                const renderIcon = START_APP_ICONS[app.id];
                return (
                  <div
                    key={app.id}
                    className="px-4 py-2.5 flex items-center justify-between gap-3 bg-white hover:bg-[#f8f8f8]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-7 h-7 flex items-center justify-center shrink-0">
                        {renderIcon ? renderIcon("w-6 h-6") : <Cpu className="w-5 h-5" />}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-medium truncate">{app.label}</div>
                        <div className="text-[11.5px] text-[#555555]">
                          {uninstalled ? "Not installed" : "Installed"}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {!uninstalled && app.route && (
                        <MetroActionButton onClick={() => navigate(app.route!)}>
                          Open
                        </MetroActionButton>
                      )}
                      {uninstalled ? (
                        <MetroActionButton
                          onClick={() => {
                            reinstallApp(app.id);
                            showAppToast(`Installed ${app.label}`, { appName: "Settings (UWP)" });
                          }}
                        >
                          Install
                        </MetroActionButton>
                      ) : (
                        uninstallable && (
                          <MetroActionButton
                            onClick={() => {
                              uninstallApp(app.id);
                              showAppToast(`Uninstalled ${app.label}`, {
                                appName: "Settings (UWP)",
                              });
                            }}
                          >
                            Uninstall
                          </MetroActionButton>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      }

      if (activeSubPage === "open-defaults") {
        const effectiveSettingsDefault = openDefaults.settingsExplicit
          ? openDefaults.settings
          : settings.settingsImmersive
            ? "/settings-uwp"
            : openDefaults.settings;

        return (
          <div className="max-w-[720px] space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[26px] font-light text-[#5b2be0]">Open defaults</h2>
                <p className="text-[13.5px] text-[#333333] mt-1">
                  Choose which app version or Start experience opens by default across Sodium.
                </p>
              </div>
              <MetroActionButton
                onClick={() => {
                  resetOpenDefaults();
                  showAppToast("Restored default app selections", { appName: "Settings (UWP)" });
                }}
              >
                Reset defaults
              </MetroActionButton>
            </div>

            {/* Start experience selector */}
            <div className="p-4 border border-black/15 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[14.5px] font-semibold">Start experience</div>
                <div className="text-[12.5px] text-[#555555]">
                  Switch between the Windows 11 Start Menu or classic Windows 8 Start Screen
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <select
                  aria-label="Start experience"
                  value={settings.startScreen ? "start-screen" : "start-menu"}
                  onChange={(e) => {
                    const nextIsStartScreen = e.target.value === "start-screen";
                    updateSetting("startScreen", nextIsStartScreen);
                    showAppToast(
                      nextIsStartScreen
                        ? "Default Start experience: Start Screen (Windows 8)"
                        : "Default Start experience: Start Menu (default)",
                      { appName: "Settings (UWP)" },
                    );
                  }}
                  className="h-8 px-2.5 border border-[#767676] bg-white text-[13px] min-w-[235px] rounded-none"
                >
                  <option value="start-menu">Start Menu (default)</option>
                  <option value="start-screen">Start Screen (Windows 8)</option>
                </select>
              </div>
            </div>

            {/* Out-of-Box Experience (OOBE) style selector */}
            <div className="p-4 border border-black/15 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[14.5px] font-semibold">Out-of-Box Experience (OOBE)</div>
                <div className="text-[12.5px] text-[#555555]">
                  Choose between Windows 8 Metro style or Windows 11 Fluent style setup wizard
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <select
                  aria-label="Out-of-Box Experience (OOBE)"
                  value={settings.metroOobe ? "metro" : "fluent"}
                  onChange={(e) => {
                    const nextIsMetro = e.target.value === "metro";
                    updateSetting("metroOobe", nextIsMetro);
                    showAppToast(
                      nextIsMetro
                        ? "Default Out-of-Box Experience (OOBE): Metro style"
                        : "Default Out-of-Box Experience (OOBE): Fluent style",
                      { appName: "Settings (UWP)" },
                    );
                  }}
                  className="h-8 px-2.5 border border-[#767676] bg-white text-[13px] min-w-[235px] rounded-none"
                >
                  <option value="metro">Metro style</option>
                  <option value="fluent">Fluent style</option>
                </select>
                <MetroActionButton
                  onClick={() => launchOobe(settings.metroOobe ? "metro" : "fluent")}
                >
                  Launch
                </MetroActionButton>
              </div>
            </div>

            {/* Multi-version app category defaults */}
            <div className="divide-y divide-black/10 border border-black/15">
              {OPEN_DEFAULT_CATEGORIES.map((cat) => {
                const currentRoute =
                  cat.key === "settings" ? effectiveSettingsDefault : openDefaults[cat.key];
                return (
                  <div
                    key={cat.key}
                    className="p-4 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-[14px] font-semibold">{cat.label}</div>
                      <div className="text-[12.5px] text-[#555555]">{cat.description}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        aria-label={`Default ${cat.label}`}
                        value={currentRoute}
                        onChange={(e) => {
                          const nextRoute = e.target.value;
                          if (
                            cat.key === "settings" &&
                            nextRoute === "/settings-uwp" &&
                            !settings.settingsImmersive
                          ) {
                            updateSetting("settingsImmersive", true);
                          }
                          updateOpenDefault(cat.key, nextRoute);
                          const chosen = cat.options.find((opt) => opt.route === nextRoute);
                          showAppToast(`Default ${cat.label}: ${chosen?.label ?? nextRoute}`, {
                            appName: "Settings (UWP)",
                          });
                        }}
                        className="h-8 px-2.5 border border-[#767676] bg-white text-[13px] min-w-[235px] rounded-none"
                      >
                        {cat.options.map((opt) => (
                          <option key={opt.route} value={opt.route}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      <MetroActionButton onClick={() => navigate(currentRoute)}>
                        Open
                      </MetroActionButton>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      }

      if (activeSubPage === "gaming") {
        return (
          <div className="max-w-[660px] space-y-6">
            <h2 className="text-[26px] font-light text-[#5b2be0]">Gaming</h2>
            <div className="flex items-center gap-2.5 text-[13.5px] text-[#333333]">
              <Gamepad2 className="w-5 h-5 text-[#5b2be0]" />
              <span>Configure Sodium Game Mode and capture overlays.</span>
            </div>
            <MetroSwitch
              checked={pcSync.gameMode}
              onToggle={() => updatePcSync("gameMode", !pcSync.gameMode)}
              label="Game Mode"
              description="Optimize your PC for play by turning things off in the background"
            />
            <MetroSwitch
              checked={pcSync.gameBarCaptures}
              onToggle={() => updatePcSync("gameBarCaptures", !pcSync.gameBarCaptures)}
              label="Captures & Game Bar shortcuts"
              description="Allow recording clips and screenshots while running games"
            />
          </div>
        );
      }

      if (activeSubPage === "optional-features") {
        return renderOptionalFeaturesContent();
      }

      return (
        <div className="max-w-[660px] space-y-6">
          <h2 className="text-[26px] font-light text-[#5b2be0]">Search</h2>
          <MetroSwitch
            checked={Boolean(settings.immersiveSearch)}
            onToggle={() => updateSetting("immersiveSearch", !settings.immersiveSearch)}
            label="Immersive Search experience"
            description="Show rich results across apps, files, channels, and Vive flags"
          />
          <MetroSwitch
            checked={Boolean(settings.searchCategories)}
            onToggle={() => updateSetting("searchCategories", !settings.searchCategories)}
            label="Search categories"
            description="Include TV & category matches when searching"
          />
          <MetroSwitch
            checked={Boolean(settings.searchNews)}
            onToggle={() => updateSetting("searchNews", !settings.searchNews)}
            label="Search Update blogs"
            description="Include release news and blog posts in search results"
          />
          <MetroSwitch
            checked={Boolean(settings.searchSettings)}
            onToggle={() => updateSetting("searchSettings", !settings.searchSettings)}
            label="Search system settings"
            description="Surface Project Odion and Vive feature settings in global search"
          />
        </div>
      );
    }

    if (activeCategory === "privacy") {
      if (activeSubPage === "general") {
        const handleQuickScan = () => {
          if (isScanningSecurity) return;
          setIsScanningSecurity(true);
          setSecurityScanProgress(12);
          const steps = [36, 62, 85, 100];
          steps.forEach((pct, idx) => {
            window.setTimeout(
              () => {
                setSecurityScanProgress(pct);
                if (pct === 100) {
                  setIsScanningSecurity(false);
                  showAppToast("Quick scan complete — No threats found", {
                    appName: "Sodium Security",
                  });
                }
              },
              (idx + 1) * 320,
            );
          });
        };

        return (
          <div className="max-w-[660px] space-y-6">
            <h2 className="text-[26px] font-light text-[#5b2be0]">Privacy &amp; Security</h2>

            <div className="p-4 border border-black/15 bg-[#f7f7f7] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <div className="text-[14px] font-semibold">Sodium Security — Protected</div>
                    <div className="text-[12px] text-[#555555]">
                      Virus &amp; threat protection, Firewall, and App guard are active.
                    </div>
                  </div>
                </div>
                <MetroActionButton disabled={isScanningSecurity} onClick={handleQuickScan}>
                  {isScanningSecurity ? "Scanning..." : "Quick scan"}
                </MetroActionButton>
              </div>
              {(isScanningSecurity || securityScanProgress > 0) && (
                <div className="space-y-1">
                  <div className="h-2 bg-black/10 overflow-hidden">
                    <div
                      className="h-full bg-[#5b2be0] transition-all duration-200"
                      style={{ width: `${securityScanProgress}%` }}
                    />
                  </div>
                  <div className="text-[11.5px] text-[#555555]">
                    {isScanningSecurity
                      ? `Scanning system files... ${securityScanProgress}%`
                      : "Last quick scan: No threats found."}
                  </div>
                </div>
              )}
            </div>

            <MetroSwitch
              checked={privacyState.accountInfoAccess}
              onToggle={() => updatePrivacy("accountInfoAccess")}
              label="Account info access"
              description="Let apps access my name, picture, and other account info"
            />

            <MetroSwitch
              checked={privacyState.advertisingId}
              onToggle={() => updatePrivacy("advertisingId")}
              label="Advertising ID"
              description="Let apps use my advertising ID for experiences across apps (turning this off will reset your ID)"
            />

            <MetroSwitch
              checked={privacyState.smartScreenFilter}
              onToggle={() => updatePrivacy("smartScreenFilter")}
              label="SmartScreen Filter"
              description="Turn on SmartScreen Filter to check web content (URLs) that Windows Store apps use"
            />

            <MetroSwitch
              checked={privacyState.textSuggestions}
              onToggle={() => updatePrivacy("textSuggestions")}
              label="Text suggestions"
              description="Show text suggestions based on what I type and write on this PC (turning this off will reset suggestions)"
            />

            <MetroSwitch
              checked={privacyState.languageListAccess}
              onToggle={() => updatePrivacy("languageListAccess")}
              label="Language list access"
              description="Let websites provide locally relevant content by accessing my language list"
            />
          </div>
        );
      }

      const subTitle =
        activeSubPage === "location"
          ? "Location"
          : activeSubPage === "webcam"
            ? "Webcam"
            : "Microphone";
      const subKey =
        activeSubPage === "location"
          ? "locationEnabled"
          : activeSubPage === "webcam"
            ? "webcamEnabled"
            : "microphoneEnabled";
      const subDesc =
        activeSubPage === "location"
          ? "Let Sodium and apps use my location for weather and regional time"
          : activeSubPage === "webcam"
            ? "Let Camera and web apps access the integrated HD webcam"
            : "Let apps use the system microphone for voice input";

      return (
        <div className="max-w-[660px] space-y-6">
          <h2 className="text-[26px] font-light text-[#5b2be0]">{subTitle}</h2>
          <MetroSwitch
            checked={privacyState[subKey]}
            onToggle={() => updatePrivacy(subKey)}
            label={subTitle}
            description={subDesc}
          />
        </div>
      );
    }

    if (activeCategory === "network") {
      return (
        <div className="max-w-[660px] space-y-6">
          <h2 className="text-[26px] font-light text-[#5b2be0]">
            {activeSubPage === "airplane" ? "Airplane mode" : "Connections"}
          </h2>

          <div className="p-4 border border-black/15 bg-[#f7f7f7] flex items-center gap-3">
            {odionState.airplaneMode ? (
              <Plane className="w-5 h-5 text-[#5b2be0]" />
            ) : (
              <Wifi className="w-5 h-5 text-[#5b2be0]" />
            )}
            <div>
              <div className="text-[14px] font-semibold">
                {odionState.airplaneMode
                  ? "Airplane mode active"
                  : pcSync.wifiEnabled
                    ? "Ethernet 10Gb / Sodium Virtual Wi-Fi"
                    : "Not connected"}
              </div>
              <div className="text-[12.5px] text-[#555555]">
                {odionState.airplaneMode || !pcSync.wifiEnabled
                  ? "Wireless radios turned off"
                  : "Connected, secured · IPv4: 192.168.1.42 · DNS: 1.1.1.1"}
              </div>
            </div>
          </div>

          <MetroSwitch
            checked={pcSync.wifiEnabled}
            onToggle={() => updatePcSync("wifiEnabled", !pcSync.wifiEnabled)}
            label="Wi-Fi & Ethernet adapter"
            description="Enable network connectivity on this PC"
          />

          <MetroSwitch
            checked={odionState.airplaneMode}
            onToggle={() => updateOdionState({ airplaneMode: !odionState.airplaneMode })}
            label="Airplane mode"
            description="Turn this on to stop all wireless communication, such as Wi-Fi and Bluetooth"
          />

          <MetroSwitch
            checked={pcSync.nearbySharing}
            onToggle={() => updatePcSync("nearbySharing", !pcSync.nearbySharing)}
            label="Nearby sharing"
            description="Share links and files with nearby Sodium PCs"
          />

          <MetroSwitch
            checked={odionState.mobileHotspot}
            onToggle={() => updateOdionState({ mobileHotspot: !odionState.mobileHotspot })}
            label="Mobile hotspot"
            description="Share my internet connection with other devices over Wi-Fi"
          />

          <MetroSwitch
            checked={odionState.meteredConnection}
            onToggle={() => updateOdionState({ meteredConnection: !odionState.meteredConnection })}
            label="Set as metered connection"
            description="Reduce background data usage on limited connections"
          />
        </div>
      );
    }

    if (activeCategory === "time-language") {
      const formattedTime = clockNow.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        second: odionState.showSecondsInClock ? "2-digit" : undefined,
        hour12: !odionState.use24HourClock,
      });
      const formattedDate = clockNow.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      });

      if (activeSubPage === "region-language") {
        return (
          <div className="max-w-[660px] space-y-6">
            <h2 className="text-[26px] font-light text-[#5b2be0]">Region and language</h2>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-[14px] font-semibold">
                <Globe className="w-4 h-4 text-[#5b2be0]" />
                <span>Sodium display language</span>
              </div>
              <p className="text-[12.5px] text-[#555555]">
                Preferred operating system interface language across apps and menus.
              </p>
              <select
                aria-label="Sodium display language"
                value={pcSync.displayLanguage}
                onChange={(e) => updatePcSync("displayLanguage", e.target.value)}
                className="w-full max-w-[360px] h-8 px-2.5 border border-[#767676] bg-white text-[13px]"
              >
                <option>English (United States)</option>
                <option>Tiếng Việt (Việt Nam)</option>
              </select>
            </div>
          </div>
        );
      }

      return (
        <div className="max-w-[660px] space-y-6">
          <h2 className="text-[26px] font-light text-[#5b2be0]">Date and time</h2>

          <div className="p-4 border border-black/15 bg-[#f7f7f7] space-y-1">
            <div className="text-[24px] font-light text-[#111111] tabular-nums">
              {formattedTime}
            </div>
            <div className="text-[13px] text-[#555555]">{formattedDate}</div>
          </div>

          <MetroSwitch
            checked={odionState.setTimeAutomatically}
            onToggle={() =>
              updateOdionState({ setTimeAutomatically: !odionState.setTimeAutomatically })
            }
            label="Set time automatically"
            description="Synchronize system time automatically with Sodium time servers"
          />

          <MetroSwitch
            checked={pcSync.autoTimeZone}
            onToggle={() => updatePcSync("autoTimeZone", !pcSync.autoTimeZone)}
            label="Set time zone automatically"
            description="Sync time zone automatically with local workstation clock"
          />

          <div className="space-y-1.5">
            <label className="block text-[13.5px] font-semibold">Time zone</label>
            <select
              aria-label="Time zone"
              value={odionState.timeZone}
              onChange={(e) => updateOdionState({ timeZone: e.target.value })}
              className="w-full max-w-[400px] h-8 px-2.5 border border-[#767676] bg-white text-[13px]"
            >
              {UWP_TIME_ZONE_OPTIONS.map((tz) => (
                <option key={tz.value} value={tz.value}>
                  {tz.label}
                </option>
              ))}
            </select>
          </div>

          <MetroSwitch
            checked={odionState.use24HourClock}
            onToggle={() => updateOdionState({ use24HourClock: !odionState.use24HourClock })}
            label="24-hour clock"
            description="Display dockbar and lock screen clocks in 24-hour format"
          />

          <MetroSwitch
            checked={odionState.showSecondsInClock}
            onToggle={() =>
              updateOdionState({ showSecondsInClock: !odionState.showSecondsInClock })
            }
            label="Show seconds in dockbar clock"
            description="Include seconds on the dockbar system clock"
          />

          <div className="flex items-center gap-3">
            <MetroActionButton
              onClick={() => {
                const stamp = new Date().toLocaleTimeString();
                updateOdionState({ lastTimeSyncAt: stamp });
                showAppToast(`Time synchronized at ${stamp}`, { appName: "Settings (UWP)" });
              }}
            >
              Sync clock now
            </MetroActionButton>
            {odionState.lastTimeSyncAt && (
              <span className="text-[12px] text-[#555555]">
                Last synced: {odionState.lastTimeSyncAt}
              </span>
            )}
          </div>
        </div>
      );
    }

    if (activeCategory === "ease-of-access") {
      if (activeSubPage === "animations") return <AnimationSettings />;
      if (activeSubPage === "vision") {
        return (
          <div className="max-w-[660px] space-y-6">
            <h2 className="text-[26px] font-light text-[#5b2be0]">Display &amp; Vision</h2>

            <div className="p-4 border border-black/15 bg-[#f7f7f7] space-y-2">
              <div className="flex justify-between text-[13.5px] font-semibold">
                <span>Text size preview</span>
                <span className="tabular-nums">{pcSync.pcTextScale}%</span>
              </div>
              <input
                type="range"
                aria-label="Text size preview"
                min={90}
                max={150}
                step={5}
                value={pcSync.pcTextScale}
                onChange={(e) => updatePcSync("pcTextScale", Number(e.target.value))}
                className="w-full max-w-[360px] accent-[#5b2be0]"
              />
              <p
                style={{ fontSize: `${Math.round(13 * (pcSync.pcTextScale / 100))}px` }}
                className="text-[#555555] pt-1"
              >
                Sample text scaled to {pcSync.pcTextScale}% for comfortable reading.
              </p>
            </div>

            <div className="space-y-2">
              <div className="text-[13.5px] font-semibold">
                Make everything on your screen bigger
              </div>
              <div className="flex flex-wrap gap-2">
                {FONT_SCALE_CONFIG.map((cfg, idx) => (
                  <MetroActionButton
                    key={cfg.value}
                    onClick={() => updateSetting("fontScale", idx)}
                  >
                    {cfg.badge} {settings.fontScale === idx ? "✓" : ""}
                  </MetroActionButton>
                ))}
              </div>
            </div>

            <MetroSwitch
              checked={odionState.highContrast}
              onToggle={() => updateOdionState({ highContrast: !odionState.highContrast })}
              label="High contrast"
              description="Increase color contrast across text and UI boundaries"
            />

            <MetroSwitch
              checked={odionState.grayscaleFilter}
              onToggle={() => updateOdionState({ grayscaleFilter: !odionState.grayscaleFilter })}
              label="Grayscale color filter"
              description="Apply a monochrome color filter across the desktop"
            />

            <MetroSwitch
              checked={Boolean(settings.reduceAllMotion)}
              onToggle={() => updateSetting("reduceAllMotion", !settings.reduceAllMotion)}
              label="Turn off animations"
              description="Disable window and menu animations across Sodium"
            />
          </div>
        );
      }

      if (activeSubPage === "keyboard-mouse") {
        return (
          <div className="max-w-[660px] space-y-6">
            <h2 className="text-[26px] font-light text-[#5b2be0]">Keyboard &amp; Cursor</h2>
            <MetroSwitch
              checked={Boolean(settings.nativeKeyboard)}
              onToggle={() => updateSetting("nativeKeyboard", !settings.nativeKeyboard)}
              label="On-screen Touch Keyboard"
              description="Show the on-screen touch keyboard when focusing text inputs"
            />
            <MetroSwitch
              checked={Boolean(settings.customMouseCursor)}
              onToggle={() => updateSetting("customMouseCursor", !settings.customMouseCursor)}
              label="Custom Sodium cursor"
              description="Use custom Sodium normal arrow and pointer cursors"
            />
            <MetroSwitch
              checked={odionState.stickyKeys}
              onToggle={() => updateOdionState({ stickyKeys: !odionState.stickyKeys })}
              label="Sticky Keys"
              description="Press one key at a time for keyboard shortcuts"
            />
          </div>
        );
      }

      return (
        <div className="max-w-[660px] space-y-6">
          <h2 className="text-[26px] font-light text-[#5b2be0]">Other options</h2>
          <MetroSwitch
            checked={odionState.monoAudio}
            onToggle={() => updateOdionState({ monoAudio: !odionState.monoAudio })}
            label="Mono audio"
            description="Combine left and right audio channels into one"
          />
          <MetroSwitch
            checked={odionState.liveCaptions}
            onToggle={() => updateOdionState({ liveCaptions: !odionState.liveCaptions })}
            label="Live captions"
            description="Display speech-to-text captions for media playback"
          />
          <MetroSwitch
            checked={odionState.alwaysShowScrollbars}
            onToggle={() =>
              updateOdionState({ alwaysShowScrollbars: !odionState.alwaysShowScrollbars })
            }
            label="Always show scrollbars"
            description="Keep scrollbars visible in Sodium windows"
          />
        </div>
      );
    }

    // update-recovery
    if (activeSubPage === "about-pc-settings") {
      return (
        <div className="max-w-[660px] space-y-6">
          <h2 className="text-[26px] font-light text-[#5b2be0]">About PC Settings</h2>

          <div className="p-5 border border-black/15 bg-[#f7f7f7] space-y-3">
            <div className="space-y-0.5">
              <div className="text-[20px] font-light text-[#111111]">Settings (UWP)</div>
              <div className="text-[14px] font-mono font-semibold text-[#5b2be0]">
                Version 8.261209.0324
              </div>
            </div>
            <div className="pt-2 border-t border-black/10 text-[13px] text-[#333333] space-y-1">
              <div>
                <span className="font-semibold">Operating system:</span> {SODIUM_EDITION}
              </div>
              <div>
                <span className="font-semibold">Build &amp; SDK:</span> {SODIUM_BRANCH} ·{" "}
                {SODIUM_BUILD} · {SODIUM_SDK_VERSION_LABEL} ({SODIUM_VERSION})
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <MetroActionButton
              onClick={() => {
                if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
                  void navigator.clipboard.writeText("Settings (UWP) Version 8.261209.0324");
                }
                showAppToast("Copied PC Settings version", { appName: "Settings (UWP)" });
              }}
            >
              Copy version
            </MetroActionButton>
            <MetroActionButton onClick={() => navigate(getOpenDefaultRoute("about"))}>
              About Sodium
            </MetroActionButton>
          </div>
        </div>
      );
    }

    if (activeSubPage === "optional-features") {
      return renderOptionalFeaturesContent();
    }

    if (activeSubPage === "recovery") {
      const handleResetSodiumToDefaults = () => {
        resetGlobalSettingsToDefault();
        saveOdionSettings({ ...DEFAULT_ODION_SETTINGS });
        setOdionState({ ...DEFAULT_ODION_SETTINGS });
        setPcSync({ ...DEFAULT_PC_LEGACY_SYNC });
        setDeviceNameDraft(DEFAULT_ODION_SETTINGS.deviceName);
        updateWin8PersonalizeState({ ...DEFAULT_WIN8_PERSONALIZE_STATE, tileLiveModes: {} });
        resetWin8TileLayoutStorage();
        resetCustomTileColors();
        resetInstalledApps();
        resetOpenDefaults();
        try {
          localStorage.removeItem(UWP_PRIVACY_STORAGE_KEY);
          localStorage.removeItem(UWP_SIGNIN_STORAGE_KEY);
        } catch {
          // ignore storage errors
        }
        setPrivacyState({ ...DEFAULT_PRIVACY_STATE });
        setSignInPrefs({ ...DEFAULT_SIGNIN_PREFS });
        setConfirmResetOpen(false);
        setLastResetAt(new Date().toLocaleTimeString());
        showAppToast("Sodium settings have been reset to defaults", {
          appName: "Settings (UWP)",
        });
      };

      return (
        <div className="max-w-[660px] space-y-6">
          <h2 className="text-[26px] font-light text-[#5b2be0]">Recovery</h2>

          <div className="space-y-3 pb-4 border-b border-black/15">
            <div className="text-[18px] font-light text-[#5b2be0]">
              Recover &amp; Reset Sodium to defaults
            </div>
            <p className="text-[13.5px] text-[#333333]">
              Restore system settings, Vive features, Open defaults, Start Screen layout,
              personalization, and installed apps back to their Sodium factory defaults.
            </p>
            {!confirmResetOpen ? (
              <div className="flex flex-wrap items-center gap-3">
                <MetroActionButton onClick={() => setConfirmResetOpen(true)}>
                  Reset Sodium to defaults
                </MetroActionButton>
                {lastResetAt && (
                  <span className="text-[12.5px] text-[#5b2be0] font-medium">
                    Restored to defaults at {lastResetAt}
                  </span>
                )}
              </div>
            ) : (
              <div className="p-4 border border-[#5b2be0] bg-[#f7f4ff] space-y-3">
                <div className="text-[14px] font-semibold text-[#111111]">
                  Confirm Sodium factory reset
                </div>
                <p className="text-[13px] text-[#333333]">
                  This will restore all system settings, Vive flags, Open defaults, PC info, Start
                  tiles, and installed apps to their default state.
                </p>
                <div className="flex flex-wrap gap-2.5">
                  <MetroActionButton onClick={handleResetSodiumToDefaults}>
                    Confirm reset
                  </MetroActionButton>
                  <MetroActionButton onClick={() => setConfirmResetOpen(false)}>
                    Cancel
                  </MetroActionButton>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3 pb-4 border-b border-black/15">
            <div className="text-[18px] font-light text-[#5b2be0]">
              Out-of-Box Experience (OOBE)
            </div>
            <p className="text-[13.5px] text-[#333333]">
              Launch the first-time Sodium setup wizard using your configured default style (
              <span className="font-semibold">
                {settings.metroOobe ? "Metro style" : "Fluent style"}
              </span>
              ).
            </p>
            <div className="flex flex-wrap gap-2.5">
              <MetroActionButton
                onClick={() => launchOobe(settings.metroOobe ? "metro" : "fluent")}
              >
                Launch Out-of-Box Experience
              </MetroActionButton>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-[18px] font-light text-[#5b2be0]">System tools</div>
            <p className="text-[13.5px] text-[#333333]">
              Open classic administrative tools, disk cleanup, or Project Odion WinUI 3 Settings.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <MetroActionButton onClick={() => navigate("/project-odion")}>
                Project Odion
              </MetroActionButton>
              <MetroActionButton onClick={() => navigate("/cleanup-recovery")}>
                Cleanup and Recover Drives
              </MetroActionButton>
              <MetroActionButton onClick={() => navigate("/control-panel")}>
                Control Panel
              </MetroActionButton>
              <MetroActionButton onClick={() => navigate("/registry-editor")}>
                Registry Editor
              </MetroActionButton>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="max-w-[660px] space-y-6">
        <h2 className="text-[26px] font-light text-[#5b2be0]">Sodium Update</h2>
        <p className="text-[13.5px] text-[#333333]">
          Current build: <span className="font-semibold">{SODIUM_EDITION}</span> ({SODIUM_BRANCH} ·{" "}
          {SODIUM_BUILD})
        </p>

        <div className="flex items-center gap-3">
          <MetroActionButton
            disabled={isCheckingUpdate}
            onClick={() => {
              setIsCheckingUpdate(true);
              window.setTimeout(() => {
                setIsCheckingUpdate(false);
                const now = new Date().toLocaleTimeString();
                setLastUpdateCheckedAt(now);
                showAppToast("Your Sodium build is up to date", { appName: "Settings (UWP)" });
              }, 450);
            }}
          >
            {isCheckingUpdate ? "Checking..." : "Check now"}
          </MetroActionButton>
          {lastUpdateCheckedAt && (
            <span className="text-[12.5px] text-[#555555]">
              Last checked at {lastUpdateCheckedAt} — No updates available
            </span>
          )}
        </div>

        <MetroSwitch
          checked={pcSync.pauseUpdates}
          onToggle={() => updatePcSync("pauseUpdates", !pcSync.pauseUpdates)}
          label="Pause updates for 1 week"
          description="Temporarily delay cumulative quality & security updates on this PC"
        />

        <div className="p-4 border border-black/15 bg-[#f7f7f7] space-y-2">
          <div className="text-[14px] font-semibold">Recent update history</div>
          <div className="text-[12.5px] text-[#555555] space-y-1">
            <div>• Cumulative Update for {SODIUM_EDITION} — Installed successfully</div>
            <div>• Sodium Security Intelligence Definition — Up to date</div>
          </div>
        </div>
      </div>
    );
  };

  const reduceMotion = Boolean(settings.reduceAllMotion);
  const pageKey = `${activeCategory ?? "root"}:${activeSubPage || "index"}`;

  if (variant === "windows10") {
    return (
      <SettingsUwp2Shell
        activeCategory={activeCategory}
        activeSubPage={activeSubPage}
        reduceMotion={reduceMotion}
        category={activeCategoryDef}
        availableCategories={availableCategories}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        searchResults={filteredSearchItems}
        openCategory={openCategory}
        setActiveSubPage={setActiveSubPage}
        goHome={() => { setActiveCategory(null); setActiveSubPage(""); }}
      >
        {activeCategory && renderRightContent()}
      </SettingsUwp2Shell>
    );
  }

  return (
    <div
      data-settings-uwp="true"
      className="h-full w-full flex flex-col md:flex-row bg-white text-[#111111] overflow-hidden select-text [&_input]:rounded-none [&_select]:rounded-none"
    >
      {/* Left Navigation Rail (Windows 8.1 PC Settings style) */}
      <aside className="w-full md:w-[272px] lg:w-[288px] md:h-full shrink-0 bg-[#106FA5] text-white flex flex-col select-none overflow-hidden">
        {/* Top Header: either "PC settings" OR Circular Back + Category Name */}
        <div className="px-6 pt-5 pb-4 flex items-center justify-between gap-2">
          {activeCategoryDef ? (
            <motion.div
              key={`hdr-${activeCategoryDef.id}`}
              initial={reduceMotion ? false : { opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={
                reduceMotion ? { duration: 0 } : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }
              }
              className="flex items-center gap-3 min-w-0"
            >
              <button
                type="button"
                onClick={() => {
                  setActiveCategory(null);
                  setActiveSubPage("");
                }}
                aria-label="Back to PC settings"
                className="w-[34px] h-[34px] rounded-full border-2 border-white/90 flex items-center justify-center hover:bg-white hover:text-[#106FA5] transition-colors cursor-pointer bg-transparent text-white shrink-0"
              >
                <ArrowLeft className="w-4 h-4 stroke-[2.2]" />
              </button>
              <h1 className="text-[23px] font-light tracking-[-0.01em] truncate">
                {activeCategoryDef.label}
              </h1>
            </motion.div>
          ) : (
            <motion.h1
              key="hdr-root"
              initial={reduceMotion ? false : { opacity: 0, x: -14 }}
              animate={{ opacity: 1, x: 0 }}
              transition={
                reduceMotion ? { duration: 0 } : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }
              }
              className="text-[25px] font-light tracking-[-0.01em] truncate"
            >
              PC settings
            </motion.h1>
          )}

          <button
            type="button"
            onClick={() => setIsSearchOpen((prev) => !prev)}
            aria-label={isSearchOpen ? "Close settings search" : "Search settings"}
            className={`w-8 h-8 rounded-none flex items-center justify-center cursor-pointer border-0 transition-colors shrink-0 ${
              isSearchOpen
                ? "bg-[#5b2be0] text-white"
                : "bg-transparent text-white/90 hover:bg-white/10"
            }`}
          >
            {isSearchOpen ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
          </button>
        </div>

        {/* Search Panel or Category / Subcategory List */}
        {isSearchOpen ? (
          <div className="flex-1 min-h-0 flex flex-col px-4 pb-4 gap-2.5 overflow-hidden">
            <input
              id="uwp-find-setting-input"
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Find a setting"
              className="w-full h-9 px-3 rounded-none bg-white text-[#111111] placeholder:text-[#666666] text-[13.5px] outline-none border-2 border-[#5b2be0]"
            />
            <div className="flex-1 overflow-y-auto space-y-0.5 pr-1">
              {filteredSearchItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onSelect}
                  className="w-full text-left px-3 py-2 rounded-none hover:bg-[#5b2be0] transition-colors cursor-pointer border-0 bg-transparent text-white"
                >
                  <div className="text-[13.5px] font-medium truncate">{item.label}</div>
                  <div className="text-[11px] text-white/70 truncate">{item.categoryLabel}</div>
                </button>
              ))}
              {filteredSearchItems.length === 0 && (
                <div className="px-3 py-4 text-[12.5px] text-white/65">
                  No matching PC settings found.
                </div>
              )}
            </div>
          </div>
        ) : (
          <nav
            aria-label="PC settings navigation"
            className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden py-1"
          >
            {activeCategoryDef ? (
              <motion.div
                key={`nav-${activeCategoryDef.id}`}
                initial={reduceMotion ? false : { opacity: 0, x: 22 }}
                animate={{ opacity: 1, x: 0 }}
                transition={
                  reduceMotion ? { duration: 0 } : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }
                }
                className="space-y-0.5"
              >
                {activeCategoryDef.subPages.map((sub) => {
                  const isActive = activeSubPage === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setActiveSubPage(sub.id)}
                      className={`w-full text-left px-7 h-[42px] rounded-none flex items-center text-[14.5px] transition-colors cursor-pointer border-0 ${
                        isActive
                          ? "bg-[#5b2be0] text-white border-y border-white/25"
                          : "bg-transparent text-white/90 hover:bg-white/[0.08]"
                      }`}
                    >
                      <span className="truncate">{sub.label}</span>
                    </button>
                  );
                })}
              </motion.div>
            ) : (
              <motion.div
                key="nav-root"
                initial={reduceMotion ? false : { opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={
                  reduceMotion ? { duration: 0 } : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }
                }
                className="space-y-0.5"
              >
                {availableCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => openCategory(cat.id)}
                    className="w-full text-left px-7 h-[40px] rounded-none flex items-center text-[14.5px] text-white/90 hover:bg-[#5b2be0]/80 transition-colors cursor-pointer border-0 bg-transparent"
                  >
                    <span className="truncate">{cat.label}</span>
                  </button>
                ))}
              </motion.div>
            )}
          </nav>
        )}
      </aside>

      {/* Right Crisp White Content Canvas (always full-height & full-width) */}
      <main className="flex-1 min-w-0 h-full overflow-y-auto overflow-x-hidden bg-white text-[#111111] px-6 sm:px-10 py-6 sm:py-8">
        <motion.div
          key={pageKey}
          data-settings-uwp-page={pageKey}
          initial={reduceMotion ? false : { opacity: 0, x: 28 }}
          animate={{ opacity: 1, x: 0 }}
          transition={reduceMotion ? { duration: 0 } : { duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="w-full min-h-full"
        >
          {renderRightContent()}
        </motion.div>
      </main>
    </div>
  );
};
