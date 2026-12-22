// @vitest-environment jsdom
import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProjectOdion } from "./ProjectOdion";
import { ODION_STORAGE_KEY, PC_SETTINGS_STORAGE_KEY } from "../services/odionStorage";
import { SYSTEM_SOUND_STORAGE_KEY } from "../utils/systemSounds";
import { installAddOn, reloadAddOnStoresFromStorage, uninstallAddOn } from "../services/addOnStore";

describe("ProjectOdion Date & time, Accessibility & About Sodium tabs", () => {
  beforeEach(() => {
    localStorage.clear();
    reloadAddOnStoresFromStorage();
    document.documentElement.classList.remove(
      "accessibility-high-contrast",
      "accessibility-grayscale",
    );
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
    document.documentElement.classList.remove(
      "accessibility-high-contrast",
      "accessibility-grayscale",
    );
  });

  it("migrates the old notification default to Funk and keeps other sound choices", () => {
    localStorage.setItem(
      "sodium_system_sounds_v1",
      JSON.stringify({ Notification: "default", Alert: "classic" }),
    );

    render(<ProjectOdion navigate={vi.fn()} routeState={{ appSection: "sounds" }} />);

    expect(screen.getByRole("combobox", { name: "Notification sound" })).toHaveValue("funk");
    expect(screen.getByRole("combobox", { name: "Alert sound" })).toHaveValue("classic");
    expect(JSON.parse(localStorage.getItem(SYSTEM_SOUND_STORAGE_KEY) || "{}").Notification).toBe(
      "funk",
    );
  });

  it("previews system sounds and persists the custom notification sound choice", () => {
    render(<ProjectOdion navigate={vi.fn()} routeState={{ appSection: "sounds" }} />);

    expect(screen.getByRole("heading", { name: "Sounds control panel" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Play Hardware connected sound" }),
    ).toBeInTheDocument();

    const notificationSound = screen.getByRole("combobox", { name: "Notification sound" });
    expect(notificationSound).toHaveValue("funk");
    fireEvent.change(notificationSound, {
      target: { value: "funk" },
    });

    expect(JSON.parse(localStorage.getItem(SYSTEM_SOUND_STORAGE_KEY) || "{}").Notification).toBe(
      "funk",
    );
  });

  it("renders interactive Date & time settings and persists 24-hour clock, seconds, and sync", async () => {
    render(<ProjectOdion navigate={vi.fn()} routeState={{ appSection: "datetime" }} />);

    expect(screen.getByRole("heading", { name: "Date and time" })).toBeInTheDocument();

    const use24hSwitch = screen.getByRole("switch", { name: "24-hour clock" });
    expect(use24hSwitch.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(use24hSwitch);
    expect(use24hSwitch.getAttribute("aria-checked")).toBe("true");

    const secondsSwitch = screen.getByRole("switch", { name: "Show seconds in dockbar clock" });
    fireEvent.click(secondsSwitch);
    expect(secondsSwitch.getAttribute("aria-checked")).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "Sync now" }));

    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem(ODION_STORAGE_KEY) || "{}");
      expect(saved.use24HourClock).toBe(true);
      expect(saved.showSecondsInClock).toBe(true);
      expect(typeof saved.lastTimeSyncAt).toBe("string");
      expect(saved.lastTimeSyncAt.length).toBeGreaterThan(0);
    });
  });

  it("toggles Accessibility visual filters & updates HTML classes cleanly", () => {
    render(<ProjectOdion navigate={vi.fn()} routeState={{ appSection: "accessibility" }} />);

    expect(screen.getByRole("heading", { name: "Accessibility" })).toBeInTheDocument();

    const grayscaleSwitch = screen.getByRole("switch", { name: "Grayscale color filter" });
    fireEvent.click(grayscaleSwitch);
    expect(document.documentElement.classList.contains("accessibility-grayscale")).toBe(true);

    const contrastSwitch = screen.getByRole("switch", { name: "High contrast mode" });
    fireEvent.click(contrastSwitch);
    expect(document.documentElement.classList.contains("accessibility-high-contrast")).toBe(true);

    const saved = JSON.parse(localStorage.getItem(ODION_STORAGE_KEY) || "{}");
    expect(saved.grayscaleFilter).toBe(true);
    expect(saved.highContrast).toBe(true);
  });

  it("customizes and persists the Mouse cursors page settings", () => {
    render(<ProjectOdion navigate={vi.fn()} routeState={{ appSection: "mouse-cursors" }} />);

    expect(screen.getByRole("heading", { name: "Mouse cursors" })).toBeInTheDocument();
    const cursorSwitch = screen.getByRole("switch", { name: "Use custom mouse cursor" });
    fireEvent.click(cursorSwitch);
    expect(cursorSwitch).toHaveAttribute("aria-checked", "true");

    fireEvent.change(screen.getByRole("slider", { name: "Cursor size" }), {
      target: { value: "130" },
    });
    fireEvent.change(screen.getByLabelText("Custom cursor color"), {
      target: { value: "#ff8800" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Outline cursor style/ }));

    const saved = JSON.parse(localStorage.getItem("waves_system_settings") || "{}");
    expect(saved.customMouseCursor).toBe(true);
    expect(saved.customMouseCursorSize).toBe(130);
    expect(saved.customMouseCursorColor).toBe("#ff8800");
    expect(saved.customMouseCursorStyle).toBe("outline");
  });

  it("renders About Sodium specifications and supports inline PC rename", () => {
    render(<ProjectOdion navigate={vi.fn()} routeState={{ appSection: "about-sodium" }} />);

    expect(screen.getByRole("heading", { name: "About Sodium" })).toBeInTheDocument();
    expect(screen.getByText("Device specifications")).toBeInTheDocument();
    expect(screen.getByText("Sodium specifications")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Rename this PC" }));
    const input = screen.getByLabelText("New PC name");
    fireEvent.change(input, { target: { value: "sodium-workstation" } });
    fireEvent.submit(screen.getByRole("dialog", { name: "Rename your PC" }));

    const savedPc = JSON.parse(localStorage.getItem(PC_SETTINGS_STORAGE_KEY) || "{}");
    expect(savedPc.deviceName).toBe("sodium-workstation");
    expect(screen.getAllByText("sodium-workstation").length).toBeGreaterThan(0);
  });

  it("renders Insider Program tab above About Sodium with Introduction blocks and Vive Features toggles", async () => {
    const { getViveFeatures } = await import("../utils/viveFeatures");
    const viveFeatures = getViveFeatures();

    render(<ProjectOdion navigate={vi.fn()} routeState={{ appSection: "insider-program" }} />);

    expect(screen.getByRole("heading", { name: "Insider Program" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Introduction" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "What is Sodium Insider Program" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/The Sodium Insider Program is an open testing program/i),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Functional purpose" })).toBeInTheDocument();
    expect(screen.getByText(/Early access to new stuff:/i)).toBeInTheDocument();
    expect(screen.getByText(/Feedback are welcome:/i)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Have I joined Sodium Insider Program yet?" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Great, you have joined Sodium Insider Program and currently running the latest build of Sodium!",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Vive Features" })).toBeInTheDocument();

    // Verify sidebar places Insider Program directly above About Sodium
    const navButtons = screen.getAllByRole("button");
    const insiderIndex = navButtons.findIndex((b) => b.textContent?.includes("Insider Program"));
    const aboutIndex = navButtons.findIndex((b) => b.textContent?.includes("About Sodium"));
    expect(insiderIndex).toBeGreaterThan(-1);
    expect(aboutIndex).toBeGreaterThan(insiderIndex);

    // Verify all Vive features are shown as toggle switches and can be toggled
    for (const feat of viveFeatures) {
      expect(screen.getByRole("switch", { name: feat.name })).toBeInTheDocument();
    }

    const firstFeature = viveFeatures[0]!;
    const firstSwitch = screen.getByRole("switch", { name: firstFeature.name });
    const initialChecked = firstSwitch.getAttribute("aria-checked") === "true";
    fireEvent.click(firstSwitch);
    expect(firstSwitch.getAttribute("aria-checked")).toBe(String(!initialChecked));
  });

  it("filters Vive Features by feature name or 8-digit velocity ID and toggles Settings Immersive & Charm Bars", () => {
    render(<ProjectOdion navigate={vi.fn()} routeState={{ appSection: "insider-program" }} />);

    const searchInput = screen.getByLabelText("Search Vive Features");
    expect(searchInput).toBeInTheDocument();

    expect(screen.getByRole("switch", { name: "Settings Immersive" })).toBeInTheDocument();
    expect(screen.getByRole("switch", { name: "Charm Bars" })).toBeInTheDocument();

    // Search by feature name
    fireEvent.change(searchInput, { target: { value: "Charm Bars" } });
    expect(screen.getByRole("switch", { name: "Charm Bars" })).toBeInTheDocument();
    expect(screen.queryByRole("switch", { name: "Settings Immersive" })).toBeNull();

    // Clear search
    fireEvent.click(screen.getByRole("button", { name: "Clear Vive Features search" }));
    expect(screen.getByRole("switch", { name: "Settings Immersive" })).toBeInTheDocument();

    // Search by 8-digit velocity ID for Settings Immersive (93847125)
    fireEvent.change(searchInput, { target: { value: "93847125" } });
    const immersiveSwitch = screen.getByRole("switch", { name: "Settings Immersive" });
    expect(immersiveSwitch).toBeInTheDocument();
    expect(screen.queryByRole("switch", { name: "Charm Bars" })).toBeNull();

    expect(immersiveSwitch.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(immersiveSwitch);
    expect(immersiveSwitch.getAttribute("aria-checked")).toBe("true");
  });

  it("shows Add-ons customization studio in Project Odion only after installing Sodium Ultimate Customization Tool", async () => {
    const { unmount } = render(
      <ProjectOdion navigate={vi.fn()} routeState={{ appSection: "addons" }} />,
    );
    expect(
      screen.queryByRole("heading", { name: "Add-ons — Ultimate Customization Tool" }),
    ).toBeNull();
    unmount();

    installAddOn("addon-ultimate-customization");
    render(
      <ProjectOdion navigate={vi.fn()} routeState={{ appSection: "addons", sectionNonce: 2 }} />,
    );

    expect(
      await screen.findByRole("heading", { name: "Add-ons — Ultimate Customization Tool" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Dockbar" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Start Menu" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "App Icons" })).toBeInTheDocument();

    uninstallAddOn("addon-ultimate-customization");
  });
});
