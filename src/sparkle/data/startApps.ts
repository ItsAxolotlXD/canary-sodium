import type { SystemSettings } from "../hooks/useSettings";

/** Apps that can appear in the Start menu. Icons are attached in WindowsStartMenu. */
export interface StartAppDef {
  id: string;
  label: string;
  route?: string;
  externalUrl?: string;
  keywords: string;
  /** Only listed when developer mode is on. */
  devOnly?: boolean;
  /** Hidden legacy app only launchable via /launch-legacy command. */
  legacyHidden?: boolean;
  /** Only listed when the specified SystemSettings boolean Vive flag is enabled. */
  requiresSetting?: keyof SystemSettings;
}

export const START_APPS: readonly StartAppDef[] = [
  { id: "app-home", label: "Home", route: "/", keywords: "home overview trang chu" },
  {
    id: "app-watch",
    label: "Watch",
    route: "/live-tv",
    keywords: "watch live tv channels truyen hinh",
  },
  {
    id: "app-watch-win32",
    label: "Watch (Win32)",
    route: "/live-tv-win32",
    keywords: "watch win32 classic live tv tuner channels wmplayer truyen hinh co dien",
  },
  {
    id: "app-feed",
    label: "Update blogs",
    route: "/news",
    keywords: "feed news articles update blogs tin tuc",
  },
  {
    id: "app-photos",
    label: "Photos",
    route: "/photos",
    keywords: "photos winui 3 pictures videos albums memories import anh",
  },
  {
    id: "app-gallery",
    label: "Photos (Legacy)",
    route: "/gallery",
    keywords: "gallery photos legacy media album anh",
    legacyHidden: true,
  },
  { id: "app-notes", label: "Notes", route: "/notes", keywords: "notes notepad write ghi chu" },
  { id: "app-draws", label: "Ink Canvas", route: "/draws", keywords: "ink canvas draws paint ve" },
  {
    id: "app-screenbox",
    label: "Screenbox",
    route: "/screenbox",
    keywords: "screenbox vlc media player video",
  },
  { id: "app-camera", label: "Camera", route: "/camera", keywords: "camera photo webcam may anh" },
  {
    id: "app-calculator",
    label: "Calculator",
    route: "/calculator",
    keywords: "calculator calc may tinh standard scientific math toan",
  },
  {
    id: "app-calculator-win32",
    label: "Calculator (Win32)",
    route: "/calculator-win32",
    keywords: "calculator win32 classic calc.exe windows 7 may tinh co dien",
  },
  {
    id: "app-weather",
    label: "Weather",
    route: "/weather",
    keywords: "weather forecast thoi tiet du bao nhiet do rain wind fluentweather",
  },
  {
    id: "app-clock",
    label: "Clock",
    route: "/clock",
    keywords: "clock alarm timer stopwatch world clock focus sessions dong ho bao thuc hen gio",
  },
  {
    id: "app-craftmine",
    label: "Craftmine",
    route: "/craftmine",
    keywords: "craftmine minecraft game",
  },
  {
    id: "app-photopea",
    label: "Photopea",
    route: "/photopea",
    keywords: "photopea photoshop image editor",
  },
  {
    id: "app-what-beats-rock",
    label: "What Beats Rock",
    route: "/what-beats-rock",
    keywords: "what beats rock game paper scissors ai neal",
  },
  {
    id: "app-yt-quicksaves",
    label: "YTQuickSaves",
    route: "/yt-quicksaves",
    keywords: "ytquicksaves yt save youtube video audio downloader ytsave",
  },
  {
    id: "app-infinite-crafts",
    label: "Infinite Crafts",
    route: "/infinite-crafts",
    keywords: "infinite crafts craft neal fun alchemy elements game",
  },
  {
    id: "app-design-next-iphone",
    label: "Design the next iPhone",
    route: "/design-next-iphone",
    keywords: "design the next iphone neal fun apple custom phone game",
  },
  {
    id: "app-sandbox",
    label: "Sandbox",
    route: "/sandbox",
    keywords: "sandbox virtual machine vm may ao sodium os hyper-v isolated",
  },
  {
    id: "app-spotify",
    label: "Spotify",
    route: "/spotify",
    keywords: "spotify music streaming audio podcast songs nhac",
  },
  {
    id: "app-eaglercraft",
    label: "Eaglercraft",
    route: "/eaglercraft",
    keywords: "eaglercraft minecraft web browser voxel game",
  },
  {
    id: "app-google-workspace",
    label: "Google Workspace",
    route: "/google-workspace",
    keywords: "google workspace docs sheets slides drive gmail meet productivity",
  },
  {
    id: "app-file-explorer",
    label: "Flow Explorer",
    route: "/file-explorer",
    keywords:
      "flow explorer file explorer files folders drives documents downloads pictures explorer tep tin thu muc",
  },
  {
    id: "app-files-new",
    label: "Flow",
    route: "/files-new",
    keywords:
      "flow files new onedrive modern explorer cloud sync local disk documents pictures tep tin moi",
  },
  {
    id: "app-task-manager",
    label: "Task Manager",
    route: "/task-manager",
    keywords:
      "task manager taskmgr processes performance cpu gpu memory disk network startup services tasks quan ly tac vu",
  },
  {
    id: "app-direct-command",
    label: "Direct Command",
    route: "/direct-command",
    keywords:
      "direct command cmd terminal console shell task-run element.exe vivetool winui 3 lenh",
  },
  {
    id: "app-direct-command-win32",
    label: "Direct Command (Win32)",
    route: "/direct-command-win32",
    keywords: "direct command win32 cmd.exe classic console command prompt co dien",
  },
  {
    id: "app-notepad",
    label: "Stateboard",
    route: "/notepad",
    keywords: "stateboard notepad text editor markdown plain text ghi chu winui 3",
  },
  {
    id: "app-notepad-win32",
    label: "Slateboard (Win32)",
    route: "/notepad-win32",
    keywords: "slateboard stateboard notepad.exe win32 classic text editor ghi chu co dien",
  },
  {
    id: "app-html-writer",
    label: "HTML Writer",
    route: "/html-writer",
    keywords: "html writer code editor css js preview winui 3 viet chay html",
  },
  {
    id: "app-text-detector",
    label: "Screensight",
    route: "/text-detector",
    keywords:
      "screensight text detector ocr screen capture scan copy find on screen snipping extract text trich xuat van ban man hinh",
  },
  {
    id: "app-element",
    label: "Element",
    route: "/element",
    keywords: "element browser internet web surf edge chrome firefox winui 3 tabs trinh duyet",
  },
  {
    id: "app-cleanup-recovery",
    label: "Cleanup and Recover Drives",
    route: "/cleanup-recovery",
    keywords:
      "cleanup and recover drives cleanup and recover dives disk cleanup recovery drive system restore storage winui 3",
  },
  {
    id: "app-cleanup-recovery-win32",
    label: "Cleanup and Recover Drives (Win32)",
    route: "/cleanup-recovery-win32",
    keywords:
      "cleanup and recover drives win32 classic cleanmgr.exe rstrui recoverydrive windows 7 co dien",
  },
  {
    id: "app-registry-editor",
    label: "Registry Editor",
    route: "/registry-editor",
    keywords: "registry editor regedit hkey local machine current user system config winui 3",
  },
  {
    id: "app-local-security-policy",
    label: "Local Security Policy",
    route: "/local-security-policy",
    keywords: "local security policy secpol gpo password lockout audit firewall security winui 3",
  },
  {
    id: "app-control-panel",
    label: "Control Panel",
    route: "/control-panel",
    keywords:
      "control panel aero vista windows 7 classic settings system programs personalization accounts hardware sound",
  },
  {
    id: "app-channels",
    label: "Channels",
    route: "/channels",
    keywords: "channels tv directory danh sach kenh",
  },
  { id: "app-favorites", label: "Favorites", route: "/favorites", keywords: "favorites yeu thich" },
  {
    id: "app-winui3",
    label: "WinUI 3",
    route: "/winui-3",
    keywords: "winui 3 gallery fluent design",
  },
  {
    id: "app-win32",
    label: "Win32",
    route: "/win32",
    keywords: "win32 design principles gallery library comctl32 classic controls ui",
  },
  {
    id: "app-search",
    label: "Advanced Search Features",
    route: "/search",
    keywords:
      "advanced search features search spotlight find commands files settings regex velocity tim kiem",
  },
  { id: "app-feedback", label: "Feedback", route: "/feedback", keywords: "feedback gop y" },
  {
    id: "app-feedback-win32",
    label: "Feedback (Win32)",
    route: "/feedback-win32",
    keywords: "feedback win32 classic property sheet bug report gop y co dien",
  },
  {
    id: "app-discord",
    label: "Discord",
    externalUrl: "https://discord.gg/wcdjaDDayK",
    keywords: "discord community",
  },
  {
    id: "app-pc-settings",
    label: "Settings (Legacy)",
    route: "/pc-settings",
    keywords:
      "pc settings legacy windows 11 system bluetooth network personalization update optional features keybinds",
    legacyHidden: true,
  },
  {
    id: "app-project-odion",
    label: "Project Odion",
    route: "/project-odion",
    keywords:
      "project odion settings winui 3 system network bluetooth personalization apps accounts date time accessibility about sodium",
  },
  {
    id: "app-settings-uwp",
    label: "Settings (UWP)",
    route: "/settings-uwp",
    keywords:
      "settings uwp settngs pc settings immersive metro windows 8 project odion personalise devices accounts privacy network",
    requiresSetting: "settingsImmersive",
  },
  {
    id: "app-store",
    label: "Sodium Store",
    route: "/store",
    keywords:
      "sodium store microsoft store apps games essentials productivity entertainment install get app updates cua hang ung dung",
  },

  {
    id: "app-sodver",
    label: "About Sodium",
    route: "/sodver",
    keywords: "about sodium sodver winver version build os info",
  },
  {
    id: "app-sodver-win32",
    label: "About Sodium (Win32)",
    route: "/sodver-win32",
    keywords: "about sodium sodver winver win32 classic build os info",
  },
  {
    id: "app-insider",
    label: "Insider Flags",
    route: "/test",
    keywords: "insider flags lab test developer",
    devOnly: true,
  },
];
