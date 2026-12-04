import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  CloudOff,
  Copy,
  Download,
  File as FileIcon,
  FileCode2,
  FileText,
  Folder,
  FolderPlus,
  HardDrive,
  Image as ImageIcon,
  ListFilter,
  MoreVertical,
  Music,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Search,
  Settings as SettingsIcon,
  Share2,
  Trash2,
  Upload,
  Video,
  X,
} from "lucide-react";
import { useSettings } from "../hooks/useSettings";
import { WindowsContextMenu, type WindowsContextMenuItem } from "../components/WindowsContextMenu";
import { contextMenuMotionProps } from "../components/FlyoutDropdown";
import { showAppToast } from "../utils/toast";

interface FilesNewProps {
  navigate?: (path: string, state?: unknown) => void;
  routeState?: { targetDirId?: string } | null;
}

type FilesNewItemKind =
  | "folder"
  | "word"
  | "pdf"
  | "ppt"
  | "excel"
  | "text"
  | "code"
  | "image"
  | "audio"
  | "video"
  | "system"
  | "file";

type AvailabilityState = "Always available" | "Online-only" | "Synced" | "";

interface FilesNewEntry {
  id: string;
  parentId: string;
  name: string;
  kind: FilesNewItemKind;
  modifiedLabel: string;
  modifiedTs: number;
  sizeBytes?: number;
  sizeLabel?: string;
  availability?: AvailabilityState;
  targetDirId?: string;
  previewText?: string;
  mediaUrl?: string;
  isCustom?: boolean;
}

interface FilesNewPrefs {
  showAvailability: boolean;
  showExtensions: boolean;
  compactRows: boolean;
  isSyncPaused: boolean;
}

const STORAGE_CUSTOM_ITEMS_KEY = "sparkle_files_new_items_v1";
const STORAGE_HIDDEN_IDS_KEY = "sparkle_files_new_hidden_v1";
const STORAGE_PREFS_KEY = "sparkle_files_new_prefs_v1";

const DEFAULT_PREFS: FilesNewPrefs = {
  showAvailability: true,
  showExtensions: true,
  compactRows: false,
  isSyncPaused: false,
};

interface DirNode {
  id: string;
  label: string;
  parentId: string | null;
}

const DIRECTORY_MAP: Record<string, DirNode> = {
  "fn-files": { id: "fn-files", label: "Files", parentId: null },
  "fn-c": { id: "fn-c", label: "Local Disk (C:)", parentId: "fn-files" },
  "fn-desktop": { id: "fn-desktop", label: "Desktop", parentId: "fn-files" },
  "fn-documents": { id: "fn-documents", label: "Documents", parentId: "fn-files" },
  "fn-email": { id: "fn-email", label: "Email attachments", parentId: "fn-files" },
  "fn-music": { id: "fn-music", label: "Music", parentId: "fn-files" },
  "fn-pictures": { id: "fn-pictures", label: "Pictures", parentId: "fn-files" },
  "fn-videos": { id: "fn-videos", label: "Videos", parentId: "fn-files" },
  "fn-c-data": { id: "fn-c-data", label: "Data", parentId: "fn-c" },
  "fn-c-drivers": { id: "fn-c-drivers", label: "Drivers", parentId: "fn-c" },
  "fn-c-gog": { id: "fn-c-gog", label: "GOG Games", parentId: "fn-c" },
  "fn-c-intel": { id: "fn-c-intel", label: "Intel", parentId: "fn-c" },
  "fn-c-perflogs": { id: "fn-c-perflogs", label: "PerfLogs", parentId: "fn-c" },
  "fn-c-program-files": { id: "fn-c-program-files", label: "Program Files", parentId: "fn-c" },
  "fn-c-program-files-x86": {
    id: "fn-c-program-files-x86",
    label: "Program Files (x86)",
    parentId: "fn-c",
  },
  "fn-c-python27": { id: "fn-c-python27", label: "Python27", parentId: "fn-c" },
  "fn-c-tools": { id: "fn-c-tools", label: "Tools", parentId: "fn-c" },
  "fn-c-users": { id: "fn-c-users", label: "Users", parentId: "fn-c" },
  "fn-c-windows": { id: "fn-c-windows", label: "Windows", parentId: "fn-c" },
};

const now = Date.now();

const SEEDED_ENTRIES: FilesNewEntry[] = [
  // Root: Files (matching Image 1)
  {
    id: "seed-fn-desktop",
    parentId: "fn-files",
    name: "Desktop",
    kind: "folder",
    modifiedLabel: "Less than a minute ago",
    modifiedTs: now - 20_000,
    targetDirId: "fn-desktop",
    availability: "Synced",
  },
  {
    id: "seed-fn-documents",
    parentId: "fn-files",
    name: "Documents",
    kind: "folder",
    modifiedLabel: "Less than a minute ago",
    modifiedTs: now - 30_000,
    targetDirId: "fn-documents",
    availability: "Synced",
  },
  {
    id: "seed-fn-email",
    parentId: "fn-files",
    name: "Email attachments",
    kind: "folder",
    modifiedLabel: "Less than a minute ago",
    modifiedTs: now - 40_000,
    targetDirId: "fn-email",
    availability: "Synced",
  },
  {
    id: "seed-fn-music",
    parentId: "fn-files",
    name: "Music",
    kind: "folder",
    modifiedLabel: "Less than a minute ago",
    modifiedTs: now - 45_000,
    targetDirId: "fn-music",
    availability: "Synced",
  },
  {
    id: "seed-fn-pictures",
    parentId: "fn-files",
    name: "Pictures",
    kind: "folder",
    modifiedLabel: "Less than a minute ago",
    modifiedTs: now - 50_000,
    targetDirId: "fn-pictures",
    availability: "Synced",
  },
  {
    id: "seed-fn-videos",
    parentId: "fn-files",
    name: "Videos",
    kind: "folder",
    modifiedLabel: "Less than a minute ago",
    modifiedTs: now - 55_000,
    targetDirId: "fn-videos",
    availability: "Synced",
  },
  {
    id: "seed-fn-document-docx",
    parentId: "fn-files",
    name: "Document.docx",
    kind: "word",
    modifiedLabel: "26 days ago",
    modifiedTs: now - 26 * 86_400_000,
    sizeBytes: Math.round(2.68 * 1024 * 1024),
    sizeLabel: "2.68 MB",
    availability: "Always available",
    previewText:
      "Document.docx\n\nSodium Server 2027 Workspace Notes\n- Fluent 2 layered surfaces and pointer affordances\n- Instant cloud & local file synchronization\n- Unified document preview",
  },
  {
    id: "seed-fn-getting-started-pdf",
    parentId: "fn-files",
    name: "Getting started with OneDrive.pdf",
    kind: "pdf",
    modifiedLabel: "7/12/2016",
    modifiedTs: Date.UTC(2016, 6, 12),
    sizeBytes: Math.round(1.25 * 1024 * 1024),
    sizeLabel: "1.25 MB",
    availability: "Online-only",
    previewText:
      "Getting started with OneDrive\n\nKeep your files protected, synced across devices, and ready to share from the Files experience.",
  },
  {
    id: "seed-fn-marketing-pptx",
    parentId: "fn-files",
    name: "Marketing Strategy - 2020 Plan.pptx",
    kind: "ppt",
    modifiedLabel: "27 days ago",
    modifiedTs: now - 27 * 86_400_000,
    sizeBytes: Math.round(28.1 * 1024),
    sizeLabel: "28.1 KB",
    availability: "Synced",
    previewText:
      "Marketing Strategy — Plan Deck\n\nSlide 1: Audience Overview\nSlide 2: Launch Milestones\nSlide 3: Distribution Channels",
  },
  {
    id: "seed-fn-school-essay-docx",
    parentId: "fn-files",
    name: "School Essay.docx",
    kind: "word",
    modifiedLabel: "22 days ago",
    modifiedTs: now - 22 * 86_400_000,
    sizeBytes: Math.round(10.8 * 1024),
    sizeLabel: "10.8 KB",
    availability: "Synced",
    previewText:
      "School Essay\n\nHuman-Computer Interaction and Modern Operating System Shells\nExploring progressive disclosure, fluid motion, and crisp readability.",
  },
  {
    id: "seed-fn-travel-xlsx",
    parentId: "fn-files",
    name: "Travel Expenses.xlsx",
    kind: "excel",
    modifiedLabel: "27 days ago",
    modifiedTs: now - 27 * 86_400_000,
    sizeBytes: Math.round(7.81 * 1024),
    sizeLabel: "7.81 KB",
    availability: "Synced",
    previewText:
      "Category     | Budget  | Actual\nFlights      | $420.00 | $398.50\nLodging      | $540.00 | $515.00\nTransit      | $110.00 | $94.20",
  },

  // Local Disk (C:) (matching Image 2)
  {
    id: "seed-c-data",
    parentId: "fn-c",
    name: "Data",
    kind: "folder",
    modifiedLabel: "15/02/2019",
    modifiedTs: Date.UTC(2019, 1, 15),
    targetDirId: "fn-c-data",
    availability: "Always available",
  },
  {
    id: "seed-c-drivers",
    parentId: "fn-c",
    name: "Drivers",
    kind: "folder",
    modifiedLabel: "25 days ago",
    modifiedTs: now - 25 * 86_400_000,
    targetDirId: "fn-c-drivers",
    availability: "Always available",
  },
  {
    id: "seed-c-gog",
    parentId: "fn-c",
    name: "GOG Games",
    kind: "folder",
    modifiedLabel: "29/07/2018",
    modifiedTs: Date.UTC(2018, 6, 29),
    targetDirId: "fn-c-gog",
    availability: "Always available",
  },
  {
    id: "seed-c-intel",
    parentId: "fn-c",
    name: "Intel",
    kind: "folder",
    modifiedLabel: "26/06/2017",
    modifiedTs: Date.UTC(2017, 5, 26),
    targetDirId: "fn-c-intel",
    availability: "Always available",
  },
  {
    id: "seed-c-perflogs",
    parentId: "fn-c",
    name: "PerfLogs",
    kind: "folder",
    modifiedLabel: "31 days ago",
    modifiedTs: now - 31 * 86_400_000,
    targetDirId: "fn-c-perflogs",
    availability: "Always available",
  },
  {
    id: "seed-c-progfiles",
    parentId: "fn-c",
    name: "Program Files",
    kind: "folder",
    modifiedLabel: "5 hours ago",
    modifiedTs: now - 5 * 3_600_000,
    targetDirId: "fn-c-program-files",
    availability: "Always available",
  },
  {
    id: "seed-c-progfiles-x86",
    parentId: "fn-c",
    name: "Program Files (x86)",
    kind: "folder",
    modifiedLabel: "8 days ago",
    modifiedTs: now - 8 * 86_400_000,
    targetDirId: "fn-c-program-files-x86",
    availability: "Always available",
  },
  {
    id: "seed-c-python27",
    parentId: "fn-c",
    name: "Python27",
    kind: "folder",
    modifiedLabel: "23 days ago",
    modifiedTs: now - 23 * 86_400_000,
    targetDirId: "fn-c-python27",
    availability: "Always available",
  },
  {
    id: "seed-c-tools",
    parentId: "fn-c",
    name: "Tools",
    kind: "folder",
    modifiedLabel: "24 days ago",
    modifiedTs: now - 24 * 86_400_000,
    targetDirId: "fn-c-tools",
    availability: "Always available",
  },
  {
    id: "seed-c-users",
    parentId: "fn-c",
    name: "Users",
    kind: "folder",
    modifiedLabel: "23 days ago",
    modifiedTs: now - 23 * 86_400_000,
    targetDirId: "fn-c-users",
    availability: "Always available",
  },
  {
    id: "seed-c-windows",
    parentId: "fn-c",
    name: "Windows",
    kind: "folder",
    modifiedLabel: "4 hours ago",
    modifiedTs: now - 4 * 3_600_000,
    targetDirId: "fn-c-windows",
    availability: "Always available",
  },
  {
    id: "seed-c-msdia80",
    parentId: "fn-c",
    name: "msdia80.dll",
    kind: "system",
    modifiedLabel: "01/12/2006",
    modifiedTs: Date.UTC(2006, 11, 1),
    sizeBytes: 884 * 1024,
    sizeLabel: "884 KB",
    availability: "Always available",
    previewText:
      "msdia80.dll — Microsoft Debug Interface Access Runtime Library\nArchitecture: x86/x64\nFile size: 884 KB",
  },

  // Subfolder contents for quick browsing
  {
    id: "seed-desk-readme",
    parentId: "fn-desktop",
    name: "Sodium Server 2027 Guide.txt",
    kind: "text",
    modifiedLabel: "Today",
    modifiedTs: now - 3_600_000,
    sizeBytes: 4200,
    sizeLabel: "4.2 KB",
    availability: "Synced",
    previewText:
      "Sodium Server 2027 Insider Preview\n\nWelcome to the modern Files (new) experience with instant cloud sync, drag-and-drop uploads, and WinUI 3 controls.",
  },
  {
    id: "seed-docs-spec",
    parentId: "fn-documents",
    name: "Architecture Notes.docx",
    kind: "word",
    modifiedLabel: "Yesterday",
    modifiedTs: now - 86_400_000,
    sizeBytes: 184_000,
    sizeLabel: "184 KB",
    availability: "Synced",
    previewText: "Sodium System Shell Architecture & UI Design Tokens",
  },
  {
    id: "seed-pics-hero",
    parentId: "fn-pictures",
    name: "Sodium Server Wallpaper.png",
    kind: "image",
    modifiedLabel: "Today",
    modifiedTs: now - 7_200_000,
    sizeBytes: 940_000,
    sizeLabel: "940 KB",
    availability: "Synced",
    mediaUrl: "/assets/aistudio/image_9c628196.png",
  },
  {
    id: "seed-users-sodium",
    parentId: "fn-c-users",
    name: "Sodium",
    kind: "folder",
    modifiedLabel: "Today",
    modifiedTs: now - 600_000,
    targetDirId: "fn-files",
    availability: "Always available",
  },
  {
    id: "seed-win-system32",
    parentId: "fn-c-windows",
    name: "System32",
    kind: "folder",
    modifiedLabel: "4 hours ago",
    modifiedTs: now - 4 * 3_600_000,
    targetDirId: "fn-c-tools",
    availability: "Always available",
  },
];

function formatBytes(bytes?: number): string {
  if (bytes === undefined || bytes < 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb >= 100 ? Math.round(kb) : kb.toFixed(kb >= 10 ? 1 : 2)} KB`;
  const mb = kb / 1024;
  return `${mb >= 100 ? Math.round(mb) : mb.toFixed(2)} MB`;
}

function stripExtension(name: string): string {
  const idx = name.lastIndexOf(".");
  if (idx <= 0) return name;
  return name.slice(0, idx);
}

function inferKindFromName(name: string): FilesNewItemKind {
  const lower = name.toLowerCase();
  if (lower.endsWith(".doc") || lower.endsWith(".docx")) return "word";
  if (lower.endsWith(".pdf")) return "pdf";
  if (lower.endsWith(".ppt") || lower.endsWith(".pptx")) return "ppt";
  if (lower.endsWith(".xls") || lower.endsWith(".xlsx") || lower.endsWith(".csv")) return "excel";
  if (
    lower.endsWith(".png") ||
    lower.endsWith(".jpg") ||
    lower.endsWith(".jpeg") ||
    lower.endsWith(".webp") ||
    lower.endsWith(".svg")
  )
    return "image";
  if (lower.endsWith(".mp3") || lower.endsWith(".wav") || lower.endsWith(".flac")) return "audio";
  if (lower.endsWith(".mp4") || lower.endsWith(".mkv") || lower.endsWith(".webm")) return "video";
  if (
    lower.endsWith(".ts") ||
    lower.endsWith(".tsx") ||
    lower.endsWith(".js") ||
    lower.endsWith(".json") ||
    lower.endsWith(".html") ||
    lower.endsWith(".css")
  )
    return "code";
  if (lower.endsWith(".dll") || lower.endsWith(".sys") || lower.endsWith(".exe")) return "system";
  if (lower.endsWith(".txt") || lower.endsWith(".md")) return "text";
  return "file";
}

function loadCustomEntries(): FilesNewEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_CUSTOM_ITEMS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore invalid storage
  }
  return [];
}

function saveCustomEntries(items: FilesNewEntry[]) {
  try {
    localStorage.setItem(STORAGE_CUSTOM_ITEMS_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

function loadHiddenIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_HIDDEN_IDS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore invalid storage
  }
  return [];
}

function saveHiddenIds(ids: string[]) {
  try {
    localStorage.setItem(STORAGE_HIDDEN_IDS_KEY, JSON.stringify(ids));
  } catch {
    // Ignore
  }
}

function loadPrefs(): FilesNewPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_PREFS_KEY);
    if (raw) {
      return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
    }
  } catch {
    // Ignore
  }
  return DEFAULT_PREFS;
}

function savePrefs(prefs: FilesNewPrefs) {
  try {
    localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore
  }
}

const OneDriveCloudIcon: React.FC<{ className?: string }> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M10.1 8.1A4.7 4.7 0 0 1 19 9.7c.08.35.12.71.12 1.08A3.65 3.65 0 0 1 22 14.35 3.65 3.65 0 0 1 18.35 18H6.9A4.4 4.4 0 0 1 6.2 9.28a4.7 4.7 0 0 1 3.9-1.18Z"
      fill="#0364B8"
    />
    <path
      d="M14.3 10.6a3.9 3.9 0 0 1 3.95 2.75A3.45 3.45 0 0 1 22 14.35 3.65 3.65 0 0 1 18.35 18H9.2a3.3 3.3 0 0 1 1.4-6.3c1.05-1.1 2.3-1.26 3.7-1.1Z"
      fill="#28A8EA"
    />
    <path
      d="M6.2 9.28A4.4 4.4 0 0 0 6.9 18h6.25a3.35 3.35 0 0 0-2.6-5.44 4.1 4.1 0 0 0-4.35-3.28Z"
      fill="#0078D4"
    />
  </svg>
);

const FluentFolderRowIcon: React.FC<{ className?: string }> = ({
  className = "w-[18px] h-[18px]",
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M2.5 6.2C2.5 5.26 3.26 4.5 4.2 4.5H9.1C9.58 4.5 10.04 4.7 10.36 5.05L11.7 6.5H19.8C20.74 6.5 21.5 7.26 21.5 8.2V17.8C21.5 18.74 20.74 19.5 19.8 19.5H4.2C3.26 19.5 2.5 18.74 2.5 17.8V6.2Z"
      fill="#F3B91B"
    />
    <path
      d="M2.5 8.5H21.5V17.8C21.5 18.74 20.74 19.5 19.8 19.5H4.2C3.26 19.5 2.5 18.74 2.5 17.8V8.5Z"
      fill="#FFD24C"
    />
  </svg>
);

const OfficeDocBadge: React.FC<{ letter: string; bg: string }> = ({ letter, bg }) => (
  <span
    className="relative inline-flex items-center justify-center w-[18px] h-[18px] shrink-0"
    aria-hidden="true"
  >
    <span className="w-[14px] h-[16px] rounded-[2px] bg-white border border-black/15 dark:border-white/25 shadow-2xs flex items-center justify-end pr-0.5">
      <span className="w-[7px] h-[1.5px] bg-black/25 rounded-full" />
    </span>
    <span
      className="absolute left-0 bottom-[2px] w-[10px] h-[10px] rounded-[2px] text-[7px] font-bold text-white flex items-center justify-center leading-none shadow-2xs"
      style={{ backgroundColor: bg }}
    >
      {letter}
    </span>
  </span>
);

const EntryIcon: React.FC<{ kind: FilesNewItemKind }> = ({ kind }) => {
  switch (kind) {
    case "folder":
      return <FluentFolderRowIcon />;
    case "word":
      return <OfficeDocBadge letter="W" bg="#185ABD" />;
    case "excel":
      return <OfficeDocBadge letter="X" bg="#107C41" />;
    case "ppt":
      return <OfficeDocBadge letter="P" bg="#C43E1C" />;
    case "pdf":
      return <OfficeDocBadge letter="PDF" bg="#D83B01" />;
    case "image":
      return (
        <ImageIcon className="w-[17px] h-[17px] text-[#0078d4] dark:text-[#4cc2ff] shrink-0" />
      );
    case "audio":
      return <Music className="w-[17px] h-[17px] text-amber-500 shrink-0" />;
    case "video":
      return <Video className="w-[17px] h-[17px] text-purple-500 shrink-0" />;
    case "code":
      return <FileCode2 className="w-[17px] h-[17px] text-sky-500 shrink-0" />;
    case "text":
      return (
        <FileText className="w-[17px] h-[17px] text-neutral-500 dark:text-neutral-300 shrink-0" />
      );
    case "system":
      return (
        <span className="w-[16px] h-[18px] rounded-[2px] bg-white dark:bg-[#d4d4d8] border border-black/20 flex items-center justify-center shrink-0">
          <span className="w-[8px] h-[2px] bg-neutral-400 rounded-full" />
        </span>
      );
    default:
      return (
        <FileIcon className="w-[17px] h-[17px] text-neutral-500 dark:text-neutral-300 shrink-0" />
      );
  }
};

type SortKey = "name" | "modified" | "size" | "availability";

export const FilesNew: React.FC<FilesNewProps> = ({ routeState }) => {
  const { settings } = useSettings();
  const isDark = settings.theme !== "light";

  const [currentDirId, setCurrentDirId] = useState<string>(
    () => routeState?.targetDirId || "fn-files",
  );
  const [customEntries, setCustomEntries] = useState<FilesNewEntry[]>(() => loadCustomEntries());
  const [hiddenIds, setHiddenIds] = useState<string[]>(() => loadHiddenIds());
  const [prefs, setPrefs] = useState<FilesNewPrefs>(() => loadPrefs());

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [clipboardItem, setClipboardItem] = useState<FilesNewEntry | null>(null);
  const [sortBy, setSortBy] = useState<SortKey>("name");
  const [sortAsc, setSortAsc] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const [isNewMenuOpen, setIsNewMenuOpen] = useState(false);
  const [isViewMenuOpen, setIsViewMenuOpen] = useState(false);
  const [isSortMenuOpen, setIsSortMenuOpen] = useState(false);
  const [isSyncPopoverOpen, setIsSyncPopoverOpen] = useState(false);
  const [isSyncDotsOpen, setIsSyncDotsOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const [previewEntry, setPreviewEntry] = useState<FilesNewEntry | null>(null);
  const [renameTarget, setRenameTarget] = useState<{ id: string; draft: string } | null>(null);
  const [newItemDialog, setNewItemDialog] = useState<{
    mode: "folder" | "text";
    name: string;
  } | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    entry: FilesNewEntry | null;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const newMenuRef = useRef<HTMLDivElement>(null);
  const viewMenuRef = useRef<HTMLDivElement>(null);
  const sortMenuRef = useRef<HTMLDivElement>(null);
  const syncRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (routeState?.targetDirId && DIRECTORY_MAP[routeState.targetDirId]) {
      setCurrentDirId(routeState.targetDirId);
    }
  }, [routeState?.targetDirId]);

  useEffect(() => {
    const handleOutside = (e: PointerEvent) => {
      const t = e.target as Node;
      if (newMenuRef.current && !newMenuRef.current.contains(t)) setIsNewMenuOpen(false);
      if (viewMenuRef.current && !viewMenuRef.current.contains(t)) setIsViewMenuOpen(false);
      if (sortMenuRef.current && !sortMenuRef.current.contains(t)) setIsSortMenuOpen(false);
      if (syncRef.current && !syncRef.current.contains(t)) {
        setIsSyncPopoverOpen(false);
        setIsSyncDotsOpen(false);
      }
    };
    document.addEventListener("pointerdown", handleOutside);
    return () => document.removeEventListener("pointerdown", handleOutside);
  }, []);

  const updatePrefs = useCallback((patch: Partial<FilesNewPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      savePrefs(next);
      return next;
    });
  }, []);

  const customDirNodes = useMemo(() => {
    const map: Record<string, DirNode> = { ...DIRECTORY_MAP };
    for (const item of customEntries) {
      if (item.kind === "folder") {
        const dirId = item.targetDirId || item.id;
        map[dirId] = { id: dirId, label: item.name, parentId: item.parentId };
      }
    }
    return map;
  }, [customEntries]);

  const breadcrumbs = useMemo(() => {
    const trail: DirNode[] = [];
    let cur: DirNode | undefined = customDirNodes[currentDirId] || customDirNodes["fn-files"];
    const visited = new Set<string>();
    while (cur && !visited.has(cur.id)) {
      visited.add(cur.id);
      trail.unshift(cur);
      cur = cur.parentId ? customDirNodes[cur.parentId] : undefined;
    }
    return trail;
  }, [currentDirId, customDirNodes]);

  const currentItems = useMemo(() => {
    const hiddenSet = new Set(hiddenIds);
    const merged = [...SEEDED_ENTRIES, ...customEntries].filter(
      (item) => item.parentId === currentDirId && !hiddenSet.has(item.id),
    );
    const q = searchQuery.trim().toLowerCase();
    const filtered = q ? merged.filter((i) => i.name.toLowerCase().includes(q)) : merged;

    return [...filtered].sort((a, b) => {
      // Keep folders before files when sorting by name ascending (like File Explorer / Image 1 & 2)
      if (a.kind === "folder" && b.kind !== "folder") return -1;
      if (a.kind !== "folder" && b.kind === "folder") return 1;

      let cmp = 0;
      if (sortBy === "name") {
        cmp = a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
      } else if (sortBy === "modified") {
        cmp = a.modifiedTs - b.modifiedTs;
      } else if (sortBy === "size") {
        cmp = (a.sizeBytes ?? -1) - (b.sizeBytes ?? -1);
      } else if (sortBy === "availability") {
        cmp = (a.availability || "").localeCompare(b.availability || "");
      }
      return sortAsc ? cmp : -cmp;
    });
  }, [currentDirId, customEntries, hiddenIds, searchQuery, sortBy, sortAsc]);

  const selectedEntry = useMemo(
    () => currentItems.find((i) => i.id === selectedId) || null,
    [currentItems, selectedId],
  );

  const navigateToDir = useCallback((dirId: string) => {
    setCurrentDirId(dirId);
    setSelectedId(null);
    setSearchQuery("");
  }, []);

  const handleOpenEntry = useCallback(
    (entry: FilesNewEntry) => {
      if (entry.kind === "folder") {
        navigateToDir(entry.targetDirId || entry.id);
        return;
      }
      setPreviewEntry(entry);
    },
    [navigateToDir],
  );

  const handleSortHeaderClick = (key: SortKey) => {
    if (sortBy === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortBy(key);
      setSortAsc(true);
    }
  };

  const handleCreateCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemDialog) return;
    const rawName = newItemDialog.name.trim();
    if (!rawName) return;

    const finalName =
      newItemDialog.mode === "text" && !rawName.includes(".") ? `${rawName}.txt` : rawName;
    const id = `fn-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const nextItem: FilesNewEntry = {
      id,
      parentId: currentDirId,
      name: finalName,
      kind: newItemDialog.mode === "folder" ? "folder" : inferKindFromName(finalName),
      modifiedLabel: "Less than a minute ago",
      modifiedTs: Date.now(),
      sizeBytes: newItemDialog.mode === "folder" ? undefined : 0,
      sizeLabel: newItemDialog.mode === "folder" ? undefined : "0 KB",
      availability: prefs.isSyncPaused ? "Online-only" : "Synced",
      targetDirId: newItemDialog.mode === "folder" ? id : undefined,
      previewText:
        newItemDialog.mode === "text" ? `${finalName}\n\nCreated in Files (new).` : undefined,
      isCustom: true,
    };

    const nextList = [...customEntries, nextItem];
    setCustomEntries(nextList);
    saveCustomEntries(nextList);
    setSelectedId(id);
    setNewItemDialog(null);
    showAppToast(`Created "${finalName}"`, { appName: "Files (new)" });
  };

  const handleUploadDeviceFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const added: FilesNewEntry[] = [];
    Array.from(fileList).forEach((file) => {
      const id = `fn-upload-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const isImg = file.type.startsWith("image/");
      const mediaUrl = isImg ? URL.createObjectURL(file) : undefined;
      added.push({
        id,
        parentId: currentDirId,
        name: file.name,
        kind: inferKindFromName(file.name),
        modifiedLabel: "Less than a minute ago",
        modifiedTs: file.lastModified || Date.now(),
        sizeBytes: file.size,
        sizeLabel: formatBytes(file.size),
        availability: prefs.isSyncPaused ? "Online-only" : "Synced",
        mediaUrl,
        previewText: isImg ? undefined : `${file.name} (${formatBytes(file.size)})`,
        isCustom: true,
      });
    });

    const nextList = [...customEntries, ...added];
    setCustomEntries(nextList);
    saveCustomEntries(nextList);
    showAppToast(`Uploaded ${added.length} item${added.length > 1 ? "s" : ""}`, {
      appName: "Files (new)",
    });
  };

  const handlePasteClipboard = () => {
    if (!clipboardItem) return;
    const copyId = `fn-copy-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const copyName = `${stripExtension(clipboardItem.name)} - Copy${
      clipboardItem.name.includes(".")
        ? clipboardItem.name.slice(clipboardItem.name.lastIndexOf("."))
        : ""
    }`;
    const pasted: FilesNewEntry = {
      ...clipboardItem,
      id: copyId,
      parentId: currentDirId,
      name: copyName,
      modifiedLabel: "Less than a minute ago",
      modifiedTs: Date.now(),
      targetDirId: clipboardItem.kind === "folder" ? copyId : undefined,
      isCustom: true,
    };
    const nextList = [...customEntries, pasted];
    setCustomEntries(nextList);
    saveCustomEntries(nextList);
    setSelectedId(copyId);
    showAppToast(`Pasted "${copyName}"`, { appName: "Files (new)" });
  };

  const handleDeleteEntry = (entry: FilesNewEntry) => {
    if (entry.isCustom) {
      const nextList = customEntries.filter((i) => i.id !== entry.id);
      setCustomEntries(nextList);
      saveCustomEntries(nextList);
    } else {
      const nextHidden = [...hiddenIds, entry.id];
      setHiddenIds(nextHidden);
      saveHiddenIds(nextHidden);
    }
    if (selectedId === entry.id) setSelectedId(null);
    showAppToast(`Removed "${entry.name}"`, { appName: "Files (new)" });
  };

  const handleRenameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget) return;
    const trimmed = renameTarget.draft.trim();
    if (!trimmed) return;
    const existingCustom = customEntries.find((i) => i.id === renameTarget.id);
    if (existingCustom) {
      const nextList = customEntries.map((i) =>
        i.id === renameTarget.id
          ? { ...i, name: trimmed, modifiedLabel: "Just now", modifiedTs: Date.now() }
          : i,
      );
      setCustomEntries(nextList);
      saveCustomEntries(nextList);
    } else {
      const seed = SEEDED_ENTRIES.find((i) => i.id === renameTarget.id);
      if (seed) {
        const nextHidden = [...hiddenIds, seed.id];
        setHiddenIds(nextHidden);
        saveHiddenIds(nextHidden);
        const cloned: FilesNewEntry = {
          ...seed,
          id: `fn-renamed-${Date.now()}`,
          name: trimmed,
          modifiedLabel: "Just now",
          modifiedTs: Date.now(),
          isCustom: true,
        };
        const nextList = [...customEntries, cloned];
        setCustomEntries(nextList);
        saveCustomEntries(nextList);
      }
    }
    setRenameTarget(null);
  };

  const handleDropFiles = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    handleUploadDeviceFiles(e.dataTransfer.files);
  };

  const buildContextMenuItems = (entry: FilesNewEntry | null): WindowsContextMenuItem[] => {
    if (entry) {
      return [
        {
          id: "fn-ctx-open",
          label: entry.kind === "folder" ? "Open" : "Preview",
          icon: <Folder className="w-4 h-4" />,
          onSelect: () => handleOpenEntry(entry),
        },
        {
          id: "fn-ctx-copy",
          label: "Copy",
          icon: <Copy className="w-4 h-4" />,
          onSelect: () => {
            setClipboardItem(entry);
            showAppToast(`Copied "${entry.name}"`, { appName: "Files (new)" });
          },
        },
        {
          id: "fn-ctx-rename",
          label: "Rename",
          icon: <Pencil className="w-4 h-4" />,
          onSelect: () => setRenameTarget({ id: entry.id, draft: entry.name }),
        },
        { id: "fn-ctx-div", divider: true },
        {
          id: "fn-ctx-delete",
          label: "Delete",
          danger: true,
          icon: <Trash2 className="w-4 h-4" />,
          onSelect: () => handleDeleteEntry(entry),
        },
      ];
    }

    return [
      {
        id: "fn-bg-new-folder",
        label: "New folder",
        icon: <FolderPlus className="w-4 h-4" />,
        onSelect: () => setNewItemDialog({ mode: "folder", name: "New folder" }),
      },
      {
        id: "fn-bg-new-file",
        label: "New text document",
        icon: <FileText className="w-4 h-4" />,
        onSelect: () => setNewItemDialog({ mode: "text", name: "New Document.txt" }),
      },
      {
        id: "fn-bg-upload",
        label: "Upload from device",
        icon: <Upload className="w-4 h-4" />,
        onSelect: () => fileInputRef.current?.click(),
      },
      ...(clipboardItem
        ? [
            {
              id: "fn-bg-paste",
              label: `Paste "${clipboardItem.name}"`,
              icon: <Copy className="w-4 h-4" />,
              onSelect: handlePasteClipboard,
            },
          ]
        : []),
      { id: "fn-bg-div", divider: true },
      {
        id: "fn-bg-refresh",
        label: "Refresh",
        icon: <RefreshCw className="w-4 h-4" />,
        onSelect: () => showAppToast("Refreshed current view", { appName: "Files (new)" }),
      },
    ];
  };

  const sidebarLocations = [
    { id: "fn-files", label: "Files", icon: <OneDriveCloudIcon className="w-[18px] h-[18px]" /> },
    {
      id: "fn-c",
      label: "Local Disk (C:)",
      icon: <OneDriveCloudIcon className="w-[18px] h-[18px]" />,
    },
  ];

  const quickLocations = [
    { id: "fn-desktop", label: "Desktop", icon: <Folder className="w-4 h-4 text-[#f3b91b]" /> },
    {
      id: "fn-documents",
      label: "Documents",
      icon: <FileText className="w-4 h-4 text-[#0078d4] dark:text-[#4cc2ff]" />,
    },
    {
      id: "fn-pictures",
      label: "Pictures",
      icon: <ImageIcon className="w-4 h-4 text-[#0078d4] dark:text-[#4cc2ff]" />,
    },
    { id: "fn-music", label: "Music", icon: <Music className="w-4 h-4 text-amber-500" /> },
    { id: "fn-videos", label: "Videos", icon: <Video className="w-4 h-4 text-purple-500" /> },
  ];

  const rowHeightClass = prefs.compactRows ? "h-[32px]" : "h-[40px]";

  return (
    <div
      data-files-new-theme={settings.theme}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDropFiles}
      className={`${isDark ? "dark" : ""} w-full h-full flex flex-col overflow-hidden select-none bg-[#f3f3f3] dark:bg-[#202226] text-[#1a1a1a] dark:text-[#f3f3f3]`}
      style={{
        fontFamily: "'Segoe UI Variable Text', 'Segoe UI', 'Be Vietnam Pro', system-ui, sans-serif",
      }}
    >
      {/* Hidden device file uploader */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          handleUploadDeviceFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {/* Main Split Body */}
      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        {/* Left Navigation Sidebar (Matches Images 1 & 2) */}
        <aside
          style={{
            width: "212px",
            backdropFilter: "blur(32px) saturate(160%)",
            WebkitBackdropFilter: "blur(32px) saturate(160%)",
          }}
          className="shrink-0 h-full flex flex-col justify-between bg-[#e6e7ea]/85 dark:bg-[#23262b]/88 border-r border-black/[0.06] dark:border-white/[0.07]"
        >
          <div className="pt-6 px-1.5 space-y-1 overflow-y-auto sidebar-scroller">
            {/* Primary Top Locations */}
            {sidebarLocations.map((loc) => {
              const isActive = currentDirId === loc.id;
              return (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => navigateToDir(loc.id)}
                  title={loc.label}
                  className={`relative w-full h-[38px] px-2.5 rounded-[5px] flex items-center gap-2.5 text-[13px] transition-colors cursor-pointer border-none text-left ${
                    isActive
                      ? "bg-black/[0.06] dark:bg-white/[0.08] font-medium text-[#111827] dark:text-white"
                      : "bg-transparent hover:bg-black/[0.04] dark:hover:bg-white/[0.05] text-[#262626] dark:text-[#e5e5e5]"
                  }`}
                >
                  <span className="shrink-0 flex items-center justify-center">{loc.icon}</span>
                  <span className="truncate">{loc.label}</span>
                </button>
              );
            })}

            <div className="my-2 mx-2 h-px bg-black/[0.07] dark:bg-white/[0.08]" />

            {/* Quick Locations */}
            {quickLocations.map((loc) => {
              const isActive = currentDirId === loc.id;
              return (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => navigateToDir(loc.id)}
                  title={loc.label}
                  className={`relative w-full h-[34px] px-2.5 rounded-[5px] flex items-center gap-2.5 text-[12.5px] transition-colors cursor-pointer border-none text-left ${
                    isActive
                      ? "bg-black/[0.06] dark:bg-white/[0.08] font-medium text-[#111827] dark:text-white"
                      : "bg-transparent hover:bg-black/[0.04] dark:hover:bg-white/[0.05] text-[#374151] dark:text-[#d4d4d8]"
                  }`}
                >
                  <span className="shrink-0 flex items-center justify-center">{loc.icon}</span>
                  <span className="truncate">{loc.label}</span>
                </button>
              );
            })}
          </div>

          {/* Bottom-left Settings Gear Strip (Matching Images 1 & 2) */}
          <div className="border-t border-black/[0.07] dark:border-white/[0.08] bg-black/[0.03] dark:bg-white/[0.03] p-1.5 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              title="Files settings"
              aria-label="Files settings"
              className="w-full h-[34px] px-2.5 rounded-[5px] flex items-center gap-2.5 text-[12.5px] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-none bg-transparent text-[#262626] dark:text-[#e5e5e5]"
            >
              <SettingsIcon className="w-4 h-4 text-[#0078d4] dark:text-[#4cc2ff] shrink-0" />
              <span className="truncate">Settings</span>
            </button>
          </div>
        </aside>

        {/* Right File Workspace (White in Light Mode, Deep Slate in Dark Mode) */}
        <div
          onContextMenu={(e) => {
            if ((e.target as HTMLElement).closest("[data-fn-row='true']")) return;
            e.preventDefault();
            setContextMenu({ x: e.clientX, y: e.clientY, entry: null });
          }}
          className="flex-1 min-w-0 h-full relative flex flex-col bg-white dark:bg-[#191b1f] overflow-hidden"
        >
          {/* Top Breadcrumb + Action Command Bar */}
          <div className="px-6 sm:px-8 pt-7 pb-3 flex flex-col gap-3 shrink-0">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              {/* Breadcrumbs */}
              <div className="flex items-center gap-1.5 min-w-0 text-[20px] font-semibold tracking-tight">
                {breadcrumbs.length === 1 && (
                  <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
                )}
                {breadcrumbs.map((crumb, idx) => {
                  const isLast = idx === breadcrumbs.length - 1;
                  return (
                    <React.Fragment key={crumb.id}>
                      {idx > 0 && <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />}
                      <button
                        type="button"
                        onClick={() => navigateToDir(crumb.id)}
                        className={`px-1 py-0.5 rounded-[4px] truncate transition-colors cursor-pointer border-none bg-transparent ${
                          isLast
                            ? "text-[#1a1a1a] dark:text-white"
                            : "text-neutral-500 dark:text-neutral-400 hover:text-[#1a1a1a] dark:hover:text-white"
                        }`}
                      >
                        {crumb.label}
                      </button>
                    </React.Fragment>
                  );
                })}
              </div>

              {/* Search Pill (optional expandable) */}
              {isSearchOpen && (
                <div className="h-[30px] px-2.5 rounded-[6px] flex items-center gap-2 bg-black/[0.04] dark:bg-white/[0.07] border border-black/10 dark:border-white/15">
                  <Search className="w-3.5 h-3.5 text-neutral-500" />
                  <input
                    type="text"
                    autoFocus
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter files..."
                    className="w-[150px] bg-transparent border-none outline-none text-[12.5px]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setIsSearchOpen(false);
                    }}
                    className="cursor-pointer border-none bg-transparent text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Command Strip (Right-aligned like Images 1 & 2) */}
            <div className="flex items-center justify-end gap-1 flex-wrap text-[12.5px] text-[#374151] dark:text-[#e5e7eb]">
              <button
                type="button"
                onClick={() => setIsSearchOpen((prev) => !prev)}
                title="Search folder"
                className="h-8 px-2.5 rounded-[5px] flex items-center gap-1.5 hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors cursor-pointer border-none bg-transparent"
              >
                <Search className="w-4 h-4 text-[#0078d4] dark:text-[#4cc2ff]" />
              </button>

              {selectedEntry && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setClipboardItem(selectedEntry);
                      showAppToast(`Copied "${selectedEntry.name}"`, { appName: "Files (new)" });
                    }}
                    title="Copy selected"
                    className="h-8 px-2.5 rounded-[5px] flex items-center gap-1.5 hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors cursor-pointer border-none bg-transparent"
                  >
                    <Copy className="w-3.5 h-3.5 text-[#0078d4] dark:text-[#4cc2ff]" />
                    <span>Copy</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      showAppToast(`Share link ready for "${selectedEntry.name}"`, {
                        appName: "Files (new)",
                      })
                    }
                    title="Share"
                    className="h-8 px-2.5 rounded-[5px] flex items-center gap-1.5 hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors cursor-pointer border-none bg-transparent"
                  >
                    <Share2 className="w-3.5 h-3.5 text-[#0078d4] dark:text-[#4cc2ff]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteEntry(selectedEntry)}
                    title="Delete selected"
                    className="h-8 px-2.5 rounded-[5px] flex items-center gap-1.5 hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors cursor-pointer border-none bg-transparent text-[#c42b1c] dark:text-[#ff99a4]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}

              {clipboardItem && (
                <button
                  type="button"
                  onClick={handlePasteClipboard}
                  title={`Paste "${clipboardItem.name}"`}
                  className="h-8 px-2.5 rounded-[5px] flex items-center gap-1.5 hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors cursor-pointer border-none bg-transparent"
                >
                  <span>Paste</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Upload from computer"
                className="h-8 px-2.5 rounded-[5px] flex items-center gap-1.5 hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors cursor-pointer border-none bg-transparent"
              >
                <Upload className="w-4 h-4 text-[#0078d4] dark:text-[#4cc2ff]" />
              </button>

              {/* + New Dropdown */}
              <div ref={newMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setIsNewMenuOpen((prev) => !prev)}
                  className="h-8 px-2.5 rounded-[5px] flex items-center gap-1.5 hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors cursor-pointer border-none bg-transparent"
                >
                  <Plus className="w-4 h-4 text-[#0078d4] dark:text-[#4cc2ff]" />
                  <span>New</span>
                  <ChevronDown className="w-3 h-3 opacity-70" />
                </button>
                <AnimatePresence>
                  {isNewMenuOpen && (
                    <div
                      data-files-new-context-menu="true"
                      className="absolute right-0 top-full mt-1 z-50 rounded-none"
                      style={{ overflow: "clip", borderRadius: "0px" }}
                    >
                      <motion.div {...contextMenuMotionProps}>
                        <div
                          role="menu"
                          data-files-new-context-menu="true"
                          style={{
                            backdropFilter: "none",
                            WebkitBackdropFilter: "none",
                            borderRadius: "0px",
                          }}
                          className="w-[196px] p-1 rounded-none bg-white dark:bg-[#25282e] border border-[#d4d4d8] dark:border-[#3c4048] text-[#111827] dark:text-[#f3f3f3] shadow-[0_6px_18px_rgba(0,0,0,0.2)] select-none"
                        >
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setIsNewMenuOpen(false);
                              setNewItemDialog({ mode: "folder", name: "New folder" });
                            }}
                            className="w-full h-[34px] px-3 rounded-none flex items-center gap-2.5 text-[13px] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer"
                          >
                            <FolderPlus className="w-4 h-4 text-[#f3b91b]" />
                            <span>Folder</span>
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setIsNewMenuOpen(false);
                              setNewItemDialog({ mode: "text", name: "New Document.txt" });
                            }}
                            className="w-full h-[34px] px-3 rounded-none flex items-center gap-2.5 text-[13px] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer"
                          >
                            <FileText className="w-4 h-4 text-[#0078d4] dark:text-[#4cc2ff]" />
                            <span>Text Document</span>
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setIsNewMenuOpen(false);
                              fileInputRef.current?.click();
                            }}
                            className="w-full h-[34px] px-3 rounded-none flex items-center gap-2.5 text-[13px] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer"
                          >
                            <Upload className="w-4 h-4" />
                            <span>Upload files...</span>
                          </button>
                        </div>
                      </motion.div>
                    </div>
                  )}
                </AnimatePresence>
              </div>

              <div className="h-4 w-px bg-black/15 dark:bg-white/15 mx-1" />

              {/* View Density Dropdown */}
              <div ref={viewMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setIsViewMenuOpen((prev) => !prev)}
                  title="Layout view"
                  className="h-8 px-2 rounded-[5px] flex items-center gap-1 hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors cursor-pointer border-none bg-transparent"
                >
                  <ListFilter className="w-4 h-4 text-[#0078d4] dark:text-[#4cc2ff]" />
                  <ChevronDown className="w-3 h-3 opacity-70" />
                </button>
                <AnimatePresence>
                  {isViewMenuOpen && (
                    <div
                      data-files-new-context-menu="true"
                      className="absolute right-0 top-full mt-1 z-50 rounded-none"
                      style={{ overflow: "clip", borderRadius: "0px" }}
                    >
                      <motion.div {...contextMenuMotionProps}>
                        <div
                          role="menu"
                          data-files-new-context-menu="true"
                          style={{
                            backdropFilter: "none",
                            WebkitBackdropFilter: "none",
                            borderRadius: "0px",
                          }}
                          className="w-[184px] p-1 rounded-none bg-white dark:bg-[#25282e] border border-[#d4d4d8] dark:border-[#3c4048] text-[#111827] dark:text-[#f3f3f3] shadow-[0_6px_18px_rgba(0,0,0,0.2)] select-none"
                        >
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              updatePrefs({ compactRows: false });
                              setIsViewMenuOpen(false);
                            }}
                            className="w-full h-[34px] px-3 rounded-none flex items-center justify-between text-[13px] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer"
                          >
                            <span>List details</span>
                            {!prefs.compactRows && <Check className="w-3.5 h-3.5 text-[#0078d4]" />}
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              updatePrefs({ compactRows: true });
                              setIsViewMenuOpen(false);
                            }}
                            className="w-full h-[34px] px-3 rounded-none flex items-center justify-between text-[13px] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer"
                          >
                            <span>Compact list</span>
                            {prefs.compactRows && <Check className="w-3.5 h-3.5 text-[#0078d4]" />}
                          </button>
                        </div>
                      </motion.div>
                    </div>
                  )}
                </AnimatePresence>
              </div>

              {/* Sort Dropdown */}
              <div ref={sortMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setIsSortMenuOpen((prev) => !prev)}
                  title="Sort items"
                  className="h-8 px-2 rounded-[5px] flex items-center gap-1 hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors cursor-pointer border-none bg-transparent"
                >
                  <span className="text-[12px] font-medium text-[#0078d4] dark:text-[#4cc2ff]">
                    ↓≡
                  </span>
                  <ChevronDown className="w-3 h-3 opacity-70" />
                </button>
                <AnimatePresence>
                  {isSortMenuOpen && (
                    <div
                      data-files-new-context-menu="true"
                      className="absolute right-0 top-full mt-1 z-50 rounded-none"
                      style={{ overflow: "clip", borderRadius: "0px" }}
                    >
                      <motion.div {...contextMenuMotionProps}>
                        <div
                          role="menu"
                          data-files-new-context-menu="true"
                          style={{
                            backdropFilter: "none",
                            WebkitBackdropFilter: "none",
                            borderRadius: "0px",
                          }}
                          className="w-[176px] p-1 rounded-none bg-white dark:bg-[#25282e] border border-[#d4d4d8] dark:border-[#3c4048] text-[#111827] dark:text-[#f3f3f3] shadow-[0_6px_18px_rgba(0,0,0,0.2)] select-none"
                        >
                          {(
                            [
                              { key: "name", label: "Name" },
                              { key: "modified", label: "Modified" },
                              { key: "size", label: "File Size" },
                              { key: "availability", label: "Availability" },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.key}
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                handleSortHeaderClick(opt.key);
                                setIsSortMenuOpen(false);
                              }}
                              className="w-full h-[34px] px-3 rounded-none flex items-center justify-between text-[13px] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer"
                            >
                              <span>{opt.label}</span>
                              {sortBy === opt.key && (
                                <Check className="w-3.5 h-3.5 text-[#0078d4]" />
                              )}
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    </div>
                  )}
                </AnimatePresence>
              </div>

              {/* Refresh */}
              <button
                type="button"
                onClick={() => showAppToast("All files are up to date", { appName: "Files (new)" })}
                title="Refresh"
                aria-label="Refresh"
                className="w-8 h-8 rounded-[5px] flex items-center justify-center hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors cursor-pointer border-none bg-transparent"
              >
                <RefreshCw className="w-4 h-4 text-[#0078d4] dark:text-[#4cc2ff]" />
              </button>
            </div>
          </div>

          {/* File Details Table */}
          <div className="flex-1 min-h-0 overflow-y-auto px-6 sm:px-8 pb-16">
            <div className="min-w-[540px]">
              {/* Column Headers */}
              <div
                className={`grid ${
                  prefs.showAvailability
                    ? "grid-cols-[28px_minmax(200px,2fr)_140px_110px_130px]"
                    : "grid-cols-[28px_minmax(200px,2fr)_160px_120px]"
                } items-center gap-3 h-[34px] px-2 text-[12px] font-medium text-[#52525b] dark:text-[#a1a1aa] border-b border-black/[0.08] dark:border-white/[0.09] sticky top-0 bg-white/95 dark:bg-[#191b1f]/95 backdrop-blur-sm z-10`}
              >
                <span className="flex items-center justify-center">
                  <FileIcon className="w-3.5 h-3.5 opacity-60" />
                </span>
                <button
                  type="button"
                  onClick={() => handleSortHeaderClick("name")}
                  className="flex items-center gap-1 text-left hover:text-[#111827] dark:hover:text-white cursor-pointer border-none bg-transparent p-0 font-medium"
                >
                  <span>Name</span>
                  {sortBy === "name" && <span>{sortAsc ? "↑" : "↓"}</span>}
                  <ChevronDown className="w-3 h-3 opacity-60" />
                </button>
                <button
                  type="button"
                  onClick={() => handleSortHeaderClick("modified")}
                  className="flex items-center gap-1 text-left hover:text-[#111827] dark:hover:text-white cursor-pointer border-none bg-transparent p-0 font-medium"
                >
                  <span>Modified</span>
                  {sortBy === "modified" && <span>{sortAsc ? "↑" : "↓"}</span>}
                  <ChevronDown className="w-3 h-3 opacity-60" />
                </button>
                <button
                  type="button"
                  onClick={() => handleSortHeaderClick("size")}
                  className="flex items-center gap-1 text-left hover:text-[#111827] dark:hover:text-white cursor-pointer border-none bg-transparent p-0 font-medium"
                >
                  <span>File Size</span>
                  {sortBy === "size" && <span>{sortAsc ? "↑" : "↓"}</span>}
                  <ChevronDown className="w-3 h-3 opacity-60" />
                </button>
                {prefs.showAvailability && (
                  <button
                    type="button"
                    onClick={() => handleSortHeaderClick("availability")}
                    className="flex items-center gap-1 text-left hover:text-[#111827] dark:hover:text-white cursor-pointer border-none bg-transparent p-0 font-medium"
                  >
                    <span>Availability</span>
                    {sortBy === "availability" && <span>{sortAsc ? "↑" : "↓"}</span>}
                    <ChevronDown className="w-3 h-3 opacity-60" />
                  </button>
                )}
              </div>

              {/* Rows (Always cursor-pointer / hand cursor on hover!) */}
              {currentItems.length === 0 ? (
                <div className="py-16 text-center text-[13px] text-neutral-500 dark:text-neutral-400">
                  <p>This folder is empty.</p>
                  <button
                    type="button"
                    onClick={() => setNewItemDialog({ mode: "folder", name: "New folder" })}
                    className="mt-3 h-8 px-3.5 rounded-[5px] bg-[#0078d4] text-white text-[12.5px] font-medium hover:bg-[#106ebe] transition-colors cursor-pointer border-none"
                  >
                    Create folder
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-black/[0.06] dark:divide-white/[0.06]">
                  {currentItems.map((entry) => {
                    const isSelected = selectedId === entry.id;
                    const displayName =
                      !prefs.showExtensions && entry.kind !== "folder"
                        ? stripExtension(entry.name)
                        : entry.name;
                    return (
                      <div
                        key={entry.id}
                        data-fn-row="true"
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedId(entry.id)}
                        onDoubleClick={() => handleOpenEntry(entry)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleOpenEntry(entry);
                        }}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setSelectedId(entry.id);
                          setContextMenu({ x: e.clientX, y: e.clientY, entry });
                        }}
                        className={`grid ${
                          prefs.showAvailability
                            ? "grid-cols-[28px_minmax(200px,2fr)_140px_110px_130px]"
                            : "grid-cols-[28px_minmax(200px,2fr)_160px_120px]"
                        } items-center gap-3 ${rowHeightClass} px-2 text-[12.5px] transition-colors cursor-pointer select-none ${
                          isSelected
                            ? "bg-[#0078d4]/12 dark:bg-[#4cc2ff]/14 text-[#111827] dark:text-white"
                            : "hover:bg-black/[0.035] dark:hover:bg-white/[0.05] text-[#27272a] dark:text-[#e4e4e7]"
                        }`}
                      >
                        <span className="flex items-center justify-center cursor-pointer">
                          <EntryIcon kind={entry.kind} />
                        </span>
                        <span className="truncate font-normal cursor-pointer">{displayName}</span>
                        <span className="truncate text-[12px] text-[#52525b] dark:text-[#a1a1aa] tabular-nums cursor-pointer">
                          {entry.modifiedLabel}
                        </span>
                        <span className="truncate text-[12px] text-[#52525b] dark:text-[#a1a1aa] tabular-nums cursor-pointer">
                          {entry.sizeLabel ||
                            (entry.sizeBytes !== undefined ? formatBytes(entry.sizeBytes) : "")}
                        </span>
                        {prefs.showAvailability && (
                          <span className="truncate text-[12px] text-[#52525b] dark:text-[#a1a1aa] cursor-pointer">
                            {entry.availability || ""}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Bottom-Right Sync Status Green Indicator & Popover (Matching Image 1) */}
          <div ref={syncRef} className="absolute bottom-4 right-5 z-20 flex flex-col items-end">
            <AnimatePresence>
              {isSyncPopoverOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.97 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="mb-3 w-[300px] rounded-[8px] overflow-hidden bg-white dark:bg-[#25282e] border border-black/10 dark:border-white/15 shadow-[0_14px_38px_rgba(0,0,0,0.2)] text-[#1a1a1a] dark:text-[#f3f3f3]"
                >
                  {/* Card Header */}
                  <div className="px-4 pt-3.5 pb-2.5 flex items-start justify-between bg-[#f5f6f8] dark:bg-[#2c3037] border-b border-black/[0.06] dark:border-white/[0.08]">
                    <div>
                      <div className="text-[13px] font-semibold">Sync Status</div>
                      <div className="text-[11.5px] text-neutral-500 dark:text-neutral-400">
                        {prefs.isSyncPaused ? "Syncing paused" : "OneDrive Online"}
                      </div>
                    </div>
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setIsSyncDotsOpen((v) => !v)}
                        aria-label="Sync options"
                        className="w-7 h-7 rounded-[5px] flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer border-none bg-transparent"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>
                      {isSyncDotsOpen && (
                        <div
                          role="menu"
                          data-files-new-context-menu="true"
                          style={{
                            backdropFilter: "none",
                            WebkitBackdropFilter: "none",
                            borderRadius: "0px",
                          }}
                          className="absolute right-0 top-full mt-1 w-40 rounded-none p-1 bg-white dark:bg-[#25282e] border border-[#d4d4d8] dark:border-[#3c4048] shadow-lg z-30"
                        >
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setIsSyncDotsOpen(false);
                              setIsSettingsOpen(true);
                            }}
                            className="w-full px-2.5 py-1.5 rounded-none text-left text-[12px] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer border-none bg-transparent"
                          >
                            Sync settings
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Pause / Resume Row */}
                  <div className="px-4 py-2.5 border-b border-black/[0.06] dark:border-white/[0.08]">
                    <button
                      type="button"
                      onClick={() => updatePrefs({ isSyncPaused: !prefs.isSyncPaused })}
                      className="w-full h-8 px-2 rounded-[5px] flex items-center justify-between text-[13px] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] cursor-pointer border-none bg-transparent"
                    >
                      <span className="flex items-center gap-2.5">
                        {prefs.isSyncPaused ? (
                          <Play className="w-4 h-4 text-[#0078d4]" />
                        ) : (
                          <Pause className="w-4 h-4" />
                        )}
                        <span>{prefs.isSyncPaused ? "Resume syncing" : "Pause syncing"}</span>
                      </span>
                      <ChevronDown className="w-3.5 h-3.5 opacity-60" />
                    </button>
                  </div>

                  {/* Drives Breakdown */}
                  <div className="px-4 py-2.5 space-y-2 border-b border-black/[0.06] dark:border-white/[0.08]">
                    <button
                      type="button"
                      onClick={() => {
                        navigateToDir("fn-files");
                        setIsSyncPopoverOpen(false);
                      }}
                      className="w-full px-1.5 py-1 rounded-[5px] flex items-center gap-3 text-[12.5px] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] cursor-pointer border-none bg-transparent text-left"
                    >
                      <OneDriveCloudIcon className="w-4 h-4 shrink-0" />
                      <span className="flex-1">OneDrive</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigateToDir("fn-c");
                        setIsSyncPopoverOpen(false);
                      }}
                      className="w-full px-1.5 py-1 rounded-[5px] flex items-center justify-between gap-2 text-[12.5px] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] cursor-pointer border-none bg-transparent text-left"
                    >
                      <span className="flex items-center gap-3">
                        <HardDrive className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                        <span>Local drive</span>
                      </span>
                      <span className="text-[11.5px] text-neutral-500 dark:text-neutral-400 tabular-nums">
                        20.8 GB / 128 GB
                      </span>
                    </button>
                  </div>

                  {/* Clean Sync Status Illustration */}
                  <div className="px-4 py-4 flex flex-col items-center text-center gap-2 bg-[#f8f9fa] dark:bg-[#202329]">
                    <svg viewBox="0 0 96 64" fill="none" className="w-24 h-16" aria-hidden="true">
                      <circle
                        cx="48"
                        cy="30"
                        r="22"
                        fill={prefs.isSyncPaused ? "#F59E0B" : "#107C10"}
                        fillOpacity="0.14"
                      />
                      <path
                        d="M35 37a10.5 10.5 0 0 1 1.6-20.85A13.5 13.5 0 0 1 62.2 21.3 8.8 8.8 0 0 1 60.5 38.7H36.8A6.5 6.5 0 0 1 35 37Z"
                        fill="#0078D4"
                      />
                      <circle
                        cx="48"
                        cy="36"
                        r="9.5"
                        fill={prefs.isSyncPaused ? "#D97706" : "#16A34A"}
                        stroke="#FFFFFF"
                        strokeWidth="2"
                      />
                      {prefs.isSyncPaused ? (
                        <path
                          d="M46 32.5V39.5M50 32.5V39.5"
                          stroke="#FFFFFF"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                      ) : (
                        <path
                          d="M44 36.2L46.8 39L52.2 33.4"
                          stroke="#FFFFFF"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      )}
                    </svg>
                    <div className="text-[12.5px] font-semibold">
                      {prefs.isSyncPaused
                        ? "Syncing is currently paused"
                        : "All of your files are synced"}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <button
              type="button"
              onClick={() => setIsSyncPopoverOpen((v) => !v)}
              title="Sync Status"
              aria-label="Sync Status"
              className={`w-8 h-8 rounded-full flex items-center justify-center text-white shadow-md transition-transform hover:scale-105 cursor-pointer border-none ${
                prefs.isSyncPaused ? "bg-[#d97706]" : "bg-[#16a34a]"
              }`}
            >
              {prefs.isSyncPaused ? (
                <CloudOff className="w-4 h-4" />
              ) : (
                <Check className="w-4 h-4 stroke-[2.5]" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Right-click Context Menu (radius = 0, opacity = 100%, no blur) */}
      <AnimatePresence>
        {contextMenu && (
          <WindowsContextMenu
            key={`fn-ctx-${contextMenu.x}-${contextMenu.y}`}
            x={contextMenu.x}
            y={contextMenu.y}
            ariaLabel="Files actions"
            sharpSolid
            onClose={() => setContextMenu(null)}
            items={buildContextMenuItems(contextMenu.entry)}
          />
        )}
      </AnimatePresence>

      {/* New Folder / File Dialog */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {newItemDialog && (
              <div className="fixed inset-0 z-[9995] flex items-center justify-center p-4">
                <div
                  data-metro-dialog-backdrop="true"
                  onClick={() => setNewItemDialog(null)}
                  className="fixed inset-0 bg-black/45 backdrop-blur-xs"
                />
                <form
                  data-metro-dialog="true"
                  onSubmit={handleCreateCustomItem}
                  className="relative w-full max-w-sm rounded-[10px] p-5 bg-white dark:bg-[#25282e] border border-black/10 dark:border-white/15 shadow-2xl text-[#1a1a1a] dark:text-[#f3f3f3]"
                >
                  <h3 className="text-[15px] font-semibold">
                    {newItemDialog.mode === "folder" ? "New folder" : "New text document"}
                  </h3>
                  <input
                    type="text"
                    autoFocus
                    value={newItemDialog.name}
                    onChange={(e) => setNewItemDialog({ ...newItemDialog, name: e.target.value })}
                    className="mt-3 w-full h-9 px-3 rounded-[6px] bg-black/[0.04] dark:bg-black/25 border border-black/15 dark:border-white/15 outline-none focus:border-[#0078d4] text-[13px]"
                  />
                  <div className="fluent-modal-footer mt-4 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setNewItemDialog(null)}
                      className="fluent-btn-secondary h-8 px-3.5 rounded-[6px] border border-black/15 dark:border-white/15 text-[12.5px] cursor-pointer bg-transparent"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="fluent-btn-primary h-8 px-4 rounded-[6px] bg-[#0078d4] text-white text-[12.5px] font-medium cursor-pointer border-none"
                    >
                      Create
                    </button>
                  </div>
                </form>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )}

      {/* Rename Dialog */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {renameTarget && (
              <div className="fixed inset-0 z-[9995] flex items-center justify-center p-4">
                <div
                  data-metro-dialog-backdrop="true"
                  onClick={() => setRenameTarget(null)}
                  className="fixed inset-0 bg-black/45 backdrop-blur-xs"
                />
                <form
                  data-metro-dialog="true"
                  onSubmit={handleRenameSubmit}
                  className="relative w-full max-w-sm rounded-[10px] p-5 bg-white dark:bg-[#25282e] border border-black/10 dark:border-white/15 shadow-2xl text-[#1a1a1a] dark:text-[#f3f3f3]"
                >
                  <h3 className="text-[15px] font-semibold">Rename item</h3>
                  <input
                    type="text"
                    autoFocus
                    value={renameTarget.draft}
                    onChange={(e) => setRenameTarget({ ...renameTarget, draft: e.target.value })}
                    className="mt-3 w-full h-9 px-3 rounded-[6px] bg-black/[0.04] dark:bg-black/25 border border-black/15 dark:border-white/15 outline-none focus:border-[#0078d4] text-[13px]"
                  />
                  <div className="fluent-modal-footer mt-4 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setRenameTarget(null)}
                      className="fluent-btn-secondary h-8 px-3.5 rounded-[6px] border border-black/15 dark:border-white/15 text-[12.5px] cursor-pointer bg-transparent"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="fluent-btn-primary h-8 px-4 rounded-[6px] bg-[#0078d4] text-white text-[12.5px] font-medium cursor-pointer border-none"
                    >
                      Save
                    </button>
                  </div>
                </form>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )}

      {/* File Preview Dialog */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {previewEntry && (
              <div className="fixed inset-0 z-[9995] flex items-center justify-center p-4">
                <div
                  data-metro-dialog-backdrop="true"
                  onClick={() => setPreviewEntry(null)}
                  className="fixed inset-0 bg-black/50 backdrop-blur-xs"
                />
                <div
                  data-metro-dialog="true"
                  className="relative w-full max-w-lg rounded-[10px] overflow-hidden bg-white dark:bg-[#25282e] border border-black/10 dark:border-white/15 shadow-2xl text-[#1a1a1a] dark:text-[#f3f3f3]"
                >
                  <div className="px-4 py-3 flex items-center justify-between border-b border-black/[0.08] dark:border-white/[0.08]">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <EntryIcon kind={previewEntry.kind} />
                      <span className="text-[13.5px] font-semibold truncate">
                        {previewEntry.name}
                      </span>
                    </div>
                    <button
                      type="button"
                      data-metro-close="true"
                      onClick={() => setPreviewEntry(null)}
                      aria-label="Close preview"
                      className="w-7 h-7 rounded-[5px] flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer border-none bg-transparent"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="p-4 max-h-[60vh] overflow-y-auto space-y-3">
                    {previewEntry.mediaUrl ? (
                      <img
                        src={previewEntry.mediaUrl}
                        alt={previewEntry.name}
                        className="w-full max-h-[320px] object-contain rounded-[6px] bg-black/5 dark:bg-black/30"
                      />
                    ) : (
                      <pre className="whitespace-pre-wrap text-[12.5px] leading-relaxed p-3 rounded-[6px] bg-black/[0.04] dark:bg-black/25 font-mono">
                        {previewEntry.previewText ||
                          `${previewEntry.name}\nModified: ${previewEntry.modifiedLabel}\nSize: ${previewEntry.sizeLabel || "—"}`}
                      </pre>
                    )}
                    <div className="flex items-center justify-between text-[11.5px] text-neutral-500 dark:text-neutral-400">
                      <span>Modified: {previewEntry.modifiedLabel}</span>
                      <span>{previewEntry.sizeLabel || ""}</span>
                    </div>
                  </div>
                  <div className="fluent-modal-footer px-4 py-2.5 bg-black/[0.03] dark:bg-black/20 border-t border-black/[0.08] dark:border-white/[0.08] flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const content = previewEntry.previewText || previewEntry.name;
                        const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement("a");
                        a.href = url;
                        a.download = previewEntry.name;
                        a.click();
                        URL.revokeObjectURL(url);
                      }}
                      className="fluent-btn-secondary h-8 px-3 rounded-[6px] inline-flex items-center gap-1.5 border border-black/15 dark:border-white/15 text-[12.5px] cursor-pointer bg-transparent"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewEntry(null)}
                      className="fluent-btn-primary h-8 px-4 rounded-[6px] bg-[#0078d4] text-white text-[12.5px] font-medium cursor-pointer border-none"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )}

      {/* Files Settings Dialog */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isSettingsOpen && (
              <div className="fixed inset-0 z-[9995] flex items-center justify-center p-4">
                <div
                  data-metro-dialog-backdrop="true"
                  onClick={() => setIsSettingsOpen(false)}
                  className="fixed inset-0 bg-black/45 backdrop-blur-xs"
                />
                <div
                  data-metro-dialog="true"
                  className="relative w-full max-w-md rounded-[10px] overflow-hidden bg-white dark:bg-[#25282e] border border-black/10 dark:border-white/15 shadow-2xl text-[#1a1a1a] dark:text-[#f3f3f3]"
                >
                  <div className="px-5 py-3.5 flex items-center justify-between border-b border-black/[0.08] dark:border-white/[0.08]">
                    <div className="flex items-center gap-2">
                      <SettingsIcon className="w-4 h-4 text-[#0078d4] dark:text-[#4cc2ff]" />
                      <h3 className="text-[14.5px] font-semibold">Files (new) Settings</h3>
                    </div>
                    <button
                      type="button"
                      data-metro-close="true"
                      onClick={() => setIsSettingsOpen(false)}
                      aria-label="Close settings"
                      className="w-7 h-7 rounded-[5px] flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer border-none bg-transparent"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="p-5 space-y-3.5 text-[13px]">
                    {(
                      [
                        {
                          key: "showAvailability",
                          label: "Show Availability column",
                          desc: "Display OneDrive and local availability status",
                        },
                        {
                          key: "showExtensions",
                          label: "Show file name extensions",
                          desc: "Include suffixes like .docx, .pdf, and .dll",
                        },
                        {
                          key: "compactRows",
                          label: "Use compact row spacing",
                          desc: "Reduce vertical padding between items",
                        },
                        {
                          key: "isSyncPaused",
                          label: "Pause cloud sync",
                          desc: "Temporarily pause background OneDrive syncing",
                        },
                      ] as const
                    ).map((opt) => (
                      <label
                        key={opt.key}
                        className="flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div>
                          <div className="font-medium">{opt.label}</div>
                          <div className="text-[11.5px] text-neutral-500 dark:text-neutral-400">
                            {opt.desc}
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={prefs[opt.key]}
                          onChange={(e) => updatePrefs({ [opt.key]: e.target.checked })}
                          className="w-4 h-4 accent-[#0078d4] cursor-pointer"
                        />
                      </label>
                    ))}
                  </div>
                  <div className="px-5 py-3 bg-black/[0.03] dark:bg-black/20 border-t border-black/[0.08] dark:border-white/[0.08] flex justify-end">
                    <button
                      type="button"
                      onClick={() => setIsSettingsOpen(false)}
                      className="h-8 px-4 rounded-[6px] bg-[#0078d4] text-white text-[12.5px] font-medium cursor-pointer border-none"
                    >
                      Done
                    </button>
                  </div>
                </div>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  );
};
