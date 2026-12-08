// @ts-nocheck -- ported as-is from the original Sparkle project, which was not written for this strict TypeScript setup.
import React, {
  useRef,
  useState,
  useEffect,
  useLayoutEffect,
  useMemo,
  useCallback,
  createContext,
} from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { Minus, Square, X, ArrowLeft, Menu } from "lucide-react";
import { TabIcon, type AppTab } from "./SparkleTabBar";
import { FluentAdaptiveIcon } from "./FluentRegularIcons";
import { StartMenuRouteIcon } from "./StartAppIcons";
import { SpinningRing } from "./SpinningRing";
import {
  useSettings,
  getTaskbarThicknessPx,
  getWindowsUiScaleMultiplier,
  FLOAT_BAR_BOTTOM_GAP_PX,
  MOBILE_TOP_BAR_HEIGHT_PX,
  MOBILE_TASKBAR_HEIGHT_PX,
} from "../hooks/useSettings";
import { getWindowMainContentSurfaceStyle, getWindowSidebarSurfaceStyle } from "./WindowAppSidebar";

export function isWin32WindowRoute(route: string): boolean {
  const base = (route || "/").split(/[?#]/)[0].toLowerCase();
  return (
    base === "/win32" ||
    base.startsWith("/win32/") ||
    base.endsWith("-win32") ||
    base.includes("-win32/")
  );
}

export function isWindowSidebarExcludedRoute(route: string): boolean {
  const base = (route || "/").split(/[?#]/)[0].toLowerCase();
  if (isWin32WindowRoute(base)) return true;
  if (base === "/file-explorer" || base.startsWith("/file-explorer/")) return true;
  if (base === "/files-new" || base.startsWith("/files-new/")) return true;
  if (base === "/task-manager" || base.startsWith("/task-manager/")) return true;
  if (base === "/direct-command" || base.startsWith("/direct-command/")) return true;
  if (base === "/notepad" || base.startsWith("/notepad/")) return true;
  if (
    base === "/notes" ||
    base.startsWith("/notes/") ||
    base === "/write" ||
    base === "/present" ||
    base === "/table"
  ) {
    return true;
  }
  if (base === "/draws" || base.startsWith("/draws/")) return true;
  if (
    base === "/screenbox" ||
    base.startsWith("/screenbox/") ||
    base === "/vlc" ||
    base.startsWith("/vlc/") ||
    base === "/screenbug" ||
    base.startsWith("/screenbug/")
  ) {
    return true;
  }
  if (
    base === "/calculator" ||
    base.startsWith("/calculator/") ||
    base === "/calculator-win32" ||
    base.startsWith("/calculator-win32/")
  ) {
    return true;
  }
  if (base === "/weather" || base.startsWith("/weather/")) return true;
  if (base === "/clock" || base.startsWith("/clock/")) return true;
  if (base === "/camera" || base.startsWith("/camera/")) return true;
  if (
    base === "/craftmine" ||
    base === "/photopea" ||
    base === "/what-beats-rock" ||
    base === "/yt-quicksaves" ||
    base === "/infinite-crafts" ||
    base === "/design-next-iphone" ||
    base === "/sandbox" ||
    base === "/spotify" ||
    base === "/eaglercraft" ||
    base === "/google-workspace" ||
    base === "/element" ||
    base === "/cleanup-recovery" ||
    base === "/cleanup-recovery-win32" ||
    base === "/registry-editor" ||
    base === "/local-security-policy" ||
    base === "/control-panel" ||
    base === "/settings-uwp" ||
    base.startsWith("/settings-uwp/")
  ) {
    return true;
  }
  if (
    base === "/sodver" ||
    base === "/sodver/" ||
    base.startsWith("/sodver/") ||
    base === "/sodver-win32" ||
    base.startsWith("/sodver-win32/")
  ) {
    return true;
  }
  if (base === "/photos" || base.startsWith("/photos/")) return true;
  if (base === "/auth" || base === "/reset-password" || base === "/search") return true;
  return false;
}

export const WindowTitleBarPortalContext = createContext<{
  titleBarSlotEl: HTMLDivElement | null;
  titleBarCenterSlotEl: HTMLDivElement | null;
  isInsideWindowFrame: boolean;
  isCompactWindow?: boolean;
  isWindowSidebarCollapsed?: boolean;
  isWindowSidebarDrawerOpen?: boolean;
  onToggleWindowSidebar?: () => void;
  onCloseWindowSidebarDrawer?: () => void;
}>({
  titleBarSlotEl: null,
  titleBarCenterSlotEl: null,
  isInsideWindowFrame: false,
});

export interface AppWindowState {
  x: number;
  y: number;
  width: number;
  height: number;
  isMinimized: boolean;
  isMaximized: boolean;
  isMetroFullscreen?: boolean;
  zIndex: number;
  snappedSide?: "left" | "right" | null;
  restoreBounds?: { x: number; y: number; width: number; height: number } | null;
}

type AeroSnapZone = "left" | "right" | "top" | null;
type ResizeDirection = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

interface WindowFrameProps {
  tab: AppTab;
  windowState: AppWindowState;
  isActive: boolean;
  sidebarOffset: number;
  isRightSidebar: boolean;
  canGoBack?: boolean;
  onGoBack?: () => void;
  onFocus: () => void;
  onClose: () => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onUpdateBounds: (bounds: Partial<AppWindowState>) => void;
  isTaskbarFloating?: boolean;
  isHiddenOnDesktop?: boolean;
  isTaskViewOpen?: boolean;
  renderWindowSidebar?: (opts: {
    isCompactWindow: boolean;
    isDrawerOpen: boolean;
    onCloseDrawer: () => void;
    isCollapsed: boolean;
    onToggleCollapse: () => void;
  }) => React.ReactNode;
  renderBody?: () => React.ReactNode;
  children?: React.ReactNode;
}

const MIN_WIDTH = 360;
const MIN_HEIGHT = 260;

const WindowFrameInner: React.FC<WindowFrameProps> = ({
  tab,
  windowState,
  isActive,
  sidebarOffset,
  isRightSidebar,
  canGoBack = false,
  onGoBack,
  onFocus,
  onClose,
  onMinimize,
  onToggleMaximize,
  onUpdateBounds,
  isTaskbarFloating = false,
  isHiddenOnDesktop = false,
  isTaskViewOpen = false,
  renderWindowSidebar,
  renderBody,
  children,
}) => {
  const { settings } = useSettings();
  const isFeedbackRoute = tab.route === "/feedback" || tab.route.startsWith("/feedback/");
  const dynamicIcons = settings.dynamicSidebarIcons !== false;
  const reduceMotion = settings.reduceAllMotion;
  const isMobileMode = Boolean(settings.mobileMode);
  const isMetroFullscreen = Boolean(windowState.isMetroFullscreen);
  const isSodverRoute =
    tab.route === "/sodver" ||
    tab.route.startsWith("/sodver/") ||
    tab.route === "/sodver-win32" ||
    tab.route.startsWith("/sodver-win32/");
  const isSettingsUwpRoute =
    tab.route === "/settings-uwp" || tab.route.startsWith("/settings-uwp/");
  const isWin32Window = isWin32WindowRoute(tab.route);
  const canMaximize = (!isMetroFullscreen || isSettingsUwpRoute) && !isSodverRoute && !isMobileMode;
  const effectiveIsMaximized =
    isMetroFullscreen || isMobileMode ? true : canMaximize ? windowState.isMaximized : false;
  const effectiveIsMinimized =
    (isMetroFullscreen && !isSettingsUwpRoute) || isMobileMode ? false : windowState.isMinimized;
  const taskbarLocation = isMobileMode ? "bottom" : settings.taskbarLocation || "bottom";
  const taskbarThickness = isMobileMode
    ? MOBILE_TASKBAR_HEIGHT_PX
    : getTaskbarThicknessPx(
        settings.taskbarScale,
        !effectiveIsMaximized && isTaskbarFloating,
        taskbarLocation,
      );
  const uiScaleMult = getWindowsUiScaleMultiplier(settings.windowsUiScale);
  const titleBarHeight = isWin32Window
    ? isMobileMode
      ? 40
      : 32
    : isSettingsUwpRoute
      ? isMobileMode
        ? 34
        : 28
      : settings.windowsUiScale === "small"
        ? 38
        : settings.windowsUiScale === "large"
          ? 48
          : 42;

  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== "undefined" ? window.innerWidth : 1280,
    height: typeof window !== "undefined" ? window.innerHeight : 800,
  }));

  const [showLaunchSplash, setShowLaunchSplash] = useState(true);
  const [isWinSidebarCollapsed, setIsWinSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem("waves_sidebar_collapsed") === "true";
    } catch {
      return false;
    }
  });
  const [isWinSidebarDrawerOpen, setIsWinSidebarDrawerOpen] = useState(false);

  const toggleWinSidebarCollapse = useCallback(() => {
    setIsWinSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("waves_sidebar_collapsed", String(next));
      } catch {}
      return next;
    });
  }, []);

  useEffect(() => {
    setIsWinSidebarDrawerOpen(false);
  }, [tab.route]);

  useLayoutEffect(() => {
    if (reduceMotion) {
      setShowLaunchSplash(false);
      return;
    }
    setShowLaunchSplash(true);
    const timer = window.setTimeout(() => setShowLaunchSplash(false), 220);
    return () => window.clearTimeout(timer);
  }, [tab.id, reduceMotion]);

  useEffect(() => {
    const onResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const isDesktop = viewport.width >= 768;
  const floatingGap =
    !isMobileMode && !effectiveIsMaximized && isTaskbarFloating ? FLOAT_BAR_BOTTOM_GAP_PX : 0;
  const taskbarOffset = settings.windowsMode ? taskbarThickness + floatingGap : 0;
  const baseDesktopMinX = isDesktop && !isRightSidebar ? sidebarOffset : 0;
  const baseDesktopMaxX =
    isDesktop && isRightSidebar ? viewport.width - sidebarOffset : viewport.width;
  const desktopMinX = isMetroFullscreen
    ? 0
    : isMobileMode
      ? 0
      : settings.windowsMode && taskbarLocation === "left"
        ? Math.max(baseDesktopMinX, taskbarOffset)
        : baseDesktopMinX;
  const desktopMaxX = isMetroFullscreen
    ? viewport.width
    : isMobileMode
      ? viewport.width
      : settings.windowsMode && taskbarLocation === "right"
        ? Math.min(baseDesktopMaxX, viewport.width - taskbarOffset)
        : baseDesktopMaxX;
  const desktopMinY = isMetroFullscreen
    ? 0
    : isMobileMode
      ? MOBILE_TOP_BAR_HEIGHT_PX
      : settings.windowsMode && taskbarLocation === "top"
        ? taskbarOffset
        : 0;
  const desktopMaxY = isMetroFullscreen
    ? viewport.height
    : isMobileMode
      ? Math.max(MOBILE_TOP_BAR_HEIGHT_PX + 240, viewport.height - MOBILE_TASKBAR_HEIGHT_PX)
      : settings.windowsMode && taskbarLocation === "bottom"
        ? viewport.height - taskbarOffset
        : settings.windowsMode
          ? viewport.height
          : viewport.height - taskbarThickness - floatingGap;

  const sectionRef = useRef<HTMLElement | null>(null);
  const liveBoundsRef = useRef<Partial<AppWindowState> | null>(null);

  // Dragging state
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    wasMaximized: boolean;
    wasSnapped: "left" | "right" | null;
    restoredWidth: number;
    restoredHeight: number;
    hasUnmaximized: boolean;
  } | null>(null);

  const [snapPreviewZone, setSnapPreviewZone] = useState<AeroSnapZone>(null);
  const snapPreviewZoneRef = useRef<AeroSnapZone>(null);
  const updateSnapPreviewZone = useCallback((zone: AeroSnapZone) => {
    if (snapPreviewZoneRef.current !== zone) {
      snapPreviewZoneRef.current = zone;
      setSnapPreviewZone(zone);
    }
  }, []);

  // Resizing state
  const resizeRef = useRef<{
    dir: ResizeDirection;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  const [isInteracting, setIsInteracting] = useState(false);
  const [metroPullY, setMetroPullY] = useState(0);
  const metroPullRef = useRef<{ active: boolean; startY: number } | null>(null);
  const metroPullCloseRef = useRef(onClose);
  metroPullCloseRef.current = onClose;
  const metroViewportHeightRef = useRef(viewport.height);
  metroViewportHeightRef.current = viewport.height;

  useEffect(() => {
    if (!isMetroFullscreen) {
      metroPullRef.current = null;
      setMetroPullY(0);
    }
  }, [isMetroFullscreen]);

  const beginMetroPull = useCallback((startY: number) => {
    if (metroPullRef.current?.active) return;
    metroPullRef.current = { active: true, startY };
    setMetroPullY(0);

    const readClientY = (ev: PointerEvent | MouseEvent) =>
      typeof ev.clientY === "number" && !Number.isNaN(ev.clientY) ? ev.clientY : startY;

    const cleanup = (
      onMove: (ev: PointerEvent | MouseEvent) => void,
      onEnd: (ev: PointerEvent | MouseEvent) => void,
      onCancel: () => void,
    ) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onEnd);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onEnd);
      window.removeEventListener("blur", onCancel);
    };

    const onMove = (ev: PointerEvent | MouseEvent) => {
      const cur = metroPullRef.current;
      if (!cur?.active) return;
      const dy = Math.max(0, readClientY(ev) - cur.startY);
      setMetroPullY(dy);
    };

    const onCancel = () => {
      cleanup(onMove, onEnd, onCancel);
      metroPullRef.current = null;
      setMetroPullY(0);
    };

    const onEnd = (ev: PointerEvent | MouseEvent) => {
      const cur = metroPullRef.current;
      cleanup(onMove, onEnd, onCancel);
      if (!cur?.active) return;
      const dy = Math.max(0, readClientY(ev) - cur.startY);
      metroPullRef.current = null;
      setMetroPullY(0);
      const threshold = Math.min(130, Math.max(70, metroViewportHeightRef.current * 0.18));
      if (dy >= threshold) {
        metroPullCloseRef.current();
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onEnd);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onEnd);
    window.addEventListener("blur", onCancel);
  }, []);

  const [titleBarSlotEl, setTitleBarSlotEl] = useState<HTMLDivElement | null>(null);
  const [titleBarCenterSlotEl, setTitleBarCenterSlotEl] = useState<HTMLDivElement | null>(null);
  const titleBarRef = useRef<HTMLDivElement | null>(null);
  const hasMergedTabBar =
    tab.route === "/file-explorer" ||
    tab.route.startsWith("/file-explorer/") ||
    tab.route === "/notepad" ||
    tab.route.startsWith("/notepad/") ||
    tab.route === "/element" ||
    tab.route.startsWith("/element/");
  const isPhotosRoute = tab.route === "/photos" || tab.route.startsWith("/photos/");
  const isSearchRoute = tab.route === "/search" || tab.route.startsWith("/search/");
  const isTitleBarlessRoute = tab.route === "/files-new" || tab.route.startsWith("/files-new/");
  const effectiveTitleBarHeight =
    isMetroFullscreen || isTitleBarlessRoute
      ? 0
      : isWin32Window
        ? titleBarHeight
        : isMobileMode
          ? Math.max(titleBarHeight, 44)
          : hasMergedTabBar
            ? Math.max(titleBarHeight, 44)
            : titleBarHeight;

  const latestRef = useRef({
    windowState,
    isMobileMode,
    canMaximize,
    effectiveIsMaximized,
    effectiveTitleBarHeight,
    desktopMinX,
    desktopMaxX,
    desktopMinY,
    desktopMaxY,
    onFocus,
    onUpdateBounds,
    onToggleMaximize,
    updateSnapPreviewZone,
  });
  latestRef.current = {
    windowState,
    isMobileMode,
    canMaximize,
    effectiveIsMaximized,
    effectiveTitleBarHeight,
    desktopMinX,
    desktopMaxX,
    desktopMinY,
    desktopMaxY,
    onFocus,
    onUpdateBounds,
    onToggleMaximize,
    updateSnapPreviewZone,
  };

  // Native DOM listeners on titleBarRef ensure merged React Portal tab bars (like File Explorer)
  // still drag and double-click-maximize the window cleanly.
  useEffect(() => {
    const titleEl = titleBarRef.current;
    if (!titleEl) return;

    const NO_DRAG_SELECTOR =
      'button, input, textarea, select, a, [role="tab"], [data-window-no-drag]';

    const onNativePointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest(NO_DRAG_SELECTOR)) return;

      const {
        windowState: ws,
        isMobileMode: mobileLocked,
        effectiveIsMaximized: wasMax,
        canMaximize: canMax,
        onFocus: focusWin,
        updateSnapPreviewZone: setSnapZone,
      } = latestRef.current;
      focusWin();
      if (mobileLocked) return;
      setIsInteracting(true);
      setSnapZone(null);

      try {
        titleEl.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }

      const wasSnapped = canMax && !wasMax ? ws.snappedSide || null : null;
      const restoreSource = ws.restoreBounds;

      dragRef.current = {
        active: true,
        startX: e.clientX,
        startY: e.clientY,
        origX: ws.x,
        origY: ws.y,
        wasMaximized: wasMax,
        wasSnapped,
        restoredWidth: restoreSource?.width ?? ws.width,
        restoredHeight: restoreSource?.height ?? ws.height,
        hasUnmaximized: false,
      };
    };

    const onNativeDblClick = (e: MouseEvent) => {
      if (latestRef.current.isMobileMode || !latestRef.current.canMaximize) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest(NO_DRAG_SELECTOR)) return;
      latestRef.current.onToggleMaximize();
    };

    titleEl.addEventListener("pointerdown", onNativePointerDown);
    titleEl.addEventListener("dblclick", onNativeDblClick);
    return () => {
      titleEl.removeEventListener("pointerdown", onNativePointerDown);
      titleEl.removeEventListener("dblclick", onNativeDblClick);
    };
  }, []);

  // Global pointermove / pointerup listeners for 60fps direct-DOM drag & resize without parent re-renders
  useEffect(() => {
    if (!isInteracting) return;

    document.documentElement.classList.add("window-interacting");

    const applySectionBoundsToDom = (bounds: Partial<AppWindowState>) => {
      const el = sectionRef.current;
      if (!el) return;
      if (typeof bounds.x === "number") el.style.left = `${bounds.x}px`;
      if (typeof bounds.y === "number") el.style.top = `${bounds.y}px`;
      if (typeof bounds.width === "number") el.style.width = `${bounds.width}px`;
      if (typeof bounds.height === "number") el.style.height = `${bounds.height}px`;
    };

    const detectSnapZone = (
      clientX: number,
      clientY: number,
      minX: number,
      maxX: number,
      minY: number,
      canMax: boolean,
    ): AeroSnapZone => {
      if (!canMax) return null;
      if (clientX <= minX + 18) return "left";
      if (clientX >= maxX - 18) return "right";
      if (clientY <= minY + 14) return "top";
      return null;
    };

    const onWindowPointerMove = (e: PointerEvent) => {
      const {
        windowState: ws,
        canMaximize: canMax,
        effectiveTitleBarHeight: barH,
        desktopMinX: minX,
        desktopMaxX: maxX,
        desktopMinY: minY,
        desktopMaxY: maxY,
        onUpdateBounds: updateBounds,
        updateSnapPreviewZone: setSnapZone,
      } = latestRef.current;

      const drag = dragRef.current;
      if (drag && drag.active) {
        const dx = e.clientX - drag.startX;
        const dy = e.clientY - drag.startY;

        if ((drag.wasMaximized || drag.wasSnapped) && !drag.hasUnmaximized) {
          if (Math.hypot(dx, dy) < 6) return;
          const availableW = maxX - minX;
          const availableH = maxY - minY;
          const targetW = Math.min(drag.restoredWidth, availableW - 16);
          const targetH = Math.min(drag.restoredHeight, availableH - 16);
          const newX = Math.max(minX, Math.min(e.clientX - targetW / 2, maxX - targetW));
          const newY = Math.max(minY, Math.min(e.clientY - Math.round(barH / 2), maxY - 40));
          drag.origX = newX;
          drag.origY = newY;
          drag.startX = e.clientX;
          drag.startY = e.clientY;
          drag.hasUnmaximized = true;
          const unmaxBounds: Partial<AppWindowState> = {
            isMaximized: false,
            snappedSide: null,
            restoreBounds: null,
            x: newX,
            y: newY,
            width: targetW,
            height: targetH,
          };
          liveBoundsRef.current = { x: newX, y: newY, width: targetW, height: targetH };
          applySectionBoundsToDom(liveBoundsRef.current);
          updateBounds(unmaxBounds);
          setSnapZone(detectSnapZone(e.clientX, e.clientY, minX, maxX, minY, canMax));
          return;
        }

        const activeW = liveBoundsRef.current?.width ?? ws.width;
        const nextX = Math.max(minX - activeW + 120, Math.min(drag.origX + dx, maxX - 120));
        const nextY = Math.max(minY, Math.min(drag.origY + dy, maxY - 36));
        liveBoundsRef.current = { ...liveBoundsRef.current, x: nextX, y: nextY };
        applySectionBoundsToDom(liveBoundsRef.current);
        setSnapZone(detectSnapZone(e.clientX, e.clientY, minX, maxX, minY, canMax));
      }

      const r = resizeRef.current;
      if (r) {
        const dx = e.clientX - r.startX;
        const dy = e.clientY - r.startY;

        let nextX = r.origX;
        let nextY = r.origY;
        let nextW = r.origW;
        let nextH = r.origH;

        const minW = Math.min(MIN_WIDTH, maxX - minX);
        const minH = Math.min(MIN_HEIGHT, maxY - minY);

        if (r.dir.includes("e")) {
          nextW = Math.max(minW, Math.min(r.origW + dx, maxX - r.origX));
        }
        if (r.dir.includes("s")) {
          nextH = Math.max(minH, Math.min(r.origH + dy, maxY - r.origY));
        }
        if (r.dir.includes("w")) {
          const rawW = r.origW - dx;
          const clampedW = Math.max(minW, Math.min(rawW, r.origX + r.origW - minX));
          nextX = r.origX + (r.origW - clampedW);
          nextW = clampedW;
        }
        if (r.dir.includes("n")) {
          const rawH = r.origH - dy;
          const clampedH = Math.max(minH, Math.min(rawH, r.origY + r.origH - minY));
          nextY = r.origY + (r.origH - clampedH);
          nextH = clampedH;
        }

        liveBoundsRef.current = {
          x: nextX,
          y: nextY,
          width: nextW,
          height: nextH,
          snappedSide: null,
          restoreBounds: null,
        };
        applySectionBoundsToDom(liveBoundsRef.current);
      }
    };

    const onWindowPointerEnd = () => {
      const drag = dragRef.current;
      const resize = resizeRef.current;
      if (drag?.active || resize) {
        const {
          desktopMinX: minX,
          desktopMaxX: maxX,
          desktopMinY: minY,
          desktopMaxY: maxY,
          windowState: ws,
          onUpdateBounds: updateBounds,
        } = latestRef.current;
        const pendingBounds = liveBoundsRef.current;
        liveBoundsRef.current = null;

        if (drag?.active) {
          const zone = snapPreviewZoneRef.current;
          latestRef.current.updateSnapPreviewZone(null);

          if (zone && latestRef.current.canMaximize) {
            const availW = Math.max(320, maxX - minX);
            const availH = Math.max(240, maxY - minY);
            const restoreBounds = ws.restoreBounds ?? {
              x: Math.max(minX, Math.min(pendingBounds?.x ?? drag.origX, maxX - 160)),
              y: Math.max(minY, Math.min(pendingBounds?.y ?? drag.origY, maxY - 80)),
              width: drag.restoredWidth,
              height: drag.restoredHeight,
            };

            if (zone === "top") {
              updateBounds({
                isMaximized: true,
                snappedSide: null,
                restoreBounds: null,
                x: restoreBounds.x,
                y: restoreBounds.y,
                width: restoreBounds.width,
                height: restoreBounds.height,
              });
            } else if (zone === "left") {
              const halfW = Math.floor(availW / 2);
              updateBounds({
                isMaximized: false,
                snappedSide: "left",
                restoreBounds,
                x: minX,
                y: minY,
                width: halfW,
                height: availH,
              });
            } else if (zone === "right") {
              const leftHalfW = Math.floor(availW / 2);
              const rightHalfW = availW - leftHalfW;
              updateBounds({
                isMaximized: false,
                snappedSide: "right",
                restoreBounds,
                x: minX + leftHalfW,
                y: minY,
                width: rightHalfW,
                height: availH,
              });
            }
          } else if (pendingBounds) {
            updateBounds(pendingBounds);
          }
          drag.active = false;
        } else if (resize && pendingBounds) {
          updateBounds(pendingBounds);
        }
        resizeRef.current = null;
        document.documentElement.classList.remove(
          "window-interacting",
          "window-resizing-ns",
          "window-resizing-ew",
          "window-resizing-nwse",
          "window-resizing-nesw",
        );
        setIsInteracting(false);
      }
    };

    window.addEventListener("pointermove", onWindowPointerMove);
    window.addEventListener("pointerup", onWindowPointerEnd);
    window.addEventListener("pointercancel", onWindowPointerEnd);
    window.addEventListener("blur", onWindowPointerEnd);
    return () => {
      document.documentElement.classList.remove(
        "window-interacting",
        "window-resizing-ns",
        "window-resizing-ew",
        "window-resizing-nwse",
        "window-resizing-nesw",
      );
      latestRef.current.updateSnapPreviewZone(null);
      window.removeEventListener("pointermove", onWindowPointerMove);
      window.removeEventListener("pointerup", onWindowPointerEnd);
      window.removeEventListener("pointercancel", onWindowPointerEnd);
      window.removeEventListener("blur", onWindowPointerEnd);
    };
  }, [isInteracting]);

  // Compute displayed geometry
  const maxWidth = Math.max(320, desktopMaxX - desktopMinX);
  const maxHeight = Math.max(240, desktopMaxY - desktopMinY);
  const effectiveSnappedSide =
    canMaximize && !effectiveIsMaximized ? windowState.snappedSide : null;
  const leftHalfWidth = Math.floor(maxWidth / 2);
  const rightHalfWidth = maxWidth - leftHalfWidth;

  const computedLeft = effectiveIsMaximized
    ? desktopMinX
    : effectiveSnappedSide === "left"
      ? desktopMinX
      : effectiveSnappedSide === "right"
        ? desktopMinX + leftHalfWidth
        : Math.max(
            desktopMinX - windowState.width + 120,
            Math.min(windowState.x, desktopMaxX - 120),
          );
  const computedTop =
    effectiveIsMaximized || effectiveSnappedSide
      ? desktopMinY
      : Math.max(desktopMinY, Math.min(windowState.y, Math.max(desktopMinY, desktopMaxY - 36)));
  const computedWidth = effectiveIsMaximized
    ? maxWidth
    : effectiveSnappedSide === "left"
      ? leftHalfWidth
      : effectiveSnappedSide === "right"
        ? rightHalfWidth
        : Math.min(windowState.width, maxWidth);
  const computedHeight =
    effectiveIsMaximized || effectiveSnappedSide
      ? maxHeight
      : Math.min(windowState.height, maxHeight);

  const handleResizePointerDown = useCallback(
    (dir: ResizeDirection, e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 || effectiveIsMaximized || isMobileMode) return;
      e.preventDefault();
      e.stopPropagation();
      onFocus();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
      const cursorClass =
        dir === "n" || dir === "s"
          ? "window-resizing-ns"
          : dir === "e" || dir === "w"
            ? "window-resizing-ew"
            : dir === "nw" || dir === "se"
              ? "window-resizing-nwse"
              : "window-resizing-nesw";
      document.documentElement.classList.add(cursorClass);
      setIsInteracting(true);

      resizeRef.current = {
        dir,
        startX: e.clientX,
        startY: e.clientY,
        origX: computedLeft,
        origY: computedTop,
        origW: computedWidth,
        origH: computedHeight,
      };
    },
    [
      effectiveIsMaximized,
      isMobileMode,
      computedLeft,
      computedTop,
      computedWidth,
      computedHeight,
      onFocus,
    ],
  );

  const snapPreviewRect = useMemo(() => {
    if (!snapPreviewZone || isMobileMode) return null;
    const pad = 6;
    const availW = Math.max(320, desktopMaxX - desktopMinX);
    const availH = Math.max(240, desktopMaxY - desktopMinY);
    if (snapPreviewZone === "top") {
      return {
        left: desktopMinX + pad,
        top: desktopMinY + pad,
        width: Math.max(120, availW - pad * 2),
        height: Math.max(120, availH - pad * 2),
      };
    }
    const leftW = Math.floor(availW / 2);
    if (snapPreviewZone === "left") {
      return {
        left: desktopMinX + pad,
        top: desktopMinY + pad,
        width: Math.max(120, leftW - Math.round(pad * 1.5)),
        height: Math.max(120, availH - pad * 2),
      };
    }
    return {
      left: desktopMinX + leftW + Math.round(pad * 0.5),
      top: desktopMinY + pad,
      width: Math.max(120, availW - leftW - Math.round(pad * 1.5)),
      height: Math.max(120, availH - pad * 2),
    };
  }, [snapPreviewZone, isMobileMode, desktopMinX, desktopMaxX, desktopMinY, desktopMaxY]);

  const resizeHandles: Array<{ dir: ResizeDirection; className: string; cursor: string }> = [
    { dir: "n", className: "-top-[5px] left-3 right-3 h-[9px] z-[120]", cursor: "ns-resize" },
    { dir: "s", className: "-bottom-[5px] left-3 right-3 h-[10px] z-[120]", cursor: "ns-resize" },
    { dir: "w", className: "-left-[5px] top-3 bottom-3 w-[10px] z-[120]", cursor: "ew-resize" },
    { dir: "e", className: "-right-[5px] top-3 bottom-3 w-[10px] z-[120]", cursor: "ew-resize" },
    { dir: "nw", className: "-top-[6px] -left-[6px] w-4 h-4 z-[121]", cursor: "nwse-resize" },
    { dir: "ne", className: "-top-[6px] -right-[6px] w-4 h-4 z-[121]", cursor: "nesw-resize" },
    { dir: "sw", className: "-bottom-[6px] -left-[6px] w-4 h-4 z-[121]", cursor: "nesw-resize" },
    { dir: "se", className: "-bottom-[6px] -right-[6px] w-4 h-4 z-[121]", cursor: "nwse-resize" },
  ];

  const isWeatherRoute = tab.route === "/weather" || tab.route.startsWith("/weather/");
  const isClockRoute = tab.route === "/clock" || tab.route.startsWith("/clock/");
  const isProjectOdionRoute =
    tab.route === "/project-odion" || tab.route.startsWith("/project-odion/");

  const isEmbeddedOrFullWinRoute =
    isWin32Window ||
    tab.route === "/craftmine" ||
    tab.route === "/photopea" ||
    tab.route === "/what-beats-rock" ||
    tab.route === "/yt-quicksaves" ||
    tab.route === "/infinite-crafts" ||
    tab.route === "/design-next-iphone" ||
    tab.route === "/sandbox" ||
    tab.route === "/spotify" ||
    tab.route === "/eaglercraft" ||
    tab.route === "/google-workspace" ||
    tab.route === "/element" ||
    tab.route === "/cleanup-recovery" ||
    tab.route === "/cleanup-recovery-win32" ||
    tab.route === "/registry-editor" ||
    tab.route === "/local-security-policy" ||
    tab.route === "/control-panel";

  const isCustomRouteFull =
    isEmbeddedOrFullWinRoute ||
    tab.route === "/calculator" ||
    tab.route.startsWith("/calculator/") ||
    tab.route === "/calculator-win32" ||
    tab.route.startsWith("/calculator-win32/") ||
    tab.route.startsWith("/draws/") ||
    tab.route === "/html-writer" ||
    tab.route.startsWith("/html-writer/") ||
    tab.route === "/pc-settings" ||
    tab.route.startsWith("/pc-settings/") ||
    tab.route === "/settings" ||
    tab.route.startsWith("/settings/") ||
    tab.route === "/settings-uwp" ||
    tab.route.startsWith("/settings-uwp/") ||
    tab.route === "/notepad" ||
    tab.route.startsWith("/notepad/") ||
    tab.route === "/file-explorer" ||
    tab.route.startsWith("/file-explorer/") ||
    tab.route === "/files-new" ||
    tab.route.startsWith("/files-new/") ||
    tab.route === "/task-manager" ||
    tab.route.startsWith("/task-manager/") ||
    tab.route === "/direct-command" ||
    tab.route.startsWith("/direct-command/") ||
    isPhotosRoute ||
    isSearchRoute ||
    isFeedbackRoute ||
    isWeatherRoute ||
    isClockRoute ||
    isProjectOdionRoute;

  const baseWinRoute = (tab.route || "/").split(/[?#]/)[0].toLowerCase();
  const isDiscoverRoute =
    baseWinRoute === "/" || baseWinRoute === "/home" || baseWinRoute === "/home-preview";
  const showEmbeddedSidebar = Boolean(
    settings.windowsMode &&
    renderWindowSidebar &&
    !isWindowSidebarExcludedRoute(tab.route) &&
    !(isDiscoverRoute && !settings.discoverFunctional),
  );
  const showTitleBarHamburger =
    showEmbeddedSidebar ||
    (settings.windowsMode && (isWeatherRoute || isPhotosRoute || isClockRoute));
  const isCompactWindow = isMobileMode || computedWidth < 680;
  const embeddedSidebarNode = showEmbeddedSidebar
    ? renderWindowSidebar?.({
        isCompactWindow,
        isDrawerOpen: isWinSidebarDrawerOpen,
        onCloseDrawer: () => setIsWinSidebarDrawerOpen(false),
        isCollapsed: isWinSidebarCollapsed,
        onToggleCollapse: toggleWinSidebarCollapse,
      })
    : null;

  return (
    <motion.section
      ref={sectionRef}
      role="dialog"
      aria-label={tab.title}
      aria-hidden={effectiveIsMinimized || isHiddenOnDesktop}
      data-window-id={tab.id}
      data-window-frame="true"
      data-window-hidden={isHiddenOnDesktop ? "true" : "false"}
      data-window-active={isActive && !isHiddenOnDesktop ? "true" : "false"}
      data-metro-fullscreen={isMetroFullscreen ? "true" : "false"}
      onPointerDownCapture={(e) => {
        if (!isHiddenOnDesktop) onFocus();
        if (
          isMetroFullscreen &&
          (typeof e.button !== "number" || e.button === 0) &&
          typeof e.clientY === "number" &&
          e.clientY <= 26 &&
          !(e.target as HTMLElement | null)?.closest(
            'button, a, input, textarea, select, [role="button"], [role="tab"], [data-metro-pull-close-zone]',
          )
        ) {
          beginMetroPull(e.clientY);
        }
      }}
      initial={
        reduceMotion
          ? false
          : {
              opacity: isHiddenOnDesktop ? 0 : 1,
              scale: isMetroFullscreen ? 0.96 : isMobileMode ? 0.96 : 0.86,
              y: isMetroFullscreen ? 0 : isMobileMode ? 12 : 16,
              left: computedLeft,
              top: computedTop,
              width: computedWidth,
              height: computedHeight,
            }
      }
      animate={
        isHiddenOnDesktop
          ? {
              opacity: 0,
              scale: 1,
              y: 0,
              left: computedLeft,
              top: computedTop,
              width: computedWidth,
              height: computedHeight,
            }
          : effectiveIsMinimized
            ? {
                opacity: 0,
                scale: 0.72,
                y: 110,
                left: computedLeft,
                top: computedTop,
                width: computedWidth,
                height: computedHeight,
              }
            : {
                opacity: 1,
                scale:
                  isMetroFullscreen && metroPullY > 0
                    ? Math.max(0.74, 1 - metroPullY * 0.00085)
                    : 1,
                y: isMetroFullscreen && metroPullY > 0 ? metroPullY * 0.85 : 0,
                left: computedLeft,
                top: computedTop,
                width: computedWidth,
                height: computedHeight,
              }
      }
      exit={
        reduceMotion
          ? undefined
          : {
              opacity: 0,
              scale: isMetroFullscreen ? 0.92 : isMobileMode ? 0.96 : 0.84,
              y: isMetroFullscreen ? 48 : 14,
              transition: { duration: 0.18, ease: [0.4, 0, 1, 1] },
            }
      }
      transition={
        reduceMotion || isInteracting || isHiddenOnDesktop || metroPullY > 0
          ? { duration: 0 }
          : { duration: 0.25, ease: [0.16, 1, 0.3, 1] }
      }
      style={{
        position: "fixed",
        zIndex: isHiddenOnDesktop
          ? 1
          : isMetroFullscreen
            ? Math.max(windowState.zIndex, 180)
            : windowState.zIndex,
        transformOrigin: "center center",
      }}
      className={`overflow-visible select-text ${
        effectiveIsMinimized || isHiddenOnDesktop ? "pointer-events-none" : "pointer-events-auto"
      } ${isInteracting || metroPullY > 0 ? "select-none" : ""}`}
    >
      {/* 8-Direction Resize Handles when restored (straddle perimeter outside clipped frame) */}
      {!isMetroFullscreen &&
        !effectiveIsMaximized &&
        !isMobileMode &&
        resizeHandles.map((handle) => (
          <div
            key={handle.dir}
            data-window-resize={handle.dir}
            data-window-no-drag="true"
            onPointerDown={(e) => handleResizePointerDown(handle.dir, e)}
            style={{ cursor: handle.cursor, backgroundColor: "rgba(0, 0, 0, 0.001)" }}
            className={`absolute ${handle.className} pointer-events-auto select-none touch-none`}
          />
        ))}

      <div
        data-window-active={isActive ? "true" : "false"}
        data-window-interacting={isInteracting ? "true" : "false"}
        data-window-minimized={effectiveIsMinimized ? "true" : "false"}
        data-window-snapped={effectiveSnappedSide || "none"}
        data-window-frame-style={isWin32Window ? "win32" : "winui"}
        className={`${
          isWin32Window ? "win32-window-frame" : "windows-mica-frame"
        } relative w-full h-full flex flex-col overflow-hidden ${
          isMetroFullscreen || effectiveIsMaximized || isMobileMode
            ? "rounded-none border-0"
            : isWin32Window || isSettingsUwpRoute
              ? isActive
                ? "rounded-none border border-[#707070]"
                : "rounded-none border border-[#aaaaaa]"
              : effectiveSnappedSide
                ? "rounded-none border border-black/15 dark:border-white/[0.14]"
                : "rounded-[10px] border border-black/15 dark:border-white/[0.14]"
        } ${
          isMetroFullscreen
            ? "shadow-none"
            : isWin32Window
              ? isActive
                ? "shadow-[0_14px_34px_rgba(0,0,0,0.36)]"
                : "shadow-[0_4px_14px_rgba(0,0,0,0.2)]"
              : isActive
                ? "shadow-[0_24px_64px_rgba(0,0,0,0.48),0_4px_16px_rgba(0,0,0,0.22)] ring-1 ring-black/5 dark:ring-white/[0.08]"
                : "shadow-[0_12px_36px_rgba(0,0,0,0.28)]"
        } ${isInteracting ? "select-none" : "transition-[border-radius,box-shadow] duration-200"}`}
      >
        {/* Windows 8 Metro Full-Screen Top Pull-Down-to-Close Bar OR Windows 11 Title Bar */}
        {isMetroFullscreen ? (
          <div
            data-metro-pull-close-zone="true"
            onPointerDown={(e) => {
              if (typeof e.button === "number" && e.button !== 0) return;
              if ((e.target as HTMLElement | null)?.closest("button")) return;
              e.stopPropagation();
              onFocus();
              beginMetroPull(typeof e.clientY === "number" ? e.clientY : 0);
            }}
            title="Drag down from the top to close"
            className="group/metro absolute top-0 left-0 right-0 z-[150] h-[16px] flex items-center justify-center cursor-grab active:cursor-grabbing select-none pointer-events-auto touch-none"
          >
            {showEmbeddedSidebar && isCompactWindow && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsWinSidebarDrawerOpen((prev) => !prev);
                }}
                aria-label={isWinSidebarDrawerOpen ? "Close navigation" : "Open navigation"}
                className="absolute left-1.5 top-0.5 w-6 h-[13px] rounded-[3px] flex items-center justify-center bg-black/25 text-white opacity-0 group-hover/metro:opacity-100 focus:opacity-100 hover:bg-black/45 transition-opacity cursor-pointer border-none"
              >
                <FluentAdaptiveIcon
                  glyph="navigation"
                  legacy={<Menu className="w-3 h-3" />}
                  className="w-3 h-3"
                />
              </button>
            )}
            <span
              aria-hidden="true"
              className="w-12 h-[2.5px] rounded-full bg-black/25 dark:bg-white/35 opacity-55 group-hover/metro:opacity-95 transition-opacity pointer-events-none"
            />
            <div className="absolute right-1.5 top-0.5 flex items-center gap-0.5 opacity-0 group-hover/metro:opacity-100 group-focus-within/metro:opacity-100 transition-opacity">
              {isSettingsUwpRoute && !isMobileMode && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onMinimize();
                    }}
                    aria-label={`Minimize ${tab.title}`}
                    className="w-6 h-[13px] rounded-none flex items-center justify-center bg-black/35 text-white hover:bg-black/55 transition-colors cursor-pointer border-none"
                  >
                    <FluentAdaptiveIcon
                      glyph="subtract"
                      legacy={<Minus className="w-2.5 h-2.5 stroke-[2]" />}
                      className="w-2.5 h-2.5"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleMaximize();
                    }}
                    aria-label={`Restore ${tab.title}`}
                    className="w-6 h-[13px] rounded-none flex items-center justify-center bg-black/35 text-white hover:bg-black/55 transition-colors cursor-pointer border-none"
                  >
                    <FluentAdaptiveIcon
                      glyph="windowMultiple"
                      legacy={
                        <svg
                          className="w-2.5 h-2.5"
                          viewBox="0 0 12 12"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.2"
                        >
                          <rect x="1.5" y="3.5" width="7" height="7" />
                          <path d="M3.5 3.5V1.5h7v7h-2" />
                        </svg>
                      }
                      className="w-2.5 h-2.5"
                    />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onClose();
                }}
                aria-label={`Close ${tab.title}`}
                className="w-6 h-[13px] rounded-none flex items-center justify-center bg-black/35 text-white hover:bg-[#c42b1c] transition-colors cursor-pointer border-none"
              >
                <FluentAdaptiveIcon
                  glyph="dismiss"
                  legacy={<X className="w-2.5 h-2.5 stroke-[2]" />}
                  className="w-2.5 h-2.5"
                />
              </button>
            </div>
          </div>
        ) : isTitleBarlessRoute ? (
          <div
            ref={titleBarRef}
            className={`absolute top-0 left-0 right-0 z-30 h-[32px] flex items-start justify-between select-none pointer-events-none ${
              isActive ? "text-[#111827] dark:text-white" : "text-[#6b7280] dark:text-[#9ca3af]"
            }`}
          >
            <div className="flex-1 h-[24px] pointer-events-auto cursor-default" />
            <div className="flex items-stretch justify-end h-[32px] shrink-0 pointer-events-auto">
              {!isMobileMode && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onMinimize();
                  }}
                  aria-label={`Minimize ${tab.title}`}
                  className="w-[42px] h-full flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] active:bg-black/10 dark:active:bg-white/15 transition-colors cursor-pointer border-none"
                >
                  <FluentAdaptiveIcon
                    glyph="subtract"
                    legacy={<Minus className="w-3.5 h-3.5 stroke-[1.75]" />}
                    className="w-3.5 h-3.5"
                  />
                </button>
              )}

              {canMaximize && !isMobileMode && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleMaximize();
                  }}
                  aria-label={
                    effectiveIsMaximized ? `Restore ${tab.title}` : `Maximize ${tab.title}`
                  }
                  className="w-[42px] h-full flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] active:bg-black/10 dark:active:bg-white/15 transition-colors cursor-pointer border-none"
                >
                  {effectiveIsMaximized ? (
                    <FluentAdaptiveIcon
                      glyph="windowMultiple"
                      legacy={
                        <svg
                          className="w-3 h-3"
                          viewBox="0 0 12 12"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.2"
                        >
                          <rect x="1.5" y="3.5" width="7" height="7" rx="1" />
                          <path d="M3.5 3.5V2.5a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H8.5" />
                        </svg>
                      }
                      className="w-3.5 h-3.5"
                    />
                  ) : (
                    <FluentAdaptiveIcon
                      glyph="square"
                      legacy={<Square className="w-3 h-3 stroke-[1.75]" />}
                      className="w-3.5 h-3.5"
                    />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onClose();
                }}
                aria-label={`Close ${tab.title}`}
                className={`${isMobileMode ? "w-[48px]" : "w-[44px]"} h-full flex items-center justify-center hover:bg-[#c42b1c] hover:text-white active:bg-[#b32619] active:text-white transition-colors cursor-pointer border-none`}
              >
                <FluentAdaptiveIcon
                  glyph="dismiss"
                  legacy={<X className="w-3.5 h-3.5 stroke-[1.8]" />}
                  className="w-3.5 h-3.5"
                />
              </button>
            </div>
          </div>
        ) : isWin32Window ? (
          <div
            ref={titleBarRef}
            data-win32-titlebar="true"
            style={{
              height: `${effectiveTitleBarHeight}px`,
              backgroundColor: "#ffffff",
            }}
            className={`relative z-10 shrink-0 flex items-center justify-between pl-2.5 pr-0 border-b border-[#dadada] select-none cursor-default ${
              isActive ? "text-[#111111]" : "text-[#7a7a7a]"
            }`}
          >
            {/* Left: Classic Win32 16px App Icon + Optional Back + Crisp Title */}
            <div className="flex items-center gap-2 min-w-0 flex-1 h-full pr-2">
              {canGoBack && onGoBack && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onGoBack();
                  }}
                  aria-label="Back in window"
                  className="w-6 h-6 rounded-none flex items-center justify-center hover:bg-[#e5e5e5] active:bg-[#cacacb] text-current transition-colors cursor-default shrink-0 border-none"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
              )}
              <div className="w-4 h-4 flex items-center justify-center shrink-0">
                <TabIcon
                  route={tab.route}
                  active={isActive}
                  dynamicIcons={false}
                  className="w-4 h-4 shrink-0"
                />
              </div>
              <span className="text-[12px] font-normal truncate leading-none tracking-normal">
                {tab.title}
              </span>
            </div>

            {/* Right: Classic Win32 Sharp Rectangular Caption Buttons */}
            <div className="flex items-stretch justify-end h-full shrink-0">
              {!isMobileMode && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onMinimize();
                  }}
                  aria-label={`Minimize ${tab.title}`}
                  className="w-[46px] h-full rounded-none flex items-center justify-center text-current hover:bg-[#e5e5e5] active:bg-[#cacacb] transition-colors cursor-default border-none"
                >
                  <svg className="w-2.5 h-2.5" viewBox="0 0 10 10" aria-hidden="true">
                    <line x1="0" y1="5" x2="10" y2="5" stroke="currentColor" strokeWidth="1" />
                  </svg>
                </button>
              )}

              {canMaximize && !isMobileMode && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleMaximize();
                  }}
                  aria-label={
                    effectiveIsMaximized ? `Restore ${tab.title}` : `Maximize ${tab.title}`
                  }
                  className="w-[46px] h-full rounded-none flex items-center justify-center text-current hover:bg-[#e5e5e5] active:bg-[#cacacb] transition-colors cursor-default border-none"
                >
                  {effectiveIsMaximized ? (
                    <svg
                      className="w-2.5 h-2.5"
                      viewBox="0 0 10 10"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1"
                      aria-hidden="true"
                    >
                      <rect x="0.5" y="2.5" width="7" height="7" />
                      <polyline points="2.5,2.5 2.5,0.5 9.5,0.5 9.5,7.5 7.5,7.5" />
                    </svg>
                  ) : (
                    <svg
                      className="w-2.5 h-2.5"
                      viewBox="0 0 10 10"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1"
                      aria-hidden="true"
                    >
                      <rect x="0.5" y="0.5" width="9" height="9" />
                    </svg>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onClose();
                }}
                aria-label={`Close ${tab.title}`}
                className={`${isMobileMode ? "w-[48px]" : "w-[46px]"} h-full rounded-none flex items-center justify-center text-current hover:bg-[#e81123] hover:text-white active:bg-[#f1707a] active:text-white transition-colors cursor-default border-none`}
              >
                <svg
                  className="w-2.5 h-2.5"
                  viewBox="0 0 10 10"
                  stroke="currentColor"
                  strokeWidth="1.15"
                  aria-hidden="true"
                >
                  <line x1="1" y1="1" x2="9" y2="9" />
                  <line x1="9" y1="1" x2="1" y2="9" />
                </svg>
              </button>
            </div>
          </div>
        ) : (
          <div
            ref={titleBarRef}
            style={{
              height: `${effectiveTitleBarHeight}px`,
              ...getWindowSidebarSurfaceStyle(settings.theme),
            }}
            className={`relative z-30 shrink-0 flex items-center justify-between pl-2.5 pr-0 select-none cursor-default ${
              isActive ? "text-[#111827] dark:text-white" : "text-[#6b7280] dark:text-[#9ca3af]"
            }`}
          >
            {/* Left: Hamburger (left edge) + optional Back + Merged Tab Bar OR App Icon + Title */}
            <div
              className={`flex items-center gap-1.5 min-w-0 h-full pr-2 ${
                isCompactWindow ? "shrink-0 max-w-[44%]" : "flex-1"
              }`}
            >
              {showTitleBarHamburger && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isCompactWindow) {
                      setIsWinSidebarDrawerOpen((prev) => !prev);
                    } else {
                      toggleWinSidebarCollapse();
                    }
                  }}
                  aria-label={
                    isCompactWindow
                      ? isWinSidebarDrawerOpen
                        ? "Close navigation"
                        : "Open navigation"
                      : isWinSidebarCollapsed
                        ? "Expand navigation"
                        : "Collapse navigation"
                  }
                  className="w-8 h-8 rounded-[5px] flex items-center justify-center hover:bg-black/[0.07] dark:hover:bg-white/[0.09] active:bg-black/10 dark:active:bg-white/15 text-current transition-colors cursor-pointer shrink-0 border-none"
                >
                  <FluentAdaptiveIcon
                    glyph="navigation"
                    legacy={<Menu className="w-4 h-4 stroke-[1.75]" />}
                    className="w-4 h-4"
                  />
                </motion.button>
              )}
              {canGoBack && onGoBack && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onGoBack();
                  }}
                  aria-label="Back in window"
                  className="w-6 h-6 rounded-[5px] flex items-center justify-center hover:bg-black/[0.07] dark:hover:bg-white/[0.09] text-current transition-colors cursor-pointer shrink-0 border-none"
                >
                  <FluentAdaptiveIcon
                    glyph="arrowLeft"
                    legacy={<ArrowLeft className="w-3.5 h-3.5" />}
                    className="w-3.5 h-3.5"
                  />
                </button>
              )}
              {hasMergedTabBar ? (
                <div
                  ref={setTitleBarSlotEl}
                  className="flex-1 min-w-0 h-full flex items-end pt-1"
                />
              ) : (
                <>
                  <div className="w-4 h-4 flex items-center justify-center shrink-0 ml-0.5">
                    <TabIcon
                      route={tab.route}
                      active={isActive}
                      dynamicIcons={dynamicIcons}
                      className="w-4 h-4 shrink-0"
                    />
                  </div>
                  <span className="text-[12px] font-medium truncate leading-none">{tab.title}</span>
                </>
              )}
            </div>

            {/* Optional Center Title Bar Portal Slot (e.g., Settings centered search box) */}
            {!hasMergedTabBar && (
              <div
                ref={setTitleBarCenterSlotEl}
                data-window-titlebar-center="true"
                className={
                  isCompactWindow
                    ? "empty:hidden flex-1 min-w-0 max-w-[260px] mx-1.5 flex items-center justify-center"
                    : "empty:hidden absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(360px,calc(100%-320px))] flex items-center justify-center z-20"
                }
              />
            )}

            {/* Right: Windows 11 Caption Controls (Mobile mode hides Minimize & Maximize/Restore) */}
            <div className="flex items-stretch justify-end h-full shrink-0">
              {!isMobileMode && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onMinimize();
                  }}
                  aria-label={`Minimize ${tab.title}`}
                  className="w-[42px] h-full flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] active:bg-black/10 dark:active:bg-white/15 transition-colors cursor-pointer border-none"
                >
                  <FluentAdaptiveIcon
                    glyph="subtract"
                    legacy={<Minus className="w-3.5 h-3.5 stroke-[1.75]" />}
                    className="w-3.5 h-3.5"
                  />
                </button>
              )}

              {canMaximize && !isMobileMode && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleMaximize();
                  }}
                  aria-label={
                    effectiveIsMaximized ? `Restore ${tab.title}` : `Maximize ${tab.title}`
                  }
                  className="w-[42px] h-full flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] active:bg-black/10 dark:active:bg-white/15 transition-colors cursor-pointer border-none"
                >
                  {effectiveIsMaximized ? (
                    <FluentAdaptiveIcon
                      glyph="windowMultiple"
                      legacy={
                        <svg
                          className="w-3 h-3"
                          viewBox="0 0 12 12"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.2"
                        >
                          <rect x="1.5" y="3.5" width="7" height="7" rx="1" />
                          <path d="M3.5 3.5V2.5a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H8.5" />
                        </svg>
                      }
                      className="w-3.5 h-3.5"
                    />
                  ) : (
                    <FluentAdaptiveIcon
                      glyph="square"
                      legacy={<Square className="w-3 h-3 stroke-[1.75]" />}
                      className="w-3.5 h-3.5"
                    />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onClose();
                }}
                aria-label={`Close ${tab.title}`}
                className={`${isMobileMode ? "w-[48px]" : "w-[44px]"} h-full flex items-center justify-center hover:bg-[#c42b1c] hover:text-white active:bg-[#b32619] active:text-white transition-colors cursor-pointer border-none`}
              >
                <FluentAdaptiveIcon
                  glyph="dismiss"
                  legacy={<X className="w-3.5 h-3.5 stroke-[1.8]" />}
                  className="w-3.5 h-3.5"
                />
              </button>
            </div>
          </div>
        )}

        {/* Window Workspace: Optional Embedded Sidebar + Scrollable Window Body */}
        <div
          style={{
            contentVisibility:
              (effectiveIsMinimized || isHiddenOnDesktop) && !isTaskViewOpen ? "hidden" : "visible",
          }}
          className="relative flex-1 min-h-0 flex overflow-hidden bg-transparent"
        >
          {showEmbeddedSidebar &&
            (isCompactWindow || settings.sidebarPosition !== "right") &&
            embeddedSidebarNode}

          <div className="relative flex-1 min-w-0 min-h-0 overflow-hidden">
            <div
              data-has-embedded-sidebar={showEmbeddedSidebar ? "true" : "false"}
              style={
                showEmbeddedSidebar ? getWindowMainContentSurfaceStyle(settings.theme) : undefined
              }
              className={`window-content-area w-full h-full ${
                hasMergedTabBar ||
                isPhotosRoute ||
                isSearchRoute ||
                isEmbeddedOrFullWinRoute ||
                tab.route === "/calculator" ||
                tab.route.startsWith("/calculator/") ||
                tab.route === "/sodver" ||
                tab.route.startsWith("/sodver/") ||
                tab.route === "/files-new" ||
                tab.route.startsWith("/files-new/") ||
                tab.route === "/task-manager" ||
                tab.route.startsWith("/task-manager/") ||
                tab.route === "/direct-command" ||
                tab.route.startsWith("/direct-command/") ||
                isWeatherRoute ||
                isClockRoute ||
                isSettingsUwpRoute
                  ? "overflow-hidden flex flex-col"
                  : "overflow-y-auto overflow-x-hidden"
              } relative ${
                showEmbeddedSidebar ? "rounded-tl-[8px]" : "bg-transparent"
              } ${isCustomRouteFull ? "p-0" : ""}`}
            >
              {!showLaunchSplash && (
                <div
                  style={{ zoom: uiScaleMult }}
                  className={`w-full ${
                    hasMergedTabBar ||
                    isPhotosRoute ||
                    isSearchRoute ||
                    isEmbeddedOrFullWinRoute ||
                    tab.route === "/calculator" ||
                    tab.route.startsWith("/calculator/") ||
                    tab.route === "/sodver" ||
                    tab.route.startsWith("/sodver/") ||
                    tab.route === "/files-new" ||
                    tab.route.startsWith("/files-new/") ||
                    tab.route === "/task-manager" ||
                    tab.route.startsWith("/task-manager/") ||
                    tab.route === "/direct-command" ||
                    tab.route.startsWith("/direct-command/") ||
                    isWeatherRoute ||
                    isClockRoute ||
                    isSettingsUwpRoute
                      ? "h-full overflow-hidden"
                      : "min-h-full"
                  } ${
                    tab.route === "/" ||
                    tab.route === "/home" ||
                    tab.route === "/news" ||
                    tab.route === "/updates" ||
                    tab.route.startsWith("/notes") ||
                    tab.route === "/write" ||
                    isEmbeddedOrFullWinRoute ||
                    tab.route === "/vlc" ||
                    tab.route === "/screenbox" ||
                    tab.route === "/screenbug" ||
                    isPhotosRoute ||
                    isSearchRoute ||
                    tab.route === "/gallery" ||
                    tab.route === "/draws" ||
                    tab.route.startsWith("/draws/") ||
                    tab.route === "/camera" ||
                    tab.route === "/calculator" ||
                    tab.route.startsWith("/calculator/") ||
                    tab.route === "/sodver" ||
                    tab.route.startsWith("/sodver/") ||
                    tab.route === "/weather" ||
                    tab.route.startsWith("/weather/") ||
                    isClockRoute ||
                    tab.route === "/html-writer" ||
                    tab.route.startsWith("/html-writer/") ||
                    tab.route === "/pc-settings" ||
                    tab.route.startsWith("/pc-settings/") ||
                    tab.route === "/settings" ||
                    tab.route.startsWith("/settings/") ||
                    isSettingsUwpRoute ||
                    tab.route === "/notepad" ||
                    tab.route.startsWith("/notepad/") ||
                    tab.route === "/file-explorer" ||
                    tab.route.startsWith("/file-explorer/") ||
                    tab.route === "/files-new" ||
                    tab.route.startsWith("/files-new/") ||
                    tab.route === "/task-manager" ||
                    tab.route.startsWith("/task-manager/") ||
                    tab.route === "/direct-command" ||
                    tab.route.startsWith("/direct-command/") ||
                    isFeedbackRoute ||
                    isProjectOdionRoute
                      ? "p-0 h-full"
                      : "px-4 sm:px-6 py-5 max-w-7xl mx-auto"
                  }`}
                >
                  <WindowTitleBarPortalContext.Provider
                    value={{
                      titleBarSlotEl,
                      titleBarCenterSlotEl,
                      isInsideWindowFrame: true,
                      isCompactWindow,
                      isWindowSidebarCollapsed: isWinSidebarCollapsed,
                      isWindowSidebarDrawerOpen: isWinSidebarDrawerOpen,
                      onToggleWindowSidebar: isCompactWindow
                        ? () => setIsWinSidebarDrawerOpen((prev) => !prev)
                        : toggleWinSidebarCollapse,
                      onCloseWindowSidebarDrawer: () => setIsWinSidebarDrawerOpen(false),
                    }}
                  >
                    {showEmbeddedSidebar ? (
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.div
                          key={tab.route}
                          initial={reduceMotion ? false : { opacity: 0, x: 40 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={reduceMotion ? undefined : { opacity: 0, x: -40 }}
                          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                          className="w-full h-full"
                        >
                          {renderBody ? renderBody() : children}
                        </motion.div>
                      </AnimatePresence>
                    ) : renderBody ? (
                      renderBody()
                    ) : (
                      children
                    )}
                  </WindowTitleBarPortalContext.Provider>
                </div>
              )}
            </div>
          </div>

          {showEmbeddedSidebar &&
            !isCompactWindow &&
            settings.sidebarPosition === "right" &&
            embeddedSidebarNode}
        </div>
        {showLaunchSplash && (
          <div
            role="status"
            aria-label={`Loading ${tab.title}`}
            className="absolute inset-0 z-[100] flex flex-col items-center justify-center gap-5"
            style={{
              backgroundColor: isWin32Window || settings.theme === "light" ? "#ffffff" : "#202020",
              backgroundImage: "none",
              opacity: 1,
              isolation: "isolate",
            }}
          >
            <StartMenuRouteIcon route={tab.route} className="w-16 h-16 shrink-0 drop-shadow-sm" />
            <SpinningRing size={34} ariaLabel={`Loading ${tab.title}`} />
          </div>
        )}
      </div>
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {snapPreviewRect && (
              <motion.div
                key="aero-snap-preview"
                data-aero-snap-preview={snapPreviewZone}
                aria-hidden="true"
                initial={
                  reduceMotion
                    ? {
                        opacity: 1,
                        left: snapPreviewRect.left,
                        top: snapPreviewRect.top,
                        width: snapPreviewRect.width,
                        height: snapPreviewRect.height,
                      }
                    : {
                        opacity: 0,
                        scale: 0.96,
                        left: snapPreviewRect.left,
                        top: snapPreviewRect.top,
                        width: snapPreviewRect.width,
                        height: snapPreviewRect.height,
                      }
                }
                animate={{
                  opacity: 1,
                  scale: 1,
                  left: snapPreviewRect.left,
                  top: snapPreviewRect.top,
                  width: snapPreviewRect.width,
                  height: snapPreviewRect.height,
                }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                transition={
                  reduceMotion ? { duration: 0 } : { duration: 0.16, ease: [0.16, 1, 0.3, 1] }
                }
                style={{
                  position: "fixed",
                  zIndex: Math.max(20, windowState.zIndex - 1),
                  pointerEvents: "none",
                }}
                className="rounded-[10px] border border-black/15 dark:border-white/25 bg-white/45 dark:bg-white/[0.12] backdrop-blur-xl shadow-[0_12px_36px_rgba(0,0,0,0.22)] ring-1 ring-white/30 dark:ring-white/10"
              />
            )}
          </AnimatePresence>,
          document.body,
        )}
    </motion.section>
  );
};

export const WindowFrame = React.memo(WindowFrameInner);
