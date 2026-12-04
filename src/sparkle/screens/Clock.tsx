import React, {
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlarmClock,
  Bell,
  BellOff,
  Check,
  ChevronDown,
  ChevronRight,
  Clock as ClockIcon,
  Flag,
  Globe,
  Hourglass,
  Menu,
  Minus,
  Moon,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  Target,
  Timer as TimerIcon,
  Trash2,
  User,
  X,
} from "lucide-react";
import { useSettings } from "../hooks/useSettings";
import { WindowTitleBarPortalContext } from "../components/WindowFrame";
import {
  getWindowMainContentSurfaceStyle,
  getWindowSidebarSurfaceStyle,
} from "../components/WindowAppSidebar";
import { Fluent3DClockIcon } from "../components/Fluent3DIcons";
import { FluentSettingsIcon } from "../components/FluentIcons";
import { WorldClockMap } from "../components/WorldClockMap";
import { getAccountLabel, useAuthSession } from "../services/authSession";
import { showAppToast } from "../utils/toast";
import {
  type ClockAlarmItem,
  type ClockNavTab,
  type ClockPreferences,
  type ClockTimerItem,
  type FocusSessionState,
  type WorldCityDef,
  DEFAULT_ALARMS,
  DEFAULT_TIMERS,
  WORLD_CITY_CATALOG,
  doesAlarmMatchMinute,
  formatAlarmTime,
  formatStopwatchMs,
  formatTimerSeconds,
  formatWorldClockCity,
  getDefaultFocusState,
  getDefaultWorldCities,
  getLocalTimeZone,
  getTodayDateKey,
  loadAlarms,
  loadClockPreferences,
  loadFocusState,
  loadTimers,
  loadWorldCities,
  playClockChime,
  saveAlarms,
  saveClockPreferences,
  saveFocusState,
  saveTimers,
  saveWorldCities,
} from "../services/clockStorage";

interface ClockProps {
  navigate: (path: string, state?: unknown) => void;
  routeState?: { appSection?: string; sectionNonce?: number } | null;
}

interface StopwatchLap {
  index: number;
  lapMs: number;
  totalMs: number;
}

interface RingingAlert {
  id: string;
  kind: "alarm" | "timer" | "focus";
  title: string;
  subtitle: string;
}

const WEEKDAY_LABELS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;
const ALARM_SOUNDS = ["Chimes", "Xylophone", "Ascending", "Echo", "Tap"] as const;

const ClockMorphingVerticalIndicator: React.FC<{
  containerRef: React.RefObject<HTMLDivElement | null>;
  dependencyKey: string;
  reduceMotion: boolean;
}> = ({ containerRef, dependencyKey, reduceMotion }) => {
  const [coords, setCoords] = useState<{ top: number; height: number } | null>(null);
  const [animPhase, setAnimPhase] = useState(0);
  const prevTopRef = useRef<number | null>(null);

  const measure = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const activeEl = container.querySelector('[data-nav-active="true"]') as HTMLElement | null;
    if (!activeEl) {
      setCoords(null);
      return;
    }
    const cRect = container.getBoundingClientRect();
    const aRect = activeEl.getBoundingClientRect();
    if (aRect.height === 0 && aRect.width === 0) return;

    const top = aRect.top - cRect.top;
    const height = aRect.height;

    setCoords((prev) => {
      if (prev && Math.abs(prev.top - top) < 0.5 && Math.abs(prev.height - height) < 0.5) {
        return prev;
      }
      if (prevTopRef.current !== null && Math.abs(prevTopRef.current - top) > 2) {
        setAnimPhase((p) => p + 1);
      }
      prevTopRef.current = top;
      return { top, height };
    });
  }, [containerRef]);

  useLayoutEffect(() => {
    measure();
    const t = window.setTimeout(measure, 160);
    window.addEventListener("resize", measure);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("resize", measure);
    };
  }, [measure, dependencyKey]);

  if (!coords) return null;

  const indicatorHeight = Math.min(15, Math.max(12, coords.height * 0.48));
  const targetY = coords.top + (coords.height - indicatorHeight) / 2;

  return (
    <motion.div
      aria-hidden="true"
      initial={false}
      animate={{ y: targetY }}
      transition={
        reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 38, mass: 0.8 }
      }
      style={{ top: 0, height: indicatorHeight }}
      className="pointer-events-none absolute left-[6px] w-[3px] z-30"
    >
      <motion.div
        key={animPhase}
        className="w-full h-full rounded-full bg-[#0067b8] dark:bg-[#4cc2ff]"
        initial={{ scaleY: 1 }}
        animate={animPhase > 0 && !reduceMotion ? { scaleY: [1, 1.45, 1] } : { scaleY: 1 }}
        transition={
          reduceMotion
            ? { duration: 0 }
            : { duration: 0.36, times: [0, 0.5, 1], ease: [0.4, 0, 0.2, 1] }
        }
      />
    </motion.div>
  );
};

function normalizeClockSection(section?: string): ClockNavTab | null {
  if (!section) return null;
  const s = section.toLowerCase();
  if (s === "focus" || s === "focus-sessions") return "focus";
  if (s === "timer" || s === "timers") return "timer";
  if (s === "alarm" || s === "alarms") return "alarm";
  if (s === "stopwatch") return "stopwatch";
  if (s === "world-clock" || s === "worldclock") return "world-clock";
  if (s === "settings") return "settings";
  return null;
}

export const Clock: React.FC<ClockProps> = ({ navigate, routeState }) => {
  const { settings } = useSettings();
  const session = useAuthSession();
  const accountLabel = getAccountLabel(session);

  const {
    isInsideWindowFrame,
    isCompactWindow: frameCompactWindow,
    isWindowSidebarCollapsed: frameSidebarCollapsed,
    isWindowSidebarDrawerOpen: frameDrawerOpen,
    onCloseWindowSidebarDrawer: frameCloseDrawer,
  } = useContext(WindowTitleBarPortalContext);

  const [prefs, setPrefs] = useState<ClockPreferences>(() => loadClockPreferences());
  const isDark =
    prefs.themeOverride === "dark"
      ? true
      : prefs.themeOverride === "light"
        ? false
        : settings.theme !== "light";
  const effectiveTheme = isDark ? "dark" : "light";

  const palette = useMemo(
    () =>
      isDark
        ? {
            surface: "rgba(255,255,255,0.045)",
            surfaceSolid: "#2b2f37",
            surfaceHover: "rgba(255,255,255,0.08)",
            border: "rgba(255,255,255,0.085)",
            divider: "rgba(255,255,255,0.09)",
            text: "#ffffff",
            textMuted: "#a1a1aa",
            accent: "#4cc2ff",
            accentText: "#000000",
            buttonBg: "rgba(255,255,255,0.07)",
            buttonBorder: "rgba(255,255,255,0.12)",
          }
        : {
            surface: "rgba(255,255,255,0.78)",
            surfaceSolid: "#ffffff",
            surfaceHover: "rgba(0,0,0,0.035)",
            border: "rgba(0,0,0,0.08)",
            divider: "rgba(0,0,0,0.085)",
            text: "#18181b",
            textMuted: "#6b7280",
            accent: "#0067b8",
            accentText: "#ffffff",
            buttonBg: "#ffffff",
            buttonBorder: "rgba(0,0,0,0.12)",
          },
    [isDark],
  );

  const [activeTab, setActiveTab] = useState<ClockNavTab>(() => {
    return normalizeClockSection(routeState?.appSection) || "world-clock";
  });

  useEffect(() => {
    const mapped = normalizeClockSection(routeState?.appSection);
    if (mapped) setActiveTab(mapped);
  }, [routeState?.appSection, routeState?.sectionNonce]);

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [tooltip, setTooltip] = useState<{ label: string; top: number; left: number } | null>(null);
  const desktopNavRef = useRef<HTMLDivElement>(null);
  const drawerNavRef = useRef<HTMLDivElement>(null);

  const effectiveIsCompact = isInsideWindowFrame ? Boolean(frameCompactWindow) : false;
  const effectiveIsCollapsed = isInsideWindowFrame
    ? Boolean(frameSidebarCollapsed)
    : isSidebarCollapsed;
  const effectiveIsDrawerOpen = isInsideWindowFrame ? Boolean(frameDrawerOpen) : isMobileDrawerOpen;

  const closeSidebarDrawer = () => {
    if (isInsideWindowFrame) {
      frameCloseDrawer?.();
    } else {
      setIsMobileDrawerOpen(false);
    }
  };

  const selectTab = (tab: ClockNavTab) => {
    setActiveTab(tab);
    closeSidebarDrawer();
  };

  const showNavTooltip = (label: string, e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setTooltip({
      label,
      top: rect.top + rect.height / 2,
      left: rect.right + 10,
    });
  };

  const embeddedSurfaceStyle = isInsideWindowFrame
    ? getWindowSidebarSurfaceStyle(effectiveTheme)
    : effectiveTheme === "light"
      ? { backgroundColor: "rgba(243, 243, 243, 0.8)" }
      : { backgroundColor: "rgba(30, 33, 38, 0.95)" };

  const mainContentSurfaceStyle = isInsideWindowFrame
    ? getWindowMainContentSurfaceStyle(effectiveTheme)
    : undefined;

  const overlaySurfaceStyle =
    effectiveTheme === "light"
      ? {
          backgroundColor: "rgba(250, 250, 250, 0.8)",
          backgroundImage:
            "linear-gradient(180deg, rgba(255, 255, 255, 0.36) 0%, rgba(255, 255, 255, 0) 45%)",
          backdropFilter: "blur(22px) saturate(140%)",
          WebkitBackdropFilter: "blur(22px) saturate(140%)",
        }
      : {
          backgroundColor: "rgba(30, 33, 38, 0.95)",
          backgroundImage:
            "linear-gradient(180deg, rgba(255, 255, 255, 0.04) 0%, rgba(255, 255, 255, 0) 45%)",
          backdropFilter: "blur(22px) saturate(140%)",
          WebkitBackdropFilter: "blur(22px) saturate(140%)",
        };

  // Current real clock tick
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const localTimeZone = useMemo(() => getLocalTimeZone(), []);

  // Active Ringing Alert
  const [ringingAlert, setRingingAlert] = useState<RingingAlert | null>(null);
  const lastAlarmMinuteKeyRef = useRef<string>("");

  // World Clock State
  const [worldCities, setWorldCities] = useState<WorldCityDef[]>(() => loadWorldCities());
  const [isCompareMode, setIsCompareMode] = useState(false);
  const [compareOffsetHours, setCompareOffsetHours] = useState(0);
  const [isEditCities, setIsEditCities] = useState(false);
  const [selectedCityId, setSelectedCityId] = useState<string | null>(null);
  const [isAddCityOpen, setIsAddCityOpen] = useState(false);
  const [citySearch, setCitySearch] = useState("");

  // Timers State
  const [timers, setTimers] = useState<ClockTimerItem[]>(() => loadTimers());
  const [isEditTimers, setIsEditTimers] = useState(false);
  const [expandedTimerId, setExpandedTimerId] = useState<string | null>(null);
  const [timerModalOpen, setTimerModalOpen] = useState(false);
  const [editingTimerId, setEditingTimerId] = useState<string | null>(null);
  const [draftTimerLabel, setDraftTimerLabel] = useState("Timer");
  const [draftTimerHours, setDraftTimerHours] = useState(0);
  const [draftTimerMinutes, setDraftTimerMinutes] = useState(5);
  const [draftTimerSeconds, setDraftTimerSeconds] = useState(0);

  // Alarms State
  const [alarms, setAlarms] = useState<ClockAlarmItem[]>(() => loadAlarms());
  const [isEditAlarms, setIsEditAlarms] = useState(false);
  const [alarmModalOpen, setAlarmModalOpen] = useState(false);
  const [editingAlarmId, setEditingAlarmId] = useState<string | null>(null);
  const [draftAlarmHour, setDraftAlarmHour] = useState(7);
  const [draftAlarmMinute, setDraftAlarmMinute] = useState(0);
  const [draftAlarmLabel, setDraftAlarmLabel] = useState("Alarm");
  const [draftAlarmDays, setDraftAlarmDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [draftAlarmSound, setDraftAlarmSound] = useState<string>("Chimes");

  // Stopwatch State
  const [swRunning, setSwRunning] = useState(false);
  const [swAccumulatedMs, setSwAccumulatedMs] = useState(0);
  const [swStartEpochMs, setSwStartEpochMs] = useState<number | null>(null);
  const [swDisplayMs, setSwDisplayMs] = useState(0);
  const [swLaps, setSwLaps] = useState<StopwatchLap[]>([]);

  // Focus Sessions State
  const [focusState, setFocusState] = useState<FocusSessionState>(() => loadFocusState());
  const [focusRunning, setFocusRunning] = useState(false);
  const [focusPhase, setFocusPhase] = useState<"idle" | "focus" | "break">("idle");
  const [focusRemainingSec, setFocusRemainingSec] = useState<number>(
    () => loadFocusState().durationMinutes * 60,
  );
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [editingGoal, setEditingGoal] = useState(false);
  const [draftGoalMinutes, setDraftGoalMinutes] = useState(focusState.dailyGoalMinutes);

  // Settings local UI state
  const [aboutExpanded, setAboutExpanded] = useState(false);

  const handleUpdatePrefs = useCallback((next: ClockPreferences) => {
    setPrefs(next);
    saveClockPreferences(next);
  }, []);

  // Persist lists
  useEffect(() => {
    saveWorldCities(worldCities);
  }, [worldCities]);

  useEffect(() => {
    saveTimers(timers);
  }, [timers]);

  useEffect(() => {
    saveAlarms(alarms);
  }, [alarms]);

  useEffect(() => {
    saveFocusState(focusState);
  }, [focusState]);

  const triggerAlert = useCallback(
    (alert: RingingAlert) => {
      setRingingAlert(alert);
      if (prefs.soundEnabled) {
        playClockChime();
      }
      showAppToast(`${alert.title}: ${alert.subtitle}`, {
        appName: "Clock",
      });
    },
    [prefs.soundEnabled],
  );

  // Main 1-second clock / timer / alarm / focus tick
  useEffect(() => {
    const id = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);

      // 1. Check Alarms
      const d = new Date(now);
      const minuteKey = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}-${d.getHours()}:${d.getMinutes()}`;
      if (lastAlarmMinuteKeyRef.current !== minuteKey) {
        lastAlarmMinuteKeyRef.current = minuteKey;
        const fired = alarms.find((a) => doesAlarmMatchMinute(a, d));
        if (fired) {
          triggerAlert({
            id: fired.id,
            kind: "alarm",
            title: fired.label || "Alarm",
            subtitle: formatAlarmTime(fired.hour, fired.minute, prefs.hourFormat).time,
          });
        }
      }

      // Check snoozed alarms
      setAlarms((prev) => {
        let changed = false;
        const next = prev.map((a) => {
          if (a.enabled && a.snoozedUntil && now >= a.snoozedUntil) {
            changed = true;
            triggerAlert({
              id: a.id,
              kind: "alarm",
              title: `${a.label || "Alarm"} (Snoozed)`,
              subtitle: "Snooze interval finished",
            });
            return { ...a, snoozedUntil: undefined };
          }
          return a;
        });
        return changed ? next : prev;
      });

      // 2. Tick running Timers
      setTimers((prev) => {
        if (!prev.some((t) => t.running)) return prev;
        let changed = false;
        const next = prev.map((t) => {
          if (!t.running) return t;
          changed = true;
          const nextRem = Math.max(0, t.remainingSeconds - 1);
          if (nextRem === 0) {
            triggerAlert({
              id: t.id,
              kind: "timer",
              title: t.label || "Timer",
              subtitle: "Time's up!",
            });
            return { ...t, remainingSeconds: 0, running: false, lastUpdatedAt: now };
          }
          return { ...t, remainingSeconds: nextRem, lastUpdatedAt: now };
        });
        return changed ? next : prev;
      });

      // 3. Tick active Focus Session
      if (focusRunning && focusPhase !== "idle") {
        setFocusRemainingSec((prevSec) => {
          if (prevSec > 1) return prevSec - 1;
          if (focusPhase === "focus") {
            const addedMinutes = focusState.durationMinutes;
            const todayKey = getTodayDateKey(d);
            setFocusState((fs) => ({
              ...fs,
              completedDateKey: todayKey,
              completedMinutesToday:
                (fs.completedDateKey === todayKey ? fs.completedMinutesToday : 0) + addedMinutes,
            }));
            triggerAlert({
              id: "focus-done",
              kind: "focus",
              title: "Focus session complete",
              subtitle: `Logged ${addedMinutes} minutes toward your daily goal.`,
            });
            if (!focusState.skipBreaks && focusState.durationMinutes >= 25) {
              setFocusPhase("break");
              return 5 * 60;
            }
            setFocusRunning(false);
            setFocusPhase("idle");
            return focusState.durationMinutes * 60;
          } else {
            triggerAlert({
              id: "break-done",
              kind: "focus",
              title: "Break complete",
              subtitle: "Ready for your next focus block.",
            });
            setFocusRunning(false);
            setFocusPhase("idle");
            return focusState.durationMinutes * 60;
          }
        });
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [
    alarms,
    focusPhase,
    focusRunning,
    focusState.durationMinutes,
    focusState.skipBreaks,
    prefs.hourFormat,
    triggerAlert,
  ]);

  // High-frequency Stopwatch tick when running
  useEffect(() => {
    if (!swRunning || swStartEpochMs === null) return;
    const id = window.setInterval(() => {
      setSwDisplayMs(swAccumulatedMs + (Date.now() - swStartEpochMs));
    }, 33);
    return () => window.clearInterval(id);
  }, [swAccumulatedMs, swRunning, swStartEpochMs]);

  const worldDisplayDate = useMemo(() => {
    const deltaMs = isCompareMode ? compareOffsetHours * 3600 * 1000 : 0;
    return new Date(nowMs + deltaMs);
  }, [compareOffsetHours, isCompareMode, nowMs]);

  const filteredCatalogCities = useMemo(() => {
    const existingIds = new Set(worldCities.map((c) => c.id));
    const q = citySearch.trim().toLowerCase();
    return WORLD_CITY_CATALOG.filter((c) => {
      if (existingIds.has(c.id)) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.country.toLowerCase().includes(q) ||
        c.timeZone.toLowerCase().includes(q)
      );
    });
  }, [citySearch, worldCities]);

  // Stopwatch handlers
  const handleToggleStopwatch = () => {
    if (swRunning) {
      const elapsed = swStartEpochMs ? Date.now() - swStartEpochMs : 0;
      const total = swAccumulatedMs + elapsed;
      setSwAccumulatedMs(total);
      setSwDisplayMs(total);
      setSwStartEpochMs(null);
      setSwRunning(false);
    } else {
      setSwStartEpochMs(Date.now());
      setSwRunning(true);
    }
  };

  const handleLapStopwatch = () => {
    const currentTotal =
      swRunning && swStartEpochMs ? swAccumulatedMs + (Date.now() - swStartEpochMs) : swDisplayMs;
    const prevTotal = swLaps.length > 0 ? swLaps[0].totalMs : 0;
    const lapMs = Math.max(0, currentTotal - prevTotal);
    setSwLaps((prev) => [{ index: prev.length + 1, lapMs, totalMs: currentTotal }, ...prev]);
  };

  const handleResetStopwatch = () => {
    setSwRunning(false);
    setSwAccumulatedMs(0);
    setSwStartEpochMs(null);
    setSwDisplayMs(0);
    setSwLaps([]);
  };

  const stopwatchStats = useMemo(() => {
    if (swLaps.length < 2) return { fastestIdx: -1, slowestIdx: -1 };
    let minVal = Infinity;
    let maxVal = -Infinity;
    let fastestIdx = -1;
    let slowestIdx = -1;
    for (const lap of swLaps) {
      if (lap.lapMs < minVal) {
        minVal = lap.lapMs;
        fastestIdx = lap.index;
      }
      if (lap.lapMs > maxVal) {
        maxVal = lap.lapMs;
        slowestIdx = lap.index;
      }
    }
    return { fastestIdx, slowestIdx };
  }, [swLaps]);

  // Timer modal handlers
  const openCreateTimer = () => {
    setEditingTimerId(null);
    setDraftTimerLabel("Timer");
    setDraftTimerHours(0);
    setDraftTimerMinutes(5);
    setDraftTimerSeconds(0);
    setTimerModalOpen(true);
  };

  const openEditTimer = (timer: ClockTimerItem) => {
    const h = Math.floor(timer.totalSeconds / 3600);
    const m = Math.floor((timer.totalSeconds % 3600) / 60);
    const s = timer.totalSeconds % 60;
    setEditingTimerId(timer.id);
    setDraftTimerLabel(timer.label);
    setDraftTimerHours(h);
    setDraftTimerMinutes(m);
    setDraftTimerSeconds(s);
    setTimerModalOpen(true);
  };

  const handleSaveTimer = () => {
    const totalSeconds = Math.max(
      1,
      Math.min(86399, draftTimerHours * 3600 + draftTimerMinutes * 60 + draftTimerSeconds),
    );
    const label = draftTimerLabel.trim() || "Timer";
    if (editingTimerId) {
      setTimers((prev) =>
        prev.map((t) =>
          t.id === editingTimerId
            ? { ...t, label, totalSeconds, remainingSeconds: totalSeconds, running: false }
            : t,
        ),
      );
    } else {
      setTimers((prev) => [
        ...prev,
        {
          id: `timer-${Date.now()}`,
          label,
          totalSeconds,
          remainingSeconds: totalSeconds,
          running: false,
          lastUpdatedAt: 0,
        },
      ]);
    }
    setTimerModalOpen(false);
  };

  // Alarm modal handlers
  const openCreateAlarm = () => {
    setEditingAlarmId(null);
    setDraftAlarmHour(7);
    setDraftAlarmMinute(30);
    setDraftAlarmLabel("Alarm");
    setDraftAlarmDays([1, 2, 3, 4, 5]);
    setDraftAlarmSound("Chimes");
    setAlarmModalOpen(true);
  };

  const openEditAlarm = (alarm: ClockAlarmItem) => {
    setEditingAlarmId(alarm.id);
    setDraftAlarmHour(alarm.hour);
    setDraftAlarmMinute(alarm.minute);
    setDraftAlarmLabel(alarm.label);
    setDraftAlarmDays([...alarm.days]);
    setDraftAlarmSound(alarm.sound || "Chimes");
    setAlarmModalOpen(true);
  };

  const handleSaveAlarm = () => {
    const label = draftAlarmLabel.trim() || "Alarm";
    if (editingAlarmId) {
      setAlarms((prev) =>
        prev.map((a) =>
          a.id === editingAlarmId
            ? {
                ...a,
                hour: draftAlarmHour,
                minute: draftAlarmMinute,
                label,
                days: draftAlarmDays,
                sound: draftAlarmSound,
                enabled: true,
              }
            : a,
        ),
      );
    } else {
      setAlarms((prev) => [
        ...prev,
        {
          id: `alarm-${Date.now()}`,
          hour: draftAlarmHour,
          minute: draftAlarmMinute,
          label,
          days: draftAlarmDays,
          enabled: true,
          sound: draftAlarmSound,
        },
      ]);
    }
    setAlarmModalOpen(false);
  };

  // Focus handlers
  const adjustFocusDuration = (delta: number) => {
    if (focusPhase !== "idle") return;
    const next = Math.max(5, Math.min(120, focusState.durationMinutes + delta));
    setFocusState((prev) => ({ ...prev, durationMinutes: next }));
    setFocusRemainingSec(next * 60);
  };

  const handleStartOrToggleFocus = () => {
    if (focusPhase === "idle") {
      setFocusPhase("focus");
      setFocusRemainingSec(focusState.durationMinutes * 60);
      setFocusRunning(true);
    } else {
      setFocusRunning((r) => !r);
    }
  };

  const handleEndFocus = () => {
    setFocusRunning(false);
    setFocusPhase("idle");
    setFocusRemainingSec(focusState.durationMinutes * 60);
  };

  const navItems: ReadonlyArray<{
    id: ClockNavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "focus", label: "Focus sessions", icon: Target },
    { id: "timer", label: "Timer", icon: Hourglass },
    { id: "alarm", label: "Alarm", icon: Bell },
    { id: "stopwatch", label: "Stopwatch", icon: TimerIcon },
    { id: "world-clock", label: "World clock", icon: Globe },
  ];

  const indicatorDependencyKey = `${activeTab}|${effectiveIsCollapsed}|${effectiveIsDrawerOpen}`;

  const renderSidebarBody = (
    collapsed: boolean,
    navContainerRef: React.RefObject<HTMLDivElement | null>,
  ) => (
    <div ref={navContainerRef} className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
      <ClockMorphingVerticalIndicator
        containerRef={navContainerRef}
        dependencyKey={indicatorDependencyKey}
        reduceMotion={settings.reduceAllMotion}
      />

      {/* Primary Clock Modes */}
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-2 pt-1 pb-2 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              data-nav-active={isActive ? "true" : undefined}
              onClick={() => selectTab(item.id)}
              onMouseEnter={collapsed ? (e) => showNavTooltip(item.label, e) : undefined}
              onMouseLeave={collapsed ? () => setTooltip(null) : undefined}
              aria-label={item.label}
              aria-current={isActive ? "page" : undefined}
              className={`sidebar-nav-item relative w-full h-[34px] flex items-center ${
                collapsed ? "justify-center px-0" : "gap-3 px-3"
              } rounded-[6px] text-[13px] text-left transition-colors cursor-pointer border-none ${
                isActive
                  ? "bg-black/[0.06] dark:bg-white/[0.08] font-medium text-black dark:text-white shadow-xs"
                  : "text-black/80 dark:text-[#cccccc] hover:bg-black/[0.045] dark:hover:bg-white/[0.05] hover:text-black dark:hover:text-white font-normal"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0 stroke-[1.75]" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </div>

      {/* Bottom Sign in & Settings pinned footer matching Windows 11 Clock */}
      <div className="shrink-0 p-2 space-y-1 border-t border-black/[0.05] dark:border-white/[0.06]">
        <button
          type="button"
          onClick={() => {
            closeSidebarDrawer();
            if (accountLabel) {
              showAppToast(`Signed in as ${accountLabel}`, {
                appName: "Sodium Account",
              });
            } else {
              navigate("/auth");
            }
          }}
          onMouseEnter={collapsed ? (e) => showNavTooltip(accountLabel || "Sign in", e) : undefined}
          onMouseLeave={collapsed ? () => setTooltip(null) : undefined}
          aria-label={accountLabel || "Sign in"}
          className={`sidebar-nav-item relative w-full h-[34px] flex items-center ${
            collapsed ? "justify-center px-0" : "gap-3 px-3"
          } rounded-[6px] text-[13px] text-left transition-colors cursor-pointer border-none text-black/80 dark:text-[#cccccc] hover:bg-black/[0.045] dark:hover:bg-white/[0.05] hover:text-black dark:hover:text-white font-normal`}
        >
          <User className="w-4 h-4 shrink-0 stroke-[1.75]" />
          {!collapsed && <span className="truncate">{accountLabel || "Sign in"}</span>}
        </button>

        <button
          type="button"
          data-nav-active={activeTab === "settings" ? "true" : undefined}
          onClick={() => selectTab("settings")}
          onMouseEnter={collapsed ? (e) => showNavTooltip("Settings", e) : undefined}
          onMouseLeave={collapsed ? () => setTooltip(null) : undefined}
          aria-label="Settings"
          aria-current={activeTab === "settings" ? "page" : undefined}
          className={`sidebar-nav-item relative w-full h-[34px] flex items-center ${
            collapsed ? "justify-center px-0" : "gap-3 px-3"
          } rounded-[6px] text-[13px] text-left transition-colors cursor-pointer border-none ${
            activeTab === "settings"
              ? "bg-black/[0.06] dark:bg-white/[0.08] font-medium text-black dark:text-white shadow-xs"
              : "text-black/80 dark:text-[#cccccc] hover:bg-black/[0.045] dark:hover:bg-white/[0.05] hover:text-black dark:hover:text-white font-normal"
          }`}
        >
          <FluentSettingsIcon className="w-[17px] h-[17px] shrink-0 text-black dark:text-white" />
          {!collapsed && <span className="truncate">Settings</span>}
        </button>
      </div>
    </div>
  );

  // Renderers for each of the 6 views
  const renderWorldClock = () => (
    <div className="relative h-full flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto pb-24">
        {/* Top Interactive Solar World Map */}
        <WorldClockMap
          cities={worldCities}
          displayDate={worldDisplayDate}
          localTimeZone={localTimeZone}
          hourFormat={prefs.hourFormat}
          isDark={isDark}
          selectedCityId={selectedCityId}
          onSelectCity={(cid) => setSelectedCityId((prev) => (prev === cid ? null : cid))}
        />

        {/* Compare Time Scrubber Panel */}
        <AnimatePresence>
          {isCompareMode && (
            <motion.div
              initial={settings.reduceAllMotion ? false : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={settings.reduceAllMotion ? undefined : { opacity: 0, y: -8 }}
              className="max-w-[780px] mx-auto px-5 sm:px-8 pt-4"
            >
              <div
                style={{
                  backgroundColor: palette.surface,
                  border: `1px solid ${palette.border}`,
                }}
                className="rounded-[8px] px-4 py-3 flex flex-wrap items-center justify-between gap-3 backdrop-blur-md"
              >
                <div className="flex items-center gap-2.5">
                  <SlidersHorizontal className="w-4 h-4 text-[#0067b8] dark:text-[#4cc2ff] shrink-0" />
                  <span className="text-[12.5px] font-medium">Compare time</span>
                  <span
                    style={{ color: palette.accent }}
                    className="text-[12.5px] font-semibold tabular-nums"
                  >
                    {compareOffsetHours === 0
                      ? "Current time"
                      : `${compareOffsetHours > 0 ? "+" : ""}${compareOffsetHours} ${
                          Math.abs(compareOffsetHours) === 1 ? "hr" : "hrs"
                        }`}
                  </span>
                </div>
                <div className="flex items-center gap-3 flex-1 min-w-[200px] max-w-[360px]">
                  <span style={{ color: palette.textMuted }} className="text-[11px] tabular-nums">
                    -12h
                  </span>
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={0.5}
                    value={compareOffsetHours}
                    onChange={(e) => setCompareOffsetHours(Number(e.target.value))}
                    aria-label="Compare time offset hours"
                    className="flex-1 accent-[#0067b8] dark:accent-[#4cc2ff] cursor-pointer"
                  />
                  <span style={{ color: palette.textMuted }} className="text-[11px] tabular-nums">
                    +12h
                  </span>
                  {compareOffsetHours !== 0 && (
                    <button
                      type="button"
                      onClick={() => setCompareOffsetHours(0)}
                      style={{
                        backgroundColor: palette.buttonBg,
                        border: `1px solid ${palette.buttonBorder}`,
                      }}
                      className="px-2.5 h-6 rounded-[4px] text-[11px] font-medium cursor-pointer"
                    >
                      Now
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* City List Cards matching Windows 11 Clock screenshot */}
        <div className="max-w-[780px] mx-auto px-5 sm:px-8 pt-6 space-y-2">
          {worldCities.map((city) => {
            const info = formatWorldClockCity(
              city,
              worldDisplayDate,
              localTimeZone,
              prefs.hourFormat,
              prefs.showSecondsInWorldClock,
            );
            const isSelected = selectedCityId === city.id;
            return (
              <div
                key={city.id}
                onClick={() => setSelectedCityId((prev) => (prev === city.id ? null : city.id))}
                style={{
                  backgroundColor: palette.surface,
                  border: `1px solid ${isSelected ? palette.accent : palette.border}`,
                }}
                className="rounded-[6px] px-4 sm:px-5 h-[62px] flex items-center justify-between gap-4 transition-colors backdrop-blur-sm cursor-pointer hover:bg-black/[0.025] dark:hover:bg-white/[0.06]"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span
                    className="w-6 h-6 flex items-center justify-center shrink-0 opacity-80"
                    title={info.isDaylight ? "Daytime" : "Nighttime"}
                  >
                    {info.isDaylight ? (
                      <Sun className="w-[18px] h-[18px] stroke-[1.6]" />
                    ) : (
                      <Moon className="w-[18px] h-[18px] stroke-[1.6]" />
                    )}
                  </span>

                  <div className="flex items-baseline gap-1 min-w-[104px] tabular-nums">
                    <span className="text-[22px] sm:text-[24px] font-semibold tracking-tight leading-none">
                      {info.timeMain}
                    </span>
                    {info.meridiem && (
                      <span className="text-[11.5px] font-medium opacity-80">{info.meridiem}</span>
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="text-[13.5px] font-medium truncate">{city.name}</div>
                    {!city.isLocal && isSelected && (
                      <div style={{ color: palette.textMuted }} className="text-[11px] truncate">
                        {city.country}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span
                    style={{ color: palette.textMuted }}
                    className="text-[12.5px] tabular-nums text-right"
                  >
                    {info.fullRightLabel}
                  </span>
                  {isEditCities && !city.isLocal && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setWorldCities((prev) => prev.filter((c) => c.id !== city.id));
                      }}
                      aria-label={`Remove ${city.name}`}
                      className="w-7 h-7 rounded-[5px] flex items-center justify-center text-rose-500 hover:bg-rose-500/15 cursor-pointer border-none bg-transparent"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Floating Bottom-Right WinUI 3 Action Pill (Compare / Edit / Add) */}
      <div
        style={{
          backgroundColor: isDark ? "rgba(44, 48, 56, 0.9)" : "rgba(255, 255, 255, 0.92)",
          border: `1px solid ${palette.border}`,
        }}
        className="absolute bottom-5 right-5 z-20 rounded-[8px] shadow-lg backdrop-blur-xl px-1.5 py-1 flex items-center gap-1"
      >
        <button
          type="button"
          onClick={() => setIsCompareMode((v) => !v)}
          title="Compare time"
          aria-label="Compare time"
          className={`w-9 h-9 rounded-[6px] flex items-center justify-center transition-colors cursor-pointer border-none ${
            isCompareMode
              ? "bg-[#0067b8]/15 text-[#0067b8] dark:bg-[#4cc2ff]/20 dark:text-[#4cc2ff]"
              : "bg-transparent hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
          }`}
        >
          <ClockIcon className="w-4 h-4 stroke-[1.75]" />
        </button>

        <button
          type="button"
          onClick={() => setIsEditCities((v) => !v)}
          title={isEditCities ? "Done editing" : "Edit cities"}
          aria-label={isEditCities ? "Done editing" : "Edit cities"}
          className={`w-9 h-9 rounded-[6px] flex items-center justify-center transition-colors cursor-pointer border-none ${
            isEditCities
              ? "bg-[#0067b8]/15 text-[#0067b8] dark:bg-[#4cc2ff]/20 dark:text-[#4cc2ff]"
              : "bg-transparent hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
          }`}
        >
          {isEditCities ? (
            <Check className="w-4 h-4 stroke-[2]" />
          ) : (
            <Pencil className="w-4 h-4 stroke-[1.75]" />
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            setCitySearch("");
            setIsAddCityOpen(true);
          }}
          title="Add a new city"
          aria-label="Add a new city"
          className="w-9 h-9 rounded-[6px] flex items-center justify-center bg-transparent hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-none"
        >
          <Plus className="w-4 h-4 stroke-[1.9]" />
        </button>
      </div>
    </div>
  );

  const renderFocusSessions = () => {
    const totalSec = focusPhase === "break" ? 5 * 60 : Math.max(1, focusState.durationMinutes * 60);
    const progress =
      focusPhase === "idle" ? 1 : Math.max(0, Math.min(1, focusRemainingSec / totalSec));
    const radius = 84;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference * (1 - progress);
    const breaksCount =
      focusState.skipBreaks || focusState.durationMinutes < 25
        ? 0
        : Math.max(1, Math.floor(focusState.durationMinutes / 30));

    const goalRatio = Math.min(
      1,
      focusState.completedMinutesToday / Math.max(1, focusState.dailyGoalMinutes),
    );
    const goalRadius = 46;
    const goalCircumference = 2 * Math.PI * goalRadius;
    const goalDashOffset = goalCircumference * (1 - goalRatio);

    return (
      <div className="h-full overflow-y-auto px-5 sm:px-8 py-6">
        <div className="max-w-[920px] mx-auto space-y-5">
          <div>
            <h1 className="text-[22px] font-semibold tracking-tight">Focus sessions</h1>
            <p style={{ color: palette.textMuted }} className="text-[12.5px] mt-0.5">
              Set a dedicated focus block with optional restorative breaks and track daily goals.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left Focus Timer Card */}
            <section
              style={{
                backgroundColor: palette.surface,
                border: `1px solid ${palette.border}`,
              }}
              className="lg:col-span-7 rounded-[8px] p-6 flex flex-col items-center justify-between gap-5 backdrop-blur-sm"
            >
              <div className="w-full flex items-center justify-between">
                <div>
                  <h2 className="text-[16px] font-semibold">
                    {focusPhase === "break"
                      ? "Restorative break"
                      : focusPhase === "focus"
                        ? "Focus in progress"
                        : "Get ready to focus"}
                  </h2>
                  <p style={{ color: palette.textMuted }} className="text-[12px] mt-0.5">
                    {breaksCount === 0
                      ? "No breaks scheduled for this session"
                      : `Includes ${breaksCount} five-minute ${
                          breaksCount === 1 ? "break" : "breaks"
                        }`}
                  </p>
                </div>
                {focusPhase === "idle" && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => adjustFocusDuration(-5)}
                      aria-label="Decrease duration"
                      style={{
                        backgroundColor: palette.buttonBg,
                        border: `1px solid ${palette.buttonBorder}`,
                      }}
                      className="w-8 h-8 rounded-[5px] flex items-center justify-center cursor-pointer hover:opacity-85"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustFocusDuration(5)}
                      aria-label="Increase duration"
                      style={{
                        backgroundColor: palette.buttonBg,
                        border: `1px solid ${palette.buttonBorder}`,
                      }}
                      className="w-8 h-8 rounded-[5px] flex items-center justify-center cursor-pointer hover:opacity-85"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Circular Focus Ring */}
              <div className="relative w-[200px] h-[200px] flex items-center justify-center">
                <svg viewBox="0 0 200 200" className="w-full h-full -rotate-90">
                  <circle
                    cx="100"
                    cy="100"
                    r={radius}
                    fill="none"
                    stroke={isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)"}
                    strokeWidth="10"
                  />
                  <circle
                    cx="100"
                    cy="100"
                    r={radius}
                    fill="none"
                    stroke={focusPhase === "break" ? "#10b981" : palette.accent}
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    className="transition-[stroke-dashoffset] duration-500 ease-out"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[36px] font-semibold tabular-nums tracking-tight leading-none">
                    {focusPhase === "idle"
                      ? `${focusState.durationMinutes}`
                      : formatTimerSeconds(focusRemainingSec)}
                  </span>
                  <span style={{ color: palette.textMuted }} className="text-[12px] mt-1.5">
                    {focusPhase === "idle"
                      ? "minutes"
                      : focusPhase === "break"
                        ? "Break time"
                        : "Remaining"}
                  </span>
                </div>
              </div>

              {/* Skip breaks + Action buttons */}
              <div className="w-full flex flex-col items-center gap-3.5">
                {focusPhase === "idle" && (
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={focusState.skipBreaks}
                    onClick={() =>
                      setFocusState((prev) => ({ ...prev, skipBreaks: !prev.skipBreaks }))
                    }
                    className="flex items-center gap-2.5 bg-transparent border-none p-0 cursor-pointer"
                  >
                    <span
                      style={{
                        backgroundColor: focusState.skipBreaks ? palette.accent : "transparent",
                        borderColor: focusState.skipBreaks ? palette.accent : palette.textMuted,
                        color: palette.accentText,
                      }}
                      className="w-[17px] h-[17px] rounded-[4px] border-[1.5px] flex items-center justify-center transition-colors"
                    >
                      {focusState.skipBreaks && <Check className="w-3 h-3 stroke-[2.5]" />}
                    </span>
                    <span className="text-[12.5px]">Skip breaks</span>
                  </button>
                )}

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleStartOrToggleFocus}
                    style={{
                      backgroundColor: palette.accent,
                      color: palette.accentText,
                    }}
                    className="px-5 h-9 rounded-[5px] text-[13px] font-medium flex items-center gap-2 border-none cursor-pointer hover:opacity-90 transition-opacity"
                  >
                    {focusRunning ? (
                      <>
                        <Pause className="w-4 h-4 fill-current" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 fill-current" />
                        <span>{focusPhase === "idle" ? "Start focus session" : "Resume"}</span>
                      </>
                    )}
                  </button>

                  {focusPhase !== "idle" && (
                    <button
                      type="button"
                      onClick={handleEndFocus}
                      style={{
                        backgroundColor: palette.buttonBg,
                        border: `1px solid ${palette.buttonBorder}`,
                      }}
                      className="px-4 h-9 rounded-[5px] text-[13px] font-medium cursor-pointer hover:opacity-85"
                    >
                      Stop
                    </button>
                  )}
                </div>
              </div>
            </section>

            {/* Right Daily Progress + Focus Tasks */}
            <div className="lg:col-span-5 flex flex-col gap-4">
              {/* Daily Progress */}
              <section
                style={{
                  backgroundColor: palette.surface,
                  border: `1px solid ${palette.border}`,
                }}
                className="rounded-[8px] p-5 backdrop-blur-sm space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-[15px] font-semibold">Daily progress</h2>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftGoalMinutes(focusState.dailyGoalMinutes);
                      setEditingGoal((v) => !v);
                    }}
                    aria-label="Edit daily goal"
                    className="w-7 h-7 rounded-[5px] flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 border-none bg-transparent cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5 opacity-75" />
                  </button>
                </div>

                {editingGoal ? (
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="number"
                      min={15}
                      max={480}
                      step={15}
                      value={draftGoalMinutes}
                      onChange={(e) => setDraftGoalMinutes(Number(e.target.value))}
                      className="w-24 h-8 px-2.5 rounded-[5px] text-[13px] bg-black/5 dark:bg-white/10 border border-black/10 dark:border-white/15 outline-none tabular-nums"
                    />
                    <span style={{ color: palette.textMuted }} className="text-[12px]">
                      min / day
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setFocusState((prev) => ({
                          ...prev,
                          dailyGoalMinutes: Math.max(15, Math.min(480, draftGoalMinutes || 60)),
                        }));
                        setEditingGoal(false);
                      }}
                      style={{ backgroundColor: palette.accent, color: palette.accentText }}
                      className="ml-auto px-3 h-8 rounded-[5px] text-[12px] font-medium border-none cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-4 pt-1">
                    <div className="text-center space-y-0.5">
                      <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                        Daily goal
                      </div>
                      <div className="text-[18px] font-semibold tabular-nums">
                        {focusState.dailyGoalMinutes}
                      </div>
                      <div style={{ color: palette.textMuted }} className="text-[11px]">
                        minutes
                      </div>
                    </div>

                    <div className="relative w-[108px] h-[108px] flex items-center justify-center shrink-0">
                      <svg viewBox="0 0 108 108" className="w-full h-full -rotate-90">
                        <circle
                          cx="54"
                          cy="54"
                          r={goalRadius}
                          fill="none"
                          stroke={isDark ? "rgba(255,255,255,0.09)" : "rgba(0,0,0,0.08)"}
                          strokeWidth="8"
                        />
                        <circle
                          cx="54"
                          cy="54"
                          r={goalRadius}
                          fill="none"
                          stroke={palette.accent}
                          strokeWidth="8"
                          strokeLinecap="round"
                          strokeDasharray={goalCircumference}
                          strokeDashoffset={goalDashOffset}
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="text-[19px] font-semibold tabular-nums leading-none">
                          {focusState.completedMinutesToday}
                        </span>
                        <span style={{ color: palette.textMuted }} className="text-[10.5px] mt-0.5">
                          Completed
                        </span>
                      </div>
                    </div>

                    <div className="text-center space-y-0.5">
                      <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                        Streak
                      </div>
                      <div className="text-[18px] font-semibold tabular-nums">
                        {focusState.streakDays}
                      </div>
                      <div style={{ color: palette.textMuted }} className="text-[11px]">
                        days
                      </div>
                    </div>
                  </div>
                )}
              </section>

              {/* Focus To-Do Tasks */}
              <section
                style={{
                  backgroundColor: palette.surface,
                  border: `1px solid ${palette.border}`,
                }}
                className="rounded-[8px] p-5 backdrop-blur-sm flex-1 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-[15px] font-semibold">Tasks</h2>
                  <span style={{ color: palette.textMuted }} className="text-[11.5px] tabular-nums">
                    {focusState.tasks.filter((t) => !t.completed).length} remaining
                  </span>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const title = newTaskTitle.trim();
                    if (!title) return;
                    setFocusState((prev) => ({
                      ...prev,
                      tasks: [
                        { id: `ftask-${Date.now()}`, title, completed: false },
                        ...prev.tasks,
                      ],
                    }));
                    setNewTaskTitle("");
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="Add a task for this focus session..."
                    className="flex-1 h-8 px-3 rounded-[5px] text-[12.5px] bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.1] outline-none focus:border-[#0067b8] dark:focus:border-[#4cc2ff]"
                  />
                  <button
                    type="submit"
                    aria-label="Add focus task"
                    style={{
                      backgroundColor: palette.buttonBg,
                      border: `1px solid ${palette.buttonBorder}`,
                    }}
                    className="w-8 h-8 rounded-[5px] flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </form>

                <div className="space-y-1.5 max-h-[210px] overflow-y-auto pr-1">
                  {focusState.tasks.map((task) => (
                    <div
                      key={task.id}
                      className="group flex items-center justify-between gap-2 px-2.5 py-2 rounded-[5px] hover:bg-black/[0.04] dark:hover:bg-white/[0.05]"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setFocusState((prev) => ({
                            ...prev,
                            tasks: prev.tasks.map((t) =>
                              t.id === task.id ? { ...t, completed: !t.completed } : t,
                            ),
                          }))
                        }
                        className="flex items-center gap-2.5 min-w-0 text-left bg-transparent border-none p-0 cursor-pointer flex-1"
                      >
                        <span
                          style={{
                            backgroundColor: task.completed ? palette.accent : "transparent",
                            borderColor: task.completed ? palette.accent : palette.textMuted,
                            color: palette.accentText,
                          }}
                          className="w-4 h-4 rounded-full border-[1.5px] flex items-center justify-center shrink-0"
                        >
                          {task.completed && <Check className="w-2.5 h-2.5 stroke-[2.8]" />}
                        </span>
                        <span
                          className={`text-[12.5px] truncate ${
                            task.completed ? "line-through opacity-55" : ""
                          }`}
                        >
                          {task.title}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setFocusState((prev) => ({
                            ...prev,
                            tasks: prev.tasks.filter((t) => t.id !== task.id),
                          }))
                        }
                        aria-label="Delete task"
                        className="opacity-0 group-hover:opacity-75 hover:!opacity-100 w-6 h-6 rounded flex items-center justify-center text-rose-500 border-none bg-transparent cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderTimers = () => {
    const expandedTimer = timers.find((t) => t.id === expandedTimerId) || null;
    return (
      <div className="relative h-full flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-6 pb-24">
          <div className="max-w-[920px] mx-auto space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h1 className="text-[22px] font-semibold tracking-tight">Timer</h1>
                <p style={{ color: palette.textMuted }} className="text-[12.5px] mt-0.5">
                  Run concurrent countdown timers for sprints, cooking, or breaks.
                </p>
              </div>
            </div>

            {expandedTimer ? (
              <div
                style={{
                  backgroundColor: palette.surface,
                  border: `1px solid ${palette.border}`,
                }}
                className="rounded-[10px] p-8 flex flex-col items-center gap-6 backdrop-blur-sm"
              >
                <div className="w-full flex items-center justify-between">
                  <span className="text-[16px] font-semibold">{expandedTimer.label}</span>
                  <button
                    type="button"
                    onClick={() => setExpandedTimerId(null)}
                    style={{
                      backgroundColor: palette.buttonBg,
                      border: `1px solid ${palette.buttonBorder}`,
                    }}
                    className="px-3 h-7 rounded-[5px] text-[12px] cursor-pointer"
                  >
                    Exit focus view
                  </button>
                </div>
                {(() => {
                  const ratio =
                    expandedTimer.totalSeconds > 0
                      ? expandedTimer.remainingSeconds / expandedTimer.totalSeconds
                      : 0;
                  const r = 104;
                  const c = 2 * Math.PI * r;
                  return (
                    <div className="relative w-[248px] h-[248px] flex items-center justify-center">
                      <svg viewBox="0 0 248 248" className="w-full h-full -rotate-90">
                        <circle
                          cx="124"
                          cy="124"
                          r={r}
                          fill="none"
                          stroke={isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)"}
                          strokeWidth="12"
                        />
                        <circle
                          cx="124"
                          cy="124"
                          r={r}
                          fill="none"
                          stroke={palette.accent}
                          strokeWidth="12"
                          strokeLinecap="round"
                          strokeDasharray={c}
                          strokeDashoffset={c * (1 - ratio)}
                          className="transition-[stroke-dashoffset] duration-300"
                        />
                      </svg>
                      <span className="absolute text-[42px] font-semibold tabular-nums tracking-tight">
                        {formatTimerSeconds(expandedTimer.remainingSeconds)}
                      </span>
                    </div>
                  );
                })()}
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setTimers((prev) =>
                        prev.map((t) => {
                          if (t.id !== expandedTimer.id) return t;
                          const rem =
                            t.remainingSeconds === 0 ? t.totalSeconds : t.remainingSeconds;
                          return {
                            ...t,
                            remainingSeconds: rem,
                            running: !t.running,
                            lastUpdatedAt: Date.now(),
                          };
                        }),
                      )
                    }
                    style={{ backgroundColor: palette.accent, color: palette.accentText }}
                    className="w-11 h-11 rounded-full flex items-center justify-center border-none cursor-pointer"
                    aria-label={expandedTimer.running ? "Pause timer" : "Start timer"}
                  >
                    {expandedTimer.running ? (
                      <Pause className="w-5 h-5 fill-current" />
                    ) : (
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setTimers((prev) =>
                        prev.map((t) =>
                          t.id === expandedTimer.id
                            ? { ...t, running: false, remainingSeconds: t.totalSeconds }
                            : t,
                        ),
                      )
                    }
                    style={{
                      backgroundColor: palette.buttonBg,
                      border: `1px solid ${palette.buttonBorder}`,
                    }}
                    className="w-10 h-10 rounded-full flex items-center justify-center cursor-pointer"
                    aria-label="Reset timer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {timers.map((timer) => {
                  const ratio =
                    timer.totalSeconds > 0 ? timer.remainingSeconds / timer.totalSeconds : 0;
                  const r = 64;
                  const c = 2 * Math.PI * r;
                  const dashOffset = c * (1 - ratio);

                  return (
                    <div
                      key={timer.id}
                      style={{
                        backgroundColor: palette.surface,
                        border: `1px solid ${palette.border}`,
                      }}
                      className="rounded-[8px] p-4 flex flex-col items-center gap-4 backdrop-blur-sm"
                    >
                      <div className="w-full flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => openEditTimer(timer)}
                          className="text-[14px] font-semibold truncate text-left bg-transparent border-none p-0 cursor-pointer hover:underline"
                        >
                          {timer.label}
                        </button>
                        <div className="flex items-center gap-1 shrink-0">
                          {isEditTimers ? (
                            <button
                              type="button"
                              onClick={() =>
                                setTimers((prev) => prev.filter((t) => t.id !== timer.id))
                              }
                              aria-label={`Delete ${timer.label}`}
                              className="w-7 h-7 rounded-[5px] flex items-center justify-center text-rose-500 hover:bg-rose-500/15 border-none bg-transparent cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setExpandedTimerId(timer.id)}
                              title="Expand timer"
                              aria-label="Expand timer"
                              className="w-7 h-7 rounded-[5px] flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 border-none bg-transparent cursor-pointer opacity-70 hover:opacity-100"
                            >
                              <SlidersHorizontal className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="relative w-[156px] h-[156px] flex items-center justify-center">
                        <svg viewBox="0 0 156 156" className="w-full h-full -rotate-90">
                          <circle
                            cx="78"
                            cy="78"
                            r={r}
                            fill="none"
                            stroke={isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)"}
                            strokeWidth="8"
                          />
                          <circle
                            cx="78"
                            cy="78"
                            r={r}
                            fill="none"
                            stroke={palette.accent}
                            strokeWidth="8"
                            strokeLinecap="round"
                            strokeDasharray={c}
                            strokeDashoffset={dashOffset}
                            className="transition-[stroke-dashoffset] duration-300"
                          />
                        </svg>
                        <span className="absolute text-[24px] font-semibold tabular-nums tracking-tight">
                          {formatTimerSeconds(timer.remainingSeconds)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            setTimers((prev) =>
                              prev.map((t) => {
                                if (t.id !== timer.id) return t;
                                const rem =
                                  t.remainingSeconds === 0 ? t.totalSeconds : t.remainingSeconds;
                                return {
                                  ...t,
                                  remainingSeconds: rem,
                                  running: !t.running,
                                  lastUpdatedAt: Date.now(),
                                };
                              }),
                            )
                          }
                          style={{ backgroundColor: palette.accent, color: palette.accentText }}
                          className="w-9 h-9 rounded-full flex items-center justify-center border-none cursor-pointer hover:opacity-90"
                          aria-label={timer.running ? "Pause" : "Start"}
                        >
                          {timer.running ? (
                            <Pause className="w-4 h-4 fill-current" />
                          ) : (
                            <Play className="w-4 h-4 fill-current ml-0.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setTimers((prev) =>
                              prev.map((t) =>
                                t.id === timer.id
                                  ? { ...t, running: false, remainingSeconds: t.totalSeconds }
                                  : t,
                              ),
                            )
                          }
                          style={{
                            backgroundColor: palette.buttonBg,
                            border: `1px solid ${palette.buttonBorder}`,
                          }}
                          className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
                          aria-label="Reset"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Floating Bottom-Right Toolbar */}
        <div
          style={{
            backgroundColor: isDark ? "rgba(44, 48, 56, 0.9)" : "rgba(255, 255, 255, 0.92)",
            border: `1px solid ${palette.border}`,
          }}
          className="absolute bottom-5 right-5 z-20 rounded-[8px] shadow-lg backdrop-blur-xl px-1.5 py-1 flex items-center gap-1"
        >
          <button
            type="button"
            onClick={() => setIsEditTimers((v) => !v)}
            title={isEditTimers ? "Done editing" : "Edit timers"}
            aria-label={isEditTimers ? "Done editing" : "Edit timers"}
            className={`w-9 h-9 rounded-[6px] flex items-center justify-center transition-colors cursor-pointer border-none ${
              isEditTimers
                ? "bg-[#0067b8]/15 text-[#0067b8] dark:bg-[#4cc2ff]/20 dark:text-[#4cc2ff]"
                : "bg-transparent hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
            }`}
          >
            {isEditTimers ? (
              <Check className="w-4 h-4 stroke-[2]" />
            ) : (
              <Pencil className="w-4 h-4 stroke-[1.75]" />
            )}
          </button>
          <button
            type="button"
            onClick={openCreateTimer}
            title="Add new timer"
            aria-label="Add new timer"
            className="w-9 h-9 rounded-[6px] flex items-center justify-center bg-transparent hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-none"
          >
            <Plus className="w-4 h-4 stroke-[1.9]" />
          </button>
        </div>
      </div>
    );
  };

  const renderAlarms = () => (
    <div className="relative h-full flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-6 pb-24">
        <div className="max-w-[920px] mx-auto space-y-5">
          <div>
            <h1 className="text-[22px] font-semibold tracking-tight">Alarm</h1>
            <p style={{ color: palette.textMuted }} className="text-[12.5px] mt-0.5">
              Schedule recurring alarms with customizable repeat days and alert chimes.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {alarms.map((alarm) => {
              const formatted = formatAlarmTime(alarm.hour, alarm.minute, prefs.hourFormat);
              return (
                <div
                  key={alarm.id}
                  onClick={() => openEditAlarm(alarm)}
                  style={{
                    backgroundColor: palette.surface,
                    border: `1px solid ${palette.border}`,
                  }}
                  className={`rounded-[8px] p-4 space-y-3.5 backdrop-blur-sm cursor-pointer transition-opacity ${
                    alarm.enabled ? "opacity-100" : "opacity-75"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-baseline gap-1.5 tabular-nums">
                      <span className="text-[32px] font-semibold tracking-tight leading-none">
                        {formatted.time}
                      </span>
                      {formatted.meridiem && (
                        <span className="text-[13px] font-medium opacity-80">
                          {formatted.meridiem}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {isEditAlarms && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setAlarms((prev) => prev.filter((a) => a.id !== alarm.id));
                          }}
                          aria-label={`Delete ${alarm.label}`}
                          className="w-7 h-7 rounded-[5px] flex items-center justify-center text-rose-500 hover:bg-rose-500/15 border-none bg-transparent cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        role="switch"
                        aria-checked={alarm.enabled}
                        aria-label={`Toggle ${alarm.label}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setAlarms((prev) =>
                            prev.map((a) =>
                              a.id === alarm.id
                                ? { ...a, enabled: !a.enabled, snoozedUntil: undefined }
                                : a,
                            ),
                          );
                        }}
                        style={{
                          backgroundColor: alarm.enabled
                            ? palette.accent
                            : isDark
                              ? "rgba(255,255,255,0.16)"
                              : "rgba(0,0,0,0.16)",
                        }}
                        className="relative w-10 h-5 rounded-full transition-colors border-none cursor-pointer shrink-0"
                      >
                        <span
                          className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                            alarm.enabled ? "left-[22px]" : "left-0.5"
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-[13.5px] font-medium truncate">{alarm.label}</div>
                    <div className="flex items-center gap-1">
                      {WEEKDAY_LABELS.map((dayLbl, idx) => {
                        const active = alarm.days.includes(idx);
                        return (
                          <span
                            key={dayLbl}
                            style={
                              active
                                ? {
                                    backgroundColor: isDark
                                      ? "rgba(76, 194, 255, 0.2)"
                                      : "rgba(0, 103, 184, 0.14)",
                                    color: palette.accent,
                                  }
                                : {
                                    color: palette.textMuted,
                                  }
                            }
                            className={`w-6 h-6 rounded-full flex items-center justify-center text-[10.5px] font-medium ${
                              active ? "" : "opacity-55"
                            }`}
                          >
                            {dayLbl}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Floating Bottom-Right Toolbar */}
      <div
        style={{
          backgroundColor: isDark ? "rgba(44, 48, 56, 0.9)" : "rgba(255, 255, 255, 0.92)",
          border: `1px solid ${palette.border}`,
        }}
        className="absolute bottom-5 right-5 z-20 rounded-[8px] shadow-lg backdrop-blur-xl px-1.5 py-1 flex items-center gap-1"
      >
        <button
          type="button"
          onClick={() => setIsEditAlarms((v) => !v)}
          title={isEditAlarms ? "Done editing" : "Edit alarms"}
          aria-label={isEditAlarms ? "Done editing" : "Edit alarms"}
          className={`w-9 h-9 rounded-[6px] flex items-center justify-center transition-colors cursor-pointer border-none ${
            isEditAlarms
              ? "bg-[#0067b8]/15 text-[#0067b8] dark:bg-[#4cc2ff]/20 dark:text-[#4cc2ff]"
              : "bg-transparent hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
          }`}
        >
          {isEditAlarms ? (
            <Check className="w-4 h-4 stroke-[2]" />
          ) : (
            <Pencil className="w-4 h-4 stroke-[1.75]" />
          )}
        </button>
        <button
          type="button"
          onClick={openCreateAlarm}
          title="Add new alarm"
          aria-label="Add new alarm"
          className="w-9 h-9 rounded-[6px] flex items-center justify-center bg-transparent hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-none"
        >
          <Plus className="w-4 h-4 stroke-[1.9]" />
        </button>
      </div>
    </div>
  );

  const renderStopwatch = () => {
    const formatted = formatStopwatchMs(swDisplayMs);
    return (
      <div className="h-full overflow-y-auto px-5 sm:px-8 py-6">
        <div className="max-w-[780px] mx-auto flex flex-col items-center gap-6 pt-4">
          <div className="text-center space-y-2">
            <div className="flex items-baseline justify-center tabular-nums select-text">
              <span className="text-[54px] sm:text-[68px] font-semibold tracking-tight leading-none">
                {formatted.main}
              </span>
              <span
                style={{ color: palette.textMuted }}
                className="text-[28px] sm:text-[34px] font-medium ml-1"
              >
                {formatted.centiseconds}
              </span>
            </div>
            <div
              style={{ color: palette.textMuted }}
              className="grid grid-cols-3 max-w-[260px] mx-auto text-[11.5px]"
            >
              <span>hr</span>
              <span>min</span>
              <span>sec</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleToggleStopwatch}
              style={{ backgroundColor: palette.accent, color: palette.accentText }}
              className="w-12 h-12 rounded-full flex items-center justify-center border-none cursor-pointer hover:opacity-90 shadow-sm"
              aria-label={swRunning ? "Pause stopwatch" : "Start stopwatch"}
            >
              {swRunning ? (
                <Pause className="w-5 h-5 fill-current" />
              ) : (
                <Play className="w-5 h-5 fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={handleLapStopwatch}
              disabled={!swRunning && swDisplayMs === 0}
              style={{
                backgroundColor: palette.buttonBg,
                border: `1px solid ${palette.buttonBorder}`,
              }}
              className="w-11 h-11 rounded-full flex items-center justify-center cursor-pointer disabled:opacity-40"
              title="Lap"
              aria-label="Record lap"
            >
              <Flag className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleResetStopwatch}
              disabled={swDisplayMs === 0 && swLaps.length === 0}
              style={{
                backgroundColor: palette.buttonBg,
                border: `1px solid ${palette.buttonBorder}`,
              }}
              className="w-11 h-11 rounded-full flex items-center justify-center cursor-pointer disabled:opacity-40"
              title="Reset"
              aria-label="Reset stopwatch"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {swLaps.length > 0 && (
            <div
              style={{
                backgroundColor: palette.surface,
                border: `1px solid ${palette.border}`,
              }}
              className="w-full rounded-[8px] overflow-hidden backdrop-blur-sm"
            >
              <div
                style={{ borderBottom: `1px solid ${palette.divider}`, color: palette.textMuted }}
                className="grid grid-cols-3 px-4 py-2.5 text-[12px] font-medium"
              >
                <span>Laps</span>
                <span>Time</span>
                <span className="text-right">Total</span>
              </div>
              <div className="max-h-[280px] overflow-y-auto divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {swLaps.map((lap) => {
                  const splitFmt = formatStopwatchMs(lap.lapMs);
                  const totalFmt = formatStopwatchMs(lap.totalMs);
                  const isFastest = lap.index === stopwatchStats.fastestIdx;
                  const isSlowest = lap.index === stopwatchStats.slowestIdx;
                  return (
                    <div
                      key={lap.index}
                      className="grid grid-cols-3 items-center px-4 py-2.5 text-[13px] tabular-nums"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{lap.index}</span>
                        {isFastest && (
                          <span className="text-[10.5px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-medium">
                            Fastest
                          </span>
                        )}
                        {isSlowest && (
                          <span className="text-[10.5px] px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-400 font-medium">
                            Slowest
                          </span>
                        )}
                      </div>
                      <span>
                        {splitFmt.main}
                        {splitFmt.centiseconds}
                      </span>
                      <span style={{ color: palette.textMuted }} className="text-right">
                        {totalFmt.main}
                        {totalFmt.centiseconds}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderSettings = () => (
    <div className="h-full overflow-y-auto px-5 sm:px-10 py-6 sm:py-8">
      <div className="w-full max-w-[920px] mx-auto">
        <div className="max-w-[660px] space-y-7">
          <h1
            style={{ color: palette.text }}
            className="text-[26px] sm:text-[28px] font-semibold tracking-tight"
          >
            Settings
          </h1>

          {/* App theme */}
          <section className="space-y-3">
            <div className="space-y-0.5">
              <h2 style={{ color: palette.text }} className="text-[16px] font-semibold">
                App theme
              </h2>
              <p style={{ color: palette.textMuted }} className="text-[12.5px]">
                Choose Light, Dark, or match your Sodium OS system theme across Clock.
              </p>
            </div>
            <div role="radiogroup" aria-label="App theme" className="space-y-2.5 pt-1">
              {(
                [
                  { value: "system", label: "Use system setting" },
                  { value: "light", label: "Light" },
                  { value: "dark", label: "Dark" },
                ] as const
              ).map((opt) => {
                const selected = prefs.themeOverride === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => handleUpdatePrefs({ ...prefs, themeOverride: opt.value })}
                    className="flex items-center gap-3 bg-transparent border-none p-0 cursor-pointer text-left"
                  >
                    <span
                      style={{
                        borderColor: selected ? palette.accent : palette.textMuted,
                        backgroundColor: selected ? palette.accent : "transparent",
                      }}
                      className="w-[18px] h-[18px] rounded-full border-[1.5px] flex items-center justify-center transition-colors shrink-0"
                    >
                      {selected && (
                        <span
                          style={{ backgroundColor: palette.accentText }}
                          className="w-[8px] h-[8px] rounded-full"
                        />
                      )}
                    </span>
                    <span style={{ color: palette.text }} className="text-[13.5px]">
                      {opt.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Time & Alert Preferences */}
          <section style={{ borderTop: `1px solid ${palette.divider}` }} className="pt-6 space-y-4">
            <h2 style={{ color: palette.text }} className="text-[16px] font-semibold">
              Clock &amp; Notifications
            </h2>

            <div className="space-y-3">
              {[
                {
                  label: "Use 24-hour clock format",
                  checked: prefs.hourFormat === "24h",
                  onToggle: () =>
                    handleUpdatePrefs({
                      ...prefs,
                      hourFormat: prefs.hourFormat === "24h" ? "12h" : "24h",
                    }),
                },
                {
                  label: "Show seconds on World clock cards",
                  checked: prefs.showSecondsInWorldClock,
                  onToggle: () =>
                    handleUpdatePrefs({
                      ...prefs,
                      showSecondsInWorldClock: !prefs.showSecondsInWorldClock,
                    }),
                },
                {
                  label: "Play Fluent chime sound when alarms or timers finish",
                  checked: prefs.soundEnabled,
                  onToggle: () =>
                    handleUpdatePrefs({ ...prefs, soundEnabled: !prefs.soundEnabled }),
                },
              ].map((row) => (
                <button
                  key={row.label}
                  type="button"
                  role="checkbox"
                  aria-checked={row.checked}
                  onClick={row.onToggle}
                  className="flex items-start gap-2.5 bg-transparent border-none p-0 cursor-pointer text-left"
                >
                  <span
                    style={{
                      backgroundColor: row.checked ? palette.accent : "transparent",
                      borderColor: row.checked ? palette.accent : palette.textMuted,
                      color: palette.accentText,
                    }}
                    className="mt-0.5 w-[18px] h-[18px] rounded-[4px] border-[1.5px] flex items-center justify-center shrink-0 transition-colors"
                  >
                    {row.checked && <Check className="w-3.5 h-3.5 stroke-[2.6]" />}
                  </span>
                  <span style={{ color: palette.text }} className="text-[13px] leading-snug">
                    {row.label}
                  </span>
                </button>
              ))}
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const defCities = getDefaultWorldCities();
                  const defFocus = getDefaultFocusState();
                  setWorldCities(defCities);
                  setTimers(DEFAULT_TIMERS);
                  setAlarms(DEFAULT_ALARMS);
                  setFocusState(defFocus);
                  setFocusRemainingSec(defFocus.durationMinutes * 60);
                  showAppToast("Default cities, timers, and alarms restored.", {
                    appName: "Clock",
                  });
                }}
                style={{
                  backgroundColor: palette.buttonBg,
                  border: `1px solid ${palette.buttonBorder}`,
                  color: palette.text,
                }}
                className="px-3.5 h-[30px] rounded-[5px] text-[12px] font-medium cursor-pointer"
              >
                Reset Clock data
              </button>
            </div>
          </section>

          {/* About Clock */}
          <section style={{ borderTop: `1px solid ${palette.divider}` }} className="pt-6 space-y-2">
            <button
              type="button"
              onClick={() => setAboutExpanded((v) => !v)}
              className="w-full flex items-center justify-between py-2 bg-transparent border-none cursor-pointer text-left"
            >
              <div className="flex items-center gap-3">
                <Fluent3DClockIcon className="w-7 h-7 shrink-0" />
                <div>
                  <div style={{ color: palette.text }} className="text-[14px] font-semibold">
                    Clock
                  </div>
                  <div style={{ color: palette.textMuted }} className="text-[12px]">
                    Sodium OS Clock · WinUI 3 Fluent Design
                  </div>
                </div>
              </div>
              {aboutExpanded ? (
                <ChevronDown className="w-4 h-4 opacity-60" />
              ) : (
                <ChevronRight className="w-4 h-4 opacity-60" />
              )}
            </button>
            {aboutExpanded && (
              <div
                style={{
                  backgroundColor: palette.surface,
                  border: `1px solid ${palette.border}`,
                  color: palette.textMuted,
                }}
                className="rounded-[6px] p-3.5 text-[12px] space-y-1"
              >
                <div>Version 11.2408.12.0 · Sodium OS Integration</div>
                <div>Includes Focus sessions, Timer, Alarm, Stopwatch, and World clock.</div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );

  return (
    <div
      style={{
        fontFamily:
          "'Segoe UI Variable Display', 'Segoe UI Variable Text', 'Segoe UI', 'Be Vietnam Pro', system-ui, sans-serif",
      }}
      className={`${isDark ? "dark" : ""} w-full h-full relative flex flex-col overflow-hidden ${
        isInsideWindowFrame ? "bg-transparent" : "bg-[#f3f3f3] dark:bg-[#191b1f]"
      } text-[#18181b] dark:text-[#f3f3f3] select-none`}
    >
      {/* Standalone top bar when opened outside WindowFrame (browser/mobile mode) */}
      {!isInsideWindowFrame && (
        <header className="h-11 px-2.5 border-b border-black/[0.06] dark:border-white/[0.06] bg-white/80 dark:bg-[#202226]/90 backdrop-blur-xl flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsMobileDrawerOpen((v) => !v)}
              aria-label="Toggle navigation"
              className="md:hidden w-8 h-8 rounded-[6px] flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer border-none bg-transparent"
            >
              <Menu className="w-4 h-4 stroke-[1.75]" />
            </button>
            <Fluent3DClockIcon className="w-4 h-4 shrink-0" />
            <span className="text-[13px] font-semibold">Clock</span>
          </div>
          <button
            type="button"
            onClick={() => selectTab("settings")}
            className="w-8 h-8 rounded-[6px] flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer border-none bg-transparent"
            aria-label="Clock settings"
          >
            <FluentSettingsIcon className="w-[18px] h-[18px] text-black dark:text-white" />
          </button>
        </header>
      )}

      {/* Split WinUI 3 Workspace */}
      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        {/* Desktop / Wide-Window Embedded NavigationView */}
        {!effectiveIsCompact && (
          <aside
            aria-label="Clock navigation"
            style={embeddedSurfaceStyle}
            className={`${
              isInsideWindowFrame ? "flex" : "hidden md:flex"
            } relative z-20 h-full flex-col pt-1 text-[#111827] dark:text-white select-none shrink-0 overflow-hidden transition-[width] duration-150 ${
              effectiveIsCollapsed ? "w-[52px]" : "w-[248px]"
            }`}
          >
            {!isInsideWindowFrame && (
              <div
                className={`pt-0.5 pb-1.5 flex items-center ${
                  effectiveIsCollapsed ? "justify-center px-1" : "gap-1.5 px-2.5"
                } shrink-0`}
              >
                <button
                  type="button"
                  onClick={() => setIsSidebarCollapsed((v) => !v)}
                  aria-label={effectiveIsCollapsed ? "Expand navigation" : "Collapse navigation"}
                  className="w-8 h-8 rounded-[6px] flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/10 transition-colors cursor-pointer border-none bg-transparent shrink-0"
                >
                  <Menu className="w-4 h-4 stroke-[1.75]" />
                </button>
                {!effectiveIsCollapsed && (
                  <div className="flex items-center gap-2 min-w-0 px-1">
                    <Fluent3DClockIcon className="w-4 h-4 shrink-0" />
                    <span className="text-[13px] font-semibold truncate">Clock</span>
                  </div>
                )}
              </div>
            )}
            {renderSidebarBody(effectiveIsCollapsed, desktopNavRef)}
          </aside>
        )}

        {/* Compact-Window / Mobile Overlay Hamburger Drawer */}
        <AnimatePresence>
          {effectiveIsDrawerOpen && (
            <div
              className={`${isInsideWindowFrame ? "" : "md:hidden "}absolute inset-0 z-[150] flex`}
            >
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                onClick={closeSidebarDrawer}
                className="absolute inset-0 bg-black/35 backdrop-blur-[2px]"
              />
              <motion.aside
                aria-label="Clock navigation"
                initial={{ x: -260 }}
                animate={{ x: 0 }}
                exit={{ x: -260 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                style={overlaySurfaceStyle}
                className="relative z-10 w-[252px] max-w-[82%] h-full flex flex-col border-r border-[#e5e5e5] dark:border-[#2e2e2e] text-[#111827] dark:text-white select-none shadow-xl"
              >
                <div className="px-2.5 pt-2.5 pb-2 flex items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-2 px-1">
                    <Fluent3DClockIcon className="w-4 h-4 shrink-0" />
                    <span className="text-[13px] font-semibold truncate">Clock</span>
                  </div>
                  <button
                    type="button"
                    onClick={closeSidebarDrawer}
                    aria-label="Close navigation"
                    className="w-8 h-8 rounded-[6px] flex items-center justify-center text-black dark:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer border-none bg-transparent shrink-0"
                  >
                    <X className="w-4 h-4 stroke-[1.75]" />
                  </button>
                </div>
                {renderSidebarBody(false, drawerNavRef)}
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        {/* Collapsed hover tooltip */}
        {effectiveIsCollapsed && tooltip && !effectiveIsCompact && (
          <div
            style={{ top: tooltip.top, left: tooltip.left }}
            className="fixed -translate-y-1/2 z-[9999] pointer-events-none px-2.5 py-1 rounded-[5px] bg-[#2c3037] text-white text-[11.5px] font-medium shadow-md border border-white/10 whitespace-nowrap"
          >
            {tooltip.label}
          </div>
        )}

        {/* Main Content Canvas (Mica Content Pane with rounded-tl-[8px]) */}
        <div
          style={mainContentSurfaceStyle}
          className={`flex-1 min-w-0 h-full relative flex flex-col overflow-hidden ${
            isInsideWindowFrame ? "rounded-tl-[8px]" : "bg-[#f9fafb] dark:bg-[#191b1e]"
          }`}
        >
          {/* Active Alarm / Timer Ringing Banner */}
          <AnimatePresence>
            {ringingAlert && (
              <motion.div
                initial={settings.reduceAllMotion ? false : { opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={settings.reduceAllMotion ? undefined : { opacity: 0, y: -12 }}
                className="mx-4 mt-3 px-4 py-3 rounded-[8px] bg-[#0067b8] dark:bg-[#0b4f82] text-white shadow-lg flex flex-wrap items-center justify-between gap-3 z-30 shrink-0"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <AlarmClock className="w-5 h-5 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold truncate">{ringingAlert.title}</div>
                    <div className="text-[12px] text-white/85 truncate">
                      {ringingAlert.subtitle}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {ringingAlert.kind === "alarm" && (
                    <button
                      type="button"
                      onClick={() => {
                        setAlarms((prev) =>
                          prev.map((a) =>
                            a.id === ringingAlert.id
                              ? { ...a, snoozedUntil: Date.now() + 5 * 60 * 1000 }
                              : a,
                          ),
                        );
                        setRingingAlert(null);
                      }}
                      className="px-3 h-7 rounded-[5px] bg-white/20 hover:bg-white/30 text-white text-[12px] font-medium border-none cursor-pointer"
                    >
                      Snooze 5 min
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setRingingAlert(null)}
                    className="px-3 h-7 rounded-[5px] bg-white text-[#004e8c] text-[12px] font-semibold border-none cursor-pointer flex items-center gap-1.5"
                  >
                    <BellOff className="w-3.5 h-3.5" />
                    <span>Dismiss</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeTab}
              initial={settings.reduceAllMotion ? false : { opacity: 0, y: 52 }}
              animate={{ opacity: 1, y: 0 }}
              exit={
                settings.reduceAllMotion
                  ? undefined
                  : {
                      opacity: 0,
                      y: -10,
                      transition: { duration: 0.11, ease: [0.4, 0, 1, 1] },
                    }
              }
              transition={
                settings.reduceAllMotion
                  ? { duration: 0 }
                  : { duration: 0.34, ease: [0.16, 1, 0.3, 1] }
              }
              className="flex-1 min-h-0 h-full"
            >
              {activeTab === "world-clock" && renderWorldClock()}
              {activeTab === "focus" && renderFocusSessions()}
              {activeTab === "timer" && renderTimers()}
              {activeTab === "alarm" && renderAlarms()}
              {activeTab === "stopwatch" && renderStopwatch()}
              {activeTab === "settings" && renderSettings()}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Add World City Modal */}
      <AnimatePresence>
        {isAddCityOpen && (
          <div
            data-metro-dialog-backdrop="true"
            className="fixed inset-0 z-[260] flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]"
          >
            <motion.div
              data-metro-dialog="true"
              initial={settings.reduceAllMotion ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={settings.reduceAllMotion ? undefined : { opacity: 0, scale: 0.96 }}
              style={{
                backgroundColor: isDark ? "#282c34" : "#ffffff",
                border: `1px solid ${palette.border}`,
              }}
              className="w-full max-w-[420px] rounded-[8px] shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
            >
              <div className="px-5 pt-4 pb-3 flex items-center justify-between border-b border-black/[0.06] dark:border-white/[0.08]">
                <h2 className="text-[15.5px] font-semibold">Add a new location</h2>
                <button
                  type="button"
                  data-metro-close="true"
                  onClick={() => setIsAddCityOpen(false)}
                  aria-label="Close"
                  className="w-7 h-7 rounded-[5px] flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 border-none bg-transparent cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 space-y-3 flex-1 min-h-0 flex flex-col">
                <input
                  type="text"
                  autoFocus
                  value={citySearch}
                  onChange={(e) => setCitySearch(e.target.value)}
                  placeholder="Enter a city or timezone..."
                  className="w-full h-9 px-3 rounded-[5px] text-[13px] bg-black/[0.04] dark:bg-white/[0.07] border border-black/10 dark:border-white/15 outline-none focus:border-[#0067b8] dark:focus:border-[#4cc2ff]"
                />
                <div className="flex-1 overflow-y-auto space-y-1 max-h-[300px] pr-1">
                  {filteredCatalogCities.length === 0 ? (
                    <div
                      style={{ color: palette.textMuted }}
                      className="text-center py-8 text-[12.5px]"
                    >
                      No matching cities available.
                    </div>
                  ) : (
                    filteredCatalogCities.map((city) => {
                      const preview = formatWorldClockCity(
                        city,
                        new Date(nowMs),
                        localTimeZone,
                        prefs.hourFormat,
                      );
                      return (
                        <button
                          key={city.id}
                          type="button"
                          onClick={() => {
                            setWorldCities((prev) => [...prev, city]);
                            setSelectedCityId(city.id);
                            setIsAddCityOpen(false);
                          }}
                          className="w-full px-3 py-2 rounded-[6px] flex items-center justify-between text-left bg-transparent border-none cursor-pointer hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                        >
                          <div>
                            <div className="text-[13px] font-medium">{city.name}</div>
                            <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                              {city.country}
                            </div>
                          </div>
                          <div className="text-[12.5px] font-medium tabular-nums">
                            {preview.timeMain} {preview.meridiem}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add / Edit Timer Modal */}
      <AnimatePresence>
        {timerModalOpen && (
          <div
            data-metro-dialog-backdrop="true"
            className="fixed inset-0 z-[260] flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]"
          >
            <motion.div
              data-metro-dialog="true"
              initial={settings.reduceAllMotion ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={settings.reduceAllMotion ? undefined : { opacity: 0, scale: 0.96 }}
              style={{
                backgroundColor: isDark ? "#282c34" : "#ffffff",
                border: `1px solid ${palette.border}`,
              }}
              className="w-full max-w-[380px] rounded-[8px] shadow-2xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-[15.5px] font-semibold">
                  {editingTimerId ? "Edit timer" : "Add new timer"}
                </h2>
                <button
                  type="button"
                  data-metro-close="true"
                  onClick={() => setTimerModalOpen(false)}
                  aria-label="Close"
                  className="w-7 h-7 rounded-[5px] flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 border-none bg-transparent cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                {[
                  { label: "Hours", val: draftTimerHours, set: setDraftTimerHours, max: 23 },
                  { label: "Minutes", val: draftTimerMinutes, set: setDraftTimerMinutes, max: 59 },
                  { label: "Seconds", val: draftTimerSeconds, set: setDraftTimerSeconds, max: 59 },
                ].map((col) => (
                  <div key={col.label} className="space-y-1">
                    <label style={{ color: palette.textMuted }} className="text-[11px] block">
                      {col.label}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={col.max}
                      value={col.val}
                      onChange={(e) =>
                        col.set(Math.max(0, Math.min(col.max, Number(e.target.value) || 0)))
                      }
                      className="w-full h-11 text-center text-[20px] font-semibold tabular-nums rounded-[6px] bg-black/[0.04] dark:bg-white/[0.07] border border-black/10 dark:border-white/15 outline-none"
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-1.5">
                <label style={{ color: palette.textMuted }} className="text-[11.5px] block">
                  Timer name
                </label>
                <input
                  type="text"
                  value={draftTimerLabel}
                  onChange={(e) => setDraftTimerLabel(e.target.value)}
                  placeholder="Timer name"
                  className="w-full h-9 px-3 rounded-[5px] text-[13px] bg-black/[0.04] dark:bg-white/[0.07] border border-black/10 dark:border-white/15 outline-none"
                />
              </div>

              <div className="fluent-modal-footer flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setTimerModalOpen(false)}
                  style={{
                    backgroundColor: palette.buttonBg,
                    border: `1px solid ${palette.buttonBorder}`,
                  }}
                  className="fluent-btn-secondary px-4 h-8 rounded-[5px] text-[12.5px] font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveTimer}
                  style={{ backgroundColor: palette.accent, color: palette.accentText }}
                  className="fluent-btn-primary px-4 h-8 rounded-[5px] text-[12.5px] font-medium border-none cursor-pointer"
                >
                  Save
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add / Edit Alarm Modal */}
      <AnimatePresence>
        {alarmModalOpen && (
          <div
            data-metro-dialog-backdrop="true"
            className="fixed inset-0 z-[260] flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]"
          >
            <motion.div
              data-metro-dialog="true"
              initial={settings.reduceAllMotion ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={settings.reduceAllMotion ? undefined : { opacity: 0, scale: 0.96 }}
              style={{
                backgroundColor: isDark ? "#282c34" : "#ffffff",
                border: `1px solid ${palette.border}`,
              }}
              className="w-full max-w-[390px] rounded-[8px] shadow-2xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-[15.5px] font-semibold">
                  {editingAlarmId ? "Edit alarm" : "Add new alarm"}
                </h2>
                <button
                  type="button"
                  data-metro-close="true"
                  onClick={() => setAlarmModalOpen(false)}
                  aria-label="Close"
                  className="w-7 h-7 rounded-[5px] flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 border-none bg-transparent cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="space-y-1">
                  <label style={{ color: palette.textMuted }} className="text-[11px] block">
                    Hour (0–23)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={23}
                    value={draftAlarmHour}
                    onChange={(e) =>
                      setDraftAlarmHour(Math.max(0, Math.min(23, Number(e.target.value) || 0)))
                    }
                    className="w-full h-11 text-center text-[22px] font-semibold tabular-nums rounded-[6px] bg-black/[0.04] dark:bg-white/[0.07] border border-black/10 dark:border-white/15 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label style={{ color: palette.textMuted }} className="text-[11px] block">
                    Minute (0–59)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={59}
                    value={draftAlarmMinute}
                    onChange={(e) =>
                      setDraftAlarmMinute(Math.max(0, Math.min(59, Number(e.target.value) || 0)))
                    }
                    className="w-full h-11 text-center text-[22px] font-semibold tabular-nums rounded-[6px] bg-black/[0.04] dark:bg-white/[0.07] border border-black/10 dark:border-white/15 outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label style={{ color: palette.textMuted }} className="text-[11.5px] block">
                  Alarm name
                </label>
                <input
                  type="text"
                  value={draftAlarmLabel}
                  onChange={(e) => setDraftAlarmLabel(e.target.value)}
                  placeholder="Alarm name"
                  className="w-full h-9 px-3 rounded-[5px] text-[13px] bg-black/[0.04] dark:bg-white/[0.07] border border-black/10 dark:border-white/15 outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label style={{ color: palette.textMuted }} className="text-[11.5px] block">
                  Repeat days
                </label>
                <div className="flex items-center justify-between gap-1">
                  {WEEKDAY_LABELS.map((dayLbl, idx) => {
                    const active = draftAlarmDays.includes(idx);
                    return (
                      <button
                        key={dayLbl}
                        type="button"
                        onClick={() =>
                          setDraftAlarmDays((prev) =>
                            prev.includes(idx)
                              ? prev.filter((d) => d !== idx)
                              : [...prev, idx].sort(),
                          )
                        }
                        style={
                          active
                            ? { backgroundColor: palette.accent, color: palette.accentText }
                            : {
                                backgroundColor: palette.buttonBg,
                                border: `1px solid ${palette.buttonBorder}`,
                              }
                        }
                        className="w-9 h-9 rounded-full text-[12px] font-medium cursor-pointer border-none"
                      >
                        {dayLbl}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label style={{ color: palette.textMuted }} className="text-[11.5px] block">
                  Chime
                </label>
                <select
                  value={draftAlarmSound}
                  onChange={(e) => setDraftAlarmSound(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-[5px] text-[13px] bg-black/[0.04] dark:bg-[#22252b] border border-black/10 dark:border-white/15 outline-none"
                >
                  {ALARM_SOUNDS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="fluent-modal-footer flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setAlarmModalOpen(false)}
                  style={{
                    backgroundColor: palette.buttonBg,
                    border: `1px solid ${palette.buttonBorder}`,
                  }}
                  className="fluent-btn-secondary px-4 h-8 rounded-[5px] text-[12.5px] font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveAlarm}
                  style={{ backgroundColor: palette.accent, color: palette.accentText }}
                  className="fluent-btn-primary px-4 h-8 rounded-[5px] text-[12.5px] font-medium border-none cursor-pointer"
                >
                  Save
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
