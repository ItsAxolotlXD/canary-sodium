import { describe, expect, it } from "vitest";
import {
  findViveFeatureById,
  getViveFeatureId,
  getViveFeatures,
  searchViveFeatures,
} from "./viveFeatures";
import { DEFAULT_SETTINGS } from "../hooks/useSettings";

describe("Liquid Glass Vive feature", () => {
  it("is registered with an 8-digit ID and the requested description", () => {
    const id = getViveFeatureId("liquidGlass");
    expect(id).toMatch(/^\d{8}$/);
    expect(findViveFeatureById(id ?? "")?.name).toBe("Liquid Glass");
    expect(findViveFeatureById(id ?? "")?.description).toBe(
      "Shiny glassy borders across UI elements",
    );
  });

  it("is enabled by default to preserve the current glass outline appearance", () => {
    expect(DEFAULT_SETTINGS.liquidGlass).toBe(true);
  });
});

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

  it("is disabled by default (all Windows 8 / Metro UI Vive features default to off)", () => {
    expect(DEFAULT_SETTINGS.startScreen).toBe(false);
    expect(DEFAULT_SETTINGS.metroDialog).toBe(false);
    expect(DEFAULT_SETTINGS.settingsImmersive).toBe(false);
    expect(DEFAULT_SETTINGS.charmBars).toBe(false);
    expect(DEFAULT_SETTINGS.metroOobe).toBe(false);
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

describe("NewFluentIcons Vive feature", () => {
  it("is registered with an 8-digit ID", () => {
    const id = getViveFeatureId("newFluentIcons");
    expect(id).toMatch(/^\d{8}$/);
    expect(findViveFeatureById(id ?? "")?.name).toBe("NewFluentIcons");
  });

  it("is disabled by default", () => {
    expect(DEFAULT_SETTINGS.newFluentIcons).toBe(false);
  });
});

describe("CustomMouseCursor Vive feature", () => {
  it("is registered with an 8-digit ID", () => {
    const id = getViveFeatureId("customMouseCursor");
    expect(id).toMatch(/^\d{8}$/);
    expect(findViveFeatureById(id ?? "")?.name).toBe("CustomMouseCursor");
  });

  it("is disabled by default", () => {
    expect(DEFAULT_SETTINGS.customMouseCursor).toBe(false);
  });
});

describe("searchViveFeatures", () => {
  it("finds Velocity features by name or partial name", () => {
    const matches = searchViveFeatures("NewFluent");
    expect(matches.some((f) => f.key === "newFluentIcons" && f.name === "NewFluentIcons")).toBe(
      true,
    );

    const cursorMatches = searchViveFeatures("CustomMouseCursor");
    expect(
      cursorMatches.some((f) => f.key === "customMouseCursor" && f.name === "CustomMouseCursor"),
    ).toBe(true);
  });

  it("finds Velocity features by 8-digit ID", () => {
    const id = getViveFeatureId("newFluentIcons") ?? "";
    const matches = searchViveFeatures(id);
    expect(matches[0]?.key).toBe("newFluentIcons");
    expect(matches[0]?.id).toBe(id);

    const cursorId = getViveFeatureId("customMouseCursor") ?? "";
    const cursorMatches = searchViveFeatures(cursorId);
    expect(cursorMatches[0]?.key).toBe("customMouseCursor");
    expect(cursorMatches[0]?.id).toBe(cursorId);
  });
});
