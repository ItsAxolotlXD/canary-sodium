// @vitest-environment jsdom
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SWRConfig } from "swr";
import { NotesProvider } from "../context/NotesContext";
import { DEFAULT_SETTINGS, updateGlobalSetting } from "../hooks/useSettings";
import { WindowsContextMenu } from "./WindowsContextMenu";
import { WindowsPowerTransitionScreen } from "./WindowsPowerTransitionScreen";
import { WindowsTaskbar } from "./WindowsTaskbar";
import { WindowsStartMenu } from "./WindowsStartMenu";

function resetVelocitySettings() {
  localStorage.clear();
  updateGlobalSetting("theme", DEFAULT_SETTINGS.theme);
  updateGlobalSetting("fluentMenu", false);
  updateGlobalSetting("sunValleyLayout", false);
  updateGlobalSetting("coloredTiles", false);
  updateGlobalSetting("newPowerScreenLayout", false);
  updateGlobalSetting("floatBar", true);
  updateGlobalSetting("splitTaskbar", false);
  updateGlobalSetting("taskbarAlignment", "center");
  updateGlobalSetting("taskbarSearchStyle", "box");
  updateGlobalSetting("startScreen", true);
}

describe("Velocity features: FluentMenu, NewPowerScreenLayout & SunValleyLayout", () => {
  beforeEach(() => {
    resetVelocitySettings();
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
    resetVelocitySettings();
  });

  it("applies html.fluent-menu and renders sharp edge-to-edge context menu & submenu when FluentMenu is enabled", async () => {
    updateGlobalSetting("fluentMenu", true);
    expect(document.documentElement.classList.contains("fluent-menu")).toBe(true);

    render(
      <WindowsContextMenu
        x={120}
        y={140}
        ariaLabel="Desktop context"
        onClose={vi.fn()}
        items={[
          { id: "act", label: "Activate", onSelect: vi.fn() },
          {
            id: "more",
            label: "More",
            submenu: [{ id: "go-back", label: "Go back", onSelect: vi.fn() }],
          },
          { id: "div-1", divider: true },
          { id: "actions", label: "Windows actions", onSelect: vi.fn() },
        ]}
      />,
    );

    const menu = await screen.findByRole("menu", { name: "Desktop context" });
    expect(menu.getAttribute("data-fluent-menu")).toBe("true");
    expect(menu.style.borderRadius).toBe("0px");

    fireEvent.mouseEnter(screen.getByRole("menuitem", { name: "More" }));
    const submenu = await screen.findByRole("menu", { name: "Desktop context submenu" });
    expect(submenu.getAttribute("data-fluent-menu")).toBe("true");
    expect(submenu.style.borderRadius).toBe("0px");
  });

  it("switches WindowsPowerTransitionScreen between stacked default and horizontal left-spinner layout", () => {
    updateGlobalSetting("newPowerScreenLayout", false);
    const { rerender } = render(<WindowsPowerTransitionScreen mode="restarting" />);

    const stackedRoot = document.getElementById("windows-power-transition-screen");
    expect(stackedRoot?.getAttribute("data-power-screen-layout")).toBe("stacked");
    expect(stackedRoot?.style.backgroundColor).toBe("rgb(29, 7, 65)");
    expect(screen.getByText("Restarting")).toBeInTheDocument();

    updateGlobalSetting("newPowerScreenLayout", true);
    rerender(<WindowsPowerTransitionScreen mode="shutting-down" />);

    const horizontalRoot = document.getElementById("windows-power-transition-screen");
    expect(horizontalRoot?.getAttribute("data-power-screen-layout")).toBe("horizontal");
    expect(screen.getByText("Shutting down")).toBeInTheDocument();
    expect(horizontalRoot?.innerHTML).toContain("flex-row");
  });

  it("docks taskbar to the left with 'Type here to search' and renders SunValleyStartMenu in Dark and Light modes", () => {
    updateGlobalSetting("sunValleyLayout", true);
    updateGlobalSetting("theme", "dark");

    const { rerender } = render(
      <SWRConfig value={{ provider: () => new Map(), isOnline: () => false }}>
        <NotesProvider>
          <WindowsTaskbar
            tabs={[]}
            activeTabId=""
            windowStates={{}}
            isDesktopRevealed={true}
            isStartMenuOpen={true}
            onToggleStartMenu={vi.fn()}
            onCloseStartMenu={vi.fn()}
            isDirectCommandOpen={false}
            onToggleDirectCommand={vi.fn()}
            onCloseDirectCommand={vi.fn()}
            onTaskbarWindowClick={vi.fn()}
            onLaunchRoute={vi.fn()}
            onLaunchNewWindow={vi.fn()}
            onCreateNewWindow={vi.fn()}
            onCloseWindow={vi.fn()}
            onMinimizeWindow={vi.fn()}
            onToggleMaximizeWindow={vi.fn()}
            onDuplicateWindow={vi.fn()}
            onShowDesktop={vi.fn()}
            channels={[]}
            onSelectChannel={vi.fn()}
          />
          <WindowsStartMenu
            isOpen={true}
            onClose={vi.fn()}
            onLaunchRoute={vi.fn()}
            channels={[]}
            onSelectChannel={vi.fn()}
          />
        </NotesProvider>
      </SWRConfig>,
    );

    const taskbar = document.getElementById("windows-taskbar");
    expect(taskbar?.getAttribute("data-sun-valley-layout")).toBe("true");
    expect(taskbar).not.toHaveClass("windows-taskbar-floating");
    expect(taskbar).not.toHaveClass("windows-taskbar-split");
    expect(screen.getByPlaceholderText("Type here to search")).toBeInTheDocument();
    expect(document.getElementById("btn-taskbar-weather")).toBeNull();

    const startMenu = document.querySelector<HTMLElement>('[data-sun-valley-start="true"]');
    expect(startMenu).toBeInTheDocument();
    expect(screen.getByText("Suggested")).toBeInTheDocument();
    expect(screen.getByText("Office & Productivity")).toBeInTheDocument();
    expect(screen.getByText("Entertainment & Media")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Letter A" })).toBeInTheDocument();

    const expandNavBtn = screen.getByRole("button", { name: "Expand Start navigation" });
    fireEvent.click(expandNavBtn);
    expect(screen.getByText("Documents")).toBeInTheDocument();
    expect(screen.getByText("Pictures")).toBeInTheDocument();

    updateGlobalSetting("theme", "light");
    rerender(
      <SWRConfig value={{ provider: () => new Map(), isOnline: () => false }}>
        <NotesProvider>
          <WindowsStartMenu
            isOpen={true}
            onClose={vi.fn()}
            onLaunchRoute={vi.fn()}
            channels={[]}
            onSelectChannel={vi.fn()}
          />
        </NotesProvider>
      </SWRConfig>,
    );
    const lightStart = document.querySelector<HTMLElement>('[data-sun-valley-start="true"]');
    expect(lightStart?.style.backgroundColor).toContain("241, 240, 239");
  });

  it("supports resizing, moving, 2x4 live tiles, Colored Tiles toggle (off default), and per-tile color customization in SunValleyStartMenu", async () => {
    expect(DEFAULT_SETTINGS.coloredTiles).toBe(false);
    updateGlobalSetting("sunValleyLayout", true);
    updateGlobalSetting("theme", "dark");

    render(
      <SWRConfig value={{ provider: () => new Map(), isOnline: () => false }}>
        <NotesProvider>
          <WindowsStartMenu
            isOpen={true}
            onClose={vi.fn()}
            onLaunchRoute={vi.fn()}
            channels={[]}
            onSelectChannel={vi.fn()}
          />
        </NotesProvider>
      </SWRConfig>,
    );

    const coloredToggle = screen.getByRole("switch", { name: "Colored Tiles" });
    expect(coloredToggle.getAttribute("aria-checked")).toBe("false");

    const notesTile = document.querySelector<HTMLElement>('[data-sv-tile-id="app-notes"]');
    expect(notesTile).toBeInTheDocument();
    expect(notesTile?.getAttribute("data-tile-size")).toBe("wide");
    expect(notesTile?.getAttribute("data-live-active")).toBe("true");
    expect(notesTile?.getAttribute("data-live-tile")).toBe("notes");
    expect(notesTile?.getAttribute("data-colored-tile")).toBe("false");

    // Enter customize mode and resize Stateboard (medium) -> wide (2x4), verifying 2x4 Live Tile support
    fireEvent.click(screen.getByRole("button", { name: "Customize tiles" }));
    const resizeStateboardBtn = screen.getByRole("button", {
      name: /Resize Stateboard \(medium\)/i,
    });
    fireEvent.click(resizeStateboardBtn);

    const stateboardTile = document.querySelector<HTMLElement>('[data-sv-tile-id="app-notepad"]');
    expect(stateboardTile?.getAttribute("data-tile-size")).toBe("wide");
    expect(stateboardTile?.getAttribute("data-live-active")).toBe("true");
    expect(stateboardTile?.getAttribute("data-live-tile")).toBe("generic");

    // Move Stateboard earlier and verify DOM order / persistence update
    const moveEarlierBtn = screen.getByRole("button", { name: "Move Stateboard earlier" });
    fireEvent.click(moveEarlierBtn);
    const savedTiles = JSON.parse(
      localStorage.getItem("sparkle_sun_valley_tiles_v1") || "[]",
    ) as Array<{ id: string; size: string; group: number }>;
    const notepadIdx = savedTiles.findIndex((t) => t.id === "app-notepad");
    const feedIdx = savedTiles.findIndex((t) => t.id === "app-feed");
    expect(notepadIdx).toBeGreaterThanOrEqual(0);
    expect(notepadIdx).toBeLessThan(feedIdx);

    // Enable Colored Tiles toggle and customize block color
    fireEvent.click(coloredToggle);
    expect(coloredToggle.getAttribute("aria-checked")).toBe("true");
    expect(notesTile?.getAttribute("data-colored-tile")).toBe("true");
    expect(notesTile?.getAttribute("data-tile-color")).toBe("#008299");

    const colorNotesBtn = screen.getByRole("button", {
      name: "Change block color for Notes",
    });
    fireEvent.click(colorNotesBtn);
    const dialog = await screen.findByRole("dialog", { name: "Change block color" });
    expect(dialog).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Crimson" }));
    expect(notesTile?.getAttribute("data-tile-color")).toBe("#ac193d");
  });
});
