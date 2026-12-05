import React, { useContext, useMemo, useState } from "react";
import {
  Cpu,
  HardDrive,
  Maximize2,
  Minimize2,
  Monitor,
  Pause,
  Play,
  Power,
  RotateCw,
  ShieldAlert,
} from "lucide-react";
import { SpinningRing } from "../components/SpinningRing";
import { WindowTitleBarPortalContext } from "../components/WindowFrame";

export const SandboxVm: React.FC = () => {
  const { isInsideWindowFrame } = useContext(WindowTitleBarPortalContext);
  const [vmInstanceId, setVmInstanceId] = useState(1);
  const [isBooting, setIsBooting] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [isPowerOff, setIsPowerOff] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const isAlreadyInsideVm = useMemo(() => {
    if (typeof window === "undefined") return false;
    try {
      const params = new URLSearchParams(window.location.search);
      return window.self !== window.top && params.get("sandboxVm") === "1";
    } catch {
      return false;
    }
  }, []);

  const vmUrl = useMemo(() => {
    if (typeof window === "undefined") return "/?sandboxVm=1";
    return `${window.location.origin}/?sandboxVm=1&vm=${vmInstanceId}`;
  }, [vmInstanceId]);

  const handleRestartVm = () => {
    setIsPowerOff(false);
    setIsPaused(false);
    setIsBooting(true);
    setVmInstanceId((prev) => prev + 1);
  };

  const handleTogglePower = () => {
    if (isPowerOff) {
      handleRestartVm();
    } else {
      setIsPowerOff(true);
      setIsPaused(false);
      setIsBooting(false);
    }
  };

  return (
    <div
      className={`w-full flex flex-col bg-[#111318] text-white transition-all select-none ${
        isFullscreen
          ? "fixed inset-0 z-50 h-screen"
          : isInsideWindowFrame
            ? "h-full overflow-hidden"
            : "h-[calc(100vh-64px)] min-h-[580px] rounded-[10px] overflow-hidden border border-black/15 dark:border-white/10 shadow-sm"
      }`}
    >
      {/* Hyper-V / Sodium Sandbox Top Bar */}
      <div className="h-10 px-3 sm:px-4 bg-white dark:bg-[#23262d] border-b border-black/10 dark:border-white/10 flex items-center justify-between shrink-0 gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-black dark:text-white min-w-0">
          <div
            className={`w-2 h-2 rounded-full shrink-0 ${
              isPowerOff
                ? "bg-neutral-400"
                : isPaused
                  ? "bg-amber-500"
                  : "bg-emerald-500 animate-pulse"
            }`}
          />
          <Monitor className="w-3.5 h-3.5 text-[#0078d4] dark:text-[#4cc2ff] shrink-0" />
          <span className="truncate">Sandbox</span>
          <span className="hidden sm:inline text-[10px] text-neutral-500 dark:text-neutral-400 font-normal truncate">
            Sodium OS Virtual Machine
          </span>
          <span className="hidden lg:inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 text-neutral-600 dark:text-neutral-300 font-medium shrink-0">
            <Cpu className="w-3 h-3" />4 vCPU
          </span>
          <span className="hidden lg:inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 text-neutral-600 dark:text-neutral-300 font-medium shrink-0">
            <HardDrive className="w-3 h-3" />8 GB RAM
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => !isPowerOff && setIsPaused((prev) => !prev)}
            disabled={isPowerOff || isAlreadyInsideVm}
            title={isPaused ? "Resume VM" : "Pause VM"}
            aria-label={isPaused ? "Resume VM" : "Pause VM"}
            className="w-7 h-7 rounded-[4px] flex items-center justify-center text-black dark:text-white hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-40 cursor-pointer transition-colors"
          >
            {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={handleRestartVm}
            disabled={isAlreadyInsideVm}
            title="Restart Virtual Machine"
            aria-label="Restart Virtual Machine"
            className="w-7 h-7 rounded-[4px] flex items-center justify-center text-black dark:text-white hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-40 cursor-pointer transition-colors"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleTogglePower}
            disabled={isAlreadyInsideVm}
            title={isPowerOff ? "Power On VM" : "Power Off VM"}
            aria-label={isPowerOff ? "Power On VM" : "Power Off VM"}
            className={`w-7 h-7 rounded-[4px] flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-40 cursor-pointer transition-colors ${
              isPowerOff
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-rose-600 dark:text-rose-400"
            }`}
          >
            <Power className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIsFullscreen((prev) => !prev)}
            title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
            aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
            className="w-7 h-7 rounded-[4px] flex items-center justify-center text-black dark:text-white hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer transition-colors"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Virtual Machine Guest Display */}
      <div className="flex-1 relative w-full h-full bg-[#090b10]">
        {isAlreadyInsideVm ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 space-y-3 bg-[#12161f]">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h2 className="text-base font-semibold text-white">Nested Virtualization Guard</h2>
            <p className="text-xs text-neutral-400 max-w-md">
              You are already running inside a Sodium Sandbox virtual machine. Nested VM instances
              are disabled to protect host browser performance.
            </p>
          </div>
        ) : isPowerOff ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 space-y-4 bg-[#0b0d12]">
            <Monitor className="w-10 h-10 text-neutral-600" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-neutral-200">Virtual Machine Powered Off</p>
              <p className="text-xs text-neutral-500">
                Sodium OS Guest (VM #{vmInstanceId}) is currently stopped.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRestartVm}
              className="px-4 py-1.5 rounded-[6px] bg-[#0078d4] hover:bg-[#106ebe] text-white text-xs font-medium cursor-pointer transition-colors"
            >
              Start Virtual Machine
            </button>
          </div>
        ) : (
          <>
            {isBooting && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#0c1017] text-white space-y-3">
                <SpinningRing size={48} strokeWidth={5} />
                <p className="text-xs text-neutral-300 font-medium">
                  Booting Sodium OS Virtual Machine...
                </p>
              </div>
            )}

            {isPaused && !isBooting && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/65 backdrop-blur-sm text-white space-y-3">
                <Pause className="w-8 h-8 text-amber-400" />
                <p className="text-sm font-semibold">Virtual Machine Paused</p>
                <button
                  type="button"
                  onClick={() => setIsPaused(false)}
                  className="px-4 py-1.5 rounded-[6px] bg-[#0078d4] hover:bg-[#106ebe] text-white text-xs font-medium cursor-pointer transition-colors"
                >
                  Resume
                </button>
              </div>
            )}

            <iframe
              key={vmInstanceId}
              src={vmUrl}
              title="Sodium Sandbox Virtual Machine"
              className="w-full h-full border-none bg-black"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
              onLoad={() => setIsBooting(false)}
            />
          </>
        )}
      </div>
    </div>
  );
};
