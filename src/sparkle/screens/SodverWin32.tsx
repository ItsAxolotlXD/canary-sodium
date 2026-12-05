import React, { useContext, useEffect, useState } from "react";
import { WindowTitleBarPortalContext } from "../components/WindowFrame";
import { useAuthSession } from "../services/authSession";
import { resolveAccountProfile } from "../services/odionStorage";
import { showAppToast } from "../utils/toast";
import {
  SODIUM_EDITION,
  SODIUM_FULL_VERSION_TEXT,
  SODIUM_VERSION_LINE,
} from "../constants/buildInfo";

interface SodverWin32Props {
  navigate?: (path: string, state?: unknown) => void;
  onClose?: () => void;
}

export const SodverWin32: React.FC<SodverWin32Props> = ({ navigate, onClose }) => {
  const { isInsideWindowFrame } = useContext(WindowTitleBarPortalContext);
  const session = useAuthSession();
  const [pcProfile, setPcProfile] = useState<{
    userName: string;
    userNameCustomized: boolean;
    userEmail: string;
  }>(() => {
    try {
      const raw = localStorage.getItem("sparkle_pc_settings_v1");
      if (raw) {
        const parsed = JSON.parse(raw) as {
          userName?: string;
          userNameCustomized?: boolean;
          userEmail?: string;
        };
        const userName = typeof parsed.userName === "string" ? parsed.userName : "";
        return {
          userName,
          userNameCustomized:
            typeof parsed.userNameCustomized === "boolean"
              ? parsed.userNameCustomized
              : Boolean(userName.trim() && userName.trim() !== "Sodium User"),
          userEmail: typeof parsed.userEmail === "string" ? parsed.userEmail : "",
        };
      }
    } catch {
      // ignore
    }
    return { userName: "", userNameCustomized: false, userEmail: "" };
  });

  useEffect(() => {
    const syncProfile = () => {
      try {
        const raw = localStorage.getItem("sparkle_pc_settings_v1");
        if (raw) {
          const parsed = JSON.parse(raw) as {
            userName?: string;
            userNameCustomized?: boolean;
            userEmail?: string;
          };
          const userName = typeof parsed.userName === "string" ? parsed.userName : "";
          setPcProfile({
            userName,
            userNameCustomized:
              typeof parsed.userNameCustomized === "boolean"
                ? parsed.userNameCustomized
                : Boolean(userName.trim() && userName.trim() !== "Sodium User"),
            userEmail: typeof parsed.userEmail === "string" ? parsed.userEmail : "",
          });
        }
      } catch {
        // ignore
      }
    };
    window.addEventListener("sparkle:pc-settings-updated", syncProfile);
    window.addEventListener("storage", syncProfile);
    return () => {
      window.removeEventListener("sparkle:pc-settings-updated", syncProfile);
      window.removeEventListener("storage", syncProfile);
    };
  }, []);

  const resolvedProfile = resolveAccountProfile(session, pcProfile);
  const licenseeName = resolvedProfile.displayName;
  const orgName =
    resolvedProfile.email !== "Unregistered Account"
      ? resolvedProfile.email
      : "Sodium OS Desktop Edition";

  const copyVersionSummary = () => {
    const text = `${SODIUM_FULL_VERSION_TEXT} [Win32 winver compatibility dialog]`;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    showAppToast("Copied Sodium version string", { appName: "About Sodium (Win32)" });
  };

  return (
    <div
      id="sodver-win32-dialog"
      style={{ background: "#f0f0f0", color: "#111111" }}
      className={`win32-classic-surface w-full ${
        isInsideWindowFrame
          ? "h-full"
          : "min-h-[430px] max-w-[468px] mx-auto my-6 border border-[#8e9cad] shadow-lg"
      } flex flex-col justify-between select-none overflow-hidden font-sans`}
    >
      {/* Classic Winver Header Banner */}
      <div className="bg-white px-7 pt-5 pb-4 border-b border-[#c5d4e8]">
        <div className="flex items-center gap-3.5">
          {/* Classic Windows Aero 4-pane Flag Emblem */}
          <svg
            viewBox="0 0 48 48"
            className="w-12 h-12 shrink-0 drop-shadow-[0_2px_4px_rgba(0,0,0,0.18)]"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="win32VerRed" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ff7a52" />
                <stop offset="100%" stopColor="#d93214" />
              </linearGradient>
              <linearGradient id="win32VerGreen" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#a7e645" />
                <stop offset="100%" stopColor="#4f9e18" />
              </linearGradient>
              <linearGradient id="win32VerBlue" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#5ec3ff" />
                <stop offset="100%" stopColor="#166cc9" />
              </linearGradient>
              <linearGradient id="win32VerYellow" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ffe15c" />
                <stop offset="100%" stopColor="#eba205" />
              </linearGradient>
            </defs>
            <path
              d="M5 10 C11 7, 17 8, 22 11 L22 23 C17 20, 11 20, 5 22 Z"
              fill="url(#win32VerRed)"
            />
            <path
              d="M25 11 C31 14, 37 14, 43 11 L43 23 C37 26, 31 26, 25 23 Z"
              fill="url(#win32VerGreen)"
            />
            <path
              d="M5 25 C11 23, 17 23, 22 26 L22 38 C17 35, 11 35, 5 37 Z"
              fill="url(#win32VerBlue)"
            />
            <path
              d="M25 26 C31 29, 37 29, 43 26 L43 38 C37 41, 31 41, 25 38 Z"
              fill="url(#win32VerYellow)"
            />
          </svg>
          <div>
            <div className="text-[24px] font-semibold tracking-tight leading-none text-[#005a9e]">
              Sodium <span className="font-light text-[#1b6ec2]">27</span>
            </div>
            <div className="text-[11px] text-[#5c6b7c] mt-1">
              vNext · Win32 Classic Compatibility Dialog
            </div>
          </div>
        </div>
      </div>

      {/* Classic Etched 2px Divider */}
      <div className="h-[2px] w-full shrink-0">
        <div className="h-[1px] bg-[#a0a0a0]" />
        <div className="h-[1px] bg-white" />
      </div>

      {/* Main Body Text (Classic winver.exe layout) */}
      <div className="flex-1 overflow-y-auto px-7 py-4 text-[12px] leading-[1.45] text-[#111111] space-y-3">
        <div>
          <p className="font-semibold">{SODIUM_EDITION}</p>
          <p>{SODIUM_VERSION_LINE}</p>
          <p className="mt-1">© 2026 Sodium Project Contributors. All rights reserved.</p>
        </div>

        <p className="text-[#222222]">
          The Sodium 27 operating system and its user interface are protected by trademark and other
          pending or existing intellectual property rights in the United States and other countries.
        </p>

        <div className="pt-1">
          <p>
            This product is licensed under the{" "}
            <span className="text-[#0066cc]">Sodium Software License Terms</span> to:
          </p>
          <div className="pl-5 pt-1.5 space-y-0.5 text-[#111111]">
            <div className="font-medium">{licenseeName}</div>
            <div className="text-[#444444]">{orgName}</div>
          </div>
        </div>
      </div>

      {/* Classic Win32 Dialog Button Footer */}
      <div
        style={{ background: "#f0f0f0", borderTop: "1px solid #d6d6d6" }}
        className="px-5 py-3 flex items-center justify-between gap-2 shrink-0"
      >
        <div className="flex items-center gap-3 text-[11.5px]">
          <button
            type="button"
            onClick={copyVersionSummary}
            className="text-[#0066cc] hover:underline cursor-pointer"
          >
            Copy version info
          </button>
          {navigate && (
            <button
              type="button"
              onClick={() => navigate("/sodver")}
              className="text-[#0066cc] hover:underline cursor-pointer"
            >
              Open WinUI About
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            if (onClose) onClose();
            else if (navigate) navigate("/");
          }}
          style={{
            background:
              "linear-gradient(180deg, #f3f7fd 0%, #e4ecf7 48%, #d4e0f0 52%, #e9f0fa 100%)",
            border: "1px solid #3c7fb1",
            boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.8)",
          }}
          className="min-w-[78px] h-[24px] px-4 rounded-[2px] text-[12px] text-[#111111] cursor-pointer hover:brightness-105 relative focus:outline-none"
        >
          <span className="px-1 border border-dotted border-black/35 rounded-[1px]">OK</span>
        </button>
      </div>
    </div>
  );
};
