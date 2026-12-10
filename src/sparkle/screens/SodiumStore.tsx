import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Gamepad2,
  Info,
  Package,
  Puzzle,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Snowflake,
  Sparkles,
  Trash2,
  UploadCloud,
  Wand2,
} from "lucide-react";
import { SpinningRing } from "../components/SpinningRing";
import { START_APP_ICONS } from "../components/StartAppIcons";
import { UnderConstructionModal } from "../components/UnderConstructionModal";
import type { StartAppDef } from "../data/startApps";
import { useSettings } from "../hooks/useSettings";
import {
  ADDON_CATALOG,
  installAddOn,
  uninstallAddOn,
  updateChristmasConfig,
  useChristmasHoliday,
  useInstalledAddOns,
  type AddOnDefinition,
} from "../services/addOnStore";
import {
  getOsAppCatalog,
  installApp,
  isAppUninstalled,
  isAppUninstallable,
  resetToDefaultApps,
  uninstallApp,
  useUninstalledAppIds,
} from "../services/appInstallStore";
import {
  resetAppPreferenceSection,
  updateAppPreferenceSection,
  useAppPreferences,
} from "../services/appPreferences";
import { pinActions } from "../services/pinStore";
import { showAppToast } from "../utils/toast";

export type StoreCategory = "Games" | "Essentials" | "Productivity" | "Entertainment";
export type StoreSection =
  | "home"
  | "creators"
  | "games"
  | "essentials"
  | "productivity"
  | "entertainment"
  | "addons"
  | "updates"
  | "settings";

interface SodiumStoreProps {
  navigate: (path: string, state?: unknown) => void;
  routeState?: unknown;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
}

interface StoreRouteState {
  appSection?: string;
  appId?: string;
  sectionNonce?: number;
}

export interface StoreAppMetadata {
  category: StoreCategory;
  publisher: string;
  sizeLabel: string;
  version: string;
  tagline: string;
  description: string;
  highlights: string[];
  featured?: boolean;
  bannerTone?: string;
}

export const STORE_APP_METADATA: Record<string, StoreAppMetadata> = {
  "app-craftmine": {
    category: "Games",
    publisher: "Sodium Interactive",
    sizeLabel: "142 MB",
    version: "1.21.4",
    tagline: "Sandbox voxel adventure built for Sodium OS",
    description:
      "Explore infinite blocky landscapes, gather resources, and build shelters directly inside a responsive browser-native voxel engine tuned for Sodium windows.",
    highlights: [
      "Real-time chunk terrain generation",
      "Block placement and mining controls",
      "Fullscreen and windowed desktop play",
    ],
    featured: true,
    bannerTone: "linear-gradient(135deg, #14532d 0%, #166534 52%, #064e3b 100%)",
  },
  "app-calculator": {
    category: "Essentials",
    publisher: "Sodium Essentials",
    sizeLabel: "18 MB",
    version: "11.2502",
    tagline: "Standard, scientific, and programmer calculations",
    description:
      "A clean Fluent Design calculator featuring expression history, keyboard entry, scientific functions, and compact desktop multitasking.",
    highlights: [
      "Standard and scientific calculation modes",
      "Tape history with quick recall",
      "Full physical keyboard support",
    ],
  },
  "app-camera": {
    category: "Essentials",
    publisher: "Sodium Media Lab",
    sizeLabel: "24 MB",
    version: "2025.4.1",
    tagline: "Capture crisp photos and video clips",
    description:
      "Use your connected webcam with real-time preview, timer options, grid framing overlays, and instant local gallery saving.",
    highlights: [
      "Live viewfinder with framing guides",
      "Photo capture and timer countdown",
      "Integrated preview strip",
    ],
  },
  "app-clock": {
    category: "Essentials",
    publisher: "Sodium Essentials",
    sizeLabel: "21 MB",
    version: "11.2503",
    tagline: "Focus sessions, alarms, timers, and world clock",
    description:
      "Stay on schedule with customizable focus timers, multi-city world clocks, lap-capable stopwatches, and desktop alarms.",
    highlights: [
      "Focus sessions with break intervals",
      "Multiple simultaneous countdown timers",
      "Pinned world clock cities",
    ],
  },
  "app-weather": {
    category: "Essentials",
    publisher: "Sodium Weather",
    sizeLabel: "26 MB",
    version: "4.54.1",
    tagline: "Live conditions, hourly outlook, and city forecasts",
    description:
      "Track temperature trends, precipitation chance, wind speed, and multi-day forecasts for saved cities with adaptive Fluent weather visuals.",
    highlights: [
      "Live hourly and 7-day forecast cards",
      "Multi-city saved locations",
      "Syncs with Widgets Dashboard weather card",
    ],
  },
  "app-files-new": {
    category: "Essentials",
    publisher: "Sodium Cloud Team",
    sizeLabel: "48 MB",
    version: "3.9.0",
    tagline: "Modern cloud & local file workspace",
    description:
      "Flow combines OneDrive-style cloud sync views, fast folder navigation, drag-and-drop uploads, and sharp Fluent Design surfaces.",
    highlights: [
      "Unified cloud & local disk views",
      "Context menus and quick file creation",
      "Sync status badges and inline previews",
    ],
    featured: true,
    bannerTone: "linear-gradient(135deg, #075985 0%, #0284c7 55%, #0f172a 100%)",
  },
  "app-text-detector": {
    category: "Essentials",
    publisher: "Sodium Vision",
    sizeLabel: "31 MB",
    version: "2.4.0",
    tagline: "Instant on-screen OCR capture & text extraction",
    description:
      "Screensight lets you highlight any area or scan the entire visible Sodium workspace to select, inspect, and copy text in one click.",
    highlights: [
      "Drag-region capture toolbar overlay",
      "One-click full-screen text scan",
      "Instant copy with Ctrl+C support",
    ],
    featured: true,
    bannerTone: "linear-gradient(135deg, #1e3a8a 0%, #1d4ed8 55%, #0f172a 100%)",
  },
  "app-file-explorer": {
    category: "Essentials",
    publisher: "Sodium System",
    sizeLabel: "54 MB",
    version: "27.1.0",
    tagline: "Tabbed file manager for drives, folders, and Desktop",
    description:
      "Manage Desktop, Documents, Downloads, Pictures, and Recycle Trash with merged titlebar tabs, details pane, and full drag-and-drop.",
    highlights: [
      "Merged titlebar tabs & breadcrumb bar",
      "Desktop and Recycle Trash synchronization",
      "Details & preview pane",
    ],
  },
  "app-direct-command": {
    category: "Essentials",
    publisher: "Sodium System",
    sizeLabel: "16 MB",
    version: "vNext",
    tagline: "System command shell, launcher, and ViVe feature CLI",
    description:
      "Execute `/task-run`, `/vivetool`, `/theme`, `/ui`, and shell recovery commands across multi-session tabs.",
    highlights: [
      "Command autocomplete & history",
      "ViVe feature flag management",
      "Desktop shell recovery support",
    ],
  },
  "app-task-manager": {
    category: "Essentials",
    publisher: "Sodium System",
    sizeLabel: "22 MB",
    version: "27.1.0",
    tagline: "Processes, performance telemetry, and window control",
    description:
      "Inspect active Sodium app windows, monitor simulated resource usage, focus or close processes, and manage shell state.",
    highlights: [
      "Live active window & process table",
      "CPU, memory, and disk visualizations",
      "Quick end-task and shell restart tools",
    ],
  },
  "app-project-odion": {
    category: "Essentials",
    publisher: "Sodium System",
    sizeLabel: "44 MB",
    version: "27.1.0",
    tagline: "Core system, personalization, accounts, and apps hub",
    description:
      "Configure Sodium OS themes, wallpapers, taskbar layout, Bluetooth & network settings, accounts, and installed applications.",
    highlights: [
      "Required core OS settings experience",
      "Real-time personalization & wallpapers",
      "Protected system component",
    ],
  },
  "app-store": {
    category: "Essentials",
    publisher: "Sodium System",
    sizeLabel: "38 MB",
    version: "22503.1401",
    tagline: "Install optional apps, browse categories, and manage updates",
    description:
      "Sodium Store is the official WinUI 3 app marketplace for Sodium OS. Discover essential utilities, productivity suites, entertainment, and games.",
    highlights: [
      "One-click install & uninstall management",
      "Category discovery & instant search",
      "Protected core system store",
    ],
  },
  "app-home": {
    category: "Essentials",
    publisher: "Sodium System",
    sizeLabel: "28 MB",
    version: "27.1.0",
    tagline: "Interactive guide to Sodium OS features and apps",
    description:
      "Explore Start, Taskbar, Widgets, snapping, and interactive walkthroughs for every built-in Sodium experience.",
    highlights: [
      "Interactive OS showcase panels",
      "Complete A–Z app documentation",
      "Keyboard shortcuts reference",
    ],
  },
  "app-search": {
    category: "Essentials",
    publisher: "Sodium System",
    sizeLabel: "14 MB",
    version: "27.1.0",
    tagline: "Universal search across apps, settings, and media",
    description:
      "Find installed apps, channels, notes, and system shortcuts in a single unified view.",
    highlights: ["Instant keyword matching", "Channel and note results", "Keyboard navigation"],
  },
  "app-feedback": {
    category: "Essentials",
    publisher: "Sodium System",
    sizeLabel: "19 MB",
    version: "2.1.0",
    tagline: "Share suggestions and track community feedback",
    description: "Submit bug reports, feature ideas, and browse community feedback cards.",
    highlights: ["Create feedback posts", "Browse community topics", "Track your submissions"],
  },
  "app-sodver": {
    category: "Essentials",
    publisher: "Sodium System",
    sizeLabel: "8 MB",
    version: "vNext",
    tagline: "View Sodium OS build and Insider evaluation info",
    description: "Displays current Sodium OS version, build number, and platform credits.",
    highlights: ["Build vNext details", "License & Insider status", "Quick system overview"],
  },
  "app-insider": {
    category: "Essentials",
    publisher: "Sodium Lab",
    sizeLabel: "12 MB",
    version: "vNext-dev",
    tagline: "Experimental developer channels and lab tools",
    description: "Access Insider testing streams and experimental preview capabilities.",
    highlights: ["Developer testing channels", "Lab preview toggles", "Insider diagnostics"],
  },
  "app-notepad": {
    category: "Productivity",
    publisher: "Sodium Productivity",
    sizeLabel: "19 MB",
    version: "11.2504",
    tagline: "Tabbed plain text and Markdown editor",
    description:
      "Slateboard gives you fast multi-tab writing, live Markdown formatting, Find & Replace, character/word counts, and Flow Explorer file integration.",
    highlights: [
      "Merged WinUI 3 titlebar tabs",
      "Formatted Markdown & split preview",
      "Open from and save to Flow Explorer",
    ],
    featured: true,
    bannerTone: "linear-gradient(135deg, #0c4a6e 0%, #0369a1 52%, #1e293b 100%)",
  },
  "app-notes": {
    category: "Productivity",
    publisher: "Sodium Productivity",
    sizeLabel: "64 MB",
    version: "4.8.2",
    tagline: "Rich documents, slides, and structured tables",
    description:
      "Create structured notebooks, rich text documents, presentations, and tabular sheets saved safely across sessions.",
    highlights: [
      "Rich text, slides, and table modes",
      "Unsaved-change protection",
      "Local persistent library",
    ],
  },
  "app-html-writer": {
    category: "Productivity",
    publisher: "Sodium DevTools",
    sizeLabel: "34 MB",
    version: "2.3.1",
    tagline: "Live split-pane HTML, CSS, and JS coding studio",
    description:
      "Write HTML/CSS/JS side-by-side with live sandboxed rendering, starter templates, and Flow Explorer saving.",
    highlights: [
      "Split studio, Code, and Preview views",
      "Ready-to-use UI templates",
      "Instant save & desktop shortcuts",
    ],
  },
  "app-draws": {
    category: "Productivity",
    publisher: "Sodium Creative",
    sizeLabel: "29 MB",
    version: "3.1.0",
    tagline: "Freehand sketching, diagrams, and digital ink",
    description:
      "Sketch diagrams, paint freehand strokes, erase cleanly, and export PNG artwork with low-latency ink rendering.",
    highlights: [
      "Customizable pen size and palette",
      "Undo / redo stroke stack",
      "PNG artwork export",
    ],
  },
  "app-photopea": {
    category: "Productivity",
    publisher: "Photopea Studio",
    sizeLabel: "85 MB",
    version: "5.7",
    tagline: "Layered PSD, vector, and photo retouching editor",
    description:
      "Edit PSD layers, masks, typography, and raster graphics right inside a Sodium desktop window.",
    highlights: [
      "PSD, XCF, Sketch, PNG, SVG support",
      "Full layer & adjustment workflow",
      "Seamless windowed multitasking",
    ],
  },
  "app-what-beats-rock": {
    category: "Games",
    publisher: "WhatBeatsRock",
    sizeLabel: "18 MB",
    version: "1.4.0",
    tagline: "Endless creative AI rock-paper-scissors duel",
    description:
      "Test your creativity by typing anything that can defeat the current item and build the longest winning chain.",
    highlights: [
      "Instant web game inside Sodium window",
      "Endless creative matchups",
      "Fullscreen & quick reload toolbar",
    ],
  },
  "app-yt-quicksaves": {
    category: "Essentials",
    publisher: "YTSave Tools",
    sizeLabel: "22 MB",
    version: "3.2.0",
    tagline: "Fast online video & audio clip downloader",
    description:
      "Save supported video and audio streams quickly from URLs right inside a dedicated Sodium desktop tab.",
    highlights: [
      "Quick format selection",
      "Embedded web tool with external fallback",
      "Lightweight browser window",
    ],
  },
  "app-infinite-crafts": {
    category: "Games",
    publisher: "Neal.fun",
    sizeLabel: "28 MB",
    version: "2.0.1",
    tagline: "Combine elements endlessly to discover new creations",
    description:
      "Start with Earth, Water, Fire, and Wind and combine concepts infinitely to unlock first discoveries.",
    highlights: [
      "Infinite element combinations",
      "First-discovery tracking",
      "Fullscreen desktop play",
    ],
  },
  "app-design-next-iphone": {
    category: "Games",
    publisher: "Neal.fun",
    sizeLabel: "32 MB",
    version: "1.2.0",
    tagline: "Build, customize, and price your own next-gen iPhone",
    description:
      "Snap cameras, ports, pro dials, handles, and wild hardware onto an interactive 3D phone chassis and launch it on stage.",
    highlights: [
      "Interactive 3D phone builder",
      "Dozens of playful hardware parts",
      "Instant keynote reveal",
    ],
  },
  "app-sandbox": {
    category: "Essentials",
    publisher: "Sodium Hypervisor",
    sizeLabel: "256 MB",
    version: "27.1 VM",
    tagline: "Virtual machine running a full isolated Sodium OS session",
    description:
      "Boot a live Sodium OS guest virtual machine right inside a desktop window with pause, resume, restart, and power controls.",
    highlights: [
      "Full Sodium OS guest inside a VM window",
      "Pause, reboot, and power controls",
      "Nested virtualization guard built in",
    ],
    featured: true,
    bannerTone: "linear-gradient(135deg, #0c4a6e 0%, #0284c7 52%, #1e1b4b 100%)",
  },
  "app-spotify": {
    category: "Entertainment",
    publisher: "Spotify AB",
    sizeLabel: "62 MB",
    version: "Web Player",
    tagline: "Stream music, playlists, and podcasts",
    description:
      "Access Spotify Web Player directly from Sodium OS with integrated window controls and one-click external browser handoff.",
    highlights: [
      "Quick access to playlists & podcasts",
      "Embedded player & external window launch",
      "Taskbar & Start menu pinning",
    ],
  },
  "app-eaglercraft": {
    category: "Games",
    publisher: "Eaglercraft Web",
    sizeLabel: "118 MB",
    version: "1.8.8 / 1.12",
    tagline: "Classic voxel sandbox survival & creative worlds in browser",
    description:
      "Jump straight into classic browser-powered block building, survival adventures, and local/server worlds.",
    highlights: [
      "Runs directly inside a Sodium window",
      "Fullscreen mode for keyboard & mouse capture",
      "Quick reload toolbar",
    ],
  },
  "app-google-workspace": {
    category: "Productivity",
    publisher: "Google LLC",
    sizeLabel: "45 MB",
    version: "Cloud Suite",
    tagline: "Docs, Sheets, Slides, Drive, and team collaboration hub",
    description:
      "Launch Google Workspace from Sodium OS to access cloud collaboration tools, documents, spreadsheets, and meetings.",
    highlights: [
      "Central hub for Workspace apps",
      "Window toolbar with external tab handoff",
      "Clean Fluent desktop integration",
    ],
  },
  "app-element": {
    category: "Essentials",
    publisher: "Sodium Browser Team",
    sizeLabel: "94 MB",
    version: "128.0.2",
    tagline: "WinUI 3 internet browser with Mica tabs, favorites, history, and downloads",
    description:
      "Browse the open web with integrated Mica titlebar tabs, omnibox search routing, favorites bar, browsing history, and privacy tracking prevention.",
    highlights: [
      "Edge-inspired WinUI 3 merged tab strip",
      "Omnibox URL and multi-engine web search",
      "Built-in Bookmarks, History, Downloads, and Settings",
    ],
    featured: true,
    bannerTone: "linear-gradient(135deg, #0369a1 0%, #0284c7 52%, #0f172a 100%)",
  },
  "app-cleanup-recovery": {
    category: "Essentials",
    publisher: "Sodium System",
    sizeLabel: "29 MB",
    version: "27.1.0",
    tagline: "Unified Disk Cleanup, Recovery Drives, and System Restore utility",
    description:
      "Reclaim disk space from Recycle Trash and browser cache, build bootable Recovery Drives, and save or restore system checkpoints.",
    highlights: [
      "Real Recycle Trash & Element cache cleanup",
      "Step-by-step Recovery Drive builder",
      "Live System Restore snapshot checkpoints",
    ],
  },
  "app-registry-editor": {
    category: "Productivity",
    publisher: "Sodium System",
    sizeLabel: "19 MB",
    version: "27.1.0",
    tagline: "WinUI 3 registry key explorer, value editor, and live OS bridge",
    description:
      "Inspect and modify HKEY hives, edit REG_SZ and REG_DWORD values with instant personalization sync, and export .reg branches.",
    highlights: [
      "Full HKEY hive navigation tree",
      "Live Personalization registry sync",
      "Standard .reg branch export",
    ],
  },
  "app-local-security-policy": {
    category: "Productivity",
    publisher: "Sodium System",
    sizeLabel: "22 MB",
    version: "27.1.0",
    tagline: "Configure password, lockout, audit, and firewall baseline policies",
    description:
      "Manage account policies, local audit logs, user rights assignments, and Windows Defender Firewall profiles with policy explanations.",
    highlights: [
      "Editable baseline & security properties",
      "Built-in Explain policy guidance tab",
      "Export policy templates (.inf)",
    ],
  },
  "app-control-panel": {
    category: "Essentials",
    publisher: "Sodium System",
    sizeLabel: "35 MB",
    version: "6.1.7601",
    tagline: "Classic Windows Vista / 7 Aero Control Panel with full OS controls",
    description:
      "Configure wallpapers, programs, accounts, sound, network, updates, and ease of access using authentic glossy Windows 7 Aero chrome and icons.",
    highlights: [
      "Authentic Vista / Windows 7 Aero interface",
      "Bespoke glossy Aero icon suite",
      "Backed by live Sodium OS settings stores",
    ],
  },
  "app-winui3": {
    category: "Productivity",
    publisher: "Sodium UI Team",
    sizeLabel: "41 MB",
    version: "2.6.0",
    tagline: "Interactive Fluent Design & WinUI 3 controls gallery",
    description:
      "Preview buttons, toggles, sliders, dialogs, progress rings, and Fluent 3D iconography implemented across Sodium OS.",
    highlights: [
      "Interactive Fluent control demos",
      "Complete 3D & Fluent icon explorer",
      "Light and Dark Mica theme tests",
    ],
  },
  "app-watch": {
    category: "Entertainment",
    publisher: "Sodium Media",
    sizeLabel: "36 MB",
    version: "5.2.0",
    tagline: "Live TV streams, channels, and playlists",
    description:
      "Stream live TV channels with picture-in-picture playback, category filters, custom M3U playlists, and favorite channels.",
    highlights: [
      "Multi-category channel guide",
      "Favorites and custom stream import",
      "Adaptive video player controls",
    ],
  },
  "app-watch-metro": {
    category: "Entertainment",
    publisher: "Sodium Metro Apps",
    sizeLabel: "24 MB",
    version: "8.1.2026",
    tagline: "Immersive Windows 8 Metro full-screen live TV theater",
    description:
      "Stream live TV channels edge-to-edge in a sharp-cornered Windows 8 Metro panorama guide with quick channel flipping and EPG schedule.",
    highlights: [
      "Full-screen edge-to-edge Metro playback",
      "Panorama category channel switcher",
      "Syncs custom channels and EPG data",
    ],
  },
  "app-camera-metro": {
    category: "Essentials",
    publisher: "Sodium Metro Apps",
    sizeLabel: "18 MB",
    version: "8.1.2026",
    tagline: "Full-screen Windows 8 Metro camera viewfinder",
    description:
      "Capture crisp photos directly from your connected camera in a sleek dark Metro viewfinder with bottom App Bar controls.",
    highlights: [
      "Edge-to-edge live webcam viewfinder",
      "Sharp Metro App Bar filters, timer & grid",
      "Instant save to Photos and Camera Rolls",
    ],
  },
  "app-store-metro": {
    category: "Essentials",
    publisher: "Sodium Metro Apps",
    sizeLabel: "22 MB",
    version: "8.1.2026",
    tagline: "Classic Windows 8 horizontal Metro app marketplace",
    description:
      "Browse Featured spotlight, Games, Essentials, Productivity, and Entertainment horizontally in authentic Windows 8 Store panorama style.",
    highlights: [
      "Horizontal Windows 8 Store panorama",
      "Synced installs & updates with Sodium Store",
      "Full-screen tile catalog browsing",
    ],
  },
  "app-photos-metro": {
    category: "Entertainment",
    publisher: "Sodium Metro Apps",
    sizeLabel: "32 MB",
    version: "8.1.2026",
    tagline: "Immersive full-screen Windows 8 Metro photo & memory hub",
    description:
      "Browse photos, favorites, albums, and folders across a dramatic dark-and-teal Windows 8 panorama with full-screen lightbox viewing.",
    highlights: [
      "Horizontal Metro photo panorama & pivots",
      "Synced IndexedDB Photos library & import",
      "Full-screen lightbox and favorites",
    ],
  },
  "app-html-writer-metro": {
    category: "Productivity",
    publisher: "Sodium Metro Apps",
    sizeLabel: "20 MB",
    version: "8.1.2026",
    tagline: "Full-screen Windows 8 Metro HTML, CSS, and JS coding studio",
    description:
      "Author HTML, CSS, and JavaScript in a full-screen Metro split studio synced with your HTML Writer workspace.",
    highlights: [
      "Shared HTML Writer project storage",
      "Full-screen split Code & Live Preview",
      "Starter templates & console output",
    ],
  },
  "app-feedback-metro": {
    category: "Essentials",
    publisher: "Sodium Metro Apps",
    sizeLabel: "14 MB",
    version: "8.1.2026",
    tagline: "Full-screen Metro hub for bug reports, ideas & community votes",
    description:
      "Submit suggestions, report issues, and vote on community feedback inside a vibrant Windows 8 Metro purple panorama.",
    highlights: [
      "Shared storage with Feedback Hub",
      "Metro Panorama sections & votes",
      "One-click Build vNext diagnostics",
    ],
  },
  "app-slateboard-metro": {
    category: "Productivity",
    publisher: "Sodium Metro Apps",
    sizeLabel: "15 MB",
    version: "8.1.2026",
    tagline: "Distraction-free full-screen Metro text & Markdown studio",
    description:
      "Focus on writing with Slateboard Metro — full-screen edge-to-edge Markdown & plain text workspace synced with Slateboard tabs.",
    highlights: [
      "Shared drafts & tabs with Slateboard",
      "Distraction-free Metro App Bar",
      "Split Markdown preview & Find/Replace",
    ],
  },
  "app-screenbox": {
    category: "Entertainment",
    publisher: "Screenbox Labs",
    sizeLabel: "52 MB",
    version: "0.18.0",
    tagline: "Modern Fluent media player for video & audio",
    description:
      "Play local videos, audio tracks, and linked media files with clean transport controls and playlist support.",
    highlights: [
      "Opens desktop and explorer media files",
      "Subtitle & playback speed controls",
      "Minimal distraction-free player",
    ],
  },
  "app-photos": {
    category: "Entertainment",
    publisher: "Sodium Media Lab",
    sizeLabel: "68 MB",
    version: "2025.1103",
    tagline: "Organize photos, albums, favorites, and memories",
    description:
      "Browse imported photos and videos by timeline, folders, or favorites with a high-contrast lightbox viewer.",
    highlights: [
      "Timeline, Albums, and Favorites views",
      "Device media import support",
      "Slideshow & lightbox inspection",
    ],
  },
  "app-feed": {
    category: "Entertainment",
    publisher: "Sodium Editorial",
    sizeLabel: "15 MB",
    version: "3.0.4",
    tagline: "Sodium Insider release notes, articles, and changelogs",
    description:
      "Read platform updates, design deep dives, and release changelogs with text-to-speech and word search tools.",
    highlights: [
      "Insider & release category filters",
      "Built-in changelog reader",
      "Article search & audio narration",
    ],
  },
  "app-discord": {
    category: "Entertainment",
    publisher: "Discord Inc.",
    sizeLabel: "12 MB",
    version: "Web Link",
    tagline: "Join the official Sodium community server",
    description:
      "Connect with fellow insiders, share screenshots, request features, and chat directly in the Sodium community server.",
    highlights: [
      "Official community invite link",
      "Insider build discussions",
      "Direct external launch",
    ],
  },
  "app-channels": {
    category: "Entertainment",
    publisher: "Sodium Media",
    sizeLabel: "14 MB",
    version: "5.2.0",
    tagline: "Full directory of live Watch channels",
    description: "Browse and jump to any channel in the live directory.",
    highlights: ["Quick channel directory", "Category grouping", "Instant launch"],
  },
  "app-favorites": {
    category: "Entertainment",
    publisher: "Sodium Media",
    sizeLabel: "10 MB",
    version: "5.2.0",
    tagline: "Saved favorite TV channels",
    description: "Quick access to your pinned Watch channels.",
    highlights: ["Synced favorites list", "One-click playback", "Pinned channel view"],
  },
};

export function getMetadataForApp(app: StartAppDef): StoreAppMetadata {
  const found = STORE_APP_METADATA[app.id];
  if (found) return found;
  return {
    category: "Essentials",
    publisher: "Sodium OS",
    sizeLabel: "24 MB",
    version: "1.0.0",
    tagline: "Built for Sodium OS",
    description: `${app.label} is an application designed for Sodium OS with WinUI 3 styling.`,
    highlights: ["WinUI 3 desktop integration", "Light and Dark theme support"],
  };
}

function asStoreRouteState(value: unknown): StoreRouteState {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as StoreRouteState;
  }
  return {};
}

function normalizeSection(rawSection?: string): StoreSection {
  switch (rawSection) {
    case "creators":
    case "games":
    case "essentials":
    case "productivity":
    case "entertainment":
    case "addons":
    case "updates":
    case "settings":
    case "home":
      return rawSection;
    default:
      return "home";
  }
}

const STORE_SLIDE_EASE = [0.16, 1, 0.3, 1] as const;
const STORE_EXIT_EASE = [0.4, 0, 1, 1] as const;

export const SodiumStore: React.FC<SodiumStoreProps> = ({
  navigate,
  routeState,
  searchQuery = "",
  onSearchChange,
}) => {
  const { settings, updateSetting } = useSettings();
  const isDark = settings.theme !== "light";
  const reduceMotion = settings.reduceAllMotion;
  const uninstalledAppIds = useUninstalledAppIds();
  const installedAddOnIds = useInstalledAddOns();
  const { config: christmasConfig } = useChristmasHoliday();
  const storePrefs = useAppPreferences().store;

  const rootRef = useRef<HTMLDivElement | null>(null);
  const parsedRouteState = useMemo(() => asStoreRouteState(routeState), [routeState]);
  const activeSection = normalizeSection(parsedRouteState.appSection);

  const [selectedAppId, setSelectedAppId] = useState<string | null>(parsedRouteState.appId || null);
  const [homeFilter, setHomeFilter] = useState<"all" | "available" | "installed">("all");
  const [heroIndex, setHeroIndex] = useState(0);
  const [installProgress, setInstallProgress] = useState<Record<string, number>>({});
  const [isCheckingUpdates, setIsCheckingUpdates] = useState(false);
  const [availableUpdates, setAvailableUpdates] = useState<string[]>([]);
  const [updatingAppIds, setUpdatingAppIds] = useState<Record<string, boolean>>({});
  const [lastUpdateCheckLabel, setLastUpdateCheckLabel] = useState<string>("Not checked yet");
  const [aboutExpanded, setAboutExpanded] = useState(false);
  const [isCreatorConstructionOpen, setIsCreatorConstructionOpen] = useState(false);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    if (parsedRouteState.appId) {
      setSelectedAppId(parsedRouteState.appId);
    }
  }, [parsedRouteState.appId]);

  // Clear detail view when user switches sidebar sections
  useEffect(() => {
    if (!parsedRouteState.appId) {
      setSelectedAppId(null);
    }
  }, [activeSection, parsedRouteState.sectionNonce, parsedRouteState.appId]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearInterval(id));
      timersRef.current = [];
    };
  }, []);

  const catalog = useMemo(() => {
    return getOsAppCatalog({ includeDevOnly: Boolean(settings.developerMode) })
      .filter((app) => app.id !== "app-channels" && app.id !== "app-favorites")
      .map((app) => ({
        app,
        meta: getMetadataForApp(app),
      }));
  }, [settings.developerMode]);

  const installedCount = useMemo(
    () => catalog.filter((item) => !isAppUninstalled(item.app.id, uninstalledAppIds)).length,
    [catalog, uninstalledAppIds],
  );
  const availableCount = catalog.length - installedCount;

  const spotlightItems = useMemo(() => {
    const preferredIds = ["app-craftmine", "app-files-new", "app-notepad", "app-text-detector"];
    const found = preferredIds
      .map((id) => catalog.find((item) => item.app.id === id))
      .filter((x): x is { app: StartAppDef; meta: StoreAppMetadata } => Boolean(x));
    return found.length > 0 ? found : catalog.slice(0, 3);
  }, [catalog]);

  const activeHero = spotlightItems[heroIndex % Math.max(1, spotlightItems.length)];

  const handleInstallApp = (app: StartAppDef) => {
    if (!isAppUninstalled(app.id, uninstalledAppIds) || installProgress[app.id] !== undefined) {
      return;
    }

    setInstallProgress((prev) => ({ ...prev, [app.id]: 12 }));
    let currentPct = 12;
    const intervalId = window.setInterval(() => {
      currentPct = Math.min(100, currentPct + 29);
      setInstallProgress((prev) => ({ ...prev, [app.id]: currentPct }));
      if (currentPct >= 100) {
        window.clearInterval(intervalId);
        installApp(app.id);
        setInstallProgress((prev) => {
          const next = { ...prev };
          delete next[app.id];
          return next;
        });
        if (storePrefs.notifyOnInstall) {
          showAppToast(`${app.label} is installed and ready to open`, {
            appName: "Sodium Store",
          });
        }
      }
    }, 140);
    timersRef.current.push(intervalId);
  };

  const handleUninstallApp = (app: StartAppDef) => {
    if (!isAppUninstallable(app)) {
      showAppToast(`${app.label} is a required system app and cannot be uninstalled`, {
        appName: "Sodium Store",
      });
      return;
    }
    uninstallApp(app.id);
    if (app.route) {
      pinActions.unpinFromTaskbar(app.route);
    }
    showAppToast(`Uninstalled ${app.label}`, { appName: "Sodium Store" });
  };

  const handleOpenApp = (app: StartAppDef) => {
    if (app.externalUrl) {
      showAppToast(`External link: ${app.externalUrl}`, { appName: app.label });
      return;
    }
    if (app.route) {
      navigate(app.route);
    }
  };

  const handleCheckForUpdates = () => {
    if (isCheckingUpdates) return;
    setIsCheckingUpdates(true);
    const timer = window.setTimeout(() => {
      const installedNonStore = catalog
        .filter(
          (item) =>
            !isAppUninstalled(item.app.id, uninstalledAppIds) && item.app.id !== "app-store",
        )
        .slice(0, 3)
        .map((item) => item.app.id);
      setAvailableUpdates(installedNonStore);
      setIsCheckingUpdates(false);
      setLastUpdateCheckLabel(
        new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      );
      showAppToast(
        installedNonStore.length > 0
          ? `${installedNonStore.length} app updates available`
          : "All installed apps are up to date",
        { appName: "Sodium Store" },
      );
    }, 700);
    timersRef.current.push(timer);
  };

  const handleApplyUpdate = (appId: string, label: string) => {
    setUpdatingAppIds((prev) => ({ ...prev, [appId]: true }));
    const timer = window.setTimeout(() => {
      setUpdatingAppIds((prev) => {
        const next = { ...prev };
        delete next[appId];
        return next;
      });
      setAvailableUpdates((prev) => prev.filter((id) => id !== appId));
      showAppToast(`Updated ${label} to the latest version`, { appName: "Sodium Store" });
    }, 550);
    timersRef.current.push(timer);
  };

  const handleUpdateAll = () => {
    availableUpdates.forEach((id) => {
      const entry = catalog.find((item) => item.app.id === id);
      if (entry) handleApplyUpdate(id, entry.app.label);
    });
  };

  const handleInstallAllMissing = () => {
    const missing = catalog.filter((item) => isAppUninstalled(item.app.id, uninstalledAppIds));
    if (missing.length === 0) return;
    missing.forEach((item) => installApp(item.app.id));
    showAppToast(`Installed ${missing.length} apps`, { appName: "Sodium Store" });
  };

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const filteredCatalog = useMemo(() => {
    return catalog.filter(({ app, meta }) => {
      if (trimmedQuery) {
        return (
          app.label.toLowerCase().includes(trimmedQuery) ||
          app.keywords.toLowerCase().includes(trimmedQuery) ||
          meta.category.toLowerCase().includes(trimmedQuery) ||
          meta.publisher.toLowerCase().includes(trimmedQuery) ||
          meta.tagline.toLowerCase().includes(trimmedQuery)
        );
      }

      if (activeSection === "games") return meta.category === "Games";
      if (activeSection === "essentials") return meta.category === "Essentials";
      if (activeSection === "productivity") return meta.category === "Productivity";
      if (activeSection === "entertainment") return meta.category === "Entertainment";

      const isUninstalled = isAppUninstalled(app.id, uninstalledAppIds);
      if (homeFilter === "available" && !isUninstalled) return false;
      if (homeFilter === "installed" && isUninstalled) return false;
      return true;
    });
  }, [catalog, trimmedQuery, activeSection, homeFilter, uninstalledAppIds]);

  const selectedEntry = useMemo(
    () => (selectedAppId ? (catalog.find((item) => item.app.id === selectedAppId) ?? null) : null),
    [catalog, selectedAppId],
  );

  const surfaceCardClass = isDark
    ? "bg-[#2c3037]/90 hover:bg-[#353a42] border border-white/[0.08]"
    : "bg-white/90 hover:bg-white border border-black/[0.07] shadow-xs";

  const secondaryBtnClass = isDark
    ? "bg-white/[0.08] hover:bg-white/[0.14] text-white border border-white/[0.1]"
    : "bg-black/[0.05] hover:bg-black/[0.09] text-[#111827] border border-black/[0.08]";

  const primaryBtnClass = isDark
    ? "bg-[#4cc2ff] hover:bg-[#6bd0ff] active:bg-[#3bb2ef] text-[#0b1116]"
    : "bg-[#0067b8] hover:bg-[#106ebe] active:bg-[#005a9e] text-white";

  const renderAppCard = ({ app, meta }: { app: StartAppDef; meta: StoreAppMetadata }) => {
    const uninstalled = isAppUninstalled(app.id, uninstalledAppIds);
    const progress = installProgress[app.id];
    const isInstalling = progress !== undefined;
    const uninstallable = isAppUninstallable(app);
    const renderIcon = START_APP_ICONS[app.id];

    return (
      <div
        key={app.id}
        data-store-app-card={app.id}
        onClick={() => setSelectedAppId(app.id)}
        className={`group rounded-[8px] p-4 flex flex-col justify-between gap-3.5 transition-colors cursor-pointer ${surfaceCardClass}`}
      >
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-[8px] bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-center shrink-0">
            {renderIcon ? (
              renderIcon("w-8 h-8")
            ) : (
              <Package className="w-6 h-6 text-[#0078d4] dark:text-[#4cc2ff]" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[14px] font-semibold text-[#111827] dark:text-white truncate">
                {app.label}
              </h3>
            </div>
            <p className="text-[12px] text-[#6b7280] dark:text-white/65 truncate mt-0.5">
              {meta.publisher}
            </p>
            <p className="text-[11.5px] text-[#6b7280] dark:text-white/55 mt-1 truncate">
              {meta.category} · {meta.sizeLabel} · {!uninstallable ? "System app" : "Free"}
            </p>
          </div>
        </div>

        <p className="text-[12.5px] leading-relaxed text-[#4b5563] dark:text-white/75 line-clamp-2">
          {meta.tagline}
        </p>

        <div
          className="flex items-center justify-between gap-2 pt-1"
          onClick={(e) => e.stopPropagation()}
        >
          <span className="text-[11.5px] font-medium text-[#6b7280] dark:text-white/55">
            {isInstalling ? `Installing ${progress}%` : uninstalled ? "Not installed" : "Installed"}
          </span>

          <div className="flex items-center gap-1.5">
            {isInstalling ? (
              <div className="w-24 h-7 rounded-[5px] bg-black/[0.07] dark:bg-white/[0.1] overflow-hidden flex items-center px-2 relative">
                <div
                  style={{ width: `${progress}%` }}
                  className="absolute inset-y-0 left-0 bg-[#0078d4]/25 dark:bg-[#4cc2ff]/30 transition-[width] duration-150"
                />
                <span className="relative z-10 text-[11px] font-medium text-[#111827] dark:text-white tabular-nums">
                  {progress}%
                </span>
              </div>
            ) : uninstalled ? (
              <button
                type="button"
                aria-label={`Get ${app.label}`}
                onClick={() => handleInstallApp(app)}
                className={`h-[30px] px-3.5 rounded-[5px] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer border-none transition-colors ${primaryBtnClass}`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Get</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  aria-label={`Open ${app.label}`}
                  onClick={() => handleOpenApp(app)}
                  className={`h-[30px] px-3 rounded-[5px] text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${secondaryBtnClass}`}
                >
                  <span>Open</span>
                  <ExternalLink className="w-3 h-3 opacity-80" />
                </button>
                {uninstallable && (
                  <button
                    type="button"
                    aria-label={`Uninstall ${app.label}`}
                    title={`Uninstall ${app.label}`}
                    onClick={() => handleUninstallApp(app)}
                    className={`w-[30px] h-[30px] rounded-[5px] inline-flex items-center justify-center cursor-pointer transition-colors ${secondaryBtnClass}`}
                  >
                    <Trash2 className="w-3.5 h-3.5 opacity-80" />
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  const settingsPalette = useMemo(() => {
    if (isDark) {
      return {
        surface: "#2B2B2B",
        border: "rgba(255,255,255,0.08)",
        divider: "rgba(255,255,255,0.09)",
        text: "#FFFFFF",
        textMuted: "#9CA3AF",
        accent: "#4CC2FF",
        accentText: "#000000",
        buttonBg: "#333333",
        buttonBorder: "rgba(255,255,255,0.1)",
      };
    }
    return {
      surface: "#FFFFFF",
      border: "rgba(0,0,0,0.08)",
      divider: "rgba(0,0,0,0.09)",
      text: "#1A1A1A",
      textMuted: "#6B7280",
      accent: "#0067B8",
      accentText: "#FFFFFF",
      buttonBg: "#FFFFFF",
      buttonBorder: "rgba(0,0,0,0.14)",
    };
  }, [isDark]);

  const scrollContainerToTop = () => {
    const scrollParent = rootRef.current?.closest(".window-content-area");
    if (scrollParent) {
      scrollParent.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    } else if (typeof window !== "undefined" && typeof window.scrollTo === "function") {
      try {
        window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
      } catch {
        // jsdom does not implement window.scrollTo
      }
    }
  };

  useEffect(() => {
    if (reduceMotion) {
      scrollContainerToTop();
    }
  }, [activeSection, selectedAppId, reduceMotion]);

  const viewKey =
    activeSection === "settings" && !selectedEntry && !trimmedQuery
      ? "store-tab-settings"
      : selectedEntry
        ? `store-detail-${selectedEntry.app.id}`
        : trimmedQuery
          ? "store-search"
          : `store-tab-${activeSection}`;

  const renderSettingsView = () => (
    <div className="max-w-[660px] space-y-7 pb-10">
      <h1
        style={{ color: settingsPalette.text }}
        className="text-[26px] sm:text-[28px] font-semibold tracking-tight"
      >
        Settings
      </h1>

      {/* General Theme: Light / Dark Radio Buttons (matches Feedback Hub Settings layout) */}
      <section className="space-y-3">
        <div className="space-y-0.5">
          <h2 style={{ color: settingsPalette.text }} className="text-[16px] font-semibold">
            General theme
          </h2>
          <p style={{ color: settingsPalette.textMuted }} className="text-[12.5px]">
            Changes the theme across Sodium Store and your entire Sodium OS desktop.
          </p>
        </div>

        <div role="radiogroup" aria-label="General theme" className="space-y-2.5 pt-1">
          {(
            [
              { value: "light", label: "Light" },
              { value: "dark", label: "Dark" },
            ] as const
          ).map((opt) => {
            const selected = settings.theme === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => updateSetting("theme", opt.value)}
                className="flex items-center gap-3 bg-transparent border-none p-0 cursor-pointer text-left"
              >
                <span
                  style={{
                    borderColor: selected ? settingsPalette.accent : settingsPalette.textMuted,
                    backgroundColor: selected ? settingsPalette.accent : "transparent",
                  }}
                  className="w-[18px] h-[18px] rounded-full border-[1.5px] flex items-center justify-center transition-colors shrink-0"
                >
                  {selected && (
                    <span
                      style={{ backgroundColor: settingsPalette.accentText }}
                      className="w-[8px] h-[8px] rounded-full"
                    />
                  )}
                </span>
                <span style={{ color: settingsPalette.text }} className="text-[13.5px] font-normal">
                  {opt.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Advanced Options (Checkboxes matching Feedback Hub Settings) */}
      <section
        style={{ borderTop: `1px solid ${settingsPalette.divider}` }}
        className="pt-6 space-y-3.5"
      >
        <h2 style={{ color: settingsPalette.text }} className="text-[16px] font-semibold">
          Advanced options
        </h2>

        <div className="space-y-3 pt-0.5">
          {[
            {
              checked: storePrefs.autoUpdateApps,
              label: "Update installed apps automatically when newer builds are found",
              onChange: () =>
                updateAppPreferenceSection("store", (prev) => ({
                  ...prev,
                  autoUpdateApps: !prev.autoUpdateApps,
                })),
            },
            {
              checked: storePrefs.notifyOnInstall,
              label: "Show a notification toast when an app finishes installing",
              onChange: () =>
                updateAppPreferenceSection("store", (prev) => ({
                  ...prev,
                  notifyOnInstall: !prev.notifyOnInstall,
                })),
            },
            {
              checked: storePrefs.showSpotlightBanners,
              label: "Display featured spotlight banners on the Sodium Store home view",
              onChange: () =>
                updateAppPreferenceSection("store", (prev) => ({
                  ...prev,
                  showSpotlightBanners: !prev.showSpotlightBanners,
                })),
            },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              role="checkbox"
              aria-checked={item.checked}
              onClick={item.onChange}
              className="flex items-start gap-2.5 bg-transparent border-none p-0 cursor-pointer text-left"
            >
              <span
                data-checked={item.checked ? "true" : "false"}
                style={{
                  backgroundColor: item.checked ? settingsPalette.accent : "transparent",
                  borderColor: item.checked ? settingsPalette.accent : settingsPalette.textMuted,
                  color: settingsPalette.accentText,
                }}
                className="feedback-checkbox-box mt-0.5 w-[18px] h-[18px] rounded-[4px] border-[1.5px] flex items-center justify-center shrink-0 transition-colors"
              >
                {item.checked && <Check className="w-3.5 h-3.5 stroke-[2.6]" />}
              </span>
              <span style={{ color: settingsPalette.text }} className="text-[13px] leading-snug">
                {item.label}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* App Library & Reset */}
      <section
        style={{ borderTop: `1px solid ${settingsPalette.divider}` }}
        className="pt-6 space-y-3"
      >
        <h2 style={{ color: settingsPalette.text }} className="text-[15px] font-semibold">
          App library &amp; data
        </h2>
        <p style={{ color: settingsPalette.textMuted }} className="text-[12.5px] tabular-nums">
          {installedCount} installed app(s) on this device · {availableCount} optional app(s)
          available
        </p>
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              resetToDefaultApps();
              showAppToast("Restored default pre-installed app configuration", {
                appName: "Sodium Store",
              });
            }}
            style={{
              backgroundColor: settingsPalette.buttonBg,
              border: `1px solid ${settingsPalette.buttonBorder}`,
              color: settingsPalette.text,
            }}
            className="px-3.5 h-[30px] rounded-[5px] text-[12px] font-medium cursor-pointer"
          >
            Restore default pre-installed apps
          </button>
          <button
            type="button"
            onClick={() => {
              resetAppPreferenceSection("store");
              showAppToast("Sodium Store settings reset", { appName: "Sodium Store" });
            }}
            style={{
              backgroundColor: settingsPalette.buttonBg,
              border: `1px solid ${settingsPalette.buttonBorder}`,
              color: settingsPalette.text,
            }}
            className="px-3.5 h-[30px] rounded-[5px] text-[12px] font-medium cursor-pointer"
          >
            Reset settings
          </button>
        </div>
      </section>

      {/* About (Collapsible card matching Feedback Hub Settings) */}
      <section
        style={{ borderTop: `1px solid ${settingsPalette.divider}` }}
        className="pt-6 space-y-2.5"
      >
        <h2 style={{ color: settingsPalette.text }} className="text-[16px] font-semibold">
          About
        </h2>

        <div
          style={{
            backgroundColor: settingsPalette.surface,
            border: `1px solid ${settingsPalette.border}`,
          }}
          className="rounded-[8px] overflow-hidden divide-y divide-black/[0.06] dark:divide-white/[0.07]"
        >
          <button
            type="button"
            onClick={() => setAboutExpanded((v) => !v)}
            style={{ color: settingsPalette.text }}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-4 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer border-none bg-transparent text-left"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <Info className="w-4 h-4 shrink-0" />
              <div className="min-w-0">
                <div className="text-[13.5px] font-medium">Sodium Store</div>
                <div
                  style={{ color: settingsPalette.textMuted }}
                  className="text-[11.5px] tabular-nums"
                >
                  Version: 22503.1401 · Sodium OS 27
                </div>
              </div>
            </div>
            {aboutExpanded ? (
              <ChevronUp className="w-4 h-4 shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 shrink-0" />
            )}
          </button>

          {aboutExpanded && (
            <>
              <button
                type="button"
                onClick={() => navigate("/project-odion", { appSection: "apps" })}
                style={{ color: settingsPalette.text }}
                className="w-full px-11 py-3 flex items-center justify-between text-[13px] hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer border-none bg-transparent text-left"
              >
                <span>Manage apps in Project Odion</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-60 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() =>
                  navigate("/store", { appSection: "updates", sectionNonce: Date.now() })
                }
                style={{ color: settingsPalette.text }}
                className="w-full px-11 py-3 flex items-center justify-between text-[13px] hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer border-none bg-transparent text-left"
              >
                <span>Get app updates</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-60 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => {
                  resetAppPreferenceSection("store");
                  showAppToast("Sodium Store settings reset", { appName: "Sodium Store" });
                }}
                style={{ color: settingsPalette.text }}
                className="w-full px-11 py-3 flex items-center justify-between text-[13px] hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer border-none bg-transparent text-left"
              >
                <span>Restore default Sodium Store preferences</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-60 shrink-0" />
              </button>
            </>
          )}
        </div>
      </section>
    </div>
  );

  const renderDetailView = (entry: { app: StartAppDef; meta: StoreAppMetadata }) => {
    const { app, meta } = entry;
    const uninstalled = isAppUninstalled(app.id, uninstalledAppIds);
    const uninstallable = isAppUninstallable(app);
    const progress = installProgress[app.id];
    const isInstalling = progress !== undefined;
    const renderIcon = START_APP_ICONS[app.id];

    return (
      <div className="w-full space-y-6 pb-10">
        <button
          type="button"
          onClick={() => {
            setSelectedAppId(null);
            if (parsedRouteState.appId) {
              navigate("/store", { appSection: activeSection });
            }
          }}
          className={`h-8 px-3 rounded-[6px] text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${secondaryBtnClass}`}
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to {activeSection === "home" ? "Sodium Store" : activeSection}</span>
        </button>

        <div className={`rounded-[10px] p-6 ${surfaceCardClass} space-y-5`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-start gap-4 min-w-0">
              <div className="w-16 h-16 rounded-[12px] bg-black/[0.05] dark:bg-white/[0.07] flex items-center justify-center shrink-0">
                {renderIcon ? (
                  renderIcon("w-11 h-11")
                ) : (
                  <Package className="w-8 h-8 text-[#0078d4] dark:text-[#4cc2ff]" />
                )}
              </div>
              <div className="min-w-0">
                <h1 className="text-[24px] font-bold tracking-tight text-[#111827] dark:text-white leading-tight">
                  {app.label}
                </h1>
                <p className="text-[13px] font-medium text-[#0067b8] dark:text-[#4cc2ff] mt-0.5">
                  {meta.publisher}
                </p>
                <p className="text-[12.5px] text-[#6b7280] dark:text-white/65 mt-1">
                  {meta.category} · Version {meta.version} · {meta.sizeLabel}
                  {!uninstallable ? " · Required system app" : ""}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {isInstalling ? (
                <div className="h-9 min-w-[160px] px-3.5 rounded-[6px] bg-black/[0.07] dark:bg-white/[0.1] relative overflow-hidden flex items-center justify-center">
                  <div
                    style={{ width: `${progress}%` }}
                    className="absolute inset-y-0 left-0 bg-[#0078d4]/30 dark:bg-[#4cc2ff]/35 transition-[width] duration-150"
                  />
                  <span className="relative z-10 text-[12.5px] font-semibold">
                    Downloading {progress}%
                  </span>
                </div>
              ) : uninstalled ? (
                <button
                  type="button"
                  onClick={() => handleInstallApp(app)}
                  className={`h-9 px-5 rounded-[6px] text-[13px] font-semibold inline-flex items-center gap-2 cursor-pointer border-none transition-colors ${primaryBtnClass}`}
                >
                  <Download className="w-4 h-4" />
                  <span>Get</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => handleOpenApp(app)}
                    className={`h-9 px-5 rounded-[6px] text-[13px] font-semibold inline-flex items-center gap-2 cursor-pointer border-none transition-colors ${primaryBtnClass}`}
                  >
                    <span>Open</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={!uninstallable}
                    aria-label={`Uninstall ${app.label}`}
                    onClick={() => handleUninstallApp(app)}
                    className={`h-9 px-4 rounded-[6px] text-[12.5px] font-medium inline-flex items-center gap-1.5 transition-colors ${
                      uninstallable
                        ? `${secondaryBtnClass} cursor-pointer`
                        : "bg-black/[0.04] dark:bg-white/[0.04] text-[#6b7280] dark:text-white/40 border border-transparent cursor-not-allowed"
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{uninstallable ? "Uninstall" : "System app"}</span>
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="border-t border-black/[0.08] dark:border-white/[0.08] pt-5 space-y-4">
            <div>
              <h2 className="text-[14px] font-semibold text-[#111827] dark:text-white mb-1.5">
                Overview
              </h2>
              <p className="text-[13px] leading-relaxed text-[#374151] dark:text-white/80">
                {meta.description}
              </p>
            </div>

            <div>
              <h2 className="text-[14px] font-semibold text-[#111827] dark:text-white mb-2">
                Key capabilities
              </h2>
              <ul className="space-y-1.5 text-[13px] text-[#374151] dark:text-white/80">
                {meta.highlights.map((hl) => (
                  <li key={hl} className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#0067b8] dark:text-[#4cc2ff] shrink-0" />
                    <span>{hl}</span>
                  </li>
                ))}
              </ul>
            </div>

            {!uninstallable && (
              <div className="rounded-[8px] px-3.5 py-2.5 bg-black/[0.04] dark:bg-white/[0.05] flex items-center gap-2.5 text-[12.5px] text-[#4b5563] dark:text-white/75">
                <ShieldCheck className="w-4 h-4 text-[#0067b8] dark:text-[#4cc2ff] shrink-0" />
                <span>
                  {app.label} is a required system component of Sodium OS and cannot be uninstalled.
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderUpdatesView = () => {
    const installedItems = catalog.filter(
      (item) => !isAppUninstalled(item.app.id, uninstalledAppIds),
    );
    const notInstalledItems = catalog.filter((item) =>
      isAppUninstalled(item.app.id, uninstalledAppIds),
    );

    return (
      <div className="w-full space-y-6 pb-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-[22px] font-bold tracking-tight text-[#111827] dark:text-white">
              Library & updates
            </h1>
            <p className="text-[12.5px] text-[#6b7280] dark:text-white/65 mt-0.5">
              Last checked: {lastUpdateCheckLabel} · {installedItems.length} installed ·{" "}
              {notInstalledItems.length} available to install
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {availableUpdates.length > 0 && (
              <button
                type="button"
                onClick={handleUpdateAll}
                className={`h-8 px-3.5 rounded-[6px] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer border-none transition-colors ${primaryBtnClass}`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Update all ({availableUpdates.length})</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleCheckForUpdates}
              disabled={isCheckingUpdates}
              className={`h-8 px-3.5 rounded-[6px] text-[12.5px] font-medium inline-flex items-center gap-2 cursor-pointer transition-colors ${secondaryBtnClass}`}
            >
              {isCheckingUpdates ? (
                <SpinningRing size={14} />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span>{isCheckingUpdates ? "Checking..." : "Get updates"}</span>
            </button>
          </div>
        </div>

        {/* Pending Updates Section */}
        <section className="space-y-2.5">
          <h2 className="text-[14px] font-semibold text-[#111827] dark:text-white">
            Available updates ({availableUpdates.length})
          </h2>
          {availableUpdates.length === 0 ? (
            <div className={`rounded-[8px] px-4 py-5 flex items-center gap-3 ${surfaceCardClass}`}>
              <Check className="w-4 h-4 text-emerald-500 shrink-0" />
              <span className="text-[13px] text-[#374151] dark:text-white/80">
                All your installed Sodium OS apps are up to date.
              </span>
            </div>
          ) : (
            <div className={`rounded-[8px] overflow-hidden ${surfaceCardClass}`}>
              {availableUpdates.map((appId, idx) => {
                const entry = catalog.find((item) => item.app.id === appId);
                if (!entry) return null;
                const renderIcon = START_APP_ICONS[entry.app.id];
                const isUpdating = Boolean(updatingAppIds[appId]);
                return (
                  <div
                    key={appId}
                    className={`px-4 py-3 flex items-center justify-between gap-3 ${
                      idx > 0 ? "border-t border-black/[0.07] dark:border-white/[0.07]" : ""
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-[7px] bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-center shrink-0">
                        {renderIcon ? renderIcon("w-6 h-6") : <Package className="w-5 h-5" />}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-medium truncate">{entry.app.label}</div>
                        <div className="text-[11.5px] text-[#6b7280] dark:text-white/60">
                          {entry.meta.version} · Ready to update
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => handleApplyUpdate(appId, entry.app.label)}
                      className={`h-8 px-3.5 rounded-[5px] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer border-none ${primaryBtnClass}`}
                    >
                      {isUpdating ? (
                        <SpinningRing size={13} />
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                      <span>{isUpdating ? "Updating..." : "Update"}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Not Installed / Available to Get */}
        {notInstalledItems.length > 0 && (
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[14px] font-semibold text-[#111827] dark:text-white">
                Available to install ({notInstalledItems.length})
              </h2>
              <button
                type="button"
                onClick={handleInstallAllMissing}
                className={`h-7 px-3 rounded-[5px] text-[12px] font-medium cursor-pointer transition-colors ${secondaryBtnClass}`}
              >
                Install all
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {notInstalledItems.map((entry) => renderAppCard(entry))}
            </div>
          </section>
        )}

        {/* Installed Apps Library */}
        <section className="space-y-2.5">
          <h2 className="text-[14px] font-semibold text-[#111827] dark:text-white">
            Installed on this device ({installedItems.length})
          </h2>
          <div className={`rounded-[8px] overflow-hidden ${surfaceCardClass}`}>
            {installedItems.map(({ app, meta }, idx) => {
              const uninstallable = isAppUninstallable(app);
              const renderIcon = START_APP_ICONS[app.id];
              return (
                <div
                  key={app.id}
                  className={`px-4 py-3 flex items-center justify-between gap-3 ${
                    idx > 0 ? "border-t border-black/[0.07] dark:border-white/[0.07]" : ""
                  }`}
                >
                  <div
                    onClick={() => setSelectedAppId(app.id)}
                    className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-[7px] bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-center shrink-0">
                      {renderIcon ? renderIcon("w-6 h-6") : <Package className="w-5 h-5" />}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-medium text-[#111827] dark:text-white truncate">
                        {app.label}
                      </div>
                      <div className="text-[11.5px] text-[#6b7280] dark:text-white/60 truncate">
                        {meta.category} · {meta.version}
                        {!uninstallable ? " · Required system app" : ""}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {(app.route || app.externalUrl) && (
                      <button
                        type="button"
                        onClick={() => handleOpenApp(app)}
                        className={`h-[30px] px-3 rounded-[5px] text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer ${secondaryBtnClass}`}
                      >
                        <span>Open</span>
                        <ExternalLink className="w-3 h-3 opacity-80" />
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={!uninstallable}
                      aria-label={`Uninstall ${app.label}`}
                      onClick={() => handleUninstallApp(app)}
                      className={`h-[30px] px-3 rounded-[5px] text-[12px] font-medium ${
                        uninstallable
                          ? `${secondaryBtnClass} cursor-pointer`
                          : "bg-black/[0.04] dark:bg-white/[0.04] text-[#6b7280] dark:text-white/40 border border-transparent cursor-not-allowed"
                      }`}
                    >
                      {uninstallable ? "Uninstall" : "System app"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  };

  const handleInstallAddOn = (addon: AddOnDefinition) => {
    installAddOn(addon.id);
    showAppToast(`${addon.name} installed and activated`, {
      appName: "Sodium Store",
    });
  };

  const handleUninstallAddOn = (addon: AddOnDefinition) => {
    uninstallAddOn(addon.id);
    showAppToast(`Uninstalled ${addon.name}`, {
      appName: "Sodium Store",
    });
  };

  const renderAddOnIcon = (addon: AddOnDefinition) => {
    if (addon.id === "addon-christmas-holiday") {
      return <Snowflake className="w-6 h-6 text-white" />;
    }
    if (addon.id === "addon-ultimate-customization") {
      return <SlidersHorizontal className="w-6 h-6 text-white" />;
    }
    return <Wand2 className="w-6 h-6 text-white" />;
  };

  const renderAddOnsView = () => {
    const visibleAddOns = trimmedQuery
      ? ADDON_CATALOG.filter(
          (addon) =>
            addon.name.toLowerCase().includes(trimmedQuery) ||
            addon.category.toLowerCase().includes(trimmedQuery) ||
            addon.tagline.toLowerCase().includes(trimmedQuery) ||
            addon.description.toLowerCase().includes(trimmedQuery),
        )
      : ADDON_CATALOG;

    return (
      <div className="w-full space-y-6 pb-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-[22px] font-bold tracking-tight text-[#111827] dark:text-white flex items-center gap-2">
              <Puzzle className="w-5 h-5 text-[#0067b8] dark:text-[#4cc2ff]" />
              <span>Add-ons</span>
            </h1>
            <p className="text-[12.5px] text-[#6b7280] dark:text-white/65 mt-0.5">
              Install Velocity experience packs, deep OS customization tools, and seasonal desktop
              themes.
            </p>
          </div>
          <div className="text-[12px] font-medium px-3 py-1.5 rounded-[6px] bg-black/[0.05] dark:bg-white/[0.07] text-[#374151] dark:text-white/80 shrink-0 self-start sm:self-auto">
            {installedAddOnIds.length} / {ADDON_CATALOG.length} active
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {visibleAddOns.map((addon) => {
            const installed = installedAddOnIds.includes(addon.id);
            return (
              <article
                key={addon.id}
                data-addon-card={addon.id}
                className={`rounded-[10px] overflow-hidden flex flex-col justify-between transition-colors ${surfaceCardClass}`}
              >
                <div>
                  <div
                    style={{ background: addon.accentGradient }}
                    className="px-5 py-4 text-white flex items-start justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-12 h-12 rounded-[10px] bg-white/15 backdrop-blur-md flex items-center justify-center shrink-0 border border-white/20">
                        {renderAddOnIcon(addon)}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-white/80">
                          {addon.category} · v{addon.version} · {addon.sizeLabel}
                        </div>
                        <h2 className="text-[17px] font-bold tracking-tight leading-snug">
                          {addon.name}
                        </h2>
                        <div className="text-[12px] text-white/80 truncate">{addon.publisher}</div>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-[5px] text-[11px] font-semibold bg-black/25 border border-white/20 shrink-0">
                      {installed ? "Installed" : addon.badgeText}
                    </span>
                  </div>

                  <div className="p-5 space-y-3.5">
                    <p className="text-[13px] font-medium text-[#111827] dark:text-white">
                      {addon.tagline}
                    </p>
                    <p className="text-[12.5px] leading-relaxed text-[#4b5563] dark:text-white/75">
                      {addon.description}
                    </p>

                    <ul className="space-y-1.5 text-[12px] text-[#374151] dark:text-white/80">
                      {addon.highlights.map((hl) => (
                        <li key={hl} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-[#0067b8] dark:text-[#4cc2ff] shrink-0 mt-0.5" />
                          <span>{hl}</span>
                        </li>
                      ))}
                    </ul>

                    {addon.velocityKeys && addon.velocityKeys.length > 0 && (
                      <div className="pt-1">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6b7280] dark:text-white/55 mb-1.5">
                          Velocity flags controlled
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {addon.velocityKeys.map((key) => {
                            const isFlagOn = Boolean(settings[key]);
                            return (
                              <span
                                key={String(key)}
                                className={`px-2 py-0.5 rounded-[4px] text-[11px] font-mono border ${
                                  isFlagOn
                                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                                    : "bg-black/[0.04] dark:bg-white/[0.06] text-[#4b5563] dark:text-white/65 border-black/[0.08] dark:border-white/[0.08]"
                                }`}
                              >
                                {String(key)}: {isFlagOn ? "ON" : "OFF"}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-5 py-3.5 border-t border-black/[0.07] dark:border-white/[0.08] bg-black/[0.02] dark:bg-white/[0.02] flex flex-wrap items-center justify-between gap-2.5">
                  {installed ? (
                    <>
                      <div className="flex flex-wrap items-center gap-2">
                        {addon.id === "addon-ultimate-customization" && (
                          <>
                            <button
                              type="button"
                              onClick={() => navigate("/project-odion", { appSection: "addons" })}
                              className={`h-8 px-3 rounded-[5px] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer border-none ${primaryBtnClass}`}
                            >
                              <SlidersHorizontal className="w-3.5 h-3.5" />
                              <span>Configure in Project Odion</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => navigate("/settings-uwp", { uwpCategory: "addons" })}
                              className={`h-8 px-3 rounded-[5px] text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer ${secondaryBtnClass}`}
                            >
                              <span>Settings UWP</span>
                            </button>
                          </>
                        )}
                        {addon.id === "addon-christmas-holiday" && (
                          <button
                            type="button"
                            onClick={() =>
                              updateChristmasConfig({ enabled: !christmasConfig.enabled })
                            }
                            className={`h-8 px-3 rounded-[5px] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer border-none ${primaryBtnClass}`}
                          >
                            <Snowflake className="w-3.5 h-3.5" />
                            <span>
                              {christmasConfig.enabled ? "Decorations On" : "Decorations Paused"}
                            </span>
                          </button>
                        )}
                        {addon.velocityKeys && (
                          <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-emerald-600 dark:text-emerald-400">
                            <Check className="w-3.5 h-3.5" />
                            <span>All pack Velocity flags enabled</span>
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        aria-label={`Uninstall ${addon.name}`}
                        onClick={() => handleUninstallAddOn(addon)}
                        className={`h-8 px-3.5 rounded-[5px] text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${secondaryBtnClass}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Uninstall</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      aria-label={`Install ${addon.name}`}
                      onClick={() => handleInstallAddOn(addon)}
                      className={`h-8 px-4 rounded-[5px] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer border-none transition-colors ${primaryBtnClass}`}
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Install</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    );
  };

  const renderCreatorsView = () => (
    <div className="w-full space-y-6 pb-10">
      <div>
        <h1 className="text-[22px] font-bold tracking-tight text-[#111827] dark:text-white flex items-center gap-2">
          <UploadCloud className="w-5 h-5 text-[#0067b8] dark:text-[#4cc2ff]" />
          <span>Creators</span>
        </h1>
        <p className="text-[12.5px] text-[#6b7280] dark:text-white/65 mt-0.5">
          Join the Sodium Store Creator Program to publish custom add-on experiences, shell mods,
          and apps.
        </p>
      </div>

      <section
        style={{
          background: "linear-gradient(135deg, #0f172a 0%, #1d4ed8 55%, #0ea5e9 100%)",
        }}
        className="rounded-[10px] p-6 sm:p-7 text-white border border-white/15 shadow-sm"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-sky-200">
              Sodium Creator Studio
            </div>
            <h2 className="text-[22px] sm:text-[25px] font-bold tracking-tight leading-snug">
              Build and distribute your own Sodium OS apps &amp; Add-on experiences
            </h2>
            <p className="text-[13px] text-white/85 leading-relaxed">
              Package WinUI 3 apps, custom desktop shells, Velocity experience bundles, and seasonal
              themes to share directly inside Sodium Store.
            </p>
          </div>
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setIsCreatorConstructionOpen(true)}
              className="h-10 px-5 rounded-[6px] bg-white text-[#0f172a] hover:bg-white/90 text-[13px] font-semibold inline-flex items-center gap-2 cursor-pointer border-none transition-colors shadow-xs"
            >
              <UploadCloud className="w-4 h-4" />
              <span>Join as creator</span>
            </button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            title: "Upload Add-on Experience",
            desc: "Publish custom Velocity presets, desktop themes, taskbar tweaks, and seasonal decoration packs.",
            action: "Upload add-on",
            icon: <Puzzle className="w-5 h-5 text-[#0067b8] dark:text-[#4cc2ff]" />,
          },
          {
            title: "Publish App Package",
            desc: "Submit web or native Sodium OS applications with automated icon assets and Store metadata.",
            action: "Submit app",
            icon: <Package className="w-5 h-5 text-[#0067b8] dark:text-[#4cc2ff]" />,
          },
          {
            title: "Creator Portal & Releases",
            desc: "Manage publisher identity, changelog releases, insider channels, and community installs.",
            action: "Open creator portal",
            icon: <Sparkles className="w-5 h-5 text-[#0067b8] dark:text-[#4cc2ff]" />,
          },
        ].map((card) => (
          <div
            key={card.title}
            className={`rounded-[10px] p-5 flex flex-col justify-between gap-4 ${surfaceCardClass}`}
          >
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-[8px] bg-black/[0.05] dark:bg-white/[0.07] flex items-center justify-center">
                {card.icon}
              </div>
              <h3 className="text-[15px] font-semibold text-[#111827] dark:text-white">
                {card.title}
              </h3>
              <p className="text-[12.5px] text-[#4b5563] dark:text-white/75 leading-relaxed">
                {card.desc}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsCreatorConstructionOpen(true)}
              className={`h-8 px-3.5 rounded-[5px] text-[12px] font-medium self-start cursor-pointer transition-colors ${secondaryBtnClass}`}
            >
              {card.action}
            </button>
          </div>
        ))}
      </div>
    </div>
  );

  const sectionHeadingMap: Record<StoreSection, { title: string; subtitle: string }> = {
    home: {
      title: "Home",
      subtitle: "Discover apps, restore optional Sodium utilities, or manage installed software.",
    },
    creators: {
      title: "Creators",
      subtitle: "Publish custom apps and Add-on experiences to Sodium Store.",
    },
    games: {
      title: "Games",
      subtitle: "Interactive experiences and sandbox games available for Sodium OS.",
    },
    essentials: {
      title: "Essentials",
      subtitle: "Everyday tools, file managers, utilities, and system apps.",
    },
    productivity: {
      title: "Productivity",
      subtitle: "Writing, coding, sketching, design, and Fluent UI tools.",
    },
    entertainment: {
      title: "Entertainment",
      subtitle: "Live TV streams, media playback, photo libraries, and community.",
    },
    addons: {
      title: "Add-ons",
      subtitle: "Install Experience Packs, Ultimate Customization Tool, and seasonal themes.",
    },
    updates: {
      title: "Get app updates",
      subtitle: "Check updates and manage installed apps.",
    },
    settings: {
      title: "Settings",
      subtitle: "Configure Sodium Store preferences.",
    },
  };

  const heading = trimmedQuery
    ? {
        title: `Search results for "${searchQuery.trim()}"`,
        subtitle: `${filteredCatalog.length} matching ${filteredCatalog.length === 1 ? "app" : "apps"} in Sodium Store`,
      }
    : sectionHeadingMap[activeSection];

  const renderCatalogView = () => (
    <div className="w-full space-y-6 pb-10">
      {/* Spotlight Hero Banner on Home */}
      {activeSection === "home" &&
        !trimmedQuery &&
        storePrefs.showSpotlightBanners &&
        activeHero && (
          <section
            aria-label="Featured spotlight"
            style={{
              background:
                activeHero.meta.bannerTone ||
                "linear-gradient(135deg, #075985 0%, #0284c7 52%, #0f172a 100%)",
            }}
            className="relative rounded-[10px] overflow-hidden p-6 sm:p-7 text-white shadow-sm border border-white/10"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-start gap-4 min-w-0 max-w-xl">
                <div className="w-16 h-16 rounded-[12px] bg-white/15 backdrop-blur-md flex items-center justify-center shrink-0">
                  {START_APP_ICONS[activeHero.app.id]?.("w-11 h-11")}
                </div>
                <div className="min-w-0 space-y-1.5">
                  <div className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-white/80">
                    Featured · {activeHero.meta.category}
                  </div>
                  <h2 className="text-[22px] sm:text-[26px] font-bold tracking-tight leading-tight">
                    {activeHero.app.label}
                  </h2>
                  <p className="text-[13px] text-white/85 leading-relaxed">
                    {activeHero.meta.description}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {isAppUninstalled(activeHero.app.id, uninstalledAppIds) ? (
                  <button
                    type="button"
                    onClick={() => handleInstallApp(activeHero.app)}
                    disabled={installProgress[activeHero.app.id] !== undefined}
                    className="h-9 px-5 rounded-[6px] bg-white text-[#0f172a] hover:bg-white/90 text-[13px] font-semibold inline-flex items-center gap-2 cursor-pointer border-none transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>
                      {installProgress[activeHero.app.id] !== undefined
                        ? `Installing ${installProgress[activeHero.app.id]}%`
                        : "Get"}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleOpenApp(activeHero.app)}
                    className="h-9 px-5 rounded-[6px] bg-white text-[#0f172a] hover:bg-white/90 text-[13px] font-semibold inline-flex items-center gap-2 cursor-pointer border-none transition-colors"
                  >
                    <span>Open</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedAppId(activeHero.app.id)}
                  className="h-9 px-4 rounded-[6px] bg-white/15 hover:bg-white/25 text-white text-[13px] font-medium cursor-pointer border border-white/20 transition-colors"
                >
                  Details
                </button>
              </div>
            </div>

            {spotlightItems.length > 1 && (
              <div className="mt-5 flex flex-wrap items-center gap-2">
                {spotlightItems.map((item, idx) => (
                  <button
                    key={item.app.id}
                    type="button"
                    onClick={() => setHeroIndex(idx)}
                    className={`h-7 px-3 rounded-[5px] text-[12px] font-medium cursor-pointer transition-colors ${
                      idx === heroIndex % spotlightItems.length
                        ? "bg-white text-[#0f172a] border-none"
                        : "bg-white/12 hover:bg-white/20 text-white border border-white/15"
                    }`}
                  >
                    {item.app.label}
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

      {/* Section Header & Filter Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#111827] dark:text-white flex items-center gap-2">
            {activeSection === "games" && (
              <Gamepad2 className="w-5 h-5 text-[#0067b8] dark:text-[#4cc2ff]" />
            )}
            <span>{heading.title}</span>
          </h1>
          <p className="text-[12.5px] text-[#6b7280] dark:text-white/65 mt-0.5">
            {heading.subtitle}
          </p>
        </div>

        {activeSection === "home" && !trimmedQuery && (
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all", label: `All (${catalog.length})` },
                { id: "available", label: `Available (${availableCount})` },
                { id: "installed", label: `Installed (${installedCount})` },
              ] as const
            ).map((tab) => {
              const active = homeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setHomeFilter(tab.id)}
                  className={`h-[30px] px-3 rounded-[5px] text-[12px] font-medium cursor-pointer transition-colors ${
                    active ? primaryBtnClass : secondaryBtnClass
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
            {availableCount > 0 && (
              <button
                type="button"
                onClick={handleInstallAllMissing}
                className={`h-[30px] px-3 rounded-[5px] text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${secondaryBtnClass}`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Install all ({availableCount})</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Store Grid */}
      {filteredCatalog.length === 0 ? (
        <div className={`rounded-[10px] p-10 text-center space-y-2.5 ${surfaceCardClass}`}>
          <Search className="w-7 h-7 mx-auto text-[#6b7280] dark:text-white/60" />
          <div className="text-[14.5px] font-semibold text-[#111827] dark:text-white">
            No matching apps found
          </div>
          <p className="text-[12.5px] text-[#6b7280] dark:text-white/65">
            Try another keyword or clear your search filter.
          </p>
          {trimmedQuery && onSearchChange && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className={`mt-1 h-8 px-4 rounded-[5px] text-[12px] font-medium cursor-pointer transition-colors ${secondaryBtnClass}`}
            >
              Clear search
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {filteredCatalog.map((entry) => renderAppCard(entry))}
        </div>
      )}
    </div>
  );

  return (
    <div ref={rootRef} className="w-full min-h-full">
      <AnimatePresence mode="wait" initial={false} onExitComplete={scrollContainerToTop}>
        <motion.div
          key={viewKey}
          data-store-tab-panel={viewKey}
          initial={reduceMotion ? false : { opacity: 0, y: 52 }}
          animate={{ opacity: 1, y: 0 }}
          exit={
            reduceMotion
              ? { opacity: 0, transition: { duration: 0 } }
              : {
                  opacity: 0,
                  y: -10,
                  transition: { duration: 0.11, ease: STORE_EXIT_EASE },
                }
          }
          transition={reduceMotion ? { duration: 0 } : { duration: 0.34, ease: STORE_SLIDE_EASE }}
          className="w-full"
        >
          {activeSection === "settings" && !selectedEntry && !trimmedQuery
            ? renderSettingsView()
            : selectedEntry
              ? renderDetailView(selectedEntry)
              : activeSection === "creators" && !trimmedQuery
                ? renderCreatorsView()
                : activeSection === "addons"
                  ? renderAddOnsView()
                  : activeSection === "updates" && !trimmedQuery
                    ? renderUpdatesView()
                    : renderCatalogView()}
        </motion.div>
      </AnimatePresence>

      <UnderConstructionModal
        isOpen={isCreatorConstructionOpen}
        onClose={() => setIsCreatorConstructionOpen(false)}
        title="Under construction"
        description="Under construction - Creators feature is coming soon"
        buttonText="Close"
      />
    </div>
  );
};
