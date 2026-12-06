import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { Session } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProjectOdion } from "./ProjectOdion";
import { START_APPS } from "../data/startApps";
import { getStartAppIdForRoute } from "../components/StartAppIcons";
import {
  isWindowSidebarExcludedRoute,
  WindowTitleBarPortalContext,
} from "../components/WindowFrame";
import {
  getWindowMainContentSurfaceStyle,
  getWindowSidebarSurfaceStyle,
} from "../components/WindowAppSidebar";
import { getAppGroup, getAppLaunchRoute, isSingleInstanceApp } from "../utils/windowInstances";
import {
  PC_SETTINGS_STORAGE_KEY,
  loadOdionSettings,
  resolveAccountProfile,
} from "../services/odionStorage";
import { UNINSTALLED_APPS_STORAGE_KEY, resetInstalledApps } from "../services/appInstallStore";
import { WIN8_PERSONALIZE_STORAGE_KEY } from "../services/win8PersonalizeStore";
import { DEFAULT_WALLPAPER_ID, WINDOWS_WALLPAPERS } from "../constants/wallpapers";

describe("ProjectOdion", () => {
  beforeEach(() => {
    localStorage.clear();
    resetInstalledApps();
    if (typeof globalThis.ResizeObserver === "undefined") {
      globalThis.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      };
    }
  });

  it("registers Project Odion in Start menu, window framing, and route helpers while hiding legacy Settings", () => {
    const entry = START_APPS.find((app) => app.id === "app-project-odion");
    expect(entry).toBeDefined();
    expect(entry?.label).toBe("Project Odion");
    expect(entry?.route).toBe("/project-odion");
    expect(entry?.legacyHidden).toBeFalsy();

    const legacy1 = START_APPS.find((app) => app.id === "app-settings");
    const legacy2 = START_APPS.find((app) => app.id === "app-pc-settings");
    expect(legacy1?.legacyHidden).toBe(true);
    expect(legacy2?.legacyHidden).toBe(true);
    expect(legacy2?.label).toBe("Settings (Legacy 2)");

    expect(getStartAppIdForRoute("/project-odion")).toBe("app-project-odion");
    expect(isWindowSidebarExcludedRoute("/project-odion")).toBe(false);
    expect(isWindowSidebarExcludedRoute("/feedback")).toBe(false);
    expect(getAppGroup("/project-odion")).toBe("project-odion");
    expect(getAppLaunchRoute("/project-odion")).toBe("/project-odion");
    expect(isSingleInstanceApp("/project-odion")).toBe(true);
  });

  it("uses 95% titlebar/sidebar and 90% content opacity in dark mode while keeping light mode unchanged", () => {
    expect(getWindowSidebarSurfaceStyle("dark").backgroundColor).toBe("rgba(22, 25, 30, 0.5)");
    expect(getWindowSidebarSurfaceStyle("light").backgroundColor).toBe("transparent");
    expect(getWindowMainContentSurfaceStyle("dark").backgroundColor).toBe(
      "rgba(255, 255, 255, 0.015)",
    );
    expect(getWindowMainContentSurfaceStyle("light").backgroundColor).toBe(
      "rgba(255, 255, 255, 0.35)",
    );
  });

  it("renders Settings (Legacy 2) Home layout and supports renaming the PC", async () => {
    const navigate = vi.fn();
    render(<ProjectOdion navigate={navigate} />);

    expect(screen.getByText("Recommended settings")).toBeTruthy();
    expect(screen.getByText("Personalize your device")).toBeTruthy();
    expect(screen.getByText("Bluetooth devices")).toBeTruthy();
    expect(screen.getByText("Cloud storage")).toBeTruthy();
    expect(screen.getByText("Sodium Workspace Apps")).toBeTruthy();
    expect(screen.getByRole("combobox", { name: "Color mode" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Rename" }));
    const pcNameInput = await screen.findByLabelText("New PC name");
    fireEvent.change(pcNameInput, { target: { value: "sodium-workstation" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("sodium-workstation")).toBeTruthy();
    const saved = JSON.parse(localStorage.getItem(PC_SETTINGS_STORAGE_KEY) || "{}") as {
      deviceName?: string;
    };
    expect(saved.deviceName).toBe("sodium-workstation");
  }, 15000);

  it("navigates to System, renders borderless white 10% opacity blocks in dark mode, and persists settings", async () => {
    const navigate = vi.fn();
    const { container } = render(<ProjectOdion navigate={navigate} />);

    const expectedSections = [
      "Home",
      "System",
      "Network and connection",
      "Personalization",
      "Apps and Features",
      "Accounts",
      "Date and time",
      "Accessibility",
      "About Sodium",
    ];
    for (const label of expectedSections) {
      expect(screen.getByRole("button", { name: label })).toBeTruthy();
    }

    fireEvent.click(screen.getByRole("button", { name: "System" }));
    const brightnessSlider = await screen.findByRole("slider", { name: "Display brightness" });
    expect(brightnessSlider).toBeTruthy();
    expect(screen.getByRole("slider", { name: "Sound output volume" })).toBeTruthy();
    expect(screen.getByRole("switch", { name: "Energy saver" })).toBeTruthy();
    expect(screen.getByRole("switch", { name: "Night light" })).toBeTruthy();

    const blocks = container.querySelectorAll('[data-odion-block="true"]');
    expect(blocks.length).toBeGreaterThanOrEqual(2);
    blocks.forEach((el) => {
      const style = (el as HTMLElement).style;
      expect(style.backgroundColor).toBe("rgba(255, 255, 255, 0.1)");
      expect(style.borderStyle === "none" || style.border === "none").toBe(true);
      expect(style.outlineStyle === "none" || style.outline === "none").toBe(true);
    });

    fireEvent.change(brightnessSlider, { target: { value: "65" } });
    fireEvent.click(screen.getByRole("switch", { name: "Night light" }));
    const savedPc = JSON.parse(localStorage.getItem(PC_SETTINGS_STORAGE_KEY) || "{}") as {
      brightness?: number;
      nightLight?: boolean;
    };
    expect(savedPc.brightness).toBe(65);
    expect(savedPc.nightLight).toBe(true);
  }, 15000);

  it("navigates to Network and connection and displays banner, toggles, and Bluetooth categories", async () => {
    const navigate = vi.fn();
    render(<ProjectOdion navigate={navigate} />);

    fireEvent.click(screen.getByRole("button", { name: "Network and connection" }));
    expect(await screen.findByText("Network connection")).toBeTruthy();
    expect(screen.getByText("You are all connected!")).toBeTruthy();
    expect(screen.getByRole("switch", { name: "Mobile hotspot" })).toBeTruthy();
    expect(screen.getByRole("switch", { name: "Airplane mode" })).toBeTruthy();
    expect(screen.getByRole("switch", { name: "Metered connection" })).toBeTruthy();

    expect(screen.getByText("Bluetooth devices")).toBeTruthy();
    for (const deviceCat of [
      "Printers / Scanners",
      "Mouse / Touchpad",
      "Keyboard",
      "Cameras",
      "Mobile devices",
    ]) {
      expect(screen.getByText(deviceCat)).toBeTruthy();
    }

    fireEvent.click(screen.getByText("Keyboard"));
    expect(screen.getByText("Keychron K2 Wireless")).toBeTruthy();
  }, 15000);

  it("lists OS apps in Apps and Features and supports uninstalling and reinstalling apps", async () => {
    const navigate = vi.fn();
    render(<ProjectOdion navigate={navigate} />);

    fireEvent.click(screen.getByRole("button", { name: "Apps and Features" }));
    expect(await screen.findByRole("heading", { name: "Apps and Features" })).toBeTruthy();

    const uninstallStateboard = await screen.findByRole("button", {
      name: "Uninstall Stateboard",
    });
    expect(uninstallStateboard).toBeTruthy();

    const uninstallOdion = screen.getByRole("button", {
      name: "Uninstall Project Odion",
    }) as HTMLButtonElement;
    expect(uninstallOdion.disabled).toBe(true);

    const uninstallStore = screen.getByRole("button", {
      name: "Uninstall Sodium Store",
    }) as HTMLButtonElement;
    expect(uninstallStore.disabled).toBe(true);

    fireEvent.click(uninstallStateboard);
    const stored = JSON.parse(
      localStorage.getItem(UNINSTALLED_APPS_STORAGE_KEY) || "[]",
    ) as string[];
    expect(stored).toContain("app-notepad");
    expect(await screen.findByRole("button", { name: "Reinstall" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Reinstall" }));
    const afterReinstall = JSON.parse(
      localStorage.getItem(UNINSTALLED_APPS_STORAGE_KEY) || "[]",
    ) as string[];
    expect(afterReinstall).not.toContain("app-notepad");
  }, 15000);

  it("allows renaming the running account and updating its profile picture in Accounts", async () => {
    const navigate = vi.fn();
    render(<ProjectOdion navigate={navigate} />);

    fireEvent.click(screen.getByRole("button", { name: "Accounts" }));
    expect(await screen.findByRole("heading", { name: "Accounts" })).toBeTruthy();

    const nameInput = screen.getByLabelText("Display name");
    fireEvent.change(nameInput, { target: { value: "Alex Sodium" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("Alex Sodium")).toBeTruthy();
    const loaded = loadOdionSettings();
    expect(loaded.userName).toBe("Alex Sodium");
    expect(loaded.userNameCustomized).toBe(true);

    // Custom display name overrides auth metadata label for running account
    const fakeSession = {
      user: {
        email: "alex@example.com",
        user_metadata: { display_name: "Original Auth Name" },
      },
    } as unknown as Session;
    expect(resolveAccountProfile(fakeSession, loaded).displayName).toBe("Alex Sodium");

    const fileInput = screen.getByLabelText("Change profile picture");
    const fakeFile = new File(["avatar-bytes"], "avatar.png", { type: "image/png" });
    fireEvent.change(fileInput, { target: { files: [fakeFile] } });

    await waitFor(() => {
      expect(loadOdionSettings().userAvatar).toMatch(/^data:image\/png;base64,/);
    });
  }, 15000);

  it("renders Start Screen and desktop controls inside the Personalization section", async () => {
    const navigate = vi.fn();
    render(<ProjectOdion navigate={navigate} />);

    fireEvent.click(screen.getByRole("button", { name: "Personalization" }));
    expect(await screen.findByRole("heading", { name: "Personalization" })).toBeTruthy();
    expect(screen.getByText("Desktop theme & background")).toBeTruthy();
    expect(screen.getByText("Start Screen")).toBeTruthy();

    expect(DEFAULT_WALLPAPER_ID).toBe("placeholder");
    expect(
      WINDOWS_WALLPAPERS.some((w) => /^waves-/i.test(w.id) || /\bwaves\b/i.test(w.label)),
    ).toBe(false);
    expect(screen.getByRole("button", { name: "Desktop wallpaper Placeholder" })).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Desktop wallpaper Sodium Server 2027" }),
    ).toBeTruthy();

    const wallpaperToggle = screen.getByRole("switch", {
      name: "Use desktop wallpaper as Start background",
    });
    const fullscreenToggle = screen.getByRole("switch", {
      name: "Apps open from Start Screen always appear full-screen",
    });
    const liveTilesToggle = screen.getByRole("switch", {
      name: "Show Live Tiles on Start Screen",
    });

    expect(wallpaperToggle.getAttribute("aria-checked")).toBe("false");
    expect(fullscreenToggle.getAttribute("aria-checked")).toBe("false");
    expect(liveTilesToggle.getAttribute("aria-checked")).toBe("true");

    fireEvent.click(wallpaperToggle);
    fireEvent.click(fullscreenToggle);
    fireEvent.click(screen.getByRole("button", { name: "Start background color Cobalt" }));
    fireEvent.click(screen.getByRole("button", { name: "Circuits" }));

    const saved = JSON.parse(localStorage.getItem(WIN8_PERSONALIZE_STORAGE_KEY) || "{}") as {
      useDesktopWallpaper?: boolean;
      appsOpenFullscreen?: boolean;
      backgroundColor?: string;
      pattern?: string;
    };
    expect(saved.useDesktopWallpaper).toBe(true);
    expect(saved.appsOpenFullscreen).toBe(true);
    expect(saved.backgroundColor).toBe("#004b8b");
    expect(saved.pattern).toBe("circuits");
  }, 15000);

  it("renders Under construction state for remaining placeholder pages", async () => {
    const navigate = vi.fn();
    render(<ProjectOdion navigate={navigate} />);

    for (const label of ["Date and time", "Accessibility", "About Sodium"]) {
      fireEvent.click(screen.getByRole("button", { name: label }));
      expect(await screen.findByRole("heading", { name: label })).toBeTruthy();
      expect(await screen.findByText("Under construction")).toBeTruthy();
    }
  }, 15000);

  it("renders centered search box inside the window title bar portal and jumps to matched settings", async () => {
    const navigate = vi.fn();
    const titleBarCenterSlotEl = document.createElement("div");
    titleBarCenterSlotEl.setAttribute("data-window-titlebar-center", "true");
    document.body.appendChild(titleBarCenterSlotEl);

    try {
      render(
        <WindowTitleBarPortalContext.Provider
          value={{
            titleBarSlotEl: null,
            titleBarCenterSlotEl,
            isInsideWindowFrame: true,
          }}
        >
          <ProjectOdion navigate={navigate} />
        </WindowTitleBarPortalContext.Provider>,
      );

      const searchInput = titleBarCenterSlotEl.querySelector(
        'input[aria-label="Search Settings"]',
      ) as HTMLInputElement | null;
      expect(searchInput).not.toBeNull();

      fireEvent.focus(searchInput!);
      fireEvent.change(searchInput!, { target: { value: "Night light" } });

      const suggestions = await screen.findAllByRole("option", { name: /Night light/i });
      fireEvent.click(suggestions[0]!);

      expect(await screen.findByRole("slider", { name: "Display brightness" })).toBeTruthy();
    } finally {
      titleBarCenterSlotEl.remove();
    }
  }, 15000);
});
