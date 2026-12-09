import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Camera,
  Film,
  Folder,
  Heart,
  Image as ImageIcon,
  Images,
  Monitor,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  photosDB,
  type PhotoAlbum,
  type PhotoFolder,
  type PhotoMediaItem,
} from "../services/photosStorage";
import { PhotosLightbox } from "../components/photos/PhotosLightbox";
import { showAppToast } from "../utils/toast";

interface PhotosMetroProps {
  navigate?: (route: string, state?: unknown) => void;
  searchQuery?: string;
  routeState?: unknown;
}

type PhotoPivot = "all" | "favorites" | "albums" | "folders";

export const PhotosMetro: React.FC<PhotosMetroProps> = ({
  navigate = () => {},
  searchQuery = "",
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [items, setItems] = useState<PhotoMediaItem[]>([]);
  const [folders, setFolders] = useState<PhotoFolder[]>([]);
  const [albums, setAlbums] = useState<PhotoAlbum[]>([]);
  const [pivot, setPivot] = useState<PhotoPivot>("all");
  const [activeAlbumId, setActiveAlbumId] = useState<string | null>(null);
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [localSearch, setLocalSearch] = useState<string>(searchQuery);
  const [viewerItem, setViewerItem] = useState<PhotoMediaItem | null>(null);

  const loadLibrary = useCallback(async () => {
    const [loadedItems, loadedFolders, loadedAlbums] = await Promise.all([
      photosDB.getAll(),
      photosDB.getFolders(),
      photosDB.getAlbums(),
    ]);
    setItems(loadedItems);
    setFolders(loadedFolders);
    setAlbums(loadedAlbums);
  }, []);

  useEffect(() => {
    void loadLibrary();
    const unsubscribe = photosDB.subscribe(() => {
      void loadLibrary();
    });
    return () => {
      unsubscribe();
    };
  }, [loadLibrary]);

  useEffect(() => {
    setLocalSearch(searchQuery);
  }, [searchQuery]);

  const normalizedQuery = localSearch.trim().toLowerCase();

  const visibleItems = useMemo(() => {
    return items.filter((item) => {
      if (pivot === "favorites" && !item.isFavorite) return false;
      if (pivot === "albums" && activeAlbumId) {
        if (!item.albumIds?.includes(activeAlbumId)) return false;
      }
      if (pivot === "folders" && activeFolderId) {
        if (item.folderId !== activeFolderId) return false;
      }
      if (normalizedQuery) {
        const matches =
          item.title.toLowerCase().includes(normalizedQuery) ||
          Boolean(item.tags?.some((tag) => tag.toLowerCase().includes(normalizedQuery))) ||
          item.dateLabel.toLowerCase().includes(normalizedQuery);
        if (!matches) return false;
      }
      return true;
    });
  }, [activeAlbumId, activeFolderId, items, normalizedQuery, pivot]);

  const handleImportFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = "";
    if (files.length === 0) return;
    const imported = await photosDB.importFiles(files, {
      folderId: activeFolderId || "folder-pictures",
      albumId: activeAlbumId || null,
    });
    if (imported.length > 0) {
      showAppToast(`Imported ${imported.length} item(s)`, { appName: "Photos (Metro)" });
    }
  };

  const handleToggleFavorite = async (id: string) => {
    await photosDB.toggleFavorite(id);
  };

  const handleDeleteItem = async (id: string) => {
    await photosDB.deleteMany([id]);
    setViewerItem((prev) => (prev?.id === id ? null : prev));
    showAppToast("Removed item from library", { appName: "Photos (Metro)" });
  };

  const handleDownloadItem = (item: PhotoMediaItem) => {
    const anchor = document.createElement("a");
    anchor.href = item.url;
    anchor.download = item.title;
    anchor.click();
  };

  return (
    <div
      data-testid="metro-app-photos"
      className="h-full w-full flex flex-col bg-[#0d1117] text-white select-none overflow-hidden rounded-none"
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*,video/*"
        className="hidden"
        onChange={(e) => void handleImportFiles(e)}
      />

      {/* Top Windows 8 Metro Teal Header */}
      <header className="shrink-0 px-6 md:px-10 pt-5 pb-4 bg-[#008299] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <Images className="w-7 h-7 text-white shrink-0" />
          <h1 className="text-[28px] leading-none font-light tracking-tight text-white">Photos</h1>
          <span className="text-xs uppercase tracking-[0.14em] text-white/85 font-semibold">
            {items.length} items
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-black/25 border border-white/20 rounded-none">
            <Search className="w-4 h-4 text-white/80 ml-3" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search photos..."
              aria-label="Search Metro Photos"
              className="w-40 sm:w-52 px-2.5 py-2 bg-transparent text-xs text-white placeholder:text-white/65 focus:outline-none rounded-none"
            />
            {localSearch && (
              <button
                type="button"
                onClick={() => setLocalSearch("")}
                aria-label="Clear photo search"
                className="p-2 text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-3.5 py-2 bg-black/25 hover:bg-black/40 text-white text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 rounded-none cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import</span>
          </button>

          <button
            type="button"
            onClick={() => navigate("/camera-metro")}
            className="px-3.5 py-2 bg-black/25 hover:bg-black/40 text-white text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 rounded-none cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Camera</span>
          </button>

          <button
            type="button"
            onClick={() => navigate("/photos")}
            className="px-3.5 py-2 bg-black/25 hover:bg-black/40 text-white text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 rounded-none cursor-pointer"
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>Desktop Photos</span>
          </button>
        </div>
      </header>

      {/* Metro Pivots */}
      <div className="shrink-0 px-6 md:px-10 py-3 bg-[#111922] border-b border-white/10 flex flex-wrap items-center gap-2">
        {(
          [
            { id: "all", label: "Collection" },
            { id: "favorites", label: "Favorites" },
            { id: "albums", label: "Albums" },
            { id: "folders", label: "Folders" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setPivot(tab.id);
              if (tab.id !== "albums") setActiveAlbumId(null);
              if (tab.id !== "folders") setActiveFolderId(null);
            }}
            className={`px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider rounded-none cursor-pointer transition-colors ${
              pivot === tab.id
                ? "bg-[#008299] text-white"
                : "bg-white/10 text-white/75 hover:bg-white/15 hover:text-white"
            }`}
          >
            {tab.label}
          </button>
        ))}

        {pivot === "albums" &&
          albums.map((album) => (
            <button
              key={album.id}
              type="button"
              onClick={() => setActiveAlbumId((prev) => (prev === album.id ? null : album.id))}
              className={`px-3 py-1.5 text-xs rounded-none cursor-pointer ${
                activeAlbumId === album.id
                  ? "bg-white text-black font-semibold"
                  : "bg-white/10 text-white/80 hover:bg-white/20"
              }`}
            >
              {album.name}
            </button>
          ))}

        {pivot === "folders" &&
          folders.map((folder) => (
            <button
              key={folder.id}
              type="button"
              onClick={() => setActiveFolderId((prev) => (prev === folder.id ? null : folder.id))}
              className={`px-3 py-1.5 text-xs flex items-center gap-1.5 rounded-none cursor-pointer ${
                activeFolderId === folder.id
                  ? "bg-white text-black font-semibold"
                  : "bg-white/10 text-white/80 hover:bg-white/20"
              }`}
            >
              <Folder className="w-3.5 h-3.5" />
              <span>{folder.name}</span>
            </button>
          ))}
      </div>

      {/* Sharp Metro Photo Mosaic */}
      <div className="flex-1 min-h-0 overflow-y-auto px-6 md:px-10 py-6">
        {visibleItems.length === 0 ? (
          <div className="p-12 bg-[#141b24] border border-white/10 text-center rounded-none">
            <ImageIcon className="w-10 h-10 text-white/40 mx-auto mb-2" />
            <p className="text-sm font-medium text-white">No photos or videos here yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 pb-6">
            {visibleItems.map((item) => (
              <div
                key={item.id}
                onClick={() => setViewerItem(item)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setViewerItem(item);
                  }
                }}
                role="button"
                tabIndex={0}
                className="group relative aspect-square bg-[#161e29] border border-white/10 hover:border-[#008299] overflow-hidden rounded-none cursor-pointer"
              >
                <img
                  src={item.thumbnailUrl || item.url}
                  alt={item.title}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                {item.type === "video" && (
                  <span className="absolute top-2 left-2 px-1.5 py-0.5 bg-black/75 text-white text-[10px] font-bold uppercase flex items-center gap-1 rounded-none">
                    <Film className="w-3 h-3" />
                    Video
                  </span>
                )}
                <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/90 via-black/55 to-transparent flex items-end justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-white truncate">{item.title}</p>
                    <p className="text-[10px] text-white/65 truncate">{item.dateLabel}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleToggleFavorite(item.id);
                      }}
                      aria-label={item.isFavorite ? "Unfavorite photo" : "Favorite photo"}
                      className="p-1 bg-black/50 hover:bg-black/80 text-white rounded-none cursor-pointer"
                    >
                      <Heart
                        className={`w-3.5 h-3.5 ${
                          item.isFavorite ? "fill-[#00b7c3] text-[#00b7c3]" : ""
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleDeleteItem(item.id);
                      }}
                      aria-label={`Delete ${item.title}`}
                      className="p-1 bg-black/50 hover:bg-red-600 text-white rounded-none cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <PhotosLightbox
        item={viewerItem}
        items={visibleItems}
        folders={folders}
        albums={albums}
        autoPlayVideos={true}
        onClose={() => setViewerItem(null)}
        onSelectItem={setViewerItem}
        onToggleFavorite={(id) => void handleToggleFavorite(id)}
        onAddToAlbum={() => undefined}
        onDeleteItem={(id) => void handleDeleteItem(id)}
        onDownloadItem={handleDownloadItem}
      />
    </div>
  );
};
