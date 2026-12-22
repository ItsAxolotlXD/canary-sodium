// @ts-nocheck -- ported as-is from the original Sparkle project, which was not written for this strict TypeScript setup.
import { useSyncExternalStore } from "react";
import { CustomKeybinds } from "../types";
import { DEFAULT_KEYBINDS } from "../utils/keybinds";
import { keyboardSound } from "../utils/keyboardSound";
import {
  DEFAULT_WALLPAPER_ID,
  SPOTLIGHT_COLLECTION_THEME_ID,
  WINDOWS_WALLPAPERS,
  getWallpaperById,
  getWallpaperForMode,
  type WallpaperOption,
} from "../constants/wallpapers";
import {
  getCurrentSpotlightPhoto,
  normalizeSpotlightInterval,
  normalizeSpotlightTarget,
  type SpotlightInterval,
  type SpotlightTarget,
} from "../services/spotlightService";

export interface SystemSettings {
  theme: "dark" | "light";
  themeVersion?: number;
  superDarkMode: boolean;
  spatialGlass: boolean;
  spatialGlassVersion?: number;
  spatialGlassOpacity: number; // 0 to 100 (%)
  spatialGlassBlur: number; // 0 to 100 (%)
  liquidGlass: boolean;
  disableShinyOutline?: boolean;
  dockToSidebar: boolean;
  fontScale: number; // 0: Cực nhỏ, 1: Nhỏ, 2: Trung bình, 3: Lớn, 4: Cực lớn
  fontScaleVersion?: number;
  autoScrollBanner: boolean;
  autoHideSidebar: boolean;
  hoverToExpand: boolean;
  hoverToExpandVersion?: number;
  searchCategories: boolean;
  searchNews: boolean;
  searchTv: boolean;
  searchChannelNumber: boolean;
  searchSettings: boolean;
  reduceAllMotion: boolean;
  animateWindows: boolean;
  animateDock: boolean;
  animateDockFlyouts: boolean;
  animateContextMenus: boolean;
  animateWindowControls: boolean;
  animateSidebar: boolean;
  animateModals: boolean;
  animatePageTransitions: boolean;
  immersiveSearch: boolean;
  nativeKeyboard: boolean;
  nativeKeyboardVersion?: number;
  keyboardNumberRow: boolean;
  keyboardClipboard: boolean;
  keyboardSoundEnabled: boolean;
  immersiveSidebar: boolean;
  sidebarPosition: "left" | "right";
  navigationMode: "sidebar" | "topbar" | "floaty";
  navModeVersion?: number;
  floatingSearchBar: boolean;
  floatingSearchBarVersion?: number;
  streamAspectRatio: "16:9" | "4:3";
  developerMode: boolean;
  animatedBootScreen: boolean;
  triangleExperiment: boolean;
  triangleExperimentVersion?: number;
  tabbedSparkle: boolean;
  windowsMode: boolean;
  windowsModeVersion?: number;
  mobileMode: boolean;
  floatBar: boolean;
  floatBarVersion?: number;
  splitTaskbar: boolean;
  splitTaskbarVersion?: number;
  customMouseCursor: boolean;
  customMouseCursorVersion?: number;
  customMouseCursorSize: number;
  customMouseCursorColor: string;
  customMouseCursorStyle: "classic" | "solid" | "outline";
  startLayoutConcept: boolean;
  startLayoutConceptVersion?: number;
  discoverFunctional: boolean;
  discoverFunctionalVersion?: number;
  winUIDropdownMenus: boolean;
  winUIDropdownMenusVersion?: number;
  updatedFluentIcons: boolean;
  updatedFluentIconsVersion?: number;
  newFluentIcons: boolean;
  newFluentIconsVersion?: number;
  radiusCornerTest: boolean;
  radiusCornerTestVersion?: number;
  webViewWidgetsExperience: boolean;
  webViewWidgetsExperienceVersion?: number;
  startScreen: boolean;
  startScreenVersion?: number;
  startScreenDesktop?: boolean;
  startScreenMobile?: boolean;
  metroDialog: boolean;
  metroDialogVersion?: number;
  fluentMenu: boolean;
  fluentMenuVersion?: number;
  sunValleyLayout: boolean;
  sunValleyLayoutVersion?: number;
  coloredTiles: boolean;
  coloredTilesVersion?: number;
  newPowerScreenLayout: boolean;
  newPowerScreenLayoutVersion?: number;
  settingsImmersive: boolean;
  settingsImmersiveVersion?: number;
  charmBars: boolean;
  charmBarsVersion?: number;
  metroOobe: boolean;
  metroOobeVersion?: number;
  windowsWallpaper: string;
  wallpaperVersion?: number;
  spotlightInterval: SpotlightInterval;
  spotlightTarget: SpotlightTarget;
  spotlightStaticWallpaper?: string;
  windowsUiScale: "small" | "default" | "large";
  taskbarSearchStyle: "box" | "button";
  taskbarScale: "small" | "default" | "large";
  taskbarAlignment: "center" | "left";
  taskbarLocation: "bottom" | "top" | "left" | "right";
  refreshedSearchIcon: boolean;
  refreshedSearchIconVersion?: number;
  newWatchTab: boolean;
  fluentIcons: boolean;
  dynamicSidebarIcons: boolean;
  useFlumojs: boolean;
  pageAnimation: "slideUp" | "zoomIn";
  pageLoading: boolean;
  pageLoadingVersion?: number;
  loadPagesSequentially: boolean;
  openSettingsInNewTab: boolean;
  customKeybinds: CustomKeybinds;
}

export const getDefaultNavigationMode = (): "sidebar" | "topbar" | "floaty" => {
  return "sidebar";
};

export const getDefaultWindowsMode = (): boolean => {
  return true;
};

export const DEFAULT_SETTINGS: SystemSettings = {
  theme: "dark", // Ban đêm (Dark mode) là mặc định
  themeVersion: 2,
  superDarkMode: false,
  spatialGlass: true,
  spatialGlassVersion: 3,
  spatialGlassOpacity: 20, // 20% mặc định cho Dark mode
  spatialGlassBlur: 10, // 10%
  liquidGlass: true,
  disableShinyOutline: false,
  dockToSidebar: true,
  fontScale: 2, // Mặc định là "Trung bình" (quy chuẩn chuẩn cho cả desktop nhỏ và mobile)
  fontScaleVersion: 2,
  autoScrollBanner: true,
  autoHideSidebar: false,
  hoverToExpand: true,
  hoverToExpandVersion: 1,
  searchCategories: true,
  searchNews: true,
  searchTv: true,
  searchChannelNumber: true,
  searchSettings: true,
  reduceAllMotion: false,
  animateWindows: true,
  animateDock: true,
  animateDockFlyouts: true,
  animateContextMenus: true,
  animateWindowControls: true,
  animateSidebar: true,
  animateModals: true,
  animatePageTransitions: true,
  immersiveSearch: true,
  nativeKeyboard: typeof window !== "undefined" ? window.innerWidth < 768 : false,
  nativeKeyboardVersion: 3,
  keyboardNumberRow: false,
  keyboardClipboard: true,
  keyboardSoundEnabled: true,
  immersiveSidebar: false,
  sidebarPosition: "left",
  navigationMode: "sidebar",
  navModeVersion: 3,
  floatingSearchBar: true,
  floatingSearchBarVersion: 1,
  streamAspectRatio: "16:9",
  developerMode: false,
  animatedBootScreen: false,
  triangleExperiment: true,
  triangleExperimentVersion: 1,
  tabbedSparkle: false,
  windowsMode: getDefaultWindowsMode(),
  windowsModeVersion: 2,
  mobileMode: false,
  floatBar: true,
  floatBarVersion: 1,
  splitTaskbar: false,
  splitTaskbarVersion: 1,
  customMouseCursor: false,
  customMouseCursorVersion: 1,
  customMouseCursorSize: 100,
  customMouseCursorColor: "#38bdf8",
  customMouseCursorStyle: "classic",
  startLayoutConcept: true,
  startLayoutConceptVersion: 1,
  discoverFunctional: false,
  discoverFunctionalVersion: 1,
  winUIDropdownMenus: true,
  winUIDropdownMenusVersion: 1,
  updatedFluentIcons: false,
  updatedFluentIconsVersion: 1,
  newFluentIcons: false,
  newFluentIconsVersion: 1,
  radiusCornerTest: true,
  radiusCornerTestVersion: 1,
  webViewWidgetsExperience: true,
  webViewWidgetsExperienceVersion: 1,
  startScreen: false,
  startScreenVersion: 3,
  metroDialog: false,
  metroDialogVersion: 1,
  fluentMenu: false,
  fluentMenuVersion: 1,
  sunValleyLayout: false,
  sunValleyLayoutVersion: 1,
  coloredTiles: false,
  coloredTilesVersion: 1,
  newPowerScreenLayout: false,
  newPowerScreenLayoutVersion: 1,
  settingsImmersive: false,
  settingsImmersiveVersion: 1,
  charmBars: false,
  charmBarsVersion: 1,
  metroOobe: false,
  metroOobeVersion: 3,
  windowsWallpaper: DEFAULT_WALLPAPER_ID,
  wallpaperVersion: 3,
  spotlightInterval: "1m",
  spotlightTarget: "both",
  spotlightStaticWallpaper: DEFAULT_WALLPAPER_ID,
  windowsUiScale: "default",
  taskbarSearchStyle: "box",
  taskbarScale: "default",
  taskbarAlignment: "center",
  taskbarLocation: "bottom",
  refreshedSearchIcon: true,
  refreshedSearchIconVersion: 1,
  newWatchTab: false,
  fluentIcons: false,
  dynamicSidebarIcons: true,
  useFlumojs: true,
  pageAnimation: "slideUp",
  pageLoading: false,
  pageLoadingVersion: 2,
  loadPagesSequentially: false,
  openSettingsInNewTab: false,
  customKeybinds: DEFAULT_KEYBINDS,
};

export type TaskbarLocation = "bottom" | "top" | "left" | "right";

export const FLOAT_BAR_BOTTOM_GAP_PX = 10;
export const MOBILE_TOP_BAR_HEIGHT_PX = 36;
export const MOBILE_TASKBAR_HEIGHT_PX = 52;

export const getTaskbarHeightPx = (
  scale?: "small" | "default" | "large",
  isFloating = false,
): number => {
  if (isFloating) {
    if (scale === "small") return 40;
    if (scale === "large") return 56;
    return 48;
  }
  if (scale === "small") return 40;
  if (scale === "large") return 56;
  return 48;
};

export const getTaskbarWidthPx = (
  scale?: "small" | "default" | "large",
  isFloating = false,
): number => {
  if (isFloating) {
    if (scale === "small") return 48;
    if (scale === "large") return 64;
    return 56;
  }
  if (scale === "small") return 48;
  if (scale === "large") return 64;
  return 56;
};

export const getTaskbarThicknessPx = (
  scale?: "small" | "default" | "large",
  isFloating = false,
  location: TaskbarLocation = "bottom",
): number => {
  if (location === "left" || location === "right") {
    return getTaskbarWidthPx(scale, isFloating);
  }
  return getTaskbarHeightPx(scale, isFloating);
};

export const getWindowsUiScaleMultiplier = (scale?: "small" | "default" | "large"): number => {
  if (scale === "small") return 0.88;
  if (scale === "large") return 1.12;
  return 1;
};

export const FONT_SCALE_CONFIG = [
  { label: "Cực nhỏ", value: 75, badge: "Cực nhỏ", scale: "0.78" },
  { label: "Nhỏ", value: 88, badge: "Nhỏ", scale: "0.88" },
  { label: "Trung bình", value: 100, badge: "Trung bình", scale: "1" },
  { label: "Lớn", value: 112, badge: "Lớn", scale: "1.12" },
  { label: "Cực lớn", value: 125, badge: "Cực lớn", scale: "1.24" },
];

export const getStoredSettings = (): SystemSettings => {
  try {
    const saved = localStorage.getItem("waves_system_settings");

    if (saved) {
      const parsed = JSON.parse(saved);
      const isTabbedSparkle =
        typeof parsed.tabbedSparkle === "boolean" ? parsed.tabbedSparkle : false;
      const isWindowsMode =
        parsed.windowsModeVersion === 2 && typeof parsed.windowsMode === "boolean"
          ? parsed.windowsMode
          : true;
      let fontScale =
        typeof parsed.fontScale === "number" ? parsed.fontScale : DEFAULT_SETTINGS.fontScale;
      // Auto-migrate from old 4-item scheme if needed
      if (parsed.fontScaleVersion !== 2) {
        if (fontScale === 1) {
          fontScale = 2; // Old 'Mặc định' was idx 1 -> now 'Trung bình' at idx 2
        } else if (fontScale === 0) {
          fontScale = 1; // Old 'Nhỏ' was idx 0 -> now 'Nhỏ' at idx 1
        } else if (fontScale === 2) {
          fontScale = 3; // Old 'Lớn' was idx 2 -> now 'Lớn' at idx 3
        } else if (fontScale === 3) {
          fontScale = 4; // Old 'Cực lớn' was idx 3 -> now 'Cực lớn' at idx 4
        } else {
          fontScale = 2;
        }
      }
      let navigationMode = parsed.navigationMode;
      if (navigationMode === "immersive" || navigationMode === "immersive_floaty") {
        navigationMode = "floaty";
      }
      // Side View (sidebar) is the default navigation mode
      if (!navigationMode || parsed.navModeVersion !== 3) {
        navigationMode = "sidebar";
      }
      const immersiveSearch = parsed.immersiveSearchVersion === 2 ? parsed.immersiveSearch : true;
      const theme =
        parsed.themeVersion === 2 ? (parsed.theme === "light" ? "light" : "dark") : "dark";
      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
        theme,
        themeVersion: 2,
        immersiveSearch,
        immersiveSearchVersion: 2,
        navigationMode: navigationMode || DEFAULT_SETTINGS.navigationMode,
        navModeVersion: 2,
        floatingSearchBar:
          parsed.floatingSearchBarVersion === 1
            ? typeof parsed.floatingSearchBar === "boolean"
              ? parsed.floatingSearchBar
              : true
            : true,
        floatingSearchBarVersion: 1,
        nativeKeyboard:
          parsed.nativeKeyboardVersion === 3
            ? typeof parsed.nativeKeyboard === "boolean"
              ? parsed.nativeKeyboard
              : typeof window !== "undefined"
                ? window.innerWidth < 768
                : false
            : typeof window !== "undefined"
              ? window.innerWidth < 768
              : false,
        nativeKeyboardVersion: 3,
        keyboardNumberRow:
          typeof parsed.keyboardNumberRow === "boolean"
            ? parsed.keyboardNumberRow
            : DEFAULT_SETTINGS.keyboardNumberRow,
        keyboardClipboard:
          typeof parsed.keyboardClipboard === "boolean"
            ? parsed.keyboardClipboard
            : DEFAULT_SETTINGS.keyboardClipboard,
        keyboardSoundEnabled:
          typeof parsed.keyboardSoundEnabled === "boolean"
            ? parsed.keyboardSoundEnabled
            : DEFAULT_SETTINGS.keyboardSoundEnabled,
        useFlumojs:
          typeof parsed.useFlumojs === "boolean" ? parsed.useFlumojs : DEFAULT_SETTINGS.useFlumojs,
        superDarkMode:
          typeof parsed.superDarkMode === "boolean"
            ? parsed.superDarkMode
            : DEFAULT_SETTINGS.superDarkMode,
        spatialGlass:
          parsed.spatialGlassVersion >= 2
            ? typeof parsed.spatialGlass === "boolean"
              ? parsed.spatialGlass
              : true
            : true,
        spatialGlassVersion: 3,
        spatialGlassOpacity:
          typeof parsed.spatialGlassOpacity === "number"
            ? Math.max(0, Math.min(100, parsed.spatialGlassOpacity))
            : 20,
        spatialGlassBlur:
          parsed.spatialGlassVersion === 3 && typeof parsed.spatialGlassBlur === "number"
            ? Math.max(0, Math.min(100, parsed.spatialGlassBlur))
            : 10,
        liquidGlass:
          typeof parsed.liquidGlass === "boolean"
            ? parsed.liquidGlass
            : DEFAULT_SETTINGS.liquidGlass,
        disableShinyOutline: false,
        customKeybinds: {
          ...DEFAULT_KEYBINDS,
          ...(parsed.customKeybinds || {}),
        },
        animatedBootScreen:
          typeof parsed.animatedBootScreen === "boolean" ? parsed.animatedBootScreen : false,
        triangleExperiment:
          parsed.triangleExperimentVersion === 1
            ? typeof parsed.triangleExperiment === "boolean"
              ? parsed.triangleExperiment
              : true
            : true,
        triangleExperimentVersion: 1,
        tabbedSparkle: isTabbedSparkle,
        windowsMode: isWindowsMode,
        windowsModeVersion: 2,
        mobileMode: typeof parsed.mobileMode === "boolean" ? parsed.mobileMode : false,
        floatBar:
          parsed.floatBarVersion === 1
            ? typeof parsed.floatBar === "boolean"
              ? parsed.floatBar
              : true
            : true,
        floatBarVersion: 1,
        splitTaskbar:
          parsed.splitTaskbarVersion === 1 && typeof parsed.splitTaskbar === "boolean"
            ? parsed.splitTaskbar
            : false,
        splitTaskbarVersion: 1,
        customMouseCursor:
          parsed.customMouseCursorVersion === 1 && typeof parsed.customMouseCursor === "boolean"
            ? parsed.customMouseCursor
            : false,
        customMouseCursorVersion: 1,
        customMouseCursorSize:
          typeof parsed.customMouseCursorSize === "number"
            ? Math.max(70, Math.min(160, parsed.customMouseCursorSize))
            : DEFAULT_SETTINGS.customMouseCursorSize,
        customMouseCursorColor:
          typeof parsed.customMouseCursorColor === "string" &&
          /^#[0-9a-f]{6}$/i.test(parsed.customMouseCursorColor)
            ? parsed.customMouseCursorColor
            : DEFAULT_SETTINGS.customMouseCursorColor,
        customMouseCursorStyle:
          parsed.customMouseCursorStyle === "solid" || parsed.customMouseCursorStyle === "outline"
            ? parsed.customMouseCursorStyle
            : "classic",
        startLayoutConcept:
          parsed.startLayoutConceptVersion === 1
            ? typeof parsed.startLayoutConcept === "boolean"
              ? parsed.startLayoutConcept
              : true
            : true,
        startLayoutConceptVersion: 1,
        discoverFunctional:
          parsed.discoverFunctionalVersion === 1
            ? typeof parsed.discoverFunctional === "boolean"
              ? parsed.discoverFunctional
              : false
            : false,
        discoverFunctionalVersion: 1,
        winUIDropdownMenus:
          parsed.winUIDropdownMenusVersion === 1
            ? typeof parsed.winUIDropdownMenus === "boolean"
              ? parsed.winUIDropdownMenus
              : true
            : true,
        winUIDropdownMenusVersion: 1,
        updatedFluentIcons:
          parsed.updatedFluentIconsVersion === 1
            ? typeof parsed.updatedFluentIcons === "boolean"
              ? parsed.updatedFluentIcons
              : false
            : false,
        updatedFluentIconsVersion: 1,
        newFluentIcons:
          parsed.newFluentIconsVersion === 1
            ? typeof parsed.newFluentIcons === "boolean"
              ? parsed.newFluentIcons
              : false
            : false,
        newFluentIconsVersion: 1,
        radiusCornerTest:
          parsed.radiusCornerTestVersion === 1
            ? typeof parsed.radiusCornerTest === "boolean"
              ? parsed.radiusCornerTest
              : true
            : true,
        radiusCornerTestVersion: 1,
        webViewWidgetsExperience:
          parsed.webViewWidgetsExperienceVersion === 1
            ? typeof parsed.webViewWidgetsExperience === "boolean"
              ? parsed.webViewWidgetsExperience
              : true
            : true,
        webViewWidgetsExperienceVersion: 1,
        startScreen: (() => {
          const isMobile = typeof parsed.mobileMode === "boolean" ? parsed.mobileMode : false;
          if (parsed.startScreenVersion === 3) {
            if (isMobile) {
              return typeof parsed.startScreenMobile === "boolean"
                ? parsed.startScreenMobile
                : false;
            }
            if (typeof parsed.startScreenDesktop === "boolean") {
              return parsed.startScreenDesktop;
            }
            if (typeof parsed.startScreen === "boolean") {
              return parsed.startScreen;
            }
          }
          return false;
        })(),
        startScreenVersion: 3,
        ...(parsed.startScreenVersion === 3 && typeof parsed.startScreenDesktop === "boolean"
          ? { startScreenDesktop: parsed.startScreenDesktop }
          : {}),
        ...(parsed.startScreenVersion === 3 && typeof parsed.startScreenMobile === "boolean"
          ? { startScreenMobile: parsed.startScreenMobile }
          : {}),
        metroDialog:
          parsed.metroDialogVersion === 1 && typeof parsed.metroDialog === "boolean"
            ? parsed.metroDialog
            : false,
        metroDialogVersion: 1,
        fluentMenu:
          parsed.fluentMenuVersion === 1 && typeof parsed.fluentMenu === "boolean"
            ? parsed.fluentMenu
            : false,
        fluentMenuVersion: 1,
        sunValleyLayout:
          parsed.sunValleyLayoutVersion === 1 && typeof parsed.sunValleyLayout === "boolean"
            ? parsed.sunValleyLayout
            : parsed.sunValleyTaskbarVersion === 1 && typeof parsed.sunValleyTaskbar === "boolean"
              ? parsed.sunValleyTaskbar
              : false,
        sunValleyLayoutVersion: 1,
        coloredTiles:
          parsed.coloredTilesVersion === 1 && typeof parsed.coloredTiles === "boolean"
            ? parsed.coloredTiles
            : false,
        coloredTilesVersion: 1,
        newPowerScreenLayout:
          parsed.newPowerScreenLayoutVersion === 1 &&
          typeof parsed.newPowerScreenLayout === "boolean"
            ? parsed.newPowerScreenLayout
            : false,
        newPowerScreenLayoutVersion: 1,
        settingsImmersive:
          parsed.settingsImmersiveVersion === 1 && typeof parsed.settingsImmersive === "boolean"
            ? parsed.settingsImmersive
            : false,
        settingsImmersiveVersion: 1,
        charmBars:
          parsed.charmBarsVersion === 1 && typeof parsed.charmBars === "boolean"
            ? parsed.charmBars
            : false,
        charmBarsVersion: 1,
        metroOobe:
          parsed.metroOobeVersion === 3 && typeof parsed.metroOobe === "boolean"
            ? parsed.metroOobe
            : false,
        metroOobeVersion: 3,
        windowsWallpaper:
          parsed.wallpaperVersion === 3 &&
          WINDOWS_WALLPAPERS.some((w) => w.id === parsed.windowsWallpaper)
            ? parsed.windowsWallpaper
            : DEFAULT_WALLPAPER_ID,
        wallpaperVersion: 3,
        spotlightInterval: normalizeSpotlightInterval(parsed.spotlightInterval),
        spotlightTarget: normalizeSpotlightTarget(parsed.spotlightTarget),
        spotlightStaticWallpaper:
          parsed.wallpaperVersion === 3 &&
          typeof parsed.spotlightStaticWallpaper === "string" &&
          parsed.spotlightStaticWallpaper !== SPOTLIGHT_COLLECTION_THEME_ID &&
          WINDOWS_WALLPAPERS.some((w) => w.id === parsed.spotlightStaticWallpaper)
            ? parsed.spotlightStaticWallpaper
            : DEFAULT_WALLPAPER_ID,
        windowsUiScale:
          parsed.windowsUiScale === "small" || parsed.windowsUiScale === "large"
            ? parsed.windowsUiScale
            : "default",
        taskbarSearchStyle: parsed.taskbarSearchStyle === "button" ? "button" : "box",
        taskbarScale:
          parsed.taskbarScale === "small" || parsed.taskbarScale === "large"
            ? parsed.taskbarScale
            : "default",
        taskbarAlignment: parsed.taskbarAlignment === "left" ? "left" : "center",
        taskbarLocation:
          parsed.taskbarLocation === "top" ||
          parsed.taskbarLocation === "left" ||
          parsed.taskbarLocation === "right"
            ? parsed.taskbarLocation
            : "bottom",
        refreshedSearchIcon:
          parsed.refreshedSearchIconVersion === 1
            ? typeof parsed.refreshedSearchIcon === "boolean"
              ? parsed.refreshedSearchIcon
              : true
            : true,
        refreshedSearchIconVersion: 1,
        newWatchTab:
          typeof parsed.newWatchTab === "boolean"
            ? parsed.newWatchTab
            : DEFAULT_SETTINGS.newWatchTab,
        fluentIcons:
          typeof parsed.fluentIcons === "boolean"
            ? parsed.fluentIcons
            : DEFAULT_SETTINGS.fluentIcons,
        dynamicSidebarIcons:
          typeof parsed.dynamicSidebarIcons === "boolean" ? parsed.dynamicSidebarIcons : true,
        pageAnimation: parsed.pageAnimation === "zoomIn" ? "zoomIn" : "slideUp",
        pageLoading:
          parsed.pageLoadingVersion === 2
            ? typeof parsed.pageLoading === "boolean"
              ? parsed.pageLoading
              : false
            : false,
        pageLoadingVersion: 2,
        loadPagesSequentially:
          typeof parsed.loadPagesSequentially === "boolean" ? parsed.loadPagesSequentially : false,
        openSettingsInNewTab:
          typeof parsed.openSettingsInNewTab === "boolean"
            ? isTabbedSparkle
              ? parsed.openSettingsInNewTab
              : false
            : isTabbedSparkle,
        hoverToExpand:
          parsed.hoverToExpandVersion === 1
            ? typeof parsed.hoverToExpand === "boolean"
              ? parsed.hoverToExpand
              : true
            : true,
        hoverToExpandVersion: 1,
        fontScale,
        fontScaleVersion: 2,
      };
    }
  } catch {}
  return DEFAULT_SETTINGS;
};

// Apply side-effects (theme class, font-scale property)
export const applySystemSettings = (settings: SystemSettings) => {
  if (typeof document === "undefined") return;

  // Triangle Loading Experiment
  if (settings.triangleExperiment) {
    document.documentElement.classList.add("triangle-experiment-active");
  } else {
    document.documentElement.classList.remove("triangle-experiment-active");
  }

  // Windows Mode (Vive Feature)
  if (settings.windowsMode) {
    document.documentElement.classList.add("windows-mode");
    document.body?.classList.add("windows-mode");
  } else {
    document.documentElement.classList.remove("windows-mode");
    document.body?.classList.remove("windows-mode");
  }

  const isMobileMode = Boolean(settings.mobileMode);
  document.documentElement.classList.toggle("mobile-mode", isMobileMode);
  document.body?.classList.toggle("mobile-mode", isMobileMode);
  document.documentElement.dataset.mobileMode = String(isMobileMode);

  const isWinUIDropdownMenus = settings.winUIDropdownMenus !== false;
  document.documentElement.classList.toggle("winui-dropdown-menus", isWinUIDropdownMenus);
  document.body?.classList.toggle("winui-dropdown-menus", isWinUIDropdownMenus);
  document.documentElement.dataset.winuiDropdownMenus = String(isWinUIDropdownMenus);

  const isUpdatedFluentIcons = Boolean(settings.updatedFluentIcons);
  document.documentElement.classList.toggle("updated-fluent-icons", isUpdatedFluentIcons);
  document.body?.classList.toggle("updated-fluent-icons", isUpdatedFluentIcons);
  document.documentElement.dataset.updatedFluentIcons = String(isUpdatedFluentIcons);

  const isNewFluentIcons = Boolean(settings.newFluentIcons);
  document.documentElement.classList.toggle("new-fluent-icons", isNewFluentIcons);
  document.body?.classList.toggle("new-fluent-icons", isNewFluentIcons);
  document.documentElement.dataset.newFluentIcons = String(isNewFluentIcons);

  const isRadiusCornerTest = settings.radiusCornerTest !== false;
  document.documentElement.classList.toggle("radius-corner-test", isRadiusCornerTest);
  document.body?.classList.toggle("radius-corner-test", isRadiusCornerTest);
  document.documentElement.dataset.radiusCornerTest = String(isRadiusCornerTest);

  const isWebViewWidgetsExperience = settings.webViewWidgetsExperience !== false;
  document.documentElement.classList.toggle(
    "webview-widgets-experience",
    isWebViewWidgetsExperience,
  );
  document.body?.classList.toggle("webview-widgets-experience", isWebViewWidgetsExperience);
  document.documentElement.dataset.webViewWidgetsExperience = String(isWebViewWidgetsExperience);

  const isStartScreen = Boolean(settings.startScreen);
  document.documentElement.classList.toggle("start-screen", isStartScreen);
  document.body?.classList.toggle("start-screen", isStartScreen);
  document.documentElement.dataset.startScreen = String(isStartScreen);

  const isMetroDialog = Boolean(settings.metroDialog);
  document.documentElement.classList.toggle("metro-dialog", isMetroDialog);
  document.body?.classList.toggle("metro-dialog", isMetroDialog);
  document.documentElement.dataset.metroDialog = String(isMetroDialog);

  const isFluentMenu = Boolean(settings.fluentMenu);
  document.documentElement.classList.toggle("fluent-menu", isFluentMenu);
  document.body?.classList.toggle("fluent-menu", isFluentMenu);
  document.documentElement.dataset.fluentMenu = String(isFluentMenu);

  const isSunValleyLayout = Boolean(settings.sunValleyLayout);
  document.documentElement.classList.toggle("sun-valley-layout", isSunValleyLayout);
  document.body?.classList.toggle("sun-valley-layout", isSunValleyLayout);
  document.documentElement.dataset.sunValleyLayout = String(isSunValleyLayout);

  const isColoredTiles = Boolean(settings.coloredTiles);
  document.documentElement.classList.toggle("colored-tiles", isColoredTiles);
  document.body?.classList.toggle("colored-tiles", isColoredTiles);
  document.documentElement.dataset.coloredTiles = String(isColoredTiles);

  const isNewPowerScreenLayout = Boolean(settings.newPowerScreenLayout);
  document.documentElement.classList.toggle("new-power-screen-layout", isNewPowerScreenLayout);
  document.body?.classList.toggle("new-power-screen-layout", isNewPowerScreenLayout);
  document.documentElement.dataset.newPowerScreenLayout = String(isNewPowerScreenLayout);

  const isSettingsImmersive = Boolean(settings.settingsImmersive);
  document.documentElement.classList.toggle("settings-immersive", isSettingsImmersive);
  document.body?.classList.toggle("settings-immersive", isSettingsImmersive);
  document.documentElement.dataset.settingsImmersive = String(isSettingsImmersive);

  const isCharmBars = Boolean(settings.charmBars);
  document.documentElement.classList.toggle("charm-bars", isCharmBars);
  document.body?.classList.toggle("charm-bars", isCharmBars);
  document.documentElement.dataset.charmBars = String(isCharmBars);

  const activeWallpaper = resolveDesktopWallpaper(settings);
  document.documentElement.style.setProperty(
    "--windows-wallpaper-url",
    `url('${activeWallpaper.image}')`,
  );

  const windowsUiScaleMult = getWindowsUiScaleMultiplier(settings.windowsUiScale);
  document.documentElement.style.setProperty("--windows-ui-scale", String(windowsUiScaleMult));
  document.documentElement.dataset.windowsUiScale = settings.windowsUiScale || "default";
  document.documentElement.dataset.taskbarScale = settings.taskbarScale || "default";
  document.documentElement.dataset.taskbarAlignment = settings.taskbarAlignment || "center";
  document.documentElement.dataset.taskbarLocation = settings.taskbarLocation || "bottom";
  const isCustomMouseCursor = Boolean(settings.customMouseCursor);
  document.documentElement.classList.toggle("custom-mouse-cursor", isCustomMouseCursor);
  document.body?.classList.toggle("custom-mouse-cursor", isCustomMouseCursor);
  document.documentElement.dataset.customMouseCursor = String(isCustomMouseCursor);

  document.documentElement.dataset.taskbarSearchStyle = settings.taskbarSearchStyle || "box";
  document.documentElement.dataset.floatBar = String(Boolean(settings.floatBar));
  document.documentElement.dataset.splitTaskbar = String(Boolean(settings.splitTaskbar));

  // App Theme Mode (Ban ngày / Ban đêm - Ban đêm là mặc định)
  if (settings.theme === "light") {
    document.documentElement.classList.add("light-mode");
    document.documentElement.classList.remove("dark");
    document.body?.classList.add("light-mode");
  } else {
    document.documentElement.classList.remove("light-mode");
    document.documentElement.classList.add("dark");
    document.body?.classList.remove("light-mode");
  }
  document.documentElement.dataset.immersiveSidebar = String(settings.immersiveSidebar);
  document.documentElement.dataset.sidebarPosition = settings.sidebarPosition;

  // Super Dark Mode
  if (settings.superDarkMode) {
    document.documentElement.classList.add("super-dark");
    document.body?.classList.add("super-dark");
  } else {
    document.documentElement.classList.remove("super-dark");
    document.body?.classList.remove("super-dark");
  }

  // Spatial Glass (when turned off, all borders on elements across the app disappear)
  const isSpatialGlassActive = settings.spatialGlass !== false;
  const opacity =
    typeof settings.spatialGlassOpacity === "number" ? settings.spatialGlassOpacity : 20;
  const blur = typeof settings.spatialGlassBlur === "number" ? settings.spatialGlassBlur : 10;
  const isDarkContent = isSpatialGlassActive && opacity > 40;
  const isUnder40 = isSpatialGlassActive && opacity < 40;
  document.documentElement.classList.toggle("spatial-glass-dark-content", isDarkContent);
  document.documentElement.classList.toggle("spatial-glass-under-40", isUnder40);

  document.documentElement.classList.toggle("no-shiny-outline", !settings.liquidGlass);
  document.body?.classList.toggle("no-shiny-outline", !settings.liquidGlass);

  if (!isSpatialGlassActive) {
    document.documentElement.classList.add("no-spatial-glass");
    document.body?.classList.add("no-spatial-glass");
    document.documentElement.style.setProperty("--spatial-glass-opacity", "0");
    document.documentElement.style.setProperty("--spatial-glass-bg", "rgba(24, 24, 27, 0.85)");
    document.documentElement.style.setProperty("--spatial-glass-blur", "0px");
  } else {
    document.documentElement.classList.remove("no-spatial-glass");
    document.body?.classList.remove("no-spatial-glass");
    const opacityVal = opacity / 100;
    const blurPx = Math.round((blur / 100) * 40);
    document.documentElement.style.setProperty("--spatial-glass-opacity", String(opacityVal));
    document.documentElement.style.setProperty(
      "--spatial-glass-bg",
      `rgba(255, 255, 255, ${opacityVal})`,
    );
    document.documentElement.style.setProperty("--spatial-glass-blur", `${blurPx}px`);
  }

  // Apply font scale
  const scaleVal = FONT_SCALE_CONFIG[settings.fontScale]?.scale || "1";
  document.documentElement.style.setProperty("--waves-font-scale", scaleVal);

  // Apply keyboard sound preference
  keyboardSound.setEnabled(settings.keyboardSoundEnabled !== false);
};

export function resolveDesktopWallpaper(settings: SystemSettings): WallpaperOption {
  const isSpotlight = settings.windowsWallpaper === SPOTLIGHT_COLLECTION_THEME_ID;
  const target = normalizeSpotlightTarget(settings.spotlightTarget);
  if (isSpotlight && target !== "lock") {
    const photo = getCurrentSpotlightPhoto();
    return {
      id: SPOTLIGHT_COLLECTION_THEME_ID,
      label: photo.title || "Spotlight Collection",
      mode: settings.theme,
      image: photo.imageUrl,
      accent: settings.theme === "light" ? "#0067b8" : "#4cc2ff",
      taskbarBg: settings.theme === "light" ? "bg-white/85" : "bg-[#1c2026]/90",
      isSpotlight: true,
    };
  }
  if (isSpotlight && target === "lock") {
    const fallbackId =
      settings.spotlightStaticWallpaper &&
      settings.spotlightStaticWallpaper !== SPOTLIGHT_COLLECTION_THEME_ID
        ? settings.spotlightStaticWallpaper
        : DEFAULT_WALLPAPER_ID;
    return getWallpaperById(fallbackId);
  }
  if (settings.windowsWallpaper === DEFAULT_WALLPAPER_ID) {
    return getWallpaperById(
      settings.theme === "light" ? "placeholder-light" : DEFAULT_WALLPAPER_ID,
    );
  }
  return getWallpaperById(settings.windowsWallpaper);
}

export function resolveLockWallpaper(
  settings: SystemSettings,
  customLockWallpaperId?: string | null,
): WallpaperOption & { pageUrl?: string } {
  const isSpotlight = settings.windowsWallpaper === SPOTLIGHT_COLLECTION_THEME_ID;
  const target = normalizeSpotlightTarget(settings.spotlightTarget);
  if (isSpotlight && target !== "desktop") {
    const photo = getCurrentSpotlightPhoto();
    return {
      id: SPOTLIGHT_COLLECTION_THEME_ID,
      label: photo.title || "Spotlight Collection",
      mode: settings.theme,
      image: photo.imageUrl,
      accent: settings.theme === "light" ? "#0067b8" : "#4cc2ff",
      taskbarBg: settings.theme === "light" ? "bg-white/85" : "bg-[#1c2026]/90",
      isSpotlight: true,
      pageUrl: photo.pageUrl,
    };
  }
  if (isSpotlight && target === "desktop") {
    const fallbackId =
      (customLockWallpaperId && customLockWallpaperId !== SPOTLIGHT_COLLECTION_THEME_ID
        ? customLockWallpaperId
        : null) ||
      (settings.spotlightStaticWallpaper &&
      settings.spotlightStaticWallpaper !== SPOTLIGHT_COLLECTION_THEME_ID
        ? settings.spotlightStaticWallpaper
        : null) ||
      DEFAULT_WALLPAPER_ID;
    return getWallpaperById(
      fallbackId === DEFAULT_WALLPAPER_ID && settings.theme === "light"
        ? "placeholder-light"
        : fallbackId,
    );
  }
  const wallpaperId = customLockWallpaperId || settings.windowsWallpaper;
  if (wallpaperId === DEFAULT_WALLPAPER_ID) {
    return getWallpaperById(
      settings.theme === "light" ? "placeholder-light" : DEFAULT_WALLPAPER_ID,
    );
  }
  return getWallpaperById(wallpaperId);
}

// Initialize current settings and apply them to DOM immediately
let settingsStore = getStoredSettings();
let draftSettingsStore: SystemSettings = { ...settingsStore };

if (typeof window !== "undefined") {
  applySystemSettings(settingsStore);
  window.addEventListener("sparkle:spotlight-updated", () => {
    applySystemSettings(settingsStore);
  });
}

const listeners = new Set<() => void>();
const draftListeners = new Set<() => void>();

function notifyDraftListeners() {
  draftListeners.forEach((listener) => {
    try {
      listener();
    } catch (err) {
      console.error(err);
    }
  });
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  const handleStorage = (e: StorageEvent) => {
    if (e.key === "waves_system_settings" || e.key === "waves_theme" || !e.key) {
      settingsStore = getStoredSettings();
      draftSettingsStore = { ...settingsStore };
      applySystemSettings(settingsStore);
      callback();
      notifyDraftListeners();
    }
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", handleStorage);
  };
}

function subscribeDraft(callback: () => void) {
  draftListeners.add(callback);
  return () => {
    draftListeners.delete(callback);
  };
}

function getSnapshot(): SystemSettings {
  return settingsStore;
}

function getDraftSnapshot(): SystemSettings {
  return draftSettingsStore;
}

export const updateDraftSetting = <K extends keyof SystemSettings>(
  key: K,
  value: SystemSettings[K],
) => {
  // Auto-save immediately: changing an option saves immediately without manual confirmation
  updateGlobalSetting(key, value);
};

export const discardDraftSettings = () => {
  draftSettingsStore = { ...settingsStore };
  applySystemSettings(settingsStore);
  notifyDraftListeners();
};

export const applyDraftSettings = () => {
  updateMultipleSettings(draftSettingsStore);
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("settings-applied-toast", {
        detail: { timestamp: Date.now() },
      }),
    );
  }
};

export const updateGlobalSetting = <K extends keyof SystemSettings>(
  key: K,
  value: SystemSettings[K],
) => {
  const extraUpdates: Partial<SystemSettings> = {};
  if (key === "theme") {
    const nextTheme = value === "light" ? "light" : "dark";
    if (nextTheme === "light") {
      extraUpdates.spatialGlassOpacity = 43;
    }
    extraUpdates.windowsWallpaper = getWallpaperForMode(settingsStore.windowsWallpaper, nextTheme);
    if (settingsStore.spotlightStaticWallpaper) {
      extraUpdates.spotlightStaticWallpaper = getWallpaperForMode(
        settingsStore.spotlightStaticWallpaper,
        nextTheme,
      );
    }
  }
  if (key === "windowsWallpaper") {
    const nextWp = String(value || "");
    if (
      nextWp === SPOTLIGHT_COLLECTION_THEME_ID &&
      settingsStore.windowsWallpaper !== SPOTLIGHT_COLLECTION_THEME_ID
    ) {
      extraUpdates.spotlightStaticWallpaper = settingsStore.windowsWallpaper;
    } else if (nextWp !== SPOTLIGHT_COLLECTION_THEME_ID && nextWp) {
      extraUpdates.spotlightStaticWallpaper = nextWp;
    }
  }
  if (key === "tabbedSparkle") {
    extraUpdates.openSettingsInNewTab = Boolean(value);
  }
  if (key === "mobileMode") {
    const nextMobile = Boolean(value);
    if (nextMobile) {
      extraUpdates.startScreenDesktop =
        settingsStore.startScreenDesktop ??
        (settingsStore.mobileMode ? false : settingsStore.startScreen);
      extraUpdates.startScreen = settingsStore.startScreenMobile ?? false;
    } else {
      extraUpdates.startScreenMobile =
        settingsStore.startScreenMobile ??
        (settingsStore.mobileMode ? settingsStore.startScreen : false);
      extraUpdates.startScreen = settingsStore.startScreenDesktop ?? false;
    }
  }
  if (key === "startScreen") {
    const nextStartScreen = Boolean(value);
    if (settingsStore.mobileMode) {
      extraUpdates.startScreenMobile = nextStartScreen;
    } else {
      extraUpdates.startScreenDesktop = nextStartScreen;
    }
  }
  settingsStore = {
    ...settingsStore,
    [key]: value,
    ...extraUpdates,
    fontScaleVersion: 2,
    spatialGlassVersion: 3,
    nativeKeyboardVersion: 3,
    pageLoadingVersion: 2,
    windowsModeVersion: 2,
    winUIDropdownMenusVersion: 1,
    updatedFluentIconsVersion: 1,
    radiusCornerTestVersion: 1,
    webViewWidgetsExperienceVersion: 1,
    startScreenVersion: 3,
    metroDialogVersion: 1,
    fluentMenuVersion: 1,
    sunValleyLayoutVersion: 1,
    coloredTilesVersion: 1,
    newPowerScreenLayoutVersion: 1,
    settingsImmersiveVersion: 1,
    charmBarsVersion: 1,
    metroOobeVersion: 3,
    splitTaskbarVersion: 1,
    customMouseCursorVersion: 1,
    wallpaperVersion: 3,
  };
  draftSettingsStore = { ...settingsStore };
  try {
    localStorage.setItem("waves_system_settings", JSON.stringify(settingsStore));
    if (key === "theme") {
      localStorage.setItem("waves_theme", value as string);
    }
  } catch {}
  applySystemSettings(settingsStore);
  listeners.forEach((listener) => {
    try {
      listener();
    } catch (err) {
      console.error(err);
    }
  });
  notifyDraftListeners();
};

export const updateMultipleSettings = (newSettings: Partial<SystemSettings>) => {
  const extraUpdates: Partial<SystemSettings> = {};
  if (newSettings.theme && !newSettings.windowsWallpaper) {
    extraUpdates.windowsWallpaper = getWallpaperForMode(
      settingsStore.windowsWallpaper,
      newSettings.theme,
    );
  }
  if (typeof newSettings.mobileMode === "boolean") {
    const nextMobile = newSettings.mobileMode;
    if (nextMobile) {
      extraUpdates.startScreenDesktop =
        settingsStore.startScreenDesktop ??
        (settingsStore.mobileMode ? false : settingsStore.startScreen);
      if (typeof newSettings.startScreen !== "boolean") {
        extraUpdates.startScreen = settingsStore.startScreenMobile ?? false;
      }
    } else {
      extraUpdates.startScreenMobile =
        settingsStore.startScreenMobile ??
        (settingsStore.mobileMode ? settingsStore.startScreen : false);
      if (typeof newSettings.startScreen !== "boolean") {
        extraUpdates.startScreen = settingsStore.startScreenDesktop ?? false;
      }
    }
  }
  if (typeof newSettings.startScreen === "boolean") {
    const effectiveMobile =
      typeof newSettings.mobileMode === "boolean"
        ? newSettings.mobileMode
        : Boolean(settingsStore.mobileMode);
    if (effectiveMobile) {
      extraUpdates.startScreenMobile = newSettings.startScreen;
    } else {
      extraUpdates.startScreenDesktop = newSettings.startScreen;
    }
  }
  settingsStore = {
    ...settingsStore,
    ...newSettings,
    ...extraUpdates,
    fontScaleVersion: 2,
    spatialGlassVersion: 3,
    nativeKeyboardVersion: 3,
    pageLoadingVersion: 2,
    windowsModeVersion: 2,
    winUIDropdownMenusVersion: 1,
    updatedFluentIconsVersion: 1,
    radiusCornerTestVersion: 1,
    webViewWidgetsExperienceVersion: 1,
    startScreenVersion: 3,
    metroDialogVersion: 1,
    fluentMenuVersion: 1,
    sunValleyLayoutVersion: 1,
    coloredTilesVersion: 1,
    newPowerScreenLayoutVersion: 1,
    settingsImmersiveVersion: 1,
    charmBarsVersion: 1,
    metroOobeVersion: 3,
    splitTaskbarVersion: 1,
    customMouseCursorVersion: 1,
    wallpaperVersion: 3,
  };
  draftSettingsStore = { ...settingsStore };
  try {
    localStorage.setItem("waves_system_settings", JSON.stringify(settingsStore));
    if (newSettings.theme) {
      localStorage.setItem("waves_theme", newSettings.theme);
    }
  } catch {}
  applySystemSettings(settingsStore);
  listeners.forEach((listener) => {
    try {
      listener();
    } catch (err) {
      console.error(err);
    }
  });
  notifyDraftListeners();
};

export const resetGlobalSettingsToDefault = () => {
  settingsStore = {
    ...DEFAULT_SETTINGS,
    customKeybinds: { ...DEFAULT_KEYBINDS },
  };
  draftSettingsStore = { ...settingsStore };
  try {
    localStorage.setItem("waves_system_settings", JSON.stringify(settingsStore));
    localStorage.setItem("waves_theme", settingsStore.theme);
  } catch {}
  applySystemSettings(settingsStore);
  listeners.forEach((listener) => {
    try {
      listener();
    } catch (err) {
      console.error(err);
    }
  });
  notifyDraftListeners();
};

export const useSettings = () => {
  const settings = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const draftSettings = useSyncExternalStore(subscribeDraft, getDraftSnapshot, getDraftSnapshot);

  const keys = Object.keys(draftSettings) as (keyof SystemSettings)[];
  const changedKeys = keys.filter((k) => draftSettings[k] !== settings[k]);
  const hasChanges = changedKeys.length > 0;

  return {
    settings,
    draftSettings,
    hasChanges,
    changedKeys,
    updateSetting: updateGlobalSetting,
    updateMultipleSettings,
    updateDraftSetting,
    applyDraftSettings,
    discardDraftSettings,
  };
};
