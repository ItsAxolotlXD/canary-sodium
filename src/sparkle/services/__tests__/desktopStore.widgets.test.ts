// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import {
  DESKTOP_WIDGETS_KEY,
  loadDesktopWidgets,
  moveDesktopWidget,
  pinWidgetToDesktop,
  resizeDesktopWidget,
  setDesktopWidgetSizePreset,
} from "../desktopStore";

describe("desktopStore pinned widgets", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("pins, moves, resizes, and applies size presets for desktop widgets", () => {
    const pinned = pinWidgetToDesktop("clock", 300, 200, 1280, 720);
    expect(pinned).toHaveLength(1);
    const widget = pinned[0]!;
    expect(widget.widgetId).toBe("clock");

    const moved = moveDesktopWidget(widget.id, 420, 260, 1280, 720);
    expect(moved[0]?.x).toBe(420);
    expect(moved[0]?.y).toBe(260);

    const resized = resizeDesktopWidget(widget.id, 460, 310, 1280, 720);
    expect(resized[0]?.width).toBe(460);
    expect(resized[0]?.height).toBe(310);
    expect(resized[0]?.size).toBe("large");

    const clampedSmall = resizeDesktopWidget(widget.id, 120, 80, 1280, 720);
    expect(clampedSmall[0]?.width).toBe(220);
    expect(clampedSmall[0]?.height).toBe(136);
    expect(clampedSmall[0]?.size).toBe("small");

    const presetLarge = setDesktopWidgetSizePreset(widget.id, "large", 1280, 720);
    expect(presetLarge[0]?.width).toBe(440);
    expect(presetLarge[0]?.height).toBe(320);
    expect(presetLarge[0]?.size).toBe("large");

    const presetMedium = setDesktopWidgetSizePreset(widget.id, "medium", 1280, 720);
    expect(presetMedium[0]?.width).toBe(272);
    expect(presetMedium[0]?.height).toBeUndefined();
    expect(presetMedium[0]?.size).toBe("medium");

    const raw = localStorage.getItem(DESKTOP_WIDGETS_KEY);
    expect(raw).not.toBeNull();
    expect(loadDesktopWidgets()[0]?.width).toBe(272);
  });
});
