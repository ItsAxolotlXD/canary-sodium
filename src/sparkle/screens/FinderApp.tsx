import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AppWindow,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Clock,
  Cloud,
  Columns3,
  Download,
  FileText,
  FolderPlus,
  Image as ImageIcon,
  Info,
  LayoutGrid,
  Link2,
  List,
  Monitor,
  MoreHorizontal,
  PanelLeft,
  Radar,
  RotateCcw,
  Search,
  SearchX,
  Share,
  Tag,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { WindowTitleBarPortalContext } from "../components/WindowFrame";
import { StartMenuRouteIcon } from "../components/StartAppIcons";
import {
  FINDER_SIDEBAR_SECTIONS,
  FINDER_TAGS,
  createFinderItems,
  formatFinderDate,
  getFinderKindLabel,
  getFinderTag,
  getFinderViewTitle,
  type FinderItem,
  type FinderItemKind,
  type FinderSidebarIcon,
  type FinderSortMode,
  type FinderTagId,
  type FinderViewMode,
} from "../data/finder";
import "./FinderApp.css";

const VIEW_MODES: Array<{ id: FinderViewMode; label: string; Icon: typeof LayoutGrid }> = [
  { id: "icons", label: "as Icons", Icon: LayoutGrid },
  { id: "list", label: "as List", Icon: List },
  { id: "columns", label: "as Columns", Icon: Columns3 },
  { id: "gallery", label: "as Gallery", Icon: ImageIcon },
];

const SORT_OPTIONS: Array<{ id: FinderSortMode; label: string }> = [
  { id: "name", label: "Name" },
  { id: "kind", label: "Kind" },
  { id: "date", label: "Date Modified" },
];

const KIND_BADGES: Partial<Record<FinderItemKind, { label: string; tone: string }>> = {
  pdf: { label: "PDF", tone: "pdf" },
  docx: { label: "DOC", tone: "word" },
  sheet: { label: "XLS", tone: "sheet" },
  archive: { label: "ZIP", tone: "zip" },
};

const AGGREGATE_TARGETS = new Set(["recents", "shared", "applications", "airdrop", "trash"]);

function sortFinderItems(items: FinderItem[], sortMode: FinderSortMode): FinderItem[] {
  return [...items].sort((a, b) => {
    const folderWeight = (item: FinderItem) => (item.kind === "folder" ? 0 : 1);
    if (folderWeight(a) !== folderWeight(b)) return folderWeight(a) - folderWeight(b);

    if (sortMode === "date") {
      return b.modified - a.modified || a.name.localeCompare(b.name, undefined, { numeric: true });
    }
    if (sortMode === "kind") {
      const byKind = getFinderKindLabel(a.kind).localeCompare(getFinderKindLabel(b.kind));
      return byKind || a.name.localeCompare(b.name, undefined, { numeric: true });
    }
    return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" });
  });
}

function FinderSidebarGlyph({ icon }: { icon: FinderSidebarIcon }) {
  const props = { className: "finder-sidebar-icon", size: 16, strokeWidth: 1.9, "aria-hidden": true } as const;
  switch (icon) {
    case "recents":
      return <Clock {...props} />;
    case "shared":
      return <Users {...props} />;
    case "applications":
      return <AppWindow {...props} />;
    case "desktop":
      return <Monitor {...props} />;
    case "documents":
      return <FileText {...props} />;
    case "downloads":
      return <Download {...props} />;
    case "icloud":
      return <Cloud {...props} />;
    case "airdrop":
      return <Radar {...props} />;
    case "trash":
      return <Trash2 {...props} />;
  }
}

function FinderThumb({
  item,
  variant,
}: {
  item: FinderItem;
  variant: "grid" | "mini" | "large";
}) {
  const badge = KIND_BADGES[item.kind];

  if (item.kind === "folder") {
    return (
      <span className={`finder-folder finder-folder--${variant}`} aria-hidden="true">
        <span className="finder-folder-tab" />
        <span className="finder-folder-body">
          {item.imageSrc ? (
            <img
              className="finder-folder-peek"
              src={item.imageSrc}
              alt=""
              loading="lazy"
              draggable={false}
            />
          ) : null}
        </span>
      </span>
    );
  }

  if (item.kind === "image" && item.imageSrc) {
    return (
      <span className={`finder-photo finder-photo--${variant}`} aria-hidden="true">
        <img src={item.imageSrc} alt="" loading="lazy" draggable={false} />
      </span>
    );
  }

  if (item.kind === "app") {
    return (
      <span className={`finder-app-tile finder-app-tile--${variant}`} aria-hidden="true">
        <StartMenuRouteIcon route={item.appRoute || "/"} className="finder-app-art" />
      </span>
    );
  }

  return (
    <span
      className={`finder-doc finder-doc--${variant} ${item.coverSrc ? "finder-doc--cover" : ""}`}
      style={{ "--finder-doc-accent": item.accent ?? "#8e8e93" } as React.CSSProperties}
      aria-hidden="true"
    >
      <span className="finder-paper">
        {item.coverSrc ? (
          <img src={item.coverSrc} alt="" loading="lazy" draggable={false} />
        ) : (
          <span className="finder-paper-accent" />
        )}
        <span className="finder-paper-lines">
          <i />
          <i />
          <i />
          <i />
        </span>
      </span>
      {badge ? (
        <span className={`finder-kind-badge finder-kind-badge--${badge.tone}`}>{badge.label}</span>
      ) : null}
    </span>
  );
}

function FinderSidebar({
  activeTarget,
  isSearching,
  isOverlay,
  onSelect,
}: {
  activeTarget: string;
  isSearching: boolean;
  isOverlay: boolean;
  onSelect: (target: string) => void;
}) {
  return (
    <aside
      className={`finder-sidebar ${isOverlay ? "finder-sidebar--overlay" : ""}`}
      aria-label="Finder sidebar"
    >
      <div className="finder-sidebar-scroll">
        {FINDER_SIDEBAR_SECTIONS.map((section) => (
          <div className="finder-sidebar-section" key={section.id}>
            {section.title ? <h2>{section.title}</h2> : null}
            {section.items.map((item) => {
              const isActive = !isSearching && activeTarget === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`finder-sidebar-item ${isActive ? "is-active" : ""}`}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => onSelect(item.id)}
                >
                  {item.tag ? (
                    <span
                      className="finder-side-tag"
                      style={{ backgroundColor: getFinderTag(item.tag)?.color }}
                      aria-hidden="true"
                    />
                  ) : item.icon ? (
                    <FinderSidebarGlyph icon={item.icon} />
                  ) : null}
                  <span className="finder-sidebar-label">{item.label}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </aside>
  );
}

function FinderEmptyState({
  target,
  query,
  onClearSearch,
}: {
  target: string;
  query: string;
  onClearSearch: () => void;
}) {
  let icon: React.ReactNode = <FileText size={42} strokeWidth={1.25} aria-hidden="true" />;
  let title = "This Folder Is Empty";
  let body = "Drag files here, or use the More menu to create a new folder.";

  if (query) {
    icon = <SearchX size={42} strokeWidth={1.25} aria-hidden="true" />;
    title = "No Results";
    body = `No items match “${query}”. Try a different name or kind.`;
  } else if (target === "trash") {
    icon = <Trash2 size={42} strokeWidth={1.25} aria-hidden="true" />;
    title = "Trash Is Empty";
    body = "Items you move to the Trash will appear here.";
  } else if (target === "airdrop") {
    icon = <Radar size={42} strokeWidth={1.25} aria-hidden="true" />;
    title = "AirDrop";
    body = "Items shared with you from nearby devices will appear here.";
  } else if (target === "shared") {
    icon = <Users size={42} strokeWidth={1.25} aria-hidden="true" />;
    title = "Nothing Shared Yet";
    body = "Files you share with others will show up here.";
  }

  return (
    <div className="finder-empty">
      <span className="finder-empty-icon">{icon}</span>
      <h2>{title}</h2>
      <p>{body}</p>
      {query ? (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onClearSearch();
          }}
        >
          Clear Search
        </button>
      ) : null}
    </div>
  );
}

function FinderQuickLook({ item, onClose }: { item: FinderItem; onClose: () => void }) {
  const tag = getFinderTag(item.tag);
  return (
    <div
      className="finder-quicklook"
      role="dialog"
      aria-modal="true"
      aria-label={`Quick Look: ${item.name}`}
      onClick={(event) => {
        event.stopPropagation();
        onClose();
      }}
    >
      <div className="finder-quicklook-card" onClick={(event) => event.stopPropagation()}>
        <button
          type="button"
          className="finder-quicklook-close"
          aria-label="Close Quick Look"
          onClick={onClose}
        >
          <X size={15} strokeWidth={2} aria-hidden="true" />
        </button>
        <div className="finder-quicklook-art">
          <FinderThumb item={item} variant="large" />
        </div>
        <div className="finder-quicklook-meta">
          <h2>{item.name}</h2>
          <p>
            {getFinderKindLabel(item.kind)} · {item.size} · Modified{" "}
            {formatFinderDate(item.modified)}
          </p>
          {tag ? (
            <span className="finder-quicklook-tag">
              <i style={{ backgroundColor: tag.color }} aria-hidden="true" />
              {tag.label}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function FinderMeta({ item }: { item: FinderItem }) {
  return (
    <dl className="finder-meta">
      <dt>Kind</dt>
      <dd>{getFinderKindLabel(item.kind)}</dd>
      <dt>Size</dt>
      <dd>{item.size}</dd>
      <dt>Modified</dt>
      <dd>{formatFinderDate(item.modified)}</dd>
    </dl>
  );
}

export function FinderApp({
  navigate,
}: {
  navigate?: (path: string, state?: unknown) => void;
}) {
  const { titleBarSlotEl, isInsideWindowFrame } = useContext(WindowTitleBarPortalContext);
  const rootRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const folderSeqRef = useRef(0);

  const [items, setItems] = useState<FinderItem[]>(() => createFinderItems());
  const [navigation, setNavigation] = useState({ stack: ["documents"], index: 0 });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [quickLookId, setQuickLookId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<FinderViewMode>("icons");
  const [sortMode, setSortMode] = useState<FinderSortMode>("name");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [openPopover, setOpenPopover] = useState<null | "share" | "tag" | "more">(null);
  const [toast, setToast] = useState<string | null>(null);
  const [compact, setCompact] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const target = navigation.stack[navigation.index] ?? "documents";
  const query = searchQuery.trim();
  const searching = query.length > 0;
  const showSidebar = compact ? sidebarOpen : !sidebarCollapsed;
  const viewTitle = searching ? "Search — Local" : getFinderViewTitle(target, items);

  const selectedItem = useMemo(
    () => items.find((item) => item.id === selectedId) ?? null,
    [items, selectedId],
  );
  const quickLookItem = useMemo(
    () => items.find((item) => item.id === quickLookId) ?? null,
    [items, quickLookId],
  );

  const visibleItems = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    const list = items.filter((item) => {
      if (needle) {
        if (target === "trash") {
          return item.folderId === "trash" && item.name.toLowerCase().includes(needle);
        }
        return (
          item.folderId !== "trash" &&
          `${item.name} ${getFinderKindLabel(item.kind)}`.toLowerCase().includes(needle)
        );
      }
      if (target === "recents") {
        return item.folderId !== "trash" && Boolean(item.recent);
      }
      if (target === "shared") {
        return item.folderId !== "trash" && Boolean(item.shared);
      }
      if (target === "trash") {
        return item.folderId === "trash";
      }
      if (target.startsWith("tag:")) {
        return item.folderId !== "trash" && item.tag === target.slice(4);
      }
      return item.folderId === target;
    });
    return sortFinderItems(list, sortMode);
  }, [items, target, searchQuery, sortMode]);

  useEffect(() => {
    const element = rootRef.current;
    if (!element) return;

    const measure = () => {
      const width = element.clientWidth;
      if (width > 0) setCompact(width < 520);
    };
    measure();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!searchOpen) return;
    const timer = window.setTimeout(() => searchInputRef.current?.focus(), 0);
    return () => window.clearTimeout(timer);
  }, [searchOpen]);

  useEffect(() => {
    if (!openPopover) return;
    const closeOnOutsidePointer = (event: PointerEvent) => {
      const eventTarget = event.target as HTMLElement | null;
      if (eventTarget?.closest("[data-finder-popover], [data-finder-popover-trigger]")) return;
      setOpenPopover(null);
    };
    document.addEventListener("pointerdown", closeOnOutsidePointer);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePointer);
  }, [openPopover]);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (quickLookId) {
        setQuickLookId(null);
        return;
      }
      if (openPopover) {
        setOpenPopover(null);
        return;
      }
      if (searchOpen) {
        setSearchOpen(false);
        setSearchQuery("");
      }
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [quickLookId, openPopover, searchOpen]);

  useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    },
    [],
  );

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2200);
  };

  const resetTransientState = () => {
    setSelectedId(null);
    setQuickLookId(null);
    setOpenPopover(null);
    setSearchOpen(false);
    setSearchQuery("");
  };

  const navigateTo = (nextTarget: string) => {
    setNavigation((prev) => {
      if (prev.stack[prev.index] === nextTarget) return prev;
      const stack = [...prev.stack.slice(0, prev.index + 1), nextTarget];
      return { stack, index: stack.length - 1 };
    });
    resetTransientState();
  };

  const goBack = () => {
    if (navigation.index <= 0) return;
    setNavigation((prev) => ({ ...prev, index: prev.index - 1 }));
    resetTransientState();
  };

  const goForward = () => {
    if (navigation.index >= navigation.stack.length - 1) return;
    setNavigation((prev) => ({ ...prev, index: prev.index + 1 }));
    resetTransientState();
  };

  const openSearch = () => {
    setOpenPopover(null);
    setSearchOpen(true);
  };

  const closeSearch = () => {
    setSearchOpen(false);
    setSearchQuery("");
  };

  const openItem = (item: FinderItem) => {
    setOpenPopover(null);
    if (item.kind === "app" && item.appRoute) {
      if (navigate) {
        navigate(item.appRoute);
      } else {
        showToast(`Opening ${item.name}…`);
      }
      return;
    }
    if (item.kind === "folder") {
      navigateTo(item.opensFolder ?? item.id);
      return;
    }
    setQuickLookId(item.id);
  };

  const currentDestinationFolder = () => {
    if (
      searching ||
      AGGREGATE_TARGETS.has(target) ||
      target.startsWith("tag:")
    ) {
      return "documents";
    }
    return target;
  };

  const handleCreateFolder = () => {
    const folderId = currentDestinationFolder();
    const siblingNames = new Set(
      items.filter((item) => item.folderId === folderId).map((item) => item.name),
    );
    let name = "untitled folder";
    let suffix = 2;
    while (siblingNames.has(name)) {
      name = `untitled folder ${suffix}`;
      suffix += 1;
    }
    folderSeqRef.current += 1;
    const newFolder: FinderItem = {
      id: `folder-new-${Date.now()}-${folderSeqRef.current}`,
      name,
      kind: "folder",
      folderId,
      modified: Date.now(),
      size: "Empty",
    };
    setItems((prev) => [...prev, newFolder]);
    navigateTo(newFolder.id);
    showToast("New folder created");
  };

  const trashItem = (item: FinderItem) => {
    if (item.folderId === "trash") return;
    setItems((prev) =>
      prev.map((entry) =>
        entry.id === item.id
          ? {
              ...entry,
              previousFolderId: entry.folderId,
              folderId: "trash",
              recent: false,
            }
          : entry,
      ),
    );
    if (selectedId === item.id) setSelectedId(null);
    if (quickLookId === item.id) setQuickLookId(null);
    setOpenPopover(null);
    showToast(`Moved “${item.name}” to Trash`);
  };

  const restoreItem = (item: FinderItem) => {
    if (item.folderId !== "trash") return;
    const destination = item.previousFolderId ?? "documents";
    setItems((prev) =>
      prev.map((entry) =>
        entry.id === item.id
          ? { ...entry, folderId: destination, previousFolderId: undefined }
          : entry,
      ),
    );
    if (selectedId === item.id) setSelectedId(null);
    if (quickLookId === item.id) setQuickLookId(null);
    setOpenPopover(null);
    showToast(`Put “${item.name}” back`);
  };

  const applyTag = (tagId?: FinderTagId) => {
    if (!selectedItem) return;
    const nextTag = selectedItem.tag === tagId ? undefined : tagId;
    setItems((prev) =>
      prev.map((item) => (item.id === selectedItem.id ? { ...item, tag: nextTag } : item)),
    );
    setOpenPopover(null);
    const tagMeta = getFinderTag(nextTag);
    showToast(tagMeta ? `Tagged “${selectedItem.name}” as ${tagMeta.label}` : "Removed tag");
  };

  const handleShare = (channel: "link" | "messages") => {
    if (!selectedItem) return;
    setOpenPopover(null);
    if (channel === "link") {
      const link = `finder://local/${selectedItem.folderId}/${encodeURIComponent(selectedItem.name)}`;
      void Promise.resolve(navigator.clipboard?.writeText(link)).catch(() => undefined);
      showToast(`Copied link to “${selectedItem.name}”`);
    } else {
      showToast(`Shared “${selectedItem.name}” via Messages`);
    }
  };

  const toggleSidebar = () => {
    if (compact) {
      setSidebarOpen((open) => !open);
    } else {
      setSidebarCollapsed((collapsed) => !collapsed);
    }
  };

  const handleSidebarSelect = (nextTarget: string) => {
    navigateTo(nextTarget);
    if (compact) setSidebarOpen(false);
  };

  const handleItemKeyDown = (event: React.KeyboardEvent, item: FinderItem) => {
    if (event.key === "Enter") {
      event.preventDefault();
      event.stopPropagation();
      openItem(item);
    } else if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      event.stopPropagation();
      if (item.folderId === "trash") restoreItem(item);
      else trashItem(item);
    }
  };

  const handleRootKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const tagName = (event.target as HTMLElement | null)?.tagName;
    if (tagName === "INPUT" || tagName === "TEXTAREA") return;
    if ((event.key === "Backspace" || event.key === "Delete") && selectedItem) {
      event.preventDefault();
      if (selectedItem.folderId === "trash") restoreItem(selectedItem);
      else trashItem(selectedItem);
    }
  };

  const clearSelection = () => {
    setSelectedId(null);
    setOpenPopover(null);
  };

  const renderItemTile = (item: FinderItem) => {
    const tag = getFinderTag(item.tag);
    const isSelected = selectedId === item.id;
    return (
      <button
        key={item.id}
        type="button"
        role="option"
        aria-selected={isSelected}
        aria-label={item.name}
        className={`finder-tile ${isSelected ? "is-selected" : ""}`}
        onClick={(event) => {
          event.stopPropagation();
          setSelectedId(item.id);
          setOpenPopover(null);
        }}
        onDoubleClick={(event) => {
          event.stopPropagation();
          openItem(item);
        }}
        onKeyDown={(event) => handleItemKeyDown(event, item)}
      >
        {tag ? (
          <span
            className="finder-tile-tag"
            style={{ backgroundColor: tag.color }}
            title={`${tag.label} tag`}
            aria-hidden="true"
          />
        ) : null}
        <span className="finder-tile-art">
          <FinderThumb item={item} variant="grid" />
        </span>
        <span className="finder-tile-name">{item.name}</span>
      </button>
    );
  };

  const renderListView = () => (
    <div className="finder-list" role="listbox" aria-label={`${viewTitle} items`}>
      <div className="finder-list-head" aria-hidden="true">
        <span>Name</span>
        <span>Date Modified</span>
        <span>Size</span>
        <span>Kind</span>
      </div>
      {visibleItems.map((item) => {
        const isSelected = selectedId === item.id;
        return (
          <button
            key={item.id}
            type="button"
            role="option"
            aria-selected={isSelected}
            className={`finder-list-row ${isSelected ? "is-selected" : ""}`}
            onClick={(event) => {
              event.stopPropagation();
              setSelectedId(item.id);
              setOpenPopover(null);
            }}
            onDoubleClick={(event) => {
              event.stopPropagation();
              openItem(item);
            }}
            onKeyDown={(event) => handleItemKeyDown(event, item)}
          >
            <span className="finder-list-name">
              <span className="finder-list-icon">
                <FinderThumb item={item} variant="mini" />
              </span>
              <span className="finder-list-label">{item.name}</span>
            </span>
            <span>{formatFinderDate(item.modified)}</span>
            <span>{item.size}</span>
            <span>{getFinderKindLabel(item.kind)}</span>
          </button>
        );
      })}
    </div>
  );

  const renderColumnsView = () => (
    <div className="finder-columns">
      <div className="finder-column" role="listbox" aria-label={`${viewTitle} items`}>
        {visibleItems.map((item) => {
          const isSelected = selectedId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="option"
              aria-selected={isSelected}
              className={`finder-column-row ${isSelected ? "is-selected" : ""}`}
              onClick={(event) => {
                event.stopPropagation();
                setSelectedId(item.id);
                setOpenPopover(null);
              }}
              onDoubleClick={(event) => {
                event.stopPropagation();
                openItem(item);
              }}
              onKeyDown={(event) => handleItemKeyDown(event, item)}
            >
              <span className="finder-list-icon">
                <FinderThumb item={item} variant="mini" />
              </span>
              <span className="finder-column-name">{item.name}</span>
              {item.kind === "folder" ? (
                <ChevronRight className="finder-column-chevron" size={14} aria-hidden="true" />
              ) : null}
            </button>
          );
        })}
      </div>
      <div className="finder-column finder-column--preview" aria-live="polite">
        {selectedItem ? (
          <div className="finder-column-preview">
            <div className="finder-column-art">
              <FinderThumb item={selectedItem} variant="grid" />
            </div>
            <h3>{selectedItem.name}</h3>
            <FinderMeta item={selectedItem} />
            {selectedItem.tag ? (
              <span className="finder-preview-tag">
                <i
                  style={{ backgroundColor: getFinderTag(selectedItem.tag)?.color }}
                  aria-hidden="true"
                />
                {getFinderTag(selectedItem.tag)?.label}
              </span>
            ) : null}
            <button
              type="button"
              className="finder-primary-btn"
              onClick={(event) => {
                event.stopPropagation();
                openItem(selectedItem);
              }}
            >
              {selectedItem.kind === "folder" ? "Open Folder" : "Quick Look"}
            </button>
          </div>
        ) : (
          <div className="finder-column-hint">
            <ImageIcon size={30} strokeWidth={1.25} aria-hidden="true" />
            <p>Select an item to preview</p>
          </div>
        )}
      </div>
    </div>
  );

  const renderGalleryView = () => {
    const galleryItem = selectedItem ?? visibleItems[0] ?? null;
    return (
      <div className="finder-gallery">
        <div className="finder-gallery-stage">
          {galleryItem ? (
            <>
              <div
                className="finder-gallery-art"
                onDoubleClick={(event) => {
                  event.stopPropagation();
                  openItem(galleryItem);
                }}
              >
                <FinderThumb item={galleryItem} variant="large" />
              </div>
              <div className="finder-gallery-meta">
                <h3>{galleryItem.name}</h3>
                <p>
                  {getFinderKindLabel(galleryItem.kind)} · {galleryItem.size}
                </p>
                <p>Modified {formatFinderDate(galleryItem.modified)}</p>
                {galleryItem.tag ? (
                  <span className="finder-preview-tag">
                    <i
                      style={{ backgroundColor: getFinderTag(galleryItem.tag)?.color }}
                      aria-hidden="true"
                    />
                    {getFinderTag(galleryItem.tag)?.label}
                  </span>
                ) : null}
              </div>
            </>
          ) : (
            <div className="finder-column-hint">
              <ImageIcon size={30} strokeWidth={1.25} aria-hidden="true" />
              <p>Nothing to preview</p>
            </div>
          )}
        </div>
        <div className="finder-gallery-strip" role="listbox" aria-label={`${viewTitle} items`}>
          {visibleItems.map((item) => {
            const isActive = galleryItem?.id === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={isActive}
                aria-label={item.name}
                className={`finder-gallery-thumb ${isActive ? "is-selected" : ""}`}
                onClick={(event) => {
                  event.stopPropagation();
                  setSelectedId(item.id);
                  setOpenPopover(null);
                }}
                onDoubleClick={(event) => {
                  event.stopPropagation();
                  openItem(item);
                }}
                onKeyDown={(event) => handleItemKeyDown(event, item)}
              >
                <FinderThumb item={item} variant="mini" />
                <span>{item.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const toolbarNode = (
    <div
      className="finder-toolbar finder-toolbar-portal"
      data-compact={compact ? "true" : "false"}
    >
      <div className="finder-tb-left">
        {compact || sidebarCollapsed ? (
          <button
            type="button"
            className="finder-tb-btn"
            aria-label={showSidebar ? "Hide sidebar" : "Show sidebar"}
            title={showSidebar ? "Hide Sidebar" : "Show Sidebar"}
            onClick={toggleSidebar}
          >
            <PanelLeft size={16} strokeWidth={1.8} aria-hidden="true" />
          </button>
        ) : null}
        <div className="finder-tb-nav">
          <button
            type="button"
            className="finder-tb-btn"
            aria-label="Back"
            title="Back"
            disabled={navigation.index <= 0}
            onClick={goBack}
          >
            <ArrowLeft size={17} strokeWidth={1.9} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="finder-tb-btn"
            aria-label="Forward"
            title="Forward"
            disabled={navigation.index >= navigation.stack.length - 1}
            onClick={goForward}
          >
            <ArrowRight size={17} strokeWidth={1.9} aria-hidden="true" />
          </button>
        </div>
        <h1 className="finder-tb-title" title={viewTitle}>
          {viewTitle}
        </h1>
      </div>

      <div className="finder-tb-right">
        <div className="finder-segmented" role="group" aria-label="View mode">
          {VIEW_MODES.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              className={`finder-seg-btn ${viewMode === id ? "is-active" : ""}`}
              aria-label={label}
              title={label}
              aria-pressed={viewMode === id}
              onClick={() => setViewMode(id)}
            >
              <Icon size={15} strokeWidth={1.9} aria-hidden="true" />
            </button>
          ))}
        </div>

        <span className="finder-tb-divider" aria-hidden="true" />

        <div className="finder-tb-actions">
          <div className="finder-tb-anchor">
            <button
              type="button"
              className="finder-tb-btn"
              aria-label="Share"
              title={selectedItem ? `Share “${selectedItem.name}”` : "Select an item to share"}
              aria-haspopup="dialog"
              aria-expanded={openPopover === "share"}
              disabled={!selectedItem}
              data-finder-popover-trigger
              onClick={() => setOpenPopover((current) => (current === "share" ? null : "share"))}
            >
              <Share size={16} strokeWidth={1.8} aria-hidden="true" />
            </button>
            {openPopover === "share" && selectedItem ? (
              <div
                className="finder-popover finder-share-popover"
                role="dialog"
                aria-label="Share selected item"
                data-finder-popover
              >
                <p className="finder-popover-title">Share “{selectedItem.name}”</p>
                <button
                  type="button"
                  className="finder-popover-item finder-share-row"
                  onClick={() => handleShare("messages")}
                >
                  <span className="finder-share-badge">
                    <StartMenuRouteIcon route="/messages" className="finder-share-art" />
                  </span>
                  <span className="finder-share-text">
                    <strong>Messages</strong>
                    <small>Send a copy in a conversation</small>
                  </span>
                </button>
                <button
                  type="button"
                  className="finder-popover-item finder-share-row"
                  onClick={() => handleShare("link")}
                >
                  <span className="finder-share-badge">
                    <Link2 size={16} strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <span className="finder-share-text">
                    <strong>Copy Link</strong>
                    <small>Copy a link to this item</small>
                  </span>
                </button>
              </div>
            ) : null}
          </div>

          <div className="finder-tb-anchor">
            <button
              type="button"
              className="finder-tb-btn"
              aria-label="Tag"
              title={selectedItem ? "Tag selected item" : "Select an item to tag"}
              aria-haspopup="dialog"
              aria-expanded={openPopover === "tag"}
              disabled={!selectedItem}
              data-finder-popover-trigger
              onClick={() => setOpenPopover((current) => (current === "tag" ? null : "tag"))}
            >
              <Tag size={16} strokeWidth={1.8} aria-hidden="true" />
            </button>
            {openPopover === "tag" ? (
              <div
                className="finder-popover finder-tag-popover"
                role="dialog"
                aria-label="Tag selected item"
                data-finder-popover
              >
                <p className="finder-popover-title">
                  {selectedItem ? "Tags" : "Select an item to tag"}
                </p>
                <div className="finder-tag-list">
                  {FINDER_TAGS.map((tag) => {
                    const active = selectedItem?.tag === tag.id;
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        className="finder-popover-item finder-tag-option"
                        aria-pressed={active}
                        disabled={!selectedItem}
                        onClick={() => applyTag(tag.id)}
                      >
                        <span
                          className="finder-tag-dot"
                          style={{ backgroundColor: tag.color }}
                          aria-hidden="true"
                        />
                        <span className="finder-tag-option-label">{tag.label}</span>
                        <span className="finder-menu-check">
                          {active ? <Check size={15} strokeWidth={2} aria-hidden="true" /> : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>

          <div className="finder-tb-anchor">
            <button
              type="button"
              className="finder-tb-btn"
              aria-label="More"
              title="More"
              aria-haspopup="menu"
              aria-expanded={openPopover === "more"}
              data-finder-popover-trigger
              onClick={() => setOpenPopover((current) => (current === "more" ? null : "more"))}
            >
              <MoreHorizontal size={17} strokeWidth={1.8} aria-hidden="true" />
            </button>
            {openPopover === "more" ? (
              <div
                className="finder-popover finder-more-menu"
                role="menu"
                aria-label="More actions"
                data-finder-popover
              >
                <button
                  type="button"
                  role="menuitem"
                  className="finder-popover-item"
                  onClick={handleCreateFolder}
                >
                  <FolderPlus size={16} strokeWidth={1.8} aria-hidden="true" />
                  <span>New Folder</span>
                </button>
                {selectedItem && selectedItem.folderId === "trash" ? (
                  <button
                    type="button"
                    role="menuitem"
                    className="finder-popover-item"
                    onClick={() => restoreItem(selectedItem)}
                  >
                    <RotateCcw size={16} strokeWidth={1.8} aria-hidden="true" />
                    <span>Put Back</span>
                  </button>
                ) : null}
                {selectedItem && selectedItem.folderId !== "trash" ? (
                  <button
                    type="button"
                    role="menuitem"
                    className="finder-popover-item"
                    onClick={() => trashItem(selectedItem)}
                  >
                    <Trash2 size={16} strokeWidth={1.8} aria-hidden="true" />
                    <span>Move to Trash</span>
                  </button>
                ) : null}
                <div className="finder-menu-sep" role="separator" />
                <p className="finder-menu-label">Sort By</p>
                {SORT_OPTIONS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={sortMode === option.id}
                    className="finder-popover-item"
                    onClick={() => {
                      setSortMode(option.id);
                      setOpenPopover(null);
                    }}
                  >
                    <span className="finder-menu-check">
                      {sortMode === option.id ? (
                        <Check size={15} strokeWidth={2} aria-hidden="true" />
                      ) : null}
                    </span>
                    <span>{option.label}</span>
                  </button>
                ))}
                <div className="finder-menu-sep" role="separator" />
                <button
                  type="button"
                  role="menuitem"
                  className="finder-popover-item"
                  onClick={() => {
                    toggleSidebar();
                    setOpenPopover(null);
                  }}
                >
                  <PanelLeft size={16} strokeWidth={1.8} aria-hidden="true" />
                  <span>{showSidebar ? "Hide Sidebar" : "Show Sidebar"}</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="finder-popover-item"
                  onClick={() => {
                    setOpenPopover(null);
                    if (selectedItem) {
                      showToast(
                        `${selectedItem.name} · ${getFinderKindLabel(selectedItem.kind)} · ${selectedItem.size}`,
                      );
                    } else {
                      showToast(`${visibleItems.length} items · ${viewTitle}`);
                    }
                  }}
                >
                  <Info size={16} strokeWidth={1.8} aria-hidden="true" />
                  <span>Get Info</span>
                </button>
              </div>
            ) : null}
          </div>
        </div>

        <div className={`finder-search ${searchOpen ? "is-open" : ""}`}>
          {searchOpen ? (
            <div className="finder-search-field" data-window-no-drag>
              <Search size={14} strokeWidth={2} aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(event) => {
                  setSearchQuery(event.target.value);
                  setSelectedId(null);
                }}
                placeholder="Search"
                aria-label="Search files"
                autoComplete="off"
                spellCheck={false}
              />
              <button
                type="button"
                className="finder-search-action"
                aria-label={searchQuery ? "Clear search" : "Close search"}
                title={searchQuery ? "Clear Search" : "Close Search"}
                onClick={() => {
                  if (searchQuery) {
                    setSearchQuery("");
                    setSelectedId(null);
                  } else {
                    closeSearch();
                  }
                }}
              >
                <X size={13} strokeWidth={2.2} aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="finder-tb-btn finder-tb-search-btn"
              aria-label="Search"
              title="Search"
              onClick={openSearch}
            >
              <Search size={16} strokeWidth={1.9} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  const mainContent = () => {
    if (visibleItems.length === 0) {
      return <FinderEmptyState target={target} query={query} onClearSearch={closeSearch} />;
    }
    if (viewMode === "list") return renderListView();
    if (viewMode === "columns") return renderColumnsView();
    if (viewMode === "gallery") return renderGalleryView();
    return (
      <div className="finder-grid" role="listbox" aria-label={`${viewTitle} items`}>
        {visibleItems.map(renderItemTile)}
      </div>
    );
  };

  return (
    <div
      ref={rootRef}
      className={`finder-app ${isInsideWindowFrame ? "finder-app--embedded" : "finder-app--standalone"}`}
      tabIndex={-1}
      onKeyDown={handleRootKeyDown}
    >
      {isInsideWindowFrame && titleBarSlotEl ? createPortal(toolbarNode, titleBarSlotEl) : null}
      {!isInsideWindowFrame ? toolbarNode : null}

      <div className="finder-workspace">
        {compact && showSidebar ? (
          <button
            type="button"
            className="finder-sidebar-scrim"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
          />
        ) : null}

        {showSidebar ? (
          <FinderSidebar
            activeTarget={target}
            isSearching={searching}
            isOverlay={compact}
            onSelect={handleSidebarSelect}
          />
        ) : null}

        <main className="finder-main" aria-label={viewTitle} onClick={clearSelection}>
          {mainContent()}
        </main>
      </div>

      {quickLookItem ? (
        <FinderQuickLook item={quickLookItem} onClose={() => setQuickLookId(null)} />
      ) : null}

      {toast ? (
        <div className="finder-toast" role="status" aria-live="polite">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
