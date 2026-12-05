import React from "react";
import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { RegistryEditor } from "./RegistryEditor";
import { updateGlobalSetting } from "../hooks/useSettings";
import { getViveFeatureId } from "../utils/viveFeatures";

function readStoredNewFluentIcons(): boolean {
  const raw = localStorage.getItem("waves_system_settings");
  if (!raw) return false;
  return Boolean((JSON.parse(raw) as { newFluentIcons?: boolean }).newFluentIcons);
}

describe("RegistryEditor ViveFeatures live bridge", () => {
  afterEach(() => {
    cleanup();
    act(() => {
      updateGlobalSetting("newFluentIcons", false);
    });
  });

  it("exposes HKEY_LOCAL_MACHINE\\System\\Controls\\Features\\ViveFeatures and toggles NewFluentIcons live", () => {
    render(<RegistryEditor />);

    const addressInput = screen.getByLabelText("Registry path") as HTMLInputElement;
    fireEvent.change(addressInput, {
      target: { value: "HKEY_LOCAL_MACHINE\\System\\Controls\\Features\\ViveFeatures" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Go" }));

    expect(screen.getByText("NewFluentIcons")).toBeInTheDocument();
    const expectedId = getViveFeatureId("newFluentIcons") ?? "";
    expect(expectedId).toMatch(/^\d{8}$/);
    expect(screen.getByText(expectedId)).toBeInTheDocument();

    const toggleBtn = screen.getByRole("button", { name: "Toggle NewFluentIcons" });
    expect(toggleBtn).toHaveTextContent("Off");

    fireEvent.click(toggleBtn);
    expect(readStoredNewFluentIcons()).toBe(true);
    expect(screen.getByRole("button", { name: "Toggle NewFluentIcons" })).toHaveTextContent("On");

    fireEvent.click(screen.getByRole("button", { name: "Toggle NewFluentIcons" }));
    expect(readStoredNewFluentIcons()).toBe(false);
  });
});
