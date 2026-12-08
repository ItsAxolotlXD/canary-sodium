// @vitest-environment jsdom
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { WindowsCharmBar } from "./WindowsCharmBar";

describe("WindowsCharmBar", () => {
  beforeEach(() => {
    localStorage.clear();
    Object.defineProperty(window, "innerWidth", { value: 1280, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 800, configurable: true });
    if (typeof globalThis.PointerEvent === "undefined") {
      globalThis.PointerEvent = MouseEvent as unknown as typeof PointerEvent;
    }
  });

  it("does not render hot corners or charm bar when Charm Bars Vive feature is disabled", () => {
    const { container } = render(
      <WindowsCharmBar
        enabled={false}
        onToggleStart={vi.fn()}
        onOpenSearch={vi.fn()}
        onOpenDevices={vi.fn()}
        onOpenSettings={vi.fn()}
      />,
    );

    expect(container.querySelector('[data-charm-hotcorner="top-right"]')).toBeNull();
    expect(container.querySelector('[data-charm-hotcorner="bottom-right"]')).toBeNull();
    expect(container.querySelector('[data-charm-bar="true"]')).toBeNull();
  });

  it("opens Windows 8 Charm Bar & Clock card when hovering top-right or bottom-right corner", () => {
    const onToggleStart = vi.fn();
    const onOpenSearch = vi.fn();
    const onOpenDevices = vi.fn();
    const onOpenSettings = vi.fn();

    const { container } = render(
      <WindowsCharmBar
        enabled
        reduceAllMotion
        onToggleStart={onToggleStart}
        onOpenSearch={onOpenSearch}
        onOpenDevices={onOpenDevices}
        onOpenSettings={onOpenSettings}
      />,
    );

    // Initially closed
    expect(screen.queryByRole("complementary", { name: "Windows 8 Charms Bar" })).toBeNull();

    // Hover top-right corner via mousemove
    fireEvent.mouseMove(window, { clientX: 1278, clientY: 4 });
    expect(screen.getByRole("complementary", { name: "Windows 8 Charms Bar" })).toBeInTheDocument();
    expect(container.querySelector('[data-charm-clock="true"]')).toBeTruthy();

    // Verify all 5 Charms buttons render
    expect(screen.getByRole("button", { name: "Search" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Share" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Devices" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Settings" })).toBeInTheDocument();

    // Close via Escape
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("complementary", { name: "Windows 8 Charms Bar" })).toBeNull();

    // Re-open via bottom-right hot corner sensor
    const bottomRightSensor = container.querySelector<HTMLElement>(
      '[data-charm-hotcorner="bottom-right"]',
    );
    expect(bottomRightSensor).toBeTruthy();
    fireEvent.mouseEnter(bottomRightSensor!);
    const bar = screen.getByRole("complementary", { name: "Windows 8 Charms Bar" });
    expect(bar).toBeInTheDocument();
    expect(bar.getAttribute("data-charm-slide")).toBe("true");

    // Close via Escape, then verify hovering anywhere along the right edge opens Charm Bar
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("complementary", { name: "Windows 8 Charms Bar" })).toBeNull();

    const rightEdgeSensor = container.querySelector<HTMLElement>('[data-charm-hotedge="right"]');
    expect(rightEdgeSensor).toBeTruthy();
    fireEvent.mouseMove(window, { clientX: 1275, clientY: 400 });
    expect(screen.getByRole("complementary", { name: "Windows 8 Charms Bar" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
  });
});
