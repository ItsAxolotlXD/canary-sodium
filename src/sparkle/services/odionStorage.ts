import type { Session } from "@supabase/supabase-js";
import { getAccountLabel } from "./authSession";

export type OdionNavSection =
  | "home"
  | "system"
  | "sounds"
  | "network"
  | "personalization"
  | "apps"
  | "accounts"
  | "datetime"
  | "accessibility"
  | "mouse-cursors"
  | "addons"
  | "insider-program"
  | "about-sodium";

export interface OdionSettingsState {
  brightness: number;
  soundVolume: number;
  soundMuted: boolean;
  energySaver: boolean;
  nightLight: boolean;
  mobileHotspot: boolean;
  airplaneMode: boolean;
  meteredConnection: boolean;
  bluetoothEnabled: boolean;
  deviceName: string;
  deviceModel: string;
  userName: string;
  userNameCustomized: boolean;
  userEmail: string;
  userAvatar: string;
  // Date & time
  setTimeAutomatically: boolean;
  setTimeZoneAutomatically: boolean;
  timeZone: string;
  use24HourClock: boolean;
  showSecondsInClock: boolean;
  firstDayOfWeek: "Sunday" | "Monday";
  lastTimeSyncAt: string;
  // Accessibility
  highContrast: boolean;
  grayscaleFilter: boolean;
  alwaysShowScrollbars: boolean;
  monoAudio: boolean;
  flashScreenOnAlert: boolean;
  liveCaptions: boolean;
  stickyKeys: boolean;
}

export type OdionBluetoothCategoryId = "printers" | "mouse" | "keyboard" | "cameras" | "mobile";

export interface OdionBluetoothPeripheral {
  id: string;
  name: string;
  detail: string;
  connected: boolean;
}

export interface OdionBluetoothCategory {
  id: OdionBluetoothCategoryId;
  label: string;
  subtitle: string;
  items: OdionBluetoothPeripheral[];
}

export const PC_SETTINGS_STORAGE_KEY = "sparkle_pc_settings_v1";
export const ODION_STORAGE_KEY = "sparkle_project_odion_v1";

const getDetectedTimeZone = (): string => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Ho_Chi_Minh";
  } catch {
    return "Asia/Ho_Chi_Minh";
  }
};

export const DEFAULT_ODION_SETTINGS: OdionSettingsState = {
  brightness: 82,
  soundVolume: 74,
  soundMuted: false,
  energySaver: true,
  nightLight: false,
  mobileHotspot: false,
  airplaneMode: false,
  meteredConnection: false,
  bluetoothEnabled: true,
  deviceName: "vm-w11-ssd",
  deviceModel: "Sodium 27 (vNext)",
  userName: "Sodium User",
  userNameCustomized: false,
  userEmail: "Unregistered Account",
  userAvatar: "",
  setTimeAutomatically: true,
  setTimeZoneAutomatically: true,
  timeZone: getDetectedTimeZone(),
  use24HourClock: false,
  showSecondsInClock: false,
  firstDayOfWeek: "Monday",
  lastTimeSyncAt: "",
  highContrast: false,
  grayscaleFilter: false,
  alwaysShowScrollbars: false,
  monoAudio: false,
  flashScreenOnAlert: false,
  liveCaptions: false,
  stickyKeys: false,
};

export const DEFAULT_ODION_BLUETOOTH_CATEGORIES: OdionBluetoothCategory[] = [
  {
    id: "printers",
    label: "Printers / Scanners",
    subtitle: "Manage wireless printers and document scanners",
    items: [
      { id: "od-prt-1", name: "Sodium Virtual PDF Printer", detail: "Ready", connected: true },
      { id: "od-prt-2", name: "Brother MFC-L2750DW", detail: "Wireless LAN", connected: false },
    ],
  },
  {
    id: "mouse",
    label: "Mouse / Touchpad",
    subtitle: "Precision pointer, scroll direction, and battery status",
    items: [
      { id: "od-mse-1", name: "Surface Precision Mouse", detail: "Battery 92%", connected: true },
      {
        id: "od-mse-2",
        name: "Integrated Precision Touchpad",
        detail: "HID Device",
        connected: true,
      },
    ],
  },
  {
    id: "keyboard",
    label: "Keyboard",
    subtitle: "Wireless keyboards and input layouts",
    items: [
      { id: "od-kbd-1", name: "Keychron K2 Wireless", detail: "Battery 64%", connected: false },
      { id: "od-kbd-2", name: "Standard PS/2 Keyboard", detail: "Active", connected: true },
    ],
  },
  {
    id: "cameras",
    label: "Cameras",
    subtitle: "Connected webcams and imaging devices",
    items: [
      { id: "od-cam-1", name: "Integrated HD Webcam", detail: "1080p · Ready", connected: true },
    ],
  },
  {
    id: "mobile",
    label: "Mobile devices",
    subtitle: "Phone Link, nearby sync, and companion devices",
    items: [
      { id: "od-mob-1", name: "Pixel Companion", detail: "Nearby Share ready", connected: false },
    ],
  },
];

export function loadOdionSettings(): OdionSettingsState {
  if (typeof window === "undefined") return { ...DEFAULT_ODION_SETTINGS };

  let merged: OdionSettingsState = { ...DEFAULT_ODION_SETTINGS };
  try {
    const rawPc = localStorage.getItem(PC_SETTINGS_STORAGE_KEY);
    if (rawPc) {
      const parsedPc = JSON.parse(rawPc) as Partial<OdionSettingsState>;
      const parsedUserName =
        typeof parsedPc.userName === "string" && parsedPc.userName.trim()
          ? parsedPc.userName.trim()
          : merged.userName;
      merged = {
        ...merged,
        brightness:
          typeof parsedPc.brightness === "number" ? parsedPc.brightness : merged.brightness,
        soundVolume:
          typeof parsedPc.soundVolume === "number" ? parsedPc.soundVolume : merged.soundVolume,
        soundMuted:
          typeof parsedPc.soundMuted === "boolean" ? parsedPc.soundMuted : merged.soundMuted,
        energySaver:
          typeof parsedPc.energySaver === "boolean" ? parsedPc.energySaver : merged.energySaver,
        nightLight:
          typeof parsedPc.nightLight === "boolean" ? parsedPc.nightLight : merged.nightLight,
        airplaneMode:
          typeof parsedPc.airplaneMode === "boolean" ? parsedPc.airplaneMode : merged.airplaneMode,
        meteredConnection:
          typeof parsedPc.meteredConnection === "boolean"
            ? parsedPc.meteredConnection
            : merged.meteredConnection,
        bluetoothEnabled:
          typeof parsedPc.bluetoothEnabled === "boolean"
            ? parsedPc.bluetoothEnabled
            : merged.bluetoothEnabled,
        deviceName:
          typeof parsedPc.deviceName === "string" && parsedPc.deviceName.trim()
            ? parsedPc.deviceName.trim()
            : merged.deviceName,
        deviceModel:
          typeof parsedPc.deviceModel === "string" && parsedPc.deviceModel.trim()
            ? parsedPc.deviceModel.trim()
            : merged.deviceModel,
        userName: parsedUserName,
        userNameCustomized:
          typeof parsedPc.userNameCustomized === "boolean"
            ? parsedPc.userNameCustomized
            : parsedUserName !== DEFAULT_ODION_SETTINGS.userName,
        userEmail:
          typeof parsedPc.userEmail === "string" && parsedPc.userEmail.trim()
            ? parsedPc.userEmail.trim()
            : merged.userEmail,
        userAvatar: typeof parsedPc.userAvatar === "string" ? parsedPc.userAvatar.trim() : "",
      };
    }
  } catch {
    // Ignore storage read errors
  }

  try {
    const rawOdion = localStorage.getItem(ODION_STORAGE_KEY);
    if (rawOdion) {
      const parsedOdion = JSON.parse(rawOdion) as Partial<OdionSettingsState>;
      if (typeof parsedOdion.mobileHotspot === "boolean") {
        merged.mobileHotspot = parsedOdion.mobileHotspot;
      }
      if (typeof parsedOdion.setTimeAutomatically === "boolean") {
        merged.setTimeAutomatically = parsedOdion.setTimeAutomatically;
      }
      if (typeof parsedOdion.setTimeZoneAutomatically === "boolean") {
        merged.setTimeZoneAutomatically = parsedOdion.setTimeZoneAutomatically;
      }
      if (typeof parsedOdion.timeZone === "string" && parsedOdion.timeZone.trim()) {
        merged.timeZone = parsedOdion.timeZone.trim();
      }
      if (typeof parsedOdion.use24HourClock === "boolean") {
        merged.use24HourClock = parsedOdion.use24HourClock;
      }
      if (typeof parsedOdion.showSecondsInClock === "boolean") {
        merged.showSecondsInClock = parsedOdion.showSecondsInClock;
      }
      if (parsedOdion.firstDayOfWeek === "Sunday" || parsedOdion.firstDayOfWeek === "Monday") {
        merged.firstDayOfWeek = parsedOdion.firstDayOfWeek;
      }
      if (typeof parsedOdion.lastTimeSyncAt === "string") {
        merged.lastTimeSyncAt = parsedOdion.lastTimeSyncAt;
      }
      if (typeof parsedOdion.highContrast === "boolean") {
        merged.highContrast = parsedOdion.highContrast;
      }
      if (typeof parsedOdion.grayscaleFilter === "boolean") {
        merged.grayscaleFilter = parsedOdion.grayscaleFilter;
      }
      if (typeof parsedOdion.alwaysShowScrollbars === "boolean") {
        merged.alwaysShowScrollbars = parsedOdion.alwaysShowScrollbars;
      }
      if (typeof parsedOdion.monoAudio === "boolean") {
        merged.monoAudio = parsedOdion.monoAudio;
      }
      if (typeof parsedOdion.flashScreenOnAlert === "boolean") {
        merged.flashScreenOnAlert = parsedOdion.flashScreenOnAlert;
      }
      if (typeof parsedOdion.liveCaptions === "boolean") {
        merged.liveCaptions = parsedOdion.liveCaptions;
      }
      if (typeof parsedOdion.stickyKeys === "boolean") {
        merged.stickyKeys = parsedOdion.stickyKeys;
      }
    }
  } catch {
    // Ignore storage read errors
  }

  return merged;
}

export function saveOdionSettings(next: OdionSettingsState): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      ODION_STORAGE_KEY,
      JSON.stringify({
        mobileHotspot: next.mobileHotspot,
        setTimeAutomatically: next.setTimeAutomatically,
        setTimeZoneAutomatically: next.setTimeZoneAutomatically,
        timeZone: next.timeZone,
        use24HourClock: next.use24HourClock,
        showSecondsInClock: next.showSecondsInClock,
        firstDayOfWeek: next.firstDayOfWeek,
        lastTimeSyncAt: next.lastTimeSyncAt,
        highContrast: next.highContrast,
        grayscaleFilter: next.grayscaleFilter,
        alwaysShowScrollbars: next.alwaysShowScrollbars,
        monoAudio: next.monoAudio,
        flashScreenOnAlert: next.flashScreenOnAlert,
        liveCaptions: next.liveCaptions,
        stickyKeys: next.stickyKeys,
      }),
    );
  } catch {
    // Ignore storage write errors
  }

  if (typeof document !== "undefined") {
    document.documentElement.classList.toggle(
      "accessibility-high-contrast",
      Boolean(next.highContrast),
    );
    document.documentElement.classList.toggle(
      "accessibility-grayscale",
      Boolean(next.grayscaleFilter),
    );
  }

  try {
    const rawPc = localStorage.getItem(PC_SETTINGS_STORAGE_KEY);
    const existingPc = rawPc ? (JSON.parse(rawPc) as Record<string, unknown>) : {};
    const mergedPc = {
      ...existingPc,
      brightness: next.brightness,
      soundVolume: next.soundVolume,
      soundMuted: next.soundMuted,
      energySaver: next.energySaver,
      nightLight: next.nightLight,
      airplaneMode: next.airplaneMode,
      meteredConnection: next.meteredConnection,
      bluetoothEnabled: next.bluetoothEnabled,
      deviceName: next.deviceName,
      deviceModel: next.deviceModel,
      userName: next.userName,
      userNameCustomized: next.userNameCustomized,
      userEmail: next.userEmail,
      userAvatar: next.userAvatar,
    };
    localStorage.setItem(PC_SETTINGS_STORAGE_KEY, JSON.stringify(mergedPc));
    window.dispatchEvent(
      new CustomEvent("sparkle:pc-settings-updated", {
        detail: { source: "project-odion" },
      }),
    );
  } catch {
    // Ignore storage write errors
  }
}

export function resolveAccountProfile(
  session: Session | null,
  localProfile?: {
    userName?: string;
    userNameCustomized?: boolean;
    userEmail?: string;
    userAvatar?: string;
  },
): { displayName: string; email: string; avatarUrl: string } {
  const authLabel = getAccountLabel(session);
  const meta = session?.user?.user_metadata as Record<string, unknown> | undefined;
  const rawAuthAvatar = meta?.["avatar_url"] ?? meta?.["picture"];
  const authAvatar = typeof rawAuthAvatar === "string" ? rawAuthAvatar.trim() : "";

  const cleanLocalName = localProfile?.userName?.trim() || "";
  const isCustomName = Boolean(
    localProfile?.userNameCustomized ||
    (cleanLocalName && cleanLocalName !== DEFAULT_ODION_SETTINGS.userName),
  );

  const displayName =
    isCustomName && cleanLocalName
      ? cleanLocalName
      : authLabel || cleanLocalName || DEFAULT_ODION_SETTINGS.userName;
  const email =
    session?.user?.email ||
    (localProfile?.userEmail?.trim() && localProfile.userEmail.trim() !== "sonhuyc2kl@gmail.com"
      ? localProfile.userEmail.trim()
      : DEFAULT_ODION_SETTINGS.userEmail);
  const avatarUrl = localProfile?.userAvatar?.trim() || authAvatar;

  return { displayName, email, avatarUrl };
}

export function normalizeOdionSection(section?: string): OdionNavSection | null {
  if (!section) return null;
  const s = section.toLowerCase().trim();
  if (s === "home") return "home";
  if (s === "system") return "system";
  if (s === "sounds" || s === "sound" || s === "sounds-control-panel") return "sounds";
  if (s === "network" || s === "network-and-connection") return "network";
  if (s === "personalization") return "personalization";
  if (s === "apps" || s === "apps-and-features") return "apps";
  if (s === "accounts" || s === "account") return "accounts";
  if (s === "datetime" || s === "date-and-time" || s === "time") return "datetime";
  if (s === "accessibility") return "accessibility";
  if (s === "mouse-cursors" || s === "mouse" || s === "cursors") return "mouse-cursors";
  if (s === "addons" || s === "add-ons") return "addons";
  if (
    s === "insider-program" ||
    s === "insider" ||
    s === "sodium-insider" ||
    s === "sodium-insider-program"
  ) {
    return "insider-program";
  }
  if (s === "about-sodium" || s === "about") return "about-sodium";
  return null;
}
