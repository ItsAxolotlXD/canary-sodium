// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SWRConfig } from "swr";
import { DesktopWidgetsLayer } from "./DesktopWidgetsLayer";
import {
  DEFAULT_WIDGETS_PREFS,
  WIDGETS_STORAGE_KEY,
  WindowsWidgetsBoard,
  loadWidgetsPrefs,
} from "./WindowsWidgetsBoard";
import { updateGlobalSetting } from "../hooks/useSettings";
import { pinWidgetToDesktop } from "../services/desktopStore";

describe("WindowsWidgetsBoard & DesktopWidgetsLayer move and resize parity", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    updateGlobalSetting("webViewWidgetsExperience", true);
    updateGlobalSetting("reduceAllMotion", true);

    if (typeof globalThis.ResizeObserver === "undefined") {
      globalThis.ResizeObserver = class ResizeObserver {
        observe() {}
        unobserve() {}
        disconnect() {}
      };
    }
    if (typeof globalThis.PointerEvent === "undefined") {
      class MockPointerEvent extends MouseEvent {
        pointerId: number;
        constructor(type: string, params: PointerEventInit = {}) {
          super(type, params);
          this.pointerId = params.pointerId ?? 1;
        }
      }
      globalThis.PointerEvent = MockPointerEvent as unknown as typeof PointerEvent;
    }
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders normal movable and resizable widgets in WebView Widgets mode", () => {
    render(
      <SWRConfig value={{ provider: () => new Map(), isOnline: () => false }}>
        <WindowsWidgetsBoard
          isOpen={true}
          onClose={vi.fn()}
          onLaunchRoute={vi.fn()}
          channels={[]}
          onSelectChannel={vi.fn()}
        />
      </SWRConfig>,
    );

    act(() => {
      vi.advanceTimersByTime(3100);
    });

    const boardWidgets = document.querySelectorAll("[data-board-widget]");
    expect(boardWidgets.length).toBe(DEFAULT_WIDGETS_PREFS.enabledWidgets.length);

    const weatherCard = document.querySelector('[data-board-widget="weather"]') as HTMLElement;
    const clockCard = document.querySelector('[data-board-widget="clock"]') as HTMLElement;
    expect(weatherCard).toBeInTheDocument();
    expect(clockCard).toBeInTheDocument();
    expect(weatherCard.getAttribute("draggable")).toBe("true");
    expect(clockCard.getAttribute("draggable")).toBe("true");

    // Verify moving/reordering widgets via drag & drop
    const dataTransfer = {
      effectAllowed: "copyMove",
      dropEffect: "move",
      setData: vi.fn(),
      getData: vi.fn(),
    };
    fireEvent.dragStart(clockCard, { dataTransfer });
    fireEvent.dragOver(weatherCard, { dataTransfer });
    fireEvent.drop(weatherCard, { dataTransfer });
    fireEvent.dragEnd(clockCard, { dataTransfer });

    expect(loadWidgetsPrefs().enabledWidgets[0]).toBe("clock");

    // Verify resizing via widget options menu (Small / Medium / Large)
    const optionButtons = screen.getAllByRole("button", { name: "Widget options" });
    fireEvent.click(optionButtons[0]!);
    fireEvent.click(screen.getByRole("menuitemradio", { name: "Large" }));

    expect(clockCard).toHaveAttribute("data-widget-size", "large");
    expect(loadWidgetsPrefs().widgetSizes?.clock).toBe("large");

    // Verify resizing via interactive drag handle
    const seHandle = clockCard.querySelector('[data-widget-resize="se"]') as HTMLElement;
    expect(seHandle).toBeInTheDocument();
    fireEvent.pointerDown(seHandle, { button: 0, clientX: 500, clientY: 220 });
    fireEvent.pointerMove(window, { clientX: 580, clientY: 310 });
    fireEvent.pointerUp(window);

    const saved = JSON.parse(localStorage.getItem(WIDGETS_STORAGE_KEY) || "{}");
    expect(saved.widgetHeights?.clock).toBeGreaterThanOrEqual(150);
  });

  it("allows moving and resizing pinned Desktop widgets via handles and context menu", () => {
    pinWidgetToDesktop("clock", 200, 140, 1280, 720);

    render(
      <SWRConfig value={{ provider: () => new Map(), isOnline: () => false }}>
        <DesktopWidgetsLayer onLaunchRoute={vi.fn()} />
      </SWRConfig>,
    );

    const widgetEl = document.querySelector('[data-desktop-widget="true"]') as HTMLElement;
    expect(widgetEl).toBeInTheDocument();
    expect(widgetEl.style.width).toBe("272px");

    // Move widget by dragging body
    const origLeft = parseInt(widgetEl.style.left, 10);
    fireEvent.pointerDown(widgetEl, { button: 0, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(window, { clientX: 180, clientY: 140 });
    fireEvent.pointerUp(window);
    expect(parseInt(widgetEl.style.left, 10)).toBe(origLeft + 80);

    // Resize widget by dragging SE corner handle
    const seHandle = widgetEl.querySelector('[data-widget-resize="se"]') as HTMLElement;
    expect(seHandle).toBeInTheDocument();
    fireEvent.pointerDown(seHandle, { button: 0, clientX: 272, clientY: 188 });
    fireEvent.pointerMove(window, { clientX: 412, clientY: 308 });
    fireEvent.pointerUp(window);
    expect(parseInt(widgetEl.style.width, 10)).toBe(412);
    expect(parseInt(widgetEl.style.height, 10)).toBe(308);
    expect(widgetEl).toHaveAttribute("data-widget-size", "large");

    // Context menu size preset
    fireEvent.contextMenu(widgetEl, { clientX: 220, clientY: 220 });
    const smallItem = screen.getByRole("menuitem", { name: "Size: Small" });
    fireEvent.click(smallItem);
    expect(widgetEl.style.width).toBe("236px");
    expect(widgetEl).toHaveAttribute("data-widget-size", "small");
  });
});
