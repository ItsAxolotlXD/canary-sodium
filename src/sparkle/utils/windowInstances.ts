// Rules for opening the same app in several windows (Windows mode).

/** Strips the query string from a route. */
const baseOf = (route: string): string => route.split("?")[0] ?? route;

/** Which app a route belongs to; windows of the same app share a group. */
export function getAppGroup(route: string): string {
  const b = baseOf(route);
  if (b === "/" || b === "/home" || b === "/home-preview") return "home";
  if (b === "/live-tv-win32" || b.startsWith("/live-tv-win32/")) return "watch-win32";
  if (b === "/live-tv" || b === "/watch-preview" || b.startsWith("/watch")) return "watch";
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
  if (b === "/notepad-win32" || b.startsWith("/notepad-win32/")) return "notepad-win32";
  if (b === "/notepad" || b.startsWith("/notepad/")) return "notepad";
  if (b === "/html-writer" || b.startsWith("/html-writer/")) return "html-writer";
  if (b === "/pc-settings" || b.startsWith("/pc-settings/")) return "pc-settings";
  if (b === "/project-odion" || b.startsWith("/project-odion/")) return "project-odion";
  if (b === "/store" || b.startsWith("/store/")) return "store";
  if (b === "/file-explorer" || b.startsWith("/file-explorer/")) return "file-explorer";
  if (b === "/files-new" || b.startsWith("/files-new/")) return "files-new";
  if (b === "/task-manager" || b.startsWith("/task-manager/")) return "task-manager";
  if (b === "/direct-command-win32" || b.startsWith("/direct-command-win32/")) {
    return "direct-command-win32";
  }
  if (b === "/direct-command" || b.startsWith("/direct-command/")) return "direct-command";
  if (b === "/win32" || b.startsWith("/win32/")) return "win32";
  if (b === "/feedback-win32" || b.startsWith("/feedback-win32/")) return "feedback-win32";
  if (b === "/feedback" || b.startsWith("/feedback/")) return "feedback";
  if (b === "/calculator-win32" || b.startsWith("/calculator-win32/")) return "calculator-win32";
  if (b === "/calculator" || b.startsWith("/calculator/")) return "calculator";
  if (b === "/weather" || b.startsWith("/weather/")) return "weather";
  if (b === "/clock" || b.startsWith("/clock/")) return "clock";
  if (b === "/craftmine" || b.startsWith("/craftmine/")) return "craftmine";
  if (b === "/photopea" || b.startsWith("/photopea/")) return "photopea";
  if (b === "/what-beats-rock" || b.startsWith("/what-beats-rock/")) return "what-beats-rock";
  if (b === "/yt-quicksaves" || b.startsWith("/yt-quicksaves/")) return "yt-quicksaves";
  if (b === "/infinite-crafts" || b.startsWith("/infinite-crafts/")) return "infinite-crafts";
  if (b === "/design-next-iphone" || b.startsWith("/design-next-iphone/"))
    return "design-next-iphone";
  if (b === "/sandbox" || b.startsWith("/sandbox/")) return "sandbox";
  if (b === "/spotify" || b.startsWith("/spotify/")) return "spotify";
  if (b === "/eaglercraft" || b.startsWith("/eaglercraft/")) return "eaglercraft";
  if (b === "/google-workspace" || b.startsWith("/google-workspace/")) return "google-workspace";
  if (b === "/element" || b.startsWith("/element/")) return "element";
  if (b === "/cleanup-recovery-win32" || b.startsWith("/cleanup-recovery-win32/")) {
    return "cleanup-recovery-win32";
  }
  if (b === "/cleanup-recovery" || b.startsWith("/cleanup-recovery/")) return "cleanup-recovery";
  if (b === "/registry-editor" || b.startsWith("/registry-editor/")) return "registry-editor";
  if (b === "/local-security-policy" || b.startsWith("/local-security-policy/"))
    return "local-security-policy";
  if (b === "/control-panel" || b.startsWith("/control-panel/")) return "control-panel";
  if (b === "/settings" || b.startsWith("/settings")) return "settings";
  if (b === "/sodver-win32" || b.startsWith("/sodver-win32/")) return "sodver-win32";
  if (b === "/sodver" || b.startsWith("/sodver/")) return "sodver";
  return b;
}

const GROUP_LAUNCH_ROUTES: Record<string, string> = {
  home: "/",
  watch: "/live-tv",
  "watch-win32": "/live-tv-win32",
  news: "/news",
  notes: "/notes",
  screenbox: "/screenbox",
  draws: "/draws",
  notepad: "/notepad",
  "notepad-win32": "/notepad-win32",
  "html-writer": "/html-writer",
  "pc-settings": "/pc-settings",
  "project-odion": "/project-odion",
  store: "/store",
  "file-explorer": "/file-explorer",
  "files-new": "/files-new",
  "task-manager": "/task-manager",
  "direct-command": "/direct-command",
  "direct-command-win32": "/direct-command-win32",
  win32: "/win32",
  "feedback-win32": "/feedback-win32",
  feedback: "/feedback",
  calculator: "/calculator",
  "calculator-win32": "/calculator-win32",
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
  "cleanup-recovery-win32": "/cleanup-recovery-win32",
  "registry-editor": "/registry-editor",
  "local-security-policy": "/local-security-policy",
  "control-panel": "/control-panel",
  settings: "/settings",
  sodver: "/sodver",
  "sodver-win32": "/sodver-win32",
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
  "store",
  "sodver",
  "sodver-win32",
  "task-manager",
  "sandbox",
  "cleanup-recovery",
  "cleanup-recovery-win32",
  "registry-editor",
  "local-security-policy",
  "control-panel",
  "win32",
  "watch-win32",
  "feedback-win32",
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
