import { describe, expect, it } from "vitest";
import { resolveLegacyLaunchTarget } from "./DirectCommandFlyout";
import { resolveLegacyCommandTarget } from "../utils/directCommandEngine";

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

  it("resolves settings-1 variants to /settings (Settings (Legacy))", () => {
    expect(resolveLegacyLaunchTarget("settings-1")).toEqual({
      kind: "route",
      route: "/settings",
      label: "Settings (Legacy)",
    });
    expect(resolveLegacyLaunchTarget("settings")).toEqual({
      kind: "route",
      route: "/settings",
      label: "Settings (Legacy)",
    });
    expect(resolveLegacyLaunchTarget("/settings-legacy")).toEqual({
      kind: "route",
      route: "/settings",
      label: "Settings (Legacy)",
    });
  });

  it("resolves settings-2 and seitings-2 variants to /pc-settings (Settings (Legacy 2))", () => {
    expect(resolveLegacyLaunchTarget("settings-2")).toEqual({
      kind: "route",
      route: "/pc-settings",
      label: "Settings (Legacy 2)",
    });
    expect(resolveLegacyLaunchTarget("seitings-2")).toEqual({
      kind: "route",
      route: "/pc-settings",
      label: "Settings (Legacy 2)",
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
});
