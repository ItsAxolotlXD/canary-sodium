import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { BatteryCharging, MonitorSmartphone, Search, Settings, Share2, Wifi } from "lucide-react";
import { showAppToast } from "../utils/toast";

interface WindowsCharmBarProps {
  enabled: boolean;
  reduceAllMotion?: boolean;
  settingsImmersiveEnabled?: boolean;
  activeAppTitle?: string;
  onToggleStart: () => void;
  onOpenSearch: () => void;
  onOpenDevices: () => void;
  onOpenSettings: () => void;
}

export const WindowsCharmBar: React.FC<WindowsCharmBarProps> = ({
  enabled,
  reduceAllMotion = false,
  activeAppTitle = "Sodium Desktop",
  onToggleStart,
  onOpenSearch,
  onOpenDevices,
  onOpenSettings,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const isOpenRef = useRef(false);
  const isHoveringBarRef = useRef(false);
  const closeTimerRef = useRef<number | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);

  isOpenRef.current = isOpen;

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const scheduleClose = useCallback(() => {
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      if (!isHoveringBarRef.current) {
        setIsOpen(false);
      }
    }, 240);
  }, [clearCloseTimer]);

  const openBar = useCallback(() => {
    clearCloseTimer();
    setIsOpen(true);
  }, [clearCloseTimer]);

  useEffect(() => {
    if (!enabled) {
      clearCloseTimer();
      setIsOpen(false);
    }
  }, [enabled, clearCloseTimer]);

  useEffect(() => {
    if (!isOpen) return;
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [isOpen]);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;

    const handleMouseMove = (e: MouseEvent) => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const x = e.clientX;
      const y = e.clientY;
      const inTopRightCorner = x >= vw - 24 && y <= 36;
      const inBottomRightCorner = x >= vw - 24 && y >= vh - 36;
      const inRightEdge = x >= vw - 10;
      const inRightCharmZone = x >= vw - 104;

      if (inTopRightCorner || inBottomRightCorner || inRightEdge) {
        openBar();
        return;
      }

      if (isOpenRef.current) {
        if (inRightCharmZone || isHoveringBarRef.current) {
          clearCloseTimer();
        } else {
          scheduleClose();
        }
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpenRef.current) {
        setIsOpen(false);
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (!isOpenRef.current) return;
      if (barRef.current && barRef.current.contains(e.target as Node)) return;
      setIsOpen(false);
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("pointerdown", handlePointerDown);

    return () => {
      clearCloseTimer();
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [enabled, openBar, clearCloseTimer, scheduleClose]);

  if (!enabled) return null;

  const timeStr = now.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  const dateStr = now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  const charmButtons = [
    {
      id: "search",
      label: "Search",
      icon: <Search className="w-6 h-6 stroke-[1.75]" />,
      onClick: () => {
        setIsOpen(false);
        onOpenSearch();
      },
    },
    {
      id: "share",
      label: "Share",
      icon: <Share2 className="w-6 h-6 stroke-[1.75]" />,
      onClick: () => {
        setIsOpen(false);
        const url = typeof window !== "undefined" ? window.location.href : "";
        if (url) {
          navigator.clipboard?.writeText(url).catch(() => {});
        }
        showAppToast(`Shared ${activeAppTitle}`, { appName: "Charm Bar" });
      },
    },
    {
      id: "start",
      label: "Start",
      icon: (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="currentColor" aria-hidden="true">
          <path d="M3 5.5 10.5 4.4V11.4H3V5.5ZM11.5 4.25 21 2.9V11.4H11.5V4.25ZM3 12.6H10.5V19.6L3 18.5V12.6ZM11.5 12.6H21V21.1L11.5 19.75V12.6Z" />
        </svg>
      ),
      onClick: () => {
        setIsOpen(false);
        onToggleStart();
      },
    },
    {
      id: "devices",
      label: "Devices",
      icon: <MonitorSmartphone className="w-6 h-6 stroke-[1.75]" />,
      onClick: () => {
        setIsOpen(false);
        onOpenDevices();
      },
    },
    {
      id: "settings",
      label: "Settings",
      icon: <Settings className="w-6 h-6 stroke-[1.75]" />,
      onClick: () => {
        setIsOpen(false);
        onOpenSettings();
      },
    },
  ];

  return (
    <>
      {/* Invisible Right-Edge & Top-Right / Bottom-Right Hot-Corner Sensors */}
      <div
        aria-hidden="true"
        data-charm-hotedge="right"
        onMouseEnter={openBar}
        onPointerEnter={openBar}
        className="fixed top-0 bottom-0 right-0 w-[10px] z-[2147482999] pointer-events-auto"
      />
      <div
        aria-hidden="true"
        data-charm-hotcorner="top-right"
        onMouseEnter={openBar}
        onPointerEnter={openBar}
        className="fixed top-0 right-0 w-[24px] h-[36px] z-[2147482999] pointer-events-auto"
      />
      <div
        aria-hidden="true"
        data-charm-hotcorner="bottom-right"
        onMouseEnter={openBar}
        onPointerEnter={openBar}
        className="fixed bottom-0 right-0 w-[24px] h-[36px] z-[2147482999] pointer-events-auto"
      />

      <AnimatePresence>
        {isOpen && (
          <>
            {/* Windows 8 Bottom-Left Clock & Status Card */}
            <motion.div
              key="win8-charm-clock"
              initial={reduceAllMotion ? false : { opacity: 0, x: -24, y: 16 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              exit={reduceAllMotion ? undefined : { opacity: 0, x: -16, y: 12 }}
              transition={
                reduceAllMotion ? { duration: 0 } : { duration: 0.26, ease: [0.16, 1, 0.3, 1] }
              }
              data-charm-clock="true"
              className="fixed left-7 bottom-12 z-[2147483000] bg-[#111111] text-white px-7 py-5 flex items-center gap-6 shadow-[0_14px_40px_rgba(0,0,0,0.55)] pointer-events-none select-none border border-white/10"
            >
              <div className="flex flex-col items-center gap-3 text-white/90">
                <Wifi className="w-5 h-5" />
                <BatteryCharging className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[48px] sm:text-[54px] font-light leading-none tracking-tight tabular-nums">
                  {timeStr}
                </div>
                <div className="text-[17px] font-light text-white/90 mt-1.5">{dateStr}</div>
              </div>
            </motion.div>

            {/* Windows 8 Right-Edge Vertical Charms Bar */}
            <motion.aside
              key="win8-charm-bar"
              ref={barRef}
              aria-label="Windows 8 Charms Bar"
              data-charm-bar="true"
              data-charm-slide="true"
              initial={reduceAllMotion ? false : { x: "100%", opacity: 0.25 }}
              animate={{ x: 0, opacity: 1 }}
              exit={reduceAllMotion ? undefined : { x: "100%", opacity: 0 }}
              transition={
                reduceAllMotion ? { duration: 0 } : { duration: 0.28, ease: [0.16, 1, 0.3, 1] }
              }
              onMouseEnter={() => {
                isHoveringBarRef.current = true;
                clearCloseTimer();
              }}
              onMouseLeave={() => {
                isHoveringBarRef.current = false;
                scheduleClose();
              }}
              className="fixed top-0 right-0 bottom-0 w-[88px] z-[2147483000] bg-[#111111] text-white flex flex-col items-center justify-center gap-1.5 shadow-[-10px_0_32px_rgba(0,0,0,0.5)] border-l border-white/10 select-none overflow-hidden"
            >
              {charmButtons.map((charm, idx) => (
                <motion.button
                  key={charm.id}
                  type="button"
                  initial={reduceAllMotion ? false : { x: 32, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={reduceAllMotion ? undefined : { x: 24, opacity: 0 }}
                  transition={
                    reduceAllMotion
                      ? { duration: 0 }
                      : { duration: 0.24, delay: idx * 0.03, ease: [0.16, 1, 0.3, 1] }
                  }
                  onClick={charm.onClick}
                  className="w-full py-3.5 flex flex-col items-center justify-center gap-1.5 hover:bg-white/15 active:bg-[#5b2be0] transition-colors cursor-pointer border-0 bg-transparent text-white rounded-none"
                >
                  {charm.icon}
                  <span className="text-[11.5px] font-normal">{charm.label}</span>
                </motion.button>
              ))}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
};
