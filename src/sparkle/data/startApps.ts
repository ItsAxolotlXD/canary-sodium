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
    id: "app-watch-metro",
    label: "Watch (Metro)",
    route: "/watch-metro",
    keywords: "watch metro uwp fullscreen live tv channels truyen hinh windows 8",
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
    id: "app-photos-metro",
    label: "Photos (Metro)",
    route: "/photos-metro",
    keywords: "photos metro uwp fullscreen pictures gallery albums windows 8 anh",
  },
  {
    id: "app-gallery",
    label: "Photos (Legacy)",
    route: "/gallery",
    keywords: "gallery photos legacy media album anh",
    legacyHidden: true,
  },
  {
    id: "app-messages",
    label: "Messages",
    route: "/messages",
    keywords: "messages imessage chat texting conversations tin nhan",
  },
  {
    id: "app-finder",
    label: "Finder",
    route: "/finder",
    keywords:
      "finder macos files folders documents recents shared icloud airdrop tags desktop downloads applications tim kiem tep thu muc",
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
    id: "app-camera-metro",
    label: "Camera (Metro)",
    route: "/camera-metro",
    keywords: "camera metro uwp fullscreen photo webcam snapshot windows 8 may anh",
  },
  {
    id: "app-calculator",
    label: "Calculator",
    route: "/calculator",
    keywords: "calculator calc may tinh standard scientific math toan",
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
    id: "app-notepad",
    label: "Slateboard",
    route: "/notepad",
    keywords: "slateboard notepad text editor markdown plain text ghi chu winui 3",
  },
  {
    id: "app-slateboard-metro",
    label: "Slateboard (Metro)",
    route: "/slateboard-metro",
    keywords: "slateboard notepad metro uwp fullscreen text editor markdown windows 8",
  },
  {
    id: "app-html-writer",
    label: "HTML Writer",
    route: "/html-writer",
    keywords: "html writer code editor css js preview winui 3 viet chay html",
  },
  {
    id: "app-html-writer-metro",
    label: "HTML Writer (Metro)",
    route: "/html-writer-metro",
    keywords: "html writer metro uwp fullscreen code editor css js preview windows 8",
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
    id: "app-search",
    label: "Advanced Search Features",
    route: "/search",
    keywords:
      "advanced search features search spotlight find commands files settings regex velocity tim kiem",
  },
  { id: "app-feedback", label: "Feedback", route: "/feedback", keywords: "feedback gop y" },
  {
    id: "app-feedback-metro",
    label: "Feedback (Metro)",
    route: "/feedback-metro",
    keywords: "feedback hub metro uwp fullscreen community bug report windows 8 gop y",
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
    id: "app-settings-uwp2",
    label: "Settings (UWP 2)",
    route: "/settings-uwp2",
    keywords: "settings uwp 2 windows 10 system devices personalization privacy network",
  },
  {
    id: "app-store",
    label: "Sodium Store",
    route: "/store",
    keywords:
      "sodium store microsoft store apps games essentials productivity entertainment install get app updates cua hang ung dung",
  },
  {
    id: "app-store-metro",
    label: "Store (Metro)",
    route: "/store-metro",
    keywords:
      "store metro uwp fullscreen windows 8 apps games essentials productivity entertainment install cua hang",
  },

  {
    id: "app-sodver",
    label: "About Sodium",
    route: "/sodver",
    keywords: "about sodium sodver winver version build os info",
  },
  {
    id: "app-insider",
    label: "Insider Flags",
    route: "/test",
    keywords: "insider flags lab test developer",
    devOnly: true,
  },
];
