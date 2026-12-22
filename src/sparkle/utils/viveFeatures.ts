// @ts-nocheck -- ported as-is from the original Sparkle project, which was not written for this strict TypeScript setup.
import { SystemSettings } from "../hooks/useSettings";

export interface ViveFeatureDefinition {
  key: keyof SystemSettings;
  name: string;
  description: string;
}

export interface ViveFeature extends ViveFeatureDefinition {
  id: string;
}

const VIVE_FEATURE_DEFS: ViveFeatureDefinition[] = [
  {
    key: "liquidGlass",
    name: "Liquid Glass",
    description: "Shiny glassy borders across UI elements",
  },
  {
    key: "tabbedSparkle",
    name: "Tabbed Sodium",
    description: "Transforms the top bar into a multi-tab bar like Sodium File Explorer.",
  },
  {
    key: "refreshedSearchIcon",
    name: "Refreshed Search Icon",
    description: "Updates the top bar search icon for light, dark, and focused states.",
  },
  {
    key: "nativeKeyboard",
    name: "Touch Keyboard",
    description: "Shows an on-screen keyboard when you focus a text field.",
  },
  {
    key: "useFlumojs",
    name: "Use Flumojs",
    description: "Render app emoji with Fluent 3D artwork from Fluent Deck.",
  },
  {
    key: "dynamicSidebarIcons",
    name: "Dynamic Sidebar Icons",
    description: "Animates and highlights sidebar icons dynamically based on active state.",
  },
  {
    key: "animatedBootScreen",
    name: "Animated Boot Screen",
    description: "Displays an animated video boot screen during startup.",
  },
  {
    key: "floatBar",
    name: "FloatBar",
    description:
      "Floats the SodiumOS Mode dockbar with rounded corners and snaps it back to screen corners when a window is maximized.",
  },
  {
    key: "startLayoutConcept",
    name: "StartLayoutConcept",
    description:
      "Replaces the SodiumOS Mode Start menu with a wide layout: Pinned / All Apps / Recents tabs on the left, live widgets on the right, and folder shortcuts in the footer.",
  },
  {
    key: "discoverFunctional",
    name: "DiscoverFunctional",
    description:
      "Activates the full WinUI 3 Sodium User Guide experience in Discover instead of the under-construction screen.",
  },
  {
    key: "winUIDropdownMenus",
    name: "WinUIDropdownMenus",
    description:
      "Updates all dropdown menus across Sodium OS to the WinUI 3 ComboBox & MenuFlyout style with left accent indicator pills.",
  },
  {
    key: "updatedFluentIcons",
    name: "UpdatedFluentIcons",
    description:
      "Replaces all PNG/JPG app icons across Sodium OS with custom hand-crafted Fluent 3D SVG artwork.",
  },
  {
    key: "radiusCornerTest",
    name: "RadiusCornerTest",
    description:
      "Applies prominent rounded corners and refined acrylic styling to all context menus across Sodium OS.",
  },
  {
    key: "webViewWidgetsExperience",
    name: "WebViewWidgetsExperience",
    description:
      "Enables the refreshed translucent frosted-white Widgets Dashboard layout with top navigation tabs, weather radar map, Outlook Calendar, To Do, Phone Link, and Watchlist movers.",
  },
  {
    key: "startScreen",
    name: "StartScreen",
    description:
      "Replaces the Start menu with a full-screen Windows 8 Metro Start screen featuring live tiles, quad clusters, and an A–Z Apps view.",
  },
  {
    key: "metroDialog",
    name: "MetroDialog",
    description:
      "Updates all modal dialogs across Sodium OS to the Windows 8 Metro full-width purple horizontal band design.",
  },
  {
    key: "newFluentIcons",
    name: "NewFluentIcons",
    description:
      "Updates Fluent icons and iconography across Sodium OS to the Microsoft Fluent UI System Icons Regular collection.",
  },
  {
    key: "customMouseCursor",
    name: "CustomMouseCursor",
    description:
      "Replaces the default device mouse pointer with custom Sodium normal arrow and hand select cursors.",
  },
  {
    key: "fluentMenu",
    name: "FluentMenu",
    description:
      "Restyles all OS context menus with crisp square edges, subtle Fluent acrylic frost, full-bleed hover strips, and flush cascaded submenus.",
  },
  {
    key: "sunValleyLayout",
    name: "SunValleyLayout",
    description:
      "Switches the desktop dockbar and Start menu to the left-aligned Sun Valley layout with a docked search box, left navigation rail, A–Z app list, and grouped Live Tiles.",
  },
  {
    key: "newPowerScreenLayout",
    name: "NewPowerScreenLayout",
    description:
      "Places the loading spinner horizontally to the left of the status text on power transition screens (Restarting, Shutting down, Ending session).",
  },
  {
    key: "settingsImmersive",
    name: "Settings Immersive",
    description:
      "Unlocks the Windows 8.1 Settings (UWP) immersive PC Settings app with Project Odion options.",
  },
  {
    key: "charmBars",
    name: "Charm Bars",
    description:
      "Displays the Windows 8 Charms bar when moving the pointer into the top-right or bottom-right corner of the screen.",
  },
  {
    key: "metroOobe",
    name: "Metro OOBE",
    description:
      "Switches the Out of Box Experience (OOBE) to a full-screen Windows 8 Metro setup flow with theme color selection, express settings, and account creation.",
  },
];

const VIVE_IDS_STORAGE_KEY = "sparkle_vive_feature_ids_v1";

const FALLBACK_RANDOM_IDS: Record<string, string> = {
  liquidGlass: "61927504",
  tabbedSparkle: "48291034",
  refreshedSearchIcon: "96642006",
  nativeKeyboard: "71840295",
  useFlumojs: "84920156",
  dynamicSidebarIcons: "92047183",
  animatedBootScreen: "36481927",
  floatBar: "61938472",
  startLayoutConcept: "70415826",
  discoverFunctional: "53918472",
  winUIDropdownMenus: "83719264",
  updatedFluentIcons: "91426853",
  radiusCornerTest: "49281735",
  webViewWidgetsExperience: "58392041",
  startScreen: "64829173",
  metroDialog: "72948105",
  newFluentIcons: "51428973",
  customMouseCursor: "74829315",
  fluentMenu: "62948157",
  sunValleyLayout: "85319462",
  newPowerScreenLayout: "47192836",
  settingsImmersive: "93847125",
  charmBars: "94726183",
  metroOobe: "95183724",
};

function generateRandom8DigitId(existing: Set<string>): string {
  for (let i = 0; i < 50; i++) {
    const candidate = String(Math.floor(10000000 + Math.random() * 90000000));
    if (!existing.has(candidate)) {
      existing.add(candidate);
      return candidate;
    }
  }
  let fallback = 10000000;
  while (existing.has(String(fallback))) {
    fallback++;
  }
  const str = String(fallback);
  existing.add(str);
  return str;
}

function loadOrCreateViveFeatureIds(): Record<string, string> {
  if (typeof window === "undefined") {
    return { ...FALLBACK_RANDOM_IDS };
  }

  let stored: Record<string, string> = {};
  try {
    const raw = localStorage.getItem(VIVE_IDS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        stored = parsed;
      }
    }
  } catch {}

  const used = new Set<string>();
  const resolved: Record<string, string> = {};
  let changed = false;

  for (const def of VIVE_FEATURE_DEFS) {
    const k = String(def.key);
    const existingId =
      k === "refreshedSearchIcon" ? FALLBACK_RANDOM_IDS[k] : (stored[k] ?? FALLBACK_RANDOM_IDS[k]);
    if (existingId !== stored[k]) changed = true;
    if (typeof existingId === "string" && /^\d{8}$/.test(existingId) && !used.has(existingId)) {
      resolved[k] = existingId;
      used.add(existingId);
    } else {
      resolved[k] = generateRandom8DigitId(used);
      changed = true;
    }
  }

  if (changed) {
    try {
      localStorage.setItem(VIVE_IDS_STORAGE_KEY, JSON.stringify(resolved));
    } catch {}
  }

  return resolved;
}

const VIVE_FEATURE_IDS = loadOrCreateViveFeatureIds();

export const VIVE_FEATURES: ViveFeature[] = VIVE_FEATURE_DEFS.map((def) => ({
  ...def,
  id: VIVE_FEATURE_IDS[String(def.key)] || FALLBACK_RANDOM_IDS[String(def.key)],
}));

export function getViveFeatures(): ViveFeature[] {
  return VIVE_FEATURES;
}

export function getViveFeatureId(key: keyof SystemSettings): string | undefined {
  return VIVE_FEATURES.find((f) => f.key === key)?.id;
}

export function findViveFeatureById(id: string): ViveFeature | undefined {
  const cleanId = id.trim();
  return VIVE_FEATURES.find((f) => f.id === cleanId);
}

export function searchViveFeatures(query: string): ViveFeature[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const compactQ = q.replace(/\s+/g, "");
  return VIVE_FEATURES.filter((feat) => {
    const nameLower = feat.name.toLowerCase();
    const compactName = nameLower.replace(/\s+/g, "");
    const keyLower = String(feat.key).toLowerCase();
    return (
      feat.id.includes(q) ||
      nameLower.includes(q) ||
      compactName.includes(compactQ) ||
      keyLower.includes(compactQ)
    );
  }).sort((a, b) => {
    const score = (f: ViveFeature) => {
      if (f.id === q || f.name.toLowerCase() === q) return 0;
      if (f.id.startsWith(q) || f.name.toLowerCase().startsWith(q)) return 1;
      return 2;
    };
    return score(a) - score(b);
  });
}
