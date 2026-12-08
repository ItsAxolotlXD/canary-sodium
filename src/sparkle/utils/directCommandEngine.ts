import { findViveFeatureById, getViveFeatures } from "./viveFeatures";
import type { SystemSettings } from "../hooks/useSettings";
import { showAppToast } from "./toast";

export const START_OOBE_EVENT = "sodium:start-oobe";

export interface DirectCommandLine {
  text: string;
  tone?: "default" | "muted" | "success" | "error" | "accent";
  prefillCommand?: string;
}

export interface DirectCommandEntry {
  id: string;
  command?: string;
  lines: DirectCommandLine[];
}

export interface DirectCommandSuggestion {
  syntax: string;
  insertText: string;
  description: string;
}

export type LegacyLaunchTarget =
  | { kind: "route"; route: string; label: string }
  | { kind: "external"; url: string; label: string };

export const DIRECT_COMMAND_SUGGESTIONS: DirectCommandSuggestion[] = [
  { syntax: "/help", insertText: "/help", description: "Get help of all commands available" },
  {
    syntax: "/task-run element.exe",
    insertText: "/task-run element.exe",
    description: "Start or restore Sodium Desktop Shell (element.exe)",
  },
  {
    syntax: "/task-run <target>",
    insertText: "/task-run ",
    description: "Launch a system process or app by executable or route",
  },
  {
    syntax: "/ui /si /small|default|large",
    insertText: "/ui /si /",
    description: "Modifies the UI scale of SodiumOS Mode",
  },
  { syntax: "/theme /light|dark", insertText: "/theme /", description: "Change the overall theme" },
  {
    syntax: "/search /appearance /box|button",
    insertText: "/search /appearance /",
    description: "Change the search style on taskbar",
  },
  {
    syntax: "/taskbar /si /small|default|large",
    insertText: "/taskbar /si /",
    description: "Modifies the taskbar scale",
  },
  {
    syntax: "/taskbar /alignment /center|left",
    insertText: "/taskbar /alignment /",
    description: "Adjust taskbar alignment",
  },
  {
    syntax: "/taskbar /location /bottom|top|left|right",
    insertText: "/taskbar /location /",
    description: "Change taskbar screen location",
  },
  {
    syntax: "/taskbar /split /on|off",
    insertText: "/taskbar /split /",
    description: "Split floating taskbar into Weather, App icons, and Tray islands",
  },
  {
    syntax: "/vivetool /list",
    insertText: "/vivetool /list",
    description: "Shows list of available Vive features",
  },
  {
    syntax: "/vivetool /enable /id:<ID>",
    insertText: "/vivetool /enable /id:",
    description: "Force enable a Vive feature by 8-digit ID",
  },
  {
    syntax: "/vivetool /disable /id:<ID>",
    insertText: "/vivetool /disable /id:",
    description: "Force disable a Vive feature by 8-digit ID",
  },
  { syntax: "/sodver", insertText: "/sodver", description: "Open About Sodium window" },
  {
    syntax: "/files-new",
    insertText: "/files-new",
    description: "Open Flow cloud explorer",
  },
  {
    syntax: "/store",
    insertText: "/store",
    description: "Open Sodium Store",
  },
  {
    syntax: "/task-manager",
    insertText: "/task-manager",
    description: "Open Task Manager",
  },
  {
    syntax: "/text-detector",
    insertText: "/text-detector",
    description: "Launch Screensight floating toolbar",
  },
  {
    syntax: "/direct-command",
    insertText: "/direct-command",
    description: "Open Direct Command WinUI 3 app",
  },
  {
    syntax: "/launch-legacy photos",
    insertText: "/launch-legacy photos",
    description: "Launch Photos (Legacy)",
  },
  {
    syntax: "/launch-legacy settings",
    insertText: "/launch-legacy settings",
    description: "Launch Settings (Legacy)",
  },
  {
    syntax: "/launch-legacy settings-2",
    insertText: "/launch-legacy settings-2",
    description: "Launch Settings (Legacy)",
  },
  {
    syntax: "/launch-legacy spotlight",
    insertText: "/launch-legacy spotlight",
    description: "Launch Advanced Search Features",
  },
  {
    syntax: "/launch-legacy discord",
    insertText: "/launch-legacy discord",
    description: "Launch Discord community",
  },
  {
    syntax: "/legacy-launch app-experience",
    insertText: "/legacy-launch app-experience",
    description: "Launch classic Sparkle App experience",
  },
  {
    syntax: "/legacy-launch sodium-os",
    insertText: "/legacy-launch sodium-os",
    description: "Switch back to SodiumOS Desktop Mode",
  },
  {
    syntax: "/task-run regedit",
    insertText: "/task-run regedit",
    description: "Open Registry Editor",
  },
  {
    syntax: "/task-run secpol",
    insertText: "/task-run secpol",
    description: "Open Local Security Policy",
  },
  {
    syntax: "/task-run cleanmgr",
    insertText: "/task-run cleanmgr",
    description: "Open Cleanup and Recover Drives",
  },
  {
    syntax: "/task-run control",
    insertText: "/task-run control",
    description: "Open Classic Aero Control Panel",
  },
  {
    syntax: "/task-run element-browser",
    insertText: "/task-run element-browser",
    description: "Launch Element Internet Browser",
  },
  {
    syntax: "/launch-win32 <app-name>",
    insertText: "/launch-win32 ",
    description:
      "Launch a Win32 classic app (calculator, slateboard, direct-command, watch, feedback, sodver, cleanup, win32)",
  },
  {
    syntax: "/launch-win32 slateboard",
    insertText: "/launch-win32 slateboard",
    description: "Launch Slateboard (Win32 classic Notepad)",
  },
  {
    syntax: "/launch-win32 direct-command",
    insertText: "/launch-win32 direct-command",
    description: "Launch Direct Command (Win32 Console)",
  },
  {
    syntax: "/launch-win32 watch",
    insertText: "/launch-win32 watch",
    description: "Launch Watch (Win32 TV Tuner)",
  },
  {
    syntax: "/launch-win32 feedback",
    insertText: "/launch-win32 feedback",
    description: "Launch Feedback (Win32 Property Sheet)",
  },
  {
    syntax: "/win32",
    insertText: "/win32",
    description: "Open Win32 Design Library",
  },
  {
    syntax: "/start-oobe /win8|win11",
    insertText: "/start-oobe /",
    description:
      "Launch Out-of-Box Experience (OOBE) in Windows 8 Metro or Windows 11 Fluent style",
  },
];

export type LegacyLaunchTargetWithExperience =
  LegacyLaunchTarget | { kind: "experience"; mode: "app" | "os"; label: string };

export const resolveLegacyLaunchTarget = (rawTarget: string): LegacyLaunchTarget | null => {
  const normalized = rawTarget.trim().toLowerCase().replace(/^\/+/, "");
  if (!normalized) return null;
  if (
    normalized === "photos" ||
    normalized === "photos-legacy" ||
    normalized === "photos (legacy)" ||
    normalized === "gallery"
  ) {
    return { kind: "route", route: "/gallery", label: "Photos (Legacy)" };
  }
  if (
    normalized === "settings-1" ||
    normalized === "settings" ||
    normalized === "settings-legacy" ||
    normalized === "settings (legacy)" ||
    normalized === "settings-legacy-1" ||
    normalized === "settings (legacy 1)" ||
    normalized === "settings-2" ||
    normalized === "seitings-2" ||
    normalized === "settings-legacy-2" ||
    normalized === "settings (legacy 2)" ||
    normalized === "pc-settings" ||
    normalized === "pcsettings"
  ) {
    return { kind: "route", route: "/pc-settings", label: "Settings (Legacy)" };
  }
  if (
    normalized === "spotlight" ||
    normalized === "spotlight-search" ||
    normalized === "spotlight search" ||
    normalized === "advanced-search" ||
    normalized === "advanced search" ||
    normalized === "advanced search features" ||
    normalized === "search"
  ) {
    return { kind: "route", route: "/search", label: "Advanced Search Features" };
  }
  if (normalized === "discord") {
    return {
      kind: "external",
      url: "https://discord.gg/wcdjaDDayK",
      label: "Discord",
    };
  }
  return null;
};

export const resolveLegacyCommandTarget = (
  rawTarget: string,
): LegacyLaunchTargetWithExperience | null => {
  const normalized = rawTarget.trim().toLowerCase().replace(/^\/+/, "");
  if (
    normalized === "app-experience" ||
    normalized === "app experience" ||
    normalized === "appexperience" ||
    normalized === "sparkle" ||
    normalized === "sparkle-app"
  ) {
    return { kind: "experience", mode: "app", label: "App experience (Sparkle Classic)" };
  }
  if (
    normalized === "sodium-os" ||
    normalized === "sodiumos" ||
    normalized === "windows-mode" ||
    normalized === "desktop"
  ) {
    return { kind: "experience", mode: "os", label: "SodiumOS Desktop Mode" };
  }
  return resolveLegacyLaunchTarget(rawTarget);
};

export interface Win32LaunchTarget {
  route: string;
  label: string;
  key: string;
}

const WIN32_LAUNCH_TARGETS: ReadonlyArray<{
  route: string;
  label: string;
  key: string;
  aliases: string[];
}> = [
  {
    route: "/win32",
    label: "Win32",
    key: "win32",
    aliases: ["win32", "win32-library", "win32lib", "library", "design-library", "elements"],
  },
  {
    route: "/calculator-win32",
    label: "Calculator (Win32)",
    key: "calculator",
    aliases: ["calc", "calc.exe", "calculator", "calc-win32", "calculator-win32", "calc32"],
  },
  {
    route: "/sodver-win32",
    label: "About Sodium (Win32)",
    key: "sodver",
    aliases: ["sodver", "winver", "winver.exe", "about", "about-sodium", "sodver-win32"],
  },
  {
    route: "/cleanup-recovery-win32",
    label: "Cleanup and Recover Drives (Win32)",
    key: "cleanup-recovery",
    aliases: [
      "cleanup",
      "cleanmgr",
      "cleanmgr.exe",
      "recovery",
      "cleanup-recovery",
      "cleanup-recovery-win32",
      "cleanmgr-win32",
      "cleanmgr32",
    ],
  },
  {
    route: "/notepad-win32",
    label: "Slateboard (Win32)",
    key: "slateboard",
    aliases: [
      "slateboard",
      "stateboard",
      "notepad",
      "notepad.exe",
      "slateboard-win32",
      "stateboard-win32",
      "notepad-win32",
      "notepad32",
    ],
  },
  {
    route: "/direct-command-win32",
    label: "Direct Command (Win32)",
    key: "direct-command",
    aliases: [
      "direct-command",
      "directcommand",
      "cmd",
      "cmd.exe",
      "console",
      "terminal",
      "direct-command-win32",
      "cmd-win32",
      "cmd32",
    ],
  },
  {
    route: "/live-tv-win32",
    label: "Watch (Win32)",
    key: "watch",
    aliases: ["watch", "live-tv", "livetv", "tv", "wmplayer", "watch-win32", "live-tv-win32"],
  },
  {
    route: "/feedback-win32",
    label: "Feedback (Win32)",
    key: "feedback",
    aliases: ["feedback", "feedback-hub", "feedbackhub", "feedback-win32"],
  },
];

export const resolveWin32LaunchTarget = (rawTarget: string): Win32LaunchTarget | null => {
  const normalized = rawTarget.trim().toLowerCase().replace(/^\/+/, "").replace(/\s+/g, "-");
  if (!normalized) return null;
  for (const item of WIN32_LAUNCH_TARGETS) {
    if (item.aliases.includes(normalized)) {
      return { route: item.route, label: item.label, key: item.key };
    }
  }
  return null;
};

const TASK_RUN_ALIASES: Record<string, { route: string; label: string }> = {
  "files-new": { route: "/files-new", label: "Flow" },
  "files-new.exe": { route: "/files-new", label: "Flow" },
  flow: { route: "/files-new", label: "Flow" },
  explorer: { route: "/file-explorer", label: "Flow Explorer" },
  "explorer.exe": { route: "/file-explorer", label: "Flow Explorer" },
  "file-explorer": { route: "/file-explorer", label: "Flow Explorer" },
  "flow-explorer": { route: "/file-explorer", label: "Flow Explorer" },
  taskmgr: { route: "/task-manager", label: "Task Manager" },
  "taskmgr.exe": { route: "/task-manager", label: "Task Manager" },
  "task-manager": { route: "/task-manager", label: "Task Manager" },
  notepad: { route: "/notepad", label: "Stateboard" },
  "notepad.exe": { route: "/notepad", label: "Stateboard" },
  stateboard: { route: "/notepad", label: "Stateboard" },
  calc: { route: "/calculator", label: "Calculator" },
  "calc.exe": { route: "/calculator", label: "Calculator" },
  calculator: { route: "/calculator", label: "Calculator" },
  "calc-win32": { route: "/calculator-win32", label: "Calculator (Win32)" },
  calc32: { route: "/calculator-win32", label: "Calculator (Win32)" },
  "calc32.exe": { route: "/calculator-win32", label: "Calculator (Win32)" },
  "ms-settings:": { route: "/project-odion", label: "Project Odion" },
  "project-odion": { route: "/project-odion", label: "Project Odion" },
  store: { route: "/store", label: "Sodium Store" },
  "sodium-store": { route: "/store", label: "Sodium Store" },
  "ms-windows-store:": { route: "/store", label: "Sodium Store" },
  photos: { route: "/photos", label: "Photos" },
  weather: { route: "/weather", label: "Weather" },
  clock: { route: "/clock", label: "Clock" },
  camera: { route: "/camera", label: "Camera" },
  notes: { route: "/notes", label: "Notes" },
  "html-writer": { route: "/html-writer", label: "HTML Writer" },
  "direct-command": { route: "/direct-command", label: "Direct Command" },
  cmd: { route: "/direct-command", label: "Direct Command" },
  "cmd.exe": { route: "/direct-command", label: "Direct Command" },
  "element-browser": { route: "/element", label: "Element" },
  browser: { route: "/element", label: "Element" },
  "msedge.exe": { route: "/element", label: "Element" },
  cleanmgr: { route: "/cleanup-recovery", label: "Cleanup and Recover Drives" },
  "cleanmgr.exe": { route: "/cleanup-recovery", label: "Cleanup and Recover Drives" },
  recovery: { route: "/cleanup-recovery", label: "Cleanup and Recover Drives" },
  "recoverydrive.exe": { route: "/cleanup-recovery", label: "Cleanup and Recover Drives" },
  "cleanmgr-win32": {
    route: "/cleanup-recovery-win32",
    label: "Cleanup and Recover Drives (Win32)",
  },
  cleanmgr32: {
    route: "/cleanup-recovery-win32",
    label: "Cleanup and Recover Drives (Win32)",
  },
  winver: { route: "/sodver-win32", label: "About Sodium (Win32)" },
  "winver.exe": { route: "/sodver-win32", label: "About Sodium (Win32)" },
  "sodver-win32": { route: "/sodver-win32", label: "About Sodium (Win32)" },
  regedit: { route: "/registry-editor", label: "Registry Editor" },
  "regedit.exe": { route: "/registry-editor", label: "Registry Editor" },
  secpol: { route: "/local-security-policy", label: "Local Security Policy" },
  "secpol.msc": { route: "/local-security-policy", label: "Local Security Policy" },
  control: { route: "/control-panel", label: "Control Panel" },
  "control.exe": { route: "/control-panel", label: "Control Panel" },
  "control-panel": { route: "/control-panel", label: "Control Panel" },
  win32: { route: "/win32", label: "Win32" },
  "win32-library": { route: "/win32", label: "Win32" },
  slateboard: { route: "/notepad-win32", label: "Slateboard (Win32)" },
  "slateboard-win32": { route: "/notepad-win32", label: "Slateboard (Win32)" },
  "notepad-win32": { route: "/notepad-win32", label: "Slateboard (Win32)" },
  notepad32: { route: "/notepad-win32", label: "Slateboard (Win32)" },
  "direct-command-win32": { route: "/direct-command-win32", label: "Direct Command (Win32)" },
  cmd32: { route: "/direct-command-win32", label: "Direct Command (Win32)" },
  "watch-win32": { route: "/live-tv-win32", label: "Watch (Win32)" },
  "live-tv-win32": { route: "/live-tv-win32", label: "Watch (Win32)" },
  "feedback-win32": { route: "/feedback-win32", label: "Feedback (Win32)" },
};

export interface DirectCommandExecContext {
  settings: SystemSettings;
  updateSetting: <K extends keyof SystemSettings>(key: K, value: SystemSettings[K]) => void;
  onLaunchRoute?: (route: string) => void;
  onCloseAfterLaunch?: () => void;
}

export interface DirectCommandExecResult {
  clear?: boolean;
  lines: DirectCommandLine[];
}

export function executeDirectCommand(
  rawCommand: string,
  ctx: DirectCommandExecContext,
): DirectCommandExecResult {
  const { settings, updateSetting, onLaunchRoute, onCloseAfterLaunch } = ctx;
  const trimmed = rawCommand.trim();
  const normalized = trimmed.replace(/\s+/g, " ");
  const tokens = normalized.split(" ");
  const lowerTokens = tokens.map((t) => t.toLowerCase());
  const cmd = lowerTokens[0];

  const dispatchRoute = (route: string) => {
    if (onLaunchRoute) {
      onLaunchRoute(route);
    } else {
      window.dispatchEvent(new CustomEvent("vplay:launch-legacy-route", { detail: { route } }));
    }
  };

  // Clear screen aliases
  if (cmd === "cls" || cmd === "/clear" || cmd === "clear") {
    return { clear: true, lines: [] };
  }

  // /help
  if (cmd === "/help" || cmd === "help" || cmd === "/?") {
    return {
      lines: [
        { text: "Available Sodium Direct Commands:", tone: "accent" },
        {
          text: "  /help                                  Get help of all commands available",
          prefillCommand: "/help",
        },
        {
          text: "  /task-run element.exe                  Start or restore Sodium Desktop Shell",
          prefillCommand: "/task-run element.exe",
        },
        {
          text: "  /task-run <app>                        Run an app or process (taskmgr, notepad, calc...)",
          prefillCommand: "/task-run ",
        },
        {
          text: "  /ui /si /small|default|large           Modifies UI scale of SodiumOS Mode",
          prefillCommand: "/ui /si /",
        },
        {
          text: "  /theme /light|dark                     Change the overall theme",
          prefillCommand: "/theme /",
        },
        {
          text: "  /search /appearance /box|button        Change taskbar search style",
          prefillCommand: "/search /appearance /",
        },
        {
          text: "  /taskbar /si /small|default|large      Modifies the taskbar scale",
          prefillCommand: "/taskbar /si /",
        },
        {
          text: "  /taskbar /alignment /center|left       Adjust taskbar alignment",
          prefillCommand: "/taskbar /alignment /",
        },
        {
          text: "  /taskbar /location /bottom|top|left|right Change taskbar location",
          prefillCommand: "/taskbar /location /",
        },
        {
          text: "  /taskbar /split /on|off                Split floating taskbar into separate islands",
          prefillCommand: "/taskbar /split /",
        },
        {
          text: "  /vivetool /enable|disable /id:<ID>     Force enable or disable Vive features",
          prefillCommand: "/vivetool /enable /id:",
        },
        {
          text: "  /vivetool /list                        Shows list of available Vive features",
          prefillCommand: "/vivetool /list",
        },
        {
          text: "  /legacy-launch <app|app-experience>    Launch Legacy apps or classic App experience",
          prefillCommand: "/legacy-launch app-experience",
        },
        {
          text: "  sodver                                 Open About Sodium window",
          prefillCommand: "sodver",
        },
        {
          text: "  /files-new                             Open Flow",
          prefillCommand: "/files-new",
        },
        {
          text: "  /store                                 Open Sodium Store",
          prefillCommand: "/store",
        },
        {
          text: "  taskmgr                                Open Task Manager",
          prefillCommand: "taskmgr",
        },
        {
          text: "  /text-detector                         Launch Screensight floating toolbar",
          prefillCommand: "/text-detector",
        },
        {
          text: "  /direct-command                        Open Direct Command WinUI 3 app",
          prefillCommand: "/direct-command",
        },
        {
          text: "  /launch-win32 <app-name>               Launch a Win32 classic app (calc, slateboard, cmd, watch, feedback, sodver, cleanup, win32)",
          prefillCommand: "/launch-win32 ",
        },
        {
          text: "  /win32                                 Open Win32 Design Library",
          prefillCommand: "/win32",
        },
        {
          text: "  /start-oobe /win8|win11                Launch OOBE in Metro (win8) or Fluent (win11) style",
          prefillCommand: "/start-oobe /",
        },
        { text: "  cls                                    Clear command output", tone: "muted" },
      ],
    };
  }

  // /task-run <target>
  if (cmd === "/task-run" || cmd === "task-run") {
    const rawTarget = tokens.slice(1).join(" ").trim();
    const targetLower = rawTarget.toLowerCase();
    if (!targetLower) {
      return {
        lines: [
          { text: "Error: Missing executable or target name.", tone: "error" },
          {
            text: "Usage: /task-run element.exe  |  /task-run taskmgr  |  /task-run notepad",
            tone: "muted",
            prefillCommand: "/task-run element.exe",
          },
        ],
      };
    }

    if (
      targetLower === "element.exe" ||
      targetLower === "element" ||
      targetLower === "shell" ||
      (targetLower === "explorer.exe" && rawTarget.toLowerCase() === "element.exe")
    ) {
      updateSetting("windowsMode", true);
      window.dispatchEvent(new CustomEvent("sodium:restore-element-shell"));
      showAppToast("element.exe started — Sodium Desktop Shell restored", {
        appName: "Direct Command",
      });
      return {
        lines: [
          { text: "Starting Sodium Desktop Shell (element.exe)...", tone: "accent" },
          { text: "element.exe (PID 1024) initialized and running.", tone: "success" },
        ],
      };
    }

    if (
      targetLower === "text-detector" ||
      targetLower === "textdetector" ||
      targetLower === "screensight"
    ) {
      window.dispatchEvent(new CustomEvent("sodium:open-text-detector"));
      onCloseAfterLaunch?.();
      return {
        lines: [{ text: "Started Screensight host.", tone: "success" }],
      };
    }

    if (targetLower === "sodver") {
      window.dispatchEvent(new CustomEvent("vplay:open-sodver"));
      onCloseAfterLaunch?.();
      return {
        lines: [{ text: "Started About Sodium (sodver).", tone: "success" }],
      };
    }

    const mapped = TASK_RUN_ALIASES[targetLower];
    if (mapped) {
      dispatchRoute(mapped.route);
      showAppToast(`Started ${mapped.label}`, { appName: "Direct Command" });
      onCloseAfterLaunch?.();
      return {
        lines: [{ text: `Started ${mapped.label} (${mapped.route}).`, tone: "success" }],
      };
    }

    if (targetLower.startsWith("/")) {
      dispatchRoute(targetLower);
      onCloseAfterLaunch?.();
      return {
        lines: [{ text: `Navigated to route ${targetLower}.`, tone: "success" }],
      };
    }

    return {
      lines: [
        {
          text: `Cannot find '${rawTarget}'. Make sure the name is typed correctly.`,
          tone: "error",
        },
        {
          text: "Try: /task-run element.exe, /task-run taskmgr, /task-run files-new, /task-run notepad",
          tone: "muted",
          prefillCommand: "/task-run element.exe",
        },
      ],
    };
  }

  // /legacy-launch or /launch-legacy <photos|settings-1|settings-2|spotlight|discord|app-experience|sodium-os>
  if (cmd === "/legacy-launch" || cmd === "/launch-legacy") {
    const targetArg = tokens.slice(1).join(" ");
    const resolved = resolveLegacyCommandTarget(targetArg);
    if (!resolved) {
      return {
        lines: [
          {
            text: targetArg ? `Unknown legacy app "${targetArg}".` : "Missing legacy app target.",
            tone: "error",
          },
          {
            text: "Usage: /legacy-launch app-experience | sodium-os | photos | settings-1 | settings-2 | spotlight | discord",
            tone: "muted",
            prefillCommand: "/legacy-launch app-experience",
          },
        ],
      };
    }
    if (resolved.kind === "experience") {
      const nextWindowsMode = resolved.mode === "os";
      updateSetting("windowsMode", nextWindowsMode);
      if (!nextWindowsMode) {
        dispatchRoute("/");
      }
      showAppToast(`Switched to ${resolved.label}`, { source: "settings" });
      onCloseAfterLaunch?.();
      return {
        lines: [
          {
            text:
              resolved.mode === "app"
                ? "Switched to App experience (Sparkle Classic). Run /legacy-launch sodium-os or /task-run element.exe to return."
                : "Switched back to SodiumOS Desktop Mode.",
            tone: "success",
          },
        ],
      };
    }
    if (resolved.kind === "external") {
      window.open(resolved.url, "_blank", "noopener,noreferrer");
      showAppToast(`Launched ${resolved.label}`, { source: "settings" });
      onCloseAfterLaunch?.();
      return { lines: [{ text: `Launched ${resolved.label}.`, tone: "success" }] };
    }
    dispatchRoute(resolved.route);
    showAppToast(`Launched ${resolved.label}`, { source: "settings" });
    onCloseAfterLaunch?.();
    return {
      lines: [{ text: `Launched ${resolved.label} (${resolved.route}).`, tone: "success" }],
    };
  }

  // /launch-win32 <app-name>
  if (cmd === "/launch-win32" || cmd === "launch-win32") {
    const targetArg = tokens.slice(1).join(" ").trim();
    const resolved = resolveWin32LaunchTarget(targetArg);
    if (!resolved) {
      return {
        lines: [
          {
            text: targetArg ? `Unknown Win32 app "${targetArg}".` : "Missing Win32 app target.",
            tone: "error",
          },
          {
            text: "Available: win32, calculator, sodver, cleanup-recovery, slateboard, direct-command, watch, feedback",
            tone: "muted",
            prefillCommand: "/launch-win32 slateboard",
          },
        ],
      };
    }
    dispatchRoute(resolved.route);
    showAppToast(`Launched ${resolved.label}`, { appName: "Direct Command" });
    onCloseAfterLaunch?.();
    return {
      lines: [{ text: `Launched ${resolved.label} (${resolved.route}).`, tone: "success" }],
    };
  }

  // /win32 / win32
  if (cmd === "/win32" || cmd === "win32") {
    dispatchRoute("/win32");
    onCloseAfterLaunch?.();
    return { lines: [{ text: "Opened Win32 Design Library (/win32).", tone: "success" }] };
  }

  // sodver / /sodver (WinUI 3) & winver / /winver (Win32)
  if (cmd === "sodver" || cmd === "/sodver") {
    window.dispatchEvent(new CustomEvent("vplay:open-sodver"));
    onCloseAfterLaunch?.();
    return { lines: [{ text: "Opened About Sodium (Version vNext).", tone: "success" }] };
  }
  if (cmd === "winver" || cmd === "/winver" || cmd === "winver.exe" || cmd === "sodver-win32") {
    dispatchRoute("/sodver-win32");
    onCloseAfterLaunch?.();
    return { lines: [{ text: "Opened About Sodium (Win32).", tone: "success" }] };
  }

  // /text-detector / text-detector / screensight
  if (
    cmd === "/text-detector" ||
    cmd === "text-detector" ||
    cmd === "/screensight" ||
    cmd === "screensight"
  ) {
    window.dispatchEvent(new CustomEvent("sodium:open-text-detector"));
    onCloseAfterLaunch?.();
    return { lines: [{ text: "Launched Screensight floating toolbar.", tone: "success" }] };
  }

  // /direct-command / cmd
  if (cmd === "/direct-command" || cmd === "direct-command" || cmd === "cmd" || cmd === "/cmd") {
    dispatchRoute("/direct-command");
    onCloseAfterLaunch?.();
    return { lines: [{ text: "Opened Direct Command WinUI 3 app.", tone: "success" }] };
  }

  // /store / store
  if (cmd === "/store" || cmd === "store") {
    dispatchRoute("/store");
    onCloseAfterLaunch?.();
    return { lines: [{ text: "Opened Sodium Store.", tone: "success" }] };
  }

  // /files-new / /flow
  if (cmd === "/files-new" || cmd === "files-new" || cmd === "/flow") {
    dispatchRoute("/files-new");
    onCloseAfterLaunch?.();
    return { lines: [{ text: "Opened Flow.", tone: "success" }] };
  }

  // taskmgr / /taskmgr / /task-manager / task-manager
  if (
    cmd === "taskmgr" ||
    cmd === "/taskmgr" ||
    cmd === "/task-manager" ||
    cmd === "task-manager"
  ) {
    dispatchRoute("/task-manager");
    onCloseAfterLaunch?.();
    return { lines: [{ text: "Opened Task Manager.", tone: "success" }] };
  }

  // /ui /si /small|default|large
  if (cmd === "/ui") {
    const sub = lowerTokens[1];
    const val = lowerTokens[2];
    if (sub === "/si" && (val === "/small" || val === "/default" || val === "/large")) {
      const scale = val.slice(1) as "small" | "default" | "large";
      updateSetting("windowsUiScale", scale);
      showAppToast(`SodiumOS Mode UI scale set to ${scale}`, { source: "settings" });
      return {
        lines: [{ text: `SodiumOS Mode UI scale updated to "${scale}".`, tone: "success" }],
      };
    }
    return {
      lines: [
        { text: "Invalid syntax for /ui.", tone: "error" },
        { text: "Usage: /ui /si /small|default|large", tone: "muted" },
      ],
    };
  }

  // /theme /light|dark
  if (cmd === "/theme") {
    const val = lowerTokens[1];
    if (val === "/light" || val === "/dark") {
      const nextTheme = val.slice(1) as "light" | "dark";
      updateSetting("theme", nextTheme);
      showAppToast(`Theme switched to ${nextTheme === "light" ? "Light" : "Dark"} mode`, {
        source: "settings",
      });
      return {
        lines: [{ text: `Overall theme changed to "${nextTheme}".`, tone: "success" }],
      };
    }
    return {
      lines: [
        { text: "Invalid syntax for /theme.", tone: "error" },
        { text: "Usage: /theme /light|dark", tone: "muted" },
      ],
    };
  }

  // /search /appearance /box|button
  if (cmd === "/search") {
    const sub = lowerTokens[1];
    const val = lowerTokens[2];
    if (sub === "/appearance" && (val === "/box" || val === "/button")) {
      const style = val.slice(1) as "box" | "button";
      updateSetting("taskbarSearchStyle", style);
      showAppToast(`Taskbar search style set to ${style}`, { source: "settings" });
      return {
        lines: [{ text: `Taskbar search appearance changed to "${style}".`, tone: "success" }],
      };
    }
    return {
      lines: [
        { text: "Invalid syntax for /search.", tone: "error" },
        { text: "Usage: /search /appearance /box|button", tone: "muted" },
      ],
    };
  }

  // /taskbar
  if (cmd === "/taskbar") {
    const sub = lowerTokens[1];
    const val = lowerTokens[2];
    if (sub === "/si" && (val === "/small" || val === "/default" || val === "/large")) {
      const scale = val.slice(1) as "small" | "default" | "large";
      updateSetting("taskbarScale", scale);
      showAppToast(`Taskbar scale set to ${scale}`, { source: "settings" });
      return { lines: [{ text: `Taskbar scale updated to "${scale}".`, tone: "success" }] };
    }
    if (sub === "/alignment" && (val === "/center" || val === "/left")) {
      const alignment = val.slice(1) as "center" | "left";
      updateSetting("taskbarAlignment", alignment);
      showAppToast(`Taskbar alignment set to ${alignment}`, { source: "settings" });
      return {
        lines: [{ text: `Taskbar alignment adjusted to "${alignment}".`, tone: "success" }],
      };
    }
    if (
      sub === "/location" &&
      (val === "/bottom" || val === "/top" || val === "/left" || val === "/right")
    ) {
      const location = val.slice(1) as "bottom" | "top" | "left" | "right";
      updateSetting("taskbarLocation", location);
      showAppToast(`Taskbar location set to ${location}`, { source: "settings" });
      return {
        lines: [{ text: `Taskbar location changed to "${location}".`, tone: "success" }],
      };
    }
    if (sub === "/split" && (val === "/on" || val === "/off")) {
      const enabled = val === "/on";
      updateSetting("splitTaskbar", enabled);
      showAppToast(enabled ? "Split taskbar enabled" : "Split taskbar disabled", {
        source: "settings",
      });
      return {
        lines: [
          {
            text: `Split taskbar ${enabled ? "enabled" : "disabled"}.`,
            tone: "success",
          },
        ],
      };
    }
    return {
      lines: [
        { text: "Invalid syntax for /taskbar.", tone: "error" },
        {
          text: "Usage: /taskbar /si /small|default|large  |  /taskbar /alignment /center|left  |  /taskbar /location /bottom|top|left|right  |  /taskbar /split /on|off",
          tone: "muted",
        },
      ],
    };
  }

  // /vivetool
  if (cmd === "/vivetool") {
    const sub = lowerTokens[1];
    if (sub === "/list") {
      const features = getViveFeatures();
      return {
        lines: [
          { text: "ViVeTool v0.3.3 — Available Vive Features:", tone: "accent" },
          { text: "  ID         State      Feature Name", tone: "muted" },
          { text: "  --------   --------   ------------------------", tone: "muted" },
          ...features.map((f) => {
            const isEnabled = Boolean(settings[f.key]);
            const stateLabel = isEnabled ? "Enabled " : "Disabled";
            const nextAction = isEnabled ? "disable" : "enable";
            return {
              text: `  ${f.id}   ${stateLabel}   ${f.name}`,
              tone: (isEnabled ? "success" : "default") as DirectCommandLine["tone"],
              prefillCommand: `/vivetool /${nextAction} /id:${f.id}`,
            };
          }),
          { text: "Tip: Click any row above to prefill its toggle command.", tone: "muted" },
        ],
      };
    }

    if (sub === "/enable" || sub === "/disable") {
      const shouldEnable = sub === "/enable";
      const idArg = lowerTokens[2] || "";
      let extractedId = "";
      if (idArg.startsWith("/id:")) {
        extractedId = idArg.slice(4);
      } else if (idArg.startsWith("/id=")) {
        extractedId = idArg.slice(4);
      } else if (idArg === "/id" && lowerTokens[3]) {
        extractedId = lowerTokens[3];
      }

      if (!/^\d{8}$/.test(extractedId)) {
        return {
          lines: [
            { text: "Error: Missing or invalid 8-digit feature ID.", tone: "error" },
            {
              text: "Usage: /vivetool /enable|disable /id:<8-digit ID>  (Run /vivetool /list to view IDs)",
              tone: "muted",
              prefillCommand: "/vivetool /list",
            },
          ],
        };
      }

      const feature = findViveFeatureById(extractedId);
      if (!feature) {
        return {
          lines: [
            { text: `Error: Vive feature with ID "${extractedId}" was not found.`, tone: "error" },
            {
              text: "Run /vivetool /list to see valid 8-digit feature IDs.",
              tone: "muted",
              prefillCommand: "/vivetool /list",
            },
          ],
        };
      }

      updateSetting(feature.key as keyof SystemSettings, shouldEnable as never);
      showAppToast(
        `${shouldEnable ? "Enabled" : "Disabled"} Vive feature: ${feature.name} (${feature.id})`,
        { source: "settings" },
      );
      return {
        lines: [
          { text: "Successfully set feature configuration(s).", tone: "success" },
          {
            text: `  [${feature.id}] ${feature.name} -> ${shouldEnable ? "Enabled" : "Disabled"}`,
            tone: "default",
          },
        ],
      };
    }

    return {
      lines: [
        { text: "Invalid syntax for /vivetool.", tone: "error" },
        {
          text: "Usage: /vivetool /list  |  /vivetool /enable|disable /id:<ID number>",
          tone: "muted",
        },
      ],
    };
  }

  // /session
  if (cmd === "/session") {
    const target = (lowerTokens[1] || "").trim();
    if (target === "app-experience" || target === "app") {
      updateSetting("windowsMode", false);
      dispatchRoute("/");
      onCloseAfterLaunch?.();
      return {
        lines: [
          {
            text: "Switched session to App experience (Sparkle Classic).",
            tone: "success",
          },
        ],
      };
    }
    if (target === "sodiumos" || target === "sodium-os" || target === "os") {
      updateSetting("windowsMode", true);
      onCloseAfterLaunch?.();
      return {
        lines: [
          {
            text: "Switched session to SodiumOS Desktop Mode.",
            tone: "success",
          },
        ],
      };
    }
    return {
      lines: [
        {
          text: settings.windowsMode
            ? "Current session: SodiumOS. Run /legacy-launch app-experience to launch classic App experience."
            : "Current session: App experience (Sparkle Classic). Run /legacy-launch sodium-os to return.",
          tone: "muted",
        },
      ],
    };
  }

  // /start-oobe [/win8|win11]
  if (cmd === "/start-oobe" || cmd === "start-oobe") {
    const rawFlag = (lowerTokens[1] || "").trim();
    let style: "metro" | "fluent" | null = null;
    if (!rawFlag) {
      style = settings.metroOobe ? "metro" : "fluent";
    } else if (
      rawFlag === "/win8" ||
      rawFlag === "win8" ||
      rawFlag === "/metro" ||
      rawFlag === "metro"
    ) {
      style = "metro";
    } else if (
      rawFlag === "/win11" ||
      rawFlag === "win11" ||
      rawFlag === "/fluent" ||
      rawFlag === "fluent"
    ) {
      style = "fluent";
    }

    if (!style) {
      return {
        lines: [
          { text: `Invalid flag "${tokens[1]}" for /start-oobe.`, tone: "error" },
          {
            text: "Usage: /start-oobe /win8|win11",
            tone: "muted",
            prefillCommand: "/start-oobe /win8",
          },
        ],
      };
    }

    window.dispatchEvent(new CustomEvent(START_OOBE_EVENT, { detail: { style } }));
    const label = style === "metro" ? "Windows 8 Metro" : "Windows 11 Fluent";
    showAppToast(`Launching ${label} Out-of-Box Experience (OOBE)`, {
      appName: "Direct Command",
    });
    onCloseAfterLaunch?.();
    return {
      lines: [
        {
          text: `Starting Out-of-Box Experience (OOBE) in ${label} style...`,
          tone: "success",
        },
      ],
    };
  }

  // Unrecognized command
  return {
    lines: [
      {
        text: `'${tokens[0]}' is not recognized as an internal or external command.`,
        tone: "error",
      },
      { text: "Type /help to see all supported commands.", tone: "muted", prefillCommand: "/help" },
    ],
  };
}
