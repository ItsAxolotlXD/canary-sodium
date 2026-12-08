// @vitest-environment jsdom
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS, resetGlobalSettingsToDefault } from "../hooks/useSettings";
import { getViveFeatures, searchViveFeatures } from "../utils/viveFeatures";
import { SparkleOOBE } from "./SparkleOOBE";

describe("Metro OOBE Vive velocity & Windows 8 OOBE wizard", () => {
  beforeEach(() => {
    localStorage.clear();
    resetGlobalSettingsToDefault();
  });

  afterEach(() => {
    localStorage.clear();
    resetGlobalSettingsToDefault();
  });

  it("enables Metro OOBE by default and registers it in Vive features", () => {
    expect(DEFAULT_SETTINGS.metroOobe).toBe(true);
    const features = getViveFeatures();
    const metroOobe = features.find((f) => f.key === "metroOobe");
    expect(metroOobe).toBeDefined();
    expect(metroOobe?.name).toBe("Metro OOBE");
    expect(metroOobe?.id).toMatch(/^\d{8}$/);
    expect(searchViveFeatures("Metro OOBE").some((f) => f.key === "metroOobe")).toBe(true);
  });

  it("switches to Windows 11 Fluent OOBE when styleOverride='fluent' is passed", () => {
    render(<SparkleOOBE isOpen styleOverride="fluent" onComplete={vi.fn()} />);
    expect(document.querySelector("#sparkle-oobe-root[data-metro-oobe='true']")).toBeNull();
    expect(screen.getByText("Choose app theme preferences")).toBeInTheDocument();
  });

  it("renders Windows 8 Metro OOBE by default with Personalize, Express Settings, Account, and existing setup steps", async () => {
    render(<SparkleOOBE isOpen onComplete={vi.fn()} />);

    const root = document.querySelector("#sparkle-oobe-root[data-metro-oobe='true']");
    expect(root).toBeTruthy();

    // Step 1: Personalize
    expect(screen.getByRole("heading", { name: "Personalize" })).toBeInTheDocument();
    const pcNameInput = screen.getByLabelText("PC name") as HTMLInputElement;
    fireEvent.change(pcNameInput, { target: { value: "Surface-Win8" } });
    fireEvent.click(screen.getByRole("radio", { name: "Teal" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    // Step 2: Settings / Express settings (+ inline Customize)
    expect(await screen.findByRole("heading", { name: "Settings" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Express settings" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Customize" }));
    expect(screen.getByRole("heading", { name: "Customize" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    // Step 3: Existing OOBE theme step
    expect(
      await screen.findByRole("heading", { name: "Choose app theme preferences" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    // Step 4: Existing OOBE action step
    expect(
      await screen.findByRole("heading", { name: "Choose what you want to do" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    // Step 5: Your account
    expect(await screen.findByRole("heading", { name: "Your account" })).toBeInTheDocument();
    expect(screen.getByLabelText("User name")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(screen.getByLabelText("Reenter password")).toBeInTheDocument();
    expect(screen.getByLabelText("Password hint")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("User name"), { target: { value: "John" } });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    // Step 6: License terms
    expect(
      await screen.findByRole("heading", { name: "Applicable notices and license terms" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Accept" }));

    // Step 7: Thank you screen
    expect(
      await screen.findByRole("heading", { name: "Thank you for choosing Sodium!" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/John · Surface-Win8/)).toBeInTheDocument();
  });
});
