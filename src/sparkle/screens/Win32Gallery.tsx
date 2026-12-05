import React, { useMemo, useState } from "react";
import { Win32Button, Win32GroupBox } from "../components/Win32Primitives";
import { SODIUM_BUILD, SODIUM_VERSION_LINE } from "../constants/buildInfo";
import { showAppToast } from "../utils/toast";

interface Win32GalleryProps {
  navigate?: (route: string, state?: unknown) => void;
}

type Win32LibrarySection = "principles" | "controls" | "lists-trees" | "dialogs" | "apps";

interface SavedWin32Preset {
  id: string;
  name: string;
  controlClass: string;
  windowStyleFlags: string;
  notes: string;
  createdAt: number;
}

const PRESETS_STORAGE_KEY = "sodium_win32_element_library_v1";

const DEFAULT_PRESETS: SavedWin32Preset[] = [
  {
    id: "preset-white-frame",
    name: "Standard White-Titlebar Window",
    controlClass: "HWND / WS_OVERLAPPEDWINDOW",
    windowStyleFlags: "WS_CAPTION | WS_SYSMENU | WS_THICKFRAME | TITLEBAR_SOLID_WHITE",
    notes:
      "1px crisp desktop border, sharp 0px corners, solid #FFFFFF title bar, opaque #F0F0F0 body.",
    createdAt: 1740000000000,
  },
  {
    id: "preset-aero-button",
    name: "Classic PushButton (Vista/7)",
    controlClass: "BUTTON (BS_PUSHBUTTON)",
    windowStyleFlags: "WS_CHILD | WS_VISIBLE | WS_TABSTOP",
    notes:
      "2px radius, #707070 outer border (#3C7FB1 default action), dual-stop vertical gradient.",
    createdAt: 1740000001000,
  },
  {
    id: "preset-listview-details",
    name: "Details ListView with Etched Header",
    controlClass: "SysListView32 (LVS_REPORT)",
    windowStyleFlags: "WS_CHILD | WS_BORDER | LVS_SINGLESEL | LVS_SHOWSELALWAYS",
    notes:
      "White #FFFFFF viewport, flat column headers with right dividers, #CCE8FF selection row.",
    createdAt: 1740000002000,
  },
];

const WIN32_APPS_CATALOG = [
  {
    id: "win32",
    name: "Win32 Design Library",
    exe: "win32lib.exe",
    route: "/win32",
    description:
      "Design principles, classic GDI/Common Controls showcase, and saved element presets.",
  },
  {
    id: "calculator",
    name: "Calculator (Win32)",
    exe: "calc.exe",
    route: "/calculator-win32",
    description:
      "Classic NT 6.1 beveled LCD calculator with Standard, Scientific, Programmer, and Date modes.",
  },
  {
    id: "sodver",
    name: "About Sodium (Win32)",
    exe: "winver.exe",
    route: "/sodver-win32",
    description:
      "Traditional winver.exe system dialog with etched dividers and Sodium vNext licensing.",
  },
  {
    id: "cleanup",
    name: "Cleanup & Recovery (Win32)",
    exe: "cleanmgr.exe",
    route: "/cleanup-recovery-win32",
    description: "Classic Disk Cleanup property sheet & Create a Recovery Drive wizard.",
  },
  {
    id: "slateboard",
    name: "Slateboard (Win32)",
    exe: "notepad.exe",
    route: "/notepad-win32",
    description:
      "Classic Win32 plain-text editor with File/Edit/Format/View/Help menus and CRLF status bar.",
  },
  {
    id: "direct-command",
    name: "Direct Command (Win32)",
    exe: "cmd.exe",
    route: "/direct-command-win32",
    description: "Win32 console host running Sodium shell commands, /launch-win32, and /task-run.",
  },
  {
    id: "watch",
    name: "Watch (Win32)",
    exe: "wmplayer.exe",
    route: "/live-tv-win32",
    description:
      "Classic sunken TV tuner frame with SysListView32 channel guide and transport status.",
  },
  {
    id: "feedback",
    name: "Feedback (Win32)",
    exe: "feedbackw32.exe",
    route: "/feedback-win32",
    description:
      "Win32 Property Sheet utility for filing problem reports, upvotes, and build diagnostics.",
  },
];

const WIN32_PRINCIPLES = [
  {
    code: "W32-01",
    title: "Opaque Surface & Solid White Title Bar",
    rule: "Win32 windows render inside an independent non-Mica frame with sharp 0px corners, crisp 1px outer borders (#707070 active / #AAAAAA inactive), solid #FFFFFF title bars, and opaque #F0F0F0 client surfaces.",
  },
  {
    code: "W32-02",
    title: "Exact 1px Borders & 3D Beveled Controls",
    rule: "Push buttons, combo boxes, and group boxes avoid soft elevation shadows and rely on 1px structural borders (#707070, #ABADB3, #D5D5D5) plus top inner highlights.",
  },
  {
    code: "W32-03",
    title: "Etched Dividers & Classic Header Bands",
    rule: "Dialog headers pair a clean #FFFFFF top band with a 2px etched separator (#A0A0A0 top line, #FFFFFF bottom line) to anchor title context above #F0F0F0 form controls.",
  },
  {
    code: "W32-04",
    title: "High Information Density & Menu Bars",
    rule: "Controls follow compact Win32 dialog unit spacing (24px–26px heights), explicit menu bars (File / Edit / Format / View / Help), and sunken 20px–24px status bars.",
  },
  {
    code: "W32-05",
    title: "Predictable Selection & Keyboard Clarity",
    rule: "ListView and TreeView selections use solid #CCE8FF fill with #99D1FF border, crisp focus outlines, and zero decorative blur or glass overlays.",
  },
];

function loadSavedPresets(): SavedWin32Preset[] {
  try {
    const raw = localStorage.getItem(PRESETS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_PRESETS;
}

export const Win32Gallery: React.FC<Win32GalleryProps> = ({ navigate }) => {
  const [activeSection, setActiveSection] = useState<Win32LibrarySection>("principles");
  const [searchQuery, setSearchQuery] = useState("");
  const [presets, setPresets] = useState<SavedWin32Preset[]>(loadSavedPresets);

  // Interactive Win32 control states
  const [checkAutoAlign, setCheckAutoAlign] = useState(true);
  const [checkDpiAware, setCheckDpiAware] = useState(true);
  const [checkDoubleBuffer, setCheckDoubleBuffer] = useState(false);
  const [radioFrameStyle, setRadioFrameStyle] = useState<"overlapped" | "dialog" | "tool">(
    "overlapped",
  );
  const [textSample, setTextSample] = useState("HWND hWnd = CreateWindowExW(...)");
  const [comboFont, setComboFont] = useState("Segoe UI, 9pt (Classic)");
  const [trackbarValue, setTrackbarValue] = useState(72);
  const [progressValue, setProgressValue] = useState(64);
  const [clickCounter, setClickCounter] = useState(0);

  // List & Tree demo states
  const [sheetTab, setSheetTab] = useState<"general" | "metrics" | "styles">("general");
  const [selectedListIndex, setSelectedListIndex] = useState(0);
  const [selectedTreeNode, setSelectedTreeNode] = useState("USER32.DLL");

  // MessageBox & Preset Creator
  const [msgBoxType, setMsgBoxType] = useState<"info" | "warning" | "error" | null>(null);
  const [newPresetName, setNewPresetName] = useState("");
  const [newPresetClass, setNewPresetClass] = useState("BUTTON");
  const [newPresetFlags, setNewPresetFlags] = useState("WS_CHILD | WS_VISIBLE | BS_DEFPUSHBUTTON");
  const [newPresetNotes, setNewPresetNotes] = useState("");

  const filteredPrinciples = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return WIN32_PRINCIPLES;
    return WIN32_PRINCIPLES.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.rule.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return WIN32_APPS_CATALOG;
    return WIN32_APPS_CATALOG.filter(
      (app) =>
        app.name.toLowerCase().includes(q) ||
        app.exe.toLowerCase().includes(q) ||
        app.description.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  const persistPresets = (next: SavedWin32Preset[]) => {
    setPresets(next);
    try {
      localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const handleSavePreset = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPresetName.trim();
    if (!trimmed) {
      showAppToast("Enter an element preset name first.", { appName: "Win32 Library" });
      return;
    }
    const created: SavedWin32Preset = {
      id: `preset-${Date.now()}`,
      name: trimmed,
      controlClass: newPresetClass.trim() || "CUSTOM_HWND",
      windowStyleFlags: newPresetFlags.trim() || "WS_CHILD | WS_VISIBLE",
      notes: newPresetNotes.trim() || "Saved in Win32 Design Principles repository.",
      createdAt: Date.now(),
    };
    persistPresets([created, ...presets]);
    setNewPresetName("");
    setNewPresetNotes("");
    showAppToast(`Saved Win32 preset "${created.name}"`, { appName: "Win32 Library" });
  };

  const handleDeletePreset = (id: string) => {
    persistPresets(presets.filter((p) => p.id !== id));
    showAppToast("Removed element preset from library.", { appName: "Win32 Library" });
  };

  const navItems: Array<{ id: Win32LibrarySection; label: string; count: string }> = [
    { id: "principles", label: "Design Principles", count: "5" },
    { id: "controls", label: "Common Controls", count: "8" },
    { id: "lists-trees", label: "Lists, Trees & Tabs", count: "3" },
    { id: "dialogs", label: "Dialogs & Saved Elements", count: String(presets.length) },
    { id: "apps", label: "Win32 App Directory", count: String(WIN32_APPS_CATALOG.length) },
  ];

  const listViewRows = [
    { name: "CreateWindowExW", module: "user32.dll", metric: "1px Border / White Caption" },
    { name: "DefWindowProcW", module: "user32.dll", metric: "WM_NCPAINT Classic Frame" },
    { name: "InitCommonControlsEx", module: "comctl32.dll", metric: "ICC_STANDARD_CLASSES" },
    { name: "PropertySheetW", module: "comctl32.dll", metric: "Tabbed Dialog Container" },
    { name: "DrawThemeBackground", module: "uxtheme.dll", metric: "Aero / Classic Gradient" },
  ];

  return (
    <div
      id="win32-library-app"
      style={{ background: "#f0f0f0", color: "#111111" }}
      className="win32-classic-surface w-full h-full flex flex-col select-none overflow-hidden text-[12px]"
    >
      {/* Classic White Header Band */}
      <div className="bg-white px-4 py-3 border-b border-[#d5d5d5] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div
            style={{
              background: "linear-gradient(180deg, #f3f7fd 0%, #dce8f8 100%)",
              border: "1px solid #8fa9c9",
            }}
            className="w-9 h-9 rounded-[2px] flex items-center justify-center shrink-0"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
              <rect
                x="2"
                y="3"
                width="20"
                height="18"
                fill="#ffffff"
                stroke="#3b6ea5"
                strokeWidth="1.5"
              />
              <rect x="2" y="3" width="20" height="4" fill="#3b6ea5" />
              <rect
                x="5"
                y="10"
                width="6"
                height="4"
                fill="#dce8f8"
                stroke="#6d8cb3"
                strokeWidth="1"
              />
              <rect
                x="13"
                y="10"
                width="6"
                height="8"
                fill="#f0f0f0"
                stroke="#8a8a8a"
                strokeWidth="1"
              />
            </svg>
          </div>
          <div className="min-w-0">
            <h1 className="text-[15px] font-semibold text-[#003399] leading-tight truncate">
              Win32 Design Principles & Element Library
            </h1>
            <p className="text-[11px] text-[#555555] truncate">
              Classic GDI / ComCtl32 Reference Repository · {SODIUM_VERSION_LINE}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter elements or apps..."
            aria-label="Filter Win32 library"
            className="h-[24px] w-[170px] sm:w-[205px] px-2 bg-white border border-[#ababab] text-[11.5px] text-[#111111] focus:outline-none focus:border-[#0078d7]"
          />
          {navigate && (
            <Win32Button onClick={() => navigate("/winui-3")}>WinUI 3 Gallery ↗</Win32Button>
          )}
        </div>
      </div>

      {/* Classic Etched 2px Divider */}
      <div className="h-[2px] w-full shrink-0">
        <div className="h-[1px] bg-[#a0a0a0]" />
        <div className="h-[1px] bg-white" />
      </div>

      {/* Main Split Workspace */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Left Navigation Tree Pane */}
        <aside className="w-[185px] sm:w-[215px] shrink-0 bg-white border-r border-[#c8c8c8] flex flex-col">
          <div className="px-2.5 py-1.5 bg-[#f5f6f7] border-b border-[#dcdcdc] text-[11px] font-semibold text-[#333333]">
            Win32 Element Catalog
          </div>
          <nav className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
            {navItems.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  style={{
                    background: active ? "#cce8ff" : "transparent",
                    borderColor: active ? "#99d1ff" : "transparent",
                  }}
                  className="w-full px-2.5 py-1.5 border text-left flex items-center justify-between text-[11.5px] text-[#111111] hover:bg-[#e5f3ff]"
                >
                  <span className="truncate font-normal">{item.label}</span>
                  <span className="text-[10.5px] text-[#555555] tabular-nums">{item.count}</span>
                </button>
              );
            })}
          </nav>
          <div className="p-2.5 border-t border-[#dcdcdc] bg-[#f7f7f7] space-y-1.5">
            <div className="text-[10.5px] text-[#444444]">Launch via Direct Command:</div>
            <code className="block px-1.5 py-1 bg-white border border-[#cccccc] text-[10.5px] font-mono text-[#003399]">
              /launch-win32 calc
            </code>
          </div>
        </aside>

        {/* Right Content Pane */}
        <div className="flex-1 min-w-0 overflow-y-auto p-4 space-y-4">
          {activeSection === "principles" && (
            <div className="space-y-3.5 max-w-4xl">
              <Win32GroupBox title="Win32 Architectural Constitution (Build vNext)">
                <p className="text-[11.5px] text-[#222222] leading-relaxed mb-3">
                  Every Win32 application in Sodium 27 (vNext) uses an independent{" "}
                  <strong>Win32 Classic Window Frame</strong> with sharp edges, crisp 1px borders, a
                  solid white title bar (<code className="font-mono">#FFFFFF</code>), and
                  high-clarity GDI/ComCtl32 controls separated from WinUI 3 Mica surfaces.
                </p>
                <div className="space-y-2">
                  {filteredPrinciples.map((item) => (
                    <div
                      key={item.code}
                      className="bg-white border border-[#cfcfcf] p-2.5 flex items-start gap-3"
                    >
                      <span className="px-1.5 py-0.5 bg-[#eef3fa] border border-[#b5c7de] font-mono text-[10.5px] text-[#003399] shrink-0">
                        {item.code}
                      </span>
                      <div className="min-w-0">
                        <div className="font-semibold text-[12px] text-[#111111]">{item.title}</div>
                        <div className="text-[11.5px] text-[#444444] mt-0.5 leading-snug">
                          {item.rule}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </Win32GroupBox>

              <Win32GroupBox title="Color & Border Reference Tokens">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { label: "Title Bar", hex: "#FFFFFF", border: "#DADADA" },
                    { label: "Dialog Face", hex: "#F0F0F0", border: "#C8C8C8" },
                    { label: "Selection Fill", hex: "#CCE8FF", border: "#99D1FF" },
                    { label: "Active Frame", hex: "#707070", border: "#555555" },
                  ].map((swatch) => (
                    <div
                      key={swatch.label}
                      className="bg-white border border-[#cccccc] p-2 flex items-center gap-2"
                    >
                      <span
                        style={{ backgroundColor: swatch.hex, borderColor: swatch.border }}
                        className="w-6 h-6 border shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold truncate">{swatch.label}</div>
                        <div className="text-[10.5px] font-mono text-[#555555]">{swatch.hex}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </Win32GroupBox>
            </div>
          )}

          {activeSection === "controls" && (
            <div className="space-y-3.5 max-w-4xl">
              <Win32GroupBox title="Interactive Common Controls (ComCtl32 Showcase)">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div>
                      <div className="text-[11px] font-semibold text-[#333333] mb-1.5">
                        PushButtons (BS_PUSHBUTTON / BS_DEFPUSHBUTTON)
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Win32Button primary onClick={() => setClickCounter((c) => c + 1)}>
                          Default OK ({clickCounter})
                        </Win32Button>
                        <Win32Button onClick={() => setClickCounter(0)}>Reset</Win32Button>
                        <Win32Button disabled>Disabled</Win32Button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[11px] font-semibold text-[#333333]">
                        CheckBoxes (BS_AUTOCHECKBOX)
                      </div>
                      <label className="flex items-center gap-2 text-[11.5px]">
                        <input
                          type="checkbox"
                          checked={checkAutoAlign}
                          onChange={(e) => setCheckAutoAlign(e.target.checked)}
                        />
                        <span>Snap dialog controls to 4 DLU grid</span>
                      </label>
                      <label className="flex items-center gap-2 text-[11.5px]">
                        <input
                          type="checkbox"
                          checked={checkDpiAware}
                          onChange={(e) => setCheckDpiAware(e.target.checked)}
                        />
                        <span>Enable Per-Monitor V2 DPI Awareness</span>
                      </label>
                      <label className="flex items-center gap-2 text-[11.5px]">
                        <input
                          type="checkbox"
                          checked={checkDoubleBuffer}
                          onChange={(e) => setCheckDoubleBuffer(e.target.checked)}
                        />
                        <span>Use WS_EX_COMPOSITED double buffering</span>
                      </label>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[11px] font-semibold text-[#333333]">
                        RadioButtons (BS_AUTORADIOBUTTON)
                      </div>
                      {(
                        [
                          ["overlapped", "WS_OVERLAPPEDWINDOW (Standard Frame)"],
                          ["dialog", "DS_MODALFRAME (Fixed Dialog)"],
                          ["tool", "WS_EX_TOOLWINDOW (Compact Caption)"],
                        ] as const
                      ).map(([value, label]) => (
                        <label key={value} className="flex items-center gap-2 text-[11.5px]">
                          <input
                            type="radio"
                            name="win32-frame-style"
                            checked={radioFrameStyle === value}
                            onChange={() => setRadioFrameStyle(value)}
                          />
                          <span>{label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <label className="block space-y-1">
                      <span className="text-[11px] font-semibold text-[#333333]">
                        Edit Control (EDIT / ES_AUTOHSCROLL)
                      </span>
                      <input
                        type="text"
                        value={textSample}
                        onChange={(e) => setTextSample(e.target.value)}
                        className="w-full h-[24px] px-2 bg-white border border-[#ababab] text-[11.5px] font-mono focus:outline-none focus:border-[#0078d7]"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="text-[11px] font-semibold text-[#333333]">
                        ComboBox (CBS_DROPDOWNLIST)
                      </span>
                      <select
                        value={comboFont}
                        onChange={(e) => setComboFont(e.target.value)}
                        className="w-full h-[24px] px-2 bg-white border border-[#ababab] text-[11.5px] focus:outline-none focus:border-[#0078d7]"
                      >
                        <option>Segoe UI, 9pt (Classic)</option>
                        <option>MS Shell Dlg 2, 8pt</option>
                        <option>Tahoma, 8pt (NT 5.1)</option>
                        <option>Consolas, 10pt (Console)</option>
                      </select>
                    </label>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-[#333333]">
                          TrackBar (msctls_trackbar32)
                        </span>
                        <span className="font-mono">{trackbarValue}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={trackbarValue}
                        onChange={(e) => setTrackbarValue(Number(e.target.value))}
                        className="w-full accent-[#0066cc]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-[#333333]">
                          ProgressBar (msctls_progress32)
                        </span>
                        <span className="font-mono">{progressValue}%</span>
                      </div>
                      <div className="h-[16px] w-full bg-[#e6e6e6] border border-[#bcbcbc] p-[1px]">
                        <div
                          style={{
                            width: `${progressValue}%`,
                            background:
                              "linear-gradient(180deg, #52d96c 0%, #2ab548 50%, #179b35 55%, #2cc74f 100%)",
                          }}
                          className="h-full transition-all"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <Win32Button onClick={() => setProgressValue((v) => Math.max(0, v - 12))}>
                          -12%
                        </Win32Button>
                        <Win32Button onClick={() => setProgressValue((v) => Math.min(100, v + 12))}>
                          +12%
                        </Win32Button>
                      </div>
                    </div>
                  </div>
                </div>
              </Win32GroupBox>
            </div>
          )}

          {activeSection === "lists-trees" && (
            <div className="space-y-3.5 max-w-4xl">
              {/* Classic Property Sheet Tab Strip */}
              <div>
                <div className="flex items-end gap-0.5 pl-1">
                  {(
                    [
                      ["general", "General"],
                      ["metrics", "System Metrics"],
                      ["styles", "Window Styles"],
                    ] as const
                  ).map(([id, label]) => {
                    const active = sheetTab === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setSheetTab(id)}
                        className={`px-3 py-1 text-[11.5px] border border-b-0 ${
                          active
                            ? "bg-white border-[#adadad] font-semibold -mb-[1px] pb-[5px] z-10"
                            : "bg-[#e8e8e8] border-[#c4c4c4] text-[#333333] hover:bg-[#f2f2f2]"
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
                <div className="bg-white border border-[#adadad] p-3 space-y-3">
                  {sheetTab === "general" && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <div className="text-[11px] font-semibold mb-1">
                          SysListView32 (Details Mode)
                        </div>
                        <div className="border border-[#ababab] bg-white">
                          <div className="grid grid-cols-3 bg-[#f3f3f3] border-b border-[#d4d4d4] text-[11px] font-normal text-[#333333]">
                            <div className="px-2 py-1 border-r border-[#dcdcdc]">API Symbol</div>
                            <div className="px-2 py-1 border-r border-[#dcdcdc]">Library</div>
                            <div className="px-2 py-1">Role</div>
                          </div>
                          {listViewRows.map((row, idx) => {
                            const selected = selectedListIndex === idx;
                            return (
                              <button
                                key={row.name}
                                type="button"
                                onClick={() => setSelectedListIndex(idx)}
                                style={{
                                  background: selected ? "#cce8ff" : "transparent",
                                  borderColor: selected ? "#99d1ff" : "transparent",
                                }}
                                className="w-full grid grid-cols-3 text-left text-[11px] border hover:bg-[#e5f3ff]"
                              >
                                <span className="px-2 py-1 font-mono truncate">{row.name}</span>
                                <span className="px-2 py-1 truncate">{row.module}</span>
                                <span className="px-2 py-1 truncate">{row.metric}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <div className="text-[11px] font-semibold mb-1">
                          SysTreeView32 (Module Tree)
                        </div>
                        <div className="border border-[#ababab] bg-white p-2 space-y-1 font-mono text-[11px]">
                          <div className="text-[#003399] font-semibold">Sodium32 Subsystem</div>
                          {[
                            "USER32.DLL",
                            "GDI32.DLL",
                            "COMCTL32.DLL",
                            "KERNEL32.DLL",
                            "UXTHEME.DLL",
                          ].map((dll) => {
                            const selected = selectedTreeNode === dll;
                            return (
                              <button
                                key={dll}
                                type="button"
                                onClick={() => setSelectedTreeNode(dll)}
                                style={{
                                  background: selected ? "#cce8ff" : "transparent",
                                  borderColor: selected ? "#99d1ff" : "transparent",
                                }}
                                className="w-full text-left pl-4 pr-2 py-0.5 border hover:bg-[#e5f3ff]"
                              >
                                └─ {dll}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                  {sheetTab === "metrics" && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11.5px]">
                      <div className="border border-[#d5d5d5] p-2 bg-[#fafafa]">
                        <div className="text-[#555555] text-[10.5px]">SM_CYCAPTION</div>
                        <div className="font-mono font-semibold">32 px (White Caption)</div>
                      </div>
                      <div className="border border-[#d5d5d5] p-2 bg-[#fafafa]">
                        <div className="text-[#555555] text-[10.5px]">SM_CXBORDER</div>
                        <div className="font-mono font-semibold">1 px (Crisp Edge)</div>
                      </div>
                      <div className="border border-[#d5d5d5] p-2 bg-[#fafafa]">
                        <div className="text-[#555555] text-[10.5px]">Selected Module</div>
                        <div className="font-mono font-semibold">{selectedTreeNode}</div>
                      </div>
                    </div>
                  )}
                  {sheetTab === "styles" && (
                    <pre className="p-2.5 bg-[#f7f7f7] border border-[#dcdcdc] font-mono text-[11px] overflow-x-auto">
                      {`HWND hwnd = CreateWindowExW(\n  0,\n  L"SodiumWin32Window",\n  L"Win32 Design Library",\n  WS_OVERLAPPEDWINDOW | WS_VISIBLE,\n  CW_USEDEFAULT, CW_USEDEFAULT, 860, 620,\n  NULL, NULL, hInstance, NULL\n);`}
                    </pre>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeSection === "dialogs" && (
            <div className="space-y-4 max-w-4xl">
              <Win32GroupBox title="MessageBoxW Simulator">
                <div className="flex flex-wrap items-center gap-2">
                  <Win32Button onClick={() => setMsgBoxType("info")}>
                    MB_ICONINFORMATION
                  </Win32Button>
                  <Win32Button onClick={() => setMsgBoxType("warning")}>MB_ICONWARNING</Win32Button>
                  <Win32Button onClick={() => setMsgBoxType("error")}>MB_ICONERROR</Win32Button>
                </div>
              </Win32GroupBox>

              <Win32GroupBox title="Store New Win32 Element Preset">
                <form onSubmit={handleSavePreset} className="space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={newPresetName}
                      onChange={(e) => setNewPresetName(e.target.value)}
                      placeholder="Element name (e.g. TaskDialog CommandLink)"
                      className="h-[24px] px-2 bg-white border border-[#ababab] text-[11.5px] focus:outline-none focus:border-[#0078d7]"
                    />
                    <input
                      type="text"
                      value={newPresetClass}
                      onChange={(e) => setNewPresetClass(e.target.value)}
                      placeholder="Win32 Class (e.g. BUTTON / SysTabControl32)"
                      className="h-[24px] px-2 bg-white border border-[#ababab] text-[11.5px] font-mono focus:outline-none focus:border-[#0078d7]"
                    />
                  </div>
                  <input
                    type="text"
                    value={newPresetFlags}
                    onChange={(e) => setNewPresetFlags(e.target.value)}
                    placeholder="Window Style Flags"
                    className="w-full h-[24px] px-2 bg-white border border-[#ababab] text-[11.5px] font-mono focus:outline-none focus:border-[#0078d7]"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newPresetNotes}
                      onChange={(e) => setNewPresetNotes(e.target.value)}
                      placeholder="Design notes & border behavior..."
                      className="flex-1 h-[24px] px-2 bg-white border border-[#ababab] text-[11.5px] focus:outline-none focus:border-[#0078d7]"
                    />
                    <Win32Button type="submit" primary>
                      Save Element
                    </Win32Button>
                  </div>
                </form>
              </Win32GroupBox>

              <Win32GroupBox title={`Saved Win32 Element Presets (${presets.length})`}>
                <div className="space-y-2">
                  {presets.map((preset) => (
                    <div
                      key={preset.id}
                      className="bg-white border border-[#cfcfcf] p-2.5 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="font-semibold text-[12px] text-[#003399]">
                          {preset.name}
                        </div>
                        <div className="text-[11px] font-mono text-[#444444] break-all">
                          {preset.controlClass} · {preset.windowStyleFlags}
                        </div>
                        <div className="text-[11px] text-[#555555]">{preset.notes}</div>
                      </div>
                      <Win32Button onClick={() => handleDeletePreset(preset.id)}>
                        Remove
                      </Win32Button>
                    </div>
                  ))}
                </div>
              </Win32GroupBox>
            </div>
          )}

          {activeSection === "apps" && (
            <div className="space-y-3 max-w-4xl">
              <Win32GroupBox title="Registered Win32 Parallel Applets (White-Titlebar Frame)">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {filteredApps.map((app) => (
                    <div
                      key={app.id}
                      className="bg-white border border-[#c8c8c8] p-3 flex flex-col justify-between gap-2.5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[12.5px] text-[#003399]">
                            {app.name}
                          </span>
                          <span className="text-[10.5px] font-mono px-1.5 py-0.5 bg-[#f0f0f0] border border-[#d4d4d4] text-[#444444]">
                            {app.exe}
                          </span>
                        </div>
                        <p className="text-[11.5px] text-[#444444] mt-1 leading-snug">
                          {app.description}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#eeeeee]">
                        <code className="text-[10.5px] font-mono text-[#555555]">
                          /launch-win32 {app.id}
                        </code>
                        {navigate && (
                          <Win32Button primary onClick={() => navigate(app.route)}>
                            Launch
                          </Win32Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </Win32GroupBox>
            </div>
          )}
        </div>
      </div>

      {/* Classic Sunken Win32 Status Bar */}
      <div
        style={{ background: "#f0f0f0", borderTop: "1px solid #d0d0d0" }}
        className="h-[24px] px-3 flex items-center justify-between text-[11px] text-[#333333] shrink-0"
      >
        <span>
          Section: {navItems.find((n) => n.id === activeSection)?.label} · Saved Presets:{" "}
          {presets.length}
        </span>
        <span className="font-mono">Sodium Win32 SDK · Build {SODIUM_BUILD}</span>
      </div>

      {/* Simulated Win32 MessageBox Modal */}
      {msgBoxType && (
        <div
          className="absolute inset-0 z-50 bg-black/20 flex items-center justify-center p-4"
          onClick={() => setMsgBoxType(null)}
        >
          <div
            role="alertdialog"
            aria-label="MessageBoxW Preview"
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#f0f0f0",
              border: "1px solid #707070",
              boxShadow: "0 10px 26px rgba(0,0,0,0.3)",
            }}
            className="w-full max-w-[340px]"
          >
            <div className="bg-white px-3 py-1.5 border-b border-[#dadada] flex items-center justify-between text-[12px]">
              <span>MessageBoxW — Win32 Preview</span>
              <button
                type="button"
                onClick={() => setMsgBoxType(null)}
                className="w-6 h-5 flex items-center justify-center hover:bg-[#e81123] hover:text-white"
                aria-label="Close MessageBox"
              >
                ×
              </button>
            </div>
            <div className="p-4 flex items-start gap-3 text-[12px]">
              <div
                style={{
                  background:
                    msgBoxType === "error"
                      ? "#c42b1c"
                      : msgBoxType === "warning"
                        ? "#d97706"
                        : "#0066cc",
                }}
                className="w-7 h-7 rounded-full text-white font-bold flex items-center justify-center shrink-0"
              >
                {msgBoxType === "error" ? "!" : msgBoxType === "warning" ? "▲" : "i"}
              </div>
              <p className="leading-relaxed text-[#111111]">
                {msgBoxType === "error"
                  ? "Critical Win32 error dialog template (MB_ICONERROR | MB_OK)."
                  : msgBoxType === "warning"
                    ? "Classic warning prompt (MB_ICONWARNING | MB_OK)."
                    : `Sodium Win32 Design Library active on Build ${SODIUM_BUILD}.`}
              </p>
            </div>
            <div className="px-4 py-2.5 bg-[#f0f0f0] border-t border-[#d8d8d8] flex justify-end">
              <Win32Button primary onClick={() => setMsgBoxType(null)}>
                OK
              </Win32Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
