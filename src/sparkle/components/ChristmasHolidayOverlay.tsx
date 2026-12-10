import React, { useEffect, useRef } from "react";
import { useSettings } from "../hooks/useSettings";
import { useChristmasHoliday } from "../services/addOnStore";

interface SnowFlake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  opacity: number;
  phase: number;
}

const FAIRY_BULB_COLORS = ["#ef4444", "#22c55e", "#facc15", "#38bdf8", "#f97316", "#ec4899"];

export const ChristmasHolidayOverlay: React.FC = () => {
  const { settings } = useSettings();
  const { isInstalled, config } = useChristmasHoliday();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const isActive = isInstalled && config.enabled;
  const reduceMotion = Boolean(settings.reduceAllMotion);

  useEffect(() => {
    if (!isActive || !config.snowfall || reduceMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const flakeCount =
      config.snowDensity === "blizzard" ? 95 : config.snowDensity === "light" ? 26 : 54;
    const flakes: SnowFlake[] = Array.from({ length: flakeCount }, () => ({
      x: Math.random() * Math.max(1, canvas.width),
      y: Math.random() * Math.max(1, canvas.height),
      radius: 1.4 + Math.random() * 2.8,
      speedY: 0.45 + Math.random() * 1.15,
      speedX: (Math.random() - 0.5) * 0.4,
      opacity: 0.35 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
    }));

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const flake of flakes) {
        flake.phase += 0.015;
        flake.y += flake.speedY;
        flake.x += flake.speedX + Math.sin(flake.phase) * 0.35;

        if (flake.y > canvas.height + 6) {
          flake.y = -6;
          flake.x = Math.random() * canvas.width;
        }
        if (flake.x > canvas.width + 6) flake.x = -6;
        if (flake.x < -6) flake.x = canvas.width + 6;

        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${flake.opacity})`;
        ctx.fill();
      }
      animId = window.requestAnimationFrame(tick);
    };

    animId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, [isActive, config.snowfall, config.snowDensity, reduceMotion]);

  if (!isActive) return null;

  return (
    <div
      data-christmas-overlay="true"
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[9350] overflow-hidden select-none"
    >
      {/* Top-edge Twinkling Fairy Lights */}
      {config.fairyLights && (
        <div className="absolute top-0 inset-x-0 h-8 flex items-start justify-between px-4 overflow-hidden">
          <div className="absolute top-[2px] inset-x-0 h-[1.5px] bg-emerald-800/55 dark:bg-emerald-400/35" />
          {Array.from({ length: 24 }, (_, idx) => {
            const color = FAIRY_BULB_COLORS[idx % FAIRY_BULB_COLORS.length];
            return (
              <div key={idx} className="relative flex flex-col items-center">
                <span className="w-[2px] h-2 bg-emerald-900/70 dark:bg-emerald-300/60" />
                <span
                  style={{
                    backgroundColor: color,
                    boxShadow: `0 0 10px ${color}, 0 0 18px ${color}`,
                    animation: reduceMotion
                      ? undefined
                      : `christmas-twinkle ${1.6 + (idx % 4) * 0.45}s ease-in-out ${(idx % 5) * 0.25}s infinite`,
                  }}
                  className="w-2.5 h-3.5 rounded-full opacity-90"
                />
              </div>
            );
          })}
        </div>
      )}

      {/* Corner Holly & Pine Ornaments */}
      {config.desktopOrnaments && (
        <>
          <div className="absolute top-2 left-2.5 flex items-center gap-1 opacity-85 drop-shadow">
            <svg width="38" height="38" viewBox="0 0 40 40" fill="none">
              <path d="M6 20 C10 10, 20 8, 22 14 C16 18, 12 22, 6 20 Z" fill="#15803d" />
              <path d="M20 6 C26 12, 26 20, 20 22 C16 17, 16 12, 20 6 Z" fill="#166534" />
              <circle cx="19" cy="19" r="3.4" fill="#dc2626" />
              <circle cx="24" cy="16" r="2.8" fill="#ef4444" />
              <circle cx="16" cy="24" r="2.8" fill="#b91c1c" />
            </svg>
          </div>
          <div className="absolute top-2 right-2.5 flex items-center gap-1 opacity-85 drop-shadow scale-x-[-1]">
            <svg width="38" height="38" viewBox="0 0 40 40" fill="none">
              <path d="M6 20 C10 10, 20 8, 22 14 C16 18, 12 22, 6 20 Z" fill="#15803d" />
              <path d="M20 6 C26 12, 26 20, 20 22 C16 17, 16 12, 20 6 Z" fill="#166534" />
              <circle cx="19" cy="19" r="3.4" fill="#dc2626" />
              <circle cx="24" cy="16" r="2.8" fill="#ef4444" />
              <circle cx="16" cy="24" r="2.8" fill="#b91c1c" />
            </svg>
          </div>
        </>
      )}

      {/* Animated Desktop Snowfall */}
      {config.snowfall && !reduceMotion && (
        <canvas ref={canvasRef} className="w-full h-full block" />
      )}
    </div>
  );
};
