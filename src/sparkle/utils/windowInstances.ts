// Rules for opening the same app in several windows (Windows mode).

/** Strips the query string from a route. */
const baseOf = (route: string): string => route.split("?")[0] ?? route;

/** Which app a route belongs to; windows of the same app share a group. */
export function getAppGroup(route: string): string {
  const b = baseOf(route);
  if (b === "/" || b === "/home" || b === "/home-preview") return "home";
  if (
    b === "/watch-metro" ||
    b.startsWith("/watch-metro/") ||
    b === "/live-tv-metro" ||
    b.startsWith("/live-tv-metro/")
  )
    return "watch-metro";
  if (b === "/live-tv" || b === "/watch-preview" || b.startsWith("/watch")) return "watch";
  if (b === "/camera-metro" || b.startsWith("/camera-metro/")) return "camera-metro";
  if (b === "/store-metro" || b.startsWith("/store-metro/")) return "store-metro";
  if (b === "/photos-metro" || b.startsWith("/photos-metro/")) return "photos-metro";
  if (b === "/html-writer-metro" || b.startsWith("/html-writer-metro/")) return "html-writer-metro";
  if (b === "/feedback-metro" || b.startsWith("/feedback-metro/")) return "feedback-metro";
  if (
    b === "/slateboard-metro" ||
    b.startsWith("/slateboard-metro/") ||
    b === "/notepad-metro" ||
    b.startsWith("/notepad-metro/")
  )
    return "slateboard-metro";
  if (b === "/news" || b === "/updates" || b.startsWith("/news/") || b.startsWith("/article"))
    return "news";
  if (
    b === "/notes" ||
    b.startsWith("/notes/") ||
    b === "/write" ||
    b === "/present" ||
    b === "/table"
  )
    return "notes";
  if (b === "/vlc" || b === "/screenbox" || b === "/screenbug") return "screenbox";
  if (b === "/draws" || b.startsWith("/draws/")) return "draws";
  if (b === "/notepad" || b.startsWith("/notepad/")) return "notepad";
  if (b === "/html-writer" || b.startsWith("/html-writer/")) return "html-writer";
  if (b === "/settings-uwp2" || b.startsWith("/settings-uwp2/")) return "settings-uwp2";
  if (b === "/settings-uwp" || b.startsWith("/settings-uwp/")) return "settings-uwp";
  if (
    b === "/pc-settings" ||
    b.startsWith("/pc-settings/") ||
    b === "/settings" ||
    b.startsWith("/settings/")
  )
    return "pc-settings";
  if (b === "/sodver" || b.startsWith("/sodver/")) return "sodver";
  return b;
}

const GROUP_LAUNCH_ROUTES: Record<string, string> = {
  home: "/",
  watch: "/live-tv",
  "watch-metro": "/watch-metro",
  "camera-metro": "/camera-metro",
  "store-metro": "/store-metro",
  "photos-metro": "/photos-metro",
  "html-writer-metro": "/html-writer-metro",
  "feedback-metro": "/feedback-metro",
  "slateboard-metro": "/slateboard-metro",
  news: "/news",
  notes: "/notes",
  screenbox: "/screenbox",
  draws: "/draws",
  notepad: "/notepad",
  "html-writer": "/html-writer",
  "pc-settings": "/pc-settings",
  "project-odion": "/project-odion",
  "settings-uwp": "/settings-uwp",
  "settings-uwp2": "/settings-uwp2",
  store: "/store",
  "file-explorer": "/file-explorer",
  "files-new": "/files-new",
  "task-manager": "/task-manager",
  "direct-command": "/direct-command",
  feedback: "/feedback",
  calculator: "/calculator",
  weather: "/weather",
  clock: "/clock",
  craftmine: "/craftmine",
  photopea: "/photopea",
  "what-beats-rock": "/what-beats-rock",
  "yt-quicksaves": "/yt-quicksaves",
  "infinite-crafts": "/infinite-crafts",
  "design-next-iphone": "/design-next-iphone",
  sandbox: "/sandbox",
  spotify: "/spotify",
  eaglercraft: "/eaglercraft",
  "google-workspace": "/google-workspace",
  element: "/element",
  "cleanup-recovery": "/cleanup-recovery",
  "registry-editor": "/registry-editor",
  "local-security-policy": "/local-security-policy",
  "control-panel": "/control-panel",
  settings: "/pc-settings",
  sodver: "/sodver",
};

/** The route a fresh window of this app starts on (its home screen, not the current page). */
export function getAppLaunchRoute(route: string): string {
  const group = getAppGroup(route);
  return GROUP_LAUNCH_ROUTES[group] ?? baseOf(route);
}

/** Apps that, like Windows Settings, only ever have one window. */
const SINGLE_INSTANCE_GROUPS = new Set([
  "settings",
  "pc-settings",
  "project-odion",
  "settings-uwp",
  "settings-uwp2",
  "store",
  "store-metro",
  "sodver",
  "task-manager",
  "sandbox",
  "cleanup-recovery",
  "registry-editor",
  "local-security-policy",
  "control-panel",
  "watch-metro",
  "camera-metro",
  "photos-metro",
  "html-writer-metro",
  "feedback-metro",
  "slateboard-metro",
  "messages",
]);

export function isSingleInstanceApp(route: string): boolean {
  return SINGLE_INSTANCE_GROUPS.has(getAppGroup(route));
}

export const CASCADE_STEP_X = 28;
export const CASCADE_STEP_Y = 24;

export interface CascadeBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Places a new window one step down-right of the previous window of the same app,
 * wrapping back to the top-left corner of the work area when it would run off screen.
 */
export function cascadeFrom(
  previous: CascadeBounds,
  size: { width: number; height: number },
  area: { minX: number; minY: number; maxX: number; maxY: number },
): { x: number; y: number } {
  let x = previous.x + CASCADE_STEP_X;
  let y = previous.y + CASCADE_STEP_Y;
  if (x + size.width > area.maxX) x = area.minX + CASCADE_STEP_X;
  if (y + size.height > area.maxY) y = area.minY + CASCADE_STEP_Y;
  return { x, y };
}
