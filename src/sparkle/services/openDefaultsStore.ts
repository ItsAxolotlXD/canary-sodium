import { useSyncExternalStore } from "react";

export type OpenDefaultCategoryKey =
  | "settings"
  | "files"
  | "editor"
  | "terminal"
  | "calculator"
  | "media"
  | "cleanup"
  | "about"
  | "feedback";

export interface OpenDefaultOption {
  route: string;
  label: string;
  description?: string;
}

export interface OpenDefaultCategoryDef {
  key: OpenDefaultCategoryKey;
  label: string;
  description: string;
  options: OpenDefaultOption[];
}

export interface OpenDefaultsState {
  settings: string;
  settingsExplicit: boolean;
  files: string;
  editor: string;
  terminal: string;
  calculator: string;
  media: string;
  cleanup: string;
  about: string;
  feedback: string;
}

export const OPEN_DEFAULTS_STORAGE_KEY = "sparkle_open_defaults_v1";
export const OPEN_DEFAULTS_UPDATED_EVENT = "sparkle:open-defaults-updated";

export const OPEN_DEFAULT_CATEGORIES: readonly OpenDefaultCategoryDef[] = [
  {
    key: "settings",
    label: "Settings",
    description: "Choose which Settings app opens by default for system preferences",
    options: [
      { route: "/project-odion", label: "Settings (WinUI - default)" },
      { route: "/settings-uwp", label: "Settings (UWP)" },
      { route: "/pc-settings", label: "Settings (Legacy)" },
    ],
  },
  {
    key: "files",
    label: "File explorer",
    description: "Default file manager when opening folders or Quick Access",
    options: [
      { route: "/file-explorer", label: "Flow Explorer (default)" },
      { route: "/files-new", label: "Flow" },
    ],
  },
  {
    key: "editor",
    label: "Text & Notes editor",
    description: "Default app for plain text, markdown, and quick notes",
    options: [
      { route: "/notepad", label: "Stateboard (default)" },
      { route: "/notepad-win32", label: "Slateboard (Win32)" },
      { route: "/notes", label: "Notes" },
    ],
  },
  {
    key: "terminal",
    label: "Command prompt",
    description: "Default command line shell and task runner",
    options: [
      { route: "/direct-command", label: "Direct Command (default)" },
      { route: "/direct-command-win32", label: "Direct Command (Win32)" },
    ],
  },
  {
    key: "calculator",
    label: "Calculator",
    description: "Choose between WinUI 3 Calculator or classic Win32 Calc",
    options: [
      { route: "/calculator", label: "Calculator (default)" },
      { route: "/calculator-win32", label: "Calculator (Win32)" },
    ],
  },
  {
    key: "media",
    label: "TV & Media player",
    description: "Default app when launching Watch or media streams",
    options: [
      { route: "/live-tv", label: "Watch (default)" },
      { route: "/live-tv-win32", label: "Watch (Win32)" },
      { route: "/screenbox", label: "Screenbox" },
    ],
  },
  {
    key: "cleanup",
    label: "Disk cleanup & recovery",
    description: "Default utility for drive cleanup and system restore points",
    options: [
      { route: "/cleanup-recovery", label: "Cleanup and Recover Drives (default)" },
      { route: "/cleanup-recovery-win32", label: "Cleanup and Recover Drives (Win32)" },
    ],
  },
  {
    key: "about",
    label: "About Sodium",
    description: "Default About Sodium / Winver dialog",
    options: [
      { route: "/sodver", label: "About Sodium (default)" },
      { route: "/sodver-win32", label: "About Sodium (Win32)" },
    ],
  },
  {
    key: "feedback",
    label: "Feedback",
    description: "Default app for submitting feedback and bug reports",
    options: [
      { route: "/feedback", label: "Feedback (default)" },
      { route: "/feedback-win32", label: "Feedback (Win32)" },
    ],
  },
];

export const DEFAULT_OPEN_DEFAULTS: OpenDefaultsState = {
  settings: "/project-odion",
  settingsExplicit: false,
  files: "/file-explorer",
  editor: "/notepad",
  terminal: "/direct-command",
  calculator: "/calculator",
  media: "/live-tv",
  cleanup: "/cleanup-recovery",
  about: "/sodver",
  feedback: "/feedback",
};

function sanitizeRoute(key: OpenDefaultCategoryKey, candidate: unknown, fallback: string): string {
  if (typeof candidate !== "string") return fallback;
  const normalized = key === "settings" && candidate === "/settings" ? "/pc-settings" : candidate;
  const cat = OPEN_DEFAULT_CATEGORIES.find((c) => c.key === key);
  if (!cat) return fallback;
  return cat.options.some((opt) => opt.route === normalized) ? normalized : fallback;
}

export function parseOpenDefaults(raw: string | null): OpenDefaultsState {
  if (!raw) return { ...DEFAULT_OPEN_DEFAULTS };
  try {
    const parsed = JSON.parse(raw) as Partial<OpenDefaultsState>;
    return {
      settings: sanitizeRoute("settings", parsed.settings, DEFAULT_OPEN_DEFAULTS.settings),
      settingsExplicit: Boolean(parsed.settingsExplicit),
      files: sanitizeRoute("files", parsed.files, DEFAULT_OPEN_DEFAULTS.files),
      editor: sanitizeRoute("editor", parsed.editor, DEFAULT_OPEN_DEFAULTS.editor),
      terminal: sanitizeRoute("terminal", parsed.terminal, DEFAULT_OPEN_DEFAULTS.terminal),
      calculator: sanitizeRoute("calculator", parsed.calculator, DEFAULT_OPEN_DEFAULTS.calculator),
      media: sanitizeRoute("media", parsed.media, DEFAULT_OPEN_DEFAULTS.media),
      cleanup: sanitizeRoute("cleanup", parsed.cleanup, DEFAULT_OPEN_DEFAULTS.cleanup),
      about: sanitizeRoute("about", parsed.about, DEFAULT_OPEN_DEFAULTS.about),
      feedback: sanitizeRoute("feedback", parsed.feedback, DEFAULT_OPEN_DEFAULTS.feedback),
    };
  } catch {
    return { ...DEFAULT_OPEN_DEFAULTS };
  }
}

let cachedRaw: string | null | undefined;
let cachedState: OpenDefaultsState = { ...DEFAULT_OPEN_DEFAULTS };
const listeners = new Set<() => void>();

export function getOpenDefaultsState(): OpenDefaultsState {
  if (typeof window === "undefined") return DEFAULT_OPEN_DEFAULTS;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(OPEN_DEFAULTS_STORAGE_KEY);
  } catch {
    raw = null;
  }
  if (cachedRaw === undefined || raw !== cachedRaw) {
    cachedRaw = raw;
    cachedState = parseOpenDefaults(raw);
  }
  return cachedState;
}

function commitOpenDefaults(next: OpenDefaultsState): OpenDefaultsState {
  const serialized = JSON.stringify(next);
  cachedRaw = serialized;
  cachedState = next;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(OPEN_DEFAULTS_STORAGE_KEY, serialized);
      window.dispatchEvent(new CustomEvent(OPEN_DEFAULTS_UPDATED_EVENT, { detail: next }));
    } catch {
      // ignore storage errors
    }
  }
  listeners.forEach((fn) => fn());
  return next;
}

export function updateOpenDefault(key: OpenDefaultCategoryKey, route: string): OpenDefaultsState {
  const cur = getOpenDefaultsState();
  const validRoute = sanitizeRoute(key, route, cur[key]);
  const next: OpenDefaultsState = {
    ...cur,
    [key]: validRoute,
    ...(key === "settings" ? { settingsExplicit: true } : {}),
  };
  return commitOpenDefaults(next);
}

export function resetOpenDefaults(): OpenDefaultsState {
  const next = { ...DEFAULT_OPEN_DEFAULTS };
  return commitOpenDefaults(next);
}

export function getEffectiveDefaultSettingsRoute(settingsImmersiveEnabled: boolean): string {
  const state = getOpenDefaultsState();
  if (state.settingsExplicit) {
    return state.settings;
  }
  return settingsImmersiveEnabled ? "/settings-uwp" : state.settings;
}

export function getOpenDefaultRoute(key: Exclude<OpenDefaultCategoryKey, "settings">): string {
  return getOpenDefaultsState()[key];
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  if (typeof window === "undefined") {
    return () => {
      listeners.delete(cb);
    };
  }
  const onStorage = (e: StorageEvent) => {
    if (e.key === OPEN_DEFAULTS_STORAGE_KEY || !e.key) {
      cachedRaw = undefined;
      cb();
    }
  };
  const onCustom = () => {
    cachedRaw = undefined;
    cb();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(OPEN_DEFAULTS_UPDATED_EVENT, onCustom);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(OPEN_DEFAULTS_UPDATED_EVENT, onCustom);
  };
}

export function useOpenDefaults(): OpenDefaultsState {
  return useSyncExternalStore(subscribe, getOpenDefaultsState, () => DEFAULT_OPEN_DEFAULTS);
}
