import React, { useContext, useEffect, useMemo, useState } from "react";
import { WindowTitleBarPortalContext } from "../components/WindowFrame";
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

function formatBytesWin32(bytes: number): string {
  if (bytes <= 0) return "0 bytes";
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

const Win32Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { primary?: boolean }
> = ({ primary = false, className = "", children, disabled, ...rest }) => (
  <button
    type="button"
    disabled={disabled}
    style={{
      background: disabled
        ? "#e8e8e8"
        : primary
          ? "linear-gradient(180deg, #f3f7fd 0%, #e4ecf7 48%, #d4e0f0 52%, #e9f0fa 100%)"
          : "linear-gradient(180deg, #f5f5f5 0%, #eaeaea 48%, #dcdcdc 52%, #ebebeb 100%)",
      borderColor: disabled ? "#b5b5b5" : primary ? "#3c7fb1" : "#707070",
      boxShadow: disabled ? "none" : "inset 0 1px 0 rgba(255,255,255,0.85)",
      color: disabled ? "#8c8c8c" : "#111111",
    }}
    className={`h-[24px] px-3.5 rounded-[2px] border text-[11.5px] inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-default hover:brightness-[1.03] active:translate-y-[0.5px] ${className}`}
    {...rest}
  >
    {children}
  </button>
);

export const CleanupRecoveryWin32: React.FC<{
  navigate?: (path: string, state?: unknown) => void;
  onClose?: () => void;
}> = ({ navigate, onClose }) => {
  const { isInsideWindowFrame } = useContext(WindowTitleBarPortalContext);

  const [activeTab, setActiveTab] = useState<"cleanup" | "recovery" | "restore">("cleanup");
  const [selectedDrive, setSelectedDrive] = useState("C:");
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
        label: "Element Browser Temporary Files",
        description:
          "The Temporary Internet Files folder contains web pages stored on your hard disk for quick viewing.",
        bytes: elementCacheBytes,
        selected: true,
      },
      {
        id: "recycle-trash",
        label: `Recycle Trash (${trashCount} item${trashCount === 1 ? "" : "s"})`,
        description:
          "The Recycle Trash contains files and desktop shortcuts you have deleted from your computer.",
        bytes: trashCount * 14 * 1024 * 1024 + (trashCount > 0 ? 4.2 * 1024 * 1024 : 0),
        selected: trashCount > 0,
      },
      {
        id: "thumbnails",
        label: "Thumbnails & Fluent Shader Cache",
        description:
          "Sodium keeps a copy of all your picture, wallpaper, and video thumbnails so they display quickly.",
        bytes: 64.8 * 1024 * 1024,
        selected: true,
      },
      {
        id: "temp-files",
        label: "Temporary Sodium Setup Files",
        description:
          "Programs sometimes store temporary installation and diagnostic information in a TEMP folder.",
        bytes: 182.5 * 1024 * 1024,
        selected: true,
      },
      {
        id: "delivery-opt",
        label: "Delivery Optimization Files",
        description:
          "Delivery Optimization files are previously downloaded Store app packages that can be deleted if unused.",
        bytes: 318.0 * 1024 * 1024,
        selected: false,
        systemOnly: true,
      },
      {
        id: "win-update-cleanup",
        label: "Previous Sodium Installation(s)",
        description:
          "Files from a previous Sodium OS installation. Deleting these means you can no longer roll back.",
        bytes: 1.42 * 1024 * 1024 * 1024,
        selected: false,
        systemOnly: true,
      },
    ];
  };

  const [categories, setCategories] = useState<CleanupCategory[]>(buildInitialCategories);
  const [focusedCategoryId, setFocusedCategoryId] = useState<string>("element-cache");

  // Recovery Drive state
  const [backupSystemFiles, setBackupSystemFiles] = useState(true);
  const [recoveryTarget, setRecoveryTarget] = useState("USB Flash Drive (F:) - 32 GB");
  const [isCreatingRecovery, setIsCreatingRecovery] = useState(false);
  const [recoveryProgress, setRecoveryProgress] = useState(0);
  const [recoveryStatusLabel, setRecoveryStatusLabel] = useState("Ready to create recovery media");
  const [recoveryHistory, setRecoveryHistory] =
    useState<CreatedRecoveryDrive[]>(loadRecoveryHistory);

  // System Restore state
  const [restorePoints, setRestorePoints] = useState<RestorePoint[]>(loadRestorePoints);
  const [restorePointLabel, setRestorePointLabel] = useState("");
  const [selectedRestoreId, setSelectedRestoreId] = useState<string | null>(null);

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

  const focusedCategory =
    visibleCategories.find((c) => c.id === focusedCategoryId) || visibleCategories[0];
  const activeDriveMeta = DRIVES.find((d) => d.id === selectedDrive) || DRIVES[0];

  const handleRescan = () => {
    setIsScanning(true);
    setLastFreedBytes(null);
    window.setTimeout(() => {
      setCategories(buildInitialCategories());
      setIsScanning(false);
      showAppToast(`Drive ${selectedDrive} scan complete`, {
        appName: "Disk Cleanup (Win32)",
      });
    }, 450);
  };

  const handleCleanNow = () => {
    if (selectedBytes <= 0 || isCleaning) return;
    setIsCleaning(true);
    setCleanupProgress(15);

    window.setTimeout(() => setCleanupProgress(58), 220);
    window.setTimeout(() => setCleanupProgress(92), 480);
    window.setTimeout(() => {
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
      showAppToast(`Cleaned ${formatBytesWin32(freed)} on ${selectedDrive}`, {
        appName: "Disk Cleanup (Win32)",
      });
    }, 760);
  };

  const handleCreateRecovery = () => {
    if (isCreatingRecovery) return;
    setIsCreatingRecovery(true);
    setRecoveryProgress(18);
    setRecoveryStatusLabel("Formatting recovery drive...");

    window.setTimeout(() => {
      setRecoveryProgress(52);
      setRecoveryStatusLabel("Copying Win32 recovery utilities...");
    }, 340);
    window.setTimeout(() => {
      setRecoveryProgress(84);
      setRecoveryStatusLabel(
        backupSystemFiles ? "Copying Sodium system files..." : "Finalizing boot sector...",
      );
    }, 680);
    window.setTimeout(() => {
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
      showAppToast("Recovery drive created (Win32)", { appName: "Recovery Drive (Win32)" });
    }, 1050);
  };

  const downloadRecoveryManifest = (entry: CreatedRecoveryDrive) => {
    const payload = {
      product: "Sodium OS Recovery Media (Win32 Utility)",
      build: entry.buildTag,
      targetDrive: entry.target,
      systemFilesIncluded: entry.includeSystemFiles,
      estimatedFootprintGb: entry.sizeGb,
      createdAt: new Date(entry.createdAt).toISOString(),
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
    setSelectedRestoreId(newPoint.id);
    setRestorePointLabel("");
    showAppToast(`Created restore point "${label}"`, { appName: "System Restore (Win32)" });
  };

  const handleApplyRestorePoint = (point: RestorePoint) => {
    if (point.settingsSnapshot) {
      localStorage.setItem("waves_system_settings", point.settingsSnapshot);
    }
    if (point.pcSettingsSnapshot) {
      localStorage.setItem("sparkle_pc_settings_v1", point.pcSettingsSnapshot);
    }
    showAppToast(`Restoring "${point.label}". Reloading shell...`, {
      appName: "System Restore (Win32)",
    });
    window.setTimeout(() => {
      window.location.reload();
    }, 500);
  };

  return (
    <div
      style={{ background: "#f0f0f0", color: "#111111" }}
      className={`win32-classic-surface w-full ${
        isInsideWindowFrame ? "h-full" : "h-[calc(100vh-64px)] min-h-[540px]"
      } flex flex-col select-none overflow-hidden font-sans text-[12px]`}
    >
      {/* Classic Win32 Header Strip */}
      <div
        style={{
          background: "linear-gradient(180deg, #f8fbff 0%, #e5eef9 100%)",
          borderBottom: "1px solid #c3d1e4",
        }}
        className="px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0"
      >
        <div className="flex items-center gap-2.5">
          {/* Classic Win7 Drive & Brush Vector Emblem */}
          <svg viewBox="0 0 32 32" className="w-7 h-7 shrink-0" aria-hidden="true">
            <defs>
              <linearGradient id="w32DriveBody" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f5f8fc" />
                <stop offset="100%" stopColor="#aeb9c7" />
              </linearGradient>
            </defs>
            <polygon points="6,8 26,8 29,21 3,21" fill="url(#w32DriveBody)" stroke="#5c6b7c" />
            <rect x="3" y="21" width="26" height="6" rx="1" fill="#8290a2" stroke="#4f5c6c" />
            <circle cx="24" cy="24" r="1.4" fill="#67e84b" />
            <path d="M18 4 L27 13 L23 17 L14 8 Z" fill="#f3b233" stroke="#8a5a05" />
          </svg>
          <div>
            <div className="font-semibold text-[12.5px] leading-tight text-[#003399]">
              Disk Cleanup &amp; Drive Recovery (Win32)
            </div>
            <div className="text-[11px] text-[#4b5c74]">
              cleanmgr.exe · RecoveryDrive.exe · rstrui.exe
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-[11px] text-[#333333] flex items-center gap-1.5">
            <span>Drive:</span>
            <select
              value={selectedDrive}
              onChange={(e) => setSelectedDrive(e.target.value)}
              style={{ borderColor: "#7f9db9", background: "#ffffff" }}
              className="h-[22px] px-1.5 border rounded-[2px] text-[11.5px] text-[#111111] outline-none"
            >
              {DRIVES.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
          </label>
          {navigate && (
            <button
              type="button"
              onClick={() => navigate("/cleanup-recovery")}
              className="text-[11px] text-[#0066cc] hover:underline cursor-pointer"
            >
              WinUI 3 ↗
            </button>
          )}
        </div>
      </div>

      {/* Classic Win32 Property Sheet Area */}
      <div className="flex-1 flex flex-col p-3 min-h-0 overflow-hidden">
        {/* Property Sheet Tabs */}
        <div className="flex items-end gap-[2px] pl-1 shrink-0 relative z-10 -mb-[1px]">
          {(
            [
              { id: "cleanup", label: "Disk Cleanup" },
              { id: "recovery", label: "Recovery Drive" },
              { id: "restore", label: "System Restore" },
            ] as const
          ).map((tabItem) => {
            const active = activeTab === tabItem.id;
            return (
              <button
                key={tabItem.id}
                type="button"
                onClick={() => setActiveTab(tabItem.id)}
                style={{
                  background: active
                    ? "#ffffff"
                    : "linear-gradient(180deg, #f4f4f4 0%, #dfdfdf 100%)",
                  borderColor: "#898c95",
                  borderBottomColor: active ? "#ffffff" : "#898c95",
                }}
                className={`px-3 py-1 border rounded-t-[2px] text-[11.5px] cursor-pointer ${
                  active ? "font-semibold pb-[5px] -mt-[2px]" : "hover:bg-[#ececec]"
                }`}
              >
                {tabItem.label}
              </button>
            );
          })}
        </div>

        {/* Property Sheet White Page Body */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #898c95",
          }}
          className="flex-1 flex flex-col p-3.5 min-h-0 overflow-y-auto sidebar-scroller"
        >
          {activeTab === "cleanup" && (
            <div className="flex-1 flex flex-col gap-3 min-h-0">
              <div className="flex items-start gap-3">
                <div className="flex-1 space-y-1">
                  <p className="leading-snug">
                    You can use Disk Cleanup to free up to{" "}
                    <strong className="font-semibold">
                      {formatBytesWin32(
                        visibleCategories.reduce((sum, item) => sum + item.bytes, 0),
                      )}
                    </strong>{" "}
                    of disk space on {activeDriveMeta.label}.
                  </p>
                  <p className="text-[11px] text-[#555555]">
                    Used: {activeDriveMeta.usedGb} GB / {activeDriveMeta.totalGb} GB
                    {lastFreedBytes !== null && (
                      <span className="ml-2 text-[#007a18] font-medium">
                        (Last cleaned: {formatBytesWin32(lastFreedBytes)})
                      </span>
                    )}
                  </p>
                </div>
                <Win32Button onClick={handleRescan} disabled={isScanning || isCleaning}>
                  {isScanning ? "Scanning..." : "Rescan"}
                </Win32Button>
              </div>

              <div className="flex flex-col flex-1 min-h-[150px]">
                <label className="text-[11.5px] mb-1">Files to delete:</label>
                <div
                  style={{
                    background: "#ffffff",
                    border: "1px solid #828790",
                    boxShadow: "inset 1px 1px 2px rgba(0,0,0,0.06)",
                  }}
                  className="flex-1 overflow-y-auto divide-y divide-[#f0f0f0]"
                >
                  {visibleCategories.map((cat) => {
                    const isFocused = focusedCategory?.id === cat.id;
                    return (
                      <div
                        key={cat.id}
                        onClick={() => setFocusedCategoryId(cat.id)}
                        className={`px-2 py-1.5 flex items-center justify-between gap-2 cursor-default ${
                          isFocused ? "bg-[#cce8ff]" : "hover:bg-[#eef6fd]"
                        }`}
                      >
                        <label className="flex items-center gap-2 flex-1 min-w-0 cursor-pointer">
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
                          />
                          <span className="truncate">{cat.label}</span>
                          {cat.systemOnly && (
                            <span className="px-1 py-0 text-[9.5px] bg-[#fff4ce] border border-[#e0c46c] text-[#664b00] rounded-[2px]">
                              System
                            </span>
                          )}
                        </label>
                        <span className="tabular-nums text-[11.5px] shrink-0 font-medium">
                          {formatBytesWin32(cat.bytes)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between text-[12px] pt-0.5">
                <span>Total amount of disk space you gain:</span>
                <strong className="tabular-nums font-semibold">
                  {formatBytesWin32(selectedBytes)}
                </strong>
              </div>

              {/* Classic GroupBox: Description */}
              <fieldset
                style={{ border: "1px solid #d5dfe5" }}
                className="rounded-[2px] px-3 py-2 text-[11.5px]"
              >
                <legend className="px-1 text-[#0046d5]">Description</legend>
                <p className="text-[#333333] leading-snug min-h-[32px]">
                  {focusedCategory?.description ||
                    "Select a category above to read what files are removed."}
                </p>
              </fieldset>

              {/* Windows 7 Green Progress Bar when Cleaning */}
              {(isCleaning || cleanupProgress > 0) && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-[#333333]">
                    <span>{isCleaning ? "Cleaning selected files..." : "Cleanup completed."}</span>
                    <span>{cleanupProgress}%</span>
                  </div>
                  <div
                    style={{
                      background: "#e6e6e6",
                      border: "1px solid #bcbcbc",
                      boxShadow: "inset 0 1px 2px rgba(0,0,0,0.12)",
                    }}
                    className="h-[15px] w-full rounded-[2px] overflow-hidden p-[1px]"
                  >
                    <div
                      style={{
                        width: `${cleanupProgress}%`,
                        background:
                          "linear-gradient(180deg, #98f09c 0%, #37c942 45%, #06b025 55%, #24c93b 100%)",
                      }}
                      className="h-full transition-[width] duration-200"
                    />
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <Win32Button
                  onClick={() => setIncludeSystemFiles((v) => !v)}
                  title="Include Sodium update & Delivery Optimization files"
                >
                  {/* Classic UAC Shield Micro Icon */}
                  <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
                    <path
                      d="M8 1 L14 3 V8 C14 11.8 11.3 14.3 8 15 C4.7 14.3 2 11.8 2 8 V3 Z"
                      fill="#1b6ec2"
                    />
                    <path d="M8 2 V8 H3 V3.6 Z" fill="#f3c623" />
                    <path d="M8 8 H13 V8 C13 11.1 10.8 13.3 8 14 Z" fill="#f3c623" />
                  </svg>
                  <span>{includeSystemFiles ? "Hide system files" : "Clean up system files"}</span>
                </Win32Button>

                <Win32Button
                  primary
                  onClick={handleCleanNow}
                  disabled={selectedBytes <= 0 || isCleaning}
                >
                  {isCleaning ? "Cleaning..." : "Clean Selected Files"}
                </Win32Button>
              </div>
            </div>
          )}

          {activeTab === "recovery" && (
            <div className="flex-1 flex flex-col gap-3 min-h-0">
              <div className="border-b border-[#d9e4f1] pb-2">
                <div className="text-[13px] font-semibold text-[#003399]">
                  Create a recovery drive (Win32 Wizard)
                </div>
                <p className="text-[11.5px] text-[#444444] mt-0.5">
                  Even if your PC can&apos;t start, you can use a recovery drive to reset it or
                  troubleshoot problems.
                </p>
              </div>

              <fieldset
                style={{ border: "1px solid #d5dfe5" }}
                className="rounded-[2px] px-3 py-2.5 space-y-2.5"
              >
                <legend className="px-1 text-[#0046d5]">Recovery Media Options</legend>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={backupSystemFiles}
                    onChange={(e) => setBackupSystemFiles(e.target.checked)}
                  />
                  <span>Back up system files to the recovery drive (~8.4 GB)</span>
                </label>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[#333333]">Select the USB flash drive:</span>
                  <select
                    value={recoveryTarget}
                    onChange={(e) => setRecoveryTarget(e.target.value)}
                    style={{ borderColor: "#7f9db9", background: "#ffffff" }}
                    className="h-[22px] px-2 border rounded-[2px] text-[11.5px]"
                  >
                    <option value="USB Flash Drive (F:) - 32 GB">
                      USB Flash Drive (F:) - 32 GB
                    </option>
                    <option value="External SSD (G:) - 128 GB">External SSD (G:) - 128 GB</option>
                    <option value="Virtual Recovery ISO Image">Virtual Recovery ISO Image</option>
                  </select>
                </div>

                {(isCreatingRecovery || recoveryProgress > 0) && (
                  <div className="space-y-1 pt-1">
                    <div className="flex justify-between text-[11px]">
                      <span>{recoveryStatusLabel}</span>
                      <span>{recoveryProgress}%</span>
                    </div>
                    <div
                      style={{ background: "#e6e6e6", border: "1px solid #bcbcbc" }}
                      className="h-[15px] w-full rounded-[2px] overflow-hidden p-[1px]"
                    >
                      <div
                        style={{
                          width: `${recoveryProgress}%`,
                          background:
                            "linear-gradient(180deg, #98f09c 0%, #37c942 45%, #06b025 55%, #24c93b 100%)",
                        }}
                        className="h-full transition-[width] duration-200"
                      />
                    </div>
                  </div>
                )}

                <div className="flex justify-end">
                  <Win32Button primary onClick={handleCreateRecovery} disabled={isCreatingRecovery}>
                    {isCreatingRecovery ? "Creating..." : "Create"}
                  </Win32Button>
                </div>
              </fieldset>

              <div className="flex-1 flex flex-col min-h-[120px]">
                <div className="text-[11.5px] font-medium mb-1">
                  Created Recovery Media History:
                </div>
                <div
                  style={{ border: "1px solid #828790", background: "#ffffff" }}
                  className="flex-1 overflow-y-auto"
                >
                  <table className="w-full text-left border-collapse text-[11.5px]">
                    <thead>
                      <tr className="bg-[#f3f3f3] border-b border-[#d5d5d5] text-[#333333]">
                        <th className="py-1 px-2 font-normal border-r border-[#e0e0e0]">Target</th>
                        <th className="py-1 px-2 font-normal border-r border-[#e0e0e0]">Size</th>
                        <th className="py-1 px-2 font-normal">Manifest</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recoveryHistory.length === 0 ? (
                        <tr>
                          <td colSpan={3} className="py-4 text-center text-[#666666]">
                            No recovery media created yet.
                          </td>
                        </tr>
                      ) : (
                        recoveryHistory.map((item) => (
                          <tr
                            key={item.id}
                            className="border-b border-[#f0f0f0] hover:bg-[#eef6fd]"
                          >
                            <td className="py-1 px-2 truncate max-w-[200px]">{item.target}</td>
                            <td className="py-1 px-2 tabular-nums">{item.sizeGb.toFixed(1)} GB</td>
                            <td className="py-1 px-2">
                              <button
                                type="button"
                                onClick={() => downloadRecoveryManifest(item)}
                                className="text-[#0066cc] hover:underline cursor-pointer"
                              >
                                Export JSON
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === "restore" && (
            <div className="flex-1 flex flex-col gap-3 min-h-0">
              <div className="border-b border-[#d9e4f1] pb-2">
                <div className="text-[13px] font-semibold text-[#003399]">
                  System Restore (rstrui.exe)
                </div>
                <p className="text-[11.5px] text-[#444444] mt-0.5">
                  Restore system files and settings to an earlier point in time without affecting
                  your documents.
                </p>
              </div>

              <form
                onSubmit={handleCreateRestorePoint}
                className="flex flex-wrap items-center gap-2"
              >
                <input
                  type="text"
                  value={restorePointLabel}
                  onChange={(e) => setRestorePointLabel(e.target.value)}
                  placeholder="Enter a description for the restore point..."
                  style={{ borderColor: "#7f9db9", background: "#ffffff" }}
                  className="flex-1 min-w-[200px] h-[23px] px-2 border rounded-[2px] text-[11.5px] outline-none select-text"
                />
                <Win32Button type="submit" primary>
                  Create Restore Point
                </Win32Button>
              </form>

              <div className="flex-1 flex flex-col min-h-[150px]">
                <div className="text-[11.5px] mb-1">Available restore points:</div>
                <div
                  style={{ border: "1px solid #828790", background: "#ffffff" }}
                  className="flex-1 overflow-y-auto"
                >
                  <table className="w-full text-left border-collapse text-[11.5px]">
                    <thead>
                      <tr className="bg-[#f3f3f3] border-b border-[#d5d5d5] text-[#333333]">
                        <th className="py-1 px-2 font-normal border-r border-[#e0e0e0]">
                          Date and Time
                        </th>
                        <th className="py-1 px-2 font-normal border-r border-[#e0e0e0]">
                          Description
                        </th>
                        <th className="py-1 px-2 font-normal">Type</th>
                      </tr>
                    </thead>
                    <tbody>
                      {restorePoints.length === 0 ? (
                        <tr>
                          <td colSpan={3} className="py-5 text-center text-[#666666]">
                            No restore points recorded. Create one above to snapshot settings.
                          </td>
                        </tr>
                      ) : (
                        restorePoints.map((pt) => {
                          const isSelected = selectedRestoreId === pt.id;
                          return (
                            <tr
                              key={pt.id}
                              onClick={() => setSelectedRestoreId(pt.id)}
                              className={`border-b border-[#f0f0f0] cursor-default ${
                                isSelected ? "bg-[#cce8ff]" : "hover:bg-[#eef6fd]"
                              }`}
                            >
                              <td className="py-1.5 px-2 whitespace-nowrap tabular-nums">
                                {new Date(pt.createdAt).toLocaleString()}
                              </td>
                              <td className="py-1.5 px-2 truncate max-w-[210px]">{pt.label}</td>
                              <td className="py-1.5 px-2">Manual</td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Win32Button
                  primary
                  disabled={!selectedRestoreId}
                  onClick={() => {
                    const target = restorePoints.find((p) => p.id === selectedRestoreId);
                    if (target) handleApplyRestorePoint(target);
                  }}
                >
                  Restore Selected Point
                </Win32Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Property Sheet Dialog Bar */}
      <div
        style={{ background: "#f0f0f0", borderTop: "1px solid #d4d4d4" }}
        className="px-3.5 py-2.5 flex items-center justify-end gap-2 shrink-0"
      >
        <Win32Button
          primary
          onClick={() => {
            if (activeTab === "cleanup" && selectedBytes > 0 && !isCleaning) {
              handleCleanNow();
            } else if (onClose) {
              onClose();
            } else if (navigate) {
              navigate("/");
            }
          }}
        >
          OK
        </Win32Button>
        <Win32Button
          onClick={() => {
            if (onClose) onClose();
            else if (navigate) navigate("/");
          }}
        >
          Cancel
        </Win32Button>
      </div>
    </div>
  );
};
