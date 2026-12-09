import React, { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  Heart,
  Monitor,
  Plus,
  Radio,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Tv,
  X,
} from "lucide-react";
import type { Channel } from "../types";
import { VideoPlayer } from "../components/VideoPlayer";
import { EpgScheduleWidget } from "../components/EpgScheduleWidget";
import { AddCustomChannelModal } from "../components/AddCustomChannelModal";
import { useFavorites } from "../hooks/useFavorites";
import { showAppToast } from "../utils/toast";

interface WatchMetroProps {
  currentChannel: Channel;
  onSelectChannel: (channel: Channel) => void;
  channels: Channel[];
  onOpenCustomStreamModal: () => void;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  navigate?: (route: string, state?: unknown) => void;
  onUpdateChannel?: (
    channelId: string,
    updates: { name: string; streamUrl: string; logo?: string },
  ) => void;
  onRemoveChannel?: (channelId: string) => void;
  onAddChannel?: (newChannel: Channel) => void;
  routeState?: { appCategory?: string; appSection?: string; sectionNonce?: number } | null;
}

export const WatchMetro: React.FC<WatchMetroProps> = ({
  currentChannel,
  onSelectChannel,
  channels,
  onOpenCustomStreamModal,
  searchQuery = "",
  onSearchChange,
  navigate = () => {},
  onAddChannel,
  routeState,
}) => {
  const { favoriteChannelIds, isChannelFavorite, toggleFavoriteChannel } = useFavorites();
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [localQuery, setLocalQuery] = useState<string>(searchQuery);
  const [isTheaterMode, setIsTheaterMode] = useState<boolean>(false);
  const [isEpgOpen, setIsEpgOpen] = useState<boolean>(false);
  const [isAddCustomOpen, setIsAddCustomOpen] = useState<boolean>(false);
  const [onlyFavorites, setOnlyFavorites] = useState<boolean>(false);

  useEffect(() => {
    setLocalQuery(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    if (routeState?.appCategory) {
      setSelectedCategory(routeState.appCategory);
    }
  }, [routeState?.appCategory, routeState?.sectionNonce]);

  const distinctCategories = useMemo(
    () => Array.from(new Set(channels.map((ch) => ch.category))),
    [channels],
  );

  const normalizedQuery = localQuery.trim().toLowerCase();

  const filteredChannels = useMemo(() => {
    return channels.filter((ch) => {
      if (onlyFavorites && !favoriteChannelIds.includes(ch.id)) return false;
      const matchesCat = selectedCategory === "All" || ch.category === selectedCategory;
      const matchesQuery =
        !normalizedQuery ||
        ch.name.toLowerCase().includes(normalizedQuery) ||
        ch.category.toLowerCase().includes(normalizedQuery) ||
        (ch.channelNumber ? String(ch.channelNumber).includes(normalizedQuery) : false) ||
        Boolean(ch.tags?.some((tag) => tag.toLowerCase().includes(normalizedQuery)));
      return matchesCat && matchesQuery;
    });
  }, [channels, favoriteChannelIds, normalizedQuery, onlyFavorites, selectedCategory]);

  const handleSelectChannel = (channel: Channel) => {
    onSelectChannel(channel);
    showAppToast(`Tuned to ${channel.name}`, { appName: "Watch (Metro)" });
  };

  const handleNextChannel = () => {
    if (channels.length === 0) return;
    const idx = channels.findIndex((c) => c.id === currentChannel.id);
    const nextIdx = idx === -1 ? 0 : (idx + 1) % channels.length;
    handleSelectChannel(channels[nextIdx]);
  };

  const handlePrevChannel = () => {
    if (channels.length === 0) return;
    const idx = channels.findIndex((c) => c.id === currentChannel.id);
    const prevIdx = idx <= 0 ? channels.length - 1 : idx - 1;
    handleSelectChannel(channels[prevIdx]);
  };

  const handleRandomChannel = () => {
    const pool = channels.filter((c) => c.id !== currentChannel.id);
    if (pool.length === 0) return;
    const randomCh = pool[Math.floor(Math.random() * pool.length)];
    handleSelectChannel(randomCh);
  };

  const handleQueryUpdate = (nextValue: string) => {
    setLocalQuery(nextValue);
    onSearchChange?.(nextValue);
  };

  const handleAddCustomChannel = (newChannel: Channel) => {
    onAddChannel?.(newChannel);
    setSelectedCategory(newChannel.category);
    onSelectChannel(newChannel);
    showAppToast(`Added custom channel "${newChannel.name}"`, { appName: "Watch (Metro)" });
  };

  return (
    <div
      data-testid="metro-app-watch"
      className="h-full w-full flex flex-col bg-[#0b0e14] text-white select-none overflow-hidden rounded-none"
    >
      {/* Top Windows 8 Metro Title & Panorama Header */}
      <header className="shrink-0 px-6 md:px-10 pt-5 pb-4 bg-[#111622] border-b border-white/10 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-10 h-10 bg-[#d24726] flex items-center justify-center shrink-0 rounded-none">
            <Tv className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="text-[28px] leading-none font-light tracking-tight text-white">Watch</h1>
            <p className="text-xs uppercase tracking-[0.14em] text-[#f97316] font-semibold mt-1 truncate">
              Now Playing: {currentChannel.name}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex items-center bg-[#1b2232] border border-white/15 rounded-none">
            <Search className="w-4 h-4 text-white/60 ml-3 shrink-0" />
            <input
              type="text"
              value={localQuery}
              onChange={(e) => handleQueryUpdate(e.target.value)}
              placeholder="Search channels..."
              aria-label="Search Metro Watch channels"
              className="w-44 sm:w-56 px-2.5 py-2 bg-transparent text-xs text-white placeholder:text-white/45 focus:outline-none rounded-none"
            />
            {localQuery && (
              <button
                type="button"
                onClick={() => handleQueryUpdate("")}
                aria-label="Clear channel search"
                className="p-2 text-white/60 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsEpgOpen((prev) => !prev)}
            className={`px-3.5 py-2 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 rounded-none border transition-colors cursor-pointer ${
              isEpgOpen
                ? "bg-[#d24726] border-[#d24726] text-white"
                : "bg-[#1b2232] border-white/15 text-white/85 hover:bg-[#252f44]"
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Schedule</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAddCustomOpen(true)}
            className="px-3.5 py-2 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 bg-[#d24726] hover:bg-[#e05635] text-white rounded-none border-0 cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Channel</span>
          </button>

          <button
            type="button"
            onClick={() => navigate("/live-tv")}
            className="px-3.5 py-2 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white rounded-none border border-white/15 cursor-pointer transition-colors"
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>Desktop View</span>
          </button>
        </div>
      </header>

      {/* Main Panorama Content */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <div className="flex-1 min-w-0 overflow-y-auto px-6 md:px-10 py-6 space-y-6">
          {/* Player Hero Strip */}
          <div className="bg-black border border-white/10 rounded-none overflow-hidden">
            <VideoPlayer
              channel={currentChannel}
              onOpenCustomStreamModal={onOpenCustomStreamModal}
              isTheaterMode={isTheaterMode}
              onToggleTheaterMode={() => setIsTheaterMode((prev) => !prev)}
              onNextChannel={handleNextChannel}
              onPrevChannel={handlePrevChannel}
              onRandomChannel={handleRandomChannel}
              onOpenEpg={() => setIsEpgOpen((prev) => !prev)}
            />
          </div>

          {/* Metro Category Pivot Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setOnlyFavorites(false);
                  setSelectedCategory("All");
                }}
                className={`px-3.5 py-1.5 text-xs uppercase tracking-wider font-semibold rounded-none cursor-pointer transition-colors ${
                  !onlyFavorites && selectedCategory === "All"
                    ? "bg-[#d24726] text-white"
                    : "bg-white/10 text-white/75 hover:bg-white/15 hover:text-white"
                }`}
              >
                All ({channels.length})
              </button>

              <button
                type="button"
                onClick={() => setOnlyFavorites((prev) => !prev)}
                className={`px-3.5 py-1.5 text-xs uppercase tracking-wider font-semibold rounded-none flex items-center gap-1.5 cursor-pointer transition-colors ${
                  onlyFavorites
                    ? "bg-[#ac193d] text-white"
                    : "bg-white/10 text-white/75 hover:bg-white/15 hover:text-white"
                }`}
              >
                <Heart className="w-3.5 h-3.5" />
                <span>Favorites ({favoriteChannelIds.length})</span>
              </button>

              {distinctCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setOnlyFavorites(false);
                    setSelectedCategory(cat);
                  }}
                  className={`px-3.5 py-1.5 text-xs uppercase tracking-wider font-semibold rounded-none cursor-pointer transition-colors ${
                    !onlyFavorites && selectedCategory === cat
                      ? "bg-[#d24726] text-white"
                      : "bg-white/10 text-white/75 hover:bg-white/15 hover:text-white"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrevChannel}
                aria-label="Previous channel"
                className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-none cursor-pointer"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleRandomChannel}
                aria-label="Random channel"
                className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-none cursor-pointer"
              >
                <Shuffle className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNextChannel}
                aria-label="Next channel"
                className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-none cursor-pointer"
              >
                <SkipForward className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenCustomStreamModal}
                aria-label="Custom stream URL"
                title="Custom stream URL"
                className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-none cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Sharp Metro Live Channel Tiles */}
          {filteredChannels.length === 0 ? (
            <div className="p-10 bg-[#141a26] border border-white/10 text-center rounded-none">
              <Radio className="w-8 h-8 text-white/40 mx-auto mb-2" />
              <p className="text-sm font-medium text-white">No matching channels</p>
              <p className="text-xs text-white/60 mt-1">
                Try another category or clear your search filter.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 pb-6">
              {filteredChannels.map((ch) => {
                const isActive = ch.id === currentChannel.id;
                const isFav = isChannelFavorite(ch.id);
                return (
                  <div
                    key={ch.id}
                    className={`group relative flex flex-col justify-between p-3.5 min-h-[126px] rounded-none border transition-all cursor-pointer ${
                      isActive
                        ? "bg-[#d24726] border-white text-white"
                        : "bg-[#161c29] border-white/10 text-white hover:bg-[#1e2638] hover:border-white/30"
                    }`}
                    onClick={() => handleSelectChannel(ch)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleSelectChannel(ch);
                      }
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="w-12 h-8 bg-white/95 p-1 flex items-center justify-center rounded-none shrink-0">
                        <img
                          src={ch.logo}
                          alt={ch.name}
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavoriteChannel(ch.id);
                        }}
                        aria-label={
                          isFav ? `Remove ${ch.name} from favorites` : `Favorite ${ch.name}`
                        }
                        className="p-1 text-white/75 hover:text-white cursor-pointer"
                      >
                        <Heart className={`w-4 h-4 ${isFav ? "fill-current text-white" : ""}`} />
                      </button>
                    </div>

                    <div className="mt-3">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-sm font-semibold truncate">{ch.name}</span>
                        {ch.isLive && (
                          <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 bg-black/30 rounded-none shrink-0">
                            Live
                          </span>
                        )}
                      </div>
                      <p
                        className={`text-[11px] truncate mt-0.5 ${
                          isActive ? "text-white/90" : "text-white/60"
                        }`}
                      >
                        {ch.currentProgram?.title || ch.category}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Docked EPG Schedule Sidebar */}
        {isEpgOpen && (
          <aside className="w-80 xl:w-96 shrink-0 border-l border-white/15 bg-[#121722] h-full overflow-hidden">
            <EpgScheduleWidget
              currentChannel={currentChannel}
              isSidebarMode={true}
              onClose={() => setIsEpgOpen(false)}
              className="h-full"
            />
          </aside>
        )}
      </div>

      <AddCustomChannelModal
        isOpen={isAddCustomOpen}
        existingCategories={distinctCategories}
        initialCategory={selectedCategory !== "All" ? selectedCategory : undefined}
        onAdd={handleAddCustomChannel}
        onClose={() => setIsAddCustomOpen(false)}
      />
    </div>
  );
};
