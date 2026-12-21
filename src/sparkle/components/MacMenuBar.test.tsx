// @vitest-environment jsdom
import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MAC_MENU_BAR_HEIGHT_PX, MacMenuBar } from "./MacMenuBar";

function renderMenuBar(overrides: Partial<React.ComponentProps<typeof MacMenuBar>> = {}) {
  const props: React.ComponentProps<typeof MacMenuBar> = {
    activeTitle: "/finder",
    tabs: [{ id: "tab-finder", title: "Finder", route: "/finder" }],
    activeTabId: "tab-finder",
    activeDesktopId: "desktop-1",
    onOpenApp: vi.fn(),
    onFocusWindow: vi.fn(),
    onCloseWindow: vi.fn(),
    onMinimizeWindow: vi.fn(),
    onToggleMaximizeWindow: vi.fn(),
    isActiveWindowMaximized: false,
    onOpenHelp: vi.fn(),
    onShutdown: vi.fn(),
    onRestart: vi.fn(),
    onLock: vi.fn(),
    ...overrides,
  };
  const view = render(<MacMenuBar {...props} />);
  return { ...view, props };
}

describe("MacMenuBar", () => {
  afterEach(() => {
    cleanup();
  });

  it("uses a compact bar height and places a collapsed search button next to Direct Command", () => {
    renderMenuBar();

    const bar = screen.getByLabelText("macOS-style menu bar");
    expect(MAC_MENU_BAR_HEIGHT_PX).toBe(32);
    expect(bar.className).not.toContain("h-[calc(3rem");
    expect(bar.className).toContain("text-[12.5px]");

    const directCommand = screen.getByRole("button", { name: "Direct Command menu" });
    const searchButton = screen.getByRole("button", { name: "Open search" });
    expect(searchButton).toBe(directCommand.parentElement?.nextElementSibling);
    expect(searchButton).toHaveTextContent("");
    expect(searchButton.querySelector("svg")).not.toBeNull();
    expect(searchButton.className).toContain("h-7");
    expect(searchButton.className).toContain("w-7");
    expect(searchButton.className).not.toContain("absolute");
    expect(searchButton.className).not.toContain("left-1/2");
  });

  it("dispatches the existing search focus event from the search icon", () => {
    renderMenuBar();
    const focusSearch = vi.fn();
    window.addEventListener("vplay:focus-topbar-search", focusSearch);

    fireEvent.click(screen.getByRole("button", { name: "Open search" }));

    expect(focusSearch).toHaveBeenCalledTimes(1);
    window.removeEventListener("vplay:focus-topbar-search", focusSearch);
  });

  it("controls the active window from the traffic light buttons", () => {
    const { props } = renderMenuBar();

    fireEvent.click(screen.getByRole("button", { name: "Close current window" }));
    fireEvent.click(screen.getByRole("button", { name: "Minimize current window" }));
    fireEvent.click(screen.getByRole("button", { name: "Maximize current window" }));

    expect(props.onCloseWindow).toHaveBeenCalledWith("tab-finder");
    expect(props.onMinimizeWindow).toHaveBeenCalledWith("tab-finder");
    expect(props.onToggleMaximizeWindow).toHaveBeenCalledWith("tab-finder");
  });

  it("labels the green control as Restore when the active window is maximized", () => {
    renderMenuBar({ isActiveWindowMaximized: true });

    expect(screen.getByRole("button", { name: "Restore current window" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Maximize current window" })).toBeNull();
  });

  it("disables the traffic lights when there is no active window", () => {
    renderMenuBar({ activeTabId: "", tabs: [] });

    expect(screen.getByRole("button", { name: "No window to close" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "No window to minimize" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "No window to maximize" })).toBeDisabled();
  });
});
