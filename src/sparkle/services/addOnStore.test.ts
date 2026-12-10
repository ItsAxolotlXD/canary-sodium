// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resetGlobalSettingsToDefault } from "../hooks/useSettings";
import {
  applyUltimatePreset,
  exportUltimateConfigJson,
  importUltimateConfigJson,
  installAddOn,
  isAddOnInstalled,
  reloadAddOnStoresFromStorage,
  resetUltimateCustomization,
  uninstallAddOn,
  updateChristmasConfig,
  updateUltimateSection,
} from "./addOnStore";

const readSystemSettings = () =>
  JSON.parse(localStorage.getItem("waves_system_settings") || "{}") as Record<string, unknown>;

describe("addOnStore", () => {
  beforeEach(() => {
    localStorage.clear();
    resetGlobalSettingsToDefault();
    reloadAddOnStoresFromStorage();
  });

  afterEach(() => {
    localStorage.clear();
    resetGlobalSettingsToDefault();
    reloadAddOnStoresFromStorage();
  });

  it("installs Windows 8 MetroUI Experience Pack to turn ON all Windows 8 Velocity features and turns them OFF on uninstall", () => {
    installAddOn("addon-win8-metroui");
    expect(isAddOnInstalled("addon-win8-metroui")).toBe(true);

    const enabled = readSystemSettings();
    expect(enabled.startScreen).toBe(true);
    expect(enabled.metroDialog).toBe(true);
    expect(enabled.settingsImmersive).toBe(true);
    expect(enabled.charmBars).toBe(true);
    expect(enabled.metroOobe).toBe(true);
    expect(enabled.sunValleyLayout).toBe(false);

    uninstallAddOn("addon-win8-metroui");
    expect(isAddOnInstalled("addon-win8-metroui")).toBe(false);

    const disabled = readSystemSettings();
    expect(disabled.startScreen).toBe(false);
    expect(disabled.metroDialog).toBe(false);
    expect(disabled.settingsImmersive).toBe(false);
    expect(disabled.charmBars).toBe(false);
    expect(disabled.metroOobe).toBe(false);
  });

  it("installs Windows Sun Valley Experience Pack to turn ON all Sun Valley Velocity features and turns them OFF on uninstall", () => {
    installAddOn("addon-sun-valley");
    expect(isAddOnInstalled("addon-sun-valley")).toBe(true);

    const enabled = readSystemSettings();
    expect(enabled.sunValleyLayout).toBe(true);
    expect(enabled.fluentMenu).toBe(true);
    expect(enabled.coloredTiles).toBe(true);
    expect(enabled.newPowerScreenLayout).toBe(true);
    expect(enabled.startScreen).toBe(false);

    uninstallAddOn("addon-sun-valley");
    expect(isAddOnInstalled("addon-sun-valley")).toBe(false);

    const disabled = readSystemSettings();
    expect(disabled.sunValleyLayout).toBe(false);
    expect(disabled.fluentMenu).toBe(false);
    expect(disabled.coloredTiles).toBe(false);
    expect(disabled.newPowerScreenLayout).toBe(false);
  });

  it("installs Sodium Ultimate Customization Tool, applies Linux presets, updates DOM vars, and supports JSON import/export", () => {
    expect(document.documentElement.getAttribute("data-ult-enabled")).toBe("false");

    installAddOn("addon-ultimate-customization");
    expect(isAddOnInstalled("addon-ultimate-customization")).toBe(true);
    expect(document.documentElement.getAttribute("data-ult-enabled")).toBe("true");

    applyUltimatePreset("hyprland-glass");
    expect(document.documentElement.getAttribute("data-ult-taskbar")).toBe("true");
    expect(document.documentElement.getAttribute("data-ult-crisp-borders")).toBe("true");
    expect(document.documentElement.style.getPropertyValue("--ult-tb-radius")).toBe("20px");

    applyUltimatePreset("cyberpunk-term");
    expect(document.documentElement.getAttribute("data-ult-mono")).toBe("true");

    updateUltimateSection("startMenu", { gridColumns: 8, hideRecommended: true });
    expect(document.documentElement.style.getPropertyValue("--ult-start-cols")).toBe("8");

    const exported = exportUltimateConfigJson();
    resetUltimateCustomization();
    expect(document.documentElement.getAttribute("data-ult-taskbar")).toBe("false");

    const imported = importUltimateConfigJson(exported);
    expect(imported.ok).toBe(true);
    expect(document.documentElement.style.getPropertyValue("--ult-start-cols")).toBe("8");

    uninstallAddOn("addon-ultimate-customization");
    expect(document.documentElement.getAttribute("data-ult-enabled")).toBe("false");
  });

  it("installs Christmas Holiday Celebration Pack, syncs DOM holiday attribute, and supports toggling", () => {
    installAddOn("addon-christmas-holiday");
    expect(isAddOnInstalled("addon-christmas-holiday")).toBe(true);
    expect(document.documentElement.getAttribute("data-ult-christmas")).toBe("true");

    updateChristmasConfig({ enabled: false });
    expect(document.documentElement.getAttribute("data-ult-christmas")).toBe("false");

    updateChristmasConfig({ enabled: true, snowDensity: "blizzard" });
    expect(document.documentElement.getAttribute("data-ult-christmas")).toBe("true");

    uninstallAddOn("addon-christmas-holiday");
    expect(isAddOnInstalled("addon-christmas-holiday")).toBe(false);
    expect(document.documentElement.getAttribute("data-ult-christmas")).toBe("false");
  });
});
