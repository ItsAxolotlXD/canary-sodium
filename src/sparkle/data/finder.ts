export type FinderTagId = "red" | "orange" | "yellow" | "green" | "blue";

export type FinderViewMode = "icons" | "list" | "columns" | "gallery";

export type FinderSortMode = "name" | "kind" | "date";

export type FinderItemKind =
  | "folder"
  | "pdf"
  | "docx"
  | "sheet"
  | "image"
  | "archive"
  | "app";

export interface FinderTag {
  id: FinderTagId;
  label: string;
  color: string;
}

export interface FinderItem {
  id: string;
  name: string;
  kind: FinderItemKind;
  folderId: string;
  modified: number;
  size: string;
  tag?: FinderTagId | undefined;
  shared?: boolean;
  recent?: boolean;
  imageSrc?: string;
  coverSrc?: string;
  accent?: string;
  opensFolder?: string;
  appRoute?: string;
  previousFolderId?: string | undefined;
}

export type FinderSidebarIcon =
  | "recents"
  | "shared"
  | "applications"
  | "desktop"
  | "documents"
  | "downloads"
  | "icloud"
  | "airdrop"
  | "trash";

export interface FinderSidebarItem {
  id: string;
  label: string;
  icon?: FinderSidebarIcon;
  tag?: FinderTagId;
}

export interface FinderSidebarSection {
  id: string;
  title?: string;
  items: FinderSidebarItem[];
}

export const FINDER_TAGS: readonly FinderTag[] = [
  { id: "red", label: "Red", color: "#ff453a" },
  { id: "orange", label: "Orange", color: "#ff9f0a" },
  { id: "yellow", label: "Yellow", color: "#ffd60a" },
  { id: "green", label: "Green", color: "#32d74b" },
  { id: "blue", label: "Blue", color: "#0a84ff" },
];

export function getFinderTag(tagId?: FinderTagId): FinderTag | undefined {
  return FINDER_TAGS.find((tag) => tag.id === tagId);
}

export const FINDER_SIDEBAR_SECTIONS: readonly FinderSidebarSection[] = [
  {
    id: "quick",
    items: [
      { id: "recents", label: "Recents", icon: "recents" },
      { id: "shared", label: "Shared", icon: "shared" },
    ],
  },
  {
    id: "favorites",
    title: "Favorites",
    items: [
      { id: "applications", label: "Applications", icon: "applications" },
      { id: "desktop", label: "Desktop", icon: "desktop" },
      { id: "documents", label: "Documents", icon: "documents" },
      { id: "downloads", label: "Downloads", icon: "downloads" },
    ],
  },
  {
    id: "locations",
    title: "Locations",
    items: [
      { id: "icloud", label: "iCloud Drive", icon: "icloud" },
      { id: "airdrop", label: "AirDrop", icon: "airdrop" },
      { id: "trash", label: "Trash", icon: "trash" },
    ],
  },
  {
    id: "tags",
    title: "Tags",
    items: FINDER_TAGS.map((tag) => ({
      id: `tag:${tag.id}`,
      label: tag.label,
      tag: tag.id,
    })),
  },
];

const VIEW_TITLES: Record<string, string> = {
  recents: "Recents",
  shared: "Shared",
  applications: "Applications",
  desktop: "Desktop — Local",
  documents: "Documents — Local",
  downloads: "Downloads — Local",
  icloud: "iCloud Drive",
  airdrop: "AirDrop",
  trash: "Trash",
  pictures: "Pictures — Local",
  "projects-docs": "Project Files — Local",
};

export function getFinderViewTitle(target: string, items: readonly FinderItem[]): string {
  if (target.startsWith("tag:")) {
    const tag = getFinderTag(target.slice(4) as FinderTagId);
    return tag ? `${tag.label} — Tags` : "Tags";
  }
  if (VIEW_TITLES[target]) return VIEW_TITLES[target];
  const folder = items.find((item) => item.id === target && item.kind === "folder");
  return folder ? `${folder.name} — Local` : "Finder";
}

const KIND_LABELS: Record<FinderItemKind, string> = {
  folder: "Folder",
  pdf: "PDF Document",
  docx: "Word Document",
  sheet: "Spreadsheet",
  image: "Image",
  archive: "ZIP Archive",
  app: "Application",
};

export function getFinderKindLabel(kind: FinderItemKind): string {
  return KIND_LABELS[kind];
}

export function formatFinderDate(timestamp: number): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(timestamp));
}

const ASSETS = {
  cat: "/finder/cat-adoption.webp",
  block: "/finder/block-party.webp",
  ceramic: "/finder/ceramic.webp",
  korean: "/finder/korean-dinner.webp",
  textile: "/finder/textile.webp",
  mountain: "/finder/mountain-view.webp",
  picnic: "/finder/picnic.webp",
  desert: "/messages/desert-hills.webp",
  puzzle: "/messages/puzzle-photo.webp",
  hikers: "/messages/avatar-hikers.webp",
} as const;

const date = (day: number) => Date.UTC(2026, 11, day, 10, 0, 0);

type FinderItemExtra = Partial<Omit<FinderItem, "id" | "name" | "kind" | "folderId">>;

const file = (
  id: string,
  name: string,
  kind: FinderItemKind,
  folderId: string,
  extra: FinderItemExtra = {},
): FinderItem => ({
  id,
  name,
  kind,
  folderId,
  modified: date(12),
  size: "1.2 MB",
  ...extra,
});

export const FINDER_SEED_ITEMS: readonly FinderItem[] = [
  // Documents — the default Finder location.
  file("doc-cat-poster", "Cat Adoption Poster.pdf", "pdf", "documents", {
    coverSrc: ASSETS.cat,
    size: "4.2 MB",
    modified: date(18),
    tag: "red",
    shared: true,
    recent: true,
  }),
  file("doc-all-bodies", "All Bodies Are Abilities.docx", "docx", "documents", {
    accent: "#2b7de9",
    size: "86 KB",
    modified: date(17),
    tag: "blue",
    recent: true,
  }),
  file("doc-block-party", "Block Party.pdf", "pdf", "documents", {
    coverSrc: ASSETS.block,
    size: "2.8 MB",
    modified: date(16),
    tag: "orange",
    recent: true,
  }),
  file("doc-briefing", "Briefing.pdf", "pdf", "documents", {
    accent: "#e2553d",
    size: "1.1 MB",
    modified: date(15),
  }),
  file("doc-cat-poster-png", "Cat Adoption Poster.png", "image", "documents", {
    imageSrc: ASSETS.cat,
    size: "3.7 MB",
    modified: date(15),
    tag: "red",
    shared: true,
    recent: true,
  }),
  file("doc-ceramic-kit", "Ceramic Peaks Print Kit.pdf", "pdf", "documents", {
    coverSrc: ASSETS.ceramic,
    size: "8.6 MB",
    modified: date(14),
    tag: "green",
    recent: true,
  }),
  file("doc-close-view", "Close View.jpeg", "image", "documents", {
    imageSrc: ASSETS.ceramic,
    size: "3.1 MB",
    modified: date(14),
  }),
  file("doc-eclipse", "DIY Eclipse Viewer.pdf", "pdf", "documents", {
    accent: "#f5a623",
    size: "640 KB",
    modified: date(13),
  }),
  file("doc-documents-folder", "Documents", "folder", "documents", {
    opensFolder: "projects-docs",
    size: "6 items",
    modified: date(13),
    tag: "blue",
  }),
  file("doc-editing-checklist", "Editing Checklist.pdf", "pdf", "documents", {
    accent: "#6b5bd2",
    size: "220 KB",
    modified: date(12),
    recent: true,
  }),
  file("doc-exhibition-program", "Exhibition Program.pdf", "pdf", "documents", {
    coverSrc: ASSETS.textile,
    size: "3.4 MB",
    modified: date(12),
    tag: "yellow",
    shared: true,
  }),
  file("doc-food-choices", "Food Choices.jpeg", "image", "documents", {
    imageSrc: ASSETS.picnic,
    size: "2.0 MB",
    modified: date(11),
  }),
  file("doc-floor-plan", "Full Floor Plan.pdf", "pdf", "documents", {
    accent: "#3b82c4",
    size: "1.9 MB",
    modified: date(11),
  }),
  file("doc-furniture", "Furniture Collective.pdf", "pdf", "documents", {
    coverSrc: ASSETS.ceramic,
    size: "4.0 MB",
    modified: date(10),
    tag: "green",
  }),
  file("doc-hello-friend", "Hello Friend.png", "image", "documents", {
    imageSrc: ASSETS.hikers,
    size: "950 KB",
    modified: date(10),
    tag: "orange",
  }),
  file("doc-inspiration", "Inspiration 1.jpeg", "image", "documents", {
    imageSrc: ASSETS.desert,
    size: "1.7 MB",
    modified: date(9),
  }),
  file("doc-korean-dinner", "Korean Dinner Presentation.pdf", "pdf", "documents", {
    coverSrc: ASSETS.korean,
    size: "5.2 MB",
    modified: date(9),
    tag: "orange",
    recent: true,
  }),
  file("doc-mexican-textile", "Mexican Textile Catalog.pdf", "pdf", "documents", {
    coverSrc: ASSETS.textile,
    size: "7.8 MB",
    modified: date(8),
    tag: "yellow",
    shared: true,
  }),
  file("doc-mountain-views", "Mountain Views.jpeg", "image", "documents", {
    imageSrc: ASSETS.mountain,
    size: "4.6 MB",
    modified: date(8),
    tag: "green",
    recent: true,
  }),
  file("doc-picnic", "Picnic Photoshoot.jpeg", "image", "documents", {
    imageSrc: ASSETS.picnic,
    size: "3.9 MB",
    modified: date(8),
    tag: "green",
    shared: true,
    recent: true,
  }),
  file("doc-pictures-folder", "Pictures", "folder", "documents", {
    opensFolder: "pictures",
    imageSrc: ASSETS.puzzle,
    size: "8 items",
    modified: date(7),
  }),
  file("doc-round-one", "Round One Deliverables.zip", "archive", "documents", {
    accent: "#8b8f98",
    size: "12.4 MB",
    modified: date(7),
  }),
  file("doc-sensory-reset", "Sensory Reset Poster.pdf", "pdf", "documents", {
    coverSrc: ASSETS.block,
    size: "2.6 MB",
    modified: date(6),
    tag: "red",
  }),
  file("doc-stitch-knitting", "Stitch Knitting Companion.pdf", "pdf", "documents", {
    coverSrc: ASSETS.textile,
    size: "6.0 MB",
    modified: date(6),
  }),
  file("doc-bloom-study", "Bloom Study.png", "image", "documents", {
    imageSrc: ASSETS.puzzle,
    size: "1.2 MB",
    modified: date(5),
    tag: "orange",
  }),
  file("doc-launch-notes", "Launch Notes.docx", "docx", "documents", {
    accent: "#2b7de9",
    size: "120 KB",
    modified: date(5),
    tag: "blue",
    recent: true,
  }),
  file("doc-mural-draft", "Mural Draft.pdf", "pdf", "documents", {
    accent: "#d97706",
    size: "3.3 MB",
    modified: date(4),
  }),

  // Pictures — reached through Documents/Pictures and other shortcuts.
  file("pic-golden-hour", "Golden Hour.jpg", "image", "pictures", {
    imageSrc: ASSETS.desert,
    size: "4.8 MB",
    modified: date(18),
    tag: "orange",
    recent: true,
  }),
  file("pic-hiking-day", "Hiking Day.jpeg", "image", "pictures", {
    imageSrc: ASSETS.mountain,
    size: "5.1 MB",
    modified: date(17),
    tag: "green",
    recent: true,
  }),
  file("pic-studio-table", "Studio Table.png", "image", "pictures", {
    imageSrc: ASSETS.ceramic,
    size: "3.4 MB",
    modified: date(15),
    shared: true,
  }),
  file("pic-picnic-blanket", "Picnic Blanket.jpeg", "image", "pictures", {
    imageSrc: ASSETS.picnic,
    size: "4.0 MB",
    modified: date(14),
    tag: "green",
  }),
  file("pic-dinner-party", "Dinner Party.jpeg", "image", "pictures", {
    imageSrc: ASSETS.korean,
    size: "4.5 MB",
    modified: date(12),
    tag: "orange",
    shared: true,
  }),
  file("pic-weaving-detail", "Weaving Detail.png", "image", "pictures", {
    imageSrc: ASSETS.textile,
    size: "2.9 MB",
    modified: date(11),
    tag: "yellow",
  }),
  file("pic-cat-nap", "Cat Nap.png", "image", "pictures", {
    imageSrc: ASSETS.cat,
    size: "2.2 MB",
    modified: date(10),
    tag: "red",
  }),
  file("pic-block-print", "Block Print.png", "image", "pictures", {
    imageSrc: ASSETS.block,
    size: "3.0 MB",
    modified: date(9),
    tag: "red",
  }),

  // Project Files — nested folder inside Documents.
  file("proj-brief", "Project Brief.docx", "docx", "projects-docs", {
    accent: "#2b7de9",
    size: "148 KB",
    modified: date(16),
    tag: "blue",
    recent: true,
  }),
  file("proj-moodboard", "Moodboard.png", "image", "projects-docs", {
    imageSrc: ASSETS.block,
    size: "6.2 MB",
    modified: date(15),
    tag: "orange",
  }),
  file("proj-budget", "Budget.numbers", "sheet", "projects-docs", {
    accent: "#34a853",
    size: "92 KB",
    modified: date(13),
  }),
  file("proj-timeline", "Timeline.pdf", "pdf", "projects-docs", {
    accent: "#7c5cff",
    size: "880 KB",
    modified: date(12),
  }),
  file("proj-notes", "Client Notes.docx", "docx", "projects-docs", {
    accent: "#2b7de9",
    size: "64 KB",
    modified: date(11),
    tag: "blue",
    shared: true,
  }),
  file("proj-assets", "Assets", "folder", "projects-docs", {
    size: "Empty",
    modified: date(10),
  }),

  // Desktop.
  file("desk-screenshot", "Screenshot 2026-12-21 at 10.14.32.png", "image", "desktop", {
    imageSrc: ASSETS.desert,
    size: "2.4 MB",
    modified: date(21),
    tag: "blue",
    recent: true,
  }),
  file("desk-planning", "Q4 Planning.docx", "docx", "desktop", {
    accent: "#2b7de9",
    size: "310 KB",
    modified: date(19),
    shared: true,
  }),
  file("desk-travel-photos", "Travel Photos", "folder", "desktop", {
    opensFolder: "pictures",
    imageSrc: ASSETS.mountain,
    size: "8 items",
    modified: date(16),
  }),
  file("desk-installer", "Sodium Installer.dmg", "archive", "desktop", {
    accent: "#8b8f98",
    size: "184 MB",
    modified: date(12),
  }),

  // Downloads.
  file("down-installer", "Sodium-2.4.1.dmg", "archive", "downloads", {
    accent: "#8b8f98",
    size: "192 MB",
    modified: date(21),
    recent: true,
  }),
  file("down-photos", "Reunion Photos.zip", "archive", "downloads", {
    accent: "#f59e0b",
    size: "48.6 MB",
    modified: date(20),
    tag: "yellow",
    shared: true,
  }),
  file("down-cat-poster", "Cat Adoption Poster (1).pdf", "pdf", "downloads", {
    coverSrc: ASSETS.cat,
    size: "4.2 MB",
    modified: date(19),
    tag: "red",
    recent: true,
  }),
  file("down-invoice", "Invoice-2048.pdf", "pdf", "downloads", {
    accent: "#64748b",
    size: "76 KB",
    modified: date(18),
  }),
  file("down-recipe", "Recipe Notes.docx", "docx", "downloads", {
    accent: "#e2553d",
    size: "52 KB",
    modified: date(16),
    tag: "orange",
  }),

  // iCloud Drive.
  file("cloud-grocery", "Shared Grocery List.numbers", "sheet", "icloud", {
    accent: "#34a853",
    size: "38 KB",
    modified: date(20),
    shared: true,
    tag: "green",
    recent: true,
  }),
  file("cloud-family", "Family Photos", "folder", "icloud", {
    opensFolder: "pictures",
    imageSrc: ASSETS.picnic,
    size: "8 items",
    modified: date(18),
    shared: true,
  }),
  file("cloud-tax", "Tax Return 2025.pdf", "pdf", "icloud", {
    accent: "#64748b",
    size: "1.4 MB",
    modified: date(14),
    tag: "yellow",
  }),
  file("cloud-ideas", "Ideas.docx", "docx", "icloud", {
    accent: "#2b7de9",
    size: "44 KB",
    modified: date(13),
    shared: true,
    recent: true,
  }),

  // Applications.
  file("apps-messages", "Messages", "app", "applications", {
    appRoute: "/messages",
    size: "—",
    modified: date(20),
    recent: true,
  }),
  file("apps-notes", "Notes", "app", "applications", {
    appRoute: "/notes",
    size: "—",
    modified: date(19),
  }),
  file("apps-photos", "Photos", "app", "applications", {
    appRoute: "/photos",
    size: "—",
    modified: date(18),
  }),
  file("apps-calculator", "Calculator", "app", "applications", {
    appRoute: "/calculator",
    size: "—",
    modified: date(17),
  }),
  file("apps-weather", "Weather", "app", "applications", {
    appRoute: "/weather",
    size: "—",
    modified: date(16),
  }),
  file("apps-clock", "Clock", "app", "applications", {
    appRoute: "/clock",
    size: "—",
    modified: date(15),
  }),
  file("apps-direct-command", "Direct Command", "app", "applications", {
    appRoute: "/direct-command",
    size: "—",
    modified: date(14),
  }),
  file("apps-flow", "Flow Explorer", "app", "applications", {
    appRoute: "/file-explorer",
    size: "—",
    modified: date(13),
  }),
];

export function createFinderItems(): FinderItem[] {
  return FINDER_SEED_ITEMS.map((item) => ({ ...item }));
}
