import type { NoteItem } from "../context/NotesContext";
import { CHANNELS_DATA } from "../data/channels";
import { NEWS_DATA } from "../data/news";
import { START_APPS } from "../data/startApps";
import type { SystemSettings } from "../hooks/useSettings";
import { isAppUninstalled } from "../services/appInstallStore";
import { loadDesktopIcons } from "../services/desktopStore";
import type { EpgSearchResultItem } from "../services/epgService";
import { DEFAULT_GALLERY_ITEMS, type GalleryMediaItem } from "../services/galleryStorage";
import type { Channel } from "../types";
import { DIRECT_COMMAND_SUGGESTIONS } from "./directCommandEngine";
import { getViveFeatures } from "./viveFeatures";

export type AdvancedSearchScope =
  "all" | "apps" | "settings" | "files" | "notes" | "photos" | "tv" | "web";

export type AdvancedSearchMatchMode = "smart" | "exact" | "regex";
export type AdvancedSearchSort = "relevance" | "title" | "category";

export type AdvancedSearchItemKind =
  | "app"
  | "command"
  | "setting-toggle"
  | "setting-nav"
  | "velocity"
  | "file"
  | "folder"
  | "html-doc"
  | "notepad-tab"
  | "note"
  | "desktop-icon"
  | "gallery"
  | "channel"
  | "epg"
  | "news"
  | "web";

export interface AdvancedSearchItem {
  id: string;
  scope: Exclude<AdvancedSearchScope, "all">;
  kind: AdvancedSearchItemKind;
  title: string;
  subtitle: string;
  sourceLabel: string;
  snippet?: string;
  bodyText?: string;
  keywords: string;
  route?: string;
  routeState?: Record<string, unknown>;
  externalUrl?: string;
  startAppId?: string;
  logo?: string;
  fileExt?: string;
  viveId?: string;
  commandSyntax?: string;
  settingKey?: keyof SystemSettings;
  customToggle?: { checked: boolean; onToggle: () => void };
  isUninstalledApp?: boolean;
  isDevItem?: boolean;
  matchedField?: string;
  score?: number;
  onOpen: () => void;
  onOpenNewWindow?: () => void;
}

export interface MathEvaluationResult {
  expression: string;
  rawValue: number;
  formattedResult: string;
  hex?: string;
  binary?: string;
}

export interface AdvancedSearchHistoryEntry {
  query: string;
  type?: string;
  logo?: string;
  startAppId?: string;
  subtitle?: string;
  timestamp: number;
}

export const SEARCH_HISTORY_STORAGE_KEY = "vone_search_history";

interface StoredExplorerEntry {
  id: string;
  parentId: string;
  name: string;
  kind: string;
  locationLabel?: string;
  thumbnailUrl?: string;
  mediaUrl?: string;
  fileExtension?: string;
  targetDirId?: string;
  targetRoute?: string;
}

interface StoredHtmlDoc {
  id: string;
  name: string;
  content?: string;
  updatedAt?: number;
}

interface StoredNotepadTab {
  id: string;
  title?: string;
  content?: string;
  updatedAt?: number;
}

const DEFAULT_EXPLORER_FOLDERS: Array<{
  id: string;
  name: string;
  location: string;
  targetDirId: string;
}> = [
  { id: "dir-documents", name: "Documents", location: "This PC", targetDirId: "dir-documents" },
  { id: "dir-pictures", name: "Images", location: "This PC", targetDirId: "dir-pictures" },
  { id: "dir-downloads", name: "Downloads", location: "This PC", targetDirId: "dir-downloads" },
  { id: "dir-desktop", name: "Desktop", location: "This PC", targetDirId: "dir-desktop" },
  { id: "dir-videos", name: "Videos", location: "This PC", targetDirId: "dir-videos" },
  { id: "dir-music", name: "Music", location: "This PC", targetDirId: "dir-music" },
  {
    id: "sys-dl-school-project",
    name: "School project",
    location: "Downloads",
    targetDirId: "dir-sub-school",
  },
  {
    id: "sys-dl-inspiration",
    name: "Inspiration",
    location: "Downloads",
    targetDirId: "dir-sub-inspiration",
  },
];

const DEFAULT_WORKSPACE_FILES: Array<{
  id: string;
  name: string;
  location: string;
  targetDirId: string;
  ext: string;
}> = [
  {
    id: "sys-doc-ui-trends",
    name: "UI Trends 2026.docx",
    location: "Documents",
    targetDirId: "dir-documents",
    ext: "DOCX",
  },
  {
    id: "sys-doc-reports-july",
    name: "Reports July.xlsx",
    location: "Documents",
    targetDirId: "dir-documents",
    ext: "XLSX",
  },
  {
    id: "sys-doc-history-ux",
    name: "History of UX.pptx",
    location: "Documents",
    targetDirId: "dir-documents",
    ext: "PPTX",
  },
  {
    id: "sys-dl-travel-budget",
    name: "Travel budget.xlsx",
    location: "Downloads",
    targetDirId: "dir-downloads",
    ext: "XLSX",
  },
  {
    id: "sys-sub-school-notes",
    name: "Research Outline.txt",
    location: "School project",
    targetDirId: "dir-sub-school",
    ext: "TXT",
  },
  {
    id: "sys-desk-welcome",
    name: "Welcome to Build vNext.txt",
    location: "Desktop",
    targetDirId: "dir-desktop",
    ext: "TXT",
  },
];

export function stripHtmlTags(html: string | string[] | null | undefined): string {
  if (!html) return "";
  const raw = Array.isArray(html) ? html.join(" ") : typeof html === "string" ? html : String(html);
  return raw
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function readStoredJson<T>(key: string): T | null {
  try {
    if (typeof localStorage === "undefined") return null;
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function loadSearchHistory(): AdvancedSearchHistoryEntry[] {
  const parsed = readStoredJson<unknown[]>(SEARCH_HISTORY_STORAGE_KEY);
  if (!Array.isArray(parsed)) return [];
  const now = Date.now();
  return parsed
    .map((item, idx) => {
      if (typeof item === "string") {
        return { query: item.trim(), timestamp: now - (idx + 1) * 300000 };
      }
      if (!item || typeof item !== "object") return null;
      const obj = item as Record<string, unknown>;
      const q =
        typeof obj.query === "string" ? obj.query : typeof obj.title === "string" ? obj.title : "";
      if (!q.trim()) return null;
      return {
        query: q.trim(),
        type: typeof obj.type === "string" ? obj.type : undefined,
        logo: typeof obj.logo === "string" ? obj.logo : undefined,
        startAppId: typeof obj.startAppId === "string" ? obj.startAppId : undefined,
        subtitle: typeof obj.subtitle === "string" ? obj.subtitle : undefined,
        timestamp: typeof obj.timestamp === "number" ? obj.timestamp : now - (idx + 1) * 300000,
      };
    })
    .filter((x): x is AdvancedSearchHistoryEntry => Boolean(x));
}

export function saveSearchHistoryEntry(
  query: string,
  meta?: Partial<Omit<AdvancedSearchHistoryEntry, "query">>,
): AdvancedSearchHistoryEntry[] {
  const clean = query.trim();
  if (!clean) return loadSearchHistory();
  const prev = loadSearchHistory();
  const next: AdvancedSearchHistoryEntry[] = [
    {
      query: clean,
      type: meta?.type,
      logo: meta?.logo,
      startAppId: meta?.startAppId,
      subtitle: meta?.subtitle,
      timestamp: meta?.timestamp || Date.now(),
    },
    ...prev.filter((item) => item.query.toLowerCase() !== clean.toLowerCase()),
  ].slice(0, 20);
  try {
    localStorage.setItem(SEARCH_HISTORY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  return next;
}

export function removeSearchHistoryEntry(queryToRemove: string): AdvancedSearchHistoryEntry[] {
  const next = loadSearchHistory().filter(
    (item) => item.query.toLowerCase() !== queryToRemove.trim().toLowerCase(),
  );
  try {
    localStorage.setItem(SEARCH_HISTORY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function clearSearchHistoryEntries(): AdvancedSearchHistoryEntry[] {
  try {
    localStorage.setItem(SEARCH_HISTORY_STORAGE_KEY, JSON.stringify([]));
  } catch {
    // ignore
  }
  return [];
}

/**
 * Safe recursive-descent mathematical expression evaluator (zero eval / Function).
 */
export function evaluateMathExpression(rawQuery: string): MathEvaluationResult | null {
  const trimmed = rawQuery.trim();
  if (!trimmed || trimmed.length > 96) return null;

  // Handle "X% of Y" shorthand cleanly
  const pctOfMatch = trimmed.match(/^\s*([+-]?\d+(?:\.\d+)?)\s*%\s*of\s*([+-]?\d+(?:\.\d+)?)\s*$/i);
  if (pctOfMatch) {
    const pct = Number(pctOfMatch[1]);
    const base = Number(pctOfMatch[2]);
    if (Number.isFinite(pct) && Number.isFinite(base)) {
      const value = (pct / 100) * base;
      const formattedResult = Number.isInteger(value)
        ? value.toLocaleString("en-US")
        : Number(value.toPrecision(12)).toString();
      return { expression: trimmed, rawValue: value, formattedResult };
    }
  }

  // Require at least one operator, function call, %, or base prefix so plain IDs/numbers don't trigger math card
  const hasMathSignal =
    /[+\-*/×÷^%()]/.test(trimmed) ||
    /\b(?:sqrt|abs|round|floor|ceil)\s*\(/i.test(trimmed) ||
    /\b0x[0-9a-f]+\b/i.test(trimmed) ||
    /\b0b[01]+\b/i.test(trimmed);
  if (!hasMathSignal) return null;

  // Ignore queries starting with slash commands or regex literals
  if (trimmed.startsWith("/")) return null;

  const normalized = trimmed
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/(\d+(?:\.\d+)?)\s*%/g, "($1/100)");

  type Token =
    | { type: "num"; value: number }
    | { type: "op"; value: string }
    | { type: "ident"; value: string }
    | { type: "paren"; value: "(" | ")" };

  const tokens: Token[] = [];
  let i = 0;
  while (i < normalized.length) {
    const ch = normalized[i]!;
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (ch === "(" || ch === ")") {
      tokens.push({ type: "paren", value: ch });
      i += 1;
      continue;
    }
    if ("+-*/%^".includes(ch)) {
      tokens.push({ type: "op", value: ch });
      i += 1;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      if (normalized.slice(i, i + 2).toLowerCase() === "0x") {
        const match = normalized.slice(i).match(/^0x[0-9a-f]+/i);
        if (!match) return null;
        tokens.push({ type: "num", value: Number.parseInt(match[0], 16) });
        i += match[0].length;
        continue;
      }
      if (normalized.slice(i, i + 2).toLowerCase() === "0b") {
        const match = normalized.slice(i).match(/^0b[01]+/i);
        if (!match) return null;
        tokens.push({ type: "num", value: Number.parseInt(match[0].slice(2), 2) });
        i += match[0].length;
        continue;
      }
      const numMatch = normalized.slice(i).match(/^(?:\d+\.?\d*|\.\d+)/);
      if (!numMatch) return null;
      const numVal = Number(numMatch[0]);
      if (!Number.isFinite(numVal)) return null;
      tokens.push({ type: "num", value: numVal });
      i += numMatch[0].length;
      continue;
    }
    if (/[a-zA-Z]/.test(ch)) {
      const identMatch = normalized.slice(i).match(/^[a-zA-Z]+/);
      if (!identMatch) return null;
      const ident = identMatch[0].toLowerCase();
      if (ident === "pi") {
        tokens.push({ type: "num", value: Math.PI });
      } else if (ident === "e") {
        tokens.push({ type: "num", value: Math.E });
      } else if (["sqrt", "abs", "round", "floor", "ceil"].includes(ident)) {
        tokens.push({ type: "ident", value: ident });
      } else {
        return null;
      }
      i += identMatch[0].length;
      continue;
    }
    return null;
  }

  if (tokens.length === 0) return null;
  let pos = 0;

  const parseExpression = (): number | null => {
    let left = parseTerm();
    if (left === null) return null;
    while (pos < tokens.length) {
      const tok = tokens[pos];
      if (tok?.type === "op" && (tok.value === "+" || tok.value === "-")) {
        pos += 1;
        const right = parseTerm();
        if (right === null) return null;
        left = tok.value === "+" ? left + right : left - right;
      } else {
        break;
      }
    }
    return left;
  };

  const parseTerm = (): number | null => {
    let left = parsePower();
    if (left === null) return null;
    while (pos < tokens.length) {
      const tok = tokens[pos];
      if (tok?.type === "op" && (tok.value === "*" || tok.value === "/" || tok.value === "%")) {
        pos += 1;
        const right = parsePower();
        if (right === null) return null;
        if (tok.value === "*") left *= right;
        else if (tok.value === "/") {
          if (right === 0) return null;
          left /= right;
        } else {
          if (right === 0) return null;
          left %= right;
        }
      } else {
        break;
      }
    }
    return left;
  };

  const parsePower = (): number | null => {
    const base = parseUnary();
    if (base === null) return null;
    const tok = tokens[pos];
    if (tok?.type === "op" && tok.value === "^") {
      pos += 1;
      const exp = parsePower();
      if (exp === null) return null;
      return Math.pow(base, exp);
    }
    return base;
  };

  const parseUnary = (): number | null => {
    const tok = tokens[pos];
    if (tok?.type === "op" && (tok.value === "+" || tok.value === "-")) {
      pos += 1;
      const val = parseUnary();
      if (val === null) return null;
      return tok.value === "-" ? -val : val;
    }
    return parsePrimary();
  };

  const parsePrimary = (): number | null => {
    const tok = tokens[pos];
    if (!tok) return null;
    if (tok.type === "num") {
      pos += 1;
      return tok.value;
    }
    if (tok.type === "paren" && tok.value === "(") {
      pos += 1;
      const val = parseExpression();
      const closeTok = tokens[pos];
      if (val === null || closeTok?.type !== "paren" || closeTok.value !== ")") return null;
      pos += 1;
      return val;
    }
    if (tok.type === "ident") {
      const fn = tok.value;
      pos += 1;
      const openTok = tokens[pos];
      if (openTok?.type !== "paren" || openTok.value !== "(") return null;
      pos += 1;
      const arg = parseExpression();
      const closeTok = tokens[pos];
      if (arg === null || closeTok?.type !== "paren" || closeTok.value !== ")") return null;
      pos += 1;
      if (fn === "sqrt") return arg >= 0 ? Math.sqrt(arg) : null;
      if (fn === "abs") return Math.abs(arg);
      if (fn === "round") return Math.round(arg);
      if (fn === "floor") return Math.floor(arg);
      if (fn === "ceil") return Math.ceil(arg);
    }
    return null;
  };

  const value = parseExpression();
  if (value === null || pos !== tokens.length || !Number.isFinite(value)) return null;

  const formattedResult = Number.isInteger(value)
    ? value.toLocaleString("en-US")
    : Number(value.toPrecision(12)).toString();

  const isSmallSafeInt = Number.isInteger(value) && value >= 0 && value <= 0xffffffff;
  return {
    expression: trimmed,
    rawValue: value,
    formattedResult,
    hex: isSmallSafeInt ? `0x${value.toString(16).toUpperCase()}` : undefined,
    binary: isSmallSafeInt && value <= 65535 ? `0b${value.toString(2)}` : undefined,
  };
}

function buildSnippetAroundMatch(text: string, queryLower: string, maxLen = 130): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return "";
  if (clean.length <= maxLen) return clean;
  const idx = queryLower ? clean.toLowerCase().indexOf(queryLower) : -1;
  if (idx <= 28) {
    return `${clean.slice(0, maxLen).trim()}...`;
  }
  const start = Math.max(0, idx - 32);
  const slice = clean.slice(start, start + maxLen).trim();
  return `${start > 0 ? "..." : ""}${slice}${start + maxLen < clean.length ? "..." : ""}`;
}

export interface BuildCorpusParams {
  settings: SystemSettings;
  updateSetting: <K extends keyof SystemSettings>(key: K, value: SystemSettings[K]) => void;
  uninstalledAppIds: string[];
  channels: Channel[];
  notes: NoteItem[];
  galleryItems: GalleryMediaItem[];
  epgResults: EpgSearchResultItem[];
  onNavigate: (route: string, state?: unknown) => void;
  onLaunchNewWindow?: (route: string, state?: unknown) => void;
  onSelectChannel: (channel: Channel) => void;
  onSelectNote: (noteId: string) => void;
  onCreateNote: (title: string, content: string) => void;
  isStickyVisible: boolean;
  onToggleSticky: () => void;
}

export function buildAdvancedSearchCorpus({
  settings,
  updateSetting,
  uninstalledAppIds,
  channels,
  notes,
  galleryItems,
  epgResults,
  onNavigate,
  onLaunchNewWindow,
  onSelectChannel,
  onSelectNote,
  onCreateNote,
  isStickyVisible,
  onToggleSticky,
}: BuildCorpusParams): AdvancedSearchItem[] {
  const items: AdvancedSearchItem[] = [];

  const launchRoute = (route: string, state?: Record<string, unknown>) => {
    onNavigate(route, state);
  };
  const launchNewWin = (route: string, state?: Record<string, unknown>) => {
    if (onLaunchNewWindow) {
      onLaunchNewWindow(route, state);
    } else {
      onNavigate(route, state);
    }
  };

  // 1. All Start Apps (including uninstalled visibility badge + store reinstall link)
  for (const app of START_APPS) {
    if (app.requiresSetting && !settings[app.requiresSetting]) continue;
    const uninstalled = isAppUninstalled(app.id, uninstalledAppIds);
    const route = app.route;
    items.push({
      id: `app-${app.id}`,
      scope: "apps",
      kind: "app",
      title: app.label,
      subtitle: uninstalled
        ? "Uninstalled · Reinstall in Project Odion"
        : app.externalUrl
          ? "Web App"
          : route?.includes("-metro") || route === "/settings-uwp"
            ? "Metro Full-Screen App"
            : "Installed App",
      sourceLabel: app.externalUrl ? "External Web App" : route || "App",
      keywords: `${app.label} ${app.keywords} ${route || ""} ${app.externalUrl || ""}`,
      route,
      externalUrl: app.externalUrl,
      startAppId: app.id,
      isUninstalledApp: uninstalled,
      isDevItem: Boolean(app.devOnly),
      onOpen: () => {
        if (uninstalled) {
          launchRoute("/project-odion", { appSection: "apps" });
          return;
        }
        if (app.externalUrl) {
          window.open(app.externalUrl, "_blank", "noopener,noreferrer");
          return;
        }
        if (route) {
          launchRoute(route);
        }
      },
      onOpenNewWindow: route
        ? () => {
            if (uninstalled) {
              launchNewWin("/project-odion", { appSection: "apps" });
            } else {
              launchNewWin(route);
            }
          }
        : undefined,
    });
  }

  // 2. Direct Commands catalog (/...)
  for (const cmd of DIRECT_COMMAND_SUGGESTIONS) {
    items.push({
      id: `cmd-${cmd.syntax}`,
      scope: "apps",
      kind: "command",
      title: cmd.syntax,
      subtitle: cmd.description,
      sourceLabel: "Direct Command",
      snippet: `${cmd.syntax} — ${cmd.description}`,
      keywords: `direct command cli terminal / ${cmd.syntax} ${cmd.description}`,
      commandSyntax: cmd.insertText,
      route: "/direct-command",
      startAppId: "app-direct-command",
      onOpen: () => {
        launchRoute("/direct-command");
      },
      onOpenNewWindow: () => launchNewWin("/direct-command"),
    });
  }

  // 3. Velocity / Vive Features (with ID, inline toggle, and description)
  for (const feat of getViveFeatures()) {
    const enabled = Boolean(settings[feat.key]);
    items.push({
      id: `vive-${String(feat.key)}`,
      scope: "settings",
      kind: "velocity",
      title: feat.name,
      subtitle: `Velocity Flag · ID ${feat.id} · ${enabled ? "Enabled" : "Disabled"}`,
      sourceLabel: `Velocity ID ${feat.id}`,
      snippet: feat.description,
      bodyText: feat.description,
      keywords: `${feat.name} ${feat.id} ${String(feat.key)} ${feat.description} vive velocity vivetool flag`,
      viveId: feat.id,
      settingKey: feat.key,
      route: "/pc-settings",
      startAppId: "app-pc-settings",
      onOpen: () => launchRoute("/pc-settings"),
      onOpenNewWindow: () => launchNewWin("/pc-settings"),
    });
  }

  // 4. Core System Toggles & Project Odion Deep Settings
  const odionSections: Array<{
    id: string;
    title: string;
    section: string;
    desc: string;
    keywords: string;
  }> = [
    {
      id: "odion-system-display",
      title: "System · Display Brightness, Sound & Power",
      section: "system",
      desc: "Adjust built-in brightness slider, audio output volume, Energy saver, and Night light.",
      keywords:
        "brightness volume speaker mute energy saver night light power display project odion",
    },
    {
      id: "odion-network-bt",
      title: "Network & Bluetooth Devices",
      section: "network",
      desc: "Manage Ethernet/Wi-Fi connection, Airplane mode, Mobile hotspot, Metered connection, and paired devices.",
      keywords:
        "wifi ethernet bluetooth printer keyboard mouse hotspot airplane metered connection",
    },
    {
      id: "odion-personalization",
      title: "Personalization · Themes, Wallpapers & Start Screen",
      section: "personalization",
      desc: "Switch Light/Dark color mode, choose desktop wallpapers or Windows Spotlight, and customize Start Screen tiles.",
      keywords:
        "wallpaper background theme light dark spotlight start screen live tiles pattern color",
    },
    {
      id: "odion-apps",
      title: "Apps and Features Manager",
      section: "apps",
      desc: "Search, inspect, uninstall, or reinstall installed Sodium OS applications.",
      keywords: "apps features uninstall reinstall manage installed programs",
    },
    {
      id: "odion-accounts",
      title: "Accounts & Running Profile",
      section: "accounts",
      desc: "Edit display name, email, and upload a custom profile avatar.",
      keywords: "account user profile picture avatar sign in display name email",
    },
  ];

  for (const sec of odionSections) {
    items.push({
      id: sec.id,
      scope: "settings",
      kind: "setting-nav",
      title: sec.title,
      subtitle: "Project Odion Setting",
      sourceLabel: "Project Odion",
      snippet: sec.desc,
      bodyText: sec.desc,
      keywords: sec.keywords,
      route: "/project-odion",
      routeState: { appSection: sec.section, sectionNonce: Date.now() },
      startAppId: "app-project-odion",
      onOpen: () =>
        launchRoute("/project-odion", { appSection: sec.section, sectionNonce: Date.now() }),
      onOpenNewWindow: () =>
        launchNewWin("/project-odion", { appSection: sec.section, sectionNonce: Date.now() }),
    });
  }

  items.push(
    {
      id: "setting-theme-toggle",
      scope: "settings",
      kind: "setting-toggle",
      title: "Dark / Light Mode",
      subtitle: `System Appearance · Currently ${settings.theme === "light" ? "Light" : "Dark"}`,
      sourceLabel: "System Setting",
      snippet: "Toggle between Light and Dark color modes across Windows, Dockbar, and apps.",
      keywords: "dark light mode theme appearance sáng tối giao diện ban đêm ban ngày",
      route: "/project-odion",
      routeState: { appSection: "personalization" },
      customToggle: {
        checked: settings.theme === "light",
        onToggle: () => updateSetting("theme", settings.theme === "light" ? "dark" : "light"),
      },
      onOpen: () => launchRoute("/project-odion", { appSection: "personalization" }),
      onOpenNewWindow: () => launchNewWin("/project-odion", { appSection: "personalization" }),
    },
    {
      id: "setting-split-taskbar",
      scope: "settings",
      kind: "setting-toggle",
      title: "Split dockbar",
      subtitle: `Dockbar Layout · ${settings.splitDockbar ? "Enabled" : "Disabled"}`,
      sourceLabel: "Dockbar Setting",
      snippet: "Separates the floating dockbar into Weather, App icons, and Tray islands.",
      keywords: "split dockbar taskbar floating island weather tray icons",
      settingKey: "splitTaskbar",
      route: "/pc-settings",
      onOpen: () => launchRoute("/pc-settings", { appSection: "personalization" }),
    },
    {
      id: "setting-colored-tiles",
      scope: "settings",
      kind: "setting-toggle",
      title: "Colored Tiles",
      subtitle: `Start Menu · ${settings.coloredTiles ? "Enabled" : "Disabled"}`,
      sourceLabel: "Start Menu Setting",
      snippet:
        "Show Metro tile colors on Sun Valley Start menu tiles with per-tile color customization.",
      keywords: "colored tiles start menu sun valley metro color custom tile",
      settingKey: "coloredTiles",
      route: "/pc-settings",
      onOpen: () => launchRoute("/pc-settings", { appSection: "personalization" }),
    },
    {
      id: "setting-spatial-glass",
      scope: "settings",
      kind: "setting-toggle",
      title: "Spatial Glass & Blur (Acrylic)",
      subtitle: `Visual Effect · ${settings.spatialGlass ? "Enabled" : "Disabled"}`,
      sourceLabel: "System Setting",
      snippet: "Enables frosted Acrylic & Mica translucency across surfaces.",
      keywords: "spatial glass acrylic mica blur transparency hiệu ứng kính mờ",
      settingKey: "spatialGlass",
      route: "/pc-settings",
      onOpen: () => launchRoute("/pc-settings", { appSection: "personalization" }),
    },
    {
      id: "setting-super-dark",
      scope: "settings",
      kind: "setting-toggle",
      title: "Super Dark Mode (OLED Black)",
      subtitle: `Display Contrast · ${settings.superDarkMode ? "Enabled" : "Disabled"}`,
      sourceLabel: "System Setting",
      snippet: "Replaces slate dark panels with pure OLED black surfaces.",
      keywords: "super dark mode oled black đen hoàn toàn contrast",
      settingKey: "superDarkMode",
      route: "/pc-settings",
      onOpen: () => launchRoute("/pc-settings", { appSection: "personalization" }),
    },
    {
      id: "setting-mobile-mode",
      scope: "settings",
      kind: "setting-toggle",
      title: "Mobile mode",
      subtitle: `Form Factor · ${settings.mobileMode ? "Enabled" : "Disabled"}`,
      sourceLabel: "System Setting",
      snippet: "Adapts status bar, touch targets, and dockbar into mobile shell layout.",
      keywords: "mobile mode phone touch ui responsive tablet",
      settingKey: "mobileMode",
      route: "/pc-settings",
      onOpen: () => launchRoute("/pc-settings", { appSection: "optional" }),
    },
    {
      id: "setting-developer-mode",
      scope: "settings",
      kind: "setting-toggle",
      title: "Developer Mode",
      subtitle: `System Diagnostics · ${settings.developerMode ? "Enabled" : "Disabled"}`,
      sourceLabel: "System Setting",
      snippet: "Unlocks developer tools, preview routes, and experimental diagnostics.",
      keywords: "developer mode debug preview tools dev flags",
      settingKey: "developerMode",
      route: "/pc-settings",
      onOpen: () => launchRoute("/pc-settings", { appSection: "optional" }),
    },
  );

  // 5. Files & Folders (Built-in + Flow Explorer custom storage + Desktop Icons)
  for (const folder of DEFAULT_EXPLORER_FOLDERS) {
    items.push({
      id: `folder-${folder.id}`,
      scope: "files",
      kind: "folder",
      title: folder.name,
      subtitle: `Folder · ${folder.location}`,
      sourceLabel: `Flow Explorer · ${folder.location}`,
      keywords: `folder directory thư mục ${folder.name} ${folder.location}`,
      route: "/file-explorer",
      routeState: { targetDirId: folder.targetDirId },
      startAppId: "app-file-explorer",
      onOpen: () => launchRoute("/file-explorer", { targetDirId: folder.targetDirId }),
      onOpenNewWindow: () => launchNewWin("/file-explorer", { targetDirId: folder.targetDirId }),
    });
  }

  for (const file of DEFAULT_WORKSPACE_FILES) {
    items.push({
      id: `file-${file.id}`,
      scope: "files",
      kind: "file",
      title: file.name,
      subtitle: `${file.ext} Document · ${file.location}`,
      sourceLabel: `File · ${file.location}`,
      fileExt: file.ext,
      keywords: `file document tệp ${file.name} ${file.ext} ${file.location}`,
      route: "/file-explorer",
      routeState: { targetDirId: file.targetDirId },
      startAppId: "app-file-explorer",
      onOpen: () => launchRoute("/file-explorer", { targetDirId: file.targetDirId }),
      onOpenNewWindow: () => launchNewWin("/file-explorer", { targetDirId: file.targetDirId }),
    });
  }

  const customFs = readStoredJson<StoredExplorerEntry[]>("sparkle_file_explorer_v1") ?? [];
  for (const entry of customFs) {
    const isFolder = entry.kind === "folder";
    const isImage = entry.kind === "image";
    items.push({
      id: `fs-${entry.id}`,
      scope: isImage ? "photos" : "files",
      kind: isFolder ? "folder" : isImage ? "gallery" : "file",
      title: entry.name,
      subtitle: isFolder
        ? `Folder · ${entry.locationLabel || "Flow Explorer"}`
        : `${entry.fileExtension || entry.kind.toUpperCase()} · ${entry.locationLabel || "Flow Explorer"}`,
      sourceLabel: entry.locationLabel || "Flow Explorer",
      fileExt: entry.fileExtension,
      logo: entry.thumbnailUrl || entry.mediaUrl,
      keywords: `explorer ${entry.kind} ${entry.name} ${entry.fileExtension || ""} ${entry.locationLabel || ""}`,
      route: entry.targetRoute || "/file-explorer",
      routeState: { targetDirId: isFolder ? entry.targetDirId || entry.id : entry.parentId },
      startAppId: "app-file-explorer",
      onOpen: () =>
        launchRoute(entry.targetRoute || "/file-explorer", {
          targetDirId: isFolder ? entry.targetDirId || entry.id : entry.parentId,
        }),
      onOpenNewWindow: () =>
        launchNewWin(entry.targetRoute || "/file-explorer", {
          targetDirId: isFolder ? entry.targetDirId || entry.id : entry.parentId,
        }),
    });
  }

  for (const icon of loadDesktopIcons()) {
    const iconTitle = (icon.name || icon.id || "Desktop Shortcut").trim();
    items.push({
      id: `desktop-${icon.id}`,
      scope: "files",
      kind: "desktop-icon",
      title: iconTitle,
      subtitle: "Desktop Shortcut",
      sourceLabel: "Desktop",
      bodyText: icon.textContent || undefined,
      keywords: `desktop shortcut ${iconTitle} ${icon.route || ""} ${icon.externalUrl || ""}`,
      route: icon.route,
      externalUrl: icon.externalUrl,
      startAppId: icon.appId,
      onOpen: () => {
        if (icon.externalUrl) {
          window.open(icon.externalUrl, "_blank", "noopener,noreferrer");
        } else if (icon.route) {
          launchRoute(icon.route);
        } else {
          launchRoute("/file-explorer", { targetDirId: "dir-desktop" });
        }
      },
      onOpenNewWindow: icon.route ? () => launchNewWin(icon.route!) : undefined,
    });
  }

  // 6. Notes, HTML Writer docs & Slateboard tabs (DEEP body search)
  items.push(
    {
      id: "action-sticky-note",
      scope: "notes",
      kind: "setting-toggle",
      title: "Sticky Note Widget",
      subtitle: `Desktop Sticky Note · ${isStickyVisible ? "Visible" : "Hidden"}`,
      sourceLabel: "Quick Action",
      snippet: "Toggle the floating Sticky Note widget on your desktop.",
      keywords: "sticky note stickies ghi chú dán widget desktop",
      customToggle: {
        checked: isStickyVisible,
        onToggle: onToggleSticky,
      },
      route: "/notes",
      startAppId: "app-notes",
      onOpen: () => launchRoute("/notes"),
    },
    {
      id: "action-create-note",
      scope: "notes",
      kind: "note",
      title: "Create New Note",
      subtitle: "Quick Action · Open blank note in Notes",
      sourceLabel: "Quick Action",
      snippet: "Instantly creates a new note and opens Notes.",
      keywords: "create new note tạo ghi chú mới notion notes",
      route: "/notes",
      startAppId: "app-notes",
      onOpen: () => {
        onCreateNote("Ghi chú mới", "<p></p>");
        launchRoute("/notes");
      },
    },
  );

  for (const note of notes) {
    const plain = stripHtmlTags(note.content);
    items.push({
      id: `note-${note.id}`,
      scope: "notes",
      kind: "note",
      title: note.title.trim() || "Untitled Note",
      subtitle: "Notes Document",
      sourceLabel: "Notes",
      bodyText: plain,
      snippet: plain ? buildSnippetAroundMatch(plain, "") : "Empty note",
      keywords: `note notes ghi chú ${note.title}`,
      route: "/notes",
      startAppId: "app-notes",
      onOpen: () => {
        onSelectNote(note.id);
        launchRoute("/notes");
      },
      onOpenNewWindow: () => {
        onSelectNote(note.id);
        launchNewWin("/notes");
      },
    });
  }

  const storedHtmlDocs = readStoredJson<StoredHtmlDoc[]>("sparkle_html_writer_files_v1") ?? [];
  for (const doc of storedHtmlDocs) {
    const sourceCode = (doc.content || "").trim();
    items.push({
      id: `html-doc-${doc.id}`,
      scope: "notes",
      kind: "html-doc",
      title: doc.name,
      subtitle: "HTML Writer File",
      sourceLabel: "HTML Writer",
      fileExt: doc.name.split(".").pop()?.toUpperCase() || "HTML",
      bodyText: sourceCode,
      snippet: sourceCode ? buildSnippetAroundMatch(sourceCode, "") : "HTML document",
      keywords: `html writer code web css js ${doc.name}`,
      route: "/html-writer",
      startAppId: "app-html-writer",
      onOpen: () => {
        try {
          localStorage.setItem("sparkle_html_writer_active_id_v1", doc.id);
        } catch {
          // ignore
        }
        launchRoute("/html-writer");
      },
      onOpenNewWindow: () => {
        try {
          localStorage.setItem("sparkle_html_writer_active_id_v1", doc.id);
        } catch {
          // ignore
        }
        launchNewWin("/html-writer");
      },
    });
  }

  const storedNotepadTabs = readStoredJson<StoredNotepadTab[]>("sparkle_notepad_tabs_v2") ?? [];
  for (const tab of storedNotepadTabs) {
    const content = stripHtmlTags(tab.content || "");
    const title = (tab.title || "Untitled.txt").trim();
    items.push({
      id: `notepad-tab-${tab.id}`,
      scope: "notes",
      kind: "notepad-tab",
      title,
      subtitle: "Slateboard Document",
      sourceLabel: "Slateboard",
      fileExt: "TXT",
      bodyText: content,
      snippet: content ? buildSnippetAroundMatch(content, "") : "Blank text buffer",
      keywords: `slateboard notepad text markdown ${title}`,
      route: "/notepad",
      startAppId: "app-notepad",
      onOpen: () => {
        try {
          localStorage.setItem("sparkle_notepad_active_tab_v2", tab.id);
        } catch {
          // ignore
        }
        launchRoute("/notepad");
      },
      onOpenNewWindow: () => launchNewWin("/notepad"),
    });
  }

  // 7. Photos & Gallery Media
  const effectiveGallery = galleryItems.length > 0 ? galleryItems : DEFAULT_GALLERY_ITEMS;
  for (const media of effectiveGallery) {
    items.push({
      id: `gallery-${media.id}`,
      scope: "photos",
      kind: "gallery",
      title: media.title,
      subtitle: `${media.type.charAt(0).toUpperCase() + media.type.slice(1)}${media.dateLabel ? ` · ${media.dateLabel}` : ""}`,
      sourceLabel: "Photos",
      bodyText: media.description || "",
      snippet:
        media.description || (media.tags?.length ? `Tags: ${media.tags.join(", ")}` : undefined),
      keywords: `photo image gallery video audio ${media.type} ${(media.tags || []).join(" ")}`,
      logo: media.thumbnailUrl || (media.type === "image" ? media.url : undefined),
      route: "/photos",
      startAppId: "app-photos",
      onOpen: () => launchRoute("/photos"),
      onOpenNewWindow: () => launchNewWin("/photos"),
    });
  }

  // 8. Live TV Channels & Live EPG Schedule
  for (const ch of channels || CHANNELS_DATA) {
    items.push({
      id: `channel-${ch.id}`,
      scope: "tv",
      kind: "channel",
      title: ch.name,
      subtitle: `${ch.category || "Live TV"}${ch.channelNumber ? ` · Ch ${ch.channelNumber}` : ""}`,
      sourceLabel: "Watch Live TV",
      keywords: `tv channel watch live ${ch.name} ${ch.shortName || ""} ${ch.category} ${ch.slug} ${ch.channelNumber || ""}`,
      logo: ch.logo,
      route: `/live-tv?channel=${ch.slug}`,
      startAppId: "app-watch",
      onOpen: () => {
        onSelectChannel(ch);
        launchRoute(`/live-tv?channel=${ch.slug}`);
      },
      onOpenNewWindow: () => {
        onSelectChannel(ch);
        launchNewWin(`/live-tv?channel=${ch.slug}`);
      },
    });
  }

  for (const prog of epgResults) {
    const matchedChannel = (channels || CHANNELS_DATA).find((c) => c.id === prog.channel.id);
    items.push({
      id: `epg-${prog.channel.id}-${prog.title}-${prog.startTime}`,
      scope: "tv",
      kind: "epg",
      title: prog.title,
      subtitle: `${prog.channel.name} · ${prog.startTime}–${prog.stopTime}`,
      sourceLabel: prog.isCurrent ? "On Air Now · EPG" : "EPG Schedule",
      snippet:
        prog.desc || `Broadcast on ${prog.channel.name} (${prog.startTime} - ${prog.stopTime})`,
      bodyText: prog.desc || "",
      keywords: `epg schedule broadcast tv program ${prog.title} ${prog.channel.name}`,
      logo: prog.channel.logo,
      route: `/live-tv?channel=${prog.channel.slug}`,
      startAppId: "app-watch",
      onOpen: () => {
        if (matchedChannel) onSelectChannel(matchedChannel);
        launchRoute(`/live-tv?channel=${prog.channel.slug}`);
      },
      onOpenNewWindow: () => {
        if (matchedChannel) onSelectChannel(matchedChannel);
        launchNewWin(`/live-tv?channel=${prog.channel.slug}`);
      },
    });
  }

  // 9. Feed / News Articles
  for (const art of NEWS_DATA) {
    const contentSource = Array.isArray(art.content)
      ? art.content.join(" ")
      : typeof art.content === "string"
        ? art.content
        : "";
    const plainBody = stripHtmlTags(contentSource || art.excerpt || "");
    const displayTitle = art.title.replace(/^#+\s*/, "").trim() || art.title;
    items.push({
      id: `news-${art.id}`,
      scope: "web",
      kind: "news",
      title: displayTitle,
      subtitle: `${art.category || "Feed"} · ${art.publishedAt || "Article"}`,
      sourceLabel: "Feed Article",
      bodyText: plainBody,
      snippet: art.excerpt || buildSnippetAroundMatch(plainBody, ""),
      keywords: `news article update blog feed ${art.category} ${displayTitle} ${(art.tags || []).join(" ")}`,
      logo: art.coverImage,
      route: `/article/${art.id}`,
      startAppId: "app-feed",
      onOpen: () => launchRoute(`/article/${art.id}`),
      onOpenNewWindow: () => launchNewWin(`/article/${art.id}`),
    });
  }

  return items;
}

export interface ExecuteAdvancedSearchOptions {
  query: string;
  mode: AdvancedSearchMatchMode;
  caseSensitive: boolean;
  includeSystemDev: boolean;
  sortBy: AdvancedSearchSort;
}

export interface ExecuteAdvancedSearchResult {
  results: AdvancedSearchItem[];
  countsByScope: Record<AdvancedSearchScope, number>;
  regexError: string | null;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parseRegexQuery(
  raw: string,
  caseSensitive: boolean,
): { regex: RegExp | null; error: string | null } {
  const trimmed = raw.trim();
  const literalMatch = trimmed.match(/^\/(.+)\/([gimsuy]*)$/);
  const pattern = literalMatch ? literalMatch[1]! : trimmed;
  let flags = literalMatch ? literalMatch[2]! : "";
  if (!caseSensitive && !flags.includes("i")) flags += "i";
  if (caseSensitive) flags = flags.replace(/i/g, "");
  try {
    return { regex: new RegExp(pattern, flags), error: null };
  } catch (err) {
    return {
      regex: null,
      error: err instanceof Error ? err.message : "Invalid regular expression",
    };
  }
}

export function executeAdvancedSearch(
  corpus: AdvancedSearchItem[],
  options: ExecuteAdvancedSearchOptions,
): ExecuteAdvancedSearchResult {
  const rawQuery = options.query.trim();
  const baseCounts: Record<AdvancedSearchScope, number> = {
    all: 0,
    apps: 0,
    settings: 0,
    files: 0,
    notes: 0,
    photos: 0,
    tv: 0,
    web: 0,
  };

  if (!rawQuery) {
    return { results: [], countsByScope: baseCounts, regexError: null };
  }

  const autoRegexLiteral = /^\/.+\/[gimsuy]*$/.test(rawQuery);
  const useRegex = options.mode === "regex" || autoRegexLiteral;
  let compiledRegex: RegExp | null = null;
  let exactWordRegex: RegExp | null = null;
  let regexError: string | null = null;

  if (useRegex) {
    const parsed = parseRegexQuery(rawQuery, options.caseSensitive);
    compiledRegex = parsed.regex;
    regexError = parsed.error;
    if (!compiledRegex) {
      return { results: [], countsByScope: baseCounts, regexError };
    }
  } else if (options.mode === "exact") {
    exactWordRegex = new RegExp(
      `\\b${escapeRegExp(rawQuery)}\\b`,
      options.caseSensitive ? "" : "i",
    );
  }

  const compareNorm = options.caseSensitive ? rawQuery : rawQuery.toLowerCase();
  const smartTokens = compareNorm.split(/\s+/).filter(Boolean);

  const scored: AdvancedSearchItem[] = [];

  for (const item of corpus) {
    if (item.isDevItem && !options.includeSystemDev) continue;

    const rawTitle = item.title || "";
    const rawSub = item.subtitle || "";
    const rawBody = item.bodyText || "";
    const rawKeys = item.keywords || "";
    const rawId = item.viveId || "";

    const titleCmp = options.caseSensitive ? rawTitle : rawTitle.toLowerCase();
    const subCmp = options.caseSensitive ? rawSub : rawSub.toLowerCase();
    const bodyCmp = options.caseSensitive ? rawBody : rawBody.toLowerCase();
    const keyCmp = options.caseSensitive ? rawKeys : rawKeys.toLowerCase();
    const idCmp = options.caseSensitive ? rawId : rawId.toLowerCase();

    let score = 0;
    let matchedField = "";

    if (useRegex && compiledRegex) {
      compiledRegex.lastIndex = 0;
      const inTitle = compiledRegex.test(rawTitle);
      compiledRegex.lastIndex = 0;
      const inId = rawId ? compiledRegex.test(rawId) : false;
      compiledRegex.lastIndex = 0;
      const inBody = rawBody ? compiledRegex.test(rawBody) : false;
      compiledRegex.lastIndex = 0;
      const inSub = compiledRegex.test(rawSub);
      compiledRegex.lastIndex = 0;
      const inKeys = compiledRegex.test(rawKeys);

      if (!inTitle && !inId && !inBody && !inSub && !inKeys) continue;
      if (inTitle) {
        score += 110;
        matchedField = "Title";
      } else if (inId) {
        score += 105;
        matchedField = "ID";
      } else if (inBody) {
        score += 75;
        matchedField = "Content";
      } else if (inSub) {
        score += 55;
        matchedField = "Metadata";
      } else {
        score += 35;
        matchedField = "Keywords";
      }
    } else if (options.mode === "exact" && exactWordRegex) {
      const inTitle = exactWordRegex.test(item.title);
      const inId = item.viveId ? exactWordRegex.test(item.viveId) : false;
      const inBody = item.bodyText ? exactWordRegex.test(item.bodyText) : false;
      const inSub = exactWordRegex.test(item.subtitle);
      const inKeys = exactWordRegex.test(item.keywords);

      if (!inTitle && !inId && !inBody && !inSub && !inKeys) continue;
      if (inTitle) {
        score += titleCmp === compareNorm ? 160 : 120;
        matchedField = "Title";
      } else if (inId) {
        score += 130;
        matchedField = "ID";
      } else if (inBody) {
        score += 80;
        matchedField = "Content";
      } else if (inSub) {
        score += 60;
        matchedField = "Metadata";
      } else {
        score += 40;
        matchedField = "Keywords";
      }
    } else {
      const combined = `${titleCmp} ${idCmp} ${subCmp} ${bodyCmp} ${keyCmp}`;
      if (!smartTokens.every((tok) => combined.includes(tok))) continue;

      if (titleCmp === compareNorm || idCmp === compareNorm) {
        score += 160;
        matchedField = idCmp === compareNorm ? "ID" : "Title";
      } else if (titleCmp.startsWith(compareNorm)) {
        score += 125;
        matchedField = "Title";
      } else if (titleCmp.includes(compareNorm)) {
        score += 95;
        matchedField = "Title";
      } else if (smartTokens.every((t) => titleCmp.includes(t))) {
        score += 85;
        matchedField = "Title";
      } else if (idCmp && smartTokens.some((t) => idCmp.includes(t))) {
        score += 100;
        matchedField = "ID";
      } else if (bodyCmp && smartTokens.some((t) => bodyCmp.includes(t))) {
        score += 65;
        matchedField = "Content";
      } else if (subCmp.includes(compareNorm)) {
        score += 55;
        matchedField = "Metadata";
      } else {
        score += 40;
        matchedField = "Keywords";
      }

      if (item.kind === "epg") score += 5;
      if (item.kind === "app" && !item.isUninstalledApp) score += 10;
      if (item.isUninstalledApp) score -= 20;
    }

    const dynamicSnippet =
      matchedField === "Content" && item.bodyText
        ? buildSnippetAroundMatch(item.bodyText, smartTokens[0] || compareNorm)
        : item.snippet;

    scored.push({
      ...item,
      snippet: dynamicSnippet,
      matchedField,
      score,
    });
    baseCounts.all += 1;
    baseCounts[item.scope] += 1;
  }

  // Append Web Search fallback results for non-empty queries
  const encodedQ = encodeURIComponent(rawQuery);
  const webFallbacks: AdvancedSearchItem[] = [
    {
      id: "web-google",
      scope: "web",
      kind: "web",
      title: `Search Google for "${rawQuery}"`,
      subtitle: "Web Search · google.com",
      sourceLabel: "Web Search",
      snippet: `Open Google search results for "${rawQuery}" in a new browser tab.`,
      keywords: rawQuery,
      externalUrl: `https://www.google.com/search?q=${encodedQ}`,
      matchedField: "Web",
      score: 12,
      onOpen: () =>
        window.open(`https://www.google.com/search?q=${encodedQ}`, "_blank", "noopener,noreferrer"),
    },
    {
      id: "web-coccoc",
      scope: "web",
      kind: "web",
      title: `Search Cốc Cốc for "${rawQuery}"`,
      subtitle: "Web Search · coccoc.com",
      sourceLabel: "Web Search",
      snippet: `Open Cốc Cốc search results for "${rawQuery}".`,
      keywords: rawQuery,
      externalUrl: `https://coccoc.com/search?query=${encodedQ}`,
      matchedField: "Web",
      score: 10,
      onOpen: () =>
        window.open(`https://coccoc.com/search?query=${encodedQ}`, "_blank", "noopener,noreferrer"),
    },
    {
      id: "web-bing",
      scope: "web",
      kind: "web",
      title: `Search Bing for "${rawQuery}"`,
      subtitle: "Web Search · bing.com",
      sourceLabel: "Web Search",
      snippet: `Open Microsoft Bing search results for "${rawQuery}".`,
      keywords: rawQuery,
      externalUrl: `https://www.bing.com/search?q=${encodedQ}`,
      matchedField: "Web",
      score: 8,
      onOpen: () =>
        window.open(`https://www.bing.com/search?q=${encodedQ}`, "_blank", "noopener,noreferrer"),
    },
  ];

  for (const wf of webFallbacks) {
    scored.push(wf);
    baseCounts.all += 1;
    baseCounts.web += 1;
  }

  scored.sort((a, b) => {
    if (options.sortBy === "title") {
      return a.title.localeCompare(b.title, undefined, { sensitivity: "base" });
    }
    if (options.sortBy === "category") {
      const sc = a.scope.localeCompare(b.scope);
      if (sc !== 0) return sc;
      return (b.score || 0) - (a.score || 0);
    }
    return (b.score || 0) - (a.score || 0) || a.title.localeCompare(b.title);
  });

  return { results: scored, countsByScope: baseCounts, regexError };
}
