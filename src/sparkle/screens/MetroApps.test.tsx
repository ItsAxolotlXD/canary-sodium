// @vitest-environment jsdom
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { START_APPS } from "../data/startApps";
import { NOT_PREINSTALLED_APP_IDS } from "../services/appInstallStore";
import { getStartAppIdForRoute } from "../components/StartAppIcons";
import { getAppGroup } from "../utils/windowInstances";
import { WindowFrame, isMetroAppRoute } from "../components/WindowFrame";
import { getMetroTileColor } from "../components/MetroFlipLaunchOverlay";
import { CHANNELS_DATA } from "../data/channels";
import { WatchMetro } from "./WatchMetro";
import { CameraMetro } from "./CameraMetro";
import { StoreMetro } from "./StoreMetro";
import { PhotosMetro } from "./PhotosMetro";
import { HtmlWriterMetro } from "./HtmlWriterMetro";
import { FeedbackMetro } from "./FeedbackMetro";
import { SlateboardMetro } from "./SlateboardMetro";

const METRO_SPEC = [
  { id: "app-watch-metro", route: "/watch-metro", label: "Watch (Metro)", color: "#d24726" },
  { id: "app-camera-metro", route: "/camera-metro", label: "Camera (Metro)", color: "#8c0095" },
  { id: "app-store-metro", route: "/store-metro", label: "Store (Metro)", color: "#008a00" },
  { id: "app-photos-metro", route: "/photos-metro", label: "Photos (Metro)", color: "#008299" },
  {
    id: "app-html-writer-metro",
    route: "/html-writer-metro",
    label: "HTML Writer (Metro)",
    color: "#2b579a",
  },
  {
    id: "app-feedback-metro",
    route: "/feedback-metro",
    label: "Feedback (Metro)",
    color: "#5133ab",
  },
  {
    id: "app-slateboard-metro",
    route: "/slateboard-metro",
    label: "Slateboard (Metro)",
    color: "#0072c6",
  },
] as const;

describe("Metro full-screen apps, Win32 removal & Slateboard rename", () => {
  beforeEach(() => {
    localStorage.clear();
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
    if (typeof window.matchMedia === "undefined") {
      window.matchMedia = vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }));
    }
  });

  afterEach(() => {
    localStorage.clear();
  });

  it("registers all 7 preinstalled Metro apps, removes Win32 apps, and uses Slateboard naming", () => {
    for (const spec of METRO_SPEC) {
      const def = START_APPS.find((a) => a.id === spec.id);
      expect(def).toBeDefined();
      expect(def?.route).toBe(spec.route);
      expect(def?.label).toBe(spec.label);
      expect(def?.requiresSetting).toBeUndefined();
      expect(NOT_PREINSTALLED_APP_IDS).not.toContain(spec.id);
      expect(getStartAppIdForRoute(spec.route)).toBe(spec.id);
      expect(getMetroTileColor(spec.id)).toBe(spec.color);
      expect(isMetroAppRoute(spec.route)).toBe(true);
    }

    expect(getStartAppIdForRoute("/live-tv-metro")).toBe("app-watch-metro");
    expect(getStartAppIdForRoute("/notepad-metro")).toBe("app-slateboard-metro");
    expect(isMetroAppRoute("/live-tv-metro")).toBe(true);
    expect(isMetroAppRoute("/notepad-metro")).toBe(true);
    expect(isMetroAppRoute("/settings-uwp")).toBe(true);
    expect(isMetroAppRoute("/settings-uwp2")).toBe(true);
    expect(isMetroAppRoute("/settings-uwp2/privacy")).toBe(true);
    expect(isMetroAppRoute("/settings-uwp20")).toBe(false);

    expect(isMetroAppRoute("/live-tv")).toBe(false);
    expect(isMetroAppRoute("/notepad")).toBe(false);
    expect(isMetroAppRoute("/store")).toBe(false);

    expect(getAppGroup("/watch-metro")).toBe("watch-metro");
    expect(getAppGroup("/live-tv-metro")).toBe("watch-metro");
    expect(getAppGroup("/slateboard-metro")).toBe("slateboard-metro");
    expect(getAppGroup("/notepad-metro")).toBe("slateboard-metro");

    const slateboardDesktop = START_APPS.find((a) => a.id === "app-notepad");
    expect(slateboardDesktop?.label).toBe("Slateboard");

    const win32Entries = START_APPS.filter(
      (a) => a.id.includes("win32") || (a.route || "").includes("win32"),
    );
    expect(win32Entries).toHaveLength(0);

    const stateboardEntries = START_APPS.filter((a) =>
      JSON.stringify(a).toLowerCase().includes("stateboard"),
    );
    expect(stateboardEntries).toHaveLength(0);
  });

  it("renders WindowFrame in Metro full-screen mode with top pull bar controls for Metro routes", () => {
    const onToggleMaximize = vi.fn();
    const { container } = render(
      <WindowFrame
        tab={{
          id: "tab-watch-metro",
          title: "Watch (Metro)",
          route: "/watch-metro",
          history: ["/watch-metro"],
        }}
        windowState={{
          x: 0,
          y: 0,
          width: 1024,
          height: 768,
          isMinimized: false,
          isMaximized: true,
          isMetroFullscreen: true,
          zIndex: 100,
        }}
        isActive={true}
        sidebarOffset={0}
        isRightSidebar={false}
        onFocus={vi.fn()}
        onClose={vi.fn()}
        onMinimize={vi.fn()}
        onToggleMaximize={onToggleMaximize}
        onUpdateBounds={vi.fn()}
      >
        <div>Watch Metro Body</div>
      </WindowFrame>,
    );

    const dialog = container.querySelector('[data-metro-fullscreen="true"]');
    expect(dialog).toBeTruthy();
    const pullZone = container.querySelector('[data-metro-pull-close-zone="true"]');
    expect(pullZone).toBeTruthy();
    expect(pullZone?.className).toContain("h-[16px]");

    const restoreBtn = screen.getByRole("button", { name: "Restore Watch (Metro)" });
    fireEvent.click(restoreBtn);
    expect(onToggleMaximize).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Minimize Watch (Metro)" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close Watch (Metro)" })).toBeInTheDocument();
  });

  it("renders all 7 Metro screen components cleanly and supports core interactions", () => {
    const nav = vi.fn();
    const sampleChannel = CHANNELS_DATA[0];

    const watchView = render(
      <WatchMetro
        currentChannel={sampleChannel}
        onSelectChannel={vi.fn()}
        channels={CHANNELS_DATA.slice(0, 4)}
        onOpenCustomStreamModal={vi.fn()}
        navigate={nav}
      />,
    );
    expect(watchView.getByTestId("metro-app-watch")).toBeInTheDocument();
    watchView.unmount();

    const cameraView = render(<CameraMetro navigate={nav} />);
    expect(cameraView.getByTestId("metro-app-camera")).toBeInTheDocument();
    cameraView.unmount();

    const storeView = render(<StoreMetro navigate={nav} />);
    expect(storeView.getByTestId("metro-app-store")).toBeInTheDocument();
    fireEvent.click(storeView.getByRole("button", { name: "Games" }));
    storeView.unmount();

    const photosView = render(<PhotosMetro navigate={nav} />);
    expect(photosView.getByTestId("metro-app-photos")).toBeInTheDocument();
    photosView.unmount();

    const htmlView = render(<HtmlWriterMetro navigate={nav} />);
    expect(htmlView.getByTestId("metro-app-html-writer")).toBeInTheDocument();
    fireEvent.change(htmlView.getByLabelText("HTML source code editor"), {
      target: { value: "<h1>Hello Metro</h1>" },
    });
    expect(localStorage.getItem("sparkle_html_writer_files_v1")).toContain("Hello Metro");
    htmlView.unmount();

    const feedbackView = render(<FeedbackMetro navigate={nav} />);
    expect(feedbackView.getByTestId("metro-app-feedback")).toBeInTheDocument();
    fireEvent.click(feedbackView.getByRole("button", { name: "New Feedback" }));
    fireEvent.change(feedbackView.getByLabelText("Summary"), {
      target: { value: "Metro Feedback Test" },
    });
    fireEvent.click(feedbackView.getByRole("button", { name: "Submit Feedback" }));
    expect(localStorage.getItem("waves_user_feedbacks")).toContain("Metro Feedback Test");
    feedbackView.unmount();

    const slateView = render(<SlateboardMetro navigate={nav} />);
    expect(slateView.getByTestId("metro-app-slateboard")).toBeInTheDocument();
    fireEvent.change(slateView.getByLabelText("Slateboard Metro text editor"), {
      target: { value: "# Synced Slateboard Draft" },
    });
    expect(localStorage.getItem("sparkle_notepad_tabs_v2")).toContain("Synced Slateboard Draft");
    slateView.unmount();
  });
});
