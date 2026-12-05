import React, { useState, useEffect } from "react";
import {
  useSettings,
  getTaskbarThicknessPx,
  FLOAT_BAR_BOTTOM_GAP_PX,
  MOBILE_TASKBAR_HEIGHT_PX,
} from "../hooks/useSettings";
import { SODIUM_WATERMARK_BUILD, SODIUM_WATERMARK_TITLE } from "../constants/buildInfo";

interface EvaluationWatermarkProps {
  className?: string;
  isTaskbarFloating?: boolean;
}

export const EvaluationWatermark: React.FC<EvaluationWatermarkProps> = ({
  className = "",
  isTaskbarFloating = false,
}) => {
  const { settings } = useSettings();
  const [isVisible, setIsVisible] = useState(true);
  const isMobileMode = Boolean(settings.windowsMode && settings.mobileMode);
  const taskbarLocation = settings.taskbarLocation || "bottom";
  const taskbarThickness = getTaskbarThicknessPx(
    settings.taskbarScale,
    isTaskbarFloating,
    taskbarLocation,
  );
  const edgeOffset = taskbarThickness + (isTaskbarFloating ? FLOAT_BAR_BOTTOM_GAP_PX : 0) + 8;

  // In SparkleOS Mode keep watermark permanently visible on desktop; otherwise 30s on/off cycle
  useEffect(() => {
    if (settings.windowsMode) {
      setIsVisible(true);
      return;
    }

    const interval = setInterval(() => {
      setIsVisible((prev) => !prev);
    }, 30000);

    return () => clearInterval(interval);
  }, [settings.windowsMode]);

  const effectiveVisible = settings.windowsMode ? true : isVisible;

  return (
    <div
      id="in-app-evaluation-watermark"
      aria-hidden="true"
      className={`fixed ${
        settings.windowsMode ? "" : "bottom-3 right-4 sm:bottom-4 sm:right-6"
      } z-0 pointer-events-none select-none text-right transition-opacity duration-1000 ease-in-out ${
        effectiveVisible ? "opacity-100" : "opacity-0"
      } text-white text-[11px] sm:text-[12px] leading-[1.35] font-normal tracking-normal ${className}`}
      style={{
        bottom: settings.windowsMode
          ? `${isMobileMode ? MOBILE_TASKBAR_HEIGHT_PX + 8 : taskbarLocation === "bottom" ? edgeOffset : 14}px`
          : undefined,
        right: settings.windowsMode
          ? `${isMobileMode ? 12 : taskbarLocation === "right" ? edgeOffset + 4 : 18}px`
          : undefined,
        fontFamily: "'Segoe UI Variable Text', 'Segoe UI', system-ui, sans-serif",
        color: "#ffffff",
        textShadow: "none",
      }}
    >
      <div style={{ color: "#ffffff", textShadow: "none" }}>{SODIUM_WATERMARK_TITLE}</div>
      <div style={{ color: "#ffffff", textShadow: "none" }}>{SODIUM_WATERMARK_BUILD}</div>
    </div>
  );
};
