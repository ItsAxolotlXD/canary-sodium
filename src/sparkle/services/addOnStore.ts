import { useSyncExternalStore } from "react";
import { updateMultipleSettings, type SystemSettings } from "../hooks/useSettings";

export type AddOnId =
  | "addon-win8-metroui"
  | "addon-sun-valley"
  | "addon-ultimate-customization"
  | "addon-christmas-holiday";

export type AddOnCategory = "OS Experiences" | "Deep Shell Tweaks" | "Seasonal Themes";

export interface AddOnDefinition {
  id: AddOnId;
  name: string;
  publisher: string;
  version: string;
  sizeLabel: string;
  category: AddOnCategory;
  tagline: string;
  description: string;
  accentGradient: string;
  badgeText: string;
  velocityKeys?: readonly (keyof SystemSettings)[];
  highlights: readonly string[];
}

export const WIN8_METRO_VIVE_KEYS: readonly (keyof SystemSettings)[] = [
  "startScreen",
  "metroDialog",
  "settingsImmersive",
  "charmBars",
  "metroOobe",
];

export const SUN_VALLEY_VIVE_KEYS: readonly (keyof SystemSettings)[] = [
  "sunValleyLayout",
  "fluentMenu",
  "coloredTiles",
  "newPowerScreenLayout",
];

export const ADDON_CATALOG: readonly AddOnDefinition[] = [
  {
    id: "addon-win8-metroui",
    name: "Windows 8 MetroUI Experience Pack",
    publisher: "Sodium Experience Labs",
    version: "8.1.2409",
    sizeLabel: "64 MB",
    category: "OS Experiences",
    tagline: "Enable all Windows 8 & Metro UI Velocity features in one click",
    description:
      "Activates the full Windows 8 Metro shell across Sodium OS: full-screen live-tile Start Screen, purple-band Metro Dialogs, Immersive PC Settings, edge Charm Bars, and Metro OOBE.",
    accentGradient: "linear-gradient(135deg, #4c1d95 0%, #6d28d9 52%, #1e1b4b 100%)",
    badgeText: "Metro Shell",
    velocityKeys: WIN8_METRO_VIVE_KEYS,
    highlights: [
      "Turns on StartScreen, MetroDialog, SettingsImmersive, CharmBars, and MetroOOBE together",
      "Automatically yields Sun Valley layout so the Metro Start Screen takes over immediately",
      "Uninstalling restores all Windows 8 & Metro UI Velocity flags back to OFF",
    ],
  },
  {
    id: "addon-sun-valley",
    name: "Windows Sun Valley Experience Pack",
    publisher: "Sodium Experience Labs",
    version: "21H2.104",
    sizeLabel: "58 MB",
    category: "OS Experiences",
    tagline: "Activate every Windows Sun Valley Velocity UI enhancement simultaneously",
    description:
      "Brings together the Windows 10 Sun Valley desktop refresh: docked search box, left-aligned Live Tile Start Menu, sharp Fluent acrylic context menus, colored tiles, and refreshed power layout.",
    accentGradient: "linear-gradient(135deg, #075985 0%, #0284c7 52%, #0f172a 100%)",
    badgeText: "Sun Valley",
    velocityKeys: SUN_VALLEY_VIVE_KEYS,
    highlights: [
      "Enables SunValleyLayout, FluentMenu, ColoredTiles, and NewPowerScreenLayout simultaneously",
      "Delivers sharp Sun Valley context menus and grouped Start Live Tiles",
      "Uninstalling reverts all Sun Valley Velocity flags back to OFF",
    ],
  },
  {
    id: "addon-ultimate-customization",
    name: "Sodium Ultimate Customization Tool",
    publisher: "Sodium PowerToys",
    version: "4.0.0-linux",
    sizeLabel: "42 MB",
    category: "Deep Shell Tweaks",
    tagline: "Linux-level customization studio inside Project Odion & Settings (UWP)",
    description:
      "Unlocks an 'Add-ons' deep-customization page in both Project Odion and Settings (UWP). Fine-tune Taskbar, Start Menu, Control Center, Widgets, Context Menu, Search Menu, and App Icons down to px radii, blur, opacity, borders, layouts, and DE presets.",
    accentGradient: "linear-gradient(135deg, #0f766e 0%, #059669 52%, #064e3b 100%)",
    badgeText: "Power Tweaks",
    highlights: [
      "Adds a full 'Add-ons' page inside Project Odion and Settings (UWP)",
      "Granular overrides for Taskbar, Start Menu, Control Center, Widgets, Context Menu, Search Menu & App Icons",
      "Includes Linux-inspired presets (Hyprland Glass, KDE Breeze, GNOME Adwaita, Nordic, Cyberpunk) & JSON export/import",
    ],
  },
  {
    id: "addon-christmas-holiday",
    name: "Christmas Holiday Celebration Pack",
    publisher: "Sodium Seasonal Studio",
    version: "2025.12.25",
    sizeLabel: "29 MB",
    category: "Seasonal Themes",
    tagline: "Snowfall, twinkling fairy lights, festive taskbar garland, and winter ornaments",
    description:
      "Brings warm Christmas cheer across Sodium OS with animated desktop snowfall, glowing top-edge holiday fairy lights, a subtle holly-and-pine taskbar garland, and corner seasonal badges.",
    accentGradient: "linear-gradient(135deg, #991b1b 0%, #b91c1c 48%, #14532d 100%)",
    badgeText: "Holiday",
    highlights: [
      "Gentle GPU-friendly snowfall overlay that stays click-through for normal desktop work",
      "Twinkling multicolored string lights, taskbar garland, and festive corner ornaments",
      "Quickly toggle individual holiday effects or turn the pack off anytime",
    ],
  },
];

export type UltimatePresetId =
  | "default"
  | "hyprland-glass"
  | "kde-breeze"
  | "gnome-adwaita"
  | "nordic-minimal"
  | "cyberpunk-term"
  | "custom";

export type UltimateSectionKey =
  "taskbar" | "startMenu" | "controlCenter" | "widgets" | "contextMenu" | "searchMenu" | "appIcons";

export interface UltimateGlobalConfig {
  fontMonoOverride: boolean;
  crispBorders: boolean;
  customAccentColor: string;
}

export interface UltimateTaskbarConfig {
  enabled: boolean;
  heightPx: number;
  cornerRadiusPx: number;
  floatingGapPx: number;
  bgOpacity: number;
  blurPx: number;
  bgColor: string;
  borderColor: string;
  borderWidthPx: number;
  accentColor: string;
  indicatorStyle: "pill" | "dot" | "underline" | "full-bar";
  iconGapPx: number;
  showLabels: boolean;
  shadowEnabled: boolean;
}

export interface UltimateStartMenuConfig {
  enabled: boolean;
  widthPx: number;
  maxHeightVh: number;
  cornerRadiusPx: number;
  bgOpacity: number;
  blurPx: number;
  bgColor: string;
  borderColor: string;
  borderWidthPx: number;
  gridColumns: number;
  tileRadiusPx: number;
  compactDensity: boolean;
  hideRecommended: boolean;
}

export interface UltimateControlCenterConfig {
  enabled: boolean;
  widthPx: number;
  cornerRadiusPx: number;
  tileRadiusPx: number;
  bgOpacity: number;
  blurPx: number;
  bgColor: string;
  accentColor: string;
  borderColor: string;
  compactTiles: boolean;
}

export interface UltimateWidgetsConfig {
  enabled: boolean;
  widthPx: number;
  boardRadiusPx: number;
  cardRadiusPx: number;
  cardOpacity: number;
  blurPx: number;
  bgTint: string;
  accentColor: string;
  columns: "auto" | "1" | "2" | "3";
  compactSpacing: boolean;
}

export interface UltimateContextMenuConfig {
  enabled: boolean;
  widthPx: number;
  cornerRadiusPx: number;
  itemPaddingY: number;
  bgOpacity: number;
  blurPx: number;
  bgColor: string;
  hoverColor: string;
  borderColor: string;
  borderWidthPx: number;
}

export interface UltimateSearchMenuConfig {
  enabled: boolean;
  widthPx: number;
  cornerRadiusPx: number;
  inputRadiusPx: number;
  bgOpacity: number;
  blurPx: number;
  bgColor: string;
  accentColor: string;
  compactResults: boolean;
}

export interface UltimateAppIconsConfig {
  enabled: boolean;
  shapePreset: "default" | "squircle" | "circle" | "sharp" | "neon" | "monochrome" | "retro";
  scalePercent: number;
  radiusPercent: number;
  saturationPercent: number;
  hueRotateDeg: number;
  glowPercent: number;
  showPlate: boolean;
  plateColor: string;
  plateBorderColor: string;
}

export interface UltimateCustomizationConfig {
  activePresetId: UltimatePresetId;
  global: UltimateGlobalConfig;
  taskbar: UltimateTaskbarConfig;
  startMenu: UltimateStartMenuConfig;
  controlCenter: UltimateControlCenterConfig;
  widgets: UltimateWidgetsConfig;
  contextMenu: UltimateContextMenuConfig;
  searchMenu: UltimateSearchMenuConfig;
  appIcons: UltimateAppIconsConfig;
}

export interface ChristmasHolidayConfig {
  enabled: boolean;
  snowfall: boolean;
  snowDensity: "light" | "cozy" | "blizzard";
  fairyLights: boolean;
  taskbarGarland: boolean;
  desktopOrnaments: boolean;
  festiveAccent: boolean;
}

export const DEFAULT_ULTIMATE_CONFIG: UltimateCustomizationConfig = {
  activePresetId: "default",
  global: {
    fontMonoOverride: false,
    crispBorders: false,
    customAccentColor: "#4cc2ff",
  },
  taskbar: {
    enabled: false,
    heightPx: 48,
    cornerRadiusPx: 14,
    floatingGapPx: 10,
    bgOpacity: 78,
    blurPx: 26,
    bgColor: "#181c24",
    borderColor: "#ffffff",
    borderWidthPx: 1,
    accentColor: "#4cc2ff",
    indicatorStyle: "pill",
    iconGapPx: 6,
    showLabels: false,
    shadowEnabled: true,
  },
  startMenu: {
    enabled: false,
    widthPx: 640,
    maxHeightVh: 78,
    cornerRadiusPx: 14,
    bgOpacity: 82,
    blurPx: 30,
    bgColor: "#1b1f27",
    borderColor: "#ffffff",
    borderWidthPx: 1,
    gridColumns: 6,
    tileRadiusPx: 10,
    compactDensity: false,
    hideRecommended: false,
  },
  controlCenter: {
    enabled: false,
    widthPx: 360,
    cornerRadiusPx: 14,
    tileRadiusPx: 10,
    bgOpacity: 84,
    blurPx: 28,
    bgColor: "#1a1e26",
    accentColor: "#4cc2ff",
    borderColor: "#ffffff",
    compactTiles: false,
  },
  widgets: {
    enabled: false,
    widthPx: 760,
    boardRadiusPx: 16,
    cardRadiusPx: 14,
    cardOpacity: 74,
    blurPx: 26,
    bgTint: "#161b24",
    accentColor: "#4cc2ff",
    columns: "auto",
    compactSpacing: false,
  },
  contextMenu: {
    enabled: false,
    widthPx: 240,
    cornerRadiusPx: 10,
    itemPaddingY: 6,
    bgOpacity: 90,
    blurPx: 24,
    bgColor: "#1f232b",
    hoverColor: "#313846",
    borderColor: "#ffffff",
    borderWidthPx: 1,
  },
  searchMenu: {
    enabled: false,
    widthPx: 620,
    cornerRadiusPx: 14,
    inputRadiusPx: 10,
    bgOpacity: 86,
    blurPx: 28,
    bgColor: "#1b1f27",
    accentColor: "#4cc2ff",
    compactResults: false,
  },
  appIcons: {
    enabled: false,
    shapePreset: "default",
    scalePercent: 100,
    radiusPercent: 18,
    saturationPercent: 100,
    hueRotateDeg: 0,
    glowPercent: 0,
    showPlate: false,
    plateColor: "#1e2430",
    plateBorderColor: "#ffffff",
  },
};

export const DEFAULT_CHRISTMAS_CONFIG: ChristmasHolidayConfig = {
  enabled: true,
  snowfall: true,
  snowDensity: "cozy",
  fairyLights: true,
  taskbarGarland: true,
  desktopOrnaments: true,
  festiveAccent: true,
};

export interface UltimatePresetDescriptor {
  id: Exclude<UltimatePresetId, "custom">;
  name: string;
  subtitle: string;
  badge: string;
  config: UltimateCustomizationConfig;
}

export const ULTIMATE_LINUX_PRESETS: readonly UltimatePresetDescriptor[] = [
  {
    id: "default",
    name: "Sodium OS Stock",
    subtitle: "Clean default shell styling with all overrides disabled",
    badge: "Stock",
    config: DEFAULT_ULTIMATE_CONFIG,
  },
  {
    id: "hyprland-glass",
    name: "Hyprland Translucent Glass",
    subtitle: "Waybar pill dock, 20px rounded frost panels, cyan active dots & crisp borders",
    badge: "Wayland",
    config: {
      activePresetId: "hyprland-glass",
      global: { fontMonoOverride: false, crispBorders: true, customAccentColor: "#38bdf8" },
      taskbar: {
        enabled: true,
        heightPx: 44,
        cornerRadiusPx: 20,
        floatingGapPx: 14,
        bgOpacity: 58,
        blurPx: 38,
        bgColor: "#0c1220",
        borderColor: "#38bdf8",
        borderWidthPx: 1,
        accentColor: "#38bdf8",
        indicatorStyle: "dot",
        iconGapPx: 10,
        showLabels: false,
        shadowEnabled: true,
      },
      startMenu: {
        enabled: true,
        widthPx: 680,
        maxHeightVh: 76,
        cornerRadiusPx: 22,
        bgOpacity: 62,
        blurPx: 42,
        bgColor: "#0c1220",
        borderColor: "#38bdf8",
        borderWidthPx: 1,
        gridColumns: 7,
        tileRadiusPx: 16,
        compactDensity: true,
        hideRecommended: false,
      },
      controlCenter: {
        enabled: true,
        widthPx: 370,
        cornerRadiusPx: 20,
        tileRadiusPx: 14,
        bgOpacity: 64,
        blurPx: 40,
        bgColor: "#0c1220",
        accentColor: "#38bdf8",
        borderColor: "#38bdf8",
        compactTiles: false,
      },
      widgets: {
        enabled: true,
        widthPx: 820,
        boardRadiusPx: 22,
        cardRadiusPx: 18,
        cardOpacity: 56,
        blurPx: 38,
        bgTint: "#0c1220",
        accentColor: "#38bdf8",
        columns: "2",
        compactSpacing: false,
      },
      contextMenu: {
        enabled: true,
        widthPx: 236,
        cornerRadiusPx: 16,
        itemPaddingY: 6,
        bgOpacity: 72,
        blurPx: 34,
        bgColor: "#0f172a",
        hoverColor: "#1d3354",
        borderColor: "#38bdf8",
        borderWidthPx: 1,
      },
      searchMenu: {
        enabled: true,
        widthPx: 640,
        cornerRadiusPx: 22,
        inputRadiusPx: 16,
        bgOpacity: 68,
        blurPx: 38,
        bgColor: "#0c1220",
        accentColor: "#38bdf8",
        compactResults: false,
      },
      appIcons: {
        enabled: true,
        shapePreset: "squircle",
        scalePercent: 104,
        radiusPercent: 28,
        saturationPercent: 112,
        hueRotateDeg: 0,
        glowPercent: 32,
        showPlate: true,
        plateColor: "#0f1b2e",
        plateBorderColor: "#38bdf8",
      },
    },
  },
  {
    id: "kde-breeze",
    name: "KDE Plasma Breeze",
    subtitle:
      "Full-width bottom bar, Breeze sky outlines, crisp underline indicators & spacious grid",
    badge: "Plasma",
    config: {
      activePresetId: "kde-breeze",
      global: { fontMonoOverride: false, crispBorders: true, customAccentColor: "#3daee9" },
      taskbar: {
        enabled: true,
        heightPx: 46,
        cornerRadiusPx: 6,
        floatingGapPx: 0,
        bgOpacity: 88,
        blurPx: 22,
        bgColor: "#1b1e20",
        borderColor: "#3daee9",
        borderWidthPx: 1,
        accentColor: "#3daee9",
        indicatorStyle: "full-bar",
        iconGapPx: 6,
        showLabels: true,
        shadowEnabled: true,
      },
      startMenu: {
        enabled: true,
        widthPx: 660,
        maxHeightVh: 78,
        cornerRadiusPx: 8,
        bgOpacity: 92,
        blurPx: 24,
        bgColor: "#1b1e20",
        borderColor: "#3daee9",
        borderWidthPx: 1,
        gridColumns: 6,
        tileRadiusPx: 6,
        compactDensity: false,
        hideRecommended: false,
      },
      controlCenter: {
        enabled: true,
        widthPx: 380,
        cornerRadiusPx: 8,
        tileRadiusPx: 6,
        bgOpacity: 92,
        blurPx: 24,
        bgColor: "#1b1e20",
        accentColor: "#3daee9",
        borderColor: "#3daee9",
        compactTiles: false,
      },
      widgets: {
        enabled: true,
        widthPx: 780,
        boardRadiusPx: 8,
        cardRadiusPx: 8,
        cardOpacity: 86,
        blurPx: 20,
        bgTint: "#1b1e20",
        accentColor: "#3daee9",
        columns: "auto",
        compactSpacing: false,
      },
      contextMenu: {
        enabled: true,
        widthPx: 245,
        cornerRadiusPx: 6,
        itemPaddingY: 5,
        bgOpacity: 95,
        blurPx: 18,
        bgColor: "#232629",
        hoverColor: "#2b4f68",
        borderColor: "#3daee9",
        borderWidthPx: 1,
      },
      searchMenu: {
        enabled: true,
        widthPx: 620,
        cornerRadiusPx: 8,
        inputRadiusPx: 6,
        bgOpacity: 92,
        blurPx: 22,
        bgColor: "#1b1e20",
        accentColor: "#3daee9",
        compactResults: false,
      },
      appIcons: {
        enabled: true,
        shapePreset: "default",
        scalePercent: 100,
        radiusPercent: 14,
        saturationPercent: 105,
        hueRotateDeg: 0,
        glowPercent: 10,
        showPlate: false,
        plateColor: "#232629",
        plateBorderColor: "#3daee9",
      },
    },
  },
  {
    id: "gnome-adwaita",
    name: "GNOME Adwaita Libadwaita",
    subtitle:
      "Elevated dark matte dock, generous rounded cards, blue Adwaita accents & circular icons",
    badge: "GTK4",
    config: {
      activePresetId: "gnome-adwaita",
      global: { fontMonoOverride: false, crispBorders: false, customAccentColor: "#3584e4" },
      taskbar: {
        enabled: true,
        heightPx: 54,
        cornerRadiusPx: 18,
        floatingGapPx: 12,
        bgOpacity: 94,
        blurPx: 16,
        bgColor: "#242424",
        borderColor: "#424242",
        borderWidthPx: 1,
        accentColor: "#3584e4",
        indicatorStyle: "dot",
        iconGapPx: 10,
        showLabels: false,
        shadowEnabled: true,
      },
      startMenu: {
        enabled: true,
        widthPx: 720,
        maxHeightVh: 82,
        cornerRadiusPx: 20,
        bgOpacity: 95,
        blurPx: 18,
        bgColor: "#242424",
        borderColor: "#424242",
        borderWidthPx: 1,
        gridColumns: 6,
        tileRadiusPx: 18,
        compactDensity: false,
        hideRecommended: true,
      },
      controlCenter: {
        enabled: true,
        widthPx: 368,
        cornerRadiusPx: 20,
        tileRadiusPx: 16,
        bgOpacity: 95,
        blurPx: 16,
        bgColor: "#242424",
        accentColor: "#3584e4",
        borderColor: "#424242",
        compactTiles: false,
      },
      widgets: {
        enabled: true,
        widthPx: 740,
        boardRadiusPx: 20,
        cardRadiusPx: 16,
        cardOpacity: 90,
        blurPx: 14,
        bgTint: "#242424",
        accentColor: "#3584e4",
        columns: "2",
        compactSpacing: false,
      },
      contextMenu: {
        enabled: true,
        widthPx: 230,
        cornerRadiusPx: 14,
        itemPaddingY: 7,
        bgOpacity: 96,
        blurPx: 14,
        bgColor: "#2e2e2e",
        hoverColor: "#3d3d3d",
        borderColor: "#484848",
        borderWidthPx: 1,
      },
      searchMenu: {
        enabled: true,
        widthPx: 600,
        cornerRadiusPx: 22,
        inputRadiusPx: 20,
        bgOpacity: 95,
        blurPx: 16,
        bgColor: "#242424",
        accentColor: "#3584e4",
        compactResults: false,
      },
      appIcons: {
        enabled: true,
        shapePreset: "circle",
        scalePercent: 105,
        radiusPercent: 50,
        saturationPercent: 100,
        hueRotateDeg: 0,
        glowPercent: 0,
        showPlate: true,
        plateColor: "#303030",
        plateBorderColor: "#4f4f4f",
      },
    },
  },
  {
    id: "nordic-minimal",
    name: "Nordic Polar Frost",
    subtitle: "Arctic Nord (#2e3440) palette with frost cyan highlights & desaturated calm icons",
    badge: "Nord",
    config: {
      activePresetId: "nordic-minimal",
      global: { fontMonoOverride: false, crispBorders: true, customAccentColor: "#88c0d0" },
      taskbar: {
        enabled: true,
        heightPx: 44,
        cornerRadiusPx: 10,
        floatingGapPx: 8,
        bgOpacity: 88,
        blurPx: 24,
        bgColor: "#2e3440",
        borderColor: "#4c566a",
        borderWidthPx: 1,
        accentColor: "#88c0d0",
        indicatorStyle: "underline",
        iconGapPx: 6,
        showLabels: false,
        shadowEnabled: false,
      },
      startMenu: {
        enabled: true,
        widthPx: 600,
        maxHeightVh: 74,
        cornerRadiusPx: 12,
        bgOpacity: 90,
        blurPx: 24,
        bgColor: "#2e3440",
        borderColor: "#4c566a",
        borderWidthPx: 1,
        gridColumns: 5,
        tileRadiusPx: 8,
        compactDensity: true,
        hideRecommended: false,
      },
      controlCenter: {
        enabled: true,
        widthPx: 344,
        cornerRadiusPx: 12,
        tileRadiusPx: 8,
        bgOpacity: 90,
        blurPx: 24,
        bgColor: "#2e3440",
        accentColor: "#88c0d0",
        borderColor: "#4c566a",
        compactTiles: true,
      },
      widgets: {
        enabled: true,
        widthPx: 720,
        boardRadiusPx: 12,
        cardRadiusPx: 10,
        cardOpacity: 86,
        blurPx: 20,
        bgTint: "#2e3440",
        accentColor: "#88c0d0",
        columns: "2",
        compactSpacing: true,
      },
      contextMenu: {
        enabled: true,
        widthPx: 224,
        cornerRadiusPx: 8,
        itemPaddingY: 5,
        bgOpacity: 94,
        blurPx: 20,
        bgColor: "#3b4252",
        hoverColor: "#4c566a",
        borderColor: "#616e88",
        borderWidthPx: 1,
      },
      searchMenu: {
        enabled: true,
        widthPx: 580,
        cornerRadiusPx: 12,
        inputRadiusPx: 8,
        bgOpacity: 90,
        blurPx: 24,
        bgColor: "#2e3440",
        accentColor: "#88c0d0",
        compactResults: true,
      },
      appIcons: {
        enabled: true,
        shapePreset: "monochrome",
        scalePercent: 96,
        radiusPercent: 18,
        saturationPercent: 55,
        hueRotateDeg: 10,
        glowPercent: 0,
        showPlate: true,
        plateColor: "#3b4252",
        plateBorderColor: "#4c566a",
      },
    },
  },
  {
    id: "cyberpunk-term",
    name: "Tiler Sharp Matrix",
    subtitle: "Zero-radius i3/sway sharp geometry, monospace shell text & neon emerald accents",
    badge: "Tiling",
    config: {
      activePresetId: "cyberpunk-term",
      global: { fontMonoOverride: true, crispBorders: true, customAccentColor: "#22c55e" },
      taskbar: {
        enabled: true,
        heightPx: 38,
        cornerRadiusPx: 0,
        floatingGapPx: 4,
        bgOpacity: 94,
        blurPx: 8,
        bgColor: "#070b09",
        borderColor: "#22c55e",
        borderWidthPx: 2,
        accentColor: "#22c55e",
        indicatorStyle: "full-bar",
        iconGapPx: 4,
        showLabels: true,
        shadowEnabled: false,
      },
      startMenu: {
        enabled: true,
        widthPx: 620,
        maxHeightVh: 76,
        cornerRadiusPx: 0,
        bgOpacity: 95,
        blurPx: 8,
        bgColor: "#070b09",
        borderColor: "#22c55e",
        borderWidthPx: 2,
        gridColumns: 6,
        tileRadiusPx: 0,
        compactDensity: true,
        hideRecommended: true,
      },
      controlCenter: {
        enabled: true,
        widthPx: 340,
        cornerRadiusPx: 0,
        tileRadiusPx: 0,
        bgOpacity: 95,
        blurPx: 8,
        bgColor: "#070b09",
        accentColor: "#22c55e",
        borderColor: "#22c55e",
        compactTiles: true,
      },
      widgets: {
        enabled: true,
        widthPx: 780,
        boardRadiusPx: 0,
        cardRadiusPx: 0,
        cardOpacity: 92,
        blurPx: 8,
        bgTint: "#070b09",
        accentColor: "#22c55e",
        columns: "3",
        compactSpacing: true,
      },
      contextMenu: {
        enabled: true,
        widthPx: 228,
        cornerRadiusPx: 0,
        itemPaddingY: 4,
        bgOpacity: 97,
        blurPx: 6,
        bgColor: "#09110d",
        hoverColor: "#14532d",
        borderColor: "#22c55e",
        borderWidthPx: 2,
      },
      searchMenu: {
        enabled: true,
        widthPx: 600,
        cornerRadiusPx: 0,
        inputRadiusPx: 0,
        bgOpacity: 95,
        blurPx: 8,
        bgColor: "#070b09",
        accentColor: "#22c55e",
        compactResults: true,
      },
      appIcons: {
        enabled: true,
        shapePreset: "neon",
        scalePercent: 98,
        radiusPercent: 0,
        saturationPercent: 145,
        hueRotateDeg: 18,
        glowPercent: 60,
        showPlate: true,
        plateColor: "#09140e",
        plateBorderColor: "#22c55e",
      },
    },
  },
];

export const INSTALLED_ADDONS_STORAGE_KEY = "sparkle_installed_addons_v1";
export const ULTIMATE_CONFIG_STORAGE_KEY = "sparkle_ultimate_customization_v1";
export const CHRISTMAS_CONFIG_STORAGE_KEY = "sparkle_christmas_holiday_v1";
export const ADDONS_CHANGED_EVENT = "sparkle:addons-updated";

function cloneUltimateConfig(src: UltimateCustomizationConfig): UltimateCustomizationConfig {
  return {
    activePresetId: src.activePresetId,
    global: { ...src.global },
    taskbar: { ...src.taskbar },
    startMenu: { ...src.startMenu },
    controlCenter: { ...src.controlCenter },
    widgets: { ...src.widgets },
    contextMenu: { ...src.contextMenu },
    searchMenu: { ...src.searchMenu },
    appIcons: { ...src.appIcons },
  };
}

function sanitizeInstalledIds(raw: unknown): AddOnId[] {
  if (!Array.isArray(raw)) return [];
  const valid = new Set<string>(ADDON_CATALOG.map((item) => item.id));
  return Array.from(
    new Set(raw.filter((id): id is AddOnId => typeof id === "string" && valid.has(id))),
  );
}

function mergeUltimateConfig(raw: unknown): UltimateCustomizationConfig {
  const base = cloneUltimateConfig(DEFAULT_ULTIMATE_CONFIG);
  if (!raw || typeof raw !== "object") return base;
  const obj = raw as Record<string, unknown>;
  const presetId = obj.activePresetId;
  if (
    presetId === "default" ||
    presetId === "hyprland-glass" ||
    presetId === "kde-breeze" ||
    presetId === "gnome-adwaita" ||
    presetId === "nordic-minimal" ||
    presetId === "cyberpunk-term" ||
    presetId === "custom"
  ) {
    base.activePresetId = presetId;
  }
  if (obj.global && typeof obj.global === "object") {
    Object.assign(base.global, obj.global);
  }
  if (obj.taskbar && typeof obj.taskbar === "object") {
    Object.assign(base.taskbar, obj.taskbar);
  }
  if (obj.startMenu && typeof obj.startMenu === "object") {
    Object.assign(base.startMenu, obj.startMenu);
  }
  if (obj.controlCenter && typeof obj.controlCenter === "object") {
    Object.assign(base.controlCenter, obj.controlCenter);
  }
  if (obj.widgets && typeof obj.widgets === "object") {
    Object.assign(base.widgets, obj.widgets);
  }
  if (obj.contextMenu && typeof obj.contextMenu === "object") {
    Object.assign(base.contextMenu, obj.contextMenu);
  }
  if (obj.searchMenu && typeof obj.searchMenu === "object") {
    Object.assign(base.searchMenu, obj.searchMenu);
  }
  if (obj.appIcons && typeof obj.appIcons === "object") {
    Object.assign(base.appIcons, obj.appIcons);
  }
  return base;
}

function mergeChristmasConfig(raw: unknown): ChristmasHolidayConfig {
  const base: ChristmasHolidayConfig = { ...DEFAULT_CHRISTMAS_CONFIG };
  if (!raw || typeof raw !== "object") return base;
  Object.assign(base, raw);
  return base;
}

function readInstalledAddOnsFromStorage(): AddOnId[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(INSTALLED_ADDONS_STORAGE_KEY);
    if (!raw) return [];
    return sanitizeInstalledIds(JSON.parse(raw));
  } catch {
    return [];
  }
}

function readUltimateConfigFromStorage(): UltimateCustomizationConfig {
  if (typeof window === "undefined") return cloneUltimateConfig(DEFAULT_ULTIMATE_CONFIG);
  try {
    const raw = localStorage.getItem(ULTIMATE_CONFIG_STORAGE_KEY);
    if (!raw) return cloneUltimateConfig(DEFAULT_ULTIMATE_CONFIG);
    return mergeUltimateConfig(JSON.parse(raw));
  } catch {
    return cloneUltimateConfig(DEFAULT_ULTIMATE_CONFIG);
  }
}

function readChristmasConfigFromStorage(): ChristmasHolidayConfig {
  if (typeof window === "undefined") return { ...DEFAULT_CHRISTMAS_CONFIG };
  try {
    const raw = localStorage.getItem(CHRISTMAS_CONFIG_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CHRISTMAS_CONFIG };
    return mergeChristmasConfig(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_CHRISTMAS_CONFIG };
  }
}

export function hexToRgba(hex: string, opacityPercent: number): string {
  const clamped = Math.max(0, Math.min(100, opacityPercent));
  const clean = hex.trim().replace("#", "");
  const normalized =
    clean.length === 3
      ? clean
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
    return `rgba(24, 28, 36, ${clamped / 100})`;
  }
  const r = parseInt(normalized.slice(0, 2), 16);
  const g = parseInt(normalized.slice(2, 4), 16);
  const b = parseInt(normalized.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${(clamped / 100).toFixed(3)})`;
}

export function buildIconFilterString(icons: UltimateAppIconsConfig): string {
  if (!icons.enabled) return "none";
  const parts: string[] = [];
  if (icons.shapePreset === "monochrome") {
    parts.push("grayscale(0.82)");
  } else if (icons.shapePreset === "retro") {
    parts.push("sepia(0.42)", "contrast(1.08)");
  }
  if (icons.saturationPercent !== 100) {
    parts.push(`saturate(${(icons.saturationPercent / 100).toFixed(2)})`);
  }
  if (icons.hueRotateDeg !== 0) {
    parts.push(`hue-rotate(${icons.hueRotateDeg}deg)`);
  }
  if (icons.glowPercent > 0) {
    const glowPx = Math.max(2, Math.round((icons.glowPercent / 100) * 14));
    parts.push(
      `drop-shadow(0 0 ${glowPx}px ${hexToRgba(icons.plateBorderColor || "#4cc2ff", 65)})`,
    );
  }
  return parts.length > 0 ? parts.join(" ") : "none";
}

export function applyAddOnDomEffects(
  installedIds: readonly AddOnId[],
  ultimate: UltimateCustomizationConfig,
  christmas: ChristmasHolidayConfig,
): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const hasUltimate = installedIds.includes("addon-ultimate-customization");
  const hasChristmas = installedIds.includes("addon-christmas-holiday") && christmas.enabled;

  root.dataset.ultChristmas = String(hasChristmas);
  root.dataset.ultChristmasAccent = String(hasChristmas && christmas.festiveAccent);

  root.dataset.ultEnabled = String(hasUltimate);
  root.dataset.ultMono = String(hasUltimate && ultimate.global.fontMonoOverride);
  root.dataset.ultCrispBorders = String(hasUltimate && ultimate.global.crispBorders);

  root.dataset.ultTaskbar = String(hasUltimate && ultimate.taskbar.enabled);
  root.dataset.ultStart = String(hasUltimate && ultimate.startMenu.enabled);
  root.dataset.ultControlCenter = String(hasUltimate && ultimate.controlCenter.enabled);
  root.dataset.ultWidgets = String(hasUltimate && ultimate.widgets.enabled);
  root.dataset.ultContextMenu = String(hasUltimate && ultimate.contextMenu.enabled);
  root.dataset.ultSearchMenu = String(hasUltimate && ultimate.searchMenu.enabled);
  root.dataset.ultIcons = String(hasUltimate && ultimate.appIcons.enabled);
  root.dataset.ultIconPlate = String(
    hasUltimate && ultimate.appIcons.enabled && ultimate.appIcons.showPlate,
  );
  root.dataset.ultTaskbarIndicator = ultimate.taskbar.indicatorStyle;

  if (!hasUltimate) {
    const props = [
      "--ult-accent",
      "--ult-tb-height",
      "--ult-tb-radius",
      "--ult-tb-gap",
      "--ult-tb-bg",
      "--ult-tb-blur",
      "--ult-tb-border",
      "--ult-tb-accent",
      "--ult-tb-icon-gap",
      "--ult-start-width",
      "--ult-start-height",
      "--ult-start-radius",
      "--ult-start-bg",
      "--ult-start-blur",
      "--ult-start-border",
      "--ult-start-tile-radius",
      "--ult-start-cols",
      "--ult-cc-width",
      "--ult-cc-radius",
      "--ult-cc-tile-radius",
      "--ult-cc-bg",
      "--ult-cc-blur",
      "--ult-cc-border",
      "--ult-cc-accent",
      "--ult-widgets-width",
      "--ult-widgets-radius",
      "--ult-widgets-card-radius",
      "--ult-widgets-card-bg",
      "--ult-widgets-blur",
      "--ult-widgets-accent",
      "--ult-menu-width",
      "--ult-menu-radius",
      "--ult-menu-pad-y",
      "--ult-menu-bg",
      "--ult-menu-hover",
      "--ult-menu-blur",
      "--ult-menu-border",
      "--ult-search-width",
      "--ult-search-radius",
      "--ult-search-input-radius",
      "--ult-search-bg",
      "--ult-search-blur",
      "--ult-search-accent",
      "--ult-icon-scale",
      "--ult-icon-radius",
      "--ult-icon-filter",
      "--ult-icon-plate-bg",
      "--ult-icon-plate-border",
    ];
    for (const prop of props) {
      root.style.removeProperty(prop);
    }
    return;
  }

  root.style.setProperty("--ult-accent", ultimate.global.customAccentColor);

  // Taskbar
  root.style.setProperty("--ult-tb-height", `${ultimate.taskbar.heightPx}px`);
  root.style.setProperty("--ult-tb-radius", `${ultimate.taskbar.cornerRadiusPx}px`);
  root.style.setProperty("--ult-tb-gap", `${ultimate.taskbar.floatingGapPx}px`);
  root.style.setProperty(
    "--ult-tb-bg",
    hexToRgba(ultimate.taskbar.bgColor, ultimate.taskbar.bgOpacity),
  );
  root.style.setProperty("--ult-tb-blur", `${ultimate.taskbar.blurPx}px`);
  root.style.setProperty(
    "--ult-tb-border",
    `${ultimate.taskbar.borderWidthPx}px solid ${hexToRgba(ultimate.taskbar.borderColor, 26)}`,
  );
  root.style.setProperty("--ult-tb-accent", ultimate.taskbar.accentColor);
  root.style.setProperty("--ult-tb-icon-gap", `${ultimate.taskbar.iconGapPx}px`);

  // Start Menu
  root.style.setProperty("--ult-start-width", `${ultimate.startMenu.widthPx}px`);
  root.style.setProperty("--ult-start-height", `${ultimate.startMenu.maxHeightVh}vh`);
  root.style.setProperty("--ult-start-radius", `${ultimate.startMenu.cornerRadiusPx}px`);
  root.style.setProperty(
    "--ult-start-bg",
    hexToRgba(ultimate.startMenu.bgColor, ultimate.startMenu.bgOpacity),
  );
  root.style.setProperty("--ult-start-blur", `${ultimate.startMenu.blurPx}px`);
  root.style.setProperty(
    "--ult-start-border",
    `${ultimate.startMenu.borderWidthPx}px solid ${hexToRgba(ultimate.startMenu.borderColor, 24)}`,
  );
  root.style.setProperty("--ult-start-tile-radius", `${ultimate.startMenu.tileRadiusPx}px`);
  root.style.setProperty("--ult-start-cols", String(ultimate.startMenu.gridColumns));

  // Control Center
  root.style.setProperty("--ult-cc-width", `${ultimate.controlCenter.widthPx}px`);
  root.style.setProperty("--ult-cc-radius", `${ultimate.controlCenter.cornerRadiusPx}px`);
  root.style.setProperty("--ult-cc-tile-radius", `${ultimate.controlCenter.tileRadiusPx}px`);
  root.style.setProperty(
    "--ult-cc-bg",
    hexToRgba(ultimate.controlCenter.bgColor, ultimate.controlCenter.bgOpacity),
  );
  root.style.setProperty("--ult-cc-blur", `${ultimate.controlCenter.blurPx}px`);
  root.style.setProperty(
    "--ult-cc-border",
    `1px solid ${hexToRgba(ultimate.controlCenter.borderColor, 24)}`,
  );
  root.style.setProperty("--ult-cc-accent", ultimate.controlCenter.accentColor);

  // Widgets
  root.style.setProperty("--ult-widgets-width", `${ultimate.widgets.widthPx}px`);
  root.style.setProperty("--ult-widgets-radius", `${ultimate.widgets.boardRadiusPx}px`);
  root.style.setProperty("--ult-widgets-card-radius", `${ultimate.widgets.cardRadiusPx}px`);
  root.style.setProperty(
    "--ult-widgets-card-bg",
    hexToRgba(ultimate.widgets.bgTint, ultimate.widgets.cardOpacity),
  );
  root.style.setProperty("--ult-widgets-blur", `${ultimate.widgets.blurPx}px`);
  root.style.setProperty("--ult-widgets-accent", ultimate.widgets.accentColor);

  // Context Menu
  root.style.setProperty("--ult-menu-width", `${ultimate.contextMenu.widthPx}px`);
  root.style.setProperty("--ult-menu-radius", `${ultimate.contextMenu.cornerRadiusPx}px`);
  root.style.setProperty("--ult-menu-pad-y", `${ultimate.contextMenu.itemPaddingY}px`);
  root.style.setProperty(
    "--ult-menu-bg",
    hexToRgba(ultimate.contextMenu.bgColor, ultimate.contextMenu.bgOpacity),
  );
  root.style.setProperty("--ult-menu-hover", ultimate.contextMenu.hoverColor);
  root.style.setProperty("--ult-menu-blur", `${ultimate.contextMenu.blurPx}px`);
  root.style.setProperty(
    "--ult-menu-border",
    `${ultimate.contextMenu.borderWidthPx}px solid ${hexToRgba(ultimate.contextMenu.borderColor, 26)}`,
  );

  // Search Menu
  root.style.setProperty("--ult-search-width", `${ultimate.searchMenu.widthPx}px`);
  root.style.setProperty("--ult-search-radius", `${ultimate.searchMenu.cornerRadiusPx}px`);
  root.style.setProperty("--ult-search-input-radius", `${ultimate.searchMenu.inputRadiusPx}px`);
  root.style.setProperty(
    "--ult-search-bg",
    hexToRgba(ultimate.searchMenu.bgColor, ultimate.searchMenu.bgOpacity),
  );
  root.style.setProperty("--ult-search-blur", `${ultimate.searchMenu.blurPx}px`);
  root.style.setProperty("--ult-search-accent", ultimate.searchMenu.accentColor);

  // App Icons
  root.style.setProperty("--ult-icon-scale", (ultimate.appIcons.scalePercent / 100).toFixed(2));
  root.style.setProperty("--ult-icon-radius", `${ultimate.appIcons.radiusPercent}%`);
  root.style.setProperty("--ult-icon-filter", buildIconFilterString(ultimate.appIcons));
  root.style.setProperty("--ult-icon-plate-bg", hexToRgba(ultimate.appIcons.plateColor, 78));
  root.style.setProperty(
    "--ult-icon-plate-border",
    `1px solid ${hexToRgba(ultimate.appIcons.plateBorderColor, 34)}`,
  );
}

let cachedInstalledAddOns: AddOnId[] | null = null;
let cachedUltimateConfig: UltimateCustomizationConfig | null = null;
let cachedChristmasConfig: ChristmasHolidayConfig | null = null;

const installedListeners = new Set<() => void>();
const ultimateListeners = new Set<() => void>();
const christmasListeners = new Set<() => void>();

function ensureSnapshots() {
  if (cachedInstalledAddOns === null) {
    cachedInstalledAddOns = readInstalledAddOnsFromStorage();
  }
  if (cachedUltimateConfig === null) {
    cachedUltimateConfig = readUltimateConfigFromStorage();
  }
  if (cachedChristmasConfig === null) {
    cachedChristmasConfig = readChristmasConfigFromStorage();
  }
}

function getInstalledSnapshot(): AddOnId[] {
  ensureSnapshots();
  return cachedInstalledAddOns!;
}

function getUltimateSnapshot(): UltimateCustomizationConfig {
  ensureSnapshots();
  return cachedUltimateConfig!;
}

function getChristmasSnapshot(): ChristmasHolidayConfig {
  ensureSnapshots();
  return cachedChristmasConfig!;
}

function syncDom() {
  ensureSnapshots();
  applyAddOnDomEffects(cachedInstalledAddOns!, cachedUltimateConfig!, cachedChristmasConfig!);
}

function emitInstalled() {
  syncDom();
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(ADDONS_CHANGED_EVENT));
  }
  installedListeners.forEach((fn) => fn());
}

function emitUltimate() {
  syncDom();
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(ADDONS_CHANGED_EVENT));
  }
  ultimateListeners.forEach((fn) => fn());
}

function emitChristmas() {
  syncDom();
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(ADDONS_CHANGED_EVENT));
  }
  christmasListeners.forEach((fn) => fn());
}

function persistInstalledAddOns(nextIds: AddOnId[]) {
  const sanitized = sanitizeInstalledIds(nextIds);
  cachedInstalledAddOns = sanitized;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(INSTALLED_ADDONS_STORAGE_KEY, JSON.stringify(sanitized));
    } catch {
      // ignore storage errors
    }
  }
  emitInstalled();
}

function persistUltimateConfig(nextConfig: UltimateCustomizationConfig) {
  cachedUltimateConfig = cloneUltimateConfig(nextConfig);
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(ULTIMATE_CONFIG_STORAGE_KEY, JSON.stringify(cachedUltimateConfig));
    } catch {
      // ignore storage errors
    }
  }
  emitUltimate();
}

function persistChristmasConfig(nextConfig: ChristmasHolidayConfig) {
  cachedChristmasConfig = { ...nextConfig };
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(CHRISTMAS_CONFIG_STORAGE_KEY, JSON.stringify(cachedChristmasConfig));
    } catch {
      // ignore storage errors
    }
  }
  emitChristmas();
}

if (typeof window !== "undefined") {
  syncDom();
  window.addEventListener("storage", (e) => {
    if (
      e.key === INSTALLED_ADDONS_STORAGE_KEY ||
      e.key === ULTIMATE_CONFIG_STORAGE_KEY ||
      e.key === CHRISTMAS_CONFIG_STORAGE_KEY ||
      e.key === null
    ) {
      cachedInstalledAddOns = readInstalledAddOnsFromStorage();
      cachedUltimateConfig = readUltimateConfigFromStorage();
      cachedChristmasConfig = readChristmasConfigFromStorage();
      syncDom();
      installedListeners.forEach((fn) => fn());
      ultimateListeners.forEach((fn) => fn());
      christmasListeners.forEach((fn) => fn());
    }
  });
}

export function useInstalledAddOns(): AddOnId[] {
  return useSyncExternalStore(
    (listener) => {
      installedListeners.add(listener);
      return () => installedListeners.delete(listener);
    },
    getInstalledSnapshot,
    () => [],
  );
}

export function useIsAddOnInstalled(id: AddOnId): boolean {
  const installed = useInstalledAddOns();
  return installed.includes(id);
}

export function useUltimateCustomization(): {
  isInstalled: boolean;
  config: UltimateCustomizationConfig;
} {
  const isInstalled = useIsAddOnInstalled("addon-ultimate-customization");
  const config = useSyncExternalStore(
    (listener) => {
      ultimateListeners.add(listener);
      return () => ultimateListeners.delete(listener);
    },
    getUltimateSnapshot,
    () => DEFAULT_ULTIMATE_CONFIG,
  );
  return { isInstalled, config };
}

export function useChristmasHoliday(): {
  isInstalled: boolean;
  config: ChristmasHolidayConfig;
} {
  const isInstalled = useIsAddOnInstalled("addon-christmas-holiday");
  const config = useSyncExternalStore(
    (listener) => {
      christmasListeners.add(listener);
      return () => christmasListeners.delete(listener);
    },
    getChristmasSnapshot,
    () => DEFAULT_CHRISTMAS_CONFIG,
  );
  return { isInstalled, config };
}

export function getInstalledAddOns(): AddOnId[] {
  return getInstalledSnapshot();
}

export function isAddOnInstalled(id: AddOnId): boolean {
  return getInstalledSnapshot().includes(id);
}

export function installAddOn(id: AddOnId): void {
  const current = getInstalledSnapshot();
  if (!current.includes(id)) {
    persistInstalledAddOns([...current, id]);
  }

  if (id === "addon-win8-metroui") {
    updateMultipleSettings({
      startScreen: true,
      metroDialog: true,
      settingsImmersive: true,
      charmBars: true,
      metroOobe: true,
      sunValleyLayout: false,
    });
  } else if (id === "addon-sun-valley") {
    updateMultipleSettings({
      sunValleyLayout: true,
      fluentMenu: true,
      coloredTiles: true,
      newPowerScreenLayout: true,
      startScreen: false,
    });
  } else if (id === "addon-christmas-holiday") {
    const currentChristmas = getChristmasSnapshot();
    persistChristmasConfig({ ...currentChristmas, enabled: true });
  }
}

export function uninstallAddOn(id: AddOnId): void {
  const current = getInstalledSnapshot();
  if (current.includes(id)) {
    persistInstalledAddOns(current.filter((item) => item !== id));
  }

  if (id === "addon-win8-metroui") {
    updateMultipleSettings({
      startScreen: false,
      metroDialog: false,
      settingsImmersive: false,
      charmBars: false,
      metroOobe: false,
    });
  } else if (id === "addon-sun-valley") {
    updateMultipleSettings({
      sunValleyLayout: false,
      fluentMenu: false,
      coloredTiles: false,
      newPowerScreenLayout: false,
    });
  } else if (id === "addon-christmas-holiday") {
    const currentChristmas = getChristmasSnapshot();
    persistChristmasConfig({ ...currentChristmas, enabled: false });
  }
}

export function applyUltimatePreset(presetId: Exclude<UltimatePresetId, "custom">): void {
  const found = ULTIMATE_LINUX_PRESETS.find((preset) => preset.id === presetId);
  if (!found) return;
  persistUltimateConfig(cloneUltimateConfig(found.config));
}

export function updateUltimateSection<K extends UltimateSectionKey | "global">(
  section: K,
  patch: Partial<UltimateCustomizationConfig[K]>,
): void {
  const current = cloneUltimateConfig(getUltimateSnapshot());
  const nextSection = { ...current[section], ...patch };
  const next: UltimateCustomizationConfig = {
    ...current,
    activePresetId: "custom",
    [section]: nextSection,
  };
  persistUltimateConfig(next);
}

export function resetUltimateCustomization(): void {
  persistUltimateConfig(cloneUltimateConfig(DEFAULT_ULTIMATE_CONFIG));
}

export function exportUltimateConfigJson(): string {
  return JSON.stringify(getUltimateSnapshot(), null, 2);
}

export function importUltimateConfigJson(jsonText: string): { ok: boolean; error?: string } {
  try {
    const parsed: unknown = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== "object") {
      return { ok: false, error: "Configuration must be a valid JSON object." };
    }
    persistUltimateConfig(mergeUltimateConfig(parsed));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to parse JSON configuration.",
    };
  }
}

export function updateChristmasConfig(patch: Partial<ChristmasHolidayConfig>): void {
  const current = getChristmasSnapshot();
  persistChristmasConfig({ ...current, ...patch });
}

export function reloadAddOnStoresFromStorage(): void {
  cachedInstalledAddOns = readInstalledAddOnsFromStorage();
  cachedUltimateConfig = readUltimateConfigFromStorage();
  cachedChristmasConfig = readChristmasConfigFromStorage();
  syncDom();
  installedListeners.forEach((fn) => fn());
  ultimateListeners.forEach((fn) => fn());
  christmasListeners.forEach((fn) => fn());
}
