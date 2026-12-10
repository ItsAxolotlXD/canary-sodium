// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SodiumStore } from "./SodiumStore";
import { WindowAppSidebar } from "../components/WindowAppSidebar";
import { START_APPS } from "../data/startApps";
import {
  NOT_PREINSTALLED_APP_IDS,
  PROTECTED_APP_IDS,
  getUninstalledAppIds,
  isAppUninstalled,
  isAppUninstallable,
  resetToDefaultApps,
  uninstallApp,
} from "../services/appInstallStore";
import { reloadAddOnStoresFromStorage } from "../services/addOnStore";
import { resetGlobalSettingsToDefault } from "../hooks/useSettings";
import { getAppGroup, getAppLaunchRoute, isSingleInstanceApp } from "../utils/windowInstances";
import { getStartAppIdForRoute } from "../components/StartAppIcons";

describe("SodiumStore", () => {
  beforeEach(() => {
    localStorage.clear();
    resetGlobalSettingsToDefault();
    resetToDefaultApps();
    reloadAddOnStoresFromStorage();
    if (typeof globalThis.ResizeObserver === "undefined") {
      globalThis.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      };
    }
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("registers Sodium Store as a protected system app and applies the 4 app renames", () => {
    const storeEntry = START_APPS.find((a) => a.id === "app-store");
    expect(storeEntry?.label).toBe("Sodium Store");
    expect(storeEntry?.route).toBe("/store");
    expect(PROTECTED_APP_IDS.has("app-store")).toBe(true);
    expect(storeEntry && isAppUninstallable(storeEntry)).toBe(false);

    expect(getStartAppIdForRoute("/store")).toBe("app-store");
    expect(getAppGroup("/store")).toBe("store");
    expect(getAppLaunchRoute("/store")).toBe("/store");
    expect(isSingleInstanceApp("/store")).toBe(true);

    // Protected system apps ignore uninstall calls
    uninstallApp("app-store");
    expect(isAppUninstalled("app-store")).toBe(false);

    // 4 renamed apps
    expect(START_APPS.find((a) => a.id === "app-file-explorer")?.label).toBe("Flow Explorer");
    expect(START_APPS.find((a) => a.id === "app-files-new")?.label).toBe("Flow");
    expect(START_APPS.find((a) => a.id === "app-notepad")?.label).toBe("Slateboard");
    expect(START_APPS.find((a) => a.id === "app-text-detector")?.label).toBe("Screensight");
  });

  it("marks all 24 optional apps as not pre-installed by default while keeping core system apps installed", () => {
    const expectedNotPreinstalled = [
      "app-calculator",
      "app-camera",
      "app-clock",
      "app-craftmine",
      "app-design-next-iphone",
      "app-eaglercraft",
      "app-files-new",
      "app-google-workspace",
      "app-html-writer",
      "app-infinite-crafts",
      "app-draws",
      "app-notes",
      "app-notepad",
      "app-photopea",
      "app-photos",
      "app-sandbox",
      "app-screenbox",
      "app-spotify",
      "app-text-detector",
      "app-watch",
      "app-weather",
      "app-what-beats-rock",
      "app-winui3",
      "app-yt-quicksaves",
    ];
    expect(NOT_PREINSTALLED_APP_IDS).toEqual(expectedNotPreinstalled);

    const uninstalled = getUninstalledAppIds();
    for (const id of expectedNotPreinstalled) {
      expect(uninstalled).toContain(id);
      expect(isAppUninstalled(id)).toBe(true);
    }

    expect(isAppUninstalled("app-store")).toBe(false);
    expect(isAppUninstalled("app-file-explorer")).toBe(false);
    expect(isAppUninstalled("app-project-odion")).toBe(false);
    expect(isAppUninstalled("app-task-manager")).toBe(false);
    expect(isAppUninstalled("app-direct-command")).toBe(false);
  });

  it("renders the exact WinUI 3 Store sidebar layout and search bar", () => {
    const navigate = vi.fn();
    render(
      <WindowAppSidebar
        currentRoute="/store"
        routeState={{ appSection: "home" }}
        appTitle="Sodium Store"
        navigate={navigate}
        channels={[]}
        searchQuery=""
        searchPlaceholder="Search on store"
        onSearchChange={vi.fn()}
      />,
    );

    expect(screen.getByPlaceholderText("Search on store")).toBeTruthy();

    const sidebarButtons = screen
      .getAllByRole("button")
      .map((btn) => btn.textContent?.trim())
      .filter(Boolean);

    expect(sidebarButtons).toEqual([
      "Home",
      "Creators",
      "Games",
      "Essentials",
      "Productivity",
      "Entertainment",
      "Add-ons",
      "Get app updates",
      "Settings",
    ]);

    fireEvent.click(screen.getByRole("button", { name: "Creators" }));
    expect(navigate).toHaveBeenCalledWith(
      "/store",
      expect.objectContaining({ appSection: "creators" }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Add-ons" }));
    expect(navigate).toHaveBeenCalledWith(
      "/store",
      expect.objectContaining({ appSection: "addons" }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Games" }));
    expect(navigate).toHaveBeenCalledWith(
      "/store",
      expect.objectContaining({ appSection: "games" }),
    );
  });

  it("supports installing uninstalled apps and keeps Sodium Store non-uninstallable in updates view", async () => {
    vi.useFakeTimers();
    const navigate = vi.fn();

    const { rerender } = render(<SodiumStore navigate={navigate} searchQuery="" />);

    // Slateboard starts uninstalled and can be installed via Get button
    const getSlateboardBtn = screen.getByRole("button", { name: "Get Slateboard" });
    fireEvent.click(getSlateboardBtn);

    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(isAppUninstalled("app-notepad")).toBe(false);

    vi.useRealTimers();

    // Switch to Get app updates view and verify Sodium Store uninstall button is disabled
    rerender(
      <SodiumStore
        navigate={navigate}
        routeState={{ appSection: "updates", sectionNonce: 1 }}
        searchQuery=""
      />,
    );

    const uninstallStoreBtn = (await screen.findByRole("button", {
      name: "Uninstall Sodium Store",
    })) as HTMLButtonElement;
    expect(uninstallStoreBtn.disabled).toBe(true);

    // Search filters catalog
    rerender(<SodiumStore navigate={navigate} searchQuery="Screensight" />);
    expect(await screen.findByRole("button", { name: "Get Screensight" })).toBeTruthy();
  });

  it("renders Feedback-style Settings layout with General theme radios, Advanced options checkboxes, and collapsible About card", async () => {
    const navigate = vi.fn();
    const { container } = render(
      <SodiumStore
        navigate={navigate}
        routeState={{ appSection: "settings", sectionNonce: 1 }}
        searchQuery=""
      />,
    );

    expect(container.querySelector('[data-store-tab-panel="store-tab-settings"]')).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Settings" })).toBeTruthy();
    expect(screen.getByRole("radiogroup", { name: "General theme" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Light" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Dark" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Advanced options" })).toBeTruthy();
    expect(screen.getAllByRole("checkbox")).toHaveLength(3);
    expect(screen.getByRole("heading", { name: "App library & data" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "About" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Sodium Store/i }));
    expect(
      await screen.findByRole("button", { name: /Manage apps in Project Odion/i }),
    ).toBeTruthy();
  });

  it("registers the 8 new embedded web apps and Sandbox VM as Store-installable", async () => {
    const expectedNewApps: Array<{ id: string; route: string }> = [
      { id: "app-what-beats-rock", route: "/what-beats-rock" },
      { id: "app-yt-quicksaves", route: "/yt-quicksaves" },
      { id: "app-infinite-crafts", route: "/infinite-crafts" },
      { id: "app-design-next-iphone", route: "/design-next-iphone" },
      { id: "app-sandbox", route: "/sandbox" },
      { id: "app-spotify", route: "/spotify" },
      { id: "app-eaglercraft", route: "/eaglercraft" },
      { id: "app-google-workspace", route: "/google-workspace" },
    ];

    for (const entry of expectedNewApps) {
      expect(START_APPS.some((a) => a.id === entry.id && a.route === entry.route)).toBe(true);
      expect(getStartAppIdForRoute(entry.route)).toBe(entry.id);
      expect(isAppUninstalled(entry.id)).toBe(true);
    }

    expect(isSingleInstanceApp("/sandbox")).toBe(true);

    const navigate = vi.fn();
    render(<SodiumStore navigate={navigate} searchQuery="Sandbox" />);
    expect(await screen.findByRole("button", { name: "Get Sandbox" })).toBeTruthy();
  });

  it("registers Element Browser, Cleanup & Recover Drives, Registry Editor, Local Security Policy, and Control Panel as preinstalled apps", () => {
    const newSystemApps = [
      { id: "app-element", route: "/element" },
      { id: "app-cleanup-recovery", route: "/cleanup-recovery" },
      { id: "app-registry-editor", route: "/registry-editor" },
      { id: "app-local-security-policy", route: "/local-security-policy" },
      { id: "app-control-panel", route: "/control-panel" },
    ];
    for (const app of newSystemApps) {
      expect(START_APPS.some((a) => a.id === app.id && a.route === app.route)).toBe(true);
      expect(getStartAppIdForRoute(app.route)).toBe(app.id);
      expect(isAppUninstalled(app.id)).toBe(false);
    }
  });

  it("shows Under construction - Creators feature is coming soon when joining Creators tab", async () => {
    render(
      <SodiumStore
        navigate={vi.fn()}
        routeState={{ appSection: "creators", sectionNonce: 1 }}
        searchQuery=""
      />,
    );

    expect(screen.getByRole("heading", { name: "Creators" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Join as creator" }));
    expect(
      await screen.findByText("Under construction - Creators feature is coming soon"),
    ).toBeInTheDocument();
  });

  it("renders all 4 Add-ons in Store Add-ons page and toggles Velocity packs on install/uninstall", () => {
    render(
      <SodiumStore
        navigate={vi.fn()}
        routeState={{ appSection: "addons", sectionNonce: 1 }}
        searchQuery=""
      />,
    );

    expect(screen.getByText("Windows 8 MetroUI Experience Pack")).toBeInTheDocument();
    expect(screen.getByText("Windows Sun Valley Experience Pack")).toBeInTheDocument();
    expect(screen.getByText("Sodium Ultimate Customization Tool")).toBeInTheDocument();
    expect(screen.getByText("Christmas Holiday Celebration Pack")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Install Windows 8 MetroUI Experience Pack" }),
    );
    let sys = JSON.parse(localStorage.getItem("waves_system_settings") || "{}") as Record<
      string,
      unknown
    >;
    expect(sys.startScreen).toBe(true);
    expect(sys.metroDialog).toBe(true);
    expect(sys.settingsImmersive).toBe(true);
    expect(sys.charmBars).toBe(true);
    expect(sys.metroOobe).toBe(true);

    fireEvent.click(
      screen.getByRole("button", { name: "Install Windows Sun Valley Experience Pack" }),
    );
    sys = JSON.parse(localStorage.getItem("waves_system_settings") || "{}") as Record<
      string,
      unknown
    >;
    expect(sys.sunValleyLayout).toBe(true);
    expect(sys.fluentMenu).toBe(true);
    expect(sys.coloredTiles).toBe(true);
    expect(sys.newPowerScreenLayout).toBe(true);
  });
});
