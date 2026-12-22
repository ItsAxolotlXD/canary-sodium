import React from "react";
import { describe, expect, it, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import { START_APP_ICONS } from "./StartAppIcons";
import { updateGlobalSetting } from "../hooks/useSettings";

const IMAGE_ICON_APP_IDS = new Set([
  "app-winui3",
  "app-search",
  "app-what-beats-rock",
  "app-yt-quicksaves",
  "app-infinite-crafts",
  "app-design-next-iphone",
  "app-spotify",
  "app-eaglercraft",
  "app-google-workspace",
  "app-finder",
]);

describe("UpdatedFluentIcons in START_APP_ICONS", () => {
  afterEach(() => {
    updateGlobalSetting("updatedFluentIcons", false);
    cleanup();
  });

  it("renders custom SVG icons across built-in apps while keeping web/PNG images where configured", () => {
    updateGlobalSetting("updatedFluentIcons", true);

    for (const [appId, renderIcon] of Object.entries(START_APP_ICONS)) {
      const { container } = render(<div>{renderIcon("w-8 h-8")}</div>);
      if (IMAGE_ICON_APP_IDS.has(appId)) {
        expect(container.querySelector("img"), `Expected <img> for ${appId}`).not.toBeNull();
      } else {
        expect(container.querySelector("img"), `Unexpected <img> for ${appId}`).toBeNull();
        expect(container.querySelector("svg"), `Expected <svg> for ${appId}`).not.toBeNull();
      }
      if (appId === "app-pc-settings") {
        expect(
          container.querySelector("rect"),
          "Settings icon should not have monitor rect",
        ).toBeNull();
      }
      cleanup();
    }
  });
});

describe("NewFluentIcons in START_APP_ICONS", () => {
  afterEach(() => {
    updateGlobalSetting("newFluentIcons", false);
    cleanup();
  });

  it("renders Fluent Regular icons for built-in apps while preserving Control Panel Aero and web favicons", () => {
    updateGlobalSetting("newFluentIcons", true);

    const fluentApps = ["app-home", "app-settings", "app-registry-editor", "app-element"];
    for (const appId of fluentApps) {
      const { container } = render(<div>{START_APP_ICONS[appId]("w-8 h-8")}</div>);
      expect(
        container.querySelector("[data-fluent-regular]"),
        `Expected Fluent Regular badge for ${appId}`,
      ).not.toBeNull();
      expect(container.querySelector("svg")).not.toBeNull();
      cleanup();
    }

    const cp = render(<div>{START_APP_ICONS["app-control-panel"]("w-8 h-8")}</div>);
    expect(cp.container.querySelector("[data-fluent-regular]")).toBeNull();
    expect(cp.container.querySelector("svg")).not.toBeNull();
    cleanup();

    for (const appId of IMAGE_ICON_APP_IDS) {
      if (appId === "app-winui3") continue;
      const { container } = render(<div>{START_APP_ICONS[appId]("w-8 h-8")}</div>);
      expect(container.querySelector("img"), `Expected <img> for ${appId}`).not.toBeNull();
      expect(container.querySelector("[data-fluent-regular]")).toBeNull();
      cleanup();
    }
  });
});
