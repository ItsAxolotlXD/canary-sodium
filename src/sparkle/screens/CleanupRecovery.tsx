import React, { useContext, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Download,
  FileArchive,
  HardDrive,
  History,
  Layers,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
  Usb,
} from "lucide-react";
import { WindowTitleBarPortalContext } from "../components/WindowFrame";
import { useSettings } from "../hooks/useSettings";
import { emptyRecycleTrash, loadRecycleTrash } from "../services/desktopStore";
import { showAppToast } from "../utils/toast";
import { ELEMENT_CACHE_BYTES_KEY } from "./ElementBrowser";

const RESTORE_POINTS_KEY = "sparkle_restore_points_v1";
const RECOVERY_DRIVES_KEY = "sparkle_recovery_drives_v1";

interface CleanupCategory {
  id: string;
  label: string;
  description: string;
  bytes: number;
  selected: boolean;
  systemOnly?: boolean;
}

interface DriveOption {
  id: string;
  label: string;
  totalGb: number;
  usedGb: number;
}

interface RestorePoint {
  id: string;
  label: string;
  createdAt: number;
  settingsSnapshot: string | null;
  pcSettingsSnapshot: string | null;
}

interface CreatedRecoveryDrive {
  id: string;
  target: string;
  includeSystemFiles: boolean;
  sizeGb: number;
  createdAt: number;
  buildTag: string;
}

const DRIVES: DriveOption[] = [
  { id: "C:", label: "Sodium System (C:)", totalGb: 256, usedGb: 118.4 },
  { id: "D:", label: "Apps & Media (D:)", totalGb: 512, usedGb: 204.2 },
  { id: "E:", label: "Recovery Partition (E:)", totalGb: 32, usedGb: 9.8 },
];

function formatBytes(bytes: number): string {
  if (bytes <= 0) return "0 MB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function loadRestorePoints(): RestorePoint[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(RESTORE_POINTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RestorePoint[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadRecoveryHistory(): CreatedRecoveryDrive[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(RECOVERY_DRIVES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CreatedRecoveryDrive[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const CleanupRecovery: React.FC<{
  navigate?: (path: string, state?: unknown) => void;
}> = ({ navigate }) => {
  const { settings } = useSettings();
  const isDark = settings.theme !== "light";
  const { isInsideWindowFrame } = useContext(WindowTitleBarPortalContext);

  const [activeTab, setActiveTab] = useState<"cleanup" | "recovery">("cleanup");
  const [selectedDrive, setSelectedDrive] = useState<string>("C:");
  const [includeSystemFiles, setIncludeSystemFiles] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isCleaning, setIsCleaning] = useState(false);
  const [cleanupProgress, setCleanupProgress] = useState(0);
  const [lastFreedBytes, setLastFreedBytes] = useState<number | null>(null);

  const buildInitialCategories = (): CleanupCategory[] => {
    const trashCount = typeof window !== "undefined" ? loadRecycleTrash().length : 0;
    const elementCacheBytes =
      typeof window !== "undefined"
        ? Number(localStorage.getItem(ELEMENT_CACHE_BYTES_KEY) || "18874368")
        : 18874368;
    return [
      {
        id: "element-cache",
        label: "Element Browser Temporary Cache",
        description: "Cached web pages, script bundles, and site media stored locally by Element.",
        bytes: elementCacheBytes,
        selected: true,
      },
      {
        id: "recycle-trash",
        label: `Recycle Trash (${trashCount} item${trashCount === 1 ? "" : "s"})`,
        description: "Files and desktop shortcuts deleted to the Sodium Recycle Trash.",
        bytes: trashCount * 14 * 1024 * 1024 + (trashCount > 0 ? 4.2 * 1024 * 1024 : 0),
        selected: trashCount > 0,
      },
      {
        id: "thumbnails",
        label: "Thumbnails & Fluent Shader Cache",
        description: "Pre-rendered Mica wallpaper previews and Photos gallery thumbnails.",
        bytes: 64.8 * 1024 * 1024,
        selected: true,
      },
      {
        id: "temp-files",
        label: "Temporary Sodium Setup Files",
        description: "Staging packages and diagnostic logs from previous insider updates.",
        bytes: 182.5 * 1024 * 1024,
        selected: true,
      },
      {
        id: "delivery-opt",
        label: "Delivery Optimization Files",
        description: "Cached Sodium Store app installers that can be safely reclaimed.",
        bytes: 318.0 * 1024 * 1024,
        selected: false,
        systemOnly: true,
      },
      {
        id: "win-update-cleanup",
        label: "Previous Sodium Build Backups",
        description: "Superseded update files kept after upgrading to Sodium 27 vNext.",
        bytes: 1.42 * 1024 * 1024 * 1024,
        selected: false,
        systemOnly: true,
      },
    ];
  };

  const [categories, setCategories] = useState<CleanupCategory[]>(buildInitialCategories);

  // Recovery Drives state
  const [backupSystemFiles, setBackupSystemFiles] = useState(true);
  const [recoveryTarget, setRecoveryTarget] = useState("USB Flash Drive (F:) - 32 GB");
  const [isCreatingRecovery, setIsCreatingRecovery] = useState(false);
  const [recoveryProgress, setRecoveryProgress] = useState(0);
  const [recoveryStatusLabel, setRecoveryStatusLabel] = useState("Ready to create recovery media");
  const [recoveryHistory, setRecoveryHistory] =
    useState<CreatedRecoveryDrive[]>(loadRecoveryHistory);

  // Restore Points state
  const [restorePoints, setRestorePoints] = useState<RestorePoint[]>(loadRestorePoints);
  const [restorePointLabel, setRestorePointLabel] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(RESTORE_POINTS_KEY, JSON.stringify(restorePoints));
    } catch {
      // ignore
    }
  }, [restorePoints]);

  useEffect(() => {
    try {
      localStorage.setItem(RECOVERY_DRIVES_KEY, JSON.stringify(recoveryHistory));
    } catch {
      // ignore
    }
  }, [recoveryHistory]);

  const visibleCategories = useMemo(
    () => categories.filter((c) => includeSystemFiles || !c.systemOnly),
    [categories, includeSystemFiles],
  );

  const selectedBytes = useMemo(
    () => visibleCategories.filter((c) => c.selected).reduce((acc, item) => acc + item.bytes, 0),
    [visibleCategories],
  );

  const activeDriveMeta = DRIVES.find((d) => d.id === selectedDrive) || DRIVES[0];

  const handleRescanDrive = () => {
    setIsScanning(true);
    setLastFreedBytes(null);
    setTimeout(() => {
      setCategories(buildInitialCategories());
      setIsScanning(false);
      showAppToast(`Scan completed for ${selectedDrive}`, { source: "cleanup" });
    }, 550);
  };

  const handleRunCleanup = () => {
    if (selectedBytes <= 0 || isCleaning) return;
    setIsCleaning(true);
    setCleanupProgress(10);

    const step1 = setTimeout(() => setCleanupProgress(55), 250);
    const step2 = setTimeout(() => setCleanupProgress(90), 520);
    const finish = setTimeout(() => {
      const selectedIds = new Set(visibleCategories.filter((c) => c.selected).map((c) => c.id));
      const freed = selectedBytes;

      if (selectedIds.has("recycle-trash")) {
        emptyRecycleTrash();
      }
      if (selectedIds.has("element-cache")) {
        try {
          localStorage.setItem(ELEMENT_CACHE_BYTES_KEY, "0");
        } catch {
          // ignore
        }
      }

      setCategories((prev) =>
        prev.map((cat) =>
          selectedIds.has(cat.id)
            ? {
                ...cat,
                bytes: 0,
                selected: false,
                label: cat.id === "recycle-trash" ? "Recycle Trash (0 items)" : cat.label,
              }
            : cat,
        ),
      );
      setCleanupProgress(100);
      setIsCleaning(false);
      setLastFreedBytes(freed);
      showAppToast(`Freed ${formatBytes(freed)} on ${selectedDrive}`, { source: "cleanup" });
    }, 820);

    return () => {
      clearTimeout(step1);
      clearTimeout(step2);
      clearTimeout(finish);
    };
  };

  const handleCreateRecoveryDrive = () => {
    if (isCreatingRecovery) return;
    setIsCreatingRecovery(true);
    setRecoveryProgress(15);
    setRecoveryStatusLabel("Formatting recovery volume...");

    setTimeout(() => {
      setRecoveryProgress(48);
      setRecoveryStatusLabel("Copying WinRE / SodiumRE boot tools...");
    }, 380);
    setTimeout(() => {
      setRecoveryProgress(82);
      setRecoveryStatusLabel(
        backupSystemFiles
          ? "Archiving Sodium system image files..."
          : "Finalizing partition table...",
      );
    }, 760);
    setTimeout(() => {
      const entry: CreatedRecoveryDrive = {
        id: `rec-${Date.now()}`,
        target: recoveryTarget,
        includeSystemFiles: backupSystemFiles,
        sizeGb: backupSystemFiles ? 8.4 : 1.2,
        createdAt: Date.now(),
        buildTag: "Sodium 27 (Build vNext)",
      };
      setRecoveryHistory((prev) => [entry, ...prev].slice(0, 8));
      setRecoveryProgress(100);
      setRecoveryStatusLabel("The recovery drive is ready.");
      setIsCreatingRecovery(false);
      showAppToast("Recovery drive image created successfully", { source: "recovery" });
    }, 1180);
  };

  const downloadRecoveryManifest = (entry: CreatedRecoveryDrive) => {
    const payload = {
      product: "Sodium OS Recovery Media",
      build: entry.buildTag,
      targetDrive: entry.target,
      systemFilesIncluded: entry.includeSystemFiles,
      estimatedFootprintGb: entry.sizeGb,
      createdAt: new Date(entry.createdAt).toISOString(),
      bootTools: ["SodiumRE", "DiskCleanup", "SystemRestore", "DirectCommand"],
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `sodium-recovery-${entry.id}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const handleCreateRestorePoint = (e: React.FormEvent) => {
    e.preventDefault();
    const label =
      restorePointLabel.trim() || `Manual Checkpoint (${new Date().toLocaleTimeString()})`;
    const newPoint: RestorePoint = {
      id: `rp-${Date.now()}`,
      label,
      createdAt: Date.now(),
      settingsSnapshot: localStorage.getItem("waves_system_settings"),
      pcSettingsSnapshot: localStorage.getItem("sparkle_pc_settings_v1"),
    };
    setRestorePoints((prev) => [newPoint, ...prev].slice(0, 12));
    setRestorePointLabel("");
    showAppToast(`Created restore point: ${label}`, { source: "recovery" });
  };

  const handleApplyRestorePoint = (point: RestorePoint) => {
    if (point.settingsSnapshot) {
      localStorage.setItem("waves_system_settings", point.settingsSnapshot);
    }
    if (point.pcSettingsSnapshot) {
      localStorage.setItem("sparkle_pc_settings_v1", point.pcSettingsSnapshot);
    }
    showAppToast(`Restored configuration from "${point.label}". Reloading shell...`, {
      source: "recovery",
    });
    setTimeout(() => {
      window.location.reload();
    }, 550);
  };

  return (
    <div
      className={`${isDark ? "dark" : ""} w-full ${
        isInsideWindowFrame
          ? "h-full"
          : "h-[calc(100vh-64px)] min-h-[580px] rounded-[10px] border border-black/10 dark:border-white/10"
      } flex flex-col overflow-hidden bg-[#f4f5f7] dark:bg-[#1e2127] text-[#111827] dark:text-[#f3f4f6] select-none`}
    >
      {/* WinUI 3 Header & Mode Switcher */}
      <div className="px-5 py-3.5 bg-[#f9fafb] dark:bg-[#262a32] border-b border-black/[0.07] dark:border-white/[0.07] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-[8px] bg-[#0078d4]/15 dark:bg-[#4cc2ff]/15 text-[#0078d4] dark:text-[#4cc2ff] flex items-center justify-center">
            <HardDrive className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-semibold leading-tight">Cleanup and Recover Drives</h1>
            <p className="text-[11.5px] text-neutral-500 dark:text-neutral-400">
              Unified Disk Cleanup, Recycle Trash purge, System Restore, and Recovery Media utility
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {navigate && (
            <button
              type="button"
              onClick={() => navigate("/cleanup-recovery-win32")}
              className="h-8 px-2.5 rounded-[7px] text-xs font-medium bg-black/[0.05] dark:bg-white/[0.07] hover:bg-black/[0.09] dark:hover:bg-white/[0.12] border border-black/[0.06] dark:border-white/[0.07] cursor-pointer transition-colors"
            >
              Win32 Classic ↗
            </button>
          )}
          <div className="inline-flex p-1 rounded-[8px] bg-black/[0.05] dark:bg-white/[0.07] border border-black/[0.05] dark:border-white/[0.06]">
            <button
              type="button"
              onClick={() => setActiveTab("cleanup")}
              className={`h-8 px-3.5 rounded-[6px] text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors ${
                activeTab === "cleanup"
                  ? "bg-white dark:bg-[#323741] text-[#0078d4] dark:text-[#4cc2ff] shadow-xs"
                  : "opacity-75 hover:opacity-100"
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Disk Cleanup</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("recovery")}
              className={`h-8 px-3.5 rounded-[6px] text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors ${
                activeTab === "recovery"
                  ? "bg-white dark:bg-[#323741] text-[#0078d4] dark:text-[#4cc2ff] shadow-xs"
                  : "opacity-75 hover:opacity-100"
              }`}
            >
              <Usb className="w-3.5 h-3.5" />
              <span>Recovery Drives</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto sidebar-scroller p-5">
        <div className="max-w-4xl mx-auto space-y-5">
          {activeTab === "cleanup" ? (
            <>
              {/* Drive Picker + Bar */}
              <div className="p-4 rounded-[10px] bg-white dark:bg-[#262a32] border border-black/[0.07] dark:border-white/[0.08] shadow-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <label className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
                      Target drive
                    </label>
                    <select
                      value={selectedDrive}
                      onChange={(e) => setSelectedDrive(e.target.value)}
                      className="h-8 px-3 rounded-[6px] bg-black/[0.04] dark:bg-[#1b1e24] border border-black/10 dark:border-white/10 text-xs font-medium"
                    >
                      {DRIVES.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIncludeSystemFiles((v) => !v)}
                      className={`h-8 px-3 rounded-[6px] border text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors ${
                        includeSystemFiles
                          ? "bg-[#0078d4]/15 border-[#0078d4]/40 text-[#0078d4] dark:text-[#4cc2ff]"
                          : "bg-black/[0.03] dark:bg-white/[0.05] border-black/10 dark:border-white/10"
                      }`}
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                      <span>Clean up system files</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleRescanDrive}
                      disabled={isScanning}
                      className="h-8 px-3 rounded-[6px] bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.1] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? "animate-spin" : ""}`} />
                      <span>Scan</span>
                    </button>
                  </div>
                </div>

                {/* Drive bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium">{activeDriveMeta.label}</span>
                    <span className="text-neutral-500 dark:text-neutral-400">
                      {(activeDriveMeta.totalGb - activeDriveMeta.usedGb).toFixed(1)} GB free of{" "}
                      {activeDriveMeta.totalGb} GB
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-black/[0.07] dark:bg-white/[0.08] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#0078d4] dark:bg-[#4cc2ff]"
                      style={{
                        width: `${Math.round((activeDriveMeta.usedGb / activeDriveMeta.totalGb) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Cleanup Categories */}
              <div className="rounded-[10px] bg-white dark:bg-[#262a32] border border-black/[0.07] dark:border-white/[0.08] shadow-xs overflow-hidden">
                <div className="px-4 py-3 border-b border-black/[0.06] dark:border-white/[0.06] flex items-center justify-between">
                  <span className="text-xs font-semibold">Files to delete on {selectedDrive}</span>
                  <span className="text-xs font-semibold text-[#0078d4] dark:text-[#4cc2ff]">
                    Total selected: {formatBytes(selectedBytes)}
                  </span>
                </div>
                <div className="divide-y divide-black/[0.05] dark:divide-white/[0.05]">
                  {visibleCategories.map((cat) => (
                    <label
                      key={cat.id}
                      className="px-4 py-3 flex items-start justify-between gap-4 hover:bg-black/[0.02] dark:hover:bg-white/[0.03] cursor-pointer"
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={cat.selected}
                          onChange={() =>
                            setCategories((prev) =>
                              prev.map((c) =>
                                c.id === cat.id ? { ...c, selected: !c.selected } : c,
                              ),
                            )
                          }
                          className="mt-1 accent-[#0078d4]"
                        />
                        <div>
                          <div className="text-[13px] font-medium">{cat.label}</div>
                          <div className="text-[11.5px] text-neutral-500 dark:text-neutral-400">
                            {cat.description}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-semibold shrink-0 tabular-nums">
                        {formatBytes(cat.bytes)}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Action Footer */}
              <div className="p-4 rounded-[10px] bg-white dark:bg-[#262a32] border border-black/[0.07] dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs">
                  {isCleaning ? (
                    <span className="text-[#0078d4] dark:text-[#4cc2ff] font-medium">
                      Purging selected files... {cleanupProgress}%
                    </span>
                  ) : lastFreedBytes !== null ? (
                    <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
                      <CheckCircle2 className="w-4 h-4" />
                      Reclaimed {formatBytes(lastFreedBytes)} of storage space.
                    </span>
                  ) : (
                    <span className="text-neutral-500 dark:text-neutral-400">
                      Clearing Recycle Trash and Element Cache takes effect immediately across
                      Sodium OS.
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  disabled={selectedBytes <= 0 || isCleaning}
                  onClick={handleRunCleanup}
                  className="h-9 px-4 rounded-[6px] bg-[#0078d4] hover:bg-[#106ebe] disabled:opacity-45 text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  {isCleaning ? "Cleaning..." : `Clean up (${formatBytes(selectedBytes)})`}
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Create Recovery Drive Wizard */}
              <div className="p-5 rounded-[10px] bg-white dark:bg-[#262a32] border border-black/[0.07] dark:border-white/[0.08] shadow-xs space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-[8px] bg-[#0078d4]/15 text-[#0078d4] dark:text-[#4cc2ff] flex items-center justify-center shrink-0">
                    <Usb className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold">Create a Recovery Drive</h2>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                      Even if Sodium cannot start properly, bootable recovery media lets you
                      troubleshoot, restore settings, or reset this PC.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="space-y-1">
                    <label className="font-medium block">Destination USB / Image</label>
                    <select
                      value={recoveryTarget}
                      onChange={(e) => setRecoveryTarget(e.target.value)}
                      className="w-full h-9 px-3 rounded-[6px] bg-black/[0.04] dark:bg-[#1b1e24] border border-black/10 dark:border-white/10"
                    >
                      <option>USB Flash Drive (F:) - 32 GB</option>
                      <option>External SSD (G:) - 128 GB</option>
                      <option>Sodium Recovery ISO Image (.json manifest)</option>
                    </select>
                  </div>
                  <label className="p-3 rounded-[8px] bg-black/[0.025] dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.07] flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={backupSystemFiles}
                      onChange={(e) => setBackupSystemFiles(e.target.checked)}
                      className="accent-[#0078d4]"
                    />
                    <span>Back up system files to the recovery drive (~8.4 GB)</span>
                  </label>
                </div>

                {(isCreatingRecovery || recoveryProgress > 0) && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium">{recoveryStatusLabel}</span>
                      <span>{recoveryProgress}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-black/[0.08] dark:bg-white/[0.08] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                        style={{ width: `${recoveryProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={isCreatingRecovery}
                    onClick={handleCreateRecoveryDrive}
                    className="h-9 px-4 rounded-[6px] bg-[#0078d4] hover:bg-[#106ebe] disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    <FileArchive className="w-4 h-4" />
                    <span>
                      {isCreatingRecovery ? "Building Recovery Drive..." : "Create Recovery Drive"}
                    </span>
                  </button>
                </div>

                {recoveryHistory.length > 0 && (
                  <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.06] space-y-2">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                      Recent Recovery Media
                    </div>
                    {recoveryHistory.slice(0, 3).map((rec) => (
                      <div
                        key={rec.id}
                        className="px-3 py-2 rounded-[7px] bg-black/[0.025] dark:bg-white/[0.04] flex items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <div className="font-medium">{rec.target}</div>
                          <div className="text-[11px] text-neutral-500">
                            {rec.buildTag} · {rec.sizeGb} GB ·{" "}
                            {new Date(rec.createdAt).toLocaleString()}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => downloadRecoveryManifest(rec)}
                          className="h-7 px-2.5 rounded-[5px] bg-black/[0.06] dark:bg-white/[0.08] hover:bg-[#0078d4] hover:text-white flex items-center gap-1 text-[11px] font-medium cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Manifest</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* System Restore Points */}
              <div className="p-5 rounded-[10px] bg-white dark:bg-[#262a32] border border-black/[0.07] dark:border-white/[0.08] shadow-xs space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-[8px] bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <History className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold">System Restore Checkpoints</h2>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                      Save a real snapshot of your Sodium OS settings & desktop configuration and
                      roll back anytime.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleCreateRestorePoint} className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={restorePointLabel}
                    onChange={(e) => setRestorePointLabel(e.target.value)}
                    placeholder="Checkpoint description (e.g. Before registry tweaks)"
                    className="flex-1 min-w-[220px] h-9 px-3 rounded-[6px] bg-black/[0.03] dark:bg-[#1b1e24] border border-black/10 dark:border-white/10 text-xs outline-none select-text"
                  />
                  <button
                    type="submit"
                    className="h-9 px-4 rounded-[6px] bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Create Restore Point</span>
                  </button>
                </form>

                <div className="divide-y divide-black/[0.06] dark:divide-white/[0.06] rounded-[8px] border border-black/[0.07] dark:border-white/[0.07] overflow-hidden">
                  {restorePoints.map((pt) => (
                    <div
                      key={pt.id}
                      className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Layers className="w-4 h-4 text-[#0078d4] shrink-0" />
                        <div className="min-w-0">
                          <div className="font-medium truncate">{pt.label}</div>
                          <div className="text-[11px] text-neutral-500">
                            {new Date(pt.createdAt).toLocaleString()}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleApplyRestorePoint(pt)}
                          className="h-7 px-2.5 rounded-[5px] bg-[#0078d4]/10 text-[#0078d4] dark:text-[#4cc2ff] hover:bg-[#0078d4] hover:text-white font-medium flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Restore</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setRestorePoints((prev) => prev.filter((item) => item.id !== pt.id))
                          }
                          aria-label={`Delete restore point ${pt.label}`}
                          className="p-1.5 rounded hover:bg-red-500/15 text-red-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {restorePoints.length === 0 && (
                    <div className="p-6 text-center text-xs text-neutral-500">
                      No checkpoints saved yet. Create a restore point above to safeguard your
                      configuration.
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
