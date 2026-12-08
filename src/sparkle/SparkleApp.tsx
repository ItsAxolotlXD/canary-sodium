// @ts-nocheck -- ported as-is from the original Sparkle project, which was not written for this strict TypeScript setup.
import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { cascadeFrom, getAppGroup, isSingleInstanceApp } from "./utils/windowInstances";
import { Sidebar } from "./components/Sidebar";
import { WindowAppSidebar } from "./components/WindowAppSidebar";
import { TopBar } from "./components/TopBar";
import { BottomDock } from "./components/BottomDock";
import { SpotlightModal } from "./components/SpotlightModal";
import { CustomStreamModal } from "./components/CustomStreamModal";
import { WelcomeModal } from "./components/WelcomeModal";
import { UnderConstructionModal } from "./components/UnderConstructionModal";
import { UnsavedSettingsModal } from "./components/UnsavedSettingsModal";
import { UnsavedNoteModal } from "./components/UnsavedNoteModal";
import { HelpModal } from "./components/HelpModal";
import { NewsSummaryModal } from "./components/NewsSummaryModal";
import { FindWordsBar } from "./components/FindWordsBar";
import { AddStreamModal } from "./components/AddStreamModal";
import { TextToSpeechPlayer } from "./components/TextToSpeechPlayer";
import { SplashScreen } from "./components/SplashScreen";
import { SparkleOOBE } from "./components/SparkleOOBE";
import { WindowsBootScreen } from "./components/WindowsBootScreen";
import { WindowsPowerTransitionScreen } from "./components/WindowsPowerTransitionScreen";
import { AnimatedBootScreen } from "./components/AnimatedBootScreen";
import { NativeKeyboard } from "./components/NativeKeyboard";
import { NativeKeyboardProvider } from "./context/NativeKeyboardContext";
import { NotesProvider } from "./context/NotesContext";
import { StickyNoteWidget } from "./components/StickyNoteWidget";
import { AppScrollbar } from "./components/AppScrollbar";
import { GlobalToast } from "./components/GlobalToast";
import { EvaluationWatermark } from "./components/EvaluationWatermark";
import { TextDetectorOverlay } from "./components/TextDetectorOverlay";
import { CustomMouseCursor } from "./components/CustomMouseCursor";
import { showAppToast } from "./utils/toast";
import { HomePreview } from "./screens/HomePreview";
import { DirectCommandApp } from "./screens/DirectCommandApp";
import { Fluent3DDirectCommandIcon } from "./components/Fluent3DIcons";
import type { UnsavedNoteHandler } from "./screens/NotesApp";

const About = React.lazy(() => import("./screens/About").then((m) => ({ default: m.About })));
const LiveTV = React.lazy(() => import("./screens/LiveTV").then((m) => ({ default: m.LiveTV })));
const TestChannels = React.lazy(() =>
  import("./screens/TestChannels").then((m) => ({ default: m.TestChannels })),
);
const News = React.lazy(() => import("./screens/News").then((m) => ({ default: m.News })));
const Article = React.lazy(() => import("./screens/Article").then((m) => ({ default: m.Article })));
const Channels = React.lazy(() =>
  import("./screens/Channels").then((m) => ({ default: m.Channels })),
);
const Favorites = React.lazy(() =>
  import("./screens/Favorites").then((m) => ({ default: m.Favorites })),
);
const ImmersiveSearch = React.lazy(() =>
  import("./screens/ImmersiveSearch").then((m) => ({ default: m.ImmersiveSearch })),
);
const NotesApp = React.lazy(() =>
  import("./screens/NotesApp").then((m) => ({ default: m.NotesApp })),
);
const Craftmine = React.lazy(() =>
  import("./screens/Craftmine").then((m) => ({ default: m.Craftmine })),
);
const Photopea = React.lazy(() =>
  import("./screens/Photopea").then((m) => ({ default: m.Photopea })),
);
const EmbeddedWebApp = React.lazy(() =>
  import("./screens/EmbeddedWebApp").then((m) => ({ default: m.EmbeddedWebApp })),
);
const SandboxVm = React.lazy(() =>
  import("./screens/SandboxVm").then((m) => ({ default: m.SandboxVm })),
);
const Photos = React.lazy(() => import("./screens/Photos").then((m) => ({ default: m.Photos })));
const Gallery = React.lazy(() => import("./screens/Gallery").then((m) => ({ default: m.Gallery })));
const Draws = React.lazy(() => import("./screens/Draws").then((m) => ({ default: m.Draws })));
const VLC = React.lazy(() => import("./screens/VLC").then((m) => ({ default: m.VLC })));
const Camera = React.lazy(() => import("./screens/Camera").then((m) => ({ default: m.Camera })));
const Auth = React.lazy(() => import("./screens/Auth").then((m) => ({ default: m.Auth })));
const ResetPassword = React.lazy(() =>
  import("./screens/ResetPassword").then((m) => ({ default: m.ResetPassword })),
);
const Feedback = React.lazy(() =>
  import("./screens/Feedback").then((m) => ({ default: m.Feedback })),
);
const WinUI3 = React.lazy(() => import("./screens/WinUI3").then((m) => ({ default: m.WinUI3 })));
const Win32Gallery = React.lazy(() =>
  import("./screens/Win32Gallery").then((m) => ({ default: m.Win32Gallery })),
);
const Notepad = React.lazy(() => import("./screens/Notepad").then((m) => ({ default: m.Notepad })));
const SlateboardWin32 = React.lazy(() =>
  import("./screens/SlateboardWin32").then((m) => ({ default: m.SlateboardWin32 })),
);
const DirectCommandWin32 = React.lazy(() =>
  import("./screens/DirectCommandWin32").then((m) => ({ default: m.DirectCommandWin32 })),
);
const WatchWin32 = React.lazy(() =>
  import("./screens/WatchWin32").then((m) => ({ default: m.WatchWin32 })),
);
const FeedbackWin32 = React.lazy(() =>
  import("./screens/FeedbackWin32").then((m) => ({ default: m.FeedbackWin32 })),
);
const HtmlWriter = React.lazy(() =>
  import("./screens/HtmlWriter").then((m) => ({ default: m.HtmlWriter })),
);
const PcSettings = React.lazy(() =>
  import("./screens/PcSettings").then((m) => ({ default: m.PcSettings })),
);
const FileExplorer = React.lazy(() =>
  import("./screens/FileExplorer").then((m) => ({ default: m.FileExplorer })),
);
const FilesNew = React.lazy(() =>
  import("./screens/FilesNew").then((m) => ({ default: m.FilesNew })),
);
const TaskManager = React.lazy(() =>
  import("./screens/TaskManager").then((m) => ({ default: m.TaskManager })),
);
const Calculator = React.lazy(() =>
  import("./screens/Calculator").then((m) => ({ default: m.Calculator })),
);
const CalculatorWin32 = React.lazy(() =>
  import("./screens/CalculatorWin32").then((m) => ({ default: m.CalculatorWin32 })),
);
const Weather = React.lazy(() => import("./screens/Weather").then((m) => ({ default: m.Weather })));
const Clock = React.lazy(() => import("./screens/Clock").then((m) => ({ default: m.Clock })));
const ProjectOdion = React.lazy(() =>
  import("./screens/ProjectOdion").then((m) => ({ default: m.ProjectOdion })),
);
const SettingsUwp = React.lazy(() =>
  import("./screens/SettingsUwp").then((m) => ({ default: m.SettingsUwp })),
);
const SodiumStore = React.lazy(() =>
  import("./screens/SodiumStore").then((m) => ({ default: m.SodiumStore })),
);
const Sodver = React.lazy(() => import("./screens/Sodver").then((m) => ({ default: m.Sodver })));
const SodverWin32 = React.lazy(() =>
  import("./screens/SodverWin32").then((m) => ({ default: m.SodverWin32 })),
);
const ElementBrowser = React.lazy(() =>
  import("./screens/ElementBrowser").then((m) => ({ default: m.ElementBrowser })),
);
const CleanupRecovery = React.lazy(() =>
  import("./screens/CleanupRecovery").then((m) => ({ default: m.CleanupRecovery })),
);
const CleanupRecoveryWin32 = React.lazy(() =>
  import("./screens/CleanupRecoveryWin32").then((m) => ({ default: m.CleanupRecoveryWin32 })),
);
const RegistryEditor = React.lazy(() =>
  import("./screens/RegistryEditor").then((m) => ({ default: m.RegistryEditor })),
);
const LocalSecurityPolicy = React.lazy(() =>
  import("./screens/LocalSecurityPolicy").then((m) => ({ default: m.LocalSecurityPolicy })),
);
const ControlPanel = React.lazy(() =>
  import("./screens/ControlPanel").then((m) => ({ default: m.ControlPanel })),
);
import { CHANNELS_DATA } from "./data/channels";
import { NEWS_DATA } from "./data/news";
import { Channel, NewsArticle } from "./types";
import {
  useSettings,
  getTaskbarThicknessPx,
  resolveDesktopWallpaper,
  MOBILE_TOP_BAR_HEIGHT_PX,
  MOBILE_TASKBAR_HEIGHT_PX,
} from "./hooks/useSettings";
import { SPOTLIGHT_COLLECTION_THEME_ID } from "./constants/wallpapers";
import { useSpotlightCollection, useSpotlightScheduler } from "./services/spotlightService";
import { useKeyboardShortcuts } from "./hooks/useKeyboardShortcuts";
import { type AppTab } from "./components/SparkleTabBar";
import { WindowFrame, type AppWindowState } from "./components/WindowFrame";
import { WindowsStartMenu } from "./components/WindowsStartMenu";
import { WindowsTaskbar } from "./components/WindowsTaskbar";
import { type VirtualDesktop } from "./components/TaskViewSwitcher";
import { WindowsContextMenu } from "./components/WindowsContextMenu";
import { WindowsLockScreen } from "./components/WindowsLockScreen";
import { WindowsCharmBar } from "./components/WindowsCharmBar";
import { DirectCommandFlyout } from "./components/DirectCommandFlyout";
import { getWin8PersonalizeState } from "./services/win8PersonalizeStore";
import { DesktopIconsLayer } from "./components/DesktopIconsLayer";
import { DesktopWidgetsLayer } from "./components/DesktopWidgetsLayer";
import {
  createDesktopFolder,
  loadAutoArrange,
  saveAutoArrange,
  loadSnapToGrid,
  saveSnapToGrid,
} from "./services/desktopStore";
import { START_APPS } from "./data/startApps";
import { getStartAppIdForRoute, StartMenuRouteIcon } from "./components/StartAppIcons";
import {
  FLIP_LAUNCH_DURATION_MS,
  MetroFlipLaunchOverlay,
  consumeStartScreenFlipSkip,
  getMetroTileColor,
  loadCustomTileColors,
  type LaunchTransitionState,
} from "./components/MetroFlipLaunchOverlay";
import { isAppUninstalled } from "./services/appInstallStore";
import { getEffectiveDefaultSettingsRoute } from "./services/openDefaultsStore";
import {
  Plus,
  RefreshCw,
  Palette,
  LayoutGrid,
  ArrowUpDown,
  Terminal,
  Image,
  FileText,
  FolderPlus,
  Brush,
  Code2,
  AppWindow,
  Square,
  X,
} from "lucide-react";

export function getRouteTitle(route: string, channel?: Channel): string {
  if (route === "/" || route === "/home" || route === "/home-preview") return "Discover";
  if (route.startsWith("/live-tv") || route.startsWith("/watch")) {
    return channel?.name ? channel.name : "Watch";
  }
  if (route.startsWith("/news") || route.startsWith("/updates")) return "Update blogs";
  if (route.startsWith("/article/")) {
    const slug = route.replace("/article/", "");
    const found = NEWS_DATA.find((n) => n.slug === slug);
    return found ? found.title.replace(/^#\s*/, "") : "Article";
  }
  if (route.startsWith("/photos")) return "Photos";
  if (route.startsWith("/gallery")) return "Photos (Legacy)";
  if (route.startsWith("/notes") || route.startsWith("/write")) return "Notes";
  if (route.startsWith("/craftmine")) return "Craftmine";
  if (route.startsWith("/photopea")) return "Photopea";
  if (route.startsWith("/what-beats-rock")) return "What Beats Rock";
  if (route.startsWith("/yt-quicksaves")) return "YTQuickSaves";
  if (route.startsWith("/infinite-crafts")) return "Infinite Crafts";
  if (route.startsWith("/design-next-iphone")) return "Design the next iPhone";
  if (route.startsWith("/sandbox")) return "Sandbox";
  if (route.startsWith("/spotify")) return "Spotify";
  if (route.startsWith("/eaglercraft")) return "Eaglercraft";
  if (route.startsWith("/google-workspace")) return "Google Workspace";
  if (route.startsWith("/draws")) return "Ink Canvas";
  if (route.startsWith("/vlc")) return "Screenbox";
  if (route.startsWith("/camera")) return "Camera";
  if (route.startsWith("/settings-uwp")) return "Settings (UWP)";
  if (
    route === "/settings" ||
    route.startsWith("/settings?") ||
    route.startsWith("/settings/") ||
    route.startsWith("/settings#") ||
    route.startsWith("/pc-settings")
  )
    return "Settings (Legacy)";
  if (route === "/win32" || route.startsWith("/win32/")) return "Win32";
  if (route.startsWith("/winui-3") || route.startsWith("/winui")) return "WinUI 3";
  if (route.startsWith("/notepad-win32")) return "Slateboard (Win32)";
  if (route.startsWith("/notepad")) return "Stateboard";
  if (route.startsWith("/html-writer")) return "HTML Writer";
  if (route.startsWith("/file-explorer")) return "Flow Explorer";
  if (route.startsWith("/files-new")) return "Flow";
  if (route.startsWith("/task-manager")) return "Task Manager";
  if (route.startsWith("/direct-command-win32")) return "Direct Command (Win32)";
  if (route.startsWith("/direct-command")) return "Direct Command";
  if (route.startsWith("/live-tv-win32")) return "Watch (Win32)";
  if (route.startsWith("/calculator-win32")) return "Calculator (Win32)";
  if (route.startsWith("/calculator")) return "Calculator";
  if (route.startsWith("/weather")) return "Weather";
  if (route.startsWith("/clock")) return "Clock";
  if (route.startsWith("/project-odion")) return "Project Odion";
  if (route.startsWith("/store")) return "Sodium Store";
  if (route.startsWith("/feedback-win32")) return "Feedback (Win32)";
  if (route.startsWith("/feedback")) return "Feedback";
  if (route.startsWith("/channels")) return "Channels";
  if (route.startsWith("/favorites")) return "Favorites";
  if (route.startsWith("/test")) return "Test Channels";
  if (route.startsWith("/search")) return "Advanced Search Features";
  if (route.startsWith("/about")) return "About";
  if (route.startsWith("/sodver-win32")) return "About Sodium (Win32)";
  if (route.startsWith("/sodver")) return "About Sodium";
  if (route.startsWith("/element")) return "Element";
  if (route.startsWith("/cleanup-recovery-win32")) return "Cleanup and Recover Drives (Win32)";
  if (route.startsWith("/cleanup-recovery")) return "Cleanup and Recover Drives";
  if (route.startsWith("/registry-editor")) return "Registry Editor";
  if (route.startsWith("/local-security-policy")) return "Local Security Policy";
  if (route.startsWith("/control-panel")) return "Control Panel";
  if (route.startsWith("/text-detector")) return "Screensight";
  if (route.startsWith("/auth") || route.startsWith("/reset-password")) return "Account";
  const clean = route.replace(/^\//, "").split(/[/?#]/)[0];
  return clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : "Home";
}

interface DesktopWindowSlotProps {
  tab: AppTab;
  windowState: AppWindowState;
  isActive: boolean;
  isTaskbarFloating: boolean;
  isHiddenOnDesktop: boolean;
  isTaskViewOpen: boolean;
  channels: Channel[];
  winChannel: Channel;
  searchQuery: string;
  onWindowGoBack: (tabId: string) => void;
  onFocusWindow: (tabId: string) => void;
  onCloseTab: (tabId: string) => void;
  onMinimizeWindow: (tabId: string) => void;
  onToggleMaximizeWindow: (tabId: string) => void;
  onUpdateWindowBounds: (tabId: string, bounds: Partial<AppWindowState>) => void;
  onNavigateInWindow: (tabId: string, path: string, state?: any) => void;
  onRouteSearchChange: (route: string, query: string) => void;
  renderWindowContent: (opts: {
    activeRoute: string;
    activeState: any;
    activeNav: (path: string, state?: any) => void;
    activeChannel: Channel;
    activeSearchQuery: string;
    onActiveSearchChange: (query: string) => void;
    onCloseWindow: () => void;
  }) => React.ReactNode;
}

const DesktopWindowSlot = React.memo<DesktopWindowSlotProps>(
  ({
    tab,
    windowState,
    isActive,
    isTaskbarFloating,
    isHiddenOnDesktop,
    isTaskViewOpen,
    channels,
    winChannel,
    searchQuery,
    onWindowGoBack,
    onFocusWindow,
    onCloseTab,
    onMinimizeWindow,
    onToggleMaximizeWindow,
    onUpdateWindowBounds,
    onNavigateInWindow,
    onRouteSearchChange,
    renderWindowContent,
  }) => {
    const winBaseRoute = useMemo(
      () => (tab.route.includes("?") ? tab.route.split("?")[0] : tab.route),
      [tab.route],
    );
    const winLowerRoute = winBaseRoute.toLowerCase();
    const isSubAppSettings =
      (tab.routeState as { appSection?: string } | undefined)?.appSection === "settings" &&
      !winLowerRoute.startsWith("/settings") &&
      !winLowerRoute.startsWith("/pc-settings");
    const winSearchPlaceholder = isSubAppSettings
      ? undefined
      : winLowerRoute === "/pc-settings" ||
          winLowerRoute.startsWith("/pc-settings/") ||
          winLowerRoute === "/settings" ||
          winLowerRoute.startsWith("/settings/")
        ? "Find a setting"
        : winLowerRoute === "/store" || winLowerRoute.startsWith("/store/")
          ? "Search on store"
          : winLowerRoute === "/live-tv" || winLowerRoute === "/watch-preview"
            ? "Search Watch"
            : winLowerRoute === "/channels"
              ? "Search Channels"
              : winLowerRoute === "/favorites"
                ? "Search Favorites"
                : winLowerRoute === "/test"
                  ? "Search Insider Flags"
                  : winLowerRoute === "/news" || winLowerRoute.startsWith("/updates")
                    ? "Search for articles"
                    : winLowerRoute === "/gallery" || winLowerRoute.startsWith("/gallery/")
                      ? "Search for photos or files"
                      : winLowerRoute === "/" ||
                          winLowerRoute === "/home" ||
                          winLowerRoute === "/home-preview"
                        ? "Search Sodium guide"
                        : undefined;

    const handleGoBack = useCallback(() => onWindowGoBack(tab.id), [onWindowGoBack, tab.id]);
    const handleFocus = useCallback(() => onFocusWindow(tab.id), [onFocusWindow, tab.id]);
    const handleClose = useCallback(() => onCloseTab(tab.id), [onCloseTab, tab.id]);
    const handleMinimize = useCallback(() => onMinimizeWindow(tab.id), [onMinimizeWindow, tab.id]);
    const handleToggleMaximize = useCallback(
      () => onToggleMaximizeWindow(tab.id),
      [onToggleMaximizeWindow, tab.id],
    );
    const handleUpdateBounds = useCallback(
      (bounds: Partial<AppWindowState>) => onUpdateWindowBounds(tab.id, bounds),
      [onUpdateWindowBounds, tab.id],
    );
    const handleNavigate = useCallback(
      (p: string, s?: any) => onNavigateInWindow(tab.id, p, s),
      [onNavigateInWindow, tab.id],
    );
    const handleSearchChange = useCallback(
      (q: string) => onRouteSearchChange(winBaseRoute, q),
      [onRouteSearchChange, winBaseRoute],
    );

    const renderWindowSidebar = useCallback(
      ({
        isCompactWindow,
        isDrawerOpen,
        onCloseDrawer,
        isCollapsed,
        onToggleCollapse,
      }: {
        isCompactWindow: boolean;
        isDrawerOpen: boolean;
        onCloseDrawer: () => void;
        isCollapsed: boolean;
        onToggleCollapse: () => void;
      }) => (
        <WindowAppSidebar
          currentRoute={winBaseRoute}
          routeState={tab.routeState}
          appTitle={tab.title}
          navigate={handleNavigate}
          canGoBack={(tab.history?.length || 0) > 1}
          onGoBack={handleGoBack}
          isCompactWindow={isCompactWindow}
          isCollapsed={isCollapsed}
          onToggleCollapse={onToggleCollapse}
          isMobileOpen={isDrawerOpen}
          onCloseMobile={onCloseDrawer}
          channels={channels}
          searchQuery={searchQuery}
          searchPlaceholder={winSearchPlaceholder}
          onSearchChange={handleSearchChange}
        />
      ),
      [
        winBaseRoute,
        tab.routeState,
        tab.title,
        tab.history,
        handleNavigate,
        handleGoBack,
        channels,
        searchQuery,
        winSearchPlaceholder,
        handleSearchChange,
      ],
    );

    const renderBody = useCallback(
      () => (
        <React.Suspense
          fallback={
            <div className="w-full h-full flex items-center justify-center p-8 text-xs opacity-60">
              Loading...
            </div>
          }
        >
          {renderWindowContent({
            activeRoute: winBaseRoute,
            activeState: tab.routeState,
            activeNav: handleNavigate,
            activeChannel: winChannel,
            activeSearchQuery: searchQuery,
            onActiveSearchChange: handleSearchChange,
            onCloseWindow: handleClose,
          })}
        </React.Suspense>
      ),
      [
        renderWindowContent,
        winBaseRoute,
        tab.routeState,
        handleNavigate,
        winChannel,
        searchQuery,
        handleSearchChange,
        handleClose,
      ],
    );

    return (
      <WindowFrame
        tab={tab}
        windowState={windowState}
        isActive={isActive}
        sidebarOffset={0}
        isRightSidebar={false}
        isTaskbarFloating={isTaskbarFloating}
        isHiddenOnDesktop={isHiddenOnDesktop}
        isTaskViewOpen={isTaskViewOpen}
        canGoBack={(tab.history?.length || 0) > 1}
        onGoBack={handleGoBack}
        onFocus={handleFocus}
        onClose={handleClose}
        onMinimize={handleMinimize}
        onToggleMaximize={handleToggleMaximize}
        onUpdateBounds={handleUpdateBounds}
        renderWindowSidebar={renderWindowSidebar}
        renderBody={renderBody}
      />
    );
  },
);

export default function App() {
  const {
    settings,
    draftSettings,
    hasChanges,
    applyDraftSettings,
    discardDraftSettings,
    updateSetting,
  } = useSettings();
  const isSandboxVm =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("sandboxVm") === "1";

  useSpotlightCollection();
  useSpotlightScheduler(
    settings.windowsWallpaper === SPOTLIGHT_COLLECTION_THEME_ID,
    settings.spotlightInterval,
  );

  // Tooltip & navigation block for unsaved settings
  const [showUnsavedTooltip, setShowUnsavedTooltip] = useState(false);
  const unsavedTooltipTimerRef = useRef<NodeJS.Timeout | null>(null);

  const triggerUnsavedTooltip = useCallback(() => {
    setShowUnsavedTooltip(true);
    if (unsavedTooltipTimerRef.current) clearTimeout(unsavedTooltipTimerRef.current);
    unsavedTooltipTimerRef.current = setTimeout(() => {
      setShowUnsavedTooltip(false);
    }, 4500);
  }, []);

  // When changes are saved or cleared, hide tooltip
  useEffect(() => {
    if (!hasChanges) {
      setShowUnsavedTooltip(false);
    }
  }, [hasChanges]);

  useEffect(() => {
    return () => {
      if (unsavedTooltipTimerRef.current) clearTimeout(unsavedTooltipTimerRef.current);
    };
  }, []);

  // Navigation Route State (supports browser pathname or internal state)
  const [currentRoute, setCurrentRoute] = useState<string>(() => {
    return window.location.pathname === "/" ? "/" : window.location.pathname;
  });
  const [routeState, setRouteState] = useState<any>(null);
  const previousRouteRef = useRef<string>("/");

  // Tab-specific search state for Floating Search Bar
  const [tabSearchQueries, setTabSearchQueries] = useState<Record<string, string>>({});
  const currentTabSearchQuery = tabSearchQueries[currentRoute] || "";
  const handleTabSearchChange = (query: string) => {
    setTabSearchQueries((prev) => ({
      ...prev,
      [currentRoute]: query,
    }));
  };

  // Tabbed Sparkle multi-tasking tabs state
  const [tabs, setTabs] = useState<AppTab[]>(() => {
    const initRoute = window.location.pathname === "/" ? "/" : window.location.pathname;
    return [
      {
        id: "tab-1",
        title: getRouteTitle(initRoute),
        route: initRoute,
        history: [initRoute],
        desktopId: "desktop-1",
      },
    ];
  });
  const [activeTabId, setActiveTabId] = useState<string>("tab-1");
  const tabsRef = useRef<AppTab[]>(tabs);
  tabsRef.current = tabs;

  // Virtual Desktops (Windows 11 style)
  const [virtualDesktops, setVirtualDesktops] = useState<VirtualDesktop[]>([
    { id: "desktop-1", name: "Desktop 1" },
  ]);
  const [activeDesktopId, setActiveDesktopId] = useState<string>("desktop-1");
  const virtualDesktopsRef = useRef<VirtualDesktop[]>(virtualDesktops);
  virtualDesktopsRef.current = virtualDesktops;
  const activeDesktopIdRef = useRef<string>(activeDesktopId);
  activeDesktopIdRef.current = activeDesktopId;
  const [isTaskViewOpen, setIsTaskViewOpen] = useState(false);

  // Windows Mode state & floating window geometry
  const isWindowsMode = Boolean(settings.windowsMode);
  const isMobileMode = Boolean(settings.mobileMode);
  const isSunValleyLayout = isWindowsMode && !isMobileMode && Boolean(settings.sunValleyLayout);
  const rawTaskbarLocation = settings.taskbarLocation || "bottom";
  const taskbarLocation = isMobileMode || isSunValleyLayout ? "bottom" : rawTaskbarLocation;
  const isVerticalTaskbar =
    !isMobileMode && (taskbarLocation === "left" || taskbarLocation === "right");
  const [isStartMenuOpen, setIsStartMenuOpen] = useState(false);
  const [isLockScreenOpen, setIsLockScreenOpen] = useState(false);
  const [isDirectCommandOpen, setIsDirectCommandOpen] = useState(false);
  const [isTextDetectorOpen, setIsTextDetectorOpen] = useState(false);
  const [isElementShellCrashed, setIsElementShellCrashed] = useState(false);
  const [isCrashDirectCommandOpen, setIsCrashDirectCommandOpen] = useState(false);
  const [isCrashDirectCommandMaximized, setIsCrashDirectCommandMaximized] = useState(false);

  const handleKillElementShell = useCallback(() => {
    setIsStartMenuOpen(false);
    setIsDirectCommandOpen(false);
    setIsTextDetectorOpen(false);
    setDesktopContextMenu(null);
    setIsCrashDirectCommandOpen(false);
    setIsCrashDirectCommandMaximized(false);
    setIsElementShellCrashed(true);
  }, []);

  const handleRestoreElementShell = useCallback(() => {
    setIsElementShellCrashed(false);
    setIsCrashDirectCommandOpen(false);
    setIsCrashDirectCommandMaximized(false);
  }, []);

  useEffect(() => {
    const onKillShell = () => handleKillElementShell();
    const onRestoreShell = () => handleRestoreElementShell();
    window.addEventListener("sodium:kill-element-shell", onKillShell);
    window.addEventListener("sodium:restore-element-shell", onRestoreShell);
    return () => {
      window.removeEventListener("sodium:kill-element-shell", onKillShell);
      window.removeEventListener("sodium:restore-element-shell", onRestoreShell);
    };
  }, [handleKillElementShell, handleRestoreElementShell]);

  useEffect(() => {
    if (!isElementShellCrashed) return;
    const onCrashKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if (isEditable) return;
      if (e.key === "c" || e.key === "C") {
        e.preventDefault();
        e.stopPropagation();
        setIsCrashDirectCommandOpen(true);
      }
    };
    window.addEventListener("keydown", onCrashKeyDown, true);
    return () => window.removeEventListener("keydown", onCrashKeyDown, true);
  }, [isElementShellCrashed]);
  const [desktopContextMenu, setDesktopContextMenu] = useState<{ x: number; y: number } | null>(
    null,
  );
  const [desktopViewSize, setDesktopViewSize] = useState<"large" | "medium" | "small">(() => {
    try {
      const saved = localStorage.getItem("sparkle_desktop_view_size");
      if (saved === "large" || saved === "small" || saved === "medium") return saved;
    } catch {}
    return "medium";
  });
  const [desktopSortBy, setDesktopSortBy] = useState<"name" | "size" | "type" | "modified">(() => {
    try {
      const saved = localStorage.getItem("sparkle_desktop_sort_by");
      if (saved === "name" || saved === "size" || saved === "type" || saved === "modified")
        return saved;
    } catch {}
    return "name";
  });
  const [desktopAutoArrange, setDesktopAutoArrange] = useState<boolean>(() => loadAutoArrange());
  const [desktopSnapToGrid, setDesktopSnapToGrid] = useState<boolean>(() => loadSnapToGrid());
  const [isDesktopRefreshing, setIsDesktopRefreshing] = useState(false);
  const [windowStates, setWindowStates] = useState<Record<string, AppWindowState>>({});
  const fallbackDesktopId = virtualDesktops[0]?.id || "desktop-1";
  const hasMaximizedWindow =
    isWindowsMode &&
    tabs.some((t) => {
      if ((t.desktopId || fallbackDesktopId) !== activeDesktopId) return false;
      const ws = windowStates[t.id];
      return Boolean(ws && ws.isMaximized && !ws.isMinimized);
    });
  const isTaskbarFloating =
    isWindowsMode &&
    !isMobileMode &&
    !isSunValleyLayout &&
    Boolean(settings.floatBar) &&
    !hasMaximizedWindow;
  const taskbarThickness = isMobileMode
    ? MOBILE_TASKBAR_HEIGHT_PX
    : isSunValleyLayout
      ? settings.taskbarScale === "small"
        ? 40
        : settings.taskbarScale === "large"
          ? 52
          : 44
      : getTaskbarThicknessPx(settings.taskbarScale, isTaskbarFloating, taskbarLocation);
  const [displayOverlayState, setDisplayOverlayState] = useState<{
    brightness: number;
    nightLight: boolean;
    grayscaleFilter: boolean;
  }>(() => {
    let brightness = 82;
    let nightLight = false;
    let grayscaleFilter = false;
    try {
      const raw = localStorage.getItem("sparkle_pc_settings_v1");
      if (raw) {
        const parsed = JSON.parse(raw) as { brightness?: number; nightLight?: boolean };
        brightness = typeof parsed.brightness === "number" ? parsed.brightness : 82;
        nightLight = Boolean(parsed.nightLight);
      }
      const rawOdion = localStorage.getItem("sparkle_project_odion_v1");
      if (rawOdion) {
        const parsedOdion = JSON.parse(rawOdion) as {
          grayscaleFilter?: boolean;
          highContrast?: boolean;
        };
        grayscaleFilter = Boolean(parsedOdion.grayscaleFilter);
        if (typeof document !== "undefined") {
          document.documentElement.classList.toggle(
            "accessibility-high-contrast",
            Boolean(parsedOdion.highContrast),
          );
          document.documentElement.classList.toggle("accessibility-grayscale", grayscaleFilter);
        }
      }
    } catch {}
    return { brightness, nightLight, grayscaleFilter };
  });

  useEffect(() => {
    const syncOverlay = () => {
      try {
        let brightness = 82;
        let nightLight = false;
        let grayscaleFilter = false;
        const raw = localStorage.getItem("sparkle_pc_settings_v1");
        if (raw) {
          const parsed = JSON.parse(raw) as { brightness?: number; nightLight?: boolean };
          brightness = typeof parsed.brightness === "number" ? parsed.brightness : 82;
          nightLight = Boolean(parsed.nightLight);
        }
        const rawOdion = localStorage.getItem("sparkle_project_odion_v1");
        if (rawOdion) {
          const parsedOdion = JSON.parse(rawOdion) as {
            grayscaleFilter?: boolean;
            highContrast?: boolean;
          };
          grayscaleFilter = Boolean(parsedOdion.grayscaleFilter);
          document.documentElement.classList.toggle(
            "accessibility-high-contrast",
            Boolean(parsedOdion.highContrast),
          );
          document.documentElement.classList.toggle("accessibility-grayscale", grayscaleFilter);
        }
        setDisplayOverlayState({ brightness, nightLight, grayscaleFilter });
      } catch {}
    };
    window.addEventListener("sparkle:pc-settings-updated", syncOverlay);
    window.addEventListener("storage", syncOverlay);
    return () => {
      window.removeEventListener("sparkle:pc-settings-updated", syncOverlay);
      window.removeEventListener("storage", syncOverlay);
    };
  }, []);

  useEffect(() => {
    const handleOpenDirectCommand = () => {
      setIsStartMenuOpen(false);
      setIsDirectCommandOpen(true);
    };
    const handleToggleDirectCommand = () => {
      setIsStartMenuOpen(false);
      setIsDirectCommandOpen((prev) => !prev);
    };
    window.addEventListener("vplay:open-direct-command", handleOpenDirectCommand);
    window.addEventListener("vplay:toggle-direct-command", handleToggleDirectCommand);
    return () => {
      window.removeEventListener("vplay:open-direct-command", handleOpenDirectCommand);
      window.removeEventListener("vplay:toggle-direct-command", handleToggleDirectCommand);
    };
  }, []);

  const createDefaultWindowState = useCallback(
    (index: number, zIndex: number, routePath?: string): AppWindowState => {
      const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
      const vh = typeof window !== "undefined" ? window.innerHeight : 800;
      if (isMobileMode) {
        return {
          x: 0,
          y: MOBILE_TOP_BAR_HEIGHT_PX,
          width: Math.max(320, vw),
          height: Math.max(240, vh - MOBILE_TOP_BAR_HEIGHT_PX - MOBILE_TASKBAR_HEIGHT_PX),
          isMinimized: false,
          isMaximized: true,
          snappedSide: null,
          zIndex,
        };
      }
      const isMobileVw = vw < 768;
      const minX = taskbarLocation === "left" ? taskbarThickness : 0;
      const minY = taskbarLocation === "top" ? taskbarThickness : 0;
      const availW = Math.max(320, vw - (isVerticalTaskbar ? taskbarThickness : 0));
      const availH = Math.max(240, vh - (!isVerticalTaskbar ? taskbarThickness : 0));
      const isSodverWin32Route = Boolean(
        routePath && (routePath === "/sodver-win32" || routePath.startsWith("/sodver-win32/")),
      );
      if (isSodverWin32Route) {
        const sodW = Math.min(468, availW);
        const sodH = Math.min(440, availH);
        const sodX = Math.max(minX, Math.round(minX + (availW - sodW) / 2));
        const sodY = Math.max(minY, Math.round(minY + (availH - sodH) / 2));
        return {
          x: sodX,
          y: sodY,
          width: sodW,
          height: sodH,
          isMinimized: false,
          isMaximized: false,
          zIndex,
        };
      }
      const isSodverRoute = Boolean(
        routePath && (routePath === "/sodver" || routePath.startsWith("/sodver/")),
      );
      if (isSodverRoute) {
        const sodW = Math.min(480, availW);
        const sodH = Math.min(510, availH);
        const sodX = Math.max(minX, Math.round(minX + (availW - sodW) / 2));
        const sodY = Math.max(minY, Math.round(minY + (availH - sodH) / 2));
        return {
          x: sodX,
          y: sodY,
          width: sodW,
          height: sodH,
          isMinimized: false,
          isMaximized: false,
          zIndex,
        };
      }
      if (isMobileVw) {
        return {
          x: minX,
          y: minY,
          width: availW,
          height: availH,
          isMinimized: false,
          isMaximized: true,
          zIndex,
        };
      }
      const isCalculatorWin32Route = Boolean(
        routePath &&
        (routePath === "/calculator-win32" || routePath.startsWith("/calculator-win32/")),
      );
      if (isCalculatorWin32Route) {
        const calcW = Math.min(340, availW);
        const calcH = Math.min(430, availH);
        const calcX = Math.max(minX, Math.round(minX + (availW - calcW) / 2));
        const calcY = Math.max(minY, Math.round(minY + (availH - calcH) / 2));
        return {
          x: calcX,
          y: calcY,
          width: calcW,
          height: calcH,
          isMinimized: false,
          isMaximized: false,
          zIndex,
        };
      }
      const isCalculatorRoute = Boolean(
        routePath && (routePath === "/calculator" || routePath.startsWith("/calculator/")),
      );
      if (isCalculatorRoute) {
        const calcW = Math.min(360, availW);
        const calcH = Math.min(540, availH);
        const calcX = Math.max(minX, Math.round(minX + (availW - calcW) / 2));
        const calcY = Math.max(minY, Math.round(minY + (availH - calcH) / 2));
        return {
          x: calcX,
          y: calcY,
          width: calcW,
          height: calcH,
          isMinimized: false,
          isMaximized: false,
          zIndex,
        };
      }
      const isCleanupWin32Route = Boolean(
        routePath &&
        (routePath === "/cleanup-recovery-win32" ||
          routePath.startsWith("/cleanup-recovery-win32/")),
      );
      if (isCleanupWin32Route) {
        const clnW = Math.min(540, availW);
        const clnH = Math.min(580, availH);
        const clnX = Math.max(minX, Math.round(minX + (availW - clnW) / 2));
        const clnY = Math.max(minY, Math.round(minY + (availH - clnH) / 2));
        return {
          x: clnX,
          y: clnY,
          width: clnW,
          height: clnH,
          isMinimized: false,
          isMaximized: false,
          zIndex,
        };
      }
      if (
        routePath &&
        (routePath === "/feedback-win32" || routePath.startsWith("/feedback-win32/"))
      ) {
        const fbW = Math.min(720, availW);
        const fbH = Math.min(560, availH);
        return {
          x: Math.max(minX, Math.round(minX + (availW - fbW) / 2)),
          y: Math.max(minY, Math.round(minY + (availH - fbH) / 2)),
          width: fbW,
          height: fbH,
          isMinimized: false,
          isMaximized: false,
          zIndex,
        };
      }
      if (
        routePath &&
        (routePath === "/notepad-win32" || routePath.startsWith("/notepad-win32/"))
      ) {
        const npW = Math.min(780, availW);
        const npH = Math.min(540, availH);
        return {
          x: Math.max(minX, Math.round(minX + (availW - npW) / 2)),
          y: Math.max(minY, Math.round(minY + (availH - npH) / 2)),
          width: npW,
          height: npH,
          isMinimized: false,
          isMaximized: false,
          zIndex,
        };
      }
      if (
        routePath &&
        (routePath === "/direct-command-win32" || routePath.startsWith("/direct-command-win32/"))
      ) {
        const cmdW = Math.min(820, availW);
        const cmdH = Math.min(520, availH);
        return {
          x: Math.max(minX, Math.round(minX + (availW - cmdW) / 2)),
          y: Math.max(minY, Math.round(minY + (availH - cmdH) / 2)),
          width: cmdW,
          height: cmdH,
          isMinimized: false,
          isMaximized: false,
          zIndex,
        };
      }
      const isSettingsUwpRoute = Boolean(
        routePath && (routePath === "/settings-uwp" || routePath.startsWith("/settings-uwp/")),
      );
      const width = Math.min(1040, Math.max(460, availW - 96));
      const height = Math.min(660, Math.max(340, availH - 72));
      const offsetIdx = index % 6;
      const baseLeft = minX + 36;
      const baseTop = minY + 20;
      const x = Math.min(baseLeft + offsetIdx * 28, Math.max(baseLeft, minX + availW - width - 16));
      const y = Math.min(
        baseTop + offsetIdx * 24,
        Math.max(minY + 12, minY + availH - height - 16),
      );
      return {
        x,
        y,
        width,
        height,
        isMinimized: false,
        isMaximized: isSettingsUwpRoute,
        ...(isSettingsUwpRoute ? { isMetroFullscreen: true } : {}),
        zIndex,
      };
    },
    [isMobileMode, taskbarThickness, taskbarLocation, isVerticalTaskbar],
  );

  // Helper to load channels with custom channels, overrides and exclusions
  const loadInitialChannels = (): Channel[] => {
    let list = CHANNELS_DATA;
    try {
      const saved = localStorage.getItem("waves_custom_channels");
      if (saved) {
        const parsed = JSON.parse(saved);
        list = [...list, ...parsed];
      }
    } catch {}

    try {
      const deletedSaved = localStorage.getItem("waves_deleted_channels");
      if (deletedSaved) {
        const deletedIds = new Set<string>(JSON.parse(deletedSaved));
        list = list.filter((c) => !deletedIds.has(c.id));
      }
    } catch {}

    try {
      const overridesSaved = localStorage.getItem("waves_channel_overrides");
      if (overridesSaved) {
        const overrides: Record<string, Partial<Channel>> = JSON.parse(overridesSaved);
        list = list.map((c) => {
          if (overrides[c.id]) {
            return {
              ...c,
              ...(overrides[c.id].name ? { name: overrides[c.id].name } : {}),
              ...(overrides[c.id].streamUrl ? { streamUrl: overrides[c.id].streamUrl } : {}),
              ...(overrides[c.id].logo ? { logo: overrides[c.id].logo } : {}),
            };
          }
          return c;
        });
      }
    } catch {}

    return list;
  };

  // Channels State (base channels + imported channels from localStorage)
  const [channels, setChannels] = useState<Channel[]>(loadInitialChannels);

  // Channel update & deletion handlers
  const handleUpdateChannel = useCallback(
    (channelId: string, updates: { name: string; streamUrl: string; logo?: string }) => {
      setChannels((prev) => {
        const updated = prev.map((ch) => (ch.id === channelId ? { ...ch, ...updates } : ch));
        try {
          const existing = JSON.parse(localStorage.getItem("waves_channel_overrides") || "{}");
          existing[channelId] = { ...(existing[channelId] || {}), ...updates };
          localStorage.setItem("waves_channel_overrides", JSON.stringify(existing));
        } catch {}
        return updated;
      });
      setCurrentChannel((prev) => (prev?.id === channelId ? { ...prev, ...updates } : prev));
    },
    [],
  );

  const handleRemoveChannel = useCallback(
    (channelId: string) => {
      setChannels((prev) => {
        const updated = prev.filter((ch) => ch.id !== channelId);
        try {
          const existing: string[] = JSON.parse(
            localStorage.getItem("waves_deleted_channels") || "[]",
          );
          if (!existing.includes(channelId)) {
            existing.push(channelId);
            localStorage.setItem("waves_deleted_channels", JSON.stringify(existing));
          }
        } catch {}
        return updated;
      });
      setCurrentChannel((prev) => {
        if (prev?.id === channelId) {
          const remaining = channels.filter((ch) => ch.id !== channelId);
          return remaining.length > 0 ? remaining[0] : prev;
        }
        return prev;
      });
    },
    [channels],
  );

  // Current Active Channel for Live TV Player
  const [currentChannel, setCurrentChannel] = useState<Channel>(() => {
    const list = loadInitialChannels();
    // Check if URL has ?channel=slug
    const urlParams = new URLSearchParams(window.location.search);
    const channelSlug = urlParams.get("channel");
    if (channelSlug) {
      const matched = list.find((c) => c.slug === channelSlug);
      if (matched) return matched;
    }
    try {
      const savedRecentId = localStorage.getItem("vplay_recent_channel_id");
      if (savedRecentId) {
        const found = list.find((c) => c.id === savedRecentId);
        if (found) return found;
      }
    } catch {}
    return list[0] || CHANNELS_DATA[0];
  });

  // Track recent channel in localStorage
  useEffect(() => {
    if (currentChannel?.id) {
      try {
        localStorage.setItem("vplay_recent_channel_id", currentChannel.id);
      } catch {}
    }
  }, [currentChannel]);

  // Modals state
  const [oobeKey, setOobeKey] = useState(0);
  const [oobeStyleOverride, setOobeStyleOverride] = useState<"metro" | "fluent" | null>(null);
  const [isOobeOpen, setIsOobeOpen] = useState<boolean>(() => {
    if (isSandboxVm) return false;
    try {
      return !localStorage.getItem("sparkle_oobe_completed");
    } catch {
      return false;
    }
  });

  // Ensure every tab has a windowState when Windows Mode is active and OOBE has finished, and close Start Menu on exit
  useEffect(() => {
    if (!isWindowsMode || isOobeOpen) {
      setIsStartMenuOpen(false);
      return;
    }
    setWindowStates((prev) => {
      let changed = false;
      const next: Record<string, AppWindowState> = { ...prev };
      const existingValues = Object.values(prev) as AppWindowState[];
      let maxZ: number = existingValues.reduce(
        (m: number, s: AppWindowState) => Math.max(m, s.zIndex),
        20,
      );
      tabs.forEach((tab, idx) => {
        if (!next[tab.id]) {
          maxZ += 1;
          next[tab.id] = createDefaultWindowState(idx, Math.min(180, maxZ), tab.route);
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [isWindowsMode, isOobeOpen, tabs, createDefaultWindowState]);

  useEffect(() => {
    if (!isWindowsMode || !isMobileMode) return;
    setDesktopContextMenu(null);
    const currentTabs = tabsRef.current;
    if (currentTabs.length === 0) return;
    const deskId = activeDesktopIdRef.current;
    const defaultDeskId = virtualDesktopsRef.current[0]?.id || "desktop-1";
    const deskTabs = currentTabs.filter((t) => (t.desktopId || defaultDeskId) === deskId);
    const validActive = deskTabs.some((t) => t.id === activeTabId)
      ? activeTabId
      : deskTabs[0]?.id || "";
    if (validActive !== activeTabId) {
      setActiveTabId(validActive);
    }
    setWindowStates((prev) => {
      let changed = false;
      const next: Record<string, AppWindowState> = { ...prev };
      currentTabs.forEach((tab, idx) => {
        const ws = next[tab.id];
        if (!ws) {
          next[tab.id] = createDefaultWindowState(idx, 20 + idx, tab.route);
          changed = true;
        } else if (ws.isMinimized || !ws.isMaximized || ws.snappedSide) {
          next[tab.id] = {
            ...ws,
            isMinimized: false,
            isMaximized: true,
            snappedSide: null,
          };
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [isWindowsMode, isMobileMode, activeTabId, activeDesktopId, createDefaultWindowState]);

  useEffect(() => {
    if (!isWindowsMode) return;

    const LONG_HOLD_MS = 480;
    const MOVE_THRESHOLD_PX = 8;
    const EXCLUDED_SELECTOR =
      "[data-windows-context-menu], input, textarea, select, [contenteditable='true'], [role='slider'], [data-resize-dir], [data-no-longpress='true']";

    const syntheticEvents = new WeakSet<Event>();
    let timerId: number | null = null;
    let suppressClearTimerId: number | null = null;
    let suppressNextClick = false;
    let activeHold: {
      pointerId: number;
      target: Element;
      startX: number;
      startY: number;
      startScreenX: number;
      startScreenY: number;
    } | null = null;

    const clearTimer = () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
      activeHold = null;
    };

    const armClickSuppression = () => {
      suppressNextClick = true;
      if (suppressClearTimerId !== null) {
        window.clearTimeout(suppressClearTimerId);
      }
      suppressClearTimerId = window.setTimeout(() => {
        suppressNextClick = false;
        suppressClearTimerId = null;
      }, 750);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!e.isPrimary) {
        clearTimer();
        return;
      }
      const allowPointerType =
        e.pointerType === "touch" ||
        e.pointerType === "pen" ||
        (isMobileMode && e.pointerType === "mouse" && e.button === 0);
      if (!allowPointerType) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;

      const rawTarget = e.target;
      const target =
        rawTarget instanceof Element
          ? rawTarget
          : rawTarget instanceof Node
            ? rawTarget.parentElement
            : null;
      if (!target || target.closest(EXCLUDED_SELECTOR)) return;

      clearTimer();
      activeHold = {
        pointerId: e.pointerId,
        target,
        startX: e.clientX,
        startY: e.clientY,
        startScreenX: e.screenX,
        startScreenY: e.screenY,
      };

      timerId = window.setTimeout(() => {
        const hold = activeHold;
        clearTimer();
        if (!hold) return;

        armClickSuppression();
        try {
          navigator.vibrate?.(14);
        } catch {}

        const dispatchTarget = hold.target.isConnected
          ? hold.target
          : document.elementFromPoint(hold.startX, hold.startY);
        if (!dispatchTarget) return;

        const syntheticMenuEvent = new MouseEvent("contextmenu", {
          bubbles: true,
          cancelable: true,
          view: window,
          clientX: hold.startX,
          clientY: hold.startY,
          screenX: hold.startScreenX,
          screenY: hold.startScreenY,
          button: 2,
          buttons: 2,
        });
        syntheticEvents.add(syntheticMenuEvent);
        dispatchTarget.dispatchEvent(syntheticMenuEvent);
      }, LONG_HOLD_MS);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!activeHold || e.pointerId !== activeHold.pointerId) return;
      if (
        Math.hypot(e.clientX - activeHold.startX, e.clientY - activeHold.startY) > MOVE_THRESHOLD_PX
      ) {
        clearTimer();
      }
    };

    const onPointerEnd = (e: PointerEvent) => {
      if (activeHold && e.pointerId === activeHold.pointerId) {
        clearTimer();
      }
    };

    const onCancelActivity = () => {
      clearTimer();
    };

    const onNativeContextMenu = (e: MouseEvent) => {
      if (syntheticEvents.has(e)) return;
      clearTimer();
    };

    const onCaptureClick = (e: MouseEvent) => {
      if (!suppressNextClick) return;
      suppressNextClick = false;
      if (suppressClearTimerId !== null) {
        window.clearTimeout(suppressClearTimerId);
        suppressClearTimerId = null;
      }
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation?.();
    };

    window.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("pointermove", onPointerMove, true);
    window.addEventListener("pointerup", onPointerEnd, true);
    window.addEventListener("pointercancel", onPointerEnd, true);
    window.addEventListener("dragstart", onCancelActivity, true);
    window.addEventListener("wheel", onCancelActivity, true);
    window.addEventListener("scroll", onCancelActivity, true);
    window.addEventListener("contextmenu", onNativeContextMenu, true);
    window.addEventListener("click", onCaptureClick, true);

    return () => {
      clearTimer();
      if (suppressClearTimerId !== null) {
        window.clearTimeout(suppressClearTimerId);
        suppressClearTimerId = null;
      }
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("pointermove", onPointerMove, true);
      window.removeEventListener("pointerup", onPointerEnd, true);
      window.removeEventListener("pointercancel", onPointerEnd, true);
      window.removeEventListener("dragstart", onCancelActivity, true);
      window.removeEventListener("wheel", onCancelActivity, true);
      window.removeEventListener("scroll", onCancelActivity, true);
      window.removeEventListener("contextmenu", onNativeContextMenu, true);
      window.removeEventListener("click", onCaptureClick, true);
    };
  }, [isWindowsMode, isMobileMode]);

  const handleRestartOobe = useCallback((style?: "metro" | "fluent" | null) => {
    try {
      localStorage.removeItem("sparkle_oobe_completed");
    } catch {}
    setOobeStyleOverride(style === "metro" || style === "fluent" ? style : null);
    setOobeKey((prev) => prev + 1);
    setIsOobeOpen(true);
    setIsSplashFinished(true);
  }, []);

  useEffect(() => {
    const onStartOobe = (e: Event) => {
      const detail = (e as CustomEvent<{ style?: "metro" | "fluent" }>).detail;
      handleRestartOobe(detail?.style ?? null);
    };
    window.addEventListener("sodium:start-oobe", onStartOobe);
    return () => window.removeEventListener("sodium:start-oobe", onStartOobe);
  }, [handleRestartOobe]);
  const [isWelcomeModalOpen, setIsWelcomeModalOpen] = useState(false);
  const [isBootVideoFinished, setIsBootVideoFinished] = useState(
    () => isSandboxVm || !settings.animatedBootScreen,
  );
  const [isSplashFinished, setIsSplashFinished] = useState(false);
  const [bootRunId, setBootRunId] = useState(0);
  const [powerTransition, setPowerTransition] = useState<"restarting" | null>(null);
  const powerBusyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (powerBusyTimerRef.current) {
        clearTimeout(powerBusyTimerRef.current);
        powerBusyTimerRef.current = null;
      }
      if (typeof document !== "undefined") {
        document.documentElement.classList.remove("sparkle-busy-cursor");
      }
    };
  }, []);

  const handleBootFinish = useCallback(() => {
    setIsSplashFinished(true);
    if (!isOobeOpen && !isSandboxVm) {
      setIsLockScreenOpen(true);
    }
  }, [isOobeOpen, isSandboxVm]);

  const startPowerTransitionWithBusyCursor = useCallback(
    (mode: "restarting") => {
      setIsStartMenuOpen(false);
      if (powerBusyTimerRef.current || powerTransition) return;

      if (typeof document !== "undefined") {
        document.documentElement.classList.add("sparkle-busy-cursor");
      }

      powerBusyTimerRef.current = setTimeout(() => {
        powerBusyTimerRef.current = null;
        if (typeof document !== "undefined") {
          document.documentElement.classList.remove("sparkle-busy-cursor");
        }
        setIsLockScreenOpen(false);
        setPowerTransition(mode);
      }, 2000);
    },
    [powerTransition],
  );

  const handleRestartSystem = useCallback(() => {
    startPowerTransitionWithBusyCursor("restarting");
  }, [startPowerTransitionWithBusyCursor]);

  const handlePowerTransitionFinish = useCallback(() => {
    if (powerTransition === "restarting") {
      setIsBootVideoFinished(!settings.animatedBootScreen);
      setBootRunId((prev) => prev + 1);
      setIsSplashFinished(false);
      setPowerTransition(null);
    }
  }, [powerTransition, settings.animatedBootScreen]);
  const [isUnderConstructionOpen, setIsUnderConstructionOpen] = useState(false);
  const [isSpotlightOpen, setIsSpotlightOpen] = useState(false);
  const [isCustomStreamModalOpen, setIsCustomStreamModalOpen] = useState(false);
  const [isHelpModalOpen, setIsHelpModalOpen] = useState(false);
  const [isNewsSummaryOpen, setIsNewsSummaryOpen] = useState(false);
  const [summarizeArticle, setSummarizeArticle] = useState<NewsArticle>(NEWS_DATA[0]);
  const [isTtsOpen, setIsTtsOpen] = useState(false);
  const [ttsArticle, setTtsArticle] = useState<NewsArticle>(NEWS_DATA[0]);
  const [isFindWordsOpen, setIsFindWordsOpen] = useState(false);
  const [isAddStreamOpen, setIsAddStreamOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [articleFontSize, setArticleFontSize] = useState<number>(() => {
    try {
      const saved = localStorage.getItem("vplay_font_size");
      return saved ? parseInt(saved, 10) : 16;
    } catch {
      return 16;
    }
  });

  const handleFontSizeChange = (size: number) => {
    setArticleFontSize(size);
    try {
      localStorage.setItem("vplay_font_size", String(size));
    } catch {}
  };

  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isInkCanvasChromeVisible, setIsInkCanvasChromeVisible] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem("waves_sidebar_collapsed") === "true";
    } catch {
      return false;
    }
  });

  const toggleSidebarCollapse = () => {
    if (settings.windowsMode) return;
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("waves_sidebar_collapsed", String(next));
      } catch {}
      return next;
    });
  };

  const [mobileDragOffset, setMobileDragOffset] = useState<number | null>(null);

  // Edge swipe gesture: vuốt từ cạnh trái sang để mở sidebar - follow finger trong thời gian thực
  useEffect(() => {
    let startX = 0;
    let startY = 0;
    let isTrackingEdgeSwipe = false;
    let isSwipingHorizontally = false;
    let lastX = 0;
    let lastTime = 0;
    let velocityX = 0;

    const getDrawerWidth = () => {
      return typeof window !== "undefined" ? Math.min(285, window.innerWidth * 0.85) : 285;
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const touch = e.touches[0];
      // Swipe originates from within 45px of the left screen edge on mobile/tablet
      if (touch.clientX <= 45 && window.innerWidth < 768) {
        startX = touch.clientX;
        startY = touch.clientY;
        lastX = touch.clientX;
        lastTime = Date.now();
        velocityX = 0;
        isTrackingEdgeSwipe = true;
        isSwipingHorizontally = false;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isTrackingEdgeSwipe) return;
      const touch = e.touches[0];
      const deltaX = touch.clientX - startX;
      const deltaY = touch.clientY - startY;

      const now = Date.now();
      const dt = Math.max(1, now - lastTime);
      velocityX = (touch.clientX - lastX) / dt;
      lastX = touch.clientX;
      lastTime = now;

      // Determine intent: if moving horizontally to the right
      if (!isSwipingHorizontally) {
        if (deltaX > 8) {
          if (Math.abs(deltaX) > Math.abs(deltaY) * 0.8) {
            isSwipingHorizontally = true;
          } else {
            isTrackingEdgeSwipe = false;
            return;
          }
        } else if (deltaX < -5 || Math.abs(deltaY) > 20) {
          isTrackingEdgeSwipe = false;
          return;
        }
      }

      if (isSwipingHorizontally) {
        if (e.cancelable) e.preventDefault();
        const drawerWidth = getDrawerWidth();
        const currentX = Math.min(drawerWidth, Math.max(0, touch.clientX));
        setMobileDragOffset(currentX);
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (!isTrackingEdgeSwipe) return;
      isTrackingEdgeSwipe = false;

      if (isSwipingHorizontally) {
        isSwipingHorizontally = false;
        const drawerWidth = getDrawerWidth();
        const touch = e.changedTouches[0];
        const finalX = touch.clientX;

        // Open if dragged past 28% of width or flicked to right with positive velocity
        if (finalX > drawerWidth * 0.28 || velocityX > 0.3) {
          setIsMobileSidebarOpen(true);
          if (isSidebarCollapsed) {
            setIsSidebarCollapsed(false);
            try {
              localStorage.setItem("waves_sidebar_collapsed", "false");
            } catch {}
          }
        } else {
          setIsMobileSidebarOpen(false);
        }
        setMobileDragOffset(null);
      }
    };

    const handleTouchCancel = () => {
      if (isTrackingEdgeSwipe) {
        isTrackingEdgeSwipe = false;
        isSwipingHorizontally = false;
        setMobileDragOffset(null);
      }
    };

    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: false });
    window.addEventListener("touchend", handleTouchEnd, { passive: true });
    window.addEventListener("touchcancel", handleTouchCancel, { passive: true });

    return () => {
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
      window.removeEventListener("touchcancel", handleTouchCancel);
    };
  }, [isSidebarCollapsed]);

  // Determine effective sidebar width for page adaptation
  const isEffectiveCollapsed =
    Boolean(settings.windowsMode) || settings.autoHideSidebar || isSidebarCollapsed;
  const isInkCanvasEditor = currentRoute.startsWith("/draws/");

  useEffect(() => {
    if (!isInkCanvasEditor) return;
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    const handlePointerMove = (event: MouseEvent) => {
      const nearEdge =
        event.clientY <= 48 || event.clientY >= window.innerHeight - 48 || event.clientX <= 48;
      if (nearEdge) {
        setIsInkCanvasChromeVisible(true);
        if (hideTimer) clearTimeout(hideTimer);
        hideTimer = setTimeout(() => setIsInkCanvasChromeVisible(false), 900);
      }
    };
    window.addEventListener("mousemove", handlePointerMove);
    return () => {
      window.removeEventListener("mousemove", handlePointerMove);
      if (hideTimer) clearTimeout(hideTimer);
    };
  }, [isInkCanvasEditor]);

  useEffect(() => {
    setIsInkCanvasChromeVisible(false);
  }, [isInkCanvasEditor, currentRoute]);

  // Gallery Fullscreen Viewer: auto-hide Sidebar & TopBar when viewing photos/videos/files
  const [isGalleryViewerOpen, setIsGalleryViewerOpen] = useState(false);

  useEffect(() => {
    const handleGalleryLightbox = (e: any) => {
      setIsGalleryViewerOpen(Boolean(e.detail?.isOpen));
    };
    window.addEventListener("vplay:gallery:lightbox_toggle", handleGalleryLightbox);
    return () => {
      window.removeEventListener("vplay:gallery:lightbox_toggle", handleGalleryLightbox);
    };
  }, []);

  useEffect(() => {
    if (currentRoute !== "/gallery") {
      setIsGalleryViewerOpen(false);
    }
  }, [currentRoute]);

  const [isUnsavedSettingsModalOpen, setIsUnsavedSettingsModalOpen] = useState(false);
  const [unsavedNoteState, setUnsavedNoteState] = useState<UnsavedNoteHandler | null>(null);
  const [isUnsavedNoteModalOpen, setIsUnsavedNoteModalOpen] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<{ path: string; state?: any } | null>(
    null,
  );

  // Auto-collapse sidebar when entering note editor
  useEffect(() => {
    if (currentRoute.startsWith("/notes/")) {
      setIsSidebarCollapsed(true);
    }
  }, [currentRoute]);

  const windowStatesRef = useRef<Record<string, AppWindowState>>(windowStates);
  windowStatesRef.current = windowStates;
  const lastLaunchSourceRectRef = useRef<{
    rect: { left: number; top: number; width: number; height: number };
    timestamp: number;
  } | null>(null);
  const globalFlipTimerRef = useRef<number | null>(null);
  const [globalFlipTransition, setGlobalFlipTransition] = useState<LaunchTransitionState | null>(
    null,
  );

  useEffect(() => {
    const captureSource = (e: PointerEvent) => {
      const rawTarget = e.target as HTMLElement | null;
      if (!rawTarget?.closest) return;
      const interactive =
        rawTarget.closest<HTMLElement>(
          '[data-desktop-icon-id], [data-taskbar-pin], [data-start-app-id], [data-win8-tile-id], button, [role="button"], a',
        ) ?? rawTarget;
      const r = interactive.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        lastLaunchSourceRectRef.current = {
          rect: { left: r.left, top: r.top, width: r.width, height: r.height },
          timestamp: Date.now(),
        };
      }
    };
    window.addEventListener("pointerdown", captureSource, true);
    return () => {
      window.removeEventListener("pointerdown", captureSource, true);
      if (globalFlipTimerRef.current) {
        window.clearTimeout(globalFlipTimerRef.current);
      }
    };
  }, []);

  const resolveGlobalFlipRect = useCallback(() => {
    const recent = lastLaunchSourceRectRef.current;
    if (recent && Date.now() - recent.timestamp < 1800) {
      return recent.rect;
    }
    const active = document.activeElement as HTMLElement | null;
    if (active && typeof active.getBoundingClientRect === "function") {
      const r = active.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && r.width < window.innerWidth * 0.85) {
        return { left: r.left, top: r.top, width: r.width, height: r.height };
      }
    }
    const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
    const vh = typeof window !== "undefined" ? window.innerHeight : 720;
    const width = Math.min(220, Math.max(120, vw * 0.2));
    const height = 120;
    return {
      left: (vw - width) / 2,
      top: (vh - height) / 2,
      width,
      height,
    };
  }, []);

  const triggerGlobalAppFlip = useCallback(
    (path: string, state: any, action: () => void) => {
      const base = path.includes("?") ? path.split("?")[0] : path;
      if (
        !isSplashFinished ||
        settings.reduceAllMotion ||
        Boolean(state?.skipFlipZoom) ||
        consumeStartScreenFlipSkip() ||
        base.startsWith("/auth") ||
        base.startsWith("/reset-password")
      ) {
        action();
        return;
      }

      if (globalFlipTimerRef.current) {
        window.clearTimeout(globalFlipTimerRef.current);
        globalFlipTimerRef.current = null;
      }

      let matchedChannel: Channel | undefined;
      if (path.includes("?")) {
        const chSlug = new URLSearchParams(path.split("?")[1]).get("channel");
        if (chSlug) {
          matchedChannel = channels.find((c) => c.slug === chSlug);
        }
      }

      const appId = getStartAppIdForRoute(base);
      const startMeta = START_APPS.find((a) => a.id === appId);
      const label =
        matchedChannel?.name ||
        (appId === "app-home" ? "Discover" : startMeta?.label) ||
        getRouteTitle(base, matchedChannel);
      const bg = getMetroTileColor(appId, loadCustomTileColors());
      const rect = resolveGlobalFlipRect();

      setIsStartMenuOpen(false);
      setGlobalFlipTransition({
        flipKey: `global:${appId}:${Date.now()}`,
        rect,
        bg,
        label,
        mediumIcon: <StartMenuRouteIcon route={path} className="w-11 h-11" />,
        largeIcon: <StartMenuRouteIcon route={path} className="w-24 h-24" />,
        isDesktop: false,
        channel: matchedChannel,
      });

      globalFlipTimerRef.current = window.setTimeout(() => {
        globalFlipTimerRef.current = null;
        setGlobalFlipTransition(null);
        action();
      }, FLIP_LAUNCH_DURATION_MS);
    },
    [channels, isSplashFinished, resolveGlobalFlipRect, settings.reduceAllMotion],
  );

  // Perform actual navigation
  const executeNavigation = useCallback(
    (path: string, state?: any) => {
      const targetRoute = path.includes("?") ? path.split("?")[0] : path;
      const isDifferentApp = getAppGroup(targetRoute) !== getAppGroup(currentRoute);

      const performNav = () => {
        if (currentRoute !== "/search") {
          previousRouteRef.current = currentRoute;
        }
        setRouteState(state);

        let matchedChannel: Channel | undefined;
        // Parse query params if any
        if (path.includes("?")) {
          const [parsedBaseRoute, query] = path.split("?");
          const params = new URLSearchParams(query);
          const chSlug = params.get("channel");
          if (chSlug) {
            matchedChannel = channels.find((c) => c.slug === chSlug);
            if (matchedChannel) setCurrentChannel(matchedChannel);
          }
          window.history.pushState(null, "", path);
          setCurrentRoute(parsedBaseRoute);
        } else {
          window.history.pushState(null, "", path);
          setCurrentRoute(path);
        }

        // Update active tab in multi-tasking tabs state
        const title = getRouteTitle(targetRoute, matchedChannel || currentChannel);
        setTabs((prev) =>
          prev.map((t) =>
            t.id === activeTabId
              ? {
                  ...t,
                  route: path,
                  title: title,
                  routeState: state,
                  channelId: matchedChannel ? matchedChannel.id : t.channelId,
                }
              : t,
          ),
        );

        // Scroll to top on navigation
        window.scrollTo({ top: 0, behavior: "smooth" });
      };

      if (!isWindowsMode && isDifferentApp) {
        triggerGlobalAppFlip(path, state, performNav);
        return;
      }
      performNav();
    },
    [channels, currentChannel, currentRoute, activeTabId, isWindowsMode, triggerGlobalAppFlip],
  );

  // Tab management handlers for Tabbed Sparkle & Windows Mode
  const handleReorderTabs = useCallback((reorderedTabs: AppTab[]) => {
    setTabs(reorderedTabs);
  }, []);

  const bringWindowToFront = useCallback(
    (
      prev: Record<string, AppWindowState>,
      tabId: string,
      tabList: AppTab[],
      unminimize = true,
    ): Record<string, AppWindowState> => {
      const next: Record<string, AppWindowState> = { ...prev };
      if (!next[tabId]) {
        next[tabId] = createDefaultWindowState(tabList.length, 40);
      }
      const orderedIds = tabList
        .map((t) => t.id)
        .filter((id) => id !== tabId && Boolean(next[id]))
        .sort((a, b) => (next[a]?.zIndex || 20) - (next[b]?.zIndex || 20));
      let z = 20;
      orderedIds.forEach((id) => {
        next[id] = { ...next[id], zIndex: z++ };
      });
      next[tabId] = {
        ...next[tabId],
        ...(unminimize ? { isMinimized: false } : {}),
        ...(isMobileMode ? { isMinimized: false, isMaximized: true, snappedSide: null } : {}),
        zIndex: Math.min(180, z),
      };
      return next;
    },
    [createDefaultWindowState, isMobileMode],
  );

  const focusWindow = useCallback(
    (tabId: string) => {
      const currentTabs = tabsRef.current;
      const targetTab = currentTabs.find((t) => t.id === tabId);
      const defaultDeskId = virtualDesktopsRef.current[0]?.id || "desktop-1";
      if (targetTab) {
        const targetDesk = targetTab.desktopId || defaultDeskId;
        if (targetDesk !== activeDesktopIdRef.current) {
          setActiveDesktopId(targetDesk);
        }
        if (targetTab.channelId) {
          const ch = channels.find((c) => c.id === targetTab.channelId);
          if (ch) setCurrentChannel(ch);
        }
        setRouteState(targetTab.routeState || null);
        const base = targetTab.route.includes("?")
          ? targetTab.route.split("?")[0]
          : targetTab.route;
        setCurrentRoute(base);
        window.history.pushState(null, "", targetTab.route);
      }
      setActiveTabId(tabId);
      setWindowStates((prevWs) => bringWindowToFront(prevWs, tabId, currentTabs, true));
    },
    [channels, bringWindowToFront],
  );

  const handleMinimizeWindow = useCallback(
    (tabId: string) => {
      if (isMobileMode) return;
      const defaultDeskId = virtualDesktopsRef.current[0]?.id || "desktop-1";
      const deskId = activeDesktopIdRef.current;
      const sameDesktopIds = new Set(
        tabsRef.current.filter((t) => (t.desktopId || defaultDeskId) === deskId).map((t) => t.id),
      );
      let nextFocusId: string | null = null;
      setWindowStates((prev) => {
        const current = prev[tabId];
        if (!current) return prev;
        const next = { ...prev, [tabId]: { ...current, isMinimized: true } };
        if (activeTabId === tabId) {
          const remainingVisible = (Object.entries(next) as [string, AppWindowState][])
            .filter(([id, ws]) => id !== tabId && sameDesktopIds.has(id) && !ws.isMinimized)
            .sort((a, b) => b[1].zIndex - a[1].zIndex);
          if (remainingVisible.length > 0) {
            nextFocusId = remainingVisible[0][0];
          }
        }
        return next;
      });
      if (nextFocusId) {
        setActiveTabId(nextFocusId);
      }
    },
    [activeTabId, isMobileMode],
  );

  const handleToggleMaximizeWindow = useCallback(
    (tabId: string) => {
      const currentTabs = tabsRef.current;
      const targetTab = currentTabs.find((t) => t.id === tabId);
      const isSodverTab = Boolean(
        targetTab &&
        (targetTab.route === "/sodver" ||
          targetTab.route.startsWith("/sodver/") ||
          targetTab.route === "/sodver-win32" ||
          targetTab.route.startsWith("/sodver-win32/")),
      );
      setActiveTabId(tabId);
      setWindowStates((prevWs) => {
        const updated = bringWindowToFront(prevWs, tabId, currentTabs, true);
        if (isMobileMode) {
          const target = updated[tabId];
          if (!target) return updated;
          return {
            ...updated,
            [tabId]: { ...target, isMinimized: false, isMaximized: true, snappedSide: null },
          };
        }
        const isSettingsUwpTab = Boolean(
          targetTab &&
          (targetTab.route === "/settings-uwp" || targetTab.route.startsWith("/settings-uwp/")),
        );
        if (isSodverTab) return updated;
        const target = updated[tabId];
        if (!target) return updated;
        const nextMaximized = !target.isMaximized;
        const restored = nextMaximized && target.restoreBounds ? target.restoreBounds : null;
        return {
          ...updated,
          [tabId]: {
            ...target,
            ...(restored
              ? {
                  x: restored.x,
                  y: restored.y,
                  width: restored.width,
                  height: restored.height,
                }
              : {}),
            isMaximized: nextMaximized,
            ...(isSettingsUwpTab ? { isMetroFullscreen: nextMaximized } : {}),
            snappedSide: null,
            restoreBounds: null,
          },
        };
      });
    },
    [bringWindowToFront, isMobileMode],
  );

  const handleUpdateWindowBounds = useCallback((tabId: string, bounds: Partial<AppWindowState>) => {
    setWindowStates((prev) => {
      const existing = prev[tabId];
      if (!existing) return prev;
      return {
        ...prev,
        [tabId]: { ...existing, ...bounds },
      };
    });
  }, []);

  const handleTaskbarWindowClick = useCallback(
    (tabId: string) => {
      if (isMobileMode) {
        focusWindow(tabId);
        return;
      }
      const ws = windowStatesRef.current[tabId];
      if (tabId === activeTabId && ws && !ws.isMinimized) {
        handleMinimizeWindow(tabId);
      } else {
        focusWindow(tabId);
      }
    },
    [isMobileMode, activeTabId, handleMinimizeWindow, focusWindow],
  );

  const handleShowDesktop = useCallback(() => {
    if (isMobileMode) {
      setIsStartMenuOpen(false);
      return;
    }
    const defaultDeskId = virtualDesktopsRef.current[0]?.id || "desktop-1";
    const deskId = activeDesktopIdRef.current;
    const activeDeskTabIds = new Set(
      tabs.filter((t) => (t.desktopId || defaultDeskId) === deskId).map((t) => t.id),
    );
    setWindowStates((prev) => {
      const hasAnyVisible = tabs.some(
        (t) => activeDeskTabIds.has(t.id) && prev[t.id] && !prev[t.id].isMinimized,
      );
      const next: Record<string, AppWindowState> = { ...prev };
      activeDeskTabIds.forEach((id) => {
        if (next[id]) {
          next[id] = { ...next[id], isMinimized: hasAnyVisible };
        }
      });
      return next;
    });
    setIsStartMenuOpen(false);
  }, [tabs, isMobileMode]);

  const handleSelectTab = useCallback(
    (tabId: string) => {
      if (isWindowsMode) {
        focusWindow(tabId);
        return;
      }
      setActiveTabId(tabId);
      setTabs((prev) => {
        const targetTab = prev.find((t) => t.id === tabId);
        if (targetTab) {
          if (targetTab.channelId) {
            const ch = channels.find((c) => c.id === targetTab.channelId);
            if (ch) setCurrentChannel(ch);
          }
          setRouteState(targetTab.routeState || null);
          const targetPath = targetTab.route;
          const base = targetPath.includes("?") ? targetPath.split("?")[0] : targetPath;
          window.history.pushState(null, "", targetPath);
          setCurrentRoute(base);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
        return prev;
      });
    },
    [channels, isWindowsMode, focusWindow],
  );

  const handleCreateTab = useCallback(
    (initialRoute = "/") => {
      const commitCreateTab = () => {
        const newId = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const base = initialRoute.includes("?") ? initialRoute.split("?")[0] : initialRoute;
        let matchedChannel: Channel | undefined;
        if (initialRoute.includes("?")) {
          const params = new URLSearchParams(initialRoute.split("?")[1]);
          const chSlug = params.get("channel");
          if (chSlug) matchedChannel = channels.find((c) => c.slug === chSlug);
        }
        const newTab: AppTab = {
          id: newId,
          title: getRouteTitle(base, matchedChannel),
          route: initialRoute,
          history: [initialRoute],
          channelId: matchedChannel?.id,
          desktopId: activeDesktopIdRef.current,
        };
        const currentTabs = tabsRef.current;
        const nextTabs = [...currentTabs, newTab];
        setTabs(nextTabs);
        if (isWindowsMode) {
          setWindowStates((prevWs) => {
            const ws = createDefaultWindowState(currentTabs.length, 40, base);
            return bringWindowToFront({ ...prevWs, [newId]: ws }, newId, nextTabs, true);
          });
        }
        setActiveTabId(newId);
        if (matchedChannel) setCurrentChannel(matchedChannel);
        setCurrentRoute(base);
        setRouteState(null);
        window.history.pushState(null, "", initialRoute);
        if (!isWindowsMode) {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      };

      if (isWindowsMode) {
        triggerGlobalAppFlip(initialRoute, undefined, commitCreateTab);
      } else {
        commitCreateTab();
      }
    },
    [channels, isWindowsMode, createDefaultWindowState, bringWindowToFront, triggerGlobalAppFlip],
  );

  const navigateInWindow = useCallback(
    (tabId: string, path: string, state?: any) => {
      const base = path.includes("?") ? path.split("?")[0] : path;
      const prevTab = tabsRef.current.find((t) => t.id === tabId);
      const isAppSwitch = Boolean(prevTab && getAppGroup(prevTab.route) !== getAppGroup(base));

      const commitNavigateInWindow = () => {
        let matchedChannel: Channel | undefined;
        if (path.includes("?")) {
          const params = new URLSearchParams(path.split("?")[1]);
          const chSlug = params.get("channel");
          if (chSlug) {
            matchedChannel = channels.find((c) => c.slug === chSlug);
            if (matchedChannel) setCurrentChannel(matchedChannel);
          }
        }
        const nextTitle = getRouteTitle(base, matchedChannel || currentChannel);
        const nextTabs = tabsRef.current.map((t) => {
          if (t.id !== tabId) return t;
          const prevHist = t.history && t.history.length > 0 ? t.history : [t.route];
          const nextHist = prevHist[prevHist.length - 1] === path ? prevHist : [...prevHist, path];
          return {
            ...t,
            route: path,
            title: nextTitle,
            routeState: state,
            history: nextHist,
            channelId: matchedChannel ? matchedChannel.id : t.channelId,
          };
        });
        setTabs(nextTabs);
        setActiveTabId(tabId);
        setCurrentRoute(base);
        setRouteState(state || null);
        window.history.pushState(null, "", path);
        setWindowStates((prevWs) => bringWindowToFront(prevWs, tabId, nextTabs, true));
      };

      if (isAppSwitch) {
        triggerGlobalAppFlip(path, state, commitNavigateInWindow);
      } else {
        commitNavigateInWindow();
      }
    },
    [channels, currentChannel, bringWindowToFront, triggerGlobalAppFlip],
  );

  const handleWindowGoBack = useCallback(
    (tabId: string) => {
      setTabs((prev) =>
        prev.map((t) => {
          if (t.id !== tabId || !t.history || t.history.length <= 1) return t;
          const nextHistory = t.history.slice(0, -1);
          const prevPath = nextHistory[nextHistory.length - 1];
          const base = prevPath.includes("?") ? prevPath.split("?")[0] : prevPath;
          let matchedChannel: Channel | undefined;
          if (prevPath.includes("?")) {
            const chSlug = new URLSearchParams(prevPath.split("?")[1]).get("channel");
            if (chSlug) matchedChannel = channels.find((c) => c.slug === chSlug);
          }
          if (matchedChannel) setCurrentChannel(matchedChannel);
          setCurrentRoute(base);
          window.history.pushState(null, "", prevPath);
          return {
            ...t,
            route: prevPath,
            title: getRouteTitle(base, matchedChannel),
            history: nextHistory,
            channelId: matchedChannel ? matchedChannel.id : t.channelId,
          };
        }),
      );
    },
    [channels],
  );

  const openOrFocusAppWindow = useCallback(
    (path: string, state?: any) => {
      let resolvedPath = path;
      let resolvedState = state;
      let base = resolvedPath.includes("?") ? resolvedPath.split("?")[0] : resolvedPath;
      const mappedAppId = getStartAppIdForRoute(base);
      if (
        mappedAppId &&
        base !== "/" &&
        !base.startsWith("/store") &&
        isAppUninstalled(mappedAppId)
      ) {
        const appMeta = START_APPS.find((a) => a.id === mappedAppId);
        const appLabel = appMeta?.label || "This app";
        setIsStartMenuOpen(false);
        showAppToast(`${appLabel} is not installed. Get it in Sodium Store.`, {
          appName: "Sodium Store",
        });
        resolvedPath = "/store";
        resolvedState = { appId: mappedAppId };
        base = "/store";
      }
      if (base === "/text-detector" || base.startsWith("/text-detector/")) {
        triggerGlobalAppFlip(resolvedPath, resolvedState, () => {
          setIsStartMenuOpen(false);
          setIsTextDetectorOpen(true);
        });
        return;
      }
      const targetGroup = getAppGroup(base);
      let matchedChannel: Channel | undefined;
      if (resolvedPath.includes("?")) {
        const chSlug = new URLSearchParams(resolvedPath.split("?")[1]).get("channel");
        if (chSlug) {
          matchedChannel = channels.find((c) => c.slug === chSlug);
          if (matchedChannel) setCurrentChannel(matchedChannel);
        }
      }

      const isSettingsUwpTarget = base === "/settings-uwp" || base.startsWith("/settings-uwp/");
      const launchMetroFullscreen =
        !isSettingsUwpTarget &&
        Boolean(
          resolvedState?.metroFullscreen ||
          (resolvedState?.fromStartScreen && getWin8PersonalizeState().appsOpenFullscreen),
        );
      const currentTabs = tabsRef.current;
      const defaultDeskId = virtualDesktopsRef.current[0]?.id || "desktop-1";
      const deskId = activeDesktopIdRef.current;
      const existingOnCurrentDesk = currentTabs.find(
        (t) => (t.desktopId || defaultDeskId) === deskId && getAppGroup(t.route) === targetGroup,
      );
      const existing =
        existingOnCurrentDesk || currentTabs.find((t) => getAppGroup(t.route) === targetGroup);
      if (existing) {
        const isExistingMinimized = Boolean(windowStatesRef.current[existing.id]?.isMinimized);
        const runExisting = () => {
          if (resolvedPath !== existing.route || resolvedState !== undefined) {
            navigateInWindow(existing.id, resolvedPath, resolvedState);
          } else {
            focusWindow(existing.id);
          }
          if (launchMetroFullscreen) {
            setWindowStates((prevWs) => {
              const cur = prevWs[existing.id];
              if (!cur) return prevWs;
              return {
                ...prevWs,
                [existing.id]: {
                  ...cur,
                  isMetroFullscreen: true,
                  isMaximized: true,
                  isMinimized: false,
                  snappedSide: null,
                },
              };
            });
          }
        };
        if (isExistingMinimized) {
          triggerGlobalAppFlip(resolvedPath, resolvedState, runExisting);
        } else {
          runExisting();
        }
        return;
      }

      triggerGlobalAppFlip(resolvedPath, resolvedState, () => {
        const latestTabs = tabsRef.current;
        const newId = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const newTab: AppTab = {
          id: newId,
          title: getRouteTitle(base, matchedChannel || currentChannel),
          route: resolvedPath,
          routeState: resolvedState,
          history: [resolvedPath],
          channelId: matchedChannel?.id,
          desktopId: activeDesktopIdRef.current,
        };
        const nextTabs = [...latestTabs, newTab];
        setTabs(nextTabs);
        setWindowStates((prevWs) => {
          let ws = createDefaultWindowState(latestTabs.length, 40, base);
          if (launchMetroFullscreen) {
            ws = {
              ...ws,
              isMetroFullscreen: true,
              isMaximized: true,
              isMinimized: false,
              snappedSide: null,
            };
          }
          return bringWindowToFront({ ...prevWs, [newId]: ws }, newId, nextTabs, true);
        });
        setActiveTabId(newId);
        setCurrentRoute(base);
        setRouteState(resolvedState || null);
        window.history.pushState(null, "", resolvedPath);
      });
    },
    [
      channels,
      currentChannel,
      navigateInWindow,
      focusWindow,
      createDefaultWindowState,
      bringWindowToFront,
      triggerGlobalAppFlip,
    ],
  );

  useEffect(() => {
    const handleOpenTextDetector = () => {
      setIsStartMenuOpen(false);
      if (isAppUninstalled("app-text-detector")) {
        showAppToast("Screensight is not installed. Get it in Sodium Store.", {
          appName: "Sodium Store",
        });
        openOrFocusAppWindow("/store", { appId: "app-text-detector" });
        return;
      }
      triggerGlobalAppFlip("/text-detector", undefined, () => {
        setIsTextDetectorOpen(true);
      });
    };
    window.addEventListener("sodium:open-text-detector", handleOpenTextDetector);
    return () => {
      window.removeEventListener("sodium:open-text-detector", handleOpenTextDetector);
    };
  }, [openOrFocusAppWindow, triggerGlobalAppFlip]);

  // Opens another window of an app even when one is already open (like Windows).
  // Single-instance apps (Settings) focus their existing window instead.
  const openNewAppWindow = useCallback(
    (path: string, state?: any) => {
      const base = path.includes("?") ? path.split("?")[0] : path;
      const mappedAppId = getStartAppIdForRoute(base);
      if (
        mappedAppId &&
        base !== "/" &&
        !base.startsWith("/store") &&
        isAppUninstalled(mappedAppId)
      ) {
        const appMeta = START_APPS.find((a) => a.id === mappedAppId);
        const appLabel = appMeta?.label || "This app";
        setIsStartMenuOpen(false);
        showAppToast(`${appLabel} is not installed. Get it in Sodium Store.`, {
          appName: "Sodium Store",
        });
        openOrFocusAppWindow("/store", { appId: mappedAppId });
        return;
      }
      if (base === "/text-detector" || base.startsWith("/text-detector/")) {
        triggerGlobalAppFlip(path, state, () => {
          setIsStartMenuOpen(false);
          setIsTextDetectorOpen(true);
        });
        return;
      }
      if (isSingleInstanceApp(path)) {
        openOrFocusAppWindow(path, state);
        return;
      }
      const isSettingsUwpTarget = base === "/settings-uwp" || base.startsWith("/settings-uwp/");
      const launchMetroFullscreen =
        !isSettingsUwpTarget &&
        Boolean(
          state?.metroFullscreen ||
          (state?.fromStartScreen && getWin8PersonalizeState().appsOpenFullscreen),
        );
      triggerGlobalAppFlip(path, state, () => {
        let matchedChannel: Channel | undefined;
        if (path.includes("?")) {
          const chSlug = new URLSearchParams(path.split("?")[1]).get("channel");
          if (chSlug) {
            matchedChannel = channels.find((c) => c.slug === chSlug);
            if (matchedChannel) setCurrentChannel(matchedChannel);
          }
        }
        const currentTabs = tabsRef.current;
        const defaultDeskId = virtualDesktopsRef.current[0]?.id || "desktop-1";
        const deskId = activeDesktopIdRef.current;
        const group = getAppGroup(base);
        const newId = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const newTab: AppTab = {
          id: newId,
          title: getRouteTitle(base, matchedChannel || currentChannel),
          route: path,
          routeState: state,
          history: [path],
          channelId: matchedChannel?.id,
          desktopId: deskId,
        };
        const nextTabs = [...currentTabs, newTab];
        setTabs(nextTabs);
        setWindowStates((prevWs) => {
          let ws = createDefaultWindowState(currentTabs.length, 40, base);
          if (launchMetroFullscreen) {
            ws = {
              ...ws,
              isMetroFullscreen: true,
              isMaximized: true,
              isMinimized: false,
              snappedSide: null,
            };
          }
          if (!ws.isMaximized) {
            // Cascade from the front-most window of the same app on current desktop.
            const sameApp = currentTabs
              .filter(
                (t) =>
                  (t.desktopId || defaultDeskId) === deskId &&
                  getAppGroup(t.route) === group &&
                  prevWs[t.id],
              )
              .map((t) => prevWs[t.id])
              .filter((w) => !w.isMaximized)
              .sort((a, b) => (b.zIndex || 0) - (a.zIndex || 0));
            if (sameApp.length > 0) {
              const vw = window.innerWidth;
              const vh = window.innerHeight;
              const pos = cascadeFrom(sameApp[0], ws, {
                minX: taskbarLocation === "left" ? taskbarThickness : 0,
                minY: taskbarLocation === "top" ? taskbarThickness : 0,
                maxX: vw - (taskbarLocation === "right" ? taskbarThickness : 0),
                maxY: vh - (taskbarLocation === "bottom" ? taskbarThickness : 0),
              });
              ws = { ...ws, ...pos };
            }
          }
          return bringWindowToFront({ ...prevWs, [newId]: ws }, newId, nextTabs, true);
        });
        setActiveTabId(newId);
        setCurrentRoute(base);
        setRouteState(state || null);
        window.history.pushState(null, "", path);
      });
    },
    [
      channels,
      currentChannel,
      openOrFocusAppWindow,
      createDefaultWindowState,
      bringWindowToFront,
      taskbarLocation,
      taskbarThickness,
      triggerGlobalAppFlip,
    ],
  );

  const handleCloseTab = useCallback(
    (tabId: string) => {
      const prev = tabsRef.current;
      const closingTab = prev.find((t) => t.id === tabId);
      const defaultDeskId = virtualDesktopsRef.current[0]?.id || "desktop-1";
      const closedDeskId = closingTab?.desktopId || defaultDeskId;

      if (prev.length <= 1) {
        if (isWindowsMode) {
          setTabs([]);
          setActiveTabId("");
          setWindowStates((prevWs) => {
            const nextWs = { ...prevWs };
            delete nextWs[tabId];
            return nextWs;
          });
          return;
        }
        // Reset single tab to Home
        setTabs([{ id: prev[0]?.id || "tab-1", title: "Home", route: "/", history: ["/"] }]);
        setCurrentRoute("/");
        setRouteState(null);
        window.history.pushState(null, "", "/");
        return;
      }
      const remaining = prev.filter((t) => t.id !== tabId);
      setTabs(remaining);
      setWindowStates((prevWs) => {
        const nextWs = { ...prevWs };
        delete nextWs[tabId];
        return nextWs;
      });
      if (activeTabId === tabId) {
        const sameDeskRemaining = remaining.filter(
          (t) => (t.desktopId || defaultDeskId) === closedDeskId,
        );
        if (sameDeskRemaining.length === 0) {
          setActiveTabId("");
          return;
        }
        const nextTab = sameDeskRemaining[sameDeskRemaining.length - 1];
        setActiveTabId(nextTab.id);
        const base = nextTab.route.includes("?") ? nextTab.route.split("?")[0] : nextTab.route;
        setCurrentRoute(base);
        setRouteState(nextTab.routeState || null);
        if (nextTab.channelId) {
          const ch = channels.find((c) => c.id === nextTab.channelId);
          if (ch) setCurrentChannel(ch);
        }
        window.history.pushState(null, "", nextTab.route);
      }
    },
    [activeTabId, channels, isWindowsMode],
  );

  const handleCloseAllWindows = useCallback(() => {
    const defaultDeskId = virtualDesktopsRef.current[0]?.id || "desktop-1";
    const deskId = activeDesktopIdRef.current;
    const prev = tabsRef.current;
    const remaining = prev.filter((t) => (t.desktopId || defaultDeskId) !== deskId);
    const removedIds = new Set(
      prev.filter((t) => (t.desktopId || defaultDeskId) === deskId).map((t) => t.id),
    );
    setTabs(remaining);
    setActiveTabId("");
    setWindowStates((prevWs) => {
      const nextWs: Record<string, AppWindowState> = {};
      (Object.entries(prevWs) as [string, AppWindowState][]).forEach(([id, ws]) => {
        if (!removedIds.has(id)) nextWs[id] = ws;
      });
      return nextWs;
    });
  }, []);

  const handleSwitchDesktop = useCallback(
    (desktopId: string) => {
      setActiveDesktopId(desktopId);
      const currentTabs = tabsRef.current;
      const defaultDeskId = virtualDesktopsRef.current[0]?.id || "desktop-1";
      const deskTabs = currentTabs.filter((t) => (t.desktopId || defaultDeskId) === desktopId);
      if (deskTabs.length === 0) {
        setActiveTabId("");
        return;
      }
      const sorted = [...deskTabs].sort(
        (a, b) => (windowStates[b.id]?.zIndex ?? 0) - (windowStates[a.id]?.zIndex ?? 0),
      );
      const topTab = sorted.find((t) => !windowStates[t.id]?.isMinimized) || sorted[0];
      if (topTab) {
        setActiveTabId(topTab.id);
        const base = topTab.route.includes("?") ? topTab.route.split("?")[0] : topTab.route;
        setCurrentRoute(base);
        setRouteState(topTab.routeState || null);
        if (topTab.channelId) {
          const ch = channels.find((c) => c.id === topTab.channelId);
          if (ch) setCurrentChannel(ch);
        }
        window.history.pushState(null, "", topTab.route);
      }
    },
    [channels, windowStates],
  );

  const handleCreateDesktop = useCallback((): string => {
    const current = virtualDesktopsRef.current;
    const usedNums = new Set(
      current
        .map((d) => {
          const m = /^Desktop\s+(\d+)$/i.exec(d.name.trim());
          return m ? Number(m[1]) : 0;
        })
        .filter((n) => n > 0),
    );
    let num = 1;
    while (usedNums.has(num)) num += 1;
    const newId = `desktop-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const nextDesktop: VirtualDesktop = { id: newId, name: `Desktop ${num}` };
    setVirtualDesktops([...current, nextDesktop]);
    return newId;
  }, []);

  const handleCloseDesktop = useCallback((desktopId: string) => {
    const current = virtualDesktopsRef.current;
    if (current.length <= 1) return;
    const idx = current.findIndex((d) => d.id === desktopId);
    if (idx === -1) return;
    const remaining = current.filter((d) => d.id !== desktopId);
    const fallbackTarget = remaining[Math.max(0, idx - 1)] || remaining[0];
    setVirtualDesktops(remaining);
    // Move windows from closed desktop to fallback desktop (Windows 11 behavior)
    setTabs((prev) =>
      prev.map((t) =>
        (t.desktopId || current[0]?.id || "desktop-1") === desktopId
          ? { ...t, desktopId: fallbackTarget.id }
          : t,
      ),
    );
    if (activeDesktopIdRef.current === desktopId) {
      setActiveDesktopId(fallbackTarget.id);
    }
  }, []);

  const handleRenameDesktop = useCallback((desktopId: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setVirtualDesktops((prev) =>
      prev.map((d) => (d.id === desktopId ? { ...d, name: trimmed } : d)),
    );
  }, []);

  const handleMoveWindowToDesktop = useCallback(
    (tabId: string, targetDesktopId: string) => {
      const currentTabs = tabsRef.current;
      const defaultDeskId = virtualDesktopsRef.current[0]?.id || "desktop-1";
      const movingTab = currentTabs.find((t) => t.id === tabId);
      if (!movingTab || (movingTab.desktopId || defaultDeskId) === targetDesktopId) return;

      const updatedTabs = currentTabs.map((t) =>
        t.id === tabId ? { ...t, desktopId: targetDesktopId } : t,
      );
      setTabs(updatedTabs);

      if (activeTabId === tabId) {
        const remainingOnCurrent = updatedTabs.filter(
          (t) => (t.desktopId || defaultDeskId) === activeDesktopIdRef.current,
        );
        setActiveTabId(remainingOnCurrent[remainingOnCurrent.length - 1]?.id || "");
      }
    },
    [activeTabId],
  );

  const handleDuplicateTab = useCallback(
    (tabId: string) => {
      const prev = tabsRef.current;
      const sourceTab = prev.find((t) => t.id === tabId);
      if (!sourceTab) return;
      const newId = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const newTab: AppTab = {
        ...sourceTab,
        id: newId,
        history: sourceTab.history ? [...sourceTab.history] : [sourceTab.route],
        desktopId: sourceTab.desktopId || activeDesktopIdRef.current,
      };
      const idx = prev.findIndex((t) => t.id === tabId);
      const next = [...prev];
      next.splice(idx + 1, 0, newTab);
      setTabs(next);
      if (isWindowsMode) {
        setWindowStates((prevWs) => {
          const ws = createDefaultWindowState(next.length, 40);
          return bringWindowToFront({ ...prevWs, [newId]: ws }, newId, next, true);
        });
      }
      setActiveTabId(newId);
    },
    [isWindowsMode, createDefaultWindowState, bringWindowToFront],
  );

  const handleCloseOtherTabs = useCallback((tabId: string) => {
    setTabs((prev) => {
      const target = prev.find((t) => t.id === tabId);
      return target ? [target] : prev;
    });
    setActiveTabId(tabId);
  }, []);

  // Keyboard shortcuts for Tabbed Sparkle & Windows Mode (Ctrl+T, Ctrl+W, Ctrl+Tab)
  useEffect(() => {
    if (!settings.tabbedSparkle && !settings.windowsMode) return;
    const handleTabKeys = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isInput =
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);

      // Ctrl+T or Cmd+T: New tab
      if ((e.ctrlKey || e.metaKey) && (e.key === "t" || e.key === "T") && !e.shiftKey) {
        e.preventDefault();
        handleCreateTab("/");
      }
      // Ctrl+W or Cmd+W: Close current tab (only when not typing in text field)
      if ((e.ctrlKey || e.metaKey) && (e.key === "w" || e.key === "W") && !e.shiftKey && !isInput) {
        e.preventDefault();
        handleCloseTab(activeTabId);
      }
      // Ctrl+Tab: Switch tab
      if ((e.ctrlKey || e.metaKey) && e.key === "Tab") {
        e.preventDefault();
        const currentIndex = tabs.findIndex((t) => t.id === activeTabId);
        if (currentIndex !== -1) {
          const nextIndex = e.shiftKey
            ? (currentIndex - 1 + tabs.length) % tabs.length
            : (currentIndex + 1) % tabs.length;
          handleSelectTab(tabs[nextIndex].id);
        }
      }
    };
    window.addEventListener("keydown", handleTabKeys);
    return () => window.removeEventListener("keydown", handleTabKeys);
  }, [
    settings.tabbedSparkle,
    settings.windowsMode,
    activeTabId,
    tabs,
    handleCreateTab,
    handleCloseTab,
    handleSelectTab,
  ]);

  // Navigation handler
  const navigate = useCallback(
    (path: string, state?: any) => {
      const base = path.includes("?") ? path.split("?")[0] : path;
      if (base === "/text-detector" || base.startsWith("/text-detector/")) {
        setIsStartMenuOpen(false);
        setIsTextDetectorOpen(true);
        return;
      }
      if (isWindowsMode) {
        openOrFocusAppWindow(path, state);
        return;
      }
      // If "Open Settings in new tab" is enabled, navigate to settings creates/switches to settings in another tab
      const isSettingsTarget =
        path === "/settings" ||
        path.startsWith("/settings?") ||
        path.startsWith("/settings#") ||
        path.startsWith("/settings/");
      if (settings.openSettingsInNewTab && isSettingsTarget) {
        if (
          currentRoute === "/settings" ||
          currentRoute.startsWith("/settings?") ||
          currentRoute.startsWith("/settings#") ||
          currentRoute.startsWith("/settings/")
        ) {
          // Already active on settings
          return;
        }
        if (!settings.tabbedSparkle) {
          updateSetting("tabbedSparkle", true);
        }
        const existingSettingsTab = tabs.find(
          (t) =>
            t.route === "/settings" ||
            t.route.startsWith("/settings?") ||
            t.route.startsWith("/settings#") ||
            t.route.startsWith("/settings/"),
        );
        if (existingSettingsTab) {
          handleSelectTab(existingSettingsTab.id);
        } else {
          handleCreateTab(path);
        }
        return;
      }

      // If currently on settings and there are unsaved changes, prompt before leaving
      if (currentRoute === "/settings" && hasChanges) {
        const isStillSettings =
          path === "/settings" || path.startsWith("/settings?") || path.startsWith("/settings#");
        if (!isStillSettings) {
          setPendingNavigation({ path, state });
          setIsUnsavedSettingsModalOpen(true);
          return;
        }
      }

      // If currently editing a note with unsaved edits and attempting to switch to another tab/route, prompt before leaving
      if (unsavedNoteState?.isDirty && path !== currentRoute) {
        setPendingNavigation({ path, state });
        setIsUnsavedNoteModalOpen(true);
        return;
      }

      executeNavigation(path, state);
    },
    [
      isWindowsMode,
      openOrFocusAppWindow,
      currentRoute,
      hasChanges,
      unsavedNoteState,
      executeNavigation,
      settings.openSettingsInNewTab,
      settings.tabbedSparkle,
      tabs,
      handleSelectTab,
      handleCreateTab,
      updateSetting,
    ],
  );

  useEffect(() => {
    const handleOpenSodver = () => {
      setIsStartMenuOpen(false);
      navigate("/sodver");
    };
    window.addEventListener("vplay:open-sodver", handleOpenSodver);
    return () => window.removeEventListener("vplay:open-sodver", handleOpenSodver);
  }, [navigate]);

  const handleSaveAndNavigate = () => {
    applyDraftSettings();
    setIsUnsavedSettingsModalOpen(false);
    if (pendingNavigation) {
      executeNavigation(pendingNavigation.path, pendingNavigation.state);
      setPendingNavigation(null);
    }
  };

  const handleDiscardAndNavigate = () => {
    discardDraftSettings();
    setIsUnsavedSettingsModalOpen(false);
    if (pendingNavigation) {
      executeNavigation(pendingNavigation.path, pendingNavigation.state);
      setPendingNavigation(null);
    }
  };

  const handleCancelNavigate = () => {
    setIsUnsavedSettingsModalOpen(false);
    setPendingNavigation(null);
  };

  const handleSaveNoteAndNavigate = () => {
    if (unsavedNoteState) {
      unsavedNoteState.save();
    }
    setIsUnsavedNoteModalOpen(false);
    if (pendingNavigation) {
      executeNavigation(pendingNavigation.path, pendingNavigation.state);
      setPendingNavigation(null);
    }
  };

  const handleDiscardNoteAndNavigate = () => {
    if (unsavedNoteState) {
      unsavedNoteState.discard();
    }
    setIsUnsavedNoteModalOpen(false);
    if (pendingNavigation) {
      executeNavigation(pendingNavigation.path, pendingNavigation.state);
      setPendingNavigation(null);
    }
  };

  const handleCancelNoteNavigate = () => {
    setIsUnsavedNoteModalOpen(false);
    setPendingNavigation(null);
  };

  // Open search handler - opens search UI menu (Spotlight search modal / TopBar search)
  const handleOpenSearch = useCallback(() => {
    setIsSpotlightOpen(true);
    window.dispatchEvent(new CustomEvent("vplay:focus-topbar-search"));
  }, []);

  // Global search shortcut: Ctrl+K / Cmd+K vẫn mở page spotlight search (/search)
  // Global '/' shortcut opens Direct Command flyout when not typing in an input
  useEffect(() => {
    const handleGlobalKeys = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        navigate("/search");
        return;
      }
      if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.isComposing) {
        const target = e.target as HTMLElement | null;
        if (target) {
          const tag = target.tagName;
          if (
            tag === "INPUT" ||
            tag === "TEXTAREA" ||
            tag === "SELECT" ||
            target.isContentEditable ||
            target.closest("[data-keybind-recording='true']") ||
            target.closest("[contenteditable='true']")
          ) {
            return;
          }
        }
        e.preventDefault();
        setIsStartMenuOpen(false);
        setIsSpotlightOpen(false);
        setIsDirectCommandOpen(true);
      }
    };
    const handleLegacyLaunchEvent = (ev: Event) => {
      const route = (ev as CustomEvent<{ route?: string }>).detail?.route;
      if (typeof route === "string" && route.startsWith("/")) {
        navigate(route);
      }
    };
    window.addEventListener("keydown", handleGlobalKeys);
    window.addEventListener("vplay:launch-legacy-route", handleLegacyLaunchEvent);
    return () => {
      window.removeEventListener("keydown", handleGlobalKeys);
      window.removeEventListener("vplay:launch-legacy-route", handleLegacyLaunchEvent);
    };
  }, [navigate]);

  // Global Customizable Keybinds (Alt+1: Home, Alt+2: Search box mới, Alt+3: Tools menu, Alt+4: Settings, Alt+5: Recent Channel)
  useKeyboardShortcuts({
    onHome: useCallback(() => {
      navigate("/");
    }, [navigate]),
    onSearch: useCallback(() => {
      window.dispatchEvent(new CustomEvent("vplay:focus-topbar-search"));
    }, []),
    onTools: useCallback(() => {
      window.dispatchEvent(new CustomEvent("vone:toggle-tools"));
      window.dispatchEvent(new CustomEvent("vplay:toggle-tools"));
    }, []),
    onSettings: useCallback(() => {
      navigate(getEffectiveDefaultSettingsRoute(Boolean(settings.settingsImmersive)));
    }, [navigate, settings.settingsImmersive]),
    onRecentChannel: useCallback(() => {
      let targetChannel = currentChannel;
      try {
        const savedId = localStorage.getItem("vplay_recent_channel_id");
        if (savedId) {
          const found = channels.find((c) => c.id === savedId);
          if (found) targetChannel = found;
        }
      } catch {}
      if (targetChannel) {
        setCurrentChannel(targetChannel);
        navigate(`/live-tv?channel=${targetChannel.slug}`);
      }
    }, [currentChannel, channels, navigate]),
  });

  // Handle browser back / forward navigation
  useEffect(() => {
    const handlePopState = () => {
      if (currentRoute === "/settings" && hasChanges) {
        window.history.pushState(null, "", "/settings");
        setPendingNavigation({ path: window.location.pathname });
        setIsUnsavedSettingsModalOpen(true);
        return;
      }
      if (unsavedNoteState?.isDirty) {
        window.history.pushState(null, "", currentRoute);
        setPendingNavigation({ path: window.location.pathname });
        setIsUnsavedNoteModalOpen(true);
        return;
      }
      const path = window.location.pathname;
      const isTabSwitch = path !== currentRoute;
      const params = new URLSearchParams(window.location.search);
      const chSlug = params.get("channel");
      if (chSlug) {
        const matched = channels.find((c) => c.slug === chSlug);
        if (matched) setCurrentChannel(matched);
      }
      setCurrentRoute(path);
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [channels, currentRoute, hasChanges, unsavedNoteState, triggerUnsavedTooltip]);

  // Handle page reload / unload when settings or note edits are unsaved
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if ((currentRoute === "/settings" && hasChanges) || unsavedNoteState?.isDirty) {
        e.preventDefault();
        e.returnValue = "";
        return "";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [currentRoute, hasChanges, unsavedNoteState]);

  // Handle playing a custom single channel
  const handlePlayCustomChannel = (newChannel: Channel) => {
    setChannels((prev) => {
      const exists = prev.some((c) => c.id === newChannel.id);
      if (exists) return prev;
      const updated = [newChannel, ...prev];
      return updated;
    });
    setCurrentChannel(newChannel);
    navigate(`/live-tv?channel=${newChannel.slug}`);
  };

  // Handle adding a custom channel from Add Custom channel modal
  const handleAddCustomChannel = useCallback(
    (newChannel: Channel) => {
      setChannels((prev) => {
        const exists = prev.some((c) => c.id === newChannel.id);
        if (exists) return prev;
        return [newChannel, ...prev];
      });
      try {
        const saved = localStorage.getItem("waves_custom_channels");
        const existing: Channel[] = saved ? JSON.parse(saved) : [];
        const updated = [newChannel, ...existing.filter((c) => c.id !== newChannel.id)];
        localStorage.setItem("waves_custom_channels", JSON.stringify(updated));
      } catch {}
      setCurrentChannel(newChannel);
      navigate(`/live-tv?channel=${newChannel.slug}`);
    },
    [navigate],
  );

  // Handle importing a list of M3U channels
  const handleImportPlaylist = (importedList: Channel[]) => {
    setChannels((prev) => {
      const updated = [...importedList, ...prev];
      try {
        localStorage.setItem("waves_custom_channels", JSON.stringify(importedList));
      } catch {}
      return updated;
    });
    if (importedList.length > 0) {
      setCurrentChannel(importedList[0]);
      navigate(`/live-tv?channel=${importedList[0].slug}`);
    }
  };

  const handleOpenOfficeTool = useCallback(
    (tool: string) => {
      if (tool === "notes" || tool === "write" || tool === "present" || tool === "table") {
        navigate("/notes");
      } else {
        navigate(`/${tool}`);
      }
    },
    [navigate],
  );

  const handleRouteSearchChange = useCallback((route: string, query: string) => {
    setTabSearchQueries((prev) => ({
      ...prev,
      [route]: query,
    }));
  }, []);

  const handleLaunchNewAppWindow = useCallback(
    (r: string, st?: any) => openNewAppWindow(r, st),
    [openNewAppWindow],
  );
  const handleLaunchOrFocusAppWindow = useCallback(
    (r: string, st?: any) => openOrFocusAppWindow(r, st),
    [openOrFocusAppWindow],
  );
  const handleClearDesktopMenus = useCallback(() => {
    setIsStartMenuOpen(false);
    setDesktopContextMenu(null);
  }, []);
  const handleCloseStartMenu = useCallback(() => setIsStartMenuOpen(false), []);
  const handleToggleStartMenu = useCallback(() => {
    setIsDirectCommandOpen(false);
    setIsStartMenuOpen((prev) => !prev);
  }, []);
  const handleCloseDirectCommand = useCallback(() => setIsDirectCommandOpen(false), []);
  const handleToggleDirectCommand = useCallback(() => {
    setIsStartMenuOpen(false);
    setIsDirectCommandOpen((prev) => !prev);
  }, []);
  const handleLockScreen = useCallback(() => {
    setIsStartMenuOpen(false);
    setIsLockScreenOpen(true);
  }, []);
  const handleOpenDirectCommandFromStart = useCallback(() => {
    setIsStartMenuOpen(false);
    setIsDirectCommandOpen(true);
  }, []);
  const handleCreateDefaultTab = useCallback(
    (r?: string) => handleCreateTab(r || "/"),
    [handleCreateTab],
  );
  const handleLaunchNewTabRoute = useCallback(
    (r: string) => openNewAppWindow(r),
    [openNewAppWindow],
  );
  const handleNavigateNotes = useCallback(() => navigate("/notes"), [navigate]);

  // Render Page Content based on route (memoized so per-window slots keep stable renders)
  const renderWindowContent = useCallback(
    ({
      activeRoute,
      activeState,
      activeNav,
      activeChannel,
      activeSearchQuery,
      onActiveSearchChange,
      onCloseWindow,
    }: {
      activeRoute: string;
      activeState: any;
      activeNav: (path: string, state?: any) => void;
      activeChannel: Channel;
      activeSearchQuery: string;
      onActiveSearchChange: (query: string) => void;
      onCloseWindow?: () => void;
    }) => {
      if (activeRoute.startsWith("/draws/")) return <Draws navigate={activeNav} />;
      if (activeRoute.startsWith("/notes/")) {
        return (
          <NotesApp
            navigate={activeNav}
            onEnterEditor={() => setIsSidebarCollapsed(true)}
            onRegisterUnsavedNote={setUnsavedNoteState}
          />
        );
      }
      if (activeRoute === "/pc-settings" || activeRoute.startsWith("/pc-settings/")) {
        const subCat = activeRoute.startsWith("/pc-settings/")
          ? activeRoute.replace("/pc-settings/", "").split(/[/?#]/)[0]
          : undefined;
        return (
          <PcSettings
            navigate={activeNav}
            routeState={activeState}
            searchQuery={activeSearchQuery}
            onSearchChange={onActiveSearchChange}
            initialCategory={
              (activeState as { initialCategory?: any } | null)?.initialCategory ||
              (subCat as any) ||
              undefined
            }
          />
        );
      }

      // Route matching for news detail: /news/:slug
      if (activeRoute.startsWith("/news/")) {
        const slug = activeRoute.replace("/news/", "");
        return <Article slug={slug} navigate={activeNav} fontSize={articleFontSize} />;
      }

      switch (activeRoute) {
        case "/":
        case "/home":
        case "/home-preview":
          return (
            <HomePreview
              channels={channels}
              onSelectChannel={setCurrentChannel}
              navigate={activeNav}
              routeState={activeState}
              searchQuery={activeSearchQuery}
              onSearchChange={onActiveSearchChange}
              onClose={onCloseWindow || (() => activeNav("/live-tv"))}
            />
          );

        case "/live-tv-win32":
          return (
            <WatchWin32
              currentChannel={activeChannel}
              onSelectChannel={setCurrentChannel}
              channels={channels}
              onOpenCustomStreamModal={() => setIsCustomStreamModalOpen(true)}
              navigate={activeNav}
            />
          );

        case "/live-tv":
        case "/watch-preview":
          return (
            <LiveTV
              currentChannel={activeChannel}
              onSelectChannel={(ch) => {
                setCurrentChannel(ch);
              }}
              channels={channels}
              onOpenCustomStreamModal={() => setIsCustomStreamModalOpen(true)}
              searchQuery={activeSearchQuery}
              onSearchChange={onActiveSearchChange}
              navigate={activeNav}
              onUpdateChannel={handleUpdateChannel}
              onRemoveChannel={handleRemoveChannel}
              onAddChannel={handleAddCustomChannel}
              routeState={activeState}
            />
          );

        case "/test":
          return (
            <TestChannels
              currentChannel={activeChannel}
              onSelectChannel={setCurrentChannel}
              channels={channels}
              onOpenCustomStreamModal={() => setIsCustomStreamModalOpen(true)}
              searchQuery={activeSearchQuery}
              onSearchChange={onActiveSearchChange}
              navigate={activeNav}
              routeState={activeState}
            />
          );

        case "/news":
        case "/updates":
          return (
            <News
              navigate={activeNav}
              searchQuery={activeSearchQuery}
              onSearchChange={onActiveSearchChange}
              onOpenUpdate={() => setIsUpdating(true)}
              routeState={activeState}
            />
          );

        case "/channels":
          return (
            <Channels
              channels={channels}
              onSelectChannel={setCurrentChannel}
              navigate={activeNav}
              onOpenCustomStreamModal={() => setIsCustomStreamModalOpen(true)}
              searchQuery={activeSearchQuery}
              onSearchChange={onActiveSearchChange}
              routeState={activeState}
            />
          );

        case "/favorites":
          return (
            <Favorites
              channels={channels}
              onSelectChannel={setCurrentChannel}
              navigate={activeNav}
              searchQuery={activeSearchQuery}
              onSearchChange={onActiveSearchChange}
              routeState={activeState}
            />
          );

        case "/about":
          return <About navigate={activeNav} routeState={activeState} />;

        case "/auth":
          return <Auth navigate={activeNav} />;

        case "/reset-password":
          return <ResetPassword navigate={activeNav} />;

        case "/feedback-win32":
          return <FeedbackWin32 navigate={activeNav} />;

        case "/feedback":
          return <Feedback navigate={activeNav} routeState={activeState} />;

        case "/win32":
          return <Win32Gallery navigate={activeNav} />;

        case "/winui-3":
          return <WinUI3 navigate={activeNav} routeState={activeState} />;

        case "/settings": {
          const subCat = activeRoute.startsWith("/settings/")
            ? activeRoute.replace("/settings/", "").split(/[/?#]/)[0]
            : undefined;
          return (
            <PcSettings
              navigate={activeNav}
              routeState={activeState}
              searchQuery={activeSearchQuery}
              onSearchChange={onActiveSearchChange}
              onRestartOobe={handleRestartOobe}
              initialCategory={
                (activeState as { initialCategory?: any } | null)?.initialCategory ||
                (subCat as any) ||
                undefined
              }
            />
          );
        }

        case "/search":
          return (
            <ImmersiveSearch
              navigate={activeNav}
              onLaunchNewWindow={handleLaunchNewTabRoute}
              onSelectChannel={setCurrentChannel}
              routeState={activeState}
              onClose={() => {
                const target =
                  previousRouteRef.current && previousRouteRef.current !== "/search"
                    ? previousRouteRef.current
                    : "/";
                activeNav(target);
              }}
            />
          );

        case "/notes":
        case "/write":
        case "/present":
        case "/table":
          return (
            <NotesApp
              navigate={activeNav}
              onEnterEditor={() => setIsSidebarCollapsed(true)}
              onRegisterUnsavedNote={setUnsavedNoteState}
            />
          );

        case "/photos":
          return (
            <Photos navigate={activeNav} searchQuery={activeSearchQuery} routeState={activeState} />
          );

        case "/gallery":
          return (
            <Gallery
              navigate={activeNav}
              searchQuery={activeSearchQuery}
              routeState={activeState}
            />
          );

        case "/draws":
          return <Draws navigate={activeNav} />;

        case "/screenbug":
        case "/screenbox":
        case "/vlc":
          return <VLC navigate={activeNav} routeState={activeState} />;

        case "/camera":
          return <Camera navigate={activeNav} />;

        case "/craftmine":
          return <Craftmine />;

        case "/photopea":
          return <Photopea />;

        case "/what-beats-rock":
          return (
            <EmbeddedWebApp
              title="What Beats Rock"
              url="https://www.whatbeatsrock.com/"
              domainLabel="whatbeatsrock.com"
              badge="Web Game"
              accentColor="#d97706"
              iconUrl="https://www.whatbeatsrock.com/icon.ico"
              fallbackIconUrl="https://www.google.com/s2/favicons?domain=www.whatbeatsrock.com&sz=128"
            />
          );

        case "/yt-quicksaves":
          return (
            <EmbeddedWebApp
              title="YTQuickSaves"
              url="https://app.ytsave.to/en3/"
              domainLabel="app.ytsave.to"
              badge="Downloader"
              accentColor="#dc2626"
              iconUrl="https://app.ytsave.to/favicon.ico"
              fallbackIconUrl="https://www.google.com/s2/favicons?domain=app.ytsave.to&sz=128"
            />
          );

        case "/infinite-crafts":
          return (
            <EmbeddedWebApp
              title="Infinite Crafts"
              url="https://neal.fun/infinite-craft/"
              domainLabel="neal.fun/infinite-craft"
              badge="Game"
              accentColor="#059669"
              iconUrl="https://neal.fun/favicons/infinite-craft.png"
              fallbackIconUrl="https://www.google.com/s2/favicons?domain=neal.fun&sz=128"
            />
          );

        case "/design-next-iphone":
          return (
            <EmbeddedWebApp
              title="Design the next iPhone"
              url="https://neal.fun/design-the-next-iphone/"
              domainLabel="neal.fun/design-the-next-iphone"
              badge="Interactive"
              accentColor="#334155"
              iconUrl="https://neal.fun/favicons/design-the-next-iphone.png"
              fallbackIconUrl="https://www.google.com/s2/favicons?domain=neal.fun&sz=128"
            />
          );

        case "/sandbox":
          return <SandboxVm />;

        case "/spotify":
          return (
            <EmbeddedWebApp
              title="Spotify"
              url="https://open.spotify.com/"
              domainLabel="open.spotify.com"
              badge="Music"
              accentColor="#16a34a"
              iconUrl="https://open.spotifycdn.com/cdn/images/favicon32.b64ecc03.png"
              fallbackIconUrl="https://www.google.com/s2/favicons?domain=open.spotify.com&sz=128"
            />
          );

        case "/eaglercraft":
          return (
            <EmbeddedWebApp
              title="Eaglercraft"
              url="https://eaglercraft.com/"
              domainLabel="eaglercraft.com"
              badge="Voxel Game"
              accentColor="#15803d"
              iconUrl="https://eaglercraft.com/favicon.ico"
              fallbackIconUrl="https://www.google.com/s2/favicons?domain=eaglercraft.com&sz=128"
            />
          );

        case "/google-workspace":
          return (
            <EmbeddedWebApp
              title="Google Workspace"
              url="https://workspace.google.com/"
              domainLabel="workspace.google.com"
              badge="Productivity"
              accentColor="#2563eb"
              iconUrl="https://www.gstatic.com/images/branding/googleg_gradient/1x/googleg_gradient_standard_20dp.png"
              fallbackIconUrl="https://www.google.com/s2/favicons?domain=workspace.google.com&sz=128"
            />
          );

        case "/notepad-win32":
          return <SlateboardWin32 navigate={activeNav} />;

        case "/notepad":
          return <Notepad navigate={activeNav} routeState={activeState} />;

        case "/html-writer":
          return <HtmlWriter navigate={activeNav} routeState={activeState} />;

        case "/pc-settings": {
          const subCat = activeRoute.startsWith("/pc-settings/")
            ? activeRoute.replace("/pc-settings/", "").split(/[/?#]/)[0]
            : undefined;
          return (
            <PcSettings
              navigate={activeNav}
              routeState={activeState}
              searchQuery={activeSearchQuery}
              onSearchChange={onActiveSearchChange}
              onRestartOobe={handleRestartOobe}
              initialCategory={
                (activeState as { initialCategory?: any } | null)?.initialCategory ||
                (subCat as any) ||
                undefined
              }
            />
          );
        }

        case "/file-explorer":
          return <FileExplorer navigate={activeNav} routeState={activeState} />;

        case "/files-new":
          return <FilesNew navigate={activeNav} routeState={activeState} />;

        case "/task-manager":
          return (
            <TaskManager
              navigate={activeNav}
              openTabs={tabs.map((t) => ({ id: t.id, title: t.title, route: t.route }))}
              onCloseAppTab={handleCloseTab}
              onFocusAppTab={focusWindow}
              isElementRunning={!isElementShellCrashed}
              onKillElementShell={handleKillElementShell}
            />
          );

        case "/direct-command-win32":
          return <DirectCommandWin32 navigate={activeNav} />;

        case "/direct-command":
          return <DirectCommandApp navigate={activeNav} />;

        case "/calculator-win32":
          return <CalculatorWin32 navigate={activeNav} />;

        case "/calculator":
          return <Calculator navigate={activeNav} />;

        case "/weather":
          return <Weather navigate={activeNav} />;

        case "/clock":
          return <Clock navigate={activeNav} routeState={activeState} />;

        case "/project-odion":
          return <ProjectOdion navigate={activeNav} routeState={activeState} />;

        case "/settings-uwp":
          return (
            <SettingsUwp
              navigate={activeNav}
              routeState={activeState}
              onRestartOobe={handleRestartOobe}
            />
          );

        case "/store":
          return (
            <SodiumStore
              navigate={activeNav}
              routeState={activeState}
              searchQuery={activeSearchQuery}
              onSearchChange={onActiveSearchChange}
            />
          );

        case "/sodver-win32":
          return (
            <SodverWin32 navigate={activeNav} onClose={onCloseWindow || (() => activeNav("/"))} />
          );

        case "/sodver":
          return <Sodver navigate={activeNav} onClose={onCloseWindow || (() => activeNav("/"))} />;

        case "/element":
          return (
            <ElementBrowser
              navigate={activeNav}
              routeState={activeState as { initialUrl?: string } | null}
            />
          );

        case "/cleanup-recovery-win32":
          return <CleanupRecoveryWin32 navigate={activeNav} />;

        case "/cleanup-recovery":
          return <CleanupRecovery navigate={activeNav} />;

        case "/registry-editor":
          return <RegistryEditor navigate={activeNav} />;

        case "/local-security-policy":
          return <LocalSecurityPolicy navigate={activeNav} />;

        case "/control-panel":
          return <ControlPanel navigate={activeNav} onRestartOobe={handleRestartOobe} />;

        default:
          return (
            <HomePreview
              channels={channels}
              onSelectChannel={setCurrentChannel}
              navigate={activeNav}
              searchQuery={activeSearchQuery}
              onSearchChange={onActiveSearchChange}
              onClose={onCloseWindow || (() => activeNav("/live-tv"))}
            />
          );
      }
    },
    [
      articleFontSize,
      channels,
      handleAddCustomChannel,
      handleCloseTab,
      handleKillElementShell,
      handleOpenOfficeTool,
      handleRemoveChannel,
      handleRestartOobe,
      handleUpdateChannel,
      isElementShellCrashed,
      focusWindow,
      tabs,
    ],
  );

  const renderContent = () =>
    renderWindowContent({
      activeRoute: currentRoute,
      activeState: routeState,
      activeNav: navigate,
      activeChannel: currentChannel,
      activeSearchQuery: currentTabSearchQuery,
      onActiveSearchChange: handleTabSearchChange,
    });

  const isOfficeRoute = currentRoute.startsWith("/notes") || currentRoute === "/write";

  if (powerTransition) {
    return (
      <WindowsPowerTransitionScreen
        key={powerTransition}
        mode={powerTransition}
        statusDurationMs={5000}
        blankDurationMs={3000}
        onFinish={handlePowerTransitionFinish}
      />
    );
  }

  if (!isSplashFinished) {
    return (
      <>
        {!isBootVideoFinished && settings.animatedBootScreen ? (
          <AnimatedBootScreen onFinish={() => setIsBootVideoFinished(true)} />
        ) : (
          <WindowsBootScreen
            key={bootRunId}
            bootDurationMs={isSandboxVm ? 1400 : 5000}
            blankDurationMs={isSandboxVm ? 300 : 3000}
            ringSize={28}
            onFinish={handleBootFinish}
          />
        )}
      </>
    );
  }

  if (isOobeOpen) {
    return (
      <NativeKeyboardProvider>
        <SparkleOOBE
          key={`sparkle-oobe-${oobeKey}`}
          isOpen={isOobeOpen}
          styleOverride={oobeStyleOverride}
          onComplete={() => {
            setIsOobeOpen(false);
            setOobeStyleOverride(null);
            setIsSplashFinished(true);
          }}
          navigate={navigate}
        />
        <NativeKeyboard />
        <GlobalToast />
      </NativeKeyboardProvider>
    );
  }

  const hasActiveMetroFullscreenWindow = Boolean(
    isWindowsMode &&
    tabs.some((t) => {
      if ((t.desktopId || fallbackDesktopId) !== activeDesktopId) return false;
      if (isMobileMode && t.id !== activeTabId) return false;
      const ws = windowStates[t.id];
      return Boolean(ws?.isMetroFullscreen && !ws?.isMinimized);
    }),
  );

  return (
    <NativeKeyboardProvider>
      <NotesProvider>
        <div
          data-immersive-sidebar={settings.immersiveSidebar}
          data-sidebar-position={settings.sidebarPosition}
          className={`min-h-screen ${
            isWindowsMode
              ? "bg-transparent"
              : settings.superDarkMode
                ? "bg-black"
                : "bg-[#f9f9f9] dark:bg-[#1b1f24]"
          } text-[#111827] dark:text-[#E0E0E6] flex font-sans selection:bg-[#d946ef] selection:text-white dark:selection:bg-[#ff2d92] dark:selection:text-white relative`}
        >
          {/* Fixed atmospheric cosmic / Windows Mode OOBE wallpaper background */}
          <div
            id="fixed-app-background-solid"
            className={`fixed inset-0 pointer-events-none ${
              isWindowsMode ? "z-0" : "-z-50"
            } ${settings.superDarkMode && !isWindowsMode ? "!bg-black" : ""}`}
            style={
              isWindowsMode
                ? {
                    backgroundImage: `url('${resolveDesktopWallpaper(settings).image}')`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                    backgroundRepeat: "no-repeat",
                    backgroundColor: "#16161a",
                    transition: "background-image 0.5s ease",
                  }
                : undefined
            }
            aria-hidden="true"
          />

          {!isWindowsMode && isInkCanvasEditor && !isInkCanvasChromeVisible && (
            <>
              <div
                onMouseEnter={() => setIsInkCanvasChromeVisible(true)}
                className="fixed left-0 top-0 bottom-0 w-3 z-[200]"
              />
              <div
                onMouseEnter={() => setIsInkCanvasChromeVisible(true)}
                className="fixed left-0 top-0 right-0 h-3 z-[200]"
              />
              <div
                onMouseEnter={() => setIsInkCanvasChromeVisible(true)}
                className="fixed left-0 bottom-0 right-0 h-3 z-[200]"
              />
            </>
          )}

          {/* Sidebar Navigation (Desktop + Mobile Drawer) - completely hidden in Windows Mode */}
          {!isWindowsMode &&
            (settings.navigationMode === "sidebar" ||
              isMobileSidebarOpen ||
              mobileDragOffset !== null) &&
            (!isInkCanvasEditor || isInkCanvasChromeVisible) &&
            !isGalleryViewerOpen && (
              <Sidebar
                currentRoute={currentRoute}
                navigate={isWindowsMode ? openOrFocusAppWindow : navigate}
                onOpenSearch={handleOpenSearch}
                onSelectChannel={setCurrentChannel}
                isCollapsed={isSidebarCollapsed}
                onToggleCollapse={toggleSidebarCollapse}
                isMobileOpen={isMobileSidebarOpen}
                mobileDragOffset={mobileDragOffset}
                onCloseMobile={() => setIsMobileSidebarOpen(false)}
                channels={channels}
                currentChannel={currentChannel}
                onOpenHelp={() => setIsHelpModalOpen(true)}
                onOpenDiscord={() => setIsWelcomeModalOpen(true)}
                onOpenSummarize={(art) => {
                  setSummarizeArticle(art);
                  setIsNewsSummaryOpen(true);
                }}
                onOpenTextToSpeech={(art) => {
                  setTtsArticle(art);
                  setIsTtsOpen(true);
                }}
                onOpenFindWords={() => setIsFindWordsOpen(true)}
                onOpenAddStream={() => setIsAddStreamOpen(true)}
                onImportChannels={handleImportPlaylist}
                onOpenNotifications={() => setIsUnderConstructionOpen(true)}
                fontSize={articleFontSize}
                onChangeFontSize={handleFontSizeChange}
                onOpenUpdate={() => setIsUpdating(true)}
                onOpenOfficeTool={handleOpenOfficeTool}
                isSplashFinished={isSplashFinished}
                tabSearchQuery={currentTabSearchQuery}
                onTabSearchChange={handleTabSearchChange}
              />
            )}

          {/* Main App Container */}
          <div
            style={
              isWindowsMode
                ? hasActiveMetroFullscreenWindow
                  ? {
                      paddingTop: 0,
                      paddingBottom: 0,
                      paddingLeft: 0,
                      paddingRight: 0,
                    }
                  : isMobileMode
                    ? {
                        paddingTop: `${MOBILE_TOP_BAR_HEIGHT_PX}px`,
                        paddingBottom: `${MOBILE_TASKBAR_HEIGHT_PX}px`,
                      }
                    : {
                        paddingBottom:
                          taskbarLocation === "bottom" ? `${taskbarThickness}px` : undefined,
                        paddingTop: taskbarLocation === "top" ? `${taskbarThickness}px` : undefined,
                        paddingLeft:
                          taskbarLocation === "left" ? `${taskbarThickness}px` : undefined,
                        paddingRight:
                          taskbarLocation === "right" ? `${taskbarThickness}px` : undefined,
                      }
                : undefined
            }
            className={`flex-1 flex flex-col min-w-0 ${
              !isWindowsMode &&
              (currentRoute === "/file-explorer" ||
                currentRoute.startsWith("/file-explorer/") ||
                currentRoute === "/photos" ||
                currentRoute.startsWith("/photos/") ||
                currentRoute === "/clock" ||
                currentRoute.startsWith("/clock/") ||
                currentRoute === "/project-odion" ||
                currentRoute.startsWith("/project-odion/") ||
                currentRoute === "/settings-uwp" ||
                currentRoute.startsWith("/settings-uwp/") ||
                currentRoute === "/direct-command" ||
                currentRoute.startsWith("/direct-command/") ||
                currentRoute === "/direct-command-win32" ||
                currentRoute.startsWith("/direct-command-win32/") ||
                currentRoute === "/notepad-win32" ||
                currentRoute.startsWith("/notepad-win32/") ||
                currentRoute === "/live-tv-win32" ||
                currentRoute.startsWith("/live-tv-win32/") ||
                currentRoute === "/feedback-win32" ||
                currentRoute.startsWith("/feedback-win32/") ||
                currentRoute === "/win32" ||
                currentRoute.startsWith("/win32/") ||
                currentRoute === "/element" ||
                currentRoute.startsWith("/element/") ||
                currentRoute === "/cleanup-recovery" ||
                currentRoute.startsWith("/cleanup-recovery/") ||
                currentRoute === "/cleanup-recovery-win32" ||
                currentRoute.startsWith("/cleanup-recovery-win32/") ||
                currentRoute === "/registry-editor" ||
                currentRoute.startsWith("/registry-editor/") ||
                currentRoute === "/local-security-policy" ||
                currentRoute.startsWith("/local-security-policy/") ||
                currentRoute === "/control-panel" ||
                currentRoute.startsWith("/control-panel/"))
                ? "h-screen overflow-hidden"
                : "min-h-screen"
            } transition-[padding] duration-[160ms] ease-[cubic-bezier(0.34,1.45,0.64,1)] ${
              isWindowsMode ? "relative z-[1] !bg-transparent" : "bg-[#f3f3f3] dark:bg-[#1b1f24]"
            } ${
              isWindowsMode
                ? "md:pl-0 md:pr-0"
                : isInkCanvasEditor || isGalleryViewerOpen
                  ? "md:pl-0 md:pr-0 pb-0"
                  : settings.navigationMode === "topbar"
                    ? "md:pl-0 md:pr-0 pb-10"
                    : !settings.dockToSidebar || settings.navigationMode !== "sidebar"
                      ? "md:pl-0 md:pr-0 pb-20"
                      : settings.sidebarPosition === "right"
                        ? isEffectiveCollapsed
                          ? "md:pr-[48px]"
                          : "md:pr-[260px]"
                        : isEffectiveCollapsed
                          ? "md:pl-[48px]"
                          : "md:pl-[260px]"
            }`}
          >
            {isWindowsMode ? (
              /* Windows Mode Desktop Workspace with Floating / Resizable Windows */
              <main
                onMouseDown={() => {
                  setIsStartMenuOpen(false);
                  setDesktopContextMenu(null);
                }}
                onContextMenu={(e) => {
                  if ((e.target as HTMLElement).closest("[data-window-frame]")) return;
                  e.preventDefault();
                  e.stopPropagation();
                  setIsStartMenuOpen(false);
                  setDesktopContextMenu({ x: e.clientX, y: e.clientY });
                }}
                style={{
                  height: hasActiveMetroFullscreenWindow
                    ? "100vh"
                    : isMobileMode
                      ? `calc(100vh - ${MOBILE_TOP_BAR_HEIGHT_PX + MOBILE_TASKBAR_HEIGHT_PX}px)`
                      : isVerticalTaskbar
                        ? "100vh"
                        : `calc(100vh - ${taskbarThickness}px)`,
                }}
                className={`windows-desktop-workspace relative z-[1] flex-1 w-full overflow-hidden !bg-transparent transition-opacity duration-150 ${
                  isDesktopRefreshing ? "opacity-70" : "opacity-100"
                }`}
              >
                {/* Desktop-only Insider Evaluation Watermark (always visible in SodiumOS Mode, behind all windows & UIs) */}
                {isSplashFinished && <EvaluationWatermark isTaskbarFloating={isTaskbarFloating} />}
                {isSplashFinished && (
                  <DesktopIconsLayer
                    viewSize={desktopViewSize}
                    sortBy={desktopSortBy}
                    autoArrange={desktopAutoArrange}
                    snapToGrid={desktopSnapToGrid}
                    taskbarLocation={taskbarLocation}
                    taskbarThickness={taskbarThickness}
                    isTaskbarFloating={isTaskbarFloating}
                    onLaunchRoute={handleLaunchNewAppWindow}
                    onSelectChannel={setCurrentChannel}
                    channels={channels}
                    onClearMenus={handleClearDesktopMenus}
                  />
                )}
                {isSplashFinished && !isMobileMode && (
                  <DesktopWidgetsLayer
                    onLaunchRoute={handleLaunchNewAppWindow}
                    onClearMenus={handleClearDesktopMenus}
                  />
                )}
                <AnimatePresence>
                  {tabs.map((tab) => {
                    const ws = windowStates[tab.id];
                    if (!ws) return null;
                    const tabDesktopId = tab.desktopId || fallbackDesktopId;
                    const isOnActiveDesktop = tabDesktopId === activeDesktopId;
                    const activeDeskTabs = tabs.filter(
                      (t) => (t.desktopId || fallbackDesktopId) === activeDesktopId,
                    );
                    const effectiveMobileId = activeDeskTabs.some((t) => t.id === activeTabId)
                      ? activeTabId
                      : activeDeskTabs[0]?.id || "";
                    const isHiddenOnDesktop =
                      !isOnActiveDesktop || (isMobileMode && tab.id !== effectiveMobileId);
                    const winBaseRoute = tab.route.includes("?")
                      ? tab.route.split("?")[0]
                      : tab.route;
                    const winChannel = tab.channelId
                      ? channels.find((c) => c.id === tab.channelId) || currentChannel
                      : currentChannel;
                    return (
                      <DesktopWindowSlot
                        key={tab.id}
                        tab={tab}
                        windowState={ws}
                        isActive={!isHiddenOnDesktop && tab.id === activeTabId && !ws.isMinimized}
                        isTaskbarFloating={isTaskbarFloating}
                        isHiddenOnDesktop={isHiddenOnDesktop}
                        isTaskViewOpen={isTaskViewOpen}
                        channels={channels}
                        winChannel={winChannel}
                        searchQuery={tabSearchQueries[winBaseRoute] || ""}
                        onWindowGoBack={handleWindowGoBack}
                        onFocusWindow={focusWindow}
                        onCloseTab={handleCloseTab}
                        onMinimizeWindow={handleMinimizeWindow}
                        onToggleMaximizeWindow={handleToggleMaximizeWindow}
                        onUpdateWindowBounds={handleUpdateWindowBounds}
                        onNavigateInWindow={navigateInWindow}
                        onRouteSearchChange={handleRouteSearchChange}
                        renderWindowContent={renderWindowContent}
                      />
                    );
                  })}
                </AnimatePresence>
              </main>
            ) : (
              <>
                {/* TopBar Header - hidden on an Ink Canvas sheet until the top edge is hovered or when Gallery media viewer is open */}
                {(!isInkCanvasEditor || isInkCanvasChromeVisible) && !isGalleryViewerOpen && (
                  <TopBar
                    currentRoute={currentRoute}
                    navigate={navigate}
                    tabSearchQuery={currentTabSearchQuery}
                    onTabSearchChange={handleTabSearchChange}
                    onOpenSearch={handleOpenSearch}
                    onOpenMobileMenu={() => setIsMobileSidebarOpen(true)}
                    currentChannel={currentChannel}
                    channels={channels}
                    onSelectChannel={setCurrentChannel}
                    onOpenHelp={() => setIsHelpModalOpen(true)}
                    onOpenDiscord={() => setIsWelcomeModalOpen(true)}
                    onOpenSummarize={(art) => {
                      setSummarizeArticle(art);
                      setIsNewsSummaryOpen(true);
                    }}
                    onOpenTextToSpeech={(art) => {
                      setTtsArticle(art);
                      setIsTtsOpen(true);
                    }}
                    onOpenFindWords={() => {
                      setIsFindWordsOpen(true);
                    }}
                    onOpenAddStream={() => setIsAddStreamOpen(true)}
                    onImportChannels={handleImportPlaylist}
                    onOpenNotifications={() => setIsUnderConstructionOpen(true)}
                    fontSize={articleFontSize}
                    onChangeFontSize={handleFontSizeChange}
                    showUnsavedTooltip={showUnsavedTooltip}
                    onDismissUnsavedTooltip={() => setShowUnsavedTooltip(false)}
                    tabs={tabs}
                    activeTabId={activeTabId}
                    onSelectTab={handleSelectTab}
                    onCreateTab={() => handleCreateTab("/")}
                    onCloseTab={handleCloseTab}
                    onDuplicateTab={handleDuplicateTab}
                    onCloseOtherTabs={handleCloseOtherTabs}
                    onReorderTabs={handleReorderTabs}
                  />
                )}

                {/* Dynamic Page Content with slide transition between tab pages like touch keyboard (no splash screen) */}
                <main
                  className={`main-tab-page relative flex-1 w-full mx-auto rounded-tl-none md:rounded-tl-[10px] rounded-tr-none rounded-br-none rounded-bl-none overflow-hidden bg-[#f9f9f9] dark:bg-[#282c31] ${
                    currentRoute === "/" ||
                    currentRoute === "/home" ||
                    currentRoute === "/news" ||
                    currentRoute === "/updates" ||
                    isOfficeRoute ||
                    currentRoute === "/craftmine" ||
                    currentRoute === "/photopea" ||
                    currentRoute === "/what-beats-rock" ||
                    currentRoute === "/yt-quicksaves" ||
                    currentRoute === "/infinite-crafts" ||
                    currentRoute === "/design-next-iphone" ||
                    currentRoute === "/sandbox" ||
                    currentRoute === "/spotify" ||
                    currentRoute === "/eaglercraft" ||
                    currentRoute === "/google-workspace" ||
                    currentRoute === "/vlc" ||
                    currentRoute === "/screenbox" ||
                    currentRoute === "/screenbug" ||
                    currentRoute === "/photos" ||
                    currentRoute.startsWith("/photos/") ||
                    currentRoute === "/gallery" ||
                    currentRoute === "/draws" ||
                    currentRoute.startsWith("/draws/") ||
                    currentRoute === "/camera" ||
                    currentRoute === "/calculator" ||
                    currentRoute.startsWith("/calculator/") ||
                    currentRoute === "/calculator-win32" ||
                    currentRoute.startsWith("/calculator-win32/") ||
                    currentRoute === "/sodver" ||
                    currentRoute.startsWith("/sodver/") ||
                    currentRoute === "/sodver-win32" ||
                    currentRoute.startsWith("/sodver-win32/") ||
                    currentRoute === "/weather" ||
                    currentRoute.startsWith("/weather/") ||
                    currentRoute === "/clock" ||
                    currentRoute.startsWith("/clock/") ||
                    currentRoute === "/project-odion" ||
                    currentRoute.startsWith("/project-odion/") ||
                    currentRoute === "/store" ||
                    currentRoute.startsWith("/store/") ||
                    currentRoute === "/notepad" ||
                    currentRoute.startsWith("/notepad/") ||
                    currentRoute === "/notepad-win32" ||
                    currentRoute.startsWith("/notepad-win32/") ||
                    currentRoute === "/win32" ||
                    currentRoute.startsWith("/win32/") ||
                    currentRoute === "/live-tv-win32" ||
                    currentRoute.startsWith("/live-tv-win32/") ||
                    currentRoute === "/feedback-win32" ||
                    currentRoute.startsWith("/feedback-win32/") ||
                    currentRoute === "/html-writer" ||
                    currentRoute.startsWith("/html-writer/") ||
                    currentRoute === "/pc-settings" ||
                    currentRoute.startsWith("/pc-settings/") ||
                    currentRoute === "/file-explorer" ||
                    currentRoute.startsWith("/file-explorer/") ||
                    currentRoute === "/files-new" ||
                    currentRoute.startsWith("/files-new/") ||
                    currentRoute === "/task-manager" ||
                    currentRoute.startsWith("/task-manager/") ||
                    currentRoute === "/direct-command" ||
                    currentRoute.startsWith("/direct-command/") ||
                    currentRoute === "/direct-command-win32" ||
                    currentRoute.startsWith("/direct-command-win32/") ||
                    currentRoute === "/element" ||
                    currentRoute.startsWith("/element/") ||
                    currentRoute === "/cleanup-recovery" ||
                    currentRoute.startsWith("/cleanup-recovery/") ||
                    currentRoute === "/cleanup-recovery-win32" ||
                    currentRoute.startsWith("/cleanup-recovery-win32/") ||
                    currentRoute === "/registry-editor" ||
                    currentRoute.startsWith("/registry-editor/") ||
                    currentRoute === "/local-security-policy" ||
                    currentRoute.startsWith("/local-security-policy/") ||
                    currentRoute === "/control-panel" ||
                    currentRoute.startsWith("/control-panel/") ||
                    currentRoute === "/search" ||
                    currentRoute.startsWith("/search/")
                      ? "p-0 max-w-none pt-0"
                      : "px-4 sm:px-6 md:px-8 py-5 max-w-7xl"
                  } ${
                    settings.navigationMode === "floaty" && !isOfficeRoute ? "pb-28 sm:pb-32" : ""
                  }`}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={currentRoute}
                      initial={{ opacity: 0, x: 40 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -40 }}
                      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                      className="tab-page-slide-wrapper w-full h-full rounded-tl-none md:rounded-tl-[10px] rounded-tr-none rounded-br-none rounded-bl-none overflow-hidden"
                    >
                      <React.Suspense
                        fallback={
                          <div className="w-full h-full flex items-center justify-center p-8 text-xs opacity-60">
                            Loading...
                          </div>
                        }
                      >
                        {renderContent()}
                      </React.Suspense>
                    </motion.div>
                  </AnimatePresence>
                </main>
              </>
            )}
          </div>

          {/* Windows 11 Start Menu & Bottom Taskbar when Windows Mode is active */}
          {isWindowsMode && (
            <>
              <WindowsStartMenu
                isOpen={isStartMenuOpen}
                onClose={handleCloseStartMenu}
                onLaunchRoute={handleLaunchNewAppWindow}
                channels={channels}
                onSelectChannel={setCurrentChannel}
                onRestartOobe={handleRestartOobe}
                onRestartSystem={handleRestartSystem}
                onLockScreen={handleLockScreen}
                onOpenDirectCommand={handleOpenDirectCommandFromStart}
                isTaskbarFloating={isTaskbarFloating}
              />
              <WindowsTaskbar
                tabs={tabs}
                activeTabId={activeTabId}
                windowStates={windowStates}
                isDesktopRevealed={!isLockScreenOpen && !isOobeOpen && isSplashFinished}
                isHiddenByMetroFullscreen={hasActiveMetroFullscreenWindow}
                isStartMenuOpen={isStartMenuOpen}
                onToggleStartMenu={handleToggleStartMenu}
                onCloseStartMenu={handleCloseStartMenu}
                isDirectCommandOpen={isDirectCommandOpen}
                onToggleDirectCommand={handleToggleDirectCommand}
                onCloseDirectCommand={handleCloseDirectCommand}
                onTaskbarWindowClick={handleTaskbarWindowClick}
                onFocusWindow={focusWindow}
                onLaunchRoute={handleLaunchOrFocusAppWindow}
                onLaunchNewWindow={handleLaunchNewTabRoute}
                onCreateNewWindow={handleCreateDefaultTab}
                onCloseWindow={handleCloseTab}
                onCloseAllWindows={handleCloseAllWindows}
                onMinimizeWindow={handleMinimizeWindow}
                onToggleMaximizeWindow={handleToggleMaximizeWindow}
                onDuplicateWindow={handleDuplicateTab}
                onShowDesktop={handleShowDesktop}
                virtualDesktops={virtualDesktops}
                activeDesktopId={activeDesktopId}
                onSwitchDesktop={handleSwitchDesktop}
                onCreateDesktop={handleCreateDesktop}
                onCloseDesktop={handleCloseDesktop}
                onRenameDesktop={handleRenameDesktop}
                onMoveWindowToDesktop={handleMoveWindowToDesktop}
                onTaskViewOpenChange={setIsTaskViewOpen}
                channels={channels}
                onSelectChannel={setCurrentChannel}
              />
              <AnimatePresence>
                {desktopContextMenu && (
                  <WindowsContextMenu
                    key={`desktop-ctx-${desktopContextMenu.x}-${desktopContextMenu.y}`}
                    x={desktopContextMenu.x}
                    y={desktopContextMenu.y}
                    ariaLabel="Desktop actions"
                    onClose={() => setDesktopContextMenu(null)}
                    items={[
                      ...(!isMobileMode
                        ? [
                            {
                              id: "desk-view",
                              label: "View",
                              icon: <LayoutGrid className="w-4 h-4" />,
                              submenu: [
                                {
                                  id: "desk-view-large",
                                  label: "Large icons",
                                  checked: desktopViewSize === "large",
                                  onSelect: () => {
                                    setDesktopViewSize("large");
                                    try {
                                      localStorage.setItem("sparkle_desktop_view_size", "large");
                                    } catch {}
                                  },
                                },
                                {
                                  id: "desk-view-medium",
                                  label: "Medium icons",
                                  checked: desktopViewSize === "medium",
                                  onSelect: () => {
                                    setDesktopViewSize("medium");
                                    try {
                                      localStorage.setItem("sparkle_desktop_view_size", "medium");
                                    } catch {}
                                  },
                                },
                                {
                                  id: "desk-view-small",
                                  label: "Small icons",
                                  checked: desktopViewSize === "small",
                                  onSelect: () => {
                                    setDesktopViewSize("small");
                                    try {
                                      localStorage.setItem("sparkle_desktop_view_size", "small");
                                    } catch {}
                                  },
                                },
                                { id: "desk-view-div-1", divider: true },
                                {
                                  id: "desk-view-auto-arrange",
                                  label: "Auto-arrange icons",
                                  checked: desktopAutoArrange,
                                  onSelect: () => {
                                    setDesktopAutoArrange((prev) => {
                                      const next = !prev;
                                      saveAutoArrange(next);
                                      return next;
                                    });
                                  },
                                },
                                {
                                  id: "desk-view-snap-grid",
                                  label: "Arrange icons to grid",
                                  checked: desktopSnapToGrid,
                                  onSelect: () => {
                                    setDesktopSnapToGrid((prev) => {
                                      const next = !prev;
                                      saveSnapToGrid(next);
                                      return next;
                                    });
                                  },
                                },
                              ],
                            },
                            {
                              id: "desk-sort-by",
                              label: "Sort by",
                              icon: <ArrowUpDown className="w-4 h-4" />,
                              submenu: [
                                {
                                  id: "desk-sort-name",
                                  label: "Name",
                                  checked: desktopSortBy === "name",
                                  onSelect: () => {
                                    setDesktopSortBy("name");
                                    try {
                                      localStorage.setItem("sparkle_desktop_sort_by", "name");
                                    } catch {}
                                  },
                                },
                                {
                                  id: "desk-sort-size",
                                  label: "Size",
                                  checked: desktopSortBy === "size",
                                  onSelect: () => {
                                    setDesktopSortBy("size");
                                    try {
                                      localStorage.setItem("sparkle_desktop_sort_by", "size");
                                    } catch {}
                                  },
                                },
                                {
                                  id: "desk-sort-type",
                                  label: "Item type",
                                  checked: desktopSortBy === "type",
                                  onSelect: () => {
                                    setDesktopSortBy("type");
                                    try {
                                      localStorage.setItem("sparkle_desktop_sort_by", "type");
                                    } catch {}
                                  },
                                },
                                {
                                  id: "desk-sort-modified",
                                  label: "Date modified",
                                  checked: desktopSortBy === "modified",
                                  onSelect: () => {
                                    setDesktopSortBy("modified");
                                    try {
                                      localStorage.setItem("sparkle_desktop_sort_by", "modified");
                                    } catch {}
                                  },
                                },
                              ],
                            },
                          ]
                        : []),
                      {
                        id: "desk-refresh",
                        label: "Refresh",
                        icon: <RefreshCw className="w-4 h-4" />,
                        onSelect: () => {
                          setIsDesktopRefreshing(true);
                          window.dispatchEvent(new CustomEvent("sparkle:desktop-refresh"));
                          setTimeout(() => setIsDesktopRefreshing(false), 140);
                        },
                      },
                      { id: "desk-div-1", divider: true },
                      {
                        id: "desk-new",
                        label: "New",
                        icon: <Plus className="w-4 h-4" />,
                        submenu: [
                          {
                            id: "desk-new-folder",
                            label: "New folder",
                            icon: <FolderPlus className="w-4 h-4" />,
                            onSelect: () => {
                              const rect = document
                                .querySelector(".windows-desktop-workspace")
                                ?.getBoundingClientRect();
                              const dropX = rect
                                ? desktopContextMenu.x - rect.left
                                : desktopContextMenu.x;
                              const dropY = rect
                                ? desktopContextMenu.y - rect.top
                                : desktopContextMenu.y;
                              const { created } = createDesktopFolder(
                                "New folder",
                                {
                                  workspaceWidth:
                                    rect?.width ||
                                    (typeof window !== "undefined" ? window.innerWidth : 1280),
                                  workspaceHeight:
                                    rect?.height ||
                                    (typeof window !== "undefined"
                                      ? Math.max(400, window.innerHeight - 64)
                                      : 720),
                                  viewSize: desktopViewSize,
                                  sortBy: desktopSortBy,
                                  autoArrange: desktopAutoArrange,
                                  snapToGrid: desktopSnapToGrid,
                                },
                                dropX,
                                dropY,
                              );
                              setTimeout(() => {
                                window.dispatchEvent(
                                  new CustomEvent("sodium:rename-desktop-icon", {
                                    detail: { id: created.id },
                                  }),
                                );
                              }, 25);
                              showAppToast(`Created "${created.name}" on Desktop`, {
                                appName: "Desktop",
                              });
                            },
                          },
                          { id: "desk-new-div-1", divider: true },
                          {
                            id: "desk-new-window",
                            label: "New window",
                            icon: <AppWindow className="w-4 h-4" />,
                            onSelect: () => handleCreateTab("/"),
                          },
                          {
                            id: "desk-new-note",
                            label: "Text Document (Notes)",
                            icon: <FileText className="w-4 h-4" />,
                            onSelect: () => openNewAppWindow("/notes"),
                          },
                          {
                            id: "desk-new-canvas",
                            label: "Ink Canvas",
                            icon: <Brush className="w-4 h-4" />,
                            onSelect: () => openNewAppWindow("/draws"),
                          },
                          {
                            id: "desk-new-notepad",
                            label: "Text Document (Stateboard)",
                            icon: <FileText className="w-4 h-4" />,
                            onSelect: () => openNewAppWindow("/notepad"),
                          },
                          {
                            id: "desk-new-html",
                            label: "HTML Document",
                            icon: <Code2 className="w-4 h-4" />,
                            onSelect: () => openNewAppWindow("/html-writer"),
                          },
                        ],
                      },
                      {
                        id: "desk-direct-command",
                        label: "Direct Command",
                        icon: <Terminal className="w-4 h-4" />,
                        onSelect: () => {
                          setIsStartMenuOpen(false);
                          setIsDirectCommandOpen(true);
                        },
                      },
                      { id: "desk-div-2", divider: true },
                      {
                        id: "desk-background",
                        label: "Desktop background",
                        icon: <Image className="w-4 h-4" />,
                        onSelect: () => {
                          const target = getEffectiveDefaultSettingsRoute(
                            Boolean(settings.settingsImmersive),
                          );
                          openOrFocusAppWindow(
                            target,
                            target === "/settings-uwp"
                              ? {
                                  uwpCategory: "personalization",
                                  uwpSubPage: "background",
                                  sectionNonce: Date.now(),
                                }
                              : { appSection: "personalization" },
                          );
                        },
                      },
                      {
                        id: "desk-personalize",
                        label: "Personalize",
                        icon: <Palette className="w-4 h-4" />,
                        onSelect: () => {
                          const target = getEffectiveDefaultSettingsRoute(
                            Boolean(settings.settingsImmersive),
                          );
                          openOrFocusAppWindow(
                            target,
                            target === "/settings-uwp"
                              ? {
                                  uwpCategory: "personalization",
                                  uwpSubPage: "background",
                                  sectionNonce: Date.now(),
                                }
                              : { appSection: "personalization" },
                          );
                        },
                      },
                      ...(isMobileMode
                        ? [
                            { id: "desk-div-mobile-exit", divider: true },
                            {
                              id: "desk-exit-mobile-mode",
                              label: "Exit Mobile mode",
                              icon: <Monitor className="w-4 h-4" />,
                              onSelect: () => updateSetting("mobileMode", false),
                            },
                          ]
                        : []),
                    ]}
                  />
                )}
              </AnimatePresence>
            </>
          )}

          {/* Floaty bar navigation (Tab View) */}
          {!isWindowsMode && settings.navigationMode === "floaty" && !isGalleryViewerOpen && (
            <BottomDock
              currentRoute={currentRoute}
              navigate={navigate}
              currentChannel={currentChannel}
              channels={channels}
              onOpenSearch={handleOpenSearch}
              onOpenHelp={() => setIsHelpModalOpen(true)}
              onOpenDiscord={() => setIsWelcomeModalOpen(true)}
              onOpenSummarize={(art) => {
                setSummarizeArticle(art);
                setIsNewsSummaryOpen(true);
              }}
              onOpenTextToSpeech={(art) => {
                setTtsArticle(art);
                setIsTtsOpen(true);
              }}
              onOpenFindWords={() => {
                setIsFindWordsOpen(true);
              }}
              onOpenAddStream={() => setIsAddStreamOpen(true)}
              onImportChannels={handleImportPlaylist}
              fontSize={articleFontSize}
              onChangeFontSize={handleFontSizeChange}
              searchQuery={currentTabSearchQuery}
              onSearchChange={handleTabSearchChange}
              onOpenSpotlight={() => setIsSpotlightOpen(true)}
              onOpenOfficeTool={handleOpenOfficeTool}
            />
          )}

          {/* Global Modals */}
          <SpotlightModal
            isOpen={isSpotlightOpen}
            onClose={() => setIsSpotlightOpen(false)}
            navigate={navigate}
            onSelectChannel={setCurrentChannel}
          />

          {/* Direct Command Flyout (available in both Windows Mode and standard mode) */}
          <DirectCommandFlyout
            isOpen={isDirectCommandOpen}
            onClose={() => setIsDirectCommandOpen(false)}
            isTaskbarFloating={isTaskbarFloating}
            onLaunchRoute={(route) => navigate(route)}
          />

          {/* Text Detector Floating Screen Capture Toolbar */}
          <TextDetectorOverlay
            isOpen={isTextDetectorOpen}
            onClose={() => setIsTextDetectorOpen(false)}
          />

          {/* Unsaved Settings Confirmation Modal */}
          <UnsavedSettingsModal
            isOpen={isUnsavedSettingsModalOpen}
            onSave={handleSaveAndNavigate}
            onDiscard={handleDiscardAndNavigate}
            onCancel={handleCancelNavigate}
          />

          {/* Unsaved Note Confirmation Modal */}
          <UnsavedNoteModal
            isOpen={isUnsavedNoteModalOpen}
            noteTitle={unsavedNoteState?.noteTitle || "Untitled Note"}
            onSave={handleSaveNoteAndNavigate}
            onDiscard={handleDiscardNoteAndNavigate}
            onCancel={handleCancelNoteNavigate}
          />

          <CustomStreamModal
            isOpen={isCustomStreamModalOpen}
            onClose={() => setIsCustomStreamModalOpen(false)}
            onPlayCustomChannel={handlePlayCustomChannel}
            onImportPlaylist={handleImportPlaylist}
          />

          {/* Help Modal */}
          <HelpModal isOpen={isHelpModalOpen} onClose={() => setIsHelpModalOpen(false)} />

          {/* News Summary Modal */}
          <NewsSummaryModal
            isOpen={isNewsSummaryOpen}
            onClose={() => setIsNewsSummaryOpen(false)}
            article={summarizeArticle}
          />

          {/* Text to Speech Floating Player */}
          <TextToSpeechPlayer
            isOpen={isTtsOpen}
            onClose={() => setIsTtsOpen(false)}
            article={ttsArticle}
          />

          {/* In-Article / News Word Finder */}
          <FindWordsBar isOpen={isFindWordsOpen} onClose={() => setIsFindWordsOpen(false)} />

          {/* Quick Add Stream Modal Dialog (Tên luồng, Địa chỉ luồng) */}
          <AddStreamModal
            isOpen={isAddStreamOpen}
            onClose={() => setIsAddStreamOpen(false)}
            onAddStream={handlePlayCustomChannel}
          />

          {/* Startup / Refresh Welcome Modal */}
          <WelcomeModal isOpen={isWelcomeModalOpen} onClose={() => setIsWelcomeModalOpen(false)} />

          {/* Notifications / Under Construction Modal */}
          <UnderConstructionModal
            isOpen={isUnderConstructionOpen}
            onClose={() => setIsUnderConstructionOpen(false)}
          />

          {/* Floating Movable Sticky Note Widget */}
          {!isGalleryViewerOpen && <StickyNoteWidget onNavigateNotes={handleNavigateNotes} />}

          {/* Windows 11 Fluent In-App Custom Scroller Bar (only needed outside Windows Mode) */}
          {!isWindowsMode && (
            <AppScrollbar
              currentRoute={currentRoute}
              isGalleryViewerOpen={isGalleryViewerOpen}
              isTopBarVisible={
                (!isInkCanvasEditor || isInkCanvasChromeVisible) && !isGalleryViewerOpen
              }
            />
          )}

          {/* App Native Virtual Keyboard for Touch Devices */}
          <NativeKeyboard />

          {/* Global Application Toast Notifications */}
          <GlobalToast />

          {/* Update Sodium Splash Screen (1 minute: 60s) */}
          {isUpdating && (
            <SplashScreen
              duration={60000}
              subtitle="Sodium needs an update - Working on it"
              onFinish={() => setIsUpdating(false)}
            />
          )}

          {/* Windows 11 Lock Screen & Sign-in Overlay */}
          <WindowsLockScreen
            isOpen={isLockScreenOpen}
            onUnlock={() => setIsLockScreenOpen(false)}
            onRestartSystem={handleRestartSystem}
            onNavigate={(route) => {
              setIsLockScreenOpen(false);
              if (isWindowsMode) {
                openOrFocusAppWindow(route);
              } else {
                navigate(route);
              }
            }}
            channels={channels}
          />

          {/* Grayscale accessibility, night light & brightness screen overlays */}
          {displayOverlayState.grayscaleFilter && (
            <div
              aria-hidden="true"
              className="fixed inset-0 pointer-events-none z-[2147483644]"
              style={{
                backdropFilter: "grayscale(100%)",
                WebkitBackdropFilter: "grayscale(100%)",
              }}
            />
          )}
          {displayOverlayState.nightLight && (
            <div
              aria-hidden="true"
              className="fixed inset-0 pointer-events-none z-[2147483645] transition-opacity duration-300"
              style={{ backgroundColor: "rgba(255, 148, 48, 0.16)", mixBlendMode: "multiply" }}
            />
          )}
          {displayOverlayState.brightness < 100 && (
            <div
              aria-hidden="true"
              className="fixed inset-0 pointer-events-none z-[2147483646] transition-opacity duration-150"
              style={{
                backgroundColor: `rgba(0, 0, 0, ${Math.min(0.65, Math.max(0, (100 - displayOverlayState.brightness) * 0.0068)).toFixed(3)})`,
              }}
            />
          )}

          {/* element.exe Shell Crash Screen (Black Screen + 'c' key recovery Direct Command window) */}
          {isElementShellCrashed &&
            typeof document !== "undefined" &&
            createPortal(
              <div
                data-element-shell-crashed="true"
                onContextMenu={(e) => e.preventDefault()}
                className="fixed inset-0 z-[999900] bg-black flex items-center justify-center select-none"
              >
                {isCrashDirectCommandOpen && (
                  <div
                    className={`windows-mica-frame relative z-[999910] flex flex-col overflow-hidden backdrop-blur-3xl transition-all duration-150 ${
                      settings.theme !== "light"
                        ? "bg-[#202328]/88 text-[#f3f4f6] border-white/[0.14]"
                        : "bg-[#f3f5f8]/90 text-[#111827] border-black/[0.12]"
                    } ${
                      isCrashDirectCommandMaximized
                        ? "w-screen h-screen rounded-none border-0"
                        : "w-[860px] max-w-[94vw] h-[560px] max-h-[88vh] rounded-[8px] border shadow-[0_28px_80px_rgba(0,0,0,0.85)]"
                    }`}
                  >
                    <div
                      onDoubleClick={() => setIsCrashDirectCommandMaximized((prev) => !prev)}
                      className="h-[38px] shrink-0 flex items-center justify-between pl-3 pr-0 border-b border-black/[0.06] dark:border-white/[0.07] bg-black/[0.02] dark:bg-white/[0.02] select-none"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-4 h-4 shrink-0 inline-flex items-center justify-center">
                          <Fluent3DDirectCommandIcon className="w-4 h-4" />
                        </span>
                        <span className="text-[12px] font-medium truncate">Direct Command</span>
                      </div>
                      <div className="flex items-center h-full">
                        <button
                          type="button"
                          onClick={() => setIsCrashDirectCommandMaximized((prev) => !prev)}
                          title={isCrashDirectCommandMaximized ? "Restore" : "Maximize"}
                          className="w-[46px] h-full inline-flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
                        >
                          <Square className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsCrashDirectCommandOpen(false)}
                          title="Close"
                          className="w-[46px] h-full inline-flex items-center justify-center hover:bg-[#c42b1c] hover:text-white transition-colors cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="flex-1 min-h-0 overflow-hidden">
                      <DirectCommandApp
                        isRecoveryMode
                        autoFocusInput
                        navigate={(route, state) => {
                          handleRestoreElementShell();
                          if (isWindowsMode) {
                            openOrFocusAppWindow(route, state);
                          } else {
                            navigate(route, state);
                          }
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>,
              document.body,
            )}

          <MetroFlipLaunchOverlay transition={globalFlipTransition} />
          <CustomMouseCursor enabled={Boolean(settings.customMouseCursor)} />
          <WindowsCharmBar
            enabled={Boolean(settings.charmBars) && !isLockScreenOpen && !isElementShellCrashed}
            reduceAllMotion={Boolean(settings.reduceAllMotion)}
            settingsImmersiveEnabled={Boolean(settings.settingsImmersive)}
            activeAppTitle={getRouteTitle(currentRoute, currentChannel)}
            onToggleStart={() => {
              if (isWindowsMode) {
                setIsStartMenuOpen((prev) => !prev);
              } else {
                handleOpenSearch();
              }
            }}
            onOpenSearch={() => {
              setIsStartMenuOpen(false);
              if (isWindowsMode) {
                openOrFocusAppWindow("/search");
              } else {
                navigate("/search");
              }
            }}
            onOpenDevices={() => {
              setIsStartMenuOpen(false);
              const route = getEffectiveDefaultSettingsRoute(Boolean(settings.settingsImmersive));
              const st =
                route === "/settings-uwp"
                  ? { uwpCategory: "devices", uwpSubPage: "bluetooth", sectionNonce: Date.now() }
                  : { appSection: "system", sectionNonce: Date.now() };
              if (isWindowsMode) {
                openOrFocusAppWindow(route, st);
              } else {
                navigate(route, st);
              }
            }}
            onOpenSettings={() => {
              setIsStartMenuOpen(false);
              const route = getEffectiveDefaultSettingsRoute(Boolean(settings.settingsImmersive));
              if (isWindowsMode) {
                openOrFocusAppWindow(route);
              } else {
                navigate(route);
              }
            }}
          />
        </div>
      </NotesProvider>
    </NativeKeyboardProvider>
  );
}
