import { describe, expect, it } from "vitest";
import { findViveFeatureById, getViveFeatureId, getViveFeatures } from "./viveFeatures";
import { DEFAULT_SETTINGS } from "../hooks/useSettings";

describe("StartLayoutConcept Vive feature", () => {
  it("is registered with an 8-digit ID", () => {
    const id = getViveFeatureId("startLayoutConcept");
    expect(id).toMatch(/^\d{8}$/);
    expect(findViveFeatureById(id ?? "")?.name).toBe("StartLayoutConcept");
  });

  it("has an ID that no other Vive feature uses", () => {
    const ids = getViveFeatures().map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("is enabled by default so the Start layout concept is active out of the box", () => {
    expect(DEFAULT_SETTINGS.startLayoutConcept).toBe(true);
  });
});

describe("DiscoverFunctional Vive feature", () => {
  it("is registered with an 8-digit ID", () => {
    const id = getViveFeatureId("discoverFunctional");
    expect(id).toMatch(/^\d{8}$/);
    expect(findViveFeatureById(id ?? "")?.name).toBe("DiscoverFunctional");
  });

  it("is disabled by default", () => {
    expect(DEFAULT_SETTINGS.discoverFunctional).toBe(false);
  });
});

describe("WinUIDropdownMenus Vive feature", () => {
  it("is registered with an 8-digit ID", () => {
    const id = getViveFeatureId("winUIDropdownMenus");
    expect(id).toMatch(/^\d{8}$/);
    expect(findViveFeatureById(id ?? "")?.name).toBe("WinUIDropdownMenus");
  });

  it("is enabled by default", () => {
    expect(DEFAULT_SETTINGS.winUIDropdownMenus).toBe(true);
  });
});

describe("UpdatedFluentIcons Vive feature", () => {
  it("is registered with an 8-digit ID", () => {
    const id = getViveFeatureId("updatedFluentIcons");
    expect(id).toMatch(/^\d{8}$/);
    expect(findViveFeatureById(id ?? "")?.name).toBe("UpdatedFluentIcons");
  });

  it("is disabled by default", () => {
    expect(DEFAULT_SETTINGS.updatedFluentIcons).toBe(false);
  });
});

describe("RadiusCornerTest Vive feature", () => {
  it("is registered with an 8-digit ID", () => {
    const id = getViveFeatureId("radiusCornerTest");
    expect(id).toMatch(/^\d{8}$/);
    expect(findViveFeatureById(id ?? "")?.name).toBe("RadiusCornerTest");
  });

  it("is enabled by default", () => {
    expect(DEFAULT_SETTINGS.radiusCornerTest).toBe(true);
  });
});

describe("WebViewWidgetsExperience Vive feature", () => {
  it("is registered with an 8-digit ID", () => {
    const id = getViveFeatureId("webViewWidgetsExperience");
    expect(id).toMatch(/^\d{8}$/);
    expect(findViveFeatureById(id ?? "")?.name).toBe("WebViewWidgetsExperience");
  });

  it("is enabled by default", () => {
    expect(DEFAULT_SETTINGS.webViewWidgetsExperience).toBe(true);
  });
});

describe("StartScreen Vive feature", () => {
  it("is registered with an 8-digit ID", () => {
    const id = getViveFeatureId("startScreen");
    expect(id).toMatch(/^\d{8}$/);
    expect(findViveFeatureById(id ?? "")?.name).toBe("StartScreen");
  });

  it("is disabled by default", () => {
    expect(DEFAULT_SETTINGS.startScreen).toBe(false);
  });
});

describe("MetroDialog Vive feature", () => {
  it("is registered with an 8-digit ID", () => {
    const id = getViveFeatureId("metroDialog");
    expect(id).toMatch(/^\d{8}$/);
    expect(findViveFeatureById(id ?? "")?.name).toBe("MetroDialog");
  });

  it("is disabled by default", () => {
    expect(DEFAULT_SETTINGS.metroDialog).toBe(false);
  });
});
