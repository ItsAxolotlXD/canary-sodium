import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

interface CustomMouseCursorProps {
  enabled: boolean;
  size?: number;
  color?: string;
  style?: "classic" | "solid" | "outline";
}

type CursorAppearance = Pick<CustomMouseCursorProps, "color" | "style">;

function getCursorPaint({ color = "#38bdf8", style = "classic" }: CursorAppearance) {
  return {
    fill: style === "outline" ? "transparent" : color,
    stroke: style === "classic" ? "#14181F" : style === "solid" ? "#ffffff" : color,
    strokeWidth: style === "outline" ? 2.2 : 1.65,
  };
}

const HAND_SELECT_SELECTOR = [
  "button:not(:disabled)",
  "a[href]",
  "summary",
  "select:not(:disabled)",
  "[role='button']:not([aria-disabled='true'])",
  "[role='switch']:not([aria-disabled='true'])",
  "[role='menuitem']:not([aria-disabled='true'])",
  "[role='tab']:not([aria-disabled='true'])",
  "[role='option']:not([aria-disabled='true'])",
  "[role='checkbox']:not([aria-disabled='true'])",
  "[role='radio']:not([aria-disabled='true'])",
  "input[type='checkbox']:not(:disabled)",
  "input[type='radio']:not(:disabled)",
  "input[type='range']:not(:disabled)",
  "input[type='button']:not(:disabled)",
  "input[type='submit']:not(:disabled)",
  ".cursor-pointer",
  ".channel-card",
  "[data-channel-card]",
  ".gallery-media-card",
  ".gallery-file-card",
  ".settings-block-card",
  ".toggle-switch-btn",
  "[data-custom-cursor='hand']",
].join(",");

const TEXT_INPUT_SELECTOR =
  "input:not([type='button']):not([type='submit']):not([type='reset']):not([type='checkbox']):not([type='radio']):not([type='range']), textarea, [contenteditable='true']";

function resolveCursorVariant(target: EventTarget | null): "normal" | "hand" {
  if (!(target instanceof Element)) return "normal";
  if (target.closest(":disabled, [aria-disabled='true']")) return "normal";
  if (target.closest(TEXT_INPUT_SELECTOR) && !target.closest("button, [role='button']")) {
    return "normal";
  }
  return target.closest(HAND_SELECT_SELECTOR) ? "hand" : "normal";
}

export const NormalCursorSvg: React.FC<{
  className?: string;
  color?: string;
  style?: "classic" | "solid" | "outline";
  width?: number;
  height?: number;
}> = ({ className = "w-6 h-6", color, style, width, height }) => {
  const paint = getCursorPaint({ color, style });
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      width={width}
      height={height}
      style={{ width, height }}
      aria-hidden="true"
    >
      <defs>
        <filter id="sodium-cursor-shadow-normal" x="-20%" y="-20%" width="150%" height="150%">
          <feDropShadow
            dx="0"
            dy="1.4"
            stdDeviation="1.4"
            floodColor="#000000"
            floodOpacity="0.34"
          />
        </filter>
      </defs>
      <path
        d="M5.5 3.2L5.5 22.8L10.35 17.95L13.75 24.95C14.08 25.62 14.88 25.9 15.55 25.58C16.22 25.25 16.5 24.45 16.18 23.78L12.8 16.82L19.45 16.82L5.5 3.2Z"
        fill={paint.fill}
        stroke={paint.stroke}
        strokeWidth={paint.strokeWidth}
        strokeLinejoin="round"
        filter="url(#sodium-cursor-shadow-normal)"
      />
    </svg>
  );
};

export const HandSelectCursorSvg: React.FC<{
  className?: string;
  color?: string;
  style?: "classic" | "solid" | "outline";
  width?: number;
  height?: number;
}> = ({ className = "w-7 h-7", color, style, width, height }) => {
  const paint = getCursorPaint({ color, style });
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      width={width}
      height={height}
      style={{ width, height }}
      aria-hidden="true"
    >
      <defs>
        <filter id="sodium-cursor-shadow-hand" x="-20%" y="-20%" width="150%" height="150%">
          <feDropShadow
            dx="0"
            dy="1.4"
            stdDeviation="1.4"
            floodColor="#000000"
            floodOpacity="0.34"
          />
        </filter>
      </defs>
      <path
        d="M10.4 3.2C9.46 3.2 8.7 3.96 8.7 4.9V13.35L7.12 11.78C6.35 11.02 5.1 11.05 4.38 11.86C3.72 12.6 3.76 13.74 4.46 14.44L9.28 19.38C10.34 20.47 11.79 21.08 13.31 21.08H17.35C20.02 21.08 22.1 18.96 22.1 16.29V11.35C22.1 10.46 21.38 9.74 20.49 9.74C20.06 9.74 19.66 9.91 19.37 10.2C19.18 9.48 18.53 8.95 17.75 8.95C17.24 8.95 16.78 9.18 16.47 9.54C16.24 8.85 15.59 8.35 14.82 8.35C14.11 8.35 13.5 8.78 13.23 9.39V4.9C13.23 3.96 12.47 3.2 11.53 3.2H10.4Z"
        fill={paint.fill}
        stroke={paint.stroke}
        strokeWidth={paint.strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        filter="url(#sodium-cursor-shadow-hand)"
      />
      <path
        d="M13.25 11.1V13.4M16.25 10.7V13.6M19.2 11.2V13.9"
        stroke={paint.stroke}
        strokeWidth={paint.strokeWidth * 0.75}
        strokeLinecap="round"
      />
    </svg>
  );
};

export const CustomMouseCursor: React.FC<CustomMouseCursorProps> = ({
  enabled,
  size = 100,
  color = "#38bdf8",
  style = "classic",
}) => {
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const posRef = useRef<{ x: number; y: number }>({ x: -100, y: -100 });
  const [visible, setVisible] = useState(false);
  const [variant, setVariant] = useState<"normal" | "hand">("normal");
  const [isPressed, setIsPressed] = useState(false);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") {
      setVisible(false);
      return;
    }

    const updatePosition = (x: number, y: number) => {
      posRef.current = { x, y };
      if (overlayRef.current) {
        overlayRef.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") {
        setVisible(false);
        return;
      }
      updatePosition(e.clientX, e.clientY);
      setVisible(true);
      const nextVariant = resolveCursorVariant(e.target);
      setVariant((prev) => (prev === nextVariant ? prev : nextVariant));
    };

    const handleMouseMove = (e: MouseEvent) => {
      updatePosition(e.clientX, e.clientY);
      setVisible(true);
      const nextVariant = resolveCursorVariant(e.target);
      setVariant((prev) => (prev === nextVariant ? prev : nextVariant));
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType === "touch") {
        setVisible(false);
        return;
      }
      updatePosition(e.clientX, e.clientY);
      setVisible(true);
      setIsPressed(true);
      const nextVariant = resolveCursorVariant(e.target);
      setVariant((prev) => (prev === nextVariant ? prev : nextVariant));
    };

    const handlePointerUp = () => {
      setIsPressed(false);
    };

    const handleMouseLeave = () => {
      setVisible(false);
      setIsPressed(false);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    window.addEventListener("pointerup", handlePointerUp, { passive: true });
    document.addEventListener("mouseleave", handleMouseLeave);
    window.addEventListener("blur", handleMouseLeave);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerup", handlePointerUp);
      document.removeEventListener("mouseleave", handleMouseLeave);
      window.removeEventListener("blur", handleMouseLeave);
    };
  }, [enabled]);

  if (!enabled || typeof document === "undefined") {
    return null;
  }

  // Offset aligns the exact hotspot tip (arrow tip at ~5,3; finger tip at ~10,3) to clientX/clientY
  const sizeScale = Math.max(0.7, Math.min(1.6, size / 100));
  const hotspotOffsetX = (variant === "hand" ? -10 : -5) * sizeScale;
  const hotspotOffsetY = -3 * sizeScale;

  return createPortal(
    <div
      ref={overlayRef}
      id="sodium-custom-mouse-cursor"
      data-testid="custom-mouse-cursor"
      data-cursor-variant={variant}
      aria-hidden="true"
      style={{
        left: 0,
        top: 0,
        transform: `translate3d(${posRef.current.x}px, ${posRef.current.y}px, 0)`,
        opacity: visible ? 1 : 0,
      }}
      className="fixed z-[2147483647] pointer-events-none select-none transition-opacity duration-75"
    >
      <div
        style={{
          transform: `translate3d(${hotspotOffsetX}px, ${hotspotOffsetY}px, 0) scale(${
            isPressed ? 0.92 : 1
          })`,
          transformOrigin: `${-hotspotOffsetX}px ${-hotspotOffsetY}px`,
        }}
        className="transition-transform duration-75 ease-out"
      >
        {variant === "hand" ? (
          <HandSelectCursorSvg
            className="w-[26px] h-[26px]"
            color={color}
            style={style}
            width={26 * sizeScale}
            height={26 * sizeScale}
          />
        ) : (
          <NormalCursorSvg
            className="w-[24px] h-[24px]"
            color={color}
            style={style}
            width={24 * sizeScale}
            height={24 * sizeScale}
          />
        )}
      </div>
    </div>,
    document.body,
  );
};
