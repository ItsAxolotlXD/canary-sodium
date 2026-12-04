import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  AppWindow,
  ChevronDown,
  ChevronRight,
  CircleSlash,
  Cpu,
  Gauge,
  HardDrive,
  History,
  List,
  MemoryStick,
  Menu,
  Play,
  PlusCircle,
  Power,
  RotateCcw,
  Search,
  Server,
  Settings as SettingsIcon,
  Square,
  Users,
  Wifi,
  X,
} from "lucide-react";
import { useSettings } from "../hooks/useSettings";
import { WindowTitleBarPortalContext } from "../components/WindowFrame";
import { StartMenuRouteIcon } from "../components/StartAppIcons";
import { Fluent3DTaskManagerIcon } from "../components/Fluent3DIcons";
import { WindowsContextMenu, type WindowsContextMenuItem } from "../components/WindowsContextMenu";
import {
  contextMenuMotionProps,
  flyoutPanelClassName,
  flyoutPanelStyle,
} from "../components/FlyoutDropdown";
import { loadOdionSettings } from "../services/odionStorage";
import { useAuthSession } from "../services/authSession";
import { showAppToast } from "../utils/toast";

export interface TaskManagerTabRef {
  id: string;
  title: string;
  route: string;
}

interface TaskManagerProps {
  navigate?: (path: string, state?: unknown) => void;
  openTabs?: TaskManagerTabRef[];
  onCloseAppTab?: (tabId: string) => void;
  onFocusAppTab?: (tabId: string) => void;
  isElementRunning?: boolean;
  onKillElementShell?: () => void;
}

type TmSectionId =
  | "processes"
  | "performance"
  | "app-history"
  | "startup"
  | "users"
  | "details"
  | "services"
  | "settings";

type ProcessSortKey = "name" | "status" | "cpu" | "memory" | "disk" | "network" | "power";
type UpdateSpeed = "high" | "normal" | "low" | "paused";

interface ProcessRow {
  id: string;
  tabId?: string;
  route?: string;
  name: string;
  subCount?: number;
  category: "app" | "background";
  status: string;
  cpu: number;
  memoryMb: number;
  diskMb: number;
  networkMbps: number;
  power: "Very low" | "Low" | "Moderate" | "High";
  pid: number;
  publisher: string;
}

interface StartupAppEntry {
  id: string;
  name: string;
  publisher: string;
  enabled: boolean;
  impact: "High" | "Medium" | "Low" | "Not measured";
}

interface ServiceEntry {
  id: string;
  name: string;
  pid: number | null;
  description: string;
  status: "Running" | "Stopped";
  group: string;
}

interface TmPrefs {
  updateSpeed: UpdateSpeed;
  defaultPage: Exclude<TmSectionId, "settings">;
  showHeatMap: boolean;
  groupByType: boolean;
  compactRows: boolean;
}

const TM_PREFS_KEY = "sparkle_task_manager_prefs_v1";
const TM_STARTUP_KEY = "sparkle_task_manager_startup_v1";

const DEFAULT_TM_PREFS: TmPrefs = {
  updateSpeed: "normal",
  defaultPage: "processes",
  showHeatMap: true,
  groupByType: true,
  compactRows: false,
};

function loadTmPrefs(): TmPrefs {
  try {
    const raw = localStorage.getItem(TM_PREFS_KEY);
    if (!raw) return DEFAULT_TM_PREFS;
    return { ...DEFAULT_TM_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_TM_PREFS;
  }
}

const BASE_BACKGROUND_PROCESSES: ProcessRow[] = [
  {
    id: "bg-aggregator",
    name: "AggregatorHost.exe",
    category: "background",
    status: "Running",
    cpu: 0.1,
    memoryMb: 2.4,
    diskMb: 0,
    networkMbps: 0,
    power: "Very low",
    pid: 1412,
    publisher: "Sodium OS",
  },
  {
    id: "bg-defender",
    name: "Antimalware Service Executable",
    category: "background",
    status: "Running",
    cpu: 0.4,
    memoryMb: 118.4,
    diskMb: 0.2,
    networkMbps: 0,
    power: "Low",
    pid: 2248,
    publisher: "Sodium Defender",
  },
  {
    id: "bg-appframe",
    name: "Application Frame Host",
    category: "background",
    status: "Running",
    cpu: 0.1,
    memoryMb: 18.6,
    diskMb: 0,
    networkMbps: 0,
    power: "Very low",
    pid: 3180,
    publisher: "Sodium OS",
  },
  {
    id: "bg-com-surrogate",
    name: "COM Surrogate",
    category: "background",
    status: "Running",
    cpu: 0,
    memoryMb: 6.8,
    diskMb: 0,
    networkMbps: 0,
    power: "Very low",
    pid: 3892,
    publisher: "Sodium OS",
  },
  {
    id: "bg-dwm",
    name: "Desktop Window Manager",
    category: "background",
    status: "Running",
    cpu: 1.8,
    memoryMb: 92.3,
    diskMb: 0,
    networkMbps: 0,
    power: "Low",
    pid: 984,
    publisher: "Sodium Graphics",
  },
  {
    id: "bg-shell-exp",
    name: "Sodium Shell Experience Host",
    category: "background",
    status: "Running",
    cpu: 0.3,
    memoryMb: 64.2,
    diskMb: 0,
    networkMbps: 0.1,
    power: "Very low",
    pid: 4120,
    publisher: "Sodium OS",
  },
  {
    id: "bg-text-detector",
    name: "Text Detector OCR Host",
    category: "background",
    status: "Running",
    cpu: 0,
    memoryMb: 14.5,
    diskMb: 0,
    networkMbps: 0,
    power: "Very low",
    pid: 4956,
    publisher: "Sodium Utilities",
  },
  {
    id: "bg-search-idx",
    name: "Search Indexer",
    category: "background",
    status: "Running",
    cpu: 0.2,
    memoryMb: 42.1,
    diskMb: 0.4,
    networkMbps: 0,
    power: "Very low",
    pid: 5112,
    publisher: "Sodium Search",
  },
  {
    id: "bg-svchost-net",
    name: "Service Host: Network Service",
    category: "background",
    status: "Running",
    cpu: 0.2,
    memoryMb: 28.4,
    diskMb: 0,
    networkMbps: 0.3,
    power: "Very low",
    pid: 1620,
    publisher: "Sodium Server 2027",
  },
  {
    id: "bg-fontdrv",
    name: "Windows Font Cache Service",
    category: "background",
    status: "Running",
    cpu: 0,
    memoryMb: 11.2,
    diskMb: 0,
    networkMbps: 0,
    power: "Very low",
    pid: 2740,
    publisher: "Sodium OS",
  },
  {
    id: "bg-runtime-broker",
    name: "Runtime Broker",
    category: "background",
    status: "Running",
    cpu: 0.1,
    memoryMb: 22.8,
    diskMb: 0,
    networkMbps: 0,
    power: "Very low",
    pid: 5604,
    publisher: "Sodium OS",
  },
  {
    id: "bg-telemetry",
    name: "Sodium Diagnostics Policy Service",
    category: "background",
    status: "Running",
    cpu: 0,
    memoryMb: 9.6,
    diskMb: 0,
    networkMbps: 0,
    power: "Very low",
    pid: 6012,
    publisher: "Sodium Server 2027",
  },
];

const INITIAL_STARTUP_APPS: StartupAppEntry[] = [
  {
    id: "st-onedrive",
    name: "Files (new) Sync Client",
    publisher: "Sodium Cloud Corp.",
    enabled: true,
    impact: "Low",
  },
  {
    id: "st-security",
    name: "Sodium Security Notification Icon",
    publisher: "Sodium OS",
    enabled: true,
    impact: "Low",
  },
  {
    id: "st-textdet",
    name: "Text Detector Quick Capture",
    publisher: "Sodium Utilities",
    enabled: true,
    impact: "Medium",
  },
  {
    id: "st-audio",
    name: "Realtek HD Audio Universal Service",
    publisher: "Realtek Semiconductor",
    enabled: true,
    impact: "Medium",
  },
  {
    id: "st-terminal",
    name: "Direct Command Tray Daemon",
    publisher: "Sodium Developer Tools",
    enabled: false,
    impact: "Low",
  },
  {
    id: "st-updater",
    name: "Sodium Insider Flight Agent",
    publisher: "Sodium Server 2027",
    enabled: true,
    impact: "High",
  },
];

const INITIAL_SERVICES: ServiceEntry[] = [
  {
    id: "svc-bits",
    name: "BITS",
    pid: 1840,
    description: "Background Intelligent Transfer Service",
    status: "Running",
    group: "netsvcs",
  },
  {
    id: "svc-dhcp",
    name: "Dhcp",
    pid: 1216,
    description: "DHCP Client",
    status: "Running",
    group: "LocalServiceNetworkRestricted",
  },
  {
    id: "svc-dnscache",
    name: "Dnscache",
    pid: 1320,
    description: "DNS Client",
    status: "Running",
    group: "NetworkService",
  },
  {
    id: "svc-dwm",
    name: "UxSms",
    pid: 984,
    description: "Desktop Window Manager Session Service",
    status: "Running",
    group: "LocalSystemNetworkRestricted",
  },
  {
    id: "svc-spooler",
    name: "Spooler",
    pid: null,
    description: "Print Spooler",
    status: "Stopped",
    group: "LocalSystemNetworkRestricted",
  },
  {
    id: "svc-onedrive",
    name: "SodiumSyncSvc",
    pid: 4390,
    description: "Files (new) Cloud Sync Engine",
    status: "Running",
    group: "SodiumServices",
  },
  {
    id: "svc-wuauserv",
    name: "wuauserv",
    pid: 3104,
    description: "Sodium Update Service",
    status: "Running",
    group: "netsvcs",
  },
  {
    id: "svc-wlan",
    name: "WlanSvc",
    pid: 2048,
    description: "WLAN AutoConfig",
    status: "Running",
    group: "LocalSystemNetworkRestricted",
  },
];

const QUICK_LAUNCH_TASKS: Array<{ label: string; command: string; route: string }> = [
  { label: "Files (new)", command: "files-new", route: "/files-new" },
  { label: "File Explorer", command: "explorer", route: "/file-explorer" },
  { label: "Notepad", command: "notepad", route: "/notepad" },
  { label: "Calculator", command: "calc", route: "/calculator" },
  { label: "Project Odion (Settings)", command: "ms-settings:", route: "/project-odion" },
  { label: "Text Detector", command: "textdetector", route: "/text-detector" },
  { label: "About Sodium (sodver)", command: "sodver", route: "/sodver" },
  { label: "Watch Live TV", command: "watch", route: "/live-tv" },
];

const NAV_ITEMS: Array<{
  id: Exclude<TmSectionId, "settings">;
  label: string;
  icon: React.ReactNode;
}> = [
  { id: "processes", label: "Processes", icon: <AppWindow className="w-[15px] h-[15px]" /> },
  { id: "performance", label: "Performance", icon: <Activity className="w-[15px] h-[15px]" /> },
  { id: "app-history", label: "App history", icon: <History className="w-[15px] h-[15px]" /> },
  { id: "startup", label: "Startup apps", icon: <Gauge className="w-[15px] h-[15px]" /> },
  { id: "users", label: "Users", icon: <Users className="w-[15px] h-[15px]" /> },
  { id: "details", label: "Details", icon: <List className="w-[15px] h-[15px]" /> },
  { id: "services", label: "Services", icon: <Server className="w-[15px] h-[15px]" /> },
];

const SparklineSvg: React.FC<{
  values: number[];
  stroke: string;
  fill: string;
  height?: number;
}> = ({ values, stroke, fill, height = 38 }) => {
  const w = 100;
  const h = height;
  const pts = values.map((v, i) => {
    const x = (i / Math.max(1, values.length - 1)) * w;
    const y = h - (Math.max(0, Math.min(100, v)) / 100) * (h - 4) - 2;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const areaPath = `M 0,${h} L ${pts.join(" L ")} L ${w},${h} Z`;
  const linePath = `M ${pts.join(" L ")}`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="w-full h-full">
      <path d={areaPath} fill={fill} />
      <path d={linePath} fill="none" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
};

function getHeatMapBackground(
  intensity: number,
  isDark: boolean,
  enabled: boolean,
): string | undefined {
  if (!enabled) return undefined;
  const clamped = Math.max(0, Math.min(1, intensity));
  if (isDark) {
    if (clamped > 0.65) return "rgba(217, 119, 6, 0.34)";
    if (clamped > 0.3) return "rgba(180, 120, 24, 0.25)";
    return "rgba(146, 108, 28, 0.16)";
  }
  if (clamped > 0.65) return "rgba(245, 158, 11, 0.28)";
  if (clamped > 0.3) return "rgba(251, 191, 36, 0.22)";
  return "rgba(254, 243, 199, 0.55)";
}

export const TaskManager: React.FC<TaskManagerProps> = ({
  navigate,
  openTabs = [],
  onCloseAppTab,
  onFocusAppTab,
  isElementRunning = true,
  onKillElementShell,
}) => {
  const { settings } = useSettings();
  const isDark = settings.theme !== "light";
  const { isInsideWindowFrame } = useContext(WindowTitleBarPortalContext);
  const authSession = useAuthSession();

  const [prefs, setPrefs] = useState<TmPrefs>(() => loadTmPrefs());
  const [activeSection, setActiveSection] = useState<TmSectionId>(() => loadTmPrefs().defaultPage);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<ProcessSortKey>("name");
  const [sortAsc, setSortAsc] = useState(true);
  const [appsExpanded, setAppsExpanded] = useState(true);
  const [bgExpanded, setBgExpanded] = useState(true);

  const [isViewMenuOpen, setIsViewMenuOpen] = useState(false);
  const [isRunModalOpen, setIsRunModalOpen] = useState(false);
  const [runInput, setRunInput] = useState("notepad");
  const viewMenuRef = useRef<HTMLDivElement>(null);

  const [endedIds, setEndedIds] = useState<string[]>([]);
  const [tickCount, setTickCount] = useState(0);
  const [perfTab, setPerfTab] = useState<"cpu" | "memory" | "disk" | "network" | "gpu">("cpu");

  const [cpuSeries, setCpuSeries] = useState<number[]>(() =>
    Array.from({ length: 30 }, (_, i) => 12 + Math.round(Math.sin(i * 0.45) * 6 + (i % 5))),
  );
  const [memSeries, setMemSeries] = useState<number[]>(() => Array.from({ length: 30 }, () => 44));
  const [diskSeries, setDiskSeries] = useState<number[]>(() =>
    Array.from({ length: 30 }, (_, i) => (i % 7 === 0 ? 6 : 2)),
  );
  const [netSeries, setNetSeries] = useState<number[]>(() =>
    Array.from({ length: 30 }, (_, i) => (i % 4 === 0 ? 4 : 1)),
  );
  const [gpuSeries, setGpuSeries] = useState<number[]>(() =>
    Array.from({ length: 30 }, (_, i) => 2 + (i % 3)),
  );

  const [startupApps, setStartupApps] = useState<StartupAppEntry[]>(() => {
    try {
      const raw = localStorage.getItem(TM_STARTUP_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return INITIAL_STARTUP_APPS;
  });

  const [services, setServices] = useState<ServiceEntry[]>(INITIAL_SERVICES);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    row: ProcessRow;
  } | null>(null);

  const [deviceInfo, setDeviceInfo] = useState(() => loadOdionSettings());
  useEffect(() => {
    const syncDevice = () => setDeviceInfo(loadOdionSettings());
    window.addEventListener("storage", syncDevice);
    return () => window.removeEventListener("storage", syncDevice);
  }, []);

  const updatePrefs = (patch: Partial<TmPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(TM_PREFS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  useEffect(() => {
    const handleOutside = (e: PointerEvent) => {
      if (viewMenuRef.current && !viewMenuRef.current.contains(e.target as Node)) {
        setIsViewMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", handleOutside);
    return () => document.removeEventListener("pointerdown", handleOutside);
  }, []);

  // Telemetry ticker driven by update speed
  useEffect(() => {
    if (prefs.updateSpeed === "paused") return;
    const ms = prefs.updateSpeed === "high" ? 750 : prefs.updateSpeed === "low" ? 2600 : 1300;
    const timer = window.setInterval(() => {
      setTickCount((c) => c + 1);
      setCpuSeries((prev) => {
        const last = prev[prev.length - 1] ?? 14;
        const next = Math.max(4, Math.min(68, Math.round(last + (Math.random() * 10 - 5))));
        return [...prev.slice(1), next];
      });
      setMemSeries((prev) => {
        const last = prev[prev.length - 1] ?? 44;
        const next = Math.max(34, Math.min(62, Math.round(last + (Math.random() * 2 - 1))));
        return [...prev.slice(1), next];
      });
      setDiskSeries((prev) => [
        ...prev.slice(1),
        Math.max(0, Math.min(24, Math.round(Math.random() * 6))),
      ]);
      setNetSeries((prev) => [
        ...prev.slice(1),
        Math.max(0, Math.min(18, Math.round(Math.random() * 5))),
      ]);
      setGpuSeries((prev) => [
        ...prev.slice(1),
        Math.max(1, Math.min(16, Math.round(Math.random() * 6))),
      ]);
    }, ms);
    return () => window.clearInterval(timer);
  }, [prefs.updateSpeed]);

  // Build dynamic process list combining real open Sodium OS tabs + background processes
  const allProcesses = useMemo<ProcessRow[]>(() => {
    const jitter = (seed: number, amp: number) =>
      Math.max(0, Number((Math.abs(Math.sin(tickCount * 0.7 + seed)) * amp).toFixed(1)));

    const activeTabRows: ProcessRow[] =
      openTabs.length > 0
        ? openTabs.map((t, idx) => ({
            id: `tab-${t.id}`,
            tabId: t.id,
            route: t.route,
            name: t.title || "Sodium App",
            subCount: t.route.startsWith("/task-manager")
              ? undefined
              : idx % 2 === 0
                ? 2
                : undefined,
            category: "app" as const,
            status: t.route.startsWith("/task-manager")
              ? "Running"
              : idx === 0
                ? "Running"
                : "Efficiency mode",
            cpu: Number((0.4 + jitter(idx + 1, 2.8)).toFixed(1)),
            memoryMb: Number((32 + idx * 14.5 + jitter(idx + 3, 6)).toFixed(1)),
            diskMb: Number((idx === 0 ? jitter(idx + 2, 0.3) : 0).toFixed(1)),
            networkMbps: Number(
              (t.route.startsWith("/live-tv") ? 1.4 + jitter(idx, 1.2) : 0).toFixed(1),
            ),
            power:
              t.route.startsWith("/live-tv") || t.route.startsWith("/craftmine")
                ? "Moderate"
                : "Very low",
            pid: 7100 + idx * 137,
            publisher: "Sodium OS",
          }))
        : [
            {
              id: "fallback-tm",
              route: "/task-manager",
              name: "Task Manager",
              category: "app",
              status: "Running",
              cpu: Number((0.7 + jitter(2, 0.9)).toFixed(1)),
              memoryMb: 36.4,
              diskMb: 0,
              networkMbps: 0,
              power: "Very low",
              pid: 7100,
              publisher: "Sodium OS",
            },
            {
              id: "fallback-files",
              route: "/files-new",
              name: "Files (new)",
              category: "app",
              status: "Running",
              cpu: 0.2,
              memoryMb: 62.7,
              diskMb: 0.1,
              networkMbps: 0,
              power: "Very low",
              pid: 7237,
              publisher: "Sodium Cloud",
            },
          ];

    const elementShellRow: ProcessRow[] = isElementRunning
      ? [
          {
            id: "shell-element-exe",
            route: "/file-explorer",
            name: "element.exe",
            category: "app",
            status: "Running",
            cpu: Number((1.2 + jitter(7, 1.4)).toFixed(1)),
            memoryMb: Number((114.8 + jitter(4, 3.2)).toFixed(1)),
            diskMb: Number(jitter(3, 0.2).toFixed(1)),
            networkMbps: 0.1,
            power: "Low",
            pid: 1024,
            publisher: "Sodium Desktop Shell (Explorer)",
          },
        ]
      : [];

    const bgRows = BASE_BACKGROUND_PROCESSES.filter((p) => !endedIds.includes(p.id)).map(
      (p, idx) => ({
        ...p,
        cpu: Number(
          Math.max(0, p.cpu + (tickCount % 3 === 0 ? jitter(idx + 9, 0.3) : 0)).toFixed(1),
        ),
      }),
    );

    return [...elementShellRow, ...activeTabRows, ...bgRows];
  }, [openTabs, endedIds, tickCount, isElementRunning]);

  const sortRows = useCallback(
    (rows: ProcessRow[]) => {
      const q = searchQuery.trim().toLowerCase();
      const filtered = q
        ? rows.filter(
            (r) =>
              r.name.toLowerCase().includes(q) ||
              String(r.pid).includes(q) ||
              r.publisher.toLowerCase().includes(q),
          )
        : rows;

      return [...filtered].sort((a, b) => {
        let cmp = 0;
        if (sortBy === "name") cmp = a.name.localeCompare(b.name);
        else if (sortBy === "status") cmp = a.status.localeCompare(b.status);
        else if (sortBy === "cpu") cmp = a.cpu - b.cpu;
        else if (sortBy === "memory") cmp = a.memoryMb - b.memoryMb;
        else if (sortBy === "disk") cmp = a.diskMb - b.diskMb;
        else if (sortBy === "network") cmp = a.networkMbps - b.networkMbps;
        else if (sortBy === "power") cmp = a.power.localeCompare(b.power);
        return sortAsc ? cmp : -cmp;
      });
    },
    [searchQuery, sortBy, sortAsc],
  );

  const appProcesses = useMemo(
    () => sortRows(allProcesses.filter((p) => p.category === "app")),
    [allProcesses, sortRows],
  );
  const bgProcesses = useMemo(
    () => sortRows(allProcesses.filter((p) => p.category === "background")),
    [allProcesses, sortRows],
  );
  const flatSortedProcesses = useMemo(() => sortRows(allProcesses), [allProcesses, sortRows]);

  const selectedProcess = useMemo(
    () => allProcesses.find((p) => p.id === selectedId) || null,
    [allProcesses, selectedId],
  );

  const liveCpu = cpuSeries[cpuSeries.length - 1] ?? 14;
  const liveMem = memSeries[memSeries.length - 1] ?? 44;
  const liveDisk = diskSeries[diskSeries.length - 1] ?? 2;
  const liveNet = netSeries[netSeries.length - 1] ?? 1;
  const liveGpu = gpuSeries[gpuSeries.length - 1] ?? 2;

  const handleSort = (key: ProcessSortKey) => {
    if (sortBy === key) setSortAsc((p) => !p);
    else {
      setSortBy(key);
      setSortAsc(key === "name");
    }
  };

  const handleEndTask = (proc: ProcessRow | null) => {
    if (!proc) return;
    if (proc.id === "shell-element-exe") {
      setSelectedId(null);
      if (onKillElementShell) {
        onKillElementShell();
      } else {
        window.dispatchEvent(new CustomEvent("sodium:kill-element-shell"));
      }
      return;
    }
    if (proc.tabId && onCloseAppTab) {
      onCloseAppTab(proc.tabId);
      setSelectedId(null);
      showAppToast(`Ended task "${proc.name}"`, { appName: "Task Manager" });
      return;
    }
    setEndedIds((prev) => [...prev, proc.id]);
    setSelectedId(null);
    showAppToast(`Terminated "${proc.name}" (PID ${proc.pid})`, { appName: "Task Manager" });
  };

  const handleRunTask = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = runInput.trim().toLowerCase().replace(/^\/+/, "");
    if (!raw) return;

    if (raw === "element.exe" || raw === "element") {
      window.dispatchEvent(new CustomEvent("sodium:restore-element-shell"));
      setIsRunModalOpen(false);
      showAppToast("Started element.exe", { appName: "Task Manager" });
      return;
    }

    const matched = QUICK_LAUNCH_TASKS.find(
      (t) =>
        t.command.toLowerCase() === raw ||
        t.label.toLowerCase().includes(raw) ||
        t.route.slice(1) === raw,
    );

    const route = matched ? matched.route : raw.startsWith("/") ? raw : `/${raw}`;
    navigate?.(route);
    setIsRunModalOpen(false);
    showAppToast(`Started "${matched ? matched.label : runInput}"`, { appName: "Task Manager" });
  };

  const toggleStartup = (id: string) => {
    setStartupApps((prev) => {
      const next = prev.map((item) =>
        item.id === id ? { ...item, enabled: !item.enabled } : item,
      );
      try {
        localStorage.setItem(TM_STARTUP_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const toggleServiceStatus = (id: string) => {
    setServices((prev) =>
      prev.map((svc) =>
        svc.id === id
          ? {
              ...svc,
              status: svc.status === "Running" ? "Stopped" : "Running",
              pid: svc.status === "Running" ? null : Math.floor(2500 + Math.random() * 5000),
            }
          : svc,
      ),
    );
  };

  const buildRowContextMenu = (row: ProcessRow): WindowsContextMenuItem[] => [
    ...(row.tabId && onFocusAppTab
      ? [
          {
            id: "tm-ctx-switch",
            label: "Switch to",
            icon: <AppWindow className="w-4 h-4" />,
            onSelect: () => onFocusAppTab(row.tabId!),
          },
        ]
      : []),
    {
      id: "tm-ctx-end",
      label: "End task",
      danger: true,
      icon: <CircleSlash className="w-4 h-4" />,
      onSelect: () => handleEndTask(row),
    },
    ...(row.route && navigate
      ? [
          {
            id: "tm-ctx-open-new",
            label: "Open new instance",
            icon: <PlusCircle className="w-4 h-4" />,
            onSelect: () => navigate(row.route!),
          },
        ]
      : []),
    { id: "tm-ctx-div", divider: true },
    {
      id: "tm-ctx-details",
      label: "Go to details",
      icon: <List className="w-4 h-4" />,
      onSelect: () => {
        setSelectedId(row.id);
        setActiveSection("details");
      },
    },
  ];

  const logicalCores =
    typeof navigator !== "undefined" && navigator.hardwareConcurrency
      ? navigator.hardwareConcurrency
      : 8;

  const userDisplayName =
    authSession?.user?.user_metadata?.full_name ||
    authSession?.user?.email?.split("@")[0] ||
    "Sodium Admin";

  const rowHeightCls = prefs.compactRows ? "h-[30px]" : "h-[36px]";

  const renderProcessRow = (row: ProcessRow) => {
    const isSelected = selectedId === row.id;
    const cpuHeat = getHeatMapBackground(row.cpu / 12, isDark, prefs.showHeatMap);
    const memHeat = getHeatMapBackground(row.memoryMb / 160, isDark, prefs.showHeatMap);
    const diskHeat = getHeatMapBackground(row.diskMb / 2, isDark, prefs.showHeatMap);
    const netHeat = getHeatMapBackground(row.networkMbps / 3, isDark, prefs.showHeatMap);
    const powerHeat = getHeatMapBackground(
      row.power === "Moderate" ? 0.7 : 0.15,
      isDark,
      prefs.showHeatMap,
    );

    return (
      <div
        key={row.id}
        role="button"
        tabIndex={0}
        onClick={() => setSelectedId(row.id)}
        onDoubleClick={() => {
          if (row.tabId && onFocusAppTab) onFocusAppTab(row.tabId);
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setSelectedId(row.id);
          setContextMenu({ x: e.clientX, y: e.clientY, row });
        }}
        className={`grid grid-cols-[minmax(190px,2.2fr)_110px_68px_82px_74px_76px_84px] items-center ${rowHeightCls} text-[12px] border-b border-black/[0.04] dark:border-white/[0.04] transition-colors cursor-default select-none ${
          isSelected
            ? "bg-[#0078d4]/20 dark:bg-[#4cc2ff]/18 text-[#111827] dark:text-white"
            : "hover:bg-black/[0.04] dark:hover:bg-white/[0.05] text-[#27272a] dark:text-[#e4e4e7]"
        }`}
      >
        <div className="px-3 flex items-center gap-2.5 min-w-0">
          {row.category === "app" && row.route ? (
            <span className="w-4 h-4 shrink-0 flex items-center justify-center">
              <StartMenuRouteIcon route={row.route} className="w-4 h-4" />
            </span>
          ) : (
            <span className="w-4 h-4 shrink-0 rounded-[3px] bg-sky-500/20 border border-sky-400/35 flex items-center justify-center text-[9px] font-bold text-sky-400">
              ⚙
            </span>
          )}
          <span className="truncate">
            {row.name}
            {row.subCount ? ` (${row.subCount})` : ""}
          </span>
        </div>

        <div className="px-2.5 h-full flex items-center gap-1.5 text-[11.5px] text-neutral-500 dark:text-neutral-400 border-l border-black/[0.05] dark:border-white/[0.05]">
          {row.status === "Efficiency mode" && (
            <span
              className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"
              title="Efficiency mode"
            />
          )}
          <span className="truncate">{row.status}</span>
        </div>

        <div
          style={{ backgroundColor: cpuHeat }}
          className="px-2.5 h-full flex items-center justify-end tabular-nums border-l border-black/[0.05] dark:border-white/[0.05]"
        >
          {row.cpu}%
        </div>
        <div
          style={{ backgroundColor: memHeat }}
          className="px-2.5 h-full flex items-center justify-end tabular-nums border-l border-black/[0.05] dark:border-white/[0.05]"
        >
          {row.memoryMb.toFixed(1)} MB
        </div>
        <div
          style={{ backgroundColor: diskHeat }}
          className="px-2.5 h-full flex items-center justify-end tabular-nums border-l border-black/[0.05] dark:border-white/[0.05]"
        >
          {row.diskMb.toFixed(1)} MB/s
        </div>
        <div
          style={{ backgroundColor: netHeat }}
          className="px-2.5 h-full flex items-center justify-end tabular-nums border-l border-black/[0.05] dark:border-white/[0.05]"
        >
          {row.networkMbps.toFixed(1)} Mbps
        </div>
        <div
          style={{ backgroundColor: powerHeat }}
          className="px-2.5 h-full flex items-center text-[11.5px] border-l border-black/[0.05] dark:border-white/[0.05]"
        >
          {row.power}
        </div>
      </div>
    );
  };

  return (
    <div
      data-task-manager-theme={settings.theme}
      className={`${isDark ? "dark" : ""} w-full h-full flex flex-col overflow-hidden select-none bg-transparent text-[#18181b] dark:text-[#f4f4f5]`}
      style={{
        fontFamily: "'Segoe UI Variable Text', 'Segoe UI', 'Be Vietnam Pro', system-ui, sans-serif",
      }}
    >
      {/* Standalone Title Bar fallback when rendered outside WindowFrame */}
      {!isInsideWindowFrame && (
        <div
          style={{
            backdropFilter: "blur(36px) saturate(160%)",
            WebkitBackdropFilter: "blur(36px) saturate(160%)",
          }}
          className="h-10 px-3 flex items-center justify-between border-b border-black/[0.08] dark:border-white/[0.08] bg-white/75 dark:bg-[#1f2126]/82 shrink-0"
        >
          <div className="flex items-center gap-2.5">
            <Fluent3DTaskManagerIcon className="w-4 h-4" />
            <span className="text-[12.5px] font-medium">Task Manager</span>
          </div>
          <span className="text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
            CPU {liveCpu}% · Mem {liveMem}%
          </span>
        </div>
      )}

      {/* WinUI 3 Split Body with Mica / Acrylic Blur Effects */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* WinUI 3 Left NavigationView Sidebar */}
        <aside
          style={{
            width: isSidebarCollapsed ? "50px" : "212px",
            backdropFilter: "blur(38px) saturate(165%)",
            WebkitBackdropFilter: "blur(38px) saturate(165%)",
          }}
          className="shrink-0 h-full flex flex-col justify-between bg-[#eef0f3]/65 dark:bg-[#1e2025]/72 transition-[width] duration-200"
        >
          <div className="p-1.5 space-y-0.5 overflow-y-auto sidebar-scroller">
            {/* Hamburger Collapse Button (Matching Image 3) */}
            <button
              type="button"
              onClick={() => setIsSidebarCollapsed((v) => !v)}
              title="Toggle navigation"
              aria-label="Toggle navigation"
              className="w-9 h-8 mb-1 rounded-[5px] flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-none bg-transparent"
            >
              <Menu className="w-4 h-4" />
            </button>

            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  title={item.label}
                  className={`relative w-full h-[36px] px-2.5 rounded-[5px] flex items-center gap-3 text-[13px] transition-colors cursor-pointer border-none text-left ${
                    isActive
                      ? "bg-black/[0.06] dark:bg-white/[0.08] font-medium text-[#111827] dark:text-white"
                      : "bg-transparent hover:bg-black/[0.04] dark:hover:bg-white/[0.05] text-[#3f3f46] dark:text-[#d4d4d8]"
                  }`}
                >
                  {isActive && (
                    <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-[#0078d4] dark:bg-[#60cdff]" />
                  )}
                  <span className="shrink-0 flex items-center justify-center">{item.icon}</span>
                  {!isSidebarCollapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>

          {/* Bottom-Pinned Settings Button (Matching Image 3) */}
          <div className="p-1.5 border-t border-black/[0.05] dark:border-white/[0.06]">
            <button
              type="button"
              onClick={() => setActiveSection("settings")}
              title="Settings"
              className={`relative w-full h-[36px] px-2.5 rounded-[5px] flex items-center gap-3 text-[13px] transition-colors cursor-pointer border-none text-left ${
                activeSection === "settings"
                  ? "bg-black/[0.06] dark:bg-white/[0.08] font-medium text-[#111827] dark:text-white"
                  : "bg-transparent hover:bg-black/[0.04] dark:hover:bg-white/[0.05] text-[#3f3f46] dark:text-[#d4d4d8]"
              }`}
            >
              {activeSection === "settings" && (
                <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-[#0078d4] dark:bg-[#60cdff]" />
              )}
              <SettingsIcon className="w-[15px] h-[15px] shrink-0" />
              {!isSidebarCollapsed && <span className="truncate">Settings</span>}
            </button>
          </div>
        </aside>

        {/* Right WinUI 3 Translucent Blurred Main Layer */}
        <div
          style={{
            backdropFilter: "blur(34px) saturate(155%)",
            WebkitBackdropFilter: "blur(34px) saturate(155%)",
          }}
          className="flex-1 min-w-0 h-full flex flex-col rounded-tl-[8px] border-t border-l border-black/[0.07] dark:border-white/[0.08] bg-white/72 dark:bg-[#23262c]/74 overflow-hidden"
        >
          {activeSection === "processes" && (
            <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
              {/* Top Hardware + System Overview Header (Matching Image 3) */}
              <div className="px-5 pt-4 pb-3 border-b border-black/[0.07] dark:border-white/[0.07] flex items-center justify-between gap-4 flex-wrap shrink-0">
                <div className="flex items-center gap-4">
                  {/* Live Mini Waveform Monitor Thumbnail */}
                  <div className="w-[74px] h-[48px] rounded-[6px] p-1 bg-[#181a1f] border border-white/15 shadow-inner overflow-hidden shrink-0">
                    <SparklineSvg
                      values={cpuSeries}
                      stroke="#60cdff"
                      fill="rgba(96, 205, 255, 0.32)"
                      height={38}
                    />
                  </div>
                  <div>
                    <div className="text-[14px] font-semibold tracking-tight">
                      {deviceInfo.deviceName || "SODIUM-SRV27"}
                    </div>
                    <div className="text-[11.5px] text-neutral-500 dark:text-neutral-400">
                      Sodium Server 2027 · Insider Preview
                    </div>
                  </div>
                </div>

                {/* Live Metric Badges */}
                <div className="flex items-center gap-5 flex-wrap text-[12px]">
                  <button
                    type="button"
                    onClick={() => {
                      setPerfTab("cpu");
                      setActiveSection("performance");
                    }}
                    className="flex items-center gap-2 hover:opacity-80 cursor-pointer border-none bg-transparent text-left"
                  >
                    <Cpu className="w-4 h-4 text-[#0078d4] dark:text-[#60cdff]" />
                    <div>
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400">CPU</div>
                      <div className="font-semibold tabular-nums">{liveCpu}%</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPerfTab("gpu");
                      setActiveSection("performance");
                    }}
                    className="flex items-center gap-2 hover:opacity-80 cursor-pointer border-none bg-transparent text-left"
                  >
                    <Activity className="w-4 h-4 text-[#0078d4] dark:text-[#60cdff]" />
                    <div>
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400">GPU</div>
                      <div className="font-semibold tabular-nums">{liveGpu}%</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPerfTab("memory");
                      setActiveSection("performance");
                    }}
                    className="flex items-center gap-2 hover:opacity-80 cursor-pointer border-none bg-transparent text-left"
                  >
                    <MemoryStick className="w-4 h-4 text-[#0078d4] dark:text-[#60cdff]" />
                    <div>
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        Memory
                      </div>
                      <div className="font-semibold tabular-nums">{liveMem}%</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPerfTab("disk");
                      setActiveSection("performance");
                    }}
                    className="flex items-center gap-2 hover:opacity-80 cursor-pointer border-none bg-transparent text-left"
                  >
                    <HardDrive className="w-4 h-4 text-[#0078d4] dark:text-[#60cdff]" />
                    <div>
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400">Disk</div>
                      <div className="font-semibold tabular-nums">{liveDisk}%</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPerfTab("network");
                      setActiveSection("performance");
                    }}
                    className="flex items-center gap-2 hover:opacity-80 cursor-pointer border-none bg-transparent text-left"
                  >
                    <Wifi className="w-4 h-4 text-[#0078d4] dark:text-[#60cdff]" />
                    <div>
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        Network
                      </div>
                      <div className="font-semibold tabular-nums">{liveNet}%</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Action Toolbar (Matching Image 3) */}
              <div className="px-4 py-2 flex items-center justify-between gap-3 border-b border-black/[0.06] dark:border-white/[0.06] shrink-0 flex-wrap">
                <div className="h-[30px] px-2.5 rounded-[5px] flex items-center gap-2 bg-black/[0.04] dark:bg-black/25 border border-black/10 dark:border-white/10 min-w-[200px]">
                  <Search className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Type a name, publisher, or PID"
                    className="w-full bg-transparent border-none outline-none text-[12px]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="cursor-pointer border-none bg-transparent text-neutral-400 hover:text-white"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 text-[12px]">
                  <button
                    type="button"
                    onClick={() => setIsRunModalOpen(true)}
                    className="h-8 px-3 rounded-[5px] flex items-center gap-1.5 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-none bg-transparent"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>Run new task</span>
                  </button>

                  <button
                    type="button"
                    disabled={!selectedProcess}
                    onClick={() => handleEndTask(selectedProcess)}
                    className={`h-8 px-3 rounded-[5px] flex items-center gap-1.5 transition-colors border-none bg-transparent ${
                      selectedProcess
                        ? "hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer"
                        : "opacity-45 cursor-not-allowed"
                    }`}
                  >
                    <CircleSlash className="w-3.5 h-3.5" />
                    <span>End task</span>
                  </button>

                  {/* View Options */}
                  <div ref={viewMenuRef} className="relative">
                    <button
                      type="button"
                      onClick={() => setIsViewMenuOpen((v) => !v)}
                      className="h-8 px-3 rounded-[5px] flex items-center gap-1.5 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-none bg-transparent"
                    >
                      <span>View</span>
                      <ChevronDown className="w-3 h-3 opacity-70" />
                    </button>
                    <AnimatePresence>
                      {isViewMenuOpen && (
                        <div
                          className="fluent-context-menu-wrapper absolute right-0 top-full mt-1 z-50"
                          style={{ overflow: "clip" }}
                        >
                          <motion.div {...contextMenuMotionProps}>
                            <div
                              role="menu"
                              style={flyoutPanelStyle}
                              className={`w-[192px] p-1.5 ${flyoutPanelClassName} fluent-context-menu shadow-none`}
                            >
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  updatePrefs({ groupByType: !prefs.groupByType });
                                  setIsViewMenuOpen(false);
                                }}
                                className="w-full h-[32px] px-3 rounded-[5px] flex items-center justify-between text-[12.5px] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer"
                              >
                                <span>Group by type</span>
                                {prefs.groupByType && <span className="text-[#0078d4]">✓</span>}
                              </button>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  updatePrefs({ showHeatMap: !prefs.showHeatMap });
                                  setIsViewMenuOpen(false);
                                }}
                                className="w-full h-[32px] px-3 rounded-[5px] flex items-center justify-between text-[12.5px] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer"
                              >
                                <span>Show heat map</span>
                                {prefs.showHeatMap && <span className="text-[#0078d4]">✓</span>}
                              </button>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  const nextExpand = !(appsExpanded && bgExpanded);
                                  setAppsExpanded(nextExpand);
                                  setBgExpanded(nextExpand);
                                  setIsViewMenuOpen(false);
                                }}
                                className="w-full h-[32px] px-3 rounded-[5px] flex items-center justify-between text-[12.5px] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer"
                              >
                                <span>
                                  {appsExpanded && bgExpanded ? "Collapse all" : "Expand all"}
                                </span>
                              </button>
                            </div>
                          </motion.div>
                        </div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>

              {/* Processes Table */}
              <div className="flex-1 min-h-0 overflow-auto">
                <div className="min-w-[660px]">
                  {/* Sticky Column Header with Live Totals (Matching Image 3) */}
                  <div className="grid grid-cols-[minmax(190px,2.2fr)_110px_68px_82px_74px_76px_84px] items-end h-[48px] text-[11.5px] border-b border-black/[0.08] dark:border-white/[0.08] bg-[#f4f5f7]/90 dark:bg-[#23262c]/92 backdrop-blur-md sticky top-0 z-10">
                    <button
                      type="button"
                      onClick={() => handleSort("name")}
                      className="px-3 pb-2 h-full flex items-end gap-1 font-medium text-left hover:bg-black/[0.04] dark:hover:bg-white/[0.05] cursor-pointer border-none bg-transparent"
                    >
                      <span>Name</span>
                      {sortBy === "name" && <span>{sortAsc ? "⌃" : "⌄"}</span>}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSort("status")}
                      className="px-2.5 pb-2 h-full flex items-end gap-1 font-medium text-left border-l border-black/[0.05] dark:border-white/[0.05] hover:bg-black/[0.04] dark:hover:bg-white/[0.05] cursor-pointer border-t-0 border-r-0 border-b-0 bg-transparent"
                    >
                      <span>Status</span>
                      {sortBy === "status" && <span>{sortAsc ? "⌃" : "⌄"}</span>}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSort("cpu")}
                      className="px-2.5 pb-1.5 h-full flex flex-col justify-end items-end border-l border-black/[0.05] dark:border-white/[0.05] hover:bg-black/[0.04] dark:hover:bg-white/[0.05] cursor-pointer border-t-0 border-r-0 border-b-0 bg-transparent"
                    >
                      <span className="text-[13px] font-semibold tabular-nums">{liveCpu}%</span>
                      <span className="text-[11px] opacity-80">CPU</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSort("memory")}
                      className="px-2.5 pb-1.5 h-full flex flex-col justify-end items-end border-l border-black/[0.05] dark:border-white/[0.05] hover:bg-black/[0.04] dark:hover:bg-white/[0.05] cursor-pointer border-t-0 border-r-0 border-b-0 bg-transparent"
                    >
                      <span className="text-[13px] font-semibold tabular-nums">{liveMem}%</span>
                      <span className="text-[11px] opacity-80">Memory</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSort("disk")}
                      className="px-2.5 pb-1.5 h-full flex flex-col justify-end items-end border-l border-black/[0.05] dark:border-white/[0.05] hover:bg-black/[0.04] dark:hover:bg-white/[0.05] cursor-pointer border-t-0 border-r-0 border-b-0 bg-transparent"
                    >
                      <span className="text-[13px] font-semibold tabular-nums">{liveDisk}%</span>
                      <span className="text-[11px] opacity-80">Disk</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSort("network")}
                      className="px-2.5 pb-1.5 h-full flex flex-col justify-end items-end border-l border-black/[0.05] dark:border-white/[0.05] hover:bg-black/[0.04] dark:hover:bg-white/[0.05] cursor-pointer border-t-0 border-r-0 border-b-0 bg-transparent"
                    >
                      <span className="text-[13px] font-semibold tabular-nums">{liveNet}%</span>
                      <span className="text-[11px] opacity-80">Network</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSort("power")}
                      className="px-2.5 pb-2 h-full flex items-end font-medium text-left border-l border-black/[0.05] dark:border-white/[0.05] hover:bg-black/[0.04] dark:hover:bg-white/[0.05] cursor-pointer border-t-0 border-r-0 border-b-0 bg-transparent"
                    >
                      <span className="truncate">Power usage</span>
                    </button>
                  </div>

                  {prefs.groupByType ? (
                    <>
                      {/* Apps Group Header */}
                      <button
                        type="button"
                        onClick={() => setAppsExpanded((v) => !v)}
                        className="w-full h-[32px] px-3 flex items-center gap-1.5 text-[12.5px] font-semibold hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer border-none bg-transparent text-left"
                      >
                        {appsExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5" />
                        )}
                        <span>Apps ({appProcesses.length})</span>
                      </button>
                      {appsExpanded && appProcesses.map(renderProcessRow)}

                      {/* Background Processes Group Header */}
                      <button
                        type="button"
                        onClick={() => setBgExpanded((v) => !v)}
                        className="w-full h-[32px] px-3 flex items-center gap-1.5 text-[12.5px] font-semibold hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer border-none bg-transparent text-left mt-1"
                      >
                        {bgExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5" />
                        )}
                        <span>Background processes ({bgProcesses.length})</span>
                      </button>
                      {bgExpanded && bgProcesses.map(renderProcessRow)}
                    </>
                  ) : (
                    flatSortedProcesses.map(renderProcessRow)
                  )}
                </div>
              </div>
            </div>
          )}

          {activeSection === "performance" && (
            <div className="flex-1 min-h-0 flex overflow-hidden">
              {/* Left Performance Selector Rail */}
              <div className="w-[215px] shrink-0 border-r border-black/[0.07] dark:border-white/[0.08] p-2 space-y-1.5 overflow-y-auto">
                {[
                  {
                    id: "cpu" as const,
                    title: "CPU",
                    sub: `${liveCpu}% ${(2.8 + liveCpu * 0.02).toFixed(2)} GHz`,
                    series: cpuSeries,
                    stroke: "#38bdf8",
                    fill: "rgba(56, 189, 248, 0.22)",
                  },
                  {
                    id: "memory" as const,
                    title: "Memory",
                    sub: `${((16 * liveMem) / 100).toFixed(1)} / 16.0 GB (${liveMem}%)`,
                    series: memSeries,
                    stroke: "#a855f7",
                    fill: "rgba(168, 85, 247, 0.22)",
                  },
                  {
                    id: "disk" as const,
                    title: "Disk 0 (C:)",
                    sub: `NVMe SSD · ${liveDisk}%`,
                    series: diskSeries,
                    stroke: "#22c55e",
                    fill: "rgba(34, 197, 94, 0.22)",
                  },
                  {
                    id: "network" as const,
                    title: "Wi-Fi",
                    sub: `S: 0.4 R: ${Math.max(0.2, liveNet * 0.4).toFixed(1)} Mbps`,
                    series: netSeries,
                    stroke: "#f59e0b",
                    fill: "rgba(245, 158, 11, 0.22)",
                  },
                  {
                    id: "gpu" as const,
                    title: "GPU 0",
                    sub: `Sodium WDDM · ${liveGpu}%`,
                    series: gpuSeries,
                    stroke: "#06b6d4",
                    fill: "rgba(6, 182, 212, 0.22)",
                  },
                ].map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setPerfTab(card.id)}
                    className={`w-full p-2.5 rounded-[6px] flex items-center gap-3 text-left transition-colors cursor-pointer border ${
                      perfTab === card.id
                        ? "bg-[#0078d4]/12 dark:bg-white/[0.08] border-[#0078d4]/40 dark:border-white/15"
                        : "bg-transparent border-transparent hover:bg-black/[0.04] dark:hover:bg-white/[0.05]"
                    }`}
                  >
                    <div className="w-[54px] h-[36px] rounded-[4px] bg-black/5 dark:bg-black/35 border border-black/10 dark:border-white/10 p-0.5 shrink-0 overflow-hidden">
                      <SparklineSvg
                        values={card.series}
                        stroke={card.stroke}
                        fill={card.fill}
                        height={32}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-semibold truncate">{card.title}</div>
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate tabular-nums">
                        {card.sub}
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              {/* Right Performance Graph & Counters */}
              <div className="flex-1 min-w-0 p-5 flex flex-col gap-4 overflow-y-auto">
                <div className="flex items-baseline justify-between gap-4 flex-wrap">
                  <h2 className="text-[20px] font-semibold tracking-tight">
                    {perfTab === "cpu"
                      ? "CPU"
                      : perfTab === "memory"
                        ? "Memory"
                        : perfTab === "disk"
                          ? "Disk 0 (C:)"
                          : perfTab === "network"
                            ? "Wi-Fi"
                            : "GPU 0"}
                  </h2>
                  <span className="text-[12.5px] text-neutral-500 dark:text-neutral-400">
                    {perfTab === "cpu"
                      ? `Sodium Virtual x64 Processor (${logicalCores} vCPUs)`
                      : perfTab === "memory"
                        ? "16.0 GB DDR5-5600"
                        : perfTab === "disk"
                          ? "128 GB NVMe Virtual Controller"
                          : perfTab === "network"
                            ? "Sodium Wi-Fi 6E Adapter"
                            : "Sodium Display Adapter (WDDM 3.2)"}
                  </span>
                </div>

                {/* Live Chart Frame */}
                <div className="h-[230px] rounded-[8px] border border-black/10 dark:border-white/10 bg-black/[0.03] dark:bg-black/30 p-2 relative overflow-hidden">
                  <div className="absolute inset-0 pointer-events-none grid grid-cols-6 grid-rows-4">
                    {Array.from({ length: 24 }).map((_, i) => (
                      <div
                        key={i}
                        className="border-r border-b border-black/[0.05] dark:border-white/[0.06]"
                      />
                    ))}
                  </div>
                  <SparklineSvg
                    values={
                      perfTab === "cpu"
                        ? cpuSeries
                        : perfTab === "memory"
                          ? memSeries
                          : perfTab === "disk"
                            ? diskSeries
                            : perfTab === "network"
                              ? netSeries
                              : gpuSeries
                    }
                    stroke={
                      perfTab === "memory"
                        ? "#a855f7"
                        : perfTab === "disk"
                          ? "#22c55e"
                          : perfTab === "network"
                            ? "#f59e0b"
                            : "#38bdf8"
                    }
                    fill={
                      perfTab === "memory"
                        ? "rgba(168, 85, 247, 0.2)"
                        : perfTab === "disk"
                          ? "rgba(34, 197, 94, 0.2)"
                          : perfTab === "network"
                            ? "rgba(245, 158, 11, 0.2)"
                            : "rgba(56, 189, 248, 0.2)"
                    }
                    height={100}
                  />
                </div>

                {/* Hardware Telemetry Summary */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-[12.5px]">
                  <div>
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Utilization
                    </div>
                    <div className="text-[18px] font-semibold tabular-nums">
                      {perfTab === "cpu"
                        ? `${liveCpu}%`
                        : perfTab === "memory"
                          ? `${liveMem}%`
                          : perfTab === "disk"
                            ? `${liveDisk}%`
                            : perfTab === "network"
                              ? `${liveNet}%`
                              : `${liveGpu}%`}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Processes
                    </div>
                    <div className="text-[18px] font-semibold tabular-nums">
                      {allProcesses.length}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Threads
                    </div>
                    <div className="text-[18px] font-semibold tabular-nums">
                      {allProcesses.length * 14 + 42}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Logical processors
                    </div>
                    <div className="text-[18px] font-semibold tabular-nums">{logicalCores}</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeSection === "app-history" && (
            <div className="flex-1 min-h-0 flex flex-col p-5 overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-[18px] font-semibold">App history</h2>
                  <p className="text-[12px] text-neutral-500 dark:text-neutral-400">
                    Resource usage summary for installed Sodium apps since last boot
                  </p>
                </div>
              </div>
              <div className="rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] overflow-hidden">
                <div className="grid grid-cols-[2fr_1fr_1fr_1fr] px-3 py-2 text-[11.5px] font-medium text-neutral-500 dark:text-neutral-400 bg-black/[0.03] dark:bg-white/[0.04]">
                  <span>Name</span>
                  <span className="text-right">CPU time</span>
                  <span className="text-right">Network</span>
                  <span className="text-right">Notifications</span>
                </div>
                {[
                  {
                    name: "Files (new)",
                    route: "/files-new",
                    cpu: "0:02:14",
                    net: "42.8 MB",
                    tile: "0.4 MB",
                  },
                  {
                    name: "Watch",
                    route: "/live-tv",
                    cpu: "0:08:42",
                    net: "418.2 MB",
                    tile: "1.2 MB",
                  },
                  {
                    name: "Project Odion",
                    route: "/project-odion",
                    cpu: "0:01:09",
                    net: "3.1 MB",
                    tile: "0.1 MB",
                  },
                  {
                    name: "Photos",
                    route: "/photos",
                    cpu: "0:01:55",
                    net: "18.4 MB",
                    tile: "0.6 MB",
                  },
                  { name: "Notepad", route: "/notepad", cpu: "0:00:36", net: "0 MB", tile: "0 MB" },
                ].map((item) => (
                  <div
                    key={item.name}
                    className="grid grid-cols-[2fr_1fr_1fr_1fr] items-center px-3 h-10 text-[12.5px] border-t border-black/[0.06] dark:border-white/[0.06]"
                  >
                    <span className="flex items-center gap-2.5">
                      <StartMenuRouteIcon route={item.route} className="w-4 h-4 shrink-0" />
                      <span>{item.name}</span>
                    </span>
                    <span className="text-right tabular-nums">{item.cpu}</span>
                    <span className="text-right tabular-nums">{item.net}</span>
                    <span className="text-right tabular-nums">{item.tile}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeSection === "startup" && (
            <div className="flex-1 min-h-0 flex flex-col p-5 overflow-y-auto">
              <div className="mb-4">
                <h2 className="text-[18px] font-semibold">Startup apps</h2>
                <p className="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Manage applications that start automatically when you sign in
                </p>
              </div>
              <div className="rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] overflow-hidden">
                <div className="grid grid-cols-[2fr_1.4fr_90px_110px_90px] px-3 py-2 text-[11.5px] font-medium text-neutral-500 dark:text-neutral-400 bg-black/[0.03] dark:bg-white/[0.04]">
                  <span>Name</span>
                  <span>Publisher</span>
                  <span>Status</span>
                  <span>Startup impact</span>
                  <span className="text-right">Action</span>
                </div>
                {startupApps.map((app) => (
                  <div
                    key={app.id}
                    className="grid grid-cols-[2fr_1.4fr_90px_110px_90px] items-center px-3 h-10 text-[12.5px] border-t border-black/[0.06] dark:border-white/[0.06]"
                  >
                    <span className="truncate font-medium">{app.name}</span>
                    <span className="truncate text-neutral-500 dark:text-neutral-400">
                      {app.publisher}
                    </span>
                    <span className={app.enabled ? "text-emerald-500" : "text-neutral-400"}>
                      {app.enabled ? "Enabled" : "Disabled"}
                    </span>
                    <span>{app.impact}</span>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => toggleStartup(app.id)}
                        className="h-7 px-2.5 rounded-[5px] text-[11.5px] border border-black/15 dark:border-white/15 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer bg-transparent"
                      >
                        {app.enabled ? "Disable" : "Enable"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeSection === "users" && (
            <div className="flex-1 min-h-0 p-5 overflow-y-auto space-y-4">
              <h2 className="text-[18px] font-semibold">Users</h2>
              <div className="rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] p-4 bg-black/[0.02] dark:bg-white/[0.03] flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#0078d4] text-white flex items-center justify-center font-semibold">
                    {userDisplayName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="text-[14px] font-semibold">{userDisplayName}</div>
                    <div className="text-[12px] text-neutral-500 dark:text-neutral-400">
                      Active Session · {allProcesses.length} running processes
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-6 text-[12.5px] tabular-nums">
                  <div>
                    <span className="text-neutral-500 dark:text-neutral-400 mr-1.5">CPU:</span>
                    <strong>{liveCpu}%</strong>
                  </div>
                  <div>
                    <span className="text-neutral-500 dark:text-neutral-400 mr-1.5">Memory:</span>
                    <strong>{liveMem}%</strong>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeSection === "details" && (
            <div className="flex-1 min-h-0 flex flex-col p-5 overflow-hidden">
              <h2 className="text-[18px] font-semibold mb-3">Details</h2>
              <div className="flex-1 min-h-0 overflow-y-auto rounded-[8px] border border-black/[0.08] dark:border-white/[0.08]">
                <div className="grid grid-cols-[2fr_80px_100px_90px_1fr] px-3 py-2 text-[11.5px] font-medium text-neutral-500 dark:text-neutral-400 bg-black/[0.03] dark:bg-white/[0.04] sticky top-0">
                  <span>Name</span>
                  <span>PID</span>
                  <span>Status</span>
                  <span className="text-right">Memory</span>
                  <span className="pl-4">Publisher</span>
                </div>
                {allProcesses.map((proc) => (
                  <div
                    key={`det-${proc.id}`}
                    className="grid grid-cols-[2fr_80px_100px_90px_1fr] items-center px-3 h-9 text-[12px] border-t border-black/[0.05] dark:border-white/[0.05]"
                  >
                    <span className="truncate font-mono">{proc.name}</span>
                    <span className="tabular-nums text-neutral-500 dark:text-neutral-400">
                      {proc.pid}
                    </span>
                    <span>{proc.status}</span>
                    <span className="text-right tabular-nums">
                      {(proc.memoryMb * 1024).toFixed(0)} K
                    </span>
                    <span className="pl-4 truncate text-neutral-500 dark:text-neutral-400">
                      {proc.publisher}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeSection === "services" && (
            <div className="flex-1 min-h-0 flex flex-col p-5 overflow-hidden">
              <h2 className="text-[18px] font-semibold mb-3">Services</h2>
              <div className="flex-1 min-h-0 overflow-y-auto rounded-[8px] border border-black/[0.08] dark:border-white/[0.08]">
                <div className="grid grid-cols-[130px_80px_2fr_100px_90px] px-3 py-2 text-[11.5px] font-medium text-neutral-500 dark:text-neutral-400 bg-black/[0.03] dark:bg-white/[0.04] sticky top-0">
                  <span>Name</span>
                  <span>PID</span>
                  <span>Description</span>
                  <span>Status</span>
                  <span className="text-right">Control</span>
                </div>
                {services.map((svc) => (
                  <div
                    key={svc.id}
                    className="grid grid-cols-[130px_80px_2fr_100px_90px] items-center px-3 h-10 text-[12px] border-t border-black/[0.05] dark:border-white/[0.05]"
                  >
                    <span className="font-mono font-medium truncate">{svc.name}</span>
                    <span className="tabular-nums text-neutral-500 dark:text-neutral-400">
                      {svc.pid ?? "—"}
                    </span>
                    <span className="truncate">{svc.description}</span>
                    <span
                      className={svc.status === "Running" ? "text-emerald-500" : "text-neutral-400"}
                    >
                      {svc.status}
                    </span>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => toggleServiceStatus(svc.id)}
                        className="h-7 px-2.5 rounded-[5px] inline-flex items-center gap-1 text-[11.5px] border border-black/15 dark:border-white/15 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer bg-transparent"
                      >
                        {svc.status === "Running" ? (
                          <>
                            <Square className="w-2.5 h-2.5" />
                            <span>Stop</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-2.5 h-2.5" />
                            <span>Start</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeSection === "settings" && (
            <div className="flex-1 min-h-0 p-6 overflow-y-auto space-y-5 max-w-2xl">
              <div className="flex items-center justify-between">
                <h2 className="text-[20px] font-semibold">Settings</h2>
                <button
                  type="button"
                  onClick={() => updatePrefs(DEFAULT_TM_PREFS)}
                  className="h-8 px-3 rounded-[5px] inline-flex items-center gap-1.5 text-[12px] border border-black/15 dark:border-white/15 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer bg-transparent"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset defaults</span>
                </button>
              </div>

              <div className="rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] divide-y divide-black/[0.06] dark:divide-white/[0.06] bg-black/[0.02] dark:bg-white/[0.03]">
                <div className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-[13px] font-medium">Real time update speed</div>
                    <div className="text-[11.5px] text-neutral-500 dark:text-neutral-400">
                      How often Task Manager samples live metrics
                    </div>
                  </div>
                  <select
                    value={prefs.updateSpeed}
                    onChange={(e) => updatePrefs({ updateSpeed: e.target.value as UpdateSpeed })}
                    className="h-8 px-2.5 rounded-[5px] bg-white dark:bg-[#2c3037] border border-black/15 dark:border-white/15 text-[12.5px] cursor-pointer"
                  >
                    <option value="high">High</option>
                    <option value="normal">Normal</option>
                    <option value="low">Low</option>
                    <option value="paused">Paused</option>
                  </select>
                </div>

                <label className="p-4 flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <div className="text-[13px] font-medium">Show heat map in Processes</div>
                    <div className="text-[11.5px] text-neutral-500 dark:text-neutral-400">
                      Shade CPU, Memory, Disk, and Network columns by usage
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.showHeatMap}
                    onChange={(e) => updatePrefs({ showHeatMap: e.target.checked })}
                    className="w-4 h-4 accent-[#0078d4] cursor-pointer"
                  />
                </label>

                <label className="p-4 flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <div className="text-[13px] font-medium">Compact row height</div>
                    <div className="text-[11.5px] text-neutral-500 dark:text-neutral-400">
                      Fit more processes in view at once
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.compactRows}
                    onChange={(e) => updatePrefs({ compactRows: e.target.checked })}
                    className="w-4 h-4 accent-[#0078d4] cursor-pointer"
                  />
                </label>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right-click Process Context Menu */}
      <AnimatePresence>
        {contextMenu && (
          <WindowsContextMenu
            key={`tm-ctx-${contextMenu.x}-${contextMenu.y}`}
            x={contextMenu.x}
            y={contextMenu.y}
            ariaLabel="Process actions"
            onClose={() => setContextMenu(null)}
            items={buildRowContextMenu(contextMenu.row)}
          />
        )}
      </AnimatePresence>

      {/* Run New Task Dialog */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isRunModalOpen && (
              <div className="fixed inset-0 z-[9995] flex items-center justify-center p-4">
                <div
                  data-metro-dialog-backdrop="true"
                  onClick={() => setIsRunModalOpen(false)}
                  className="fixed inset-0 bg-black/45 backdrop-blur-xs"
                />
                <form
                  data-metro-dialog="true"
                  onSubmit={handleRunTask}
                  className="relative w-full max-w-md rounded-[10px] overflow-hidden bg-white dark:bg-[#25282e] border border-black/10 dark:border-white/15 shadow-2xl text-[#1a1a1a] dark:text-[#f3f3f3]"
                >
                  <div className="px-5 py-3.5 border-b border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Power className="w-4 h-4 text-[#0078d4] dark:text-[#60cdff]" />
                      <h3 className="text-[14.5px] font-semibold">Create new task</h3>
                    </div>
                    <button
                      type="button"
                      data-metro-close="true"
                      onClick={() => setIsRunModalOpen(false)}
                      className="w-7 h-7 rounded-[5px] flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer border-none bg-transparent"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="p-5 space-y-3">
                    <p className="text-[12.5px] text-neutral-500 dark:text-neutral-400">
                      Type the name of a program or route, and Sodium OS will open it for you.
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="text-[12.5px] font-medium shrink-0">Open:</span>
                      <input
                        type="text"
                        autoFocus
                        value={runInput}
                        onChange={(e) => setRunInput(e.target.value)}
                        className="flex-1 h-9 px-3 rounded-[6px] bg-black/[0.04] dark:bg-black/25 border border-black/15 dark:border-white/15 outline-none focus:border-[#0078d4] text-[13px]"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {QUICK_LAUNCH_TASKS.slice(0, 6).map((preset) => (
                        <button
                          key={preset.command}
                          type="button"
                          onClick={() => setRunInput(preset.command)}
                          className="h-6 px-2 rounded-[4px] text-[11px] bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.09] dark:hover:bg-white/[0.14] cursor-pointer border-none"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="fluent-modal-footer px-5 py-3 bg-black/[0.03] dark:bg-black/20 border-t border-black/[0.08] dark:border-white/[0.08] flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsRunModalOpen(false)}
                      className="fluent-btn-secondary h-8 px-3.5 rounded-[6px] border border-black/15 dark:border-white/15 text-[12.5px] cursor-pointer bg-transparent"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="fluent-btn-primary h-8 px-4 rounded-[6px] bg-[#0078d4] text-white text-[12.5px] font-medium cursor-pointer border-none"
                    >
                      OK
                    </button>
                  </div>
                </form>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  );
};
