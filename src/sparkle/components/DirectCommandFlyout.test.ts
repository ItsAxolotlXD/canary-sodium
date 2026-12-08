// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS } from "../hooks/useSettings";
import { resolveLegacyLaunchTarget } from "./DirectCommandFlyout";
import {
  START_OOBE_EVENT,
  executeDirectCommand,
  resolveLegacyCommandTarget,
} from "../utils/directCommandEngine";

describe("resolveLegacyLaunchTarget (/launch-legacy)", () => {
  it("resolves photos variants to /gallery (Photos (Legacy))", () => {
    expect(resolveLegacyLaunchTarget("photos")).toEqual({
      kind: "route",
      route: "/gallery",
      label: "Photos (Legacy)",
    });
    expect(resolveLegacyLaunchTarget("/photos")).toEqual({
      kind: "route",
      route: "/gallery",
      label: "Photos (Legacy)",
    });
    expect(resolveLegacyLaunchTarget("Photos (Legacy)")).toEqual({
      kind: "route",
      route: "/gallery",
      label: "Photos (Legacy)",
    });
  });

  it("resolves settings-1 and legacy settings variants to /pc-settings (Settings (Legacy))", () => {
    expect(resolveLegacyLaunchTarget("settings-1")).toEqual({
      kind: "route",
      route: "/pc-settings",
      label: "Settings (Legacy)",
    });
    expect(resolveLegacyLaunchTarget("settings")).toEqual({
      kind: "route",
      route: "/pc-settings",
      label: "Settings (Legacy)",
    });
    expect(resolveLegacyLaunchTarget("/settings-legacy")).toEqual({
      kind: "route",
      route: "/pc-settings",
      label: "Settings (Legacy)",
    });
  });

  it("resolves settings-2 and seitings-2 variants to /pc-settings (Settings (Legacy))", () => {
    expect(resolveLegacyLaunchTarget("settings-2")).toEqual({
      kind: "route",
      route: "/pc-settings",
      label: "Settings (Legacy)",
    });
    expect(resolveLegacyLaunchTarget("seitings-2")).toEqual({
      kind: "route",
      route: "/pc-settings",
      label: "Settings (Legacy)",
    });
  });

  it("resolves spotlight and advanced search variants to /search (Advanced Search Features)", () => {
    expect(resolveLegacyLaunchTarget("spotlight")).toEqual({
      kind: "route",
      route: "/search",
      label: "Advanced Search Features",
    });
    expect(resolveLegacyLaunchTarget("Spotlight Search")).toEqual({
      kind: "route",
      route: "/search",
      label: "Advanced Search Features",
    });
    expect(resolveLegacyLaunchTarget("advanced search features")).toEqual({
      kind: "route",
      route: "/search",
      label: "Advanced Search Features",
    });
  });

  it("resolves discord to external Discord invite URL", () => {
    expect(resolveLegacyLaunchTarget("discord")).toEqual({
      kind: "external",
      url: "https://discord.gg/wcdjaDDayK",
      label: "Discord",
    });
  });

  it("resolves app-experience and sodium-os in /legacy-launch command", () => {
    expect(resolveLegacyCommandTarget("app-experience")).toEqual({
      kind: "experience",
      mode: "app",
      label: "App experience (Sparkle Classic)",
    });
    expect(resolveLegacyCommandTarget("sodium-os")).toEqual({
      kind: "experience",
      mode: "os",
      label: "SodiumOS Desktop Mode",
    });
  });

  it("returns null for empty or unrecognized targets", () => {
    expect(resolveLegacyLaunchTarget("")).toBeNull();
    expect(resolveLegacyLaunchTarget("unknown-app")).toBeNull();
  });

  it("executes /start-oobe /win8 and /start-oobe /win11 with matching OOBE style events", () => {
    const events: Array<"metro" | "fluent" | undefined> = [];
    const listener = (e: Event) => {
      events.push((e as CustomEvent<{ style?: "metro" | "fluent" }>).detail?.style);
    };
    window.addEventListener(START_OOBE_EVENT, listener);

    const onCloseAfterLaunch = vi.fn();
    const ctx = {
      settings: DEFAULT_SETTINGS,
      updateSetting: vi.fn(),
      onCloseAfterLaunch,
    };

    const win8Res = executeDirectCommand("/start-oobe /win8", ctx);
    expect(win8Res.lines[0]?.tone).toBe("success");
    expect(events).toEqual(["metro"]);

    const win11Res = executeDirectCommand("/start-oobe /win11", ctx);
    expect(win11Res.lines[0]?.tone).toBe("success");
    expect(events).toEqual(["metro", "fluent"]);
    expect(onCloseAfterLaunch).toHaveBeenCalledTimes(2);

    const invalidRes = executeDirectCommand("/start-oobe /unknown", ctx);
    expect(invalidRes.lines[0]?.tone).toBe("error");

    window.removeEventListener(START_OOBE_EVENT, listener);
  });
});
