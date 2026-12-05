// @vitest-environment jsdom
import React, { createRef } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { START_APPS } from "../data/startApps";
import { resetToDefaultApps } from "../services/appInstallStore";
import {
  DEFAULT_TILE_LAYOUT,
  WIN8_PERSONALIZE_STORAGE_KEY,
  Windows8StartScreen,
} from "./Windows8StartScreen";
import { WindowFrame } from "./WindowFrame";
import type { StartMenuAppItem } from "./WindowsStartMenu";
import {
  FLIP_LAUNCH_DURATION_MS,
  MetroFlipLaunchOverlay,
  WIN8_TILE_COLORS_STORAGE_KEY,
  consumeStartScreenFlipSkip,
  getMetroTileColor,
  markStartScreenFlipHandled,
  resetCustomTileColors,
} from "./MetroFlipLaunchOverlay";

function buildTestStartScreenApps(includeDev = false): StartMenuAppItem[] {
  return START_APPS.filter(
    (app) =>
      !app.legacyHidden &&
      (!app.devOnly || includeDev) &&
      !["app-channels", "app-favorites", "app-search"].includes(app.id),
  ).map((app) => ({
    id: app.id,
    label: app.label,
    keywords: app.keywords,
    ...(app.route ? { route: app.route } : {}),
    ...(app.externalUrl ? { externalUrl: app.externalUrl } : {}),
    renderIcon: (cls = "w-8 h-8") => <span data-icon={app.id} className={cls} />,
  }));
}

describe("Windows8StartScreen", () => {
  beforeEach(() => {
    localStorage.clear();
    resetToDefaultApps();
    resetCustomTileColors();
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
    vi.useRealTimers();
  });

  it("pins all non-legacy apps in varied sizes and renders expanded Live Tiles", () => {
    const apps = buildTestStartScreenApps();
    const { container } = render(
      <Windows8StartScreen
        menuRef={createRef<HTMLDivElement>()}
        powerMenuRef={createRef<HTMLDivElement>()}
        displayAccountName="Tester"
        uiScaleMult={1}
        reduceAllMotion
        startPinnedApps={apps}
        allApps={apps}
        channels={[
          {
            id: "ch-1",
            slug: "sodium-tv",
            name: "Sodium TV",
            category: "News",
            streamUrl: "",
            logo: "",
            quality: "HD",
            isLive: true,
            currentProgram: {
              title: "Live Feed",
              startTime: "12:00",
              endTime: "13:00",
              progress: 50,
              description: "Live broadcast",
            },
            description: "Sodium TV",
          },
        ]}
        onClose={vi.fn()}
        onLaunchApp={vi.fn()}
        onLaunchRoute={vi.fn()}
        onSelectChannel={vi.fn()}
      />,
    );

    const renderedTiles = Array.from(
      container.querySelectorAll<HTMLElement>("[data-win8-tile-id]"),
    );
    const renderedIds = new Set(renderedTiles.map((el) => el.getAttribute("data-win8-tile-id")));
    for (const app of apps) {
      expect(renderedIds.has(app.id)).toBe(true);
    }
    expect(renderedIds.has("tile-desktop")).toBe(true);

    // Varied tile sizes exist in DEFAULT_TILE_LAYOUT and rendered DOM
    const sizes = new Set(renderedTiles.map((el) => el.getAttribute("data-tile-size")));
    expect(sizes.has("small")).toBe(true);
    expect(sizes.has("medium")).toBe(true);
    expect(sizes.has("wide")).toBe(true);
    expect(sizes.has("large")).toBe(true);
    expect(DEFAULT_TILE_LAYOUT.length).toBeGreaterThanOrEqual(apps.length);

    // Live tiles render dynamic sections
    expect(container.querySelector('[data-live-tile="store"]')).toBeTruthy();
    expect(container.querySelector('[data-live-tile="task-manager"]')).toBeTruthy();
    expect(container.querySelector('[data-live-tile="notes"]')).toBeTruthy();
    expect(container.querySelector('[data-live-tile="feed"]')).toBeTruthy();
    expect(container.querySelector('[data-live-tile="desktop"]')).toBeTruthy();
    expect(container.querySelector('[data-live-tile="home"]')).toBeTruthy();
    expect(container.querySelector('[data-live-tile="photos"]')).toBeTruthy();
  });

  it("supports 'Use desktop wallpaper as Start background' in Personalize sidebar and persists it", () => {
    const apps = buildTestStartScreenApps();
    const { container, unmount } = render(
      <Windows8StartScreen
        menuRef={createRef<HTMLDivElement>()}
        powerMenuRef={createRef<HTMLDivElement>()}
        displayAccountName="Tester"
        uiScaleMult={1}
        reduceAllMotion
        startPinnedApps={apps}
        allApps={apps}
        channels={[]}
        onClose={vi.fn()}
        onLaunchApp={vi.fn()}
        onLaunchRoute={vi.fn()}
        onSelectChannel={vi.fn()}
      />,
    );

    const root = container.querySelector<HTMLElement>('[data-start-screen="true"]');
    expect(root?.getAttribute("data-use-desktop-wallpaper")).toBe("false");

    fireEvent.click(screen.getByRole("button", { name: "Personalize Start screen" }));

    const toggle = screen.getByRole("switch", {
      name: /Use desktop wallpaper as Start background/i,
    });
    expect(toggle.getAttribute("aria-checked")).toBe("false");

    fireEvent.click(toggle);

    expect(toggle.getAttribute("aria-checked")).toBe("true");
    expect(root?.getAttribute("data-use-desktop-wallpaper")).toBe("true");
    expect(root?.style.backgroundImage).toContain("url(");
    expect(container.querySelector('[data-win8-wallpaper-scrim="true"]')).toBeTruthy();

    const saved = JSON.parse(localStorage.getItem(WIN8_PERSONALIZE_STORAGE_KEY) || "{}");
    expect(saved.useDesktopWallpaper).toBe(true);

    unmount();

    const { container: container2 } = render(
      <Windows8StartScreen
        menuRef={createRef<HTMLDivElement>()}
        powerMenuRef={createRef<HTMLDivElement>()}
        displayAccountName="Tester"
        uiScaleMult={1}
        reduceAllMotion
        startPinnedApps={apps}
        allApps={apps}
        channels={[]}
        onClose={vi.fn()}
        onLaunchApp={vi.fn()}
        onLaunchRoute={vi.fn()}
        onSelectChannel={vi.fn()}
      />,
    );
    expect(
      container2
        .querySelector<HTMLElement>('[data-start-screen="true"]')
        ?.getAttribute("data-use-desktop-wallpaper"),
    ).toBe("true");
  });

  it("supports 'Change block color' context menu & dialog and persists custom tile colors", async () => {
    const apps = buildTestStartScreenApps();
    const { container } = render(
      <Windows8StartScreen
        menuRef={createRef<HTMLDivElement>()}
        powerMenuRef={createRef<HTMLDivElement>()}
        displayAccountName="Tester"
        uiScaleMult={1}
        reduceAllMotion
        startPinnedApps={apps}
        allApps={apps}
        channels={[]}
        onClose={vi.fn()}
        onLaunchApp={vi.fn()}
        onLaunchRoute={vi.fn()}
        onSelectChannel={vi.fn()}
      />,
    );

    const storeTileWrapper = container.querySelector<HTMLElement>(
      '[data-win8-tile-id="app-store"]',
    );
    const clickable = storeTileWrapper?.querySelector<HTMLElement>('[role="button"]');
    expect(clickable).toBeTruthy();

    fireEvent.contextMenu(clickable!, { clientX: 120, clientY: 120 });

    const colorItem = await screen.findByRole("menuitem", { name: "Change block color" });
    fireEvent.click(colorItem);

    const customItem = await screen.findByRole("menuitem", { name: "Custom color..." });
    fireEvent.click(customItem);

    const dialog = await screen.findByRole("dialog", { name: "Change block color" });
    expect(dialog).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Crimson" }));

    expect(storeTileWrapper?.getAttribute("data-tile-color")).toBe("#ac193d");
    expect(getMetroTileColor("app-store")).toBe("#ac193d");
    expect(
      JSON.parse(localStorage.getItem(WIN8_TILE_COLORS_STORAGE_KEY) || "{}")["app-store"],
    ).toBe("#ac193d");

    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(storeTileWrapper?.getAttribute("data-tile-color")).toBe("#008a00");
  });

  it("renders flip-zoom launch overlay for non-Start launches and deduplicates Start screen flips", () => {
    vi.useFakeTimers();

    const onLaunchApp = vi.fn();
    const apps = buildTestStartScreenApps();

    render(
      <Windows8StartScreen
        menuRef={createRef<HTMLDivElement>()}
        powerMenuRef={createRef<HTMLDivElement>()}
        displayAccountName="Tester"
        uiScaleMult={1}
        reduceAllMotion={false}
        startPinnedApps={apps}
        allApps={apps}
        channels={[]}
        onClose={vi.fn()}
        onLaunchApp={onLaunchApp}
        onLaunchRoute={vi.fn()}
        onSelectChannel={vi.fn()}
      />,
    );

    const storeBtn = document.querySelector<HTMLElement>(
      '[data-win8-tile-id="app-store"] [role="button"]',
    );
    expect(storeBtn).toBeTruthy();
    fireEvent.click(storeBtn!);

    // Portal overlay mounts immediately during flip animation
    expect(document.querySelector('[data-metro-flip-overlay="true"]')).toBeTruthy();
    expect(onLaunchApp).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(FLIP_LAUNCH_DURATION_MS + 10);
    });
    expect(onLaunchApp).toHaveBeenCalledTimes(1);
    expect(consumeStartScreenFlipSkip()).toBe(true);
    expect(consumeStartScreenFlipSkip()).toBe(false);

    // Direct global flip overlay works independently for desktop/taskbar/store launches
    const { rerender } = render(
      <MetroFlipLaunchOverlay
        transition={{
          flipKey: "global:app-calculator:1",
          rect: { left: 40, top: 40, width: 80, height: 80 },
          bg: "#217346",
          label: "Calculator",
          isDesktop: false,
        }}
      />,
    );
    const portal = document.querySelector('[data-metro-flip-overlay="true"]');
    expect(portal).toBeTruthy();
    expect(portal?.textContent).toContain("Calculator");

    rerender(<MetroFlipLaunchOverlay transition={null} />);
    markStartScreenFlipHandled();
    expect(consumeStartScreenFlipSkip()).toBe(true);
  });

  it("renders grouped borderless tiles matching Windows 8.1 layout and toggles Show App Icons / Show Live Tiles", async () => {
    const apps = buildTestStartScreenApps();
    const { container } = render(
      <Windows8StartScreen
        menuRef={createRef<HTMLDivElement>()}
        powerMenuRef={createRef<HTMLDivElement>()}
        displayAccountName="Tester"
        uiScaleMult={1}
        reduceAllMotion
        startPinnedApps={apps}
        allApps={apps}
        channels={[]}
        onClose={vi.fn()}
        onLaunchApp={vi.fn()}
        onLaunchRoute={vi.fn()}
        onSelectChannel={vi.fn()}
      />,
    );

    const group1 = container.querySelector('[data-win8-tile-group="1"]');
    const group2 = container.querySelector('[data-win8-tile-group="2"]');
    expect(group1).toBeTruthy();
    expect(group2).toBeTruthy();
    expect(group1?.querySelector('[data-win8-tile-id="app-notes"]')).toBeTruthy();
    expect(group1?.querySelector('[data-win8-tile-id="app-weather"]')).toBeTruthy();
    expect(group1?.querySelector('[data-win8-tile-id="app-store"]')).toBeTruthy();
    expect(group2?.querySelector('[data-win8-tile-id="app-feed"]')).toBeTruthy();
    expect(group2?.querySelector('[data-win8-tile-id="tile-desktop"]')).toBeTruthy();

    // Every tile is borderless with zero outlines
    const borderlessButtons = Array.from(
      container.querySelectorAll<HTMLElement>('[data-borderless-tile="true"]'),
    );
    expect(borderlessButtons.length).toBeGreaterThanOrEqual(apps.length);
    for (const btn of borderlessButtons) {
      expect(btn.className).toContain("border-0");
      expect(btn.className).toContain("outline-none");
    }

    // Weather tile defaults to Live Tile active; context menu lets user switch to Show App Icons
    const weatherTile = container.querySelector<HTMLElement>('[data-win8-tile-id="app-weather"]');
    const weatherBtn = weatherTile?.querySelector<HTMLElement>('[role="button"]');
    expect(weatherTile?.getAttribute("data-live-active")).toBe("true");
    expect(container.querySelector('[data-live-tile="weather"]')).toBeTruthy();

    fireEvent.contextMenu(weatherBtn!, { clientX: 160, clientY: 160 });
    const showIconsItem = await screen.findByRole("menuitem", { name: "Show App Icons" });
    fireEvent.click(showIconsItem);

    expect(weatherTile?.getAttribute("data-live-active")).toBe("false");
    expect(container.querySelector('[data-live-tile="weather"]')).toBeNull();

    // Re-open context menu on weather tile -> now shows "Show Live Tiles"
    fireEvent.contextMenu(weatherBtn!, { clientX: 160, clientY: 160 });
    const showLiveItem = await screen.findByRole("menuitem", { name: "Show Live Tiles" });
    fireEvent.click(showLiveItem);
    expect(weatherTile?.getAttribute("data-live-active")).toBe("true");

    // Background context menu toggles all Live Tiles off cleanly
    const startBg = container.querySelector<HTMLElement>('[data-start-screen="true"]');
    fireEvent.contextMenu(startBg!, { clientX: 20, clientY: 20 });
    const bgToggleIcons = await screen.findByRole("menuitem", { name: "Show App Icons" });
    fireEvent.click(bgToggleIcons);
    expect(container.querySelector('[data-live-tile="weather"]')).toBeNull();
    expect(container.querySelector('[data-live-tile="store"]')).toBeNull();
  });

  it("supports 'Apps open from Start Screen always appear full-screen' and Metro top pull-down close on WindowFrame", () => {
    const apps = buildTestStartScreenApps();
    const { container } = render(
      <Windows8StartScreen
        menuRef={createRef<HTMLDivElement>()}
        powerMenuRef={createRef<HTMLDivElement>()}
        displayAccountName="Tester"
        uiScaleMult={1}
        reduceAllMotion
        startPinnedApps={apps}
        allApps={apps}
        channels={[]}
        onClose={vi.fn()}
        onLaunchApp={vi.fn()}
        onLaunchRoute={vi.fn()}
        onSelectChannel={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Personalize Start screen" }));
    const fullscreenSwitch = screen.getByRole("switch", {
      name: /Apps open from Start Screen always appear full-screen/i,
    });
    expect(fullscreenSwitch.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(fullscreenSwitch);
    expect(fullscreenSwitch.getAttribute("aria-checked")).toBe("true");
    const saved = JSON.parse(localStorage.getItem(WIN8_PERSONALIZE_STORAGE_KEY) || "{}");
    expect(saved.appsOpenFullscreen).toBe(true);

    // Verify WindowFrame Metro full-screen removes Minimize/Maximize buttons and closes on top downward drag
    const onCloseWindow = vi.fn();
    render(
      <WindowFrame
        tab={{
          id: "metro-win-1",
          title: "Weather",
          route: "/weather",
        }}
        windowState={{
          x: 100,
          y: 100,
          width: 800,
          height: 600,
          isMinimized: false,
          isMaximized: true,
          isMetroFullscreen: true,
          zIndex: 50,
        }}
        isActive
        sidebarOffset={0}
        isRightSidebar={false}
        onFocus={vi.fn()}
        onClose={onCloseWindow}
        onMinimize={vi.fn()}
        onToggleMaximize={vi.fn()}
        onUpdateBounds={vi.fn()}
      >
        <div>Metro Weather Body</div>
      </WindowFrame>,
    );

    expect(screen.queryByRole("button", { name: "Minimize Weather" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Maximize Weather" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Restore Weather" })).toBeNull();

    const pullZone = container.ownerDocument.querySelector<HTMLElement>(
      '[data-metro-pull-close-zone="true"]',
    );
    expect(pullZone).toBeTruthy();

    fireEvent.pointerDown(pullZone!, { button: 0, clientY: 6 });
    fireEvent.pointerMove(window, { clientY: 180 });
    fireEvent.pointerUp(window, { clientY: 180 });
    expect(onCloseWindow).toHaveBeenCalledTimes(1);
  });

  it("enforces fixed tile track dimensions, staggers opening tiles, slides All Apps down, and animates Live Tile updates", () => {
    vi.useFakeTimers();

    // Seed an ultra-long note summary to ensure tile height classes remain strictly fixed
    localStorage.setItem(
      "vone_notes_multi_v1",
      JSON.stringify([
        {
          title: "Very long note title ".repeat(12),
          content:
            "<p>" +
            "Extremely long body copy that must never stretch tile height ".repeat(20) +
            "</p>",
          updatedAt: Date.now(),
        },
      ]),
    );

    const apps = buildTestStartScreenApps();
    const { container } = render(
      <Windows8StartScreen
        menuRef={createRef<HTMLDivElement>()}
        powerMenuRef={createRef<HTMLDivElement>()}
        displayAccountName="Tester"
        uiScaleMult={1}
        reduceAllMotion={false}
        startPinnedApps={apps}
        allApps={apps}
        channels={[
          {
            id: "ch-1",
            slug: "ch-one",
            name: "Channel One",
            category: "News",
            streamUrl: "",
            logo: "",
            quality: "HD",
            isLive: true,
            currentProgram: {
              title: "Morning News",
              startTime: "08:00",
              endTime: "09:00",
              progress: 30,
              description: "Daily update",
            },
            description: "Channel One",
          },
          {
            id: "ch-2",
            slug: "ch-two",
            name: "Channel Two",
            category: "Music",
            streamUrl: "",
            logo: "",
            quality: "HD",
            isLive: true,
            currentProgram: {
              title: "Top Hits",
              startTime: "08:00",
              endTime: "09:00",
              progress: 50,
              description: "Music block",
            },
            description: "Channel Two",
          },
        ]}
        onClose={vi.fn()}
        onLaunchApp={vi.fn()}
        onLaunchRoute={vi.fn()}
        onSelectChannel={vi.fn()}
      />,
    );

    // 1. Fixed grid track sizing independent of text length
    const group1 = container.querySelector<HTMLElement>('[data-win8-tile-group="1"]');
    const group2 = container.querySelector<HTMLElement>('[data-win8-tile-group="2"]');
    expect(group1?.className).toContain("sm:grid-rows-[repeat(6,62px)]");
    expect(group1?.className).toContain("auto-rows-[60px]");
    expect(group1?.className).not.toContain("sm:grid-rows-6 ");
    expect(group2?.className).toContain("sm:grid-rows-[repeat(6,62px)]");

    const notesTile = container.querySelector<HTMLElement>('[data-win8-tile-id="app-notes"]');
    expect(notesTile?.className).toContain("min-h-0");
    expect(notesTile?.className).toContain("overflow-hidden");

    // 2. Sequential stagger indices on tile wrappers for right-to-left entrance
    const staggered = Array.from(
      container.querySelectorAll<HTMLElement>("[data-tile-stagger-index]"),
    );
    expect(staggered.length).toBeGreaterThan(5);
    expect(staggered[0]?.getAttribute("data-tile-stagger-index")).toBe("0");
    expect(staggered[1]?.getAttribute("data-tile-stagger-index")).toBe("1");
    // Tile entrance slide from right-to-left is not suppressed on mount
    expect(staggered[0]?.style.transform).toContain("180px");

    // 3. Live Tiles update at different staggered times (not all simultaneously)
    const clockTile = container.querySelector<HTMLElement>('[data-win8-tile-id="app-clock"]');
    const photosTile = container.querySelector<HTMLElement>('[data-win8-tile-id="app-photos"]');
    const initialNotes = notesTile?.querySelector<HTMLElement>('[data-live-swap-key^="notes-0-"]');
    const initialClock = clockTile?.querySelector<HTMLElement>('[data-live-swap-key^="clock-0-"]');
    const initialPhotosKey = photosTile
      ?.querySelector<HTMLElement>("[data-live-swap-key]")
      ?.getAttribute("data-live-swap-key");
    expect(initialNotes).toBeTruthy();
    expect(initialClock).toBeTruthy();
    expect(initialPhotosKey).toBe("photos-seed-halong-bay-dawn");

    // Early tick (2450ms): photos updates first while notes & clock have not changed yet
    act(() => {
      vi.advanceTimersByTime(2450);
    });
    expect(
      photosTile?.querySelector<HTMLElement>(
        '[data-live-swap-key="photos-seed-hoian-lantern-night"]',
      ),
    ).toBeTruthy();
    expect(notesTile?.querySelector<HTMLElement>('[data-live-swap-key^="notes-0-"]')).toBeTruthy();
    expect(clockTile?.querySelector<HTMLElement>('[data-live-swap-key^="clock-0-"]')).toBeTruthy();

    // Mid tick (total 5050ms): notes updates while clock still waits for its own later schedule
    act(() => {
      vi.advanceTimersByTime(2600);
    });
    const nextSwap = notesTile?.querySelector<HTMLElement>('[data-live-swap-key^="notes-1-"]');
    expect(nextSwap).toBeTruthy();
    expect(nextSwap?.textContent).toContain("Pinned Notes");
    expect(clockTile?.querySelector<HTMLElement>('[data-live-swap-key^="clock-0-"]')).toBeTruthy();

    // Later tick (total 9300ms): clock updates on its own later schedule
    act(() => {
      vi.advanceTimersByTime(4250);
    });
    expect(clockTile?.querySelector<HTMLElement>('[data-live-swap-key^="clock-1-"]')).toBeTruthy();

    // 4. Arrow button switches Start view to slide-down All Apps container and back
    expect(container.querySelector('[data-win8-view="tiles"]')).toBeTruthy();
    const allAppsArrowBtn = container.querySelector<HTMLButtonElement>("#btn-win8-all-apps");
    expect(allAppsArrowBtn).toBeTruthy();
    fireEvent.click(allAppsArrowBtn!);
    expect(container.querySelector('[data-win8-view="all-apps"]')).toBeTruthy();

    fireEvent.click(allAppsArrowBtn!);
    expect(container.querySelector('[data-win8-view="tiles"]')).toBeTruthy();
  });
});
