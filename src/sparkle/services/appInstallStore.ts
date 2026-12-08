import { useSyncExternalStore } from "react";
import { START_APPS, type StartAppDef } from "../data/startApps";
import { getStoredSettings } from "../hooks/useSettings";

export const UNINSTALLED_APPS_STORAGE_KEY = "sparkle_uninstalled_apps_v1";
export const PREINSTALLED_DEFAULTS_MIGRATED_KEY = "sparkle_preinstalled_defaults_v2";
export const STORE_WEB_APPS_MIGRATED_KEY = "sparkle_store_web_apps_v1";
export const INSTALLED_APPS_CHANGED_EVENT = "sparkle:installed-apps-updated";

/** System apps that cannot be uninstalled from Project Odion or Sodium Store. */
export const PROTECTED_APP_IDS: ReadonlySet<string> = new Set(["app-project-odion", "app-store"]);

export const STORE_WEB_APP_IDS: readonly string[] = [
  "app-design-next-iphone",
  "app-eaglercraft",
  "app-google-workspace",
  "app-infinite-crafts",
  "app-sandbox",
  "app-spotify",
  "app-what-beats-rock",
  "app-yt-quicksaves",
];

/** Apps that are NOT pre-installed by default and can be installed via Sodium Store. */
export const NOT_PREINSTALLED_APP_IDS: readonly string[] = [
  "app-calculator",
  "app-camera",
  "app-clock",
  "app-craftmine",
  "app-design-next-iphone",
  "app-eaglercraft",
  "app-files-new",
  "app-google-workspace",
  "app-html-writer",
  "app-infinite-crafts",
  "app-draws",
  "app-notes",
  "app-notepad",
  "app-photopea",
  "app-photos",
  "app-sandbox",
  "app-screenbox",
  "app-spotify",
  "app-text-detector",
  "app-watch",
  "app-weather",
  "app-what-beats-rock",
  "app-winui3",
  "app-yt-quicksaves",
];

function sanitizeIds(ids: readonly unknown[]): string[] {
  return Array.from(
    new Set(
      ids.filter(
        (id): id is string =>
          typeof id === "string" && id.trim().length > 0 && !PROTECTED_APP_IDS.has(id),
      ),
    ),
  );
}

function readUninstalledAppIds(): string[] {
  if (typeof window === "undefined") return [...NOT_PREINSTALLED_APP_IDS];
  try {
    const raw = localStorage.getItem(UNINSTALLED_APPS_STORAGE_KEY);
    const migrated = localStorage.getItem(PREINSTALLED_DEFAULTS_MIGRATED_KEY) === "1";
    const webAppsMigrated = localStorage.getItem(STORE_WEB_APPS_MIGRATED_KEY) === "1";

    if (!raw && !migrated) {
      const defaults = sanitizeIds(NOT_PREINSTALLED_APP_IDS);
      localStorage.setItem(UNINSTALLED_APPS_STORAGE_KEY, JSON.stringify(defaults));
      localStorage.setItem(PREINSTALLED_DEFAULTS_MIGRATED_KEY, "1");
      localStorage.setItem(STORE_WEB_APPS_MIGRATED_KEY, "1");
      return defaults;
    }

    const parsed: unknown = raw ? JSON.parse(raw) : [];
    const existing = Array.isArray(parsed) ? sanitizeIds(parsed) : [];

    if (!migrated) {
      const merged = sanitizeIds([...existing, ...NOT_PREINSTALLED_APP_IDS]);
      localStorage.setItem(UNINSTALLED_APPS_STORAGE_KEY, JSON.stringify(merged));
      localStorage.setItem(PREINSTALLED_DEFAULTS_MIGRATED_KEY, "1");
      localStorage.setItem(STORE_WEB_APPS_MIGRATED_KEY, "1");
      return merged;
    }

    if (!webAppsMigrated) {
      const merged = sanitizeIds([...existing, ...STORE_WEB_APP_IDS]);
      localStorage.setItem(UNINSTALLED_APPS_STORAGE_KEY, JSON.stringify(merged));
      localStorage.setItem(STORE_WEB_APPS_MIGRATED_KEY, "1");
      return merged;
    }

    return existing;
  } catch {
    return sanitizeIds(NOT_PREINSTALLED_APP_IDS);
  }
}

let cachedIds: string[] | null = null;
const listeners = new Set<() => void>();

function getSnapshot(): string[] {
  if (cachedIds === null) {
    cachedIds = readUninstalledAppIds();
  }
  return cachedIds;
}

function writeIds(nextIds: string[]): void {
  const sanitized = sanitizeIds(nextIds);
  cachedIds = sanitized;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(PREINSTALLED_DEFAULTS_MIGRATED_KEY, "1");
      localStorage.setItem(STORE_WEB_APPS_MIGRATED_KEY, "1");
      localStorage.setItem(UNINSTALLED_APPS_STORAGE_KEY, JSON.stringify(sanitized));
      window.dispatchEvent(new CustomEvent(INSTALLED_APPS_CHANGED_EVENT));
    } catch {
      // Ignore storage errors
    }
  }
  listeners.forEach((fn) => fn());
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (
      e.key === UNINSTALLED_APPS_STORAGE_KEY ||
      e.key === PREINSTALLED_DEFAULTS_MIGRATED_KEY ||
      e.key === null
    ) {
      cachedIds = readUninstalledAppIds();
      listeners.forEach((fn) => fn());
    }
  });
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useUninstalledAppIds(): string[] {
  return useSyncExternalStore(subscribe, getSnapshot, () => [...NOT_PREINSTALLED_APP_IDS]);
}

export function getUninstalledAppIds(): string[] {
  return getSnapshot();
}

export function isAppUninstalled(appId: string, uninstalledIds?: readonly string[]): boolean {
  if (PROTECTED_APP_IDS.has(appId)) return false;
  const list = uninstalledIds ?? getSnapshot();
  return list.includes(appId);
}

export function uninstallApp(appId: string): void {
  if (PROTECTED_APP_IDS.has(appId)) return;
  const current = getSnapshot();
  if (current.includes(appId)) return;
  writeIds([...current, appId]);
}

export function reinstallApp(appId: string): void {
  const current = getSnapshot();
  if (!current.includes(appId)) return;
  writeIds(current.filter((id) => id !== appId));
}

export function installApp(appId: string): void {
  reinstallApp(appId);
}

/** Installs all OS apps (used by tests and "Install all" workflows). */
export function resetInstalledApps(): void {
  writeIds([]);
}

/** Restores the default pre-installed / non-pre-installed OS app state. */
export function resetToDefaultApps(): void {
  writeIds([...NOT_PREINSTALLED_APP_IDS]);
}

export function isAppUninstallable(app: Pick<StartAppDef, "id">): boolean {
  return !PROTECTED_APP_IDS.has(app.id);
}

export function getOsAppCatalog(options?: { includeDevOnly?: boolean }): StartAppDef[] {
  const includeDevOnly = Boolean(options?.includeDevOnly);
  const currentSettings = getStoredSettings();
  return START_APPS.filter(
    (app) =>
      !app.legacyHidden &&
      (!app.devOnly || includeDevOnly) &&
      (!app.requiresSetting || Boolean(currentSettings[app.requiresSetting])),
  );
}
