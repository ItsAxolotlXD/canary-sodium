// @vitest-environment jsdom
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { START_APPS } from "../data/startApps";
import { resetGlobalSettingsToDefault, updateGlobalSetting } from "../hooks/useSettings";
import { PC_SETTINGS_STORAGE_KEY } from "../services/odionStorage";
import {
  getEffectiveDefaultSettingsRoute,
  getOpenDefaultRoute,
  getOpenDefaultsState,
} from "../services/openDefaultsStore";
import { WindowFrame } from "../components/WindowFrame";
import { SettingsUwp } from "./SettingsUwp";
import { installAddOn, reloadAddOnStoresFromStorage, uninstallAddOn } from "../services/addOnStore";

const readSystemSettings = () =>
  JSON.parse(localStorage.getItem("waves_system_settings") || "{}") as Record<string, unknown>;

describe("Settings (UWP) & Settings Immersive gating", () => {
  beforeEach(() => {
    localStorage.clear();
    resetGlobalSettingsToDefault();
    reloadAddOnStoresFromStorage();
    if (typeof globalThis.PointerEvent === "undefined") {
      globalThis.PointerEvent = MouseEvent as unknown as typeof PointerEvent;
    }
    if (typeof globalThis.ResizeObserver === "undefined") {
      globalThis.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      };
    }
  });

  afterEach(() => {
    localStorage.clear();
    resetGlobalSettingsToDefault();
  });

  it("gates app-settings-uwp behind the settingsImmersive Vive feature", () => {
    const entry = START_APPS.find((a) => a.id === "app-settings-uwp");
    expect(entry).toBeDefined();
    expect(entry?.label).toBe("Settings (UWP)");
    expect(entry?.route).toBe("/settings-uwp");
    expect(entry?.requiresSetting).toBe("settingsImmersive");
    expect(entry?.keywords).toContain("settngs");
  });

  it("opens Windows 10 settings and reuses the existing settings controls and search", () => {
    const entry = START_APPS.find((app) => app.id === "app-settings-uwp2");
    expect(entry?.route).toBe("/settings-uwp2");
    render(<SettingsUwp navigate={vi.fn()} variant="windows10" />);
    expect(screen.getByRole("heading", { name: "Windows Settings" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Privacy Location/ }));
    const toggle = screen.getByRole("switch", { name: "SmartScreen Filter" });
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-checked", "false");
    fireEvent.click(screen.getByRole("button", { name: "Back to Windows Settings" }));
    fireEvent.change(screen.getByLabelText("Find a setting"), { target: { value: "bluetooth" } });
    fireEvent.click(screen.getByRole("button", { name: /Bluetooth & peripherals/ }));
    expect(screen.getByRole("heading", { name: "Bluetooth & devices" })).toBeInTheDocument();
  });

  it("renders Windows 8 PC settings Personalization root overview and supports drill-down & back navigation", () => {
    const { container } = render(<SettingsUwp navigate={vi.fn()} />);

    expect(screen.getByText("PC settings")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Personalization" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Personalise" })).toBeNull();
    expect(screen.getByRole("button", { name: "Personalization" })).toBeInTheDocument();
    expect(screen.getByText("Lock screen")).toBeInTheDocument();
    expect(screen.getByText("Account picture")).toBeInTheDocument();
    expect(screen.getByText("Picture password")).toBeInTheDocument();

    // About PC Settings is no longer top-level
    expect(screen.queryByRole("button", { name: "About PC Settings" })).toBeNull();

    // Navigate into Privacy -> Privacy & Security toggles
    fireEvent.click(screen.getByRole("button", { name: "Privacy" }));
    expect(screen.getByRole("heading", { name: "Privacy & Security" })).toBeInTheDocument();
    expect(screen.getByText("Sodium Security — Protected")).toBeInTheDocument();
    const smartScreenSwitch = screen.getByRole("switch", {
      name: "SmartScreen Filter",
    });
    expect(smartScreenSwitch.getAttribute("aria-checked")).toBe("true");
    fireEvent.click(smartScreenSwitch);
    expect(smartScreenSwitch.getAttribute("aria-checked")).toBe("false");

    // Go back to root PC settings & verify circular Back button + sharp-cornered MetroSwitch
    const backBtn = screen.getByRole("button", { name: "Back to PC settings" });
    expect(backBtn.className).toContain("rounded-full");
    expect(smartScreenSwitch.className).toContain("rounded-none");
    expect(container.querySelector('[data-settings-uwp-page="privacy:general"]')).toBeTruthy();
    fireEvent.click(backBtn);
    expect(screen.getByRole("heading", { name: "Personalization" })).toBeInTheDocument();

    // Navigate into Accounts -> Sign-in options
    fireEvent.click(screen.getByRole("button", { name: "Accounts" }));
    fireEvent.click(screen.getByRole("button", { name: "Sign-in options" }));
    expect(screen.getByRole("heading", { name: "Password" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Picture password" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "PIN" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Password policy" })).toBeInTheDocument();
  });

  it("exposes Optional Features in both Search and apps and Update and recovery and syncs Legacy 2 options", () => {
    updateGlobalSetting("settingsImmersive", true);
    render(<SettingsUwp navigate={vi.fn()} />);

    // Display & Storage + Power mode from Legacy 2
    fireEvent.click(screen.getByRole("button", { name: "PC and devices" }));
    expect(screen.getByLabelText("Display scale")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Clean temporary files" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Power and audio" }));
    const powerMode = screen.getByLabelText("Power mode") as HTMLSelectElement;
    fireEvent.change(powerMode, { target: { value: "Best performance" } });
    expect(JSON.parse(localStorage.getItem(PC_SETTINGS_STORAGE_KEY) || "{}").powerMode).toBe(
      "Best performance",
    );

    // Rename PC inside PC and devices -> PC info
    fireEvent.click(screen.getByRole("button", { name: "PC info" }));
    fireEvent.click(screen.getByRole("button", { name: "Rename PC" }));

    const input = screen.getByDisplayValue("vm-w11-ssd");
    fireEvent.change(input, { target: { value: "Win8-Tablet" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    const savedPc = JSON.parse(localStorage.getItem(PC_SETTINGS_STORAGE_KEY) || "{}");
    expect(savedPc.deviceName).toBe("Win8-Tablet");

    // Search and apps -> Optional Features
    fireEvent.click(screen.getByRole("button", { name: "Back to PC settings" }));
    fireEvent.click(screen.getByRole("button", { name: "Search and apps" }));
    expect(screen.getByRole("button", { name: "Gaming" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Optional Features" }));
    expect(screen.getByRole("heading", { name: "Optional Features" })).toBeInTheDocument();

    // Update and recovery -> Optional Features search by ID
    fireEvent.click(screen.getByRole("button", { name: "Back to PC settings" }));
    fireEvent.click(screen.getByRole("button", { name: "Update and recovery" }));
    fireEvent.click(screen.getByRole("button", { name: "Optional Features" }));

    const viveSearch = screen.getByLabelText("Search Optional Vive Features in Settings UWP");
    fireEvent.change(viveSearch, { target: { value: "94726183" } });
    const charmSwitch = screen.getByRole("switch", { name: "Charm Bars" });
    expect(charmSwitch).toBeInTheDocument();
    expect(charmSwitch.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(charmSwitch);
    expect(charmSwitch.getAttribute("aria-checked")).toBe("true");
  });

  it("lets users configure Open defaults for Settings (WinUI, UWP, Legacy), Start experience, and multi-version apps", () => {
    updateGlobalSetting("settingsImmersive", false);
    render(<SettingsUwp navigate={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Search and apps" }));
    fireEvent.click(screen.getByRole("button", { name: "Open defaults" }));
    expect(screen.getByRole("heading", { name: "Open defaults" })).toBeInTheDocument();

    // Start experience switching between Start Menu (default) and Start Screen (Windows 8)
    const startSelect = screen.getByLabelText("Start experience") as HTMLSelectElement;
    expect(Array.from(startSelect.options).map((o) => o.textContent)).toEqual([
      "Start Menu (default)",
      "Start Screen (Windows 8)",
    ]);

    fireEvent.change(startSelect, { target: { value: "start-menu" } });
    expect(readSystemSettings().startScreen).toBe(false);
    fireEvent.change(startSelect, { target: { value: "start-screen" } });
    expect(readSystemSettings().startScreen).toBe(true);

    // Default Settings has unified 3 options (Legacy 1 & 2 merged into Settings (Legacy))
    const settingsSelect = screen.getByLabelText("Default Settings") as HTMLSelectElement;
    expect(Array.from(settingsSelect.options).map((o) => o.textContent)).toEqual([
      "Settings (WinUI - default)",
      "Settings (UWP)",
      "Settings (Legacy)",
    ]);

    fireEvent.change(settingsSelect, { target: { value: "/pc-settings" } });
    expect(getEffectiveDefaultSettingsRoute(false)).toBe("/pc-settings");

    fireEvent.change(settingsSelect, { target: { value: "/settings-uwp" } });
    expect(getEffectiveDefaultSettingsRoute(false)).toBe("/settings-uwp");
    expect(readSystemSettings().settingsImmersive).toBe(true);

    // Other multi-version app defaults update store
    const filesSelect = screen.getByLabelText("Default File explorer") as HTMLSelectElement;
    fireEvent.change(filesSelect, { target: { value: "/files-new" } });
    expect(getOpenDefaultRoute("files")).toBe("/files-new");
  });

  it("supports Recover & Reset Sodium to defaults and renders About PC Settings inside Update and recovery", () => {
    updateGlobalSetting("charmBars", true);
    updateGlobalSetting("theme", "light");
    updateGlobalSetting("settingsImmersive", true);

    render(<SettingsUwp navigate={vi.fn()} />);

    // Change an Open default first
    fireEvent.click(screen.getByRole("button", { name: "Search and apps" }));
    fireEvent.click(screen.getByRole("button", { name: "Open defaults" }));
    fireEvent.change(screen.getByLabelText("Default Settings"), {
      target: { value: "/pc-settings" },
    });
    expect(getOpenDefaultsState().settings).toBe("/pc-settings");

    // Navigate to Update and recovery -> Recovery and reset Sodium to defaults
    fireEvent.click(screen.getByRole("button", { name: "Back to PC settings" }));
    fireEvent.click(screen.getByRole("button", { name: "Update and recovery" }));
    fireEvent.click(screen.getByRole("button", { name: "Recovery" }));

    fireEvent.click(screen.getByRole("button", { name: "Reset Sodium to defaults" }));
    expect(screen.getByText("Confirm Sodium factory reset")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Confirm reset" }));

    expect(readSystemSettings().charmBars).toBe(false);
    expect(readSystemSettings().theme).toBe("dark");
    expect(getOpenDefaultsState().settings).toBe("/project-odion");
    expect(getOpenDefaultsState().settingsExplicit).toBe(false);

    // Navigate to About PC Settings inside Update and recovery
    fireEvent.click(screen.getByRole("button", { name: "About PC Settings" }));
    expect(
      screen.getByRole("heading", { level: 2, name: "About PC Settings" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Settings (UWP)")).toBeInTheDocument();
    expect(screen.getByText("Version 8.261209.0324")).toBeInTheDocument();
  });

  it("opens full-screen edge-to-edge without padding gaps and reduced Metro pull bar height in WindowFrame", () => {
    const onToggleMaximize = vi.fn();
    const { container } = render(
      <WindowFrame
        tab={{
          id: "win-settings-uwp",
          title: "Settings (UWP)",
          route: "/settings-uwp",
        }}
        windowState={{
          x: 100,
          y: 80,
          width: 980,
          height: 660,
          isMinimized: false,
          isMaximized: true,
          isMetroFullscreen: true,
          zIndex: 60,
        }}
        isActive
        sidebarOffset={0}
        isRightSidebar={false}
        onFocus={vi.fn()}
        onClose={vi.fn()}
        onMinimize={vi.fn()}
        onToggleMaximize={onToggleMaximize}
        onUpdateBounds={vi.fn()}
      >
        <div data-testid="uwp-full-body">Settings UWP Window</div>
      </WindowFrame>,
    );

    const dialog = container.querySelector('[data-window-frame="true"]');
    expect(dialog?.getAttribute("data-metro-fullscreen")).toBe("true");
    const pullBar = container.querySelector('[data-metro-pull-close-zone="true"]');
    expect(pullBar?.className).toContain("h-[16px]");
    const contentArea = container.querySelector(".window-content-area");
    expect(contentArea?.className).toContain("p-0");
    expect(contentArea?.innerHTML).not.toContain("max-w-7xl");
    expect(screen.getByRole("button", { name: "Minimize Settings (UWP)" })).toBeInTheDocument();
    const restoreButton = screen.getByRole("button", { name: "Restore Settings (UWP)" });
    expect(restoreButton).toBeInTheDocument();
    fireEvent.click(restoreButton);
    expect(onToggleMaximize).toHaveBeenCalledTimes(1);
  });

  it("adds OOBE selector to Open defaults, Launch Out-of-Box Experience in Recovery, white square Find a setting box, and transparent Optional Features search", () => {
    const onRestartOobe = vi.fn();
    render(<SettingsUwp navigate={vi.fn()} onRestartOobe={onRestartOobe} />);

    // Open "Find a setting" search box and verify square 0px corners + white background
    fireEvent.click(screen.getByRole("button", { name: "Search settings" }));
    const findInput = screen.getByPlaceholderText("Find a setting");
    expect(findInput.className).toContain("rounded-none");
    expect(findInput.className).toContain("bg-white");

    // Close search box and verify Optional Features search bar has transparent background
    fireEvent.click(screen.getByRole("button", { name: "Close settings search" }));
    fireEvent.click(screen.getByRole("button", { name: "Search and apps" }));
    fireEvent.click(screen.getByRole("button", { name: "Optional Features" }));
    const optSearch = screen.getByLabelText("Search Optional Vive Features in Settings UWP");
    expect(optSearch.className).toContain("bg-transparent");
    expect(optSearch.parentElement?.className).toContain("bg-transparent");

    // Open defaults -> Out-of-Box Experience (OOBE) defaults to Fluent style and switches to Metro style
    fireEvent.click(screen.getByRole("button", { name: "Open defaults" }));
    const oobeSelect = screen.getByLabelText("Out-of-Box Experience (OOBE)") as HTMLSelectElement;
    expect(oobeSelect.value).toBe("fluent");
    expect(screen.getByRole("option", { name: "Metro style" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Fluent style" })).toBeInTheDocument();

    fireEvent.change(oobeSelect, { target: { value: "metro" } });
    expect(readSystemSettings().metroOobe).toBe(true);

    // Update and recovery -> Recovery -> Launch Out-of-Box Experience
    fireEvent.click(screen.getByRole("button", { name: "Back to PC settings" }));
    fireEvent.click(screen.getByRole("button", { name: "Update and recovery" }));
    fireEvent.click(screen.getByRole("button", { name: "Recovery" }));
    fireEvent.click(screen.getByRole("button", { name: "Launch Out-of-Box Experience" }));
    expect(onRestartOobe).toHaveBeenCalledWith("metro");
  });

  it("shows Add-ons category in Settings (UWP) only when Sodium Ultimate Customization Tool is installed", () => {
    const { rerender } = render(<SettingsUwp navigate={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Add-ons" })).toBeNull();

    installAddOn("addon-ultimate-customization");
    rerender(<SettingsUwp navigate={vi.fn()} />);

    const addOnsBtn = screen.getByRole("button", { name: "Add-ons" });
    expect(addOnsBtn).toBeInTheDocument();
    fireEvent.click(addOnsBtn);
    expect(
      screen.getByRole("heading", { name: "Add-ons — Ultimate Customization Tool" }),
    ).toBeInTheDocument();

    uninstallAddOn("addon-ultimate-customization");
  });
});
