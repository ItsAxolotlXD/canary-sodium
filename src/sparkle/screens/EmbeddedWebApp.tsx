import React, { useContext, useEffect, useState } from "react";
import { ExternalLink, Globe, Maximize2, Minimize2, RotateCw } from "lucide-react";
import { SpinningRing } from "../components/SpinningRing";
import { WindowTitleBarPortalContext } from "../components/WindowFrame";

export interface EmbeddedWebAppProps {
  title: string;
  url: string;
  domainLabel: string;
  badge?: string;
  accentColor?: string;
  iconUrl?: string;
  fallbackIconUrl?: string;
  allow?: string;
}

export const EmbeddedWebApp: React.FC<EmbeddedWebAppProps> = ({
  title,
  url,
  domainLabel,
  badge,
  accentColor = "#0078d4",
  iconUrl,
  fallbackIconUrl,
  allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen",
}) => {
  const { isInsideWindowFrame } = useContext(WindowTitleBarPortalContext);
  const [isLoading, setIsLoading] = useState(true);
  const [iframeKey, setIframeKey] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [iconStage, setIconStage] = useState<"primary" | "fallback" | "none">(
    iconUrl ? "primary" : fallbackIconUrl ? "fallback" : "none",
  );

  useEffect(() => {
    setIsLoading(true);
    setIframeKey((prev) => prev + 1);
    setIconStage(iconUrl ? "primary" : fallbackIconUrl ? "fallback" : "none");
  }, [url, iconUrl, fallbackIconUrl]);

  const handleReload = () => {
    setIsLoading(true);
    setIframeKey((prev) => prev + 1);
  };

  const toggleFullscreen = () => {
    setIsFullscreen((prev) => !prev);
  };

  const activeIconSrc =
    iconStage === "primary" ? iconUrl : iconStage === "fallback" ? fallbackIconUrl : undefined;

  return (
    <div
      className={`w-full flex flex-col bg-[#f3f3f3] dark:bg-[#202020] transition-all select-none ${
        isFullscreen
          ? "fixed inset-0 z-50 h-screen"
          : isInsideWindowFrame
            ? "h-full overflow-hidden"
            : "h-[calc(100vh-64px)] min-h-[580px] rounded-[10px] overflow-hidden border border-black/10 dark:border-white/10 shadow-sm"
      }`}
    >
      {/* Mini top toolbar - Sparkle Fluent style matching Craftmine & Photopea */}
      <div className="h-10 px-3 sm:px-4 bg-white dark:bg-[#272727] border-b border-black/10 dark:border-white/10 flex items-center justify-between shrink-0 gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-black dark:text-white min-w-0">
          {activeIconSrc ? (
            <img
              src={activeIconSrc}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => {
                if (iconStage === "primary" && fallbackIconUrl) {
                  setIconStage("fallback");
                } else {
                  setIconStage("none");
                }
              }}
              className="w-4 h-4 rounded-[4px] object-contain shrink-0"
            />
          ) : (
            <div
              className="w-2 h-2 rounded-full animate-pulse shrink-0"
              style={{ backgroundColor: accentColor }}
            />
          )}
          <span className="truncate">{title}</span>
          <span className="hidden sm:inline text-[10px] text-neutral-500 dark:text-neutral-400 font-normal truncate">
            {domainLabel}
          </span>
          {badge && (
            <span className="hidden md:inline text-[9px] px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 text-neutral-700 dark:text-neutral-300 font-semibold uppercase shrink-0">
              {badge}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            title={`Open ${title} in browser tab`}
            className="h-7 px-2 rounded-[4px] flex items-center gap-1 text-[11px] font-medium text-neutral-700 dark:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Open externally</span>
          </a>
          <button
            type="button"
            onClick={handleReload}
            title={`Reload ${title}`}
            aria-label={`Reload ${title}`}
            className="w-7 h-7 rounded-[4px] flex items-center justify-center text-black dark:text-white hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer transition-colors"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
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

      {/* Embedded Iframe Container */}
      <div className="flex-1 relative w-full h-full bg-[#18181b]">
        {isLoading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#f3f3f3] dark:bg-[#202020] text-[#111827] dark:text-white space-y-3 px-4 text-center">
            <SpinningRing size={52} strokeWidth={5} />
            <p className="text-xs text-neutral-600 dark:text-neutral-300 font-medium">
              Loading {title}...
            </p>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[11px] text-[#0078d4] dark:text-[#4cc2ff] hover:underline"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>If the site blocks embedding, open {domainLabel} in a new tab</span>
            </a>
          </div>
        )}

        <iframe
          key={iframeKey}
          src={url}
          title={title}
          className="w-full h-full border-none bg-white"
          allow={allow}
          allowFullScreen
          onLoad={() => setIsLoading(false)}
        />
      </div>
    </div>
  );
};
