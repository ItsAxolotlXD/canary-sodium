import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { CalculatorWin32 } from "./CalculatorWin32";
import { SodverWin32 } from "./SodverWin32";
import { CleanupRecoveryWin32 } from "./CleanupRecoveryWin32";
import { Win32Gallery } from "./Win32Gallery";
import { SlateboardWin32 } from "./SlateboardWin32";
import { DirectCommandWin32 } from "./DirectCommandWin32";
import { WatchWin32 } from "./WatchWin32";
import { FeedbackWin32 } from "./FeedbackWin32";
import { EvaluationWatermark } from "../components/EvaluationWatermark";
import { isWin32WindowRoute, WindowFrame } from "../components/WindowFrame";
import { getAppGroup, getAppLaunchRoute, isSingleInstanceApp } from "../utils/windowInstances";
import { getStartAppIdForRoute, START_APP_ICONS } from "../components/StartAppIcons";
import { executeDirectCommand } from "../utils/directCommandEngine";
import type { SystemSettings } from "../hooks/useSettings";
import { CHANNELS_DATA } from "../data/channels";

describe("Win32 parallel apps wiring, vNext build & white-titlebar frame", () => {
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it("assigns separate window instance groups and icon mappings for Win32 vs WinUI routes", () => {
    expect(getAppGroup("/calculator-win32")).toBe("calculator-win32");
    expect(getAppGroup("/calculator")).toBe("calculator");
    expect(isSingleInstanceApp("/calculator-win32")).toBe(false);
    expect(getAppLaunchRoute("/calculator-win32")).toBe("/calculator-win32");

    expect(getAppGroup("/sodver-win32")).toBe("sodver-win32");
    expect(getAppGroup("/sodver")).toBe("sodver");
    expect(isSingleInstanceApp("/sodver-win32")).toBe(true);

    expect(getAppGroup("/cleanup-recovery-win32")).toBe("cleanup-recovery-win32");
    expect(getAppGroup("/cleanup-recovery")).toBe("cleanup-recovery");
    expect(isSingleInstanceApp("/cleanup-recovery-win32")).toBe(true);

    expect(getAppGroup("/win32")).toBe("win32");
    expect(isSingleInstanceApp("/win32")).toBe(true);

    expect(getAppGroup("/notepad-win32")).toBe("notepad-win32");
    expect(getAppGroup("/notepad")).toBe("notepad");
    expect(isSingleInstanceApp("/notepad-win32")).toBe(false);

    expect(getAppGroup("/direct-command-win32")).toBe("direct-command-win32");
    expect(getAppGroup("/direct-command")).toBe("direct-command");
    expect(isSingleInstanceApp("/direct-command-win32")).toBe(false);

    expect(getAppGroup("/live-tv-win32")).toBe("watch-win32");
    expect(getAppGroup("/live-tv")).toBe("watch");
    expect(isSingleInstanceApp("/live-tv-win32")).toBe(true);

    expect(getAppGroup("/feedback-win32")).toBe("feedback-win32");
    expect(getAppGroup("/feedback")).toBe("feedback");
    expect(isSingleInstanceApp("/feedback-win32")).toBe(true);

    expect(getStartAppIdForRoute("/win32")).toBe("app-win32");
    expect(getStartAppIdForRoute("/calculator-win32")).toBe("app-calculator-win32");
    expect(getStartAppIdForRoute("/sodver-win32")).toBe("app-sodver-win32");
    expect(getStartAppIdForRoute("/cleanup-recovery-win32")).toBe("app-cleanup-recovery-win32");
    expect(getStartAppIdForRoute("/notepad-win32")).toBe("app-notepad-win32");
    expect(getStartAppIdForRoute("/direct-command-win32")).toBe("app-direct-command-win32");
    expect(getStartAppIdForRoute("/live-tv-win32")).toBe("app-watch-win32");
    expect(getStartAppIdForRoute("/feedback-win32")).toBe("app-feedback-win32");

    expect(START_APP_ICONS["app-win32"]).toBeDefined();
    expect(START_APP_ICONS["app-calculator-win32"]).toBeDefined();
    expect(START_APP_ICONS["app-sodver-win32"]).toBeDefined();
    expect(START_APP_ICONS["app-cleanup-recovery-win32"]).toBeDefined();
    expect(START_APP_ICONS["app-notepad-win32"]).toBeDefined();
    expect(START_APP_ICONS["app-direct-command-win32"]).toBeDefined();
    expect(START_APP_ICONS["app-watch-win32"]).toBeDefined();
    expect(START_APP_ICONS["app-feedback-win32"]).toBeDefined();
  });

  it("identifies Win32 routes and renders dedicated opaque Win32 window frame with white title bar", () => {
    expect(isWin32WindowRoute("/win32")).toBe(true);
    expect(isWin32WindowRoute("/notepad-win32")).toBe(true);
    expect(isWin32WindowRoute("/direct-command-win32")).toBe(true);
    expect(isWin32WindowRoute("/live-tv-win32")).toBe(true);
    expect(isWin32WindowRoute("/feedback-win32")).toBe(true);
    expect(isWin32WindowRoute("/calculator-win32")).toBe(true);
    expect(isWin32WindowRoute("/calculator")).toBe(false);
    expect(isWin32WindowRoute("/winui-3")).toBe(false);

    const { container } = render(
      <WindowFrame
        tab={{ id: "tab-w32", route: "/notepad-win32", title: "Slateboard (Win32)" }}
        windowState={{
          x: 60,
          y: 40,
          width: 720,
          height: 500,
          isMinimized: false,
          isMaximized: false,
          zIndex: 10,
        }}
        isActive={true}
        sidebarOffset={0}
        isRightSidebar={false}
        onFocus={vi.fn()}
        onClose={vi.fn()}
        onMinimize={vi.fn()}
        onToggleMaximize={vi.fn()}
        onUpdateBounds={vi.fn()}
      >
        <div>Win32 Body</div>
      </WindowFrame>,
    );

    const frame = container.querySelector('[data-window-frame-style="win32"]');
    expect(frame).not.toBeNull();
    expect(frame?.className).toContain("win32-window-frame");
    expect(frame?.className).not.toContain("windows-mica-frame");

    const titlebar = container.querySelector('[data-win32-titlebar="true"]') as HTMLElement | null;
    expect(titlebar).not.toBeNull();
    expect(titlebar?.style.backgroundColor).toBe("rgb(255, 255, 255)");
    expect(screen.getByText("Slateboard (Win32)")).toBeInTheDocument();
  });

  it("resolves /launch-win32 and /task-run aliases for all Win32 apps", () => {
    const launched: string[] = [];
    const ctx = {
      settings: {} as SystemSettings,
      updateSetting: vi.fn(),
      onLaunchRoute: (route: string) => launched.push(route),
    };

    executeDirectCommand("/launch-win32 win32", ctx);
    executeDirectCommand("/launch-win32 calculator", ctx);
    executeDirectCommand("/launch-win32 sodver", ctx);
    executeDirectCommand("/launch-win32 cleanup-recovery", ctx);
    executeDirectCommand("/launch-win32 slateboard", ctx);
    executeDirectCommand("/launch-win32 direct-command", ctx);
    executeDirectCommand("/launch-win32 watch", ctx);
    executeDirectCommand("/launch-win32 feedback", ctx);

    expect(launched).toEqual([
      "/win32",
      "/calculator-win32",
      "/sodver-win32",
      "/cleanup-recovery-win32",
      "/notepad-win32",
      "/direct-command-win32",
      "/live-tv-win32",
      "/feedback-win32",
    ]);

    const invalid = executeDirectCommand("/launch-win32 unknown-app", ctx);
    expect(invalid.lines[0]?.tone).toBe("error");
    expect(invalid.lines[0]?.text).toContain('Unknown Win32 app "unknown-app"');
  });

  it("displays Build vNext watermark and SodverWin32 version string", () => {
    const nav = vi.fn();
    const onClose = vi.fn();
    render(
      <>
        <EvaluationWatermark />
        <SodverWin32 navigate={nav} onClose={onClose} />
      </>,
    );

    expect(screen.getByText(/Evaluation Copy\. Build vNext/i)).toBeInTheDocument();
    expect(screen.getByText("Version vNext (OS Build vNext)")).toBeInTheDocument();
    expect(screen.getByText(/Win32 Classic Compatibility Dialog/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Open WinUI About" }));
    expect(nav).toHaveBeenCalledWith("/sodver");

    fireEvent.click(screen.getByRole("button", { name: "OK" }));
    expect(onClose).toHaveBeenCalled();
  });

  it("performs arithmetic, Scientific view switching, and WinUI link in CalculatorWin32", () => {
    const nav = vi.fn();
    render(<CalculatorWin32 navigate={nav} />);

    fireEvent.click(screen.getByRole("button", { name: "7" }));
    fireEvent.click(screen.getByRole("button", { name: "+" }));
    fireEvent.click(screen.getByRole("button", { name: "5" }));
    fireEvent.click(screen.getByRole("button", { name: "=" }));
    expect(screen.getByText("12")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "View" }));
    fireEvent.click(screen.getByRole("button", { name: /Scientific/ }));
    expect(screen.getByRole("button", { name: "sin" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "WinUI 3 ↗" }));
    expect(nav).toHaveBeenCalledWith("/calculator");
  });

  it("renders Disk Cleanup, Recovery Drive, and System Restore tabs in CleanupRecoveryWin32", () => {
    const nav = vi.fn();
    render(<CleanupRecoveryWin32 navigate={nav} />);

    expect(screen.getByText("Element Browser Temporary Files")).toBeInTheDocument();
    expect(screen.queryByText("Previous Sodium Installation(s)")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Clean up system files" }));
    expect(screen.getByText("Previous Sodium Installation(s)")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Recovery Drive" }));
    expect(screen.getByText(/Create a recovery drive/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "System Restore" }));
    expect(screen.getByRole("button", { name: "Create Restore Point" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "WinUI 3 ↗" }));
    expect(nav).toHaveBeenCalledWith("/cleanup-recovery");
  });

  it("stores Win32 design principles & saves custom element presets in Win32Gallery", () => {
    const nav = vi.fn();
    render(<Win32Gallery navigate={nav} />);

    expect(screen.getByText("Win32 Design Principles & Element Library")).toBeInTheDocument();
    expect(screen.getByText(/Opaque Surface & Solid White Title Bar/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Dialogs & Saved Elements/ }));
    fireEvent.change(screen.getByPlaceholderText("Element name (e.g. TaskDialog CommandLink)"), {
      target: { value: "White Caption Splitter" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Element" }));
    expect(screen.getByText("White Caption Splitter")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Win32 App Directory/ }));
    expect(screen.getByText("Slateboard (Win32)")).toBeInTheDocument();
  });

  it("edits text in SlateboardWin32, runs /launch-win32 in DirectCommandWin32, switches WatchWin32, and submits FeedbackWin32", () => {
    const nav = vi.fn();
    render(<SlateboardWin32 navigate={nav} />);
    expect(screen.getByText("Windows (CRLF)")).toBeInTheDocument();
    const editor = screen.getByLabelText("Slateboard Win32 editor");
    expect((editor as HTMLTextAreaElement).value).toContain("Build vNext");
    fireEvent.change(editor, { target: { value: "Win32 plain text test" } });
    expect((editor as HTMLTextAreaElement).value).toBe("Win32 plain text test");
    cleanup();

    render(<DirectCommandWin32 navigate={nav} />);
    const cmdInput = screen.getByLabelText("Direct Command Win32 input");
    fireEvent.change(cmdInput, { target: { value: "/launch-win32 watch" } });
    fireEvent.submit(cmdInput.closest("form")!);
    expect(nav).toHaveBeenCalledWith("/live-tv-win32");
    cleanup();

    const onSelectChannel = vi.fn();
    render(
      <WatchWin32
        currentChannel={CHANNELS_DATA[0]}
        onSelectChannel={onSelectChannel}
        channels={CHANNELS_DATA.slice(0, 4)}
        onOpenCustomStreamModal={vi.fn()}
        navigate={nav}
      />,
    );
    expect(screen.getByText(/Channel Playlist/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(onSelectChannel).toHaveBeenCalledWith(CHANNELS_DATA[1]);
    cleanup();

    render(<FeedbackWin32 navigate={nav} />);
    fireEvent.change(
      screen.getByPlaceholderText("Short description of the issue or suggestion..."),
      {
        target: { value: "Win32 Feedback Test Report" },
      },
    );
    fireEvent.change(screen.getByPlaceholderText("Steps to reproduce or expected behavior..."), {
      target: { value: "Verify Build vNext white titlebar diagnostics." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit Report" }));
    expect(screen.getAllByText("Win32 Feedback Test Report").length).toBeGreaterThan(0);
  });
});
