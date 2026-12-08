import React, { useState } from "react";
import { FlaskConical, Globe, Heart, Monitor, Tv } from "lucide-react";
import { useSettings } from "../hooks/useSettings";
import {
  Fluent3DArticlesIcon,
  Fluent3DCalculatorIcon,
  Fluent3DCameraIcon,
  Fluent3DClockIcon,
  Fluent3DCraftmineIcon,
  Fluent3DDiscordIcon,
  Fluent3DDrawsIcon,
  Fluent3DDirectCommandIcon,
  Fluent3DFeedbackIcon,
  Fluent3DFileExplorerIcon,
  Fluent3DFilesNewIcon,
  Fluent3DFolderSearchIcon,
  Fluent3DGalleryIcon,
  Fluent3DHomeIcon,
  Fluent3DHtmlWriterIcon,
  Fluent3DNotepadIcon,
  Fluent3DNotesIcon,
  Fluent3DPcSettingsIcon,
  Fluent3DPhotopeaIcon,
  Fluent3DPhotosIcon,
  Fluent3DProjectOdionIcon,
  Fluent3DScreenbugIcon,
  Fluent3DSettingsIcon,
  Fluent3DSodverIcon,
  Fluent3DStoreIcon,
  Fluent3DTaskManagerIcon,
  Fluent3DTextDetectorIcon,
  Fluent3DWatchPreviewIcon,
  Fluent3DWeatherIcon,
  Fluent3DWinUI3Icon,
} from "./Fluent3DIcons";
import { FluentHomeIcon } from "./FluentIcons";
import { FluentRegularBadgeIcon, START_APP_FLUENT_REGULAR_META } from "./FluentRegularIcons";
import { RefreshedSearchAppIcon } from "./RefreshedSearchAppIcon";

export type StartAppIconRenderer = (sizeClass?: string) => React.ReactNode;

const AdaptiveAppIcon: React.FC<{
  appId?: string;
  legacySrc: string;
  alt: string;
  sizeClass: string;
  renderUpdated: (cls: string) => React.ReactNode;
}> = ({ appId, legacySrc, alt, sizeClass, renderUpdated }) => {
  const { settings } = useSettings();
  if (settings.newFluentIcons && appId && START_APP_FLUENT_REGULAR_META[appId]) {
    const meta = START_APP_FLUENT_REGULAR_META[appId];
    return (
      <FluentRegularBadgeIcon
        glyph={meta.glyph}
        accentClass={meta.accentClass}
        sizeClass={sizeClass}
        title={alt}
      />
    );
  }
  if (settings.updatedFluentIcons) {
    return <>{renderUpdated(sizeClass)}</>;
  }
  return <img src={legacySrc} alt={alt} className={`${sizeClass} object-contain`} />;
};

const AdaptiveStartAppWrapper: React.FC<{
  appId: string;
  sizeClass: string;
  renderLegacyOrUpdated: (cls: string) => React.ReactNode;
}> = ({ appId, sizeClass, renderLegacyOrUpdated }) => {
  const { settings } = useSettings();
  const meta = START_APP_FLUENT_REGULAR_META[appId];
  if (settings.newFluentIcons && meta) {
    return (
      <FluentRegularBadgeIcon
        glyph={meta.glyph}
        accentClass={meta.accentClass}
        sizeClass={sizeClass}
      />
    );
  }
  return <>{renderLegacyOrUpdated(sizeClass)}</>;
};

const withNewFluentRegular =
  (appId: string, renderDefault: StartAppIconRenderer): StartAppIconRenderer =>
  (cls = "w-8 h-8") => (
    <AdaptiveStartAppWrapper appId={appId} sizeClass={cls} renderLegacyOrUpdated={renderDefault} />
  );

const appImageIcon =
  (
    appId: string,
    src: string,
    alt: string,
    renderUpdated: (cls: string) => React.ReactNode,
  ): StartAppIconRenderer =>
  (cls = "w-8 h-8") => (
    <AdaptiveAppIcon
      appId={appId}
      legacySrc={src}
      alt={alt}
      sizeClass={cls}
      renderUpdated={renderUpdated}
    />
  );

const WebAppFavicon: React.FC<{
  primarySrc: string;
  fallbackSrc: string;
  alt: string;
  sizeClass: string;
  badgeBgClass?: string;
}> = ({
  primarySrc,
  fallbackSrc,
  alt,
  sizeClass,
  badgeBgClass = "bg-white/90 dark:bg-[#2a2d34]",
}) => {
  const [stage, setStage] = useState<"primary" | "fallback" | "icon">("primary");
  const src = stage === "primary" ? primarySrc : fallbackSrc;

  if (stage === "icon") {
    return (
      <div
        className={`fluent-3d-app-icon ${sizeClass} rounded-[24%] bg-[#0078d4]/15 dark:bg-[#4cc2ff]/15 flex items-center justify-center text-[#0078d4] dark:text-[#4cc2ff] shrink-0`}
      >
        <Globe className="w-[62%] h-[62%]" />
      </div>
    );
  }

  return (
    <div
      className={`fluent-3d-app-icon ${sizeClass} rounded-[24%] ${badgeBgClass} p-[10%] shadow-xs border border-black/5 dark:border-white/10 flex items-center justify-center overflow-hidden shrink-0`}
    >
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => {
          setStage((prev) => (prev === "primary" ? "fallback" : "icon"));
        }}
        className="w-full h-full object-contain rounded-[14%]"
      />
    </div>
  );
};

const webFaviconIcon =
  (
    primarySrc: string,
    fallbackSrc: string,
    alt: string,
    badgeBgClass?: string,
  ): StartAppIconRenderer =>
  (cls = "w-8 h-8") => (
    <WebAppFavicon
      primarySrc={primarySrc}
      fallbackSrc={fallbackSrc}
      alt={alt}
      sizeClass={cls}
      badgeBgClass={badgeBgClass}
    />
  );

const RAW_START_APP_ICONS: Record<string, StartAppIconRenderer> = {
  "app-home": appImageIcon(
    "app-home",
    "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-ZkW8gYbSOXj2vgvZb3KwsPVHC3z8uy.png",
    "Discover",
    (cls) => <Fluent3DHomeIcon className={cls} />,
  ),
  "app-watch": (cls = "w-8 h-8") => <Fluent3DWatchPreviewIcon className={cls} />,
  "app-watch-win32": (cls = "w-8 h-8") => (
    <svg viewBox="0 0 36 36" className={`${cls} shrink-0`} aria-hidden="true">
      <rect
        x="4"
        y="6"
        width="28"
        height="20"
        rx="1.5"
        fill="#d8e3f0"
        stroke="#4a6584"
        strokeWidth="1.2"
      />
      <rect x="6" y="8" width="24" height="14" fill="#0b2a4a" />
      <polygon points="15,11 23,15 15,19" fill="#f97316" />
      <rect x="12" y="27" width="12" height="3" fill="#647c99" stroke="#4a6584" strokeWidth="0.9" />
    </svg>
  ),
  "app-feed": appImageIcon(
    "app-feed",
    "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-uZtj2tHC6HSOCvdUp8IAmfMmA9456S.png",
    "Update blogs",
    (cls) => <Fluent3DArticlesIcon className={cls} />,
  ),
  "app-photos": (cls = "w-8 h-8") => <Fluent3DPhotosIcon className={cls} />,
  "app-gallery": appImageIcon(
    "app-gallery",
    "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-TnqrgXOfnDg1aPlJr3i2qlHcw75dZC.png",
    "Photos (Legacy)",
    (cls) => <Fluent3DGalleryIcon className={cls} />,
  ),
  "app-notes": appImageIcon(
    "app-notes",
    "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-AthSjl2Q87IEHjfIyfr3mwB41ko0Pd.png",
    "Notes",
    (cls) => <Fluent3DNotesIcon className={cls} />,
  ),
  "app-draws": appImageIcon(
    "app-draws",
    "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-hURcXa7yZPxSQsqoDzdGzSohclQ4mk.png",
    "Ink Canvas",
    (cls) => <Fluent3DDrawsIcon className={cls} />,
  ),
  "app-screenbox": appImageIcon(
    "app-screenbox",
    "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-yFsTpTPG1lZgiY9JMZ2gFT7H1Yms4O.png",
    "Screenbox",
    (cls) => <Fluent3DScreenbugIcon className={cls} />,
  ),
  "app-camera": (cls = "w-8 h-8") => <Fluent3DCameraIcon className={cls} />,
  "app-calculator": (cls = "w-8 h-8") => <Fluent3DCalculatorIcon className={cls} />,
  "app-calculator-win32": (cls = "w-8 h-8") => (
    <svg viewBox="0 0 36 36" className={`${cls} shrink-0`} aria-hidden="true">
      <defs>
        <linearGradient id="start-calc32-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#edf4fc" />
          <stop offset="100%" stopColor="#a7bdd6" />
        </linearGradient>
      </defs>
      <rect
        x="6"
        y="3"
        width="24"
        height="30"
        rx="2.5"
        fill="url(#start-calc32-body)"
        stroke="#4a6584"
        strokeWidth="1.2"
      />
      <rect x="9" y="6" width="18" height="7" rx="1" fill="#e6f2ff" stroke="#758ca8" />
      <rect x="9" y="16" width="4" height="3.5" rx="0.5" fill="#ffffff" stroke="#758ca8" />
      <rect x="15.5" y="16" width="4" height="3.5" rx="0.5" fill="#ffffff" stroke="#758ca8" />
      <rect x="22" y="16" width="5" height="3.5" rx="0.5" fill="#d9e5f5" stroke="#647c99" />
      <rect x="9" y="21.5" width="4" height="3.5" rx="0.5" fill="#ffffff" stroke="#758ca8" />
      <rect x="15.5" y="21.5" width="4" height="3.5" rx="0.5" fill="#ffffff" stroke="#758ca8" />
      <rect x="22" y="21.5" width="5" height="8.5" rx="0.5" fill="#639cd9" stroke="#366598" />
      <rect x="9" y="26.5" width="10.5" height="3.5" rx="0.5" fill="#ffffff" stroke="#758ca8" />
    </svg>
  ),
  "app-weather": (cls = "w-8 h-8") => <Fluent3DWeatherIcon className={cls} />,
  "app-clock": (cls = "w-8 h-8") => <Fluent3DClockIcon className={cls} />,
  "app-craftmine": (cls = "w-8 h-8") => <Fluent3DCraftmineIcon className={cls} />,
  "app-photopea": appImageIcon(
    "app-photopea",
    "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-liT43Z2X1KHycJisfOT0yIzYRTUIZy.png",
    "Photopea",
    (cls) => <Fluent3DPhotopeaIcon className={cls} />,
  ),
  "app-what-beats-rock": webFaviconIcon(
    "https://www.whatbeatsrock.com/icon.ico",
    "https://www.google.com/s2/favicons?domain=www.whatbeatsrock.com&sz=128",
    "What Beats Rock",
  ),
  "app-yt-quicksaves": webFaviconIcon(
    "https://app.ytsave.to/favicon.ico",
    "https://www.google.com/s2/favicons?domain=app.ytsave.to&sz=128",
    "YTQuickSaves",
  ),
  "app-infinite-crafts": webFaviconIcon(
    "https://neal.fun/favicons/infinite-craft.png",
    "https://www.google.com/s2/favicons?domain=neal.fun&sz=128",
    "Infinite Crafts",
  ),
  "app-design-next-iphone": webFaviconIcon(
    "https://neal.fun/favicons/design-the-next-iphone.png",
    "https://www.google.com/s2/favicons?domain=neal.fun&sz=128",
    "Design the next iPhone",
  ),
  "app-sandbox": (cls = "w-8 h-8") => (
    <div
      className={`fluent-3d-app-icon ${cls} rounded-[24%] bg-gradient-to-br from-[#0ea5e9] via-[#0284c7] to-[#1e3a8a] flex items-center justify-center text-white shadow-sm border border-white/20 shrink-0`}
    >
      <Monitor className="w-[62%] h-[62%]" />
    </div>
  ),
  "app-spotify": webFaviconIcon(
    "https://open.spotifycdn.com/cdn/images/favicon32.b64ecc03.png",
    "https://www.google.com/s2/favicons?domain=open.spotify.com&sz=128",
    "Spotify",
    "bg-[#121212]",
  ),
  "app-eaglercraft": webFaviconIcon(
    "https://eaglercraft.com/favicon.ico",
    "https://www.google.com/s2/favicons?domain=eaglercraft.com&sz=128",
    "Eaglercraft",
  ),
  "app-google-workspace": webFaviconIcon(
    "https://www.gstatic.com/images/branding/googleg_gradient/1x/googleg_gradient_standard_20dp.png",
    "https://www.google.com/s2/favicons?domain=workspace.google.com&sz=128",
    "Google Workspace",
  ),
  "app-file-explorer": (cls = "w-8 h-8") => <Fluent3DFileExplorerIcon className={cls} />,
  "app-files-new": (cls = "w-8 h-8") => <Fluent3DFilesNewIcon className={cls} />,
  "app-task-manager": (cls = "w-8 h-8") => <Fluent3DTaskManagerIcon className={cls} />,
  "app-direct-command": (cls = "w-8 h-8") => <Fluent3DDirectCommandIcon className={cls} />,
  "app-direct-command-win32": (cls = "w-8 h-8") => (
    <svg viewBox="0 0 36 36" className={`${cls} shrink-0`} aria-hidden="true">
      <rect
        x="4"
        y="6"
        width="28"
        height="24"
        rx="1.5"
        fill="#0c0c0c"
        stroke="#5a6a7d"
        strokeWidth="1.2"
      />
      <rect x="4.5" y="6.5" width="27" height="5" fill="#ffffff" />
      <rect x="7" y="8" width="10" height="2" fill="#4a6584" />
      <path
        d="M9 16 L13.5 19 L9 22"
        fill="none"
        stroke="#cccccc"
        strokeWidth="1.8"
        strokeLinecap="square"
      />
      <rect x="15.5" y="21" width="7" height="1.8" fill="#cccccc" />
    </svg>
  ),
  "app-notepad": (cls = "w-8 h-8") => <Fluent3DNotepadIcon className={cls} />,
  "app-notepad-win32": (cls = "w-8 h-8") => (
    <svg viewBox="0 0 36 36" className={`${cls} shrink-0`} aria-hidden="true">
      <rect
        x="7"
        y="5"
        width="22"
        height="27"
        rx="1.5"
        fill="#f8fbff"
        stroke="#4a6584"
        strokeWidth="1.2"
      />
      <rect x="7" y="5" width="22" height="5" fill="#3c7fb1" />
      <line x1="11" y1="4" x2="11" y2="7" stroke="#264b73" strokeWidth="1.8" />
      <line x1="18" y1="4" x2="18" y2="7" stroke="#264b73" strokeWidth="1.8" />
      <line x1="25" y1="4" x2="25" y2="7" stroke="#264b73" strokeWidth="1.8" />
      <line x1="11" y1="14" x2="25" y2="14" stroke="#7ea2c9" strokeWidth="1.5" />
      <line x1="11" y1="18.5" x2="25" y2="18.5" stroke="#7ea2c9" strokeWidth="1.5" />
      <line x1="11" y1="23" x2="21" y2="23" stroke="#7ea2c9" strokeWidth="1.5" />
    </svg>
  ),
  "app-html-writer": (cls = "w-8 h-8") => <Fluent3DHtmlWriterIcon className={cls} />,
  "app-text-detector": (cls = "w-8 h-8") => <Fluent3DTextDetectorIcon className={cls} />,
  "app-channels": (cls = "w-7 h-7") => (
    <div
      className={`fluent-3d-app-icon ${cls} rounded-[24%] bg-[#0078d4]/15 dark:bg-[#4cc2ff]/15 flex items-center justify-center text-[#0078d4] dark:text-[#4cc2ff]`}
    >
      <Tv className="w-[64%] h-[64%]" />
    </div>
  ),
  "app-favorites": (cls = "w-7 h-7") => (
    <div
      className={`fluent-3d-app-icon ${cls} rounded-[24%] bg-rose-500/15 flex items-center justify-center text-rose-500`}
    >
      <Heart className="w-[64%] h-[64%]" />
    </div>
  ),
  "app-winui3": (cls = "w-7 h-7") => <Fluent3DWinUI3Icon className={cls} />,
  "app-win32": (cls = "w-8 h-8") => (
    <svg viewBox="0 0 36 36" className={`${cls} shrink-0`} aria-hidden="true">
      <rect
        x="4"
        y="5"
        width="28"
        height="26"
        rx="1"
        fill="#f0f0f0"
        stroke="#4a6584"
        strokeWidth="1.2"
      />
      <rect x="4.5" y="5.5" width="27" height="5.5" fill="#ffffff" />
      <rect x="25" y="7" width="4.5" height="2.5" fill="#e81123" />
      <rect x="7" y="14" width="10" height="6" fill="#d9e7f5" stroke="#3c7fb1" strokeWidth="0.9" />
      <rect x="19" y="14" width="10" height="6" fill="#ffffff" stroke="#707070" strokeWidth="0.9" />
      <rect
        x="7"
        y="22.5"
        width="22"
        height="5"
        fill="#ffffff"
        stroke="#707070"
        strokeWidth="0.9"
      />
      <rect x="8.5" y="24" width="13" height="2" fill="#27a827" />
    </svg>
  ),
  "app-search": (cls = "w-8 h-8") => <RefreshedSearchAppIcon className={cls} />,
  "app-feedback": appImageIcon(
    "app-feedback",
    "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/icons8-communication-96-5wEu3hOVRFfgq39AsZHYx0R9ZznwDJ.png",
    "Feedback",
    (cls) => <Fluent3DFeedbackIcon className={cls} />,
  ),
  "app-feedback-win32": (cls = "w-8 h-8") => (
    <svg viewBox="0 0 36 36" className={`${cls} shrink-0`} aria-hidden="true">
      <path d="M5 7 H31 V24 H15 L9 30 V24 H5 Z" fill="#fef3c7" stroke="#92400e" strokeWidth="1.2" />
      <line x1="10" y1="13" x2="26" y2="13" stroke="#b45309" strokeWidth="1.6" />
      <line x1="10" y1="17.5" x2="21" y2="17.5" stroke="#b45309" strokeWidth="1.6" />
    </svg>
  ),
  "app-discord": (cls = "w-8 h-8") => <Fluent3DDiscordIcon className={cls} />,
  "app-pc-settings": appImageIcon(
    "app-pc-settings",
    "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-zfDz9NVOBwmlGlx2KF0FO7QCd8MhM8.png",
    "Settings",
    (cls) => <Fluent3DPcSettingsIcon className={cls} />,
  ),
  "app-project-odion": (cls = "w-8 h-8") => <Fluent3DProjectOdionIcon className={cls} />,
  "app-settings-uwp": (cls = "w-8 h-8") => (
    <svg viewBox="0 0 36 36" className={`${cls} shrink-0`} aria-hidden="true">
      <rect x="2" y="2" width="32" height="32" rx="4" fill="#5b2be0" />
      <path
        d="M18 11.2a1.4 1.4 0 0 1 1.38 1.18l.25 1.5a5.3 5.3 0 0 1 1.42.59l1.25-.88a1.4 1.4 0 0 1 1.8.16l1.13 1.13a1.4 1.4 0 0 1 .16 1.8l-.88 1.25c.26.45.46.93.59 1.42l1.5.25A1.4 1.4 0 0 1 27.8 18v1.6a1.4 1.4 0 0 1-1.18 1.38l-1.5.25a5.3 5.3 0 0 1-.59 1.42l.88 1.25a1.4 1.4 0 0 1-.16 1.8l-1.13 1.13a1.4 1.4 0 0 1-1.8.16l-1.25-.88a5.3 5.3 0 0 1-1.42.59l-.25 1.5A1.4 1.4 0 0 1 19.6 27.8H18a1.4 1.4 0 0 1-1.38-1.18l-.25-1.5a5.3 5.3 0 0 1-1.42-.59l-1.25.88a1.4 1.4 0 0 1-1.8-.16l-1.13-1.13a1.4 1.4 0 0 1-.16-1.8l.88-1.25a5.3 5.3 0 0 1-.59-1.42l-1.5-.25A1.4 1.4 0 0 1 8.2 19.6V18a1.4 1.4 0 0 1 1.18-1.38l1.5-.25c.13-.49.33-.97.59-1.42l-.88-1.25a1.4 1.4 0 0 1 .16-1.8l1.13-1.13a1.4 1.4 0 0 1 1.8-.16l1.25.88c.45-.26.93-.46 1.42-.59l.25-1.5A1.4 1.4 0 0 1 18 11.2Zm0 4.5a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6Z"
        fill="#ffffff"
        transform="translate(0 -0.8)"
      />
    </svg>
  ),
  "app-store": (cls = "w-8 h-8") => <Fluent3DStoreIcon className={cls} />,
  "app-settings": (cls = "w-8 h-8") => <Fluent3DSettingsIcon className={cls} />,
  "app-insider": (cls = "w-7 h-7") => (
    <div
      className={`fluent-3d-app-icon ${cls} rounded-[24%] bg-violet-500/15 flex items-center justify-center text-violet-500`}
    >
      <FlaskConical className="w-[64%] h-[64%]" />
    </div>
  ),
  "app-sodver": (cls = "w-8 h-8") => <Fluent3DSodverIcon className={cls} />,
  "app-sodver-win32": (cls = "w-8 h-8") => (
    <svg viewBox="0 0 36 36" className={`${cls} shrink-0`} aria-hidden="true">
      <rect
        x="4"
        y="6"
        width="28"
        height="24"
        rx="2.5"
        fill="#f0f0f0"
        stroke="#4f6d8f"
        strokeWidth="1.2"
      />
      <rect x="5" y="7" width="26" height="8" rx="1.2" fill="#ffffff" />
      <rect x="8" y="9" width="4" height="4" fill="#d93214" />
      <rect x="13" y="9" width="4" height="4" fill="#4f9e18" />
      <rect x="8" y="14" width="4" height="4" fill="#166cc9" />
      <rect x="13" y="14" width="4" height="4" fill="#eba205" />
      <rect x="19" y="10" width="9" height="2" rx="1" fill="#1b6ec2" />
      <rect x="8" y="21" width="18" height="2" rx="1" fill="#6b7280" />
      <rect
        x="21"
        y="25"
        width="8"
        height="3"
        rx="0.8"
        fill="#d7e4f4"
        stroke="#3c7fb1"
        strokeWidth="0.8"
      />
    </svg>
  ),
  "app-element": (cls = "w-8 h-8") => (
    <svg viewBox="0 0 36 36" className={`${cls} shrink-0`} aria-hidden="true">
      <defs>
        <linearGradient id="start-el-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="55%" stopColor="#0284c7" />
          <stop offset="100%" stopColor="#0f766e" />
        </linearGradient>
        <linearGradient id="start-el-swirl" x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#cffafe" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
      </defs>
      <circle cx="18" cy="18" r="15" fill="url(#start-el-bg)" />
      <path
        d="M8.5 16.8c1.8-5 7.1-7.8 12.5-6.6 4 0.9 7 4.2 7.4 8.1H16.2c-.6 2.9 1.6 5.4 4.7 5.4 2.3 0 4.4-1 5.8-2.6l3 2.7c-2.2 2.7-5.6 4.4-9.5 4.4-6.7 0-11.9-5-11.7-11.4z"
        fill="url(#start-el-swirl)"
      />
    </svg>
  ),
  "app-cleanup-recovery": (cls = "w-8 h-8") => (
    <svg viewBox="0 0 36 36" className={`${cls} shrink-0`} aria-hidden="true">
      <defs>
        <linearGradient id="start-clean-drv" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#60a5fa" />
          <stop offset="100%" stopColor="#1d4ed8" />
        </linearGradient>
      </defs>
      <rect x="4" y="10" width="28" height="16" rx="4" fill="url(#start-clean-drv)" />
      <rect x="7" y="13" width="16" height="4" rx="1.5" fill="#bfdbfe" />
      <circle cx="27" cy="21" r="6" fill="#10b981" stroke="#ffffff" strokeWidth="1.5" />
      <path
        d="M24.5 21 L26.3 22.8 L29.6 19.3"
        fill="none"
        stroke="#ffffff"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  "app-cleanup-recovery-win32": (cls = "w-8 h-8") => (
    <svg viewBox="0 0 36 36" className={`${cls} shrink-0`} aria-hidden="true">
      <polygon points="7,10 29,10 32,22 4,22" fill="#dce5f0" stroke="#5a6a7d" strokeWidth="1.1" />
      <rect
        x="4"
        y="22"
        width="28"
        height="6.5"
        rx="1"
        fill="#8b9ab0"
        stroke="#4a586b"
        strokeWidth="1.1"
      />
      <circle cx="27" cy="25" r="1.4" fill="#67e84b" />
      <path d="M19 5 L29 14 L25 18 L15 9 Z" fill="#f3b233" stroke="#8a5a05" strokeWidth="1" />
    </svg>
  ),
  "app-registry-editor": (cls = "w-8 h-8") => (
    <svg viewBox="0 0 36 36" className={`${cls} shrink-0`} aria-hidden="true">
      <rect x="5" y="14" width="11" height="11" rx="2" fill="#0284c7" />
      <rect x="19" y="14" width="11" height="11" rx="2" fill="#0ea5e9" />
      <rect x="12" y="4" width="11" height="11" rx="2" fill="#38bdf8" />
      <rect x="12" y="21" width="11" height="11" rx="2" fill="#0369a1" />
    </svg>
  ),
  "app-local-security-policy": (cls = "w-8 h-8") => (
    <svg viewBox="0 0 36 36" className={`${cls} shrink-0`} aria-hidden="true">
      <defs>
        <linearGradient id="start-secpol-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#1e40af" />
        </linearGradient>
      </defs>
      <path
        d="M18 4 L30 9 V18 C30 25.8 24.5 31.2 18 33 C11.5 31.2 6 25.8 6 18 V9 Z"
        fill="url(#start-secpol-bg)"
      />
      <rect x="13" y="16" width="10" height="8" rx="1.8" fill="#ffffff" />
      <path d="M15 16 V13.5 A3 3 0 0 1 21 13.5 V16" fill="none" stroke="#ffffff" strokeWidth="2" />
    </svg>
  ),
  "app-control-panel": (cls = "w-8 h-8") => (
    <svg viewBox="0 0 36 36" className={`${cls} shrink-0`} aria-hidden="true">
      <defs>
        <linearGradient id="start-cp-frame" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e0efff" />
          <stop offset="100%" stopColor="#4f83be" />
        </linearGradient>
        <linearGradient id="start-cp-screen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6be0ff" />
          <stop offset="100%" stopColor="#1255a1" />
        </linearGradient>
      </defs>
      <rect
        x="4"
        y="5"
        width="28"
        height="20"
        rx="3"
        fill="url(#start-cp-frame)"
        stroke="#244f82"
        strokeWidth="1.2"
      />
      <rect x="7" y="8" width="22" height="14" rx="1.5" fill="url(#start-cp-screen)" />
      <path d="M7 17 C12 13 20 19 29 14 V22 H7 Z" fill="#52c43b" fillOpacity="0.7" />
      <path d="M13 25 H23 L25 30 H11 Z" fill="#6f96c2" stroke="#244f82" strokeWidth="1" />
    </svg>
  ),
};

export const START_APP_ICONS: Record<string, StartAppIconRenderer> = Object.fromEntries(
  Object.entries(RAW_START_APP_ICONS).map(([appId, renderer]) => [
    appId,
    appId !== "app-search" && START_APP_FLUENT_REGULAR_META[appId]
      ? withNewFluentRegular(appId, renderer)
      : renderer,
  ]),
);

export function getStartAppIdForRoute(route: string): string {
  const cleanRoute = (route || "/").split(/[?#]/)[0]?.toLowerCase() || "/";

  if (cleanRoute === "/" || cleanRoute === "/home" || cleanRoute === "/home-preview") {
    return "app-home";
  }
  if (cleanRoute === "/live-tv-win32" || cleanRoute.startsWith("/live-tv-win32/")) {
    return "app-watch-win32";
  }
  if (cleanRoute.startsWith("/live-tv") || cleanRoute.startsWith("/watch")) {
    return "app-watch";
  }
  if (
    cleanRoute.startsWith("/news") ||
    cleanRoute.startsWith("/article") ||
    cleanRoute.startsWith("/updates")
  ) {
    return "app-feed";
  }
  if (cleanRoute.startsWith("/photos")) {
    return "app-photos";
  }
  if (cleanRoute.startsWith("/gallery")) {
    return "app-gallery";
  }
  if (
    cleanRoute.startsWith("/notes") ||
    cleanRoute.startsWith("/write") ||
    cleanRoute.startsWith("/present") ||
    cleanRoute.startsWith("/table")
  ) {
    return "app-notes";
  }
  if (cleanRoute.startsWith("/draws")) {
    return "app-draws";
  }
  if (
    cleanRoute.startsWith("/vlc") ||
    cleanRoute.startsWith("/screenbox") ||
    cleanRoute.startsWith("/screenbug")
  ) {
    return "app-screenbox";
  }
  if (cleanRoute.startsWith("/camera")) {
    return "app-camera";
  }
  if (cleanRoute === "/calculator-win32" || cleanRoute.startsWith("/calculator-win32/")) {
    return "app-calculator-win32";
  }
  if (cleanRoute.startsWith("/calculator")) {
    return "app-calculator";
  }
  if (cleanRoute.startsWith("/weather")) {
    return "app-weather";
  }
  if (cleanRoute.startsWith("/clock")) {
    return "app-clock";
  }
  if (cleanRoute.startsWith("/craftmine")) {
    return "app-craftmine";
  }
  if (cleanRoute.startsWith("/photopea")) {
    return "app-photopea";
  }
  if (cleanRoute.startsWith("/what-beats-rock")) {
    return "app-what-beats-rock";
  }
  if (cleanRoute.startsWith("/yt-quicksaves")) {
    return "app-yt-quicksaves";
  }
  if (cleanRoute.startsWith("/infinite-crafts")) {
    return "app-infinite-crafts";
  }
  if (cleanRoute.startsWith("/design-next-iphone")) {
    return "app-design-next-iphone";
  }
  if (cleanRoute.startsWith("/sandbox")) {
    return "app-sandbox";
  }
  if (cleanRoute.startsWith("/spotify")) {
    return "app-spotify";
  }
  if (cleanRoute.startsWith("/eaglercraft")) {
    return "app-eaglercraft";
  }
  if (cleanRoute.startsWith("/google-workspace")) {
    return "app-google-workspace";
  }
  if (cleanRoute.startsWith("/file-explorer")) {
    return "app-file-explorer";
  }
  if (cleanRoute.startsWith("/files-new")) {
    return "app-files-new";
  }
  if (cleanRoute.startsWith("/task-manager")) {
    return "app-task-manager";
  }
  if (cleanRoute === "/direct-command-win32" || cleanRoute.startsWith("/direct-command-win32/")) {
    return "app-direct-command-win32";
  }
  if (cleanRoute.startsWith("/direct-command")) {
    return "app-direct-command";
  }
  if (cleanRoute === "/notepad-win32" || cleanRoute.startsWith("/notepad-win32/")) {
    return "app-notepad-win32";
  }
  if (cleanRoute.startsWith("/notepad")) {
    return "app-notepad";
  }
  if (cleanRoute.startsWith("/html-writer")) {
    return "app-html-writer";
  }
  if (cleanRoute.startsWith("/text-detector")) {
    return "app-text-detector";
  }
  if (cleanRoute.startsWith("/element")) {
    return "app-element";
  }
  if (
    cleanRoute === "/cleanup-recovery-win32" ||
    cleanRoute.startsWith("/cleanup-recovery-win32/")
  ) {
    return "app-cleanup-recovery-win32";
  }
  if (cleanRoute.startsWith("/cleanup-recovery")) {
    return "app-cleanup-recovery";
  }
  if (cleanRoute.startsWith("/registry-editor")) {
    return "app-registry-editor";
  }
  if (cleanRoute.startsWith("/local-security-policy")) {
    return "app-local-security-policy";
  }
  if (cleanRoute.startsWith("/control-panel")) {
    return "app-control-panel";
  }
  if (cleanRoute.startsWith("/channels")) {
    return "app-channels";
  }
  if (cleanRoute.startsWith("/favorites")) {
    return "app-favorites";
  }
  if (cleanRoute === "/win32" || cleanRoute.startsWith("/win32/")) {
    return "app-win32";
  }
  if (cleanRoute.startsWith("/winui-3") || cleanRoute.startsWith("/winui")) {
    return "app-winui3";
  }
  if (cleanRoute.startsWith("/search")) {
    return "app-search";
  }
  if (cleanRoute === "/feedback-win32" || cleanRoute.startsWith("/feedback-win32/")) {
    return "app-feedback-win32";
  }
  if (cleanRoute.startsWith("/feedback")) {
    return "app-feedback";
  }
  if (cleanRoute.startsWith("/pc-settings")) {
    return "app-pc-settings";
  }
  if (cleanRoute.startsWith("/project-odion")) {
    return "app-project-odion";
  }
  if (cleanRoute.startsWith("/settings-uwp")) {
    return "app-settings-uwp";
  }
  if (cleanRoute.startsWith("/store")) {
    return "app-store";
  }
  if (cleanRoute.startsWith("/settings")) {
    return "app-settings";
  }
  if (cleanRoute.startsWith("/test")) {
    return "app-insider";
  }
  if (cleanRoute === "/sodver-win32" || cleanRoute.startsWith("/sodver-win32/")) {
    return "app-sodver-win32";
  }
  if (cleanRoute.startsWith("/sodver")) {
    return "app-sodver";
  }
  return "app-home";
}

export const StartMenuRouteIcon: React.FC<{
  route: string;
  className?: string;
}> = ({ route, className = "w-6 h-6 shrink-0" }) => {
  const { settings } = useSettings();
  const appId = getStartAppIdForRoute(route);
  const renderer = START_APP_ICONS[appId];

  // Ensure wrapper-based 3D icons (Craftmine, Settings) scale proportionally with className in default mode
  const scaledClass =
    !settings.updatedFluentIcons && (appId === "app-craftmine" || appId === "app-settings")
      ? `${className} [&_img]:!w-[88%] [&_img]:!h-[88%] [&_svg]:!w-[88%] [&_svg]:!h-[88%]`
      : className;

  if (renderer) {
    return <>{renderer(scaledClass)}</>;
  }
  return <FluentHomeIcon className={className} />;
};
