import React, { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import { Monitor, Tv } from "lucide-react";
import type { Channel } from "../types";
import type { StartMenuAppItem } from "./WindowsStartMenu";

export const FLIP_LAUNCH_DURATION_MS = 650;
export const WIN8_TILE_COLORS_STORAGE_KEY = "sparkle_win8_tile_colors_v1";
export const WIN8_TILE_COLORS_UPDATED_EVENT = "sparkle:win8-tile-colors-updated";

export const METRO_TILE_COLORS: Record<string, string> = {
  "tile-desktop": "#1b1f24",
  "app-home": "#0086d1",
  "app-watch": "#d24726",
  "app-watch-metro": "#d24726",
  "app-files-new": "#0072c6",
  "app-file-explorer": "#0072c6",
  "app-clock": "#5133ab",
  "app-feed": "#ac193d",
  "app-direct-command": "#0072c6",
  "app-notes": "#008299",
  "app-messages": "#169c48",
  "app-finder": "#2f8ff5",
  "app-project-odion": "#5133ab",
  "app-settings-uwp": "#5b2be0",
  "app-store": "#008a00",
  "app-store-metro": "#008a00",
  "app-weather": "#0b5ba8",
  "app-task-manager": "#008a00",
  "app-photos": "#008299",
  "app-photos-metro": "#008299",
  "app-notepad": "#2b579a",
  "app-slateboard-metro": "#0072c6",
  "app-html-writer": "#d24726",
  "app-html-writer-metro": "#2b579a",
  "app-calculator": "#217346",
  "app-text-detector": "#2b579a",
  "app-screenbox": "#ac193d",
  "app-camera": "#8c0095",
  "app-camera-metro": "#8c0095",
  "app-craftmine": "#008a00",
  "app-draws": "#5133ab",
  "app-winui3": "#0078d4",
  "app-photopea": "#0f766e",
  "app-what-beats-rock": "#d97706",
  "app-yt-quicksaves": "#dc2626",
  "app-infinite-crafts": "#059669",
  "app-design-next-iphone": "#334155",
  "app-sandbox": "#0284c7",
  "app-spotify": "#16a34a",
  "app-eaglercraft": "#15803d",
  "app-google-workspace": "#2563eb",
  "app-element": "#0284c7",
  "app-cleanup-recovery": "#0f766e",
  "app-registry-editor": "#0369a1",
  "app-local-security-policy": "#1e40af",
  "app-control-panel": "#2563eb",
  "app-discord": "#4f46e5",
  "app-feedback": "#d24726",
  "app-feedback-metro": "#5133ab",
  "app-sodver": "#1e3a8a",
  "app-insider": "#7c3aed",
  sodver: "#1e3a8a",
};

export const TILE_BLOCK_COLOR_PRESETS: ReadonlyArray<{ id: string; label: string; hex: string }> = [
  { id: "cobalt", label: "Cobalt Blue", hex: "#0072c6" },
  { id: "sky", label: "Azure", hex: "#0086d1" },
  { id: "teal", label: "Teal", hex: "#008299" },
  { id: "emerald", label: "Emerald", hex: "#008a00" },
  { id: "forest", label: "Forest Green", hex: "#217346" },
  { id: "crimson", label: "Crimson", hex: "#ac193d" },
  { id: "tangerine", label: "Orange Red", hex: "#d24726" },
  { id: "magenta", label: "Magenta", hex: "#d9277a" },
  { id: "purple", label: "Metro Purple", hex: "#5133ab" },
  { id: "plum", label: "Plum", hex: "#8c0095" },
  { id: "navy", label: "Deep Navy", hex: "#0b3d70" },
  { id: "charcoal", label: "Charcoal", hex: "#1b1f24" },
];

export interface LaunchTransitionState {
  flipKey: string;
  rect: { left: number; top: number; width: number; height: number };
  bg: string;
  label: string;
  app?: StartMenuAppItem | undefined;
  mediumIcon?: React.ReactNode;
  largeIcon?: React.ReactNode;
  isDesktop: boolean;
  channel?: Channel | undefined;
}

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

let cachedTileColors: Record<string, string> | null = null;
const tileColorListeners = new Set<() => void>();

export function loadCustomTileColors(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(WIN8_TILE_COLORS_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const clean: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof k === "string" && typeof v === "string" && HEX_COLOR_RE.test(v)) {
        clean[k] = v;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function getTileColorsSnapshot(): Record<string, string> {
  if (cachedTileColors === null) {
    cachedTileColors = loadCustomTileColors();
  }
  return cachedTileColors;
}

export function saveCustomTileColors(nextColors: Record<string, string>): void {
  const clean: Record<string, string> = {};
  for (const [k, v] of Object.entries(nextColors)) {
    if (typeof k === "string" && typeof v === "string" && HEX_COLOR_RE.test(v)) {
      clean[k] = v;
    }
  }
  cachedTileColors = clean;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(WIN8_TILE_COLORS_STORAGE_KEY, JSON.stringify(clean));
      window.dispatchEvent(new CustomEvent(WIN8_TILE_COLORS_UPDATED_EVENT));
    } catch {
      // Ignore storage errors
    }
  }
  tileColorListeners.forEach((fn) => fn());
}

export function setCustomTileColor(tileId: string, hex: string | null): void {
  const current = { ...getTileColorsSnapshot() };
  if (hex === null || !HEX_COLOR_RE.test(hex)) {
    delete current[tileId];
  } else {
    current[tileId] = hex;
  }
  saveCustomTileColors(current);
}

export function resetCustomTileColors(): void {
  cachedTileColors = {};
  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem(WIN8_TILE_COLORS_STORAGE_KEY);
      window.dispatchEvent(new CustomEvent(WIN8_TILE_COLORS_UPDATED_EVENT));
    } catch {
      // Ignore storage errors
    }
  }
  tileColorListeners.forEach((fn) => fn());
}

export function getMetroTileColor(tileId: string, customColors?: Record<string, string>): string {
  const map = customColors ?? getTileColorsSnapshot();
  const custom = map[tileId];
  if (custom && HEX_COLOR_RE.test(custom)) {
    return custom;
  }
  return METRO_TILE_COLORS[tileId] ?? "#0072c6";
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === WIN8_TILE_COLORS_STORAGE_KEY || e.key === null) {
      cachedTileColors = loadCustomTileColors();
      tileColorListeners.forEach((fn) => fn());
    }
  });
}

function subscribeTileColors(listener: () => void): () => void {
  tileColorListeners.add(listener);
  return () => {
    tileColorListeners.delete(listener);
  };
}

const EMPTY_TILE_COLORS: Record<string, string> = {};

export function useCustomTileColors(): Record<string, string> {
  return useSyncExternalStore(subscribeTileColors, getTileColorsSnapshot, () => EMPTY_TILE_COLORS);
}

let startScreenFlipHandledAt = 0;

export function markStartScreenFlipHandled(): void {
  startScreenFlipHandledAt = Date.now();
}

export function consumeStartScreenFlipSkip(): boolean {
  if (!startScreenFlipHandledAt) return false;
  const elapsed = Date.now() - startScreenFlipHandledAt;
  startScreenFlipHandledAt = 0;
  return elapsed >= 0 && elapsed < 350;
}

export const MetroFlipLaunchOverlay: React.FC<{
  transition: LaunchTransitionState | null;
}> = ({ transition }) => {
  if (typeof document === "undefined" || !transition) return null;

  return createPortal(
    <div
      aria-hidden="true"
      data-metro-flip-overlay="true"
      style={{ perspective: "1400px" }}
      className="fixed inset-0 z-[99999] pointer-events-none overflow-hidden"
    >
      <motion.div
        key={transition.flipKey}
        initial={{
          left: transition.rect.left,
          top: transition.rect.top,
          width: transition.rect.width,
          height: transition.rect.height,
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
          duration: FLIP_LAUNCH_DURATION_MS / 1000,
          ease: [0.22, 1, 0.36, 1],
        }}
        style={{
          position: "fixed",
          transformStyle: "preserve-3d",
        }}
      >
        {/* Front Face (Tile face as it lifts off) */}
        <div
          style={{
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            backgroundColor: transition.bg,
          }}
          className="absolute inset-0 border border-white flex flex-col items-center justify-center overflow-hidden"
        >
          {transition.isDesktop ? (
            <Monitor className="w-10 h-10 text-white" />
          ) : transition.channel ? (
            transition.channel.logo ? (
              <img
                src={transition.channel.logo}
                alt={transition.channel.name}
                className="w-12 h-12 object-contain bg-white/95 p-1.5"
              />
            ) : (
              <Tv className="w-10 h-10 text-white" />
            )
          ) : transition.mediumIcon ? (
            transition.mediumIcon
          ) : transition.app ? (
            <div className="w-11 h-11 flex items-center justify-center shrink-0 [&_img]:!w-full [&_img]:!h-full [&_svg]:!w-full [&_svg]:!h-full [&_.fluent-3d-icon]:!w-full [&_.fluent-3d-icon]:!h-full">
              {transition.app.renderIcon("w-11 h-11")}
            </div>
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
            backgroundColor: transition.bg,
          }}
          className="absolute inset-0 flex flex-col items-center justify-center gap-5 overflow-hidden"
        >
          <div className="flex items-center justify-center">
            {transition.isDesktop ? (
              <Monitor className="w-24 h-24 text-white" strokeWidth={1.4} />
            ) : transition.channel ? (
              transition.channel.logo ? (
                <img
                  src={transition.channel.logo}
                  alt={transition.channel.name}
                  className="w-24 h-24 object-contain bg-white/95 p-2.5"
                />
              ) : (
                <Tv className="w-24 h-24 text-white" strokeWidth={1.4} />
              )
            ) : transition.largeIcon ? (
              transition.largeIcon
            ) : transition.app ? (
              <div className="w-24 h-24 flex items-center justify-center [&_img]:!w-full [&_img]:!h-full [&_svg]:!w-full [&_svg]:!h-full [&_.fluent-3d-icon]:!w-full [&_.fluent-3d-icon]:!h-full">
                {transition.app.renderIcon("w-24 h-24")}
              </div>
            ) : (
              <Monitor className="w-24 h-24 text-white" strokeWidth={1.4} />
            )}
          </div>
          <div className="text-[28px] sm:text-[34px] font-light tracking-[-0.01em] text-white px-6 text-center truncate max-w-[90vw]">
            {transition.label}
          </div>
        </div>
      </motion.div>
    </div>,
    document.body,
  );
};
