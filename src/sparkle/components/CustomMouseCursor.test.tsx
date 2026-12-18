import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CustomMouseCursor } from "./CustomMouseCursor";
import { applySystemSettings, DEFAULT_SETTINGS } from "../hooks/useSettings";
import { executeDirectCommand } from "../utils/directCommandEngine";

describe("CustomMouseCursor", () => {
  it("does not render overlay when disabled", () => {
    render(<CustomMouseCursor enabled={false} />);
    expect(screen.queryByTestId("custom-mouse-cursor")).not.toBeInTheDocument();
  });

  it("applies the selected cursor size, color, and outline style", () => {
    render(<CustomMouseCursor enabled size={125} color="#facc15" style="outline" />);

    const cursor = screen.getByTestId("custom-mouse-cursor");
    const arrow = cursor.querySelector("svg");
    const path = arrow?.querySelector("path");

    expect(arrow).toHaveAttribute("width", "30");
    expect(arrow).toHaveAttribute("height", "30");
    expect(path).toHaveAttribute("fill", "transparent");
    expect(path).toHaveAttribute("stroke", "#facc15");
  });

  it("switches between normal pointer and hand select pointer based on hovered target", () => {
    render(
      <div>
        <CustomMouseCursor enabled={true} />
        <div data-testid="plain-area">Desktop</div>
        <button type="button" data-testid="action-btn">
          Open
        </button>
        <button type="button" disabled data-testid="disabled-btn">
          Disabled
        </button>
        <input type="text" data-testid="text-box" />
      </div>,
    );

    const cursor = screen.getByTestId("custom-mouse-cursor");
    expect(cursor).toHaveAttribute("data-cursor-variant", "normal");

    fireEvent.mouseMove(screen.getByTestId("action-btn"), { clientX: 120, clientY: 200 });
    expect(cursor).toHaveAttribute("data-cursor-variant", "hand");
    expect(cursor.style.opacity).toBe("1");

    fireEvent.mouseMove(screen.getByTestId("disabled-btn"), { clientX: 140, clientY: 210 });
    expect(cursor).toHaveAttribute("data-cursor-variant", "normal");

    fireEvent.mouseMove(screen.getByTestId("text-box"), { clientX: 150, clientY: 220 });
    expect(cursor).toHaveAttribute("data-cursor-variant", "normal");

    fireEvent.mouseMove(screen.getByTestId("action-btn"), { clientX: 120, clientY: 200 });
    expect(cursor).toHaveAttribute("data-cursor-variant", "hand");

    fireEvent.mouseMove(screen.getByTestId("plain-area"), { clientX: 50, clientY: 60 });
    expect(cursor).toHaveAttribute("data-cursor-variant", "normal");
  });
});

describe("Split taskbar and CustomMouseCursor settings", () => {
  it("default both splitTaskbar and customMouseCursor to false and apply DOM attributes", () => {
    expect(DEFAULT_SETTINGS.splitTaskbar).toBe(false);
    expect(DEFAULT_SETTINGS.customMouseCursor).toBe(false);

    applySystemSettings({
      ...DEFAULT_SETTINGS,
      splitTaskbar: true,
      customMouseCursor: true,
    });

    expect(document.documentElement.classList.contains("custom-mouse-cursor")).toBe(true);
    expect(document.documentElement.dataset.customMouseCursor).toBe("true");
    expect(document.documentElement.dataset.splitTaskbar).toBe("true");

    applySystemSettings(DEFAULT_SETTINGS);
    expect(document.documentElement.classList.contains("custom-mouse-cursor")).toBe(false);
    expect(document.documentElement.dataset.splitTaskbar).toBe("false");
  });

  it("supports /taskbar /split /on and /off direct commands", () => {
    const updateSetting = vi.fn();

    const onRes = executeDirectCommand("/taskbar /split /on", {
      settings: DEFAULT_SETTINGS,
      updateSetting,
    });
    expect(updateSetting).toHaveBeenCalledWith("splitTaskbar", true);
    expect(onRes.lines[0]?.text).toContain("Split dockbar enabled");

    const offRes = executeDirectCommand("/taskbar /split /off", {
      settings: { ...DEFAULT_SETTINGS, splitTaskbar: true },
      updateSetting,
    });
    expect(updateSetting).toHaveBeenCalledWith("splitTaskbar", false);
    expect(offRes.lines[0]?.text).toContain("Split dockbar disabled");
  });
});
