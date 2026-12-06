import React, { useContext, useEffect, useMemo, useState } from "react";
import { WindowTitleBarPortalContext } from "../components/WindowFrame";
import { WINDOWS_WALLPAPERS } from "../constants/wallpapers";
import { FONT_SCALE_CONFIG, useSettings } from "../hooks/useSettings";
import {
  getOsAppCatalog,
  installApp,
  isAppUninstallable,
  isAppUninstalled,
  resetToDefaultApps,
  uninstallApp,
  useUninstalledAppIds,
} from "../services/appInstallStore";
import { getAccountLabel, signOutOfSparkle, useAuthSession } from "../services/authSession";
import {
  loadOdionSettings,
  resolveAccountProfile,
  saveOdionSettings,
  type OdionSettingsState,
} from "../services/odionStorage";
import { showAppToast } from "../utils/toast";

type ControlCategoryId =
  | "home"
  | "system-security"
  | "network-internet"
  | "hardware-sound"
  | "programs"
  | "user-accounts"
  | "appearance"
  | "clock-region"
  | "ease-access";

type ViewByMode = "category" | "large-icons" | "small-icons";

/* ============================================================================
 * Windows Vista / Windows 7 Glossy Aero SVG Icon Set
 * (Bespoke multi-stop gradients + specular glass arcs — zero modern WinUI icons)
 * ========================================================================== */

const AeroShieldIcon: React.FC<{ className?: string }> = ({ className = "w-10 h-10" }) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="aero-shield-rim" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#e8f3ff" />
        <stop offset="50%" stopColor="#8bb8e8" />
        <stop offset="100%" stopColor="#3568a6" />
      </linearGradient>
      <linearGradient id="aero-shield-q1" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#72d850" />
        <stop offset="100%" stopColor="#1b7c15" />
      </linearGradient>
      <linearGradient id="aero-shield-q2" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#64c8ff" />
        <stop offset="100%" stopColor="#0e5ea8" />
      </linearGradient>
      <linearGradient id="aero-shield-gloss" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.72" />
        <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path
      d="M24 4 L41 10 V23 C41 34 32.5 41.5 24 44.5 C15.5 41.5 7 34 7 23 V10 Z"
      fill="url(#aero-shield-rim)"
      stroke="#274b7a"
      strokeWidth="1.4"
    />
    <path d="M24 7 V23 H10 V11.8 Z" fill="url(#aero-shield-q2)" />
    <path d="M24 7 V23 H38 V11.8 Z" fill="url(#aero-shield-q1)" />
    <path d="M10 23 H24 V41.2 C16.8 38.4 10 32.2 10 23 Z" fill="url(#aero-shield-q1)" />
    <path d="M24 23 H38 C38 32.2 31.2 38.4 24 41.2 Z" fill="url(#aero-shield-q2)" />
    <path
      d="M9.5 11.5 L24 6.8 L38.5 11.5 V20 C31 24 17 24 9.5 20 Z"
      fill="url(#aero-shield-gloss)"
    />
  </svg>
);

const AeroNetworkGlobeIcon: React.FC<{ className?: string }> = ({ className = "w-10 h-10" }) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="aero-globe-bg" cx="35%" cy="28%" r="70%">
        <stop offset="0%" stopColor="#b9ebff" />
        <stop offset="45%" stopColor="#268ce3" />
        <stop offset="100%" stopColor="#0a3b78" />
      </radialGradient>
      <linearGradient id="aero-monitor-bezel" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#eaf3fc" />
        <stop offset="100%" stopColor="#6c8cb5" />
      </linearGradient>
    </defs>
    <circle
      cx="24"
      cy="21"
      r="15.5"
      fill="url(#aero-globe-bg)"
      stroke="#144a85"
      strokeWidth="1.4"
    />
    <ellipse
      cx="24"
      cy="21"
      rx="7"
      ry="15"
      fill="none"
      stroke="#c7eeff"
      strokeOpacity="0.6"
      strokeWidth="1.2"
    />
    <path
      d="M9.5 21 H38.5 M12 14 H36 M12 28 H36"
      stroke="#c7eeff"
      strokeOpacity="0.55"
      strokeWidth="1.1"
      fill="none"
    />
    <ellipse cx="20" cy="14" rx="8.5" ry="4.5" fill="#ffffff" fillOpacity="0.38" />
    <rect
      x="21"
      y="34"
      width="21"
      height="11.5"
      rx="2"
      fill="url(#aero-monitor-bezel)"
      stroke="#2c4a6f"
      strokeWidth="1.2"
    />
    <rect x="23" y="36" width="17" height="7.5" rx="1" fill="#3294eb" />
    <path d="M6 39 H20" stroke="#45b528" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

const AeroHardwareSoundIcon: React.FC<{ className?: string }> = ({ className = "w-10 h-10" }) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="aero-spk-body" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#eef5fc" />
        <stop offset="45%" stopColor="#94b5da" />
        <stop offset="100%" stopColor="#415f87" />
      </linearGradient>
      <radialGradient id="aero-spk-cone" cx="40%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#77c3ff" />
        <stop offset="100%" stopColor="#145091" />
      </radialGradient>
    </defs>
    <path
      d="M7 18 H15 L27 9 V39 L15 30 H7 Z"
      fill="url(#aero-spk-body)"
      stroke="#2d486b"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <circle cx="19" cy="24" r="5" fill="url(#aero-spk-cone)" stroke="#213d63" strokeWidth="1" />
    <path
      d="M31 16 C35 19.5 35 28.5 31 32"
      fill="none"
      stroke="#1e88e5"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    <path
      d="M36 11.5 C42 17.5 42 30.5 36 36.5"
      fill="none"
      stroke="#4cb5ff"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
  </svg>
);

const AeroProgramsIcon: React.FC<{ className?: string }> = ({ className = "w-10 h-10" }) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="aero-disc-silver" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="40%" stopColor="#b8d9f8" />
        <stop offset="70%" stopColor="#e8f3ff" />
        <stop offset="100%" stopColor="#86aed8" />
      </linearGradient>
      <linearGradient id="aero-box-orange" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffd770" />
        <stop offset="100%" stopColor="#d97706" />
      </linearGradient>
    </defs>
    <circle
      cx="29"
      cy="21"
      r="14"
      fill="url(#aero-disc-silver)"
      stroke="#5378a3"
      strokeWidth="1.3"
    />
    <circle cx="29" cy="21" r="4.5" fill="#ffffff" stroke="#5378a3" strokeWidth="1.2" />
    <path d="M6 17 L18 11 L30 17 L18 23 Z" fill="#ffeb99" stroke="#a66208" strokeWidth="1.2" />
    <path
      d="M6 17 V34 L18 40 V23 Z"
      fill="url(#aero-box-orange)"
      stroke="#a66208"
      strokeWidth="1.2"
    />
    <path d="M30 17 V34 L18 40 V23 Z" fill="#e58a12" stroke="#a66208" strokeWidth="1.2" />
  </svg>
);

const AeroUserAccountIcon: React.FC<{ className?: string }> = ({ className = "w-10 h-10" }) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="aero-user-head" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#e6f5ff" />
        <stop offset="55%" stopColor="#3c9ae8" />
        <stop offset="100%" stopColor="#124e91" />
      </radialGradient>
      <linearGradient id="aero-user-body" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#75c7ff" />
        <stop offset="100%" stopColor="#135296" />
      </linearGradient>
    </defs>
    <path
      d="M8 41 C8 31 15 26 24 26 C33 26 40 31 40 41 Z"
      fill="url(#aero-user-body)"
      stroke="#144478"
      strokeWidth="1.4"
    />
    <circle
      cx="24"
      cy="16"
      r="9.5"
      fill="url(#aero-user-head)"
      stroke="#144478"
      strokeWidth="1.4"
    />
    <ellipse cx="21" cy="12" rx="4" ry="2.2" fill="#ffffff" fillOpacity="0.55" />
  </svg>
);

const AeroAppearanceIcon: React.FC<{ className?: string }> = ({ className = "w-10 h-10" }) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="aero-disp-screen" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#6be0ff" />
        <stop offset="50%" stopColor="#1f84db" />
        <stop offset="100%" stopColor="#134280" />
      </linearGradient>
      <linearGradient id="aero-disp-frame" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#f3f8fe" />
        <stop offset="100%" stopColor="#7793b8" />
      </linearGradient>
    </defs>
    <rect
      x="6"
      y="7"
      width="36"
      height="26"
      rx="3"
      fill="url(#aero-disp-frame)"
      stroke="#385378"
      strokeWidth="1.4"
    />
    <rect x="9" y="10" width="30" height="20" rx="1.5" fill="url(#aero-disp-screen)" />
    <path d="M9 22 C16 16 27 25 39 17 V30 H9 Z" fill="#63d14d" fillOpacity="0.65" />
    <path d="M18 33 H30 L32 39 H16 Z" fill="#8ca6c7" stroke="#385378" strokeWidth="1.2" />
    <path d="M31 24 L42 13 L45 16 L34 27 Z" fill="#f7c948" stroke="#7c5206" strokeWidth="1.1" />
  </svg>
);

const AeroClockRegionIcon: React.FC<{ className?: string }> = ({ className = "w-10 h-10" }) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="aero-clk-rim" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="100%" stopColor="#7b9cc7" />
      </linearGradient>
      <radialGradient id="aero-clk-face" cx="40%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="100%" stopColor="#d7e8fc" />
      </radialGradient>
    </defs>
    <circle cx="24" cy="24" r="18" fill="url(#aero-clk-rim)" stroke="#365985" strokeWidth="1.4" />
    <circle cx="24" cy="24" r="14.2" fill="url(#aero-clk-face)" stroke="#6285b3" strokeWidth="1" />
    <path
      d="M24 14 V24 L31 28"
      fill="none"
      stroke="#164278"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="24" cy="24" r="2.2" fill="#2c7be5" />
    <ellipse cx="20" cy="14" rx="7" ry="3" fill="#ffffff" fillOpacity="0.65" />
  </svg>
);

const AeroEaseAccessIcon: React.FC<{ className?: string }> = ({ className = "w-10 h-10" }) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="aero-ease-bg" cx="35%" cy="28%" r="72%">
        <stop offset="0%" stopColor="#92dbff" />
        <stop offset="55%" stopColor="#1b77cc" />
        <stop offset="100%" stopColor="#0b3b75" />
      </radialGradient>
    </defs>
    <circle cx="24" cy="24" r="17" fill="url(#aero-ease-bg)" stroke="#0f3c75" strokeWidth="1.4" />
    <circle cx="24" cy="14" r="3" fill="#ffffff" />
    <path
      d="M14 20 H34 M24 19 V29 L18.5 38 M24 29 L29.5 38"
      stroke="#ffffff"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  </svg>
);

const AeroArrowIcon: React.FC<{ direction: "left" | "right" }> = ({ direction }) => (
  <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" aria-hidden="true">
    <path
      d={direction === "left" ? "M10 3 L5 8 L10 13 M5 8 H13" : "M6 3 L11 8 L6 13 M3 8 H11"}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const AeroSearchGlassIcon: React.FC = () => (
  <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 text-[#386094]" aria-hidden="true">
    <circle cx="6.8" cy="6.8" r="4.5" fill="#e7f3ff" stroke="currentColor" strokeWidth="1.5" />
    <path d="M10.2 10.2 L14 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const AeroButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { primary?: boolean }
> = ({ primary, className = "", children, ...rest }) => (
  <button
    type="button"
    {...rest}
    style={{
      background: primary
        ? "linear-gradient(180deg, #f3f9ff 0%, #dcecfb 48%, #b9daf7 52%, #d5ebfc 100%)"
        : "linear-gradient(180deg, #fcfcfc 0%, #efefef 48%, #dfdfdf 52%, #eaeaea 100%)",
      borderColor: primary ? "#3c7fb1" : "#8e8f8f",
      boxShadow: "inset 0 1px 0 rgba(255,255,255,0.85)",
    }}
    className={`h-[25px] px-3 rounded-[3px] border text-[12px] text-[#111111] font-normal hover:brightness-105 active:brightness-95 disabled:opacity-50 cursor-pointer inline-flex items-center justify-center gap-1.5 ${className}`}
  >
    {children}
  </button>
);

interface ControlPanelCategory {
  id: Exclude<ControlCategoryId, "home">;
  title: string;
  renderIcon: (cls?: string) => React.ReactNode;
  tasks: Array<{ label: string; category: Exclude<ControlCategoryId, "home"> }>;
}

const CONTROL_CATEGORIES: ControlPanelCategory[] = [
  {
    id: "system-security",
    title: "System and Security",
    renderIcon: (cls) => <AeroShieldIcon className={cls} />,
    tasks: [
      { label: "Review your computer's status", category: "system-security" },
      { label: "Clean up & recover drives", category: "system-security" },
      { label: "Check Windows Update", category: "system-security" },
    ],
  },
  {
    id: "network-internet",
    title: "Network and Internet",
    renderIcon: (cls) => <AeroNetworkGlobeIcon className={cls} />,
    tasks: [
      { label: "View network status and tasks", category: "network-internet" },
      { label: "Configure Mobile Hotspot & Airplane mode", category: "network-internet" },
    ],
  },
  {
    id: "hardware-sound",
    title: "Hardware and Sound",
    renderIcon: (cls) => <AeroHardwareSoundIcon className={cls} />,
    tasks: [
      { label: "Adjust system volume and sound", category: "hardware-sound" },
      { label: "Manage Bluetooth & display brightness", category: "hardware-sound" },
    ],
  },
  {
    id: "programs",
    title: "Programs",
    renderIcon: (cls) => <AeroProgramsIcon className={cls} />,
    tasks: [
      { label: "Uninstall or install a program", category: "programs" },
      { label: "Restore default preinstalled apps", category: "programs" },
    ],
  },
  {
    id: "user-accounts",
    title: "User Accounts and Family Safety",
    renderIcon: (cls) => <AeroUserAccountIcon className={cls} />,
    tasks: [
      { label: "Change your local account name", category: "user-accounts" },
      { label: "Manage connected Cloud account", category: "user-accounts" },
    ],
  },
  {
    id: "appearance",
    title: "Appearance and Personalization",
    renderIcon: (cls) => <AeroAppearanceIcon className={cls} />,
    tasks: [
      { label: "Change the desktop background", category: "appearance" },
      { label: "Customize Aero transparency & theme", category: "appearance" },
      { label: "Configure taskbar and Start screen", category: "appearance" },
    ],
  },
  {
    id: "clock-region",
    title: "Clock, Language, and Region",
    renderIcon: (cls) => <AeroClockRegionIcon className={cls} />,
    tasks: [
      { label: "Inspect system date and time", category: "clock-region" },
      { label: "Change display scaling and video aspect", category: "clock-region" },
    ],
  },
  {
    id: "ease-access",
    title: "Ease of Access",
    renderIcon: (cls) => <AeroEaseAccessIcon className={cls} />,
    tasks: [
      { label: "Optimize visual display & reduce motion", category: "ease-access" },
      { label: "Configure Touch Keyboard", category: "ease-access" },
    ],
  },
];

export const ControlPanel: React.FC<{
  navigate?: (path: string, state?: unknown) => void;
  onRestartOobe?: () => void;
}> = ({ navigate, onRestartOobe }) => {
  const { settings, updateSetting } = useSettings();
  const { isInsideWindowFrame } = useContext(WindowTitleBarPortalContext);
  const session = useAuthSession();
  const uninstalledAppIds = useUninstalledAppIds();

  const [odion, setOdion] = useState<OdionSettingsState>(loadOdionSettings);
  const [navStack, setNavStack] = useState<ControlCategoryId[]>(["home"]);
  const [navIndex, setNavIndex] = useState(0);
  const [viewMode, setViewMode] = useState<ViewByMode>("category");
  const [searchQuery, setSearchQuery] = useState("");
  const [updateCheckStatus, setUpdateCheckStatus] = useState<string>(
    "Sodium Update is up to date (Build vNext).",
  );
  const [accountNameDraft, setAccountNameDraft] = useState<string>(
    () => loadOdionSettings().userName,
  );
  const [liveTime, setLiveTime] = useState(() => new Date());

  useEffect(() => {
    const t = setInterval(() => setLiveTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const currentCategory = navStack[navIndex] || "home";
  const accountProfile = resolveAccountProfile(session, odion);
  const authLabel = getAccountLabel(session);

  const navigateCategory = (cat: ControlCategoryId) => {
    if (cat === currentCategory) return;
    const nextStack = [...navStack.slice(0, navIndex + 1), cat];
    setNavStack(nextStack);
    setNavIndex(nextStack.length - 1);
  };

  const canGoBack = navIndex > 0;
  const canGoForward = navIndex < navStack.length - 1;

  const updateOdionField = <K extends keyof OdionSettingsState>(
    key: K,
    val: OdionSettingsState[K],
  ) => {
    setOdion((prev) => {
      const next = { ...prev, [key]: val };
      saveOdionSettings(next);
      return next;
    });
  };

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return CONTROL_CATEGORIES;
    return CONTROL_CATEGORIES.filter(
      (c) =>
        c.title.toLowerCase().includes(q) || c.tasks.some((t) => t.label.toLowerCase().includes(q)),
    );
  }, [searchQuery]);

  const osCatalog = useMemo(() => getOsAppCatalog(), []);
  const currentCategoryMeta = CONTROL_CATEGORIES.find((c) => c.id === currentCategory);

  return (
    <div
      style={{ fontFamily: '"Segoe UI", Tahoma, Geneva, Verdana, sans-serif' }}
      className={`w-full ${
        isInsideWindowFrame
          ? "h-full"
          : "h-[calc(100vh-64px)] min-h-[580px] rounded-[6px] border border-[#688caf]"
      } flex flex-col overflow-hidden bg-white text-[#1e1e1e] select-none`}
    >
      {/* 1. Authentic Windows 7 Aero Glass Top Navigation Bar */}
      <div
        style={{
          background: "linear-gradient(180deg, #e3eefb 0%, #cde0f7 48%, #bcd4f3 52%, #dbe9fa 100%)",
          borderBottom: "1px solid #96b3d6",
        }}
        className="px-2.5 py-1.5 flex flex-wrap items-center gap-2 shrink-0"
      >
        {/* Circular Glossy Back / Forward Aero Orbs */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={!canGoBack}
            onClick={() => canGoBack && setNavIndex((i) => i - 1)}
            aria-label="Back"
            style={{
              background: canGoBack
                ? "radial-gradient(circle at 35% 25%, #ffffff 0%, #75b9f7 38%, #1d6bc4 88%, #12488a 100%)"
                : "linear-gradient(180deg, #eef2f7 0%, #cfd7e3 100%)",
              borderColor: canGoBack ? "#20508a" : "#9aa8ba",
              boxShadow: "inset 0 1px 1px rgba(255,255,255,0.85)",
            }}
            className="w-[26px] h-[26px] rounded-full border flex items-center justify-center text-white disabled:text-[#8c97a6] cursor-pointer disabled:cursor-default"
          >
            <AeroArrowIcon direction="left" />
          </button>
          <button
            type="button"
            disabled={!canGoForward}
            onClick={() => canGoForward && setNavIndex((i) => i + 1)}
            aria-label="Forward"
            style={{
              background: canGoForward
                ? "radial-gradient(circle at 35% 25%, #ffffff 0%, #75b9f7 38%, #1d6bc4 88%, #12488a 100%)"
                : "linear-gradient(180deg, #eef2f7 0%, #cfd7e3 100%)",
              borderColor: canGoForward ? "#20508a" : "#9aa8ba",
              boxShadow: "inset 0 1px 1px rgba(255,255,255,0.85)",
            }}
            className="w-[26px] h-[26px] rounded-full border flex items-center justify-center text-white disabled:text-[#8c97a6] cursor-pointer disabled:cursor-default"
          >
            <AeroArrowIcon direction="right" />
          </button>
        </div>

        {/* Classic Aero Breadcrumb Bar */}
        <div
          style={{
            background: "linear-gradient(180deg, #ffffff 0%, #f1f6fd 100%)",
            borderColor: "#89a4c7",
            boxShadow: "inset 0 1px 2px rgba(0,0,0,0.08)",
          }}
          className="flex-1 min-w-[200px] h-[26px] px-2 rounded-[2px] border flex items-center gap-1.5 text-[12px] overflow-hidden"
        >
          <AeroProgramsIcon className="w-4 h-4 shrink-0" />
          <button
            type="button"
            onClick={() => navigateCategory("home")}
            className="px-1.5 py-0.5 rounded-[2px] hover:bg-[#d8e8fb] text-[#1a1a1a] cursor-pointer"
          >
            Control Panel
          </button>
          {currentCategory !== "home" && currentCategoryMeta && (
            <>
              <span className="text-[#5a6c85]">▸</span>
              <span className="px-1.5 py-0.5 font-normal text-[#1a1a1a] truncate">
                {currentCategoryMeta.title}
              </span>
            </>
          )}
        </div>

        {/* Classic Search Control Panel Box */}
        <div
          style={{
            background: "#ffffff",
            borderColor: "#89a4c7",
            boxShadow: "inset 0 1px 2px rgba(0,0,0,0.08)",
          }}
          className="w-48 sm:w-56 h-[26px] px-2 rounded-[2px] border flex items-center gap-1.5"
        >
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Control Panel"
            className="flex-1 text-[12px] italic not-italic:placeholder:italic text-[#1e1e1e] bg-transparent outline-none select-text"
          />
          <AeroSearchGlassIcon />
        </div>
      </div>

      {/* 2. Classic Windows 7 Two-Pane Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Vista/7 Task Pane */}
        <aside
          style={{
            background: "linear-gradient(180deg, #f3f7fd 0%, #e5eef9 100%)",
            borderRight: "1px solid #d2dfef",
          }}
          className="hidden md:flex w-[210px] shrink-0 flex-col justify-between p-3.5 text-[12px]"
        >
          <div className="space-y-4">
            <div>
              <div className="font-semibold text-[#003399] mb-2">Control Panel Home</div>
              <div className="space-y-1.5">
                {CONTROL_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => navigateCategory(cat.id)}
                    className={`w-full text-left px-1.5 py-1 rounded-[2px] flex items-center gap-2 cursor-pointer ${
                      currentCategory === cat.id
                        ? "bg-[#cde2fb] border border-[#8fb6e6] font-semibold text-[#003399]"
                        : "text-[#0066cc] hover:underline"
                    }`}
                  >
                    {cat.renderIcon("w-4 h-4 shrink-0")}
                    <span className="truncate">{cat.title}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-[#c9d8eb] space-y-1.5">
              <div className="text-[11px] font-semibold text-[#475569]">See also</div>
              {navigate && (
                <>
                  <button
                    type="button"
                    onClick={() => navigate("/cleanup-recovery")}
                    className="block text-left text-[#0066cc] hover:underline cursor-pointer"
                  >
                    Cleanup & Recover Drives
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate("/cleanup-recovery-win32")}
                    className="block text-left text-[#0066cc] hover:underline cursor-pointer"
                  >
                    Disk Cleanup (Win32)
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate("/local-security-policy")}
                    className="block text-left text-[#0066cc] hover:underline cursor-pointer"
                  >
                    Local Security Policy
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate("/registry-editor")}
                    className="block text-left text-[#0066cc] hover:underline cursor-pointer"
                  >
                    Registry Editor
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate("/project-odion")}
                    className="block text-left text-[#0066cc] hover:underline cursor-pointer"
                  >
                    Modern PC Settings
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-[#c9d8eb] text-[11px] text-[#4b5c74]">
            Sodium Aero Control Panel
            <br />
            Build vNext (NT 6.1 Compat)
          </div>
        </aside>

        {/* Right Main White Pane */}
        <div className="flex-1 overflow-y-auto sidebar-scroller bg-white p-5 sm:p-7">
          {currentCategory === "home" ? (
            <div className="max-w-4xl space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5edf7] pb-3">
                <h1 className="text-[18px] font-normal text-[#006e12]">
                  Adjust your computer's settings
                </h1>
                <div className="flex items-center gap-2 text-[12px] text-[#333333]">
                  <span>View by:</span>
                  <select
                    aria-label="View by"
                    value={viewMode}
                    onChange={(e) => setViewMode(e.target.value as ViewByMode)}
                    className="h-[24px] px-2 rounded-[2px] border border-[#a5b8d1] bg-[#f8fbff] text-[12px]"
                  >
                    <option value="category">Category</option>
                    <option value="large-icons">Large icons</option>
                    <option value="small-icons">Small icons</option>
                  </select>
                </div>
              </div>

              {viewMode === "category" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-6">
                  {filteredCategories.map((cat) => (
                    <div key={cat.id} className="flex items-start gap-3.5">
                      <button
                        type="button"
                        onClick={() => navigateCategory(cat.id)}
                        className="shrink-0 cursor-pointer hover:brightness-105"
                      >
                        {cat.renderIcon("w-12 h-12")}
                      </button>
                      <div className="space-y-1 min-w-0">
                        <button
                          type="button"
                          onClick={() => navigateCategory(cat.id)}
                          className="text-[15px] font-normal text-[#006e12] hover:underline cursor-pointer text-left block"
                        >
                          {cat.title}
                        </button>
                        <ul className="space-y-0.5 text-[12px]">
                          {cat.tasks.map((task) => (
                            <li key={task.label}>
                              <button
                                type="button"
                                onClick={() => navigateCategory(task.category)}
                                className="text-[#0066cc] hover:underline text-left cursor-pointer"
                              >
                                {task.label}
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div
                  className={
                    viewMode === "large-icons"
                      ? "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4"
                      : "grid grid-cols-2 sm:grid-cols-3 gap-2.5"
                  }
                >
                  {filteredCategories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => navigateCategory(cat.id)}
                      className="p-2.5 rounded-[3px] border border-transparent hover:border-[#b8d6fb] hover:bg-[#edf5ff] flex items-center gap-3 text-left cursor-pointer"
                    >
                      {cat.renderIcon(
                        viewMode === "large-icons" ? "w-11 h-11 shrink-0" : "w-6 h-6 shrink-0",
                      )}
                      <span className="text-[12.5px] text-[#003399] leading-snug">{cat.title}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : currentCategory === "system-security" ? (
            <div className="max-w-3xl space-y-5 text-[12.5px]">
              <div className="flex items-center gap-3 border-b border-[#dbe5f1] pb-3">
                <AeroShieldIcon className="w-11 h-11 shrink-0" />
                <div>
                  <h1 className="text-[18px] text-[#006e12]">System and Security</h1>
                  <p className="text-[#526278]">
                    View basic information about your computer, check for updates, and manage
                    security
                  </p>
                </div>
              </div>

              {/* Windows Edition / Experience Index Style Card */}
              <div className="p-4 rounded-[4px] border border-[#c6d6ea] bg-[#f7faff] space-y-2.5">
                <div className="font-semibold text-[#003399]">Sodium Edition & System Details</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <span className="text-[#59687a]">Operating System:</span>{" "}
                    <strong>Sodium 27 vNext</strong>
                  </div>
                  <div>
                    <span className="text-[#59687a]">Device Name:</span>{" "}
                    <strong>{odion.deviceName}</strong>
                  </div>
                  <div>
                    <span className="text-[#59687a]">Model:</span>{" "}
                    <strong>{odion.deviceModel}</strong>
                  </div>
                  <div>
                    <span className="text-[#59687a]">Windows Experience Index:</span>{" "}
                    <span className="px-2 py-0.5 bg-[#0067b8] text-white font-bold rounded-[2px]">
                      7.9
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-[4px] border border-[#d6e2f0] space-y-3">
                <div className="font-semibold text-[#003399]">Windows Update & Maintenance</div>
                <p className="text-[#334155]">{updateCheckStatus}</p>
                <div className="flex flex-wrap gap-2">
                  <AeroButton
                    primary
                    onClick={() => {
                      setUpdateCheckStatus("Checking for updates...");
                      setTimeout(() => {
                        setUpdateCheckStatus(
                          `Checked at ${new Date().toLocaleTimeString()}: No critical updates pending.`,
                        );
                        showAppToast("Windows Update check complete", { source: "control-panel" });
                      }, 550);
                    }}
                  >
                    Check for updates
                  </AeroButton>
                  {navigate && (
                    <>
                      <AeroButton onClick={() => navigate("/cleanup-recovery")}>
                        Open Cleanup & Recover Drives
                      </AeroButton>
                      <AeroButton onClick={() => navigate("/cleanup-recovery-win32")}>
                        Disk Cleanup (Win32)
                      </AeroButton>
                      <AeroButton onClick={() => navigate("/local-security-policy")}>
                        Local Security Policy
                      </AeroButton>
                    </>
                  )}
                </div>
              </div>

              <div className="p-4 rounded-[4px] border border-[#d6e2f0] space-y-2.5">
                <div className="font-semibold text-[#003399]">Power & Developer Options</div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={odion.energySaver}
                    onChange={(e) => updateOdionField("energySaver", e.target.checked)}
                  />
                  <span>Enable Power Saver plan (reduce background GPU effects)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(settings.developerMode)}
                    onChange={(e) => updateSetting("developerMode", e.target.checked)}
                  />
                  <span>Developer Mode (show Insider Flags & diagnostic tools)</span>
                </label>
              </div>
            </div>
          ) : currentCategory === "network-internet" ? (
            <div className="max-w-3xl space-y-5 text-[12.5px]">
              <div className="flex items-center gap-3 border-b border-[#dbe5f1] pb-3">
                <AeroNetworkGlobeIcon className="w-11 h-11 shrink-0" />
                <div>
                  <h1 className="text-[18px] text-[#006e12]">Network and Sharing Center</h1>
                  <p className="text-[#526278]">
                    View active network adapters, Airplane mode, and metered connection rules
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-[4px] border border-[#c6d6ea] bg-[#f7faff] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-[#003399]">
                    {odion.airplaneMode ? "Disconnected (Airplane Mode)" : "Sodium Fiber Wi-Fi 6E"}
                  </div>
                  <div className="text-[#526278]">
                    Access type:{" "}
                    {odion.airplaneMode ? "No internet access" : "Internet · IPv4 & IPv6"}
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-[2px] text-white text-[11px] font-semibold ${
                    odion.airplaneMode ? "bg-[#b45309]" : "bg-[#15803d]"
                  }`}
                >
                  {odion.airplaneMode ? "Offline" : "Connected"}
                </span>
              </div>

              <div className="p-4 rounded-[4px] border border-[#d6e2f0] space-y-2.5">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={odion.airplaneMode}
                    onChange={(e) => updateOdionField("airplaneMode", e.target.checked)}
                  />
                  <span>Turn on Airplane Mode (disable all wireless radios)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={odion.meteredConnection}
                    onChange={(e) => updateOdionField("meteredConnection", e.target.checked)}
                  />
                  <span>Set as metered connection</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={odion.mobileHotspot}
                    onChange={(e) => updateOdionField("mobileHotspot", e.target.checked)}
                  />
                  <span>Share my Internet connection with other devices (Mobile Hotspot)</span>
                </label>
              </div>
            </div>
          ) : currentCategory === "hardware-sound" ? (
            <div className="max-w-3xl space-y-5 text-[12.5px]">
              <div className="flex items-center gap-3 border-b border-[#dbe5f1] pb-3">
                <AeroHardwareSoundIcon className="w-11 h-11 shrink-0" />
                <div>
                  <h1 className="text-[18px] text-[#006e12]">Hardware and Sound</h1>
                  <p className="text-[#526278]">
                    Adjust volume, display brightness, Bluetooth, and audio feedback
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-[4px] border border-[#d6e2f0] space-y-4">
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="font-semibold text-[#003399]">Master Volume</span>
                    <span>{odion.soundMuted ? "Muted" : `${odion.soundVolume}%`}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={odion.soundVolume}
                    onChange={(e) => updateOdionField("soundVolume", Number(e.target.value))}
                    className="w-full"
                  />
                  <label className="flex items-center gap-2 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={odion.soundMuted}
                      onChange={(e) => updateOdionField("soundMuted", e.target.checked)}
                    />
                    <span>Mute system audio</span>
                  </label>
                </div>

                <div className="pt-3 border-t border-[#e5edf7] space-y-1">
                  <div className="flex justify-between">
                    <span className="font-semibold text-[#003399]">Screen Brightness</span>
                    <span>{odion.brightness}%</span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={100}
                    value={odion.brightness}
                    onChange={(e) => updateOdionField("brightness", Number(e.target.value))}
                    className="w-full"
                  />
                </div>

                <div className="pt-3 border-t border-[#e5edf7] space-y-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={odion.bluetoothEnabled}
                      onChange={(e) => updateOdionField("bluetoothEnabled", e.target.checked)}
                    />
                    <span>Enable Bluetooth radio</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={odion.nightLight}
                      onChange={(e) => updateOdionField("nightLight", e.target.checked)}
                    />
                    <span>Night Light (warmer display color temperature)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.keyboardSoundEnabled)}
                      onChange={(e) => updateSetting("keyboardSoundEnabled", e.target.checked)}
                    />
                    <span>Play Touch Keyboard click sounds</span>
                  </label>
                </div>
              </div>
            </div>
          ) : currentCategory === "programs" ? (
            <div className="max-w-4xl space-y-4 text-[12px]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dbe5f1] pb-3">
                <div className="flex items-center gap-3">
                  <AeroProgramsIcon className="w-11 h-11 shrink-0" />
                  <div>
                    <h1 className="text-[18px] text-[#006e12]">Programs and Features</h1>
                    <p className="text-[#526278]">
                      Uninstall or restore applications installed in your Sodium environment
                    </p>
                  </div>
                </div>
                <AeroButton
                  onClick={() => {
                    resetToDefaultApps();
                    showAppToast("Restored default program library", { source: "control-panel" });
                  }}
                >
                  Restore default apps
                </AeroButton>
              </div>

              <div className="border border-[#b9cbe0] rounded-[2px] overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead
                    style={{
                      background: "linear-gradient(180deg, #f9fbfe 0%, #e6eef9 100%)",
                      borderBottom: "1px solid #b9cbe0",
                    }}
                  >
                    <tr>
                      <th className="py-1.5 px-3 font-semibold text-[#1e3a5f]">Name</th>
                      <th className="py-1.5 px-3 font-semibold text-[#1e3a5f] w-32">Status</th>
                      <th className="py-1.5 px-3 font-semibold text-[#1e3a5f] w-44 text-right">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef3f9]">
                    {osCatalog.map((app) => {
                      const uninstalled = isAppUninstalled(app.id);
                      const removable = isAppUninstallable(app);
                      return (
                        <tr key={app.id} className="hover:bg-[#edf5ff]">
                          <td className="py-1.5 px-3 font-medium">{app.label}</td>
                          <td className="py-1.5 px-3">
                            {uninstalled ? (
                              <span className="text-[#78716c]">Not installed</span>
                            ) : (
                              <span className="text-[#15803d]">Installed</span>
                            )}
                          </td>
                          <td className="py-1.5 px-3 text-right space-x-1.5">
                            {!uninstalled && app.route && navigate && (
                              <AeroButton onClick={() => navigate(app.route!)}>Open</AeroButton>
                            )}
                            {uninstalled ? (
                              <AeroButton
                                primary
                                onClick={() => {
                                  installApp(app.id);
                                  showAppToast(`Installed ${app.label}`, {
                                    source: "control-panel",
                                  });
                                }}
                              >
                                Install
                              </AeroButton>
                            ) : (
                              <AeroButton
                                disabled={!removable}
                                onClick={() => {
                                  uninstallApp(app.id);
                                  showAppToast(`Uninstalled ${app.label}`, {
                                    source: "control-panel",
                                  });
                                }}
                              >
                                {removable ? "Uninstall" : "Protected"}
                              </AeroButton>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="text-[11px] text-[#64748b]">
                Currently hiding {uninstalledAppIds.length} optional package(s).
              </div>
            </div>
          ) : currentCategory === "user-accounts" ? (
            <div className="max-w-3xl space-y-5 text-[12.5px]">
              <div className="flex items-center gap-3 border-b border-[#dbe5f1] pb-3">
                <AeroUserAccountIcon className="w-11 h-11 shrink-0" />
                <div>
                  <h1 className="text-[18px] text-[#006e12]">User Accounts</h1>
                  <p className="text-[#526278]">
                    Change your user account name, cloud sign-in, and setup options
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-[4px] border border-[#c6d6ea] bg-[#f7faff] flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  {accountProfile.avatarUrl ? (
                    <img
                      src={accountProfile.avatarUrl}
                      alt=""
                      className="w-12 h-12 rounded-[3px] border border-[#8ba8cb] object-cover"
                    />
                  ) : (
                    <AeroUserAccountIcon className="w-12 h-12" />
                  )}
                  <div>
                    <div className="font-semibold text-[14px] text-[#003399]">
                      {accountProfile.displayName}
                    </div>
                    <div className="text-[#526278]">
                      Administrator ·{" "}
                      {authLabel ? `Cloud linked (${accountProfile.email})` : "Local Account"}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  {session ? (
                    <AeroButton
                      onClick={async () => {
                        await signOutOfSparkle();
                        showAppToast("Signed out", { source: "control-panel" });
                      }}
                    >
                      Sign out
                    </AeroButton>
                  ) : (
                    navigate && (
                      <AeroButton primary onClick={() => navigate("/auth")}>
                        Sign in to Cloud
                      </AeroButton>
                    )
                  )}
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const clean = accountNameDraft.trim();
                  if (!clean) return;
                  setOdion((prev) => {
                    const next = { ...prev, userName: clean, userNameCustomized: true };
                    saveOdionSettings(next);
                    return next;
                  });
                  showAppToast("Account name updated", { source: "control-panel" });
                }}
                className="p-4 rounded-[4px] border border-[#d6e2f0] space-y-3"
              >
                <div className="font-semibold text-[#003399]">Change your account name</div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={accountNameDraft}
                    onChange={(e) => setAccountNameDraft(e.target.value)}
                    className="h-[25px] px-2 rounded-[2px] border border-[#89a4c7] text-[12px] w-60 outline-none select-text"
                  />
                  <AeroButton type="submit" primary>
                    Change Name
                  </AeroButton>
                </div>
              </form>
            </div>
          ) : currentCategory === "appearance" ? (
            <div className="max-w-3xl space-y-5 text-[12.5px]">
              <div className="flex items-center gap-3 border-b border-[#dbe5f1] pb-3">
                <AeroAppearanceIcon className="w-11 h-11 shrink-0" />
                <div>
                  <h1 className="text-[18px] text-[#006e12]">Appearance and Personalization</h1>
                  <p className="text-[#526278]">
                    Change desktop wallpaper, Aero/Spatial Glass transparency, theme, and taskbar
                  </p>
                </div>
              </div>

              {/* Desktop Wallpapers */}
              <div className="p-4 rounded-[4px] border border-[#d6e2f0] space-y-3">
                <div className="font-semibold text-[#003399]">Desktop Background</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {WINDOWS_WALLPAPERS.map((wp) => {
                    const isSelected = settings.windowsWallpaper === wp.id;
                    return (
                      <button
                        key={wp.id}
                        type="button"
                        onClick={() => updateSetting("windowsWallpaper", wp.id)}
                        className={`p-1.5 rounded-[3px] border text-left cursor-pointer ${
                          isSelected
                            ? "border-[#2b71c6] bg-[#dbeafb] ring-1 ring-[#66a7f3]"
                            : "border-[#cbd5e1] hover:border-[#8bb3e3]"
                        }`}
                      >
                        <div className="h-20 rounded-[2px] overflow-hidden bg-slate-900 mb-1.5">
                          <img
                            src={wp.image}
                            alt={wp.label}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="text-[11.5px] font-medium truncate">{wp.label}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Window Color & Taskbar */}
              <div className="p-4 rounded-[4px] border border-[#d6e2f0] space-y-3">
                <div className="font-semibold text-[#003399]">Window Color & Taskbar</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1 block">
                    <span className="text-[#475569] block">System Theme</span>
                    <select
                      value={settings.theme}
                      onChange={(e) => updateSetting("theme", e.target.value as "light" | "dark")}
                      className="w-full h-[25px] px-2 rounded-[2px] border border-[#89a4c7]"
                    >
                      <option value="dark">Dark Mode</option>
                      <option value="light">Light Mode</option>
                    </select>
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-[#475569] block">Taskbar Location</span>
                    <select
                      value={settings.taskbarLocation || "bottom"}
                      onChange={(e) =>
                        updateSetting(
                          "taskbarLocation",
                          e.target.value as "bottom" | "top" | "left" | "right",
                        )
                      }
                      className="w-full h-[25px] px-2 rounded-[2px] border border-[#89a4c7]"
                    >
                      <option value="bottom">Bottom</option>
                      <option value="top">Top</option>
                      <option value="left">Left</option>
                      <option value="right">Right</option>
                    </select>
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-[#475569] block">Taskbar Alignment</span>
                    <select
                      value={settings.taskbarAlignment || "center"}
                      onChange={(e) =>
                        updateSetting("taskbarAlignment", e.target.value as "center" | "left")
                      }
                      className="w-full h-[25px] px-2 rounded-[2px] border border-[#89a4c7]"
                    >
                      <option value="center">Center</option>
                      <option value="left">Left</option>
                    </select>
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-[#475569] block">Desktop Shell Mode</span>
                    <select
                      value={settings.windowsMode ? "os" : "app"}
                      onChange={(e) => updateSetting("windowsMode", e.target.value === "os")}
                      className="w-full h-[25px] px-2 rounded-[2px] border border-[#89a4c7]"
                    >
                      <option value="os">SodiumOS Desktop Mode</option>
                      <option value="app">Sparkle App Experience</option>
                    </select>
                  </label>
                </div>

                <div className="pt-2 space-y-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.spatialGlass)}
                      onChange={(e) => updateSetting("spatialGlass", e.target.checked)}
                    />
                    <span>Enable Aero / Spatial Glass transparency</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.startScreen)}
                      onChange={(e) => updateSetting("startScreen", e.target.checked)}
                    />
                    <span>Use full-screen Start Screen when pressing Start</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.floatBar)}
                      onChange={(e) => updateSetting("floatBar", e.target.checked)}
                    />
                    <span>Floating taskbar style (FloatBar)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.splitTaskbar)}
                      onChange={(e) => updateSetting("splitTaskbar", e.target.checked)}
                    />
                    <span>Split taskbar (Weather | App icons | Tray icons)</span>
                  </label>
                </div>
              </div>
            </div>
          ) : currentCategory === "clock-region" ? (
            <div className="max-w-3xl space-y-5 text-[12.5px]">
              <div className="flex items-center gap-3 border-b border-[#dbe5f1] pb-3">
                <AeroClockRegionIcon className="w-11 h-11 shrink-0" />
                <div>
                  <h1 className="text-[18px] text-[#006e12]">Clock, Language, and Region</h1>
                  <p className="text-[#526278]">
                    Live clock, typography scaling, and media format preferences
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-[4px] border border-[#c6d6ea] bg-[#f7faff] space-y-1">
                <div className="text-[11px] text-[#526278]">Current System Time</div>
                <div className="text-[20px] font-semibold text-[#003399] tabular-nums">
                  {liveTime.toLocaleTimeString()}
                </div>
                <div className="text-[#334155]">
                  {liveTime.toLocaleDateString(undefined, {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </div>
              </div>

              <div className="p-4 rounded-[4px] border border-[#d6e2f0] grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 block">
                  <span className="text-[#475569] block">Text & Font Scale</span>
                  <select
                    value={settings.fontScale}
                    onChange={(e) => updateSetting("fontScale", Number(e.target.value))}
                    className="w-full h-[25px] px-2 rounded-[2px] border border-[#89a4c7]"
                  >
                    {FONT_SCALE_CONFIG.map((cfg, idx) => (
                      <option key={cfg.label} value={idx}>
                        {cfg.label} ({cfg.value}%)
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 block">
                  <span className="text-[#475569] block">Stream Aspect Ratio</span>
                  <select
                    value={settings.streamAspectRatio}
                    onChange={(e) =>
                      updateSetting("streamAspectRatio", e.target.value as "16:9" | "4:3")
                    }
                    className="w-full h-[25px] px-2 rounded-[2px] border border-[#89a4c7]"
                  >
                    <option value="16:9">16:9 Widescreen</option>
                    <option value="4:3">4:3 Classic</option>
                  </select>
                </label>
              </div>
            </div>
          ) : (
            /* Ease of Access */
            <div className="max-w-3xl space-y-5 text-[12.5px]">
              <div className="flex items-center gap-3 border-b border-[#dbe5f1] pb-3">
                <AeroEaseAccessIcon className="w-11 h-11 shrink-0" />
                <div>
                  <h1 className="text-[18px] text-[#006e12]">Ease of Access Center</h1>
                  <p className="text-[#526278]">
                    Optimize display scaling, animations, and on-screen Touch Keyboard
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-[4px] border border-[#d6e2f0] space-y-3">
                <label className="space-y-1 block max-w-xs">
                  <span className="text-[#475569] block">Desktop UI Scale</span>
                  <select
                    value={settings.windowsUiScale || "default"}
                    onChange={(e) =>
                      updateSetting(
                        "windowsUiScale",
                        e.target.value as "small" | "default" | "large",
                      )
                    }
                    className="w-full h-[25px] px-2 rounded-[2px] border border-[#89a4c7]"
                  >
                    <option value="small">Small (85%)</option>
                    <option value="default">Default (100%)</option>
                    <option value="large">Large (115%)</option>
                  </select>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(settings.reduceAllMotion)}
                    onChange={(e) => updateSetting("reduceAllMotion", e.target.checked)}
                  />
                  <span>Turn off unnecessary animations (Reduce motion)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(settings.nativeKeyboard)}
                    onChange={(e) => updateSetting("nativeKeyboard", e.target.checked)}
                  />
                  <span>Use the built-in On-Screen Touch Keyboard</span>
                </label>

                {onRestartOobe && (
                  <div className="pt-2 border-t border-[#e5edf7]">
                    <AeroButton onClick={onRestartOobe}>
                      Launch First-Time Setup Wizard (OOBE)
                    </AeroButton>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
