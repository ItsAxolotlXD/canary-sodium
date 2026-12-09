import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  Download,
  ExternalLink,
  Monitor,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import type { StartAppDef } from "../data/startApps";
import { START_APP_ICONS } from "../components/StartAppIcons";
import { getMetroTileColor } from "../components/MetroFlipLaunchOverlay";
import { useSettings } from "../hooks/useSettings";
import {
  getOsAppCatalog,
  installApp,
  isAppUninstalled,
  isAppUninstallable,
  uninstallApp,
  useUninstalledAppIds,
} from "../services/appInstallStore";
import { getMetadataForApp, type StoreAppMetadata, type StoreCategory } from "./SodiumStore";
import { showAppToast } from "../utils/toast";

interface StoreMetroProps {
  navigate: (path: string, state?: unknown) => void;
  routeState?: unknown;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
}

type StorePivot = "featured" | StoreCategory | "installed";

const STORE_PIVOTS: Array<{ id: StorePivot; label: string }> = [
  { id: "featured", label: "Featured" },
  { id: "Games", label: "Games" },
  { id: "Essentials", label: "Essentials" },
  { id: "Productivity", label: "Productivity" },
  { id: "Entertainment", label: "Entertainment" },
  { id: "installed", label: "Installed" },
];

export const StoreMetro: React.FC<StoreMetroProps> = ({
  navigate,
  routeState,
  searchQuery = "",
  onSearchChange,
}) => {
  const { settings } = useSettings();
  const uninstalledAppIds = useUninstalledAppIds();
  const timersRef = useRef<number[]>([]);

  const initialAppId =
    routeState && typeof routeState === "object" && "appId" in routeState
      ? String((routeState as { appId?: unknown }).appId || "") || null
      : null;

  const [activePivot, setActivePivot] = useState<StorePivot>("featured");
  const [localSearch, setLocalSearch] = useState<string>(searchQuery);
  const [selectedAppId, setSelectedAppId] = useState<string | null>(initialAppId);
  const [installProgress, setInstallProgress] = useState<Record<string, number>>({});

  useEffect(() => {
    setLocalSearch(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearInterval(id));
      timersRef.current = [];
    };
  }, []);

  const catalog = useMemo(() => {
    return getOsAppCatalog({ includeDevOnly: Boolean(settings.developerMode) })
      .filter((app) => app.id !== "app-channels" && app.id !== "app-favorites")
      .map((app) => ({ app, meta: getMetadataForApp(app) }));
  }, [settings.developerMode]);

  const query = localSearch.trim().toLowerCase();

  const filteredItems = useMemo(() => {
    return catalog.filter(({ app, meta }) => {
      if (query) {
        const matchesQuery =
          app.label.toLowerCase().includes(query) ||
          meta.tagline.toLowerCase().includes(query) ||
          meta.publisher.toLowerCase().includes(query) ||
          meta.category.toLowerCase().includes(query);
        if (!matchesQuery) return false;
      }
      if (activePivot === "featured") return true;
      if (activePivot === "installed") return !isAppUninstalled(app.id, uninstalledAppIds);
      return meta.category === activePivot;
    });
  }, [activePivot, catalog, query, uninstalledAppIds]);

  const selectedEntry = useMemo(
    () => catalog.find((item) => item.app.id === selectedAppId) ?? null,
    [catalog, selectedAppId],
  );

  const handleSearchInput = (nextValue: string) => {
    setLocalSearch(nextValue);
    onSearchChange?.(nextValue);
  };

  const handleInstall = (app: StartAppDef) => {
    if (!isAppUninstalled(app.id, uninstalledAppIds) || installProgress[app.id] !== undefined) {
      return;
    }
    setInstallProgress((prev) => ({ ...prev, [app.id]: 20 }));
    let pct = 20;
    const id = window.setInterval(() => {
      pct = Math.min(100, pct + 40);
      setInstallProgress((prev) => ({ ...prev, [app.id]: pct }));
      if (pct >= 100) {
        window.clearInterval(id);
        installApp(app.id);
        setInstallProgress((prev) => {
          const next = { ...prev };
          delete next[app.id];
          return next;
        });
        showAppToast(`${app.label} is installed`, { appName: "Store (Metro)" });
      }
    }, 120);
    timersRef.current.push(id);
  };

  const handleUninstall = (app: StartAppDef) => {
    if (!isAppUninstallable(app)) {
      showAppToast(`${app.label} is a required system app`, { appName: "Store (Metro)" });
      return;
    }
    uninstallApp(app.id);
    showAppToast(`Uninstalled ${app.label}`, { appName: "Store (Metro)" });
  };

  const renderTileCard = (item: { app: StartAppDef; meta: StoreAppMetadata }) => {
    const { app, meta } = item;
    const installed = !isAppUninstalled(app.id, uninstalledAppIds);
    const pct = installProgress[app.id];
    const tileBg = getMetroTileColor(app.id);

    return (
      <div
        key={app.id}
        onClick={() => setSelectedAppId(app.id)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setSelectedAppId(app.id);
          }
        }}
        role="button"
        tabIndex={0}
        className="group bg-[#161e1a] hover:bg-[#1e2a24] border border-white/10 hover:border-white/30 p-4 flex flex-col justify-between gap-4 rounded-none cursor-pointer transition-colors"
      >
        <div className="flex items-start gap-3.5">
          <div
            style={{ backgroundColor: tileBg }}
            className="w-14 h-14 flex items-center justify-center shrink-0 rounded-none overflow-hidden"
          >
            {START_APP_ICONS[app.id] || <ShoppingBag className="w-7 h-7 text-white" />}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-semibold text-white truncate">{app.label}</h3>
            <p className="text-xs text-white/65 truncate">{meta.publisher}</p>
            <p className="text-xs text-white/80 mt-1 line-clamp-2">{meta.tagline}</p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
          <span className="text-[11px] uppercase tracking-wider text-white/60">
            {meta.category} • {meta.sizeLabel}
          </span>
          {pct !== undefined ? (
            <span className="px-2.5 py-1 bg-[#008a00] text-white text-[11px] font-semibold uppercase rounded-none">
              {pct}%
            </span>
          ) : installed ? (
            <span className="px-2.5 py-1 bg-white/15 text-emerald-300 text-[11px] font-semibold uppercase flex items-center gap-1 rounded-none">
              <Check className="w-3 h-3" />
              Installed
            </span>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleInstall(app);
              }}
              className="px-3 py-1 bg-[#008a00] hover:bg-[#00a600] text-white text-[11px] font-semibold uppercase tracking-wider rounded-none cursor-pointer"
            >
              Get
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      data-testid="metro-app-store"
      className="h-full w-full flex flex-col bg-[#0e1411] text-white select-none overflow-hidden rounded-none"
    >
      {/* Top Emerald Metro Header */}
      <header className="shrink-0 px-6 md:px-10 pt-5 pb-4 bg-[#008a00] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          {selectedEntry && (
            <button
              type="button"
              onClick={() => setSelectedAppId(null)}
              aria-label="Back to Store catalog"
              className="w-9 h-9 bg-black/25 hover:bg-black/40 flex items-center justify-center rounded-none cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5 text-white" />
            </button>
          )}
          <ShoppingBag className="w-7 h-7 text-white shrink-0" />
          <h1 className="text-[28px] leading-none font-light tracking-tight text-white">
            {selectedEntry ? selectedEntry.app.label : "Store"}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-black/25 border border-white/20 rounded-none">
            <Search className="w-4 h-4 text-white/80 ml-3" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => handleSearchInput(e.target.value)}
              placeholder="Search Store apps..."
              aria-label="Search Metro Store apps"
              className="w-44 sm:w-60 px-2.5 py-2 bg-transparent text-xs text-white placeholder:text-white/65 focus:outline-none rounded-none"
            />
            {localSearch && (
              <button
                type="button"
                onClick={() => handleSearchInput("")}
                aria-label="Clear store search"
                className="p-2 text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => navigate("/store")}
            className="px-3.5 py-2 bg-black/25 hover:bg-black/40 text-white text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 rounded-none cursor-pointer"
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>Desktop Store</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      {selectedEntry ? (
        <div className="flex-1 min-h-0 overflow-y-auto px-6 md:px-10 py-8">
          <div className="max-w-4xl bg-[#161e1a] border border-white/15 p-6 md:p-8 rounded-none space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-6">
              <div className="flex items-start gap-5">
                <div
                  style={{ backgroundColor: getMetroTileColor(selectedEntry.app.id) }}
                  className="w-24 h-24 flex items-center justify-center shrink-0 rounded-none"
                >
                  {START_APP_ICONS[selectedEntry.app.id] || (
                    <ShoppingBag className="w-10 h-10 text-white" />
                  )}
                </div>
                <div>
                  <h2 className="text-3xl font-light text-white">{selectedEntry.app.label}</h2>
                  <p className="text-sm text-emerald-300 mt-1">
                    {selectedEntry.meta.publisher} • {selectedEntry.meta.category}
                  </p>
                  <p className="text-sm text-white/80 mt-2">{selectedEntry.meta.tagline}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!isAppUninstalled(selectedEntry.app.id, uninstalledAppIds) ? (
                  <>
                    <button
                      type="button"
                      onClick={() => navigate(selectedEntry.app.route)}
                      className="px-5 py-2.5 bg-[#008a00] hover:bg-[#00a600] text-white text-xs font-bold uppercase tracking-wider flex items-center gap-2 rounded-none cursor-pointer"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>Open</span>
                    </button>
                    {isAppUninstallable(selectedEntry.app) && (
                      <button
                        type="button"
                        onClick={() => handleUninstall(selectedEntry.app)}
                        className="px-4 py-2.5 bg-white/10 hover:bg-red-600 text-white text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 rounded-none cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Uninstall</span>
                      </button>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleInstall(selectedEntry.app)}
                    className="px-6 py-2.5 bg-[#008a00] hover:bg-[#00a600] text-white text-xs font-bold uppercase tracking-wider flex items-center gap-2 rounded-none cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>
                      {installProgress[selectedEntry.app.id] !== undefined
                        ? `Installing ${installProgress[selectedEntry.app.id]}%`
                        : "Install"}
                    </span>
                  </button>
                )}
              </div>
            </div>

            <div className="border-t border-white/10 pt-5 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-widest text-white/60">
                Description
              </h3>
              <p className="text-sm leading-relaxed text-white/85">
                {selectedEntry.meta.description}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              {selectedEntry.meta.highlights.map((highlight) => (
                <div
                  key={highlight}
                  className="p-3.5 bg-black/25 border border-white/10 text-xs text-white/85 rounded-none"
                >
                  {highlight}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {/* Pivot Tabs */}
          <div className="shrink-0 px-6 md:px-10 py-3 bg-[#121a16] border-b border-white/10 flex flex-wrap items-center gap-2">
            {STORE_PIVOTS.map((pivot) => (
              <button
                key={pivot.id}
                type="button"
                onClick={() => setActivePivot(pivot.id)}
                className={`px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider rounded-none cursor-pointer transition-colors ${
                  activePivot === pivot.id
                    ? "bg-[#008a00] text-white"
                    : "bg-white/10 text-white/75 hover:bg-white/15 hover:text-white"
                }`}
              >
                {pivot.label}
              </button>
            ))}
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto px-6 md:px-10 py-6">
            {filteredItems.length === 0 ? (
              <div className="p-10 bg-[#161e1a] border border-white/10 text-center rounded-none">
                <p className="text-sm font-medium text-white">No matching apps in this section.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 pb-6">
                {filteredItems.map(renderTileCard)}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
