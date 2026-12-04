import React from "react";

export const SPINNING_RING_GIF_URL =
  "https://upload.wikimedia.org/wikipedia/commons/3/3f/Windows-loading-cargando.gif?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail_unscaled&_=20240803084209";

// The supplied GIF contains 115 frames totaling 4880ms per loop.
export const SPINNING_RING_GIF_LOOP_DURATION_MS = 4880;

interface SpinningRingProps {
  size?: number;
  /** The GIF defines its own stroke weight; retained for existing call sites. */
  strokeWidth?: number;
  className?: string;
  ariaLabel?: string;
  onGifReady?: () => void;
}

export const SpinningRing: React.FC<SpinningRingProps> = ({
  size = 48,
  className = "",
  ariaLabel = "Đang tải...",
  onGifReady,
}) => (
  <div
    role="status"
    aria-label={ariaLabel}
    className={`inline-flex items-center justify-center select-none pointer-events-none ${className}`}
    style={{ width: size, height: size }}
  >
    <div
      aria-hidden="true"
      data-spinning-ring="true"
      className="winui-gif-progress-ring"
      style={{
        WebkitMaskImage: `url("${SPINNING_RING_GIF_URL}")`,
        maskImage: `url("${SPINNING_RING_GIF_URL}")`,
      }}
    />
    {onGifReady && (
      <img
        src={SPINNING_RING_GIF_URL}
        alt=""
        aria-hidden="true"
        className="sr-only"
        loading="eager"
        decoding="async"
        onLoad={onGifReady}
        onError={onGifReady}
      />
    )}
  </div>
);
