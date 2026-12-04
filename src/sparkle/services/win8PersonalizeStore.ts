import { useSyncExternalStore } from "react";

export type Win8PatternId = "floral" | "rings" | "chevrons" | "circuits" | "waves" | "solid";

export interface Win8PersonalizeState {
  backgroundColor: string;
  pattern: Win8PatternId;
  useDesktopWallpaper: boolean;
  appsOpenFullscreen: boolean;
  showLiveTiles: boolean;
  tileLiveModes: Record<string, boolean>;
}

export const WIN8_PERSONALIZE_STORAGE_KEY = "sparkle_win8_start_personalize_v1";
export const WIN8_PERSONALIZE_UPDATED_EVENT = "sparkle:win8-personalize-updated";
export const WIN8_TILES_STORAGE_KEY = "sparkle_win8_start_tiles_v3";
export const WIN8_TILES_RESET_EVENT = "sparkle:win8-tiles-reset";

export const WIN8_BG_COLORS: ReadonlyArray<{ id: string; label: string; hex: string }> = [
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

export const WIN8_PATTERNS: ReadonlyArray<{ id: Win8PatternId; label: string }> = [
  { id: "floral", label: "Botanical" },
  { id: "rings", label: "Rings" },
  { id: "chevrons", label: "Chevrons" },
  { id: "circuits", label: "Circuits" },
  { id: "waves", label: "Waves" },
  { id: "solid", label: "Solid" },
];

export const DEFAULT_WIN8_PERSONALIZE_STATE: Win8PersonalizeState = {
  backgroundColor: "#7e0404",
  pattern: "floral",
  useDesktopWallpaper: false,
  appsOpenFullscreen: false,
  showLiveTiles: true,
  tileLiveModes: {},
};

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function sanitizeTileLiveModes(raw: unknown): Record<string, boolean> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const clean: Record<string, boolean> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (typeof k === "string" && typeof v === "boolean") {
      clean[k] = v;
    }
  }
  return clean;
}

export function parseWin8PersonalizeState(raw: string | null): Win8PersonalizeState {
  if (!raw) {
    return {
      ...DEFAULT_WIN8_PERSONALIZE_STATE,
      tileLiveModes: {},
    };
  }
  try {
    const parsed = JSON.parse(raw) as Partial<Win8PersonalizeState>;
    const backgroundColor =
      typeof parsed.backgroundColor === "string" && HEX_COLOR_RE.test(parsed.backgroundColor)
        ? parsed.backgroundColor
        : DEFAULT_WIN8_PERSONALIZE_STATE.backgroundColor;
    const pattern: Win8PatternId = WIN8_PATTERNS.some((p) => p.id === parsed.pattern)
      ? (parsed.pattern as Win8PatternId)
      : DEFAULT_WIN8_PERSONALIZE_STATE.pattern;
    return {
      backgroundColor,
      pattern,
      useDesktopWallpaper: Boolean(parsed.useDesktopWallpaper),
      appsOpenFullscreen: Boolean(parsed.appsOpenFullscreen),
      showLiveTiles: parsed.showLiveTiles !== false,
      tileLiveModes: sanitizeTileLiveModes(parsed.tileLiveModes),
    };
  } catch {
    return {
      ...DEFAULT_WIN8_PERSONALIZE_STATE,
      tileLiveModes: {},
    };
  }
}

let cachedRawKey: string | null | undefined;
let cachedSnapshot: Win8PersonalizeState = {
  ...DEFAULT_WIN8_PERSONALIZE_STATE,
  tileLiveModes: {},
};
const listeners = new Set<() => void>();

export function getWin8PersonalizeState(): Win8PersonalizeState {
  if (typeof window === "undefined") {
    return DEFAULT_WIN8_PERSONALIZE_STATE;
  }
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(WIN8_PERSONALIZE_STORAGE_KEY);
  } catch {
    raw = null;
  }
  if (cachedRawKey === undefined || raw !== cachedRawKey) {
    cachedRawKey = raw;
    cachedSnapshot = parseWin8PersonalizeState(raw);
  }
  return cachedSnapshot;
}

export function saveWin8PersonalizeState(nextState: Win8PersonalizeState): Win8PersonalizeState {
  const clean: Win8PersonalizeState = {
    backgroundColor: HEX_COLOR_RE.test(nextState.backgroundColor)
      ? nextState.backgroundColor
      : DEFAULT_WIN8_PERSONALIZE_STATE.backgroundColor,
    pattern: WIN8_PATTERNS.some((p) => p.id === nextState.pattern)
      ? nextState.pattern
      : DEFAULT_WIN8_PERSONALIZE_STATE.pattern,
    useDesktopWallpaper: Boolean(nextState.useDesktopWallpaper),
    appsOpenFullscreen: Boolean(nextState.appsOpenFullscreen),
    showLiveTiles: nextState.showLiveTiles !== false,
    tileLiveModes: sanitizeTileLiveModes(nextState.tileLiveModes),
  };

  if (typeof window !== "undefined") {
    const serialized = JSON.stringify(clean);
    cachedRawKey = serialized;
    cachedSnapshot = clean;
    try {
      localStorage.setItem(WIN8_PERSONALIZE_STORAGE_KEY, serialized);
      window.dispatchEvent(new CustomEvent(WIN8_PERSONALIZE_UPDATED_EVENT));
    } catch {
      // Ignore storage errors
    }
  } else {
    cachedSnapshot = clean;
  }
  listeners.forEach((fn) => fn());
  return clean;
}

export function updateWin8PersonalizeState(
  patch: Partial<Win8PersonalizeState>,
): Win8PersonalizeState {
  const current = getWin8PersonalizeState();
  return saveWin8PersonalizeState({
    ...current,
    ...patch,
    tileLiveModes: patch.tileLiveModes ?? current.tileLiveModes,
  });
}

export function isTileLiveModeEnabled(tileId: string, state: Win8PersonalizeState): boolean {
  const override = state.tileLiveModes[tileId];
  if (typeof override === "boolean") {
    return override;
  }
  return state.showLiveTiles !== false;
}

export function toggleTileLiveMode(tileId: string): Win8PersonalizeState {
  const current = getWin8PersonalizeState();
  const nextLive = !isTileLiveModeEnabled(tileId, current);
  return saveWin8PersonalizeState({
    ...current,
    tileLiveModes: {
      ...current.tileLiveModes,
      [tileId]: nextLive,
    },
  });
}

export function setAllTilesLiveMode(enabled: boolean): Win8PersonalizeState {
  const current = getWin8PersonalizeState();
  return saveWin8PersonalizeState({
    ...current,
    showLiveTiles: enabled,
    tileLiveModes: {},
  });
}

export function resetWin8TileLayoutStorage(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(WIN8_TILES_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(WIN8_TILES_RESET_EVENT));
  } catch {
    // Ignore storage errors
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === WIN8_PERSONALIZE_STORAGE_KEY || e.key === null) {
      cachedRawKey = undefined;
      getWin8PersonalizeState();
      listeners.forEach((fn) => fn());
    }
  });
}

function subscribePersonalize(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useWin8PersonalizeState(): Win8PersonalizeState {
  return useSyncExternalStore(
    subscribePersonalize,
    getWin8PersonalizeState,
    () => DEFAULT_WIN8_PERSONALIZE_STATE,
  );
}
