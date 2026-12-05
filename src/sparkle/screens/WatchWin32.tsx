import React, { useMemo, useState } from "react";
import { Channel } from "../types";
import { VideoPlayer } from "../components/VideoPlayer";
import { EpgScheduleWidget } from "../components/EpgScheduleWidget";
import { Win32Button } from "../components/Win32Primitives";
import { SODIUM_BUILD } from "../constants/buildInfo";
import { showAppToast } from "../utils/toast";

interface WatchWin32Props {
  currentChannel: Channel;
  onSelectChannel: (channel: Channel) => void;
  channels: Channel[];
  onOpenCustomStreamModal: () => void;
  navigate?: (route: string, state?: unknown) => void;
}

export const WatchWin32: React.FC<WatchWin32Props> = ({
  currentChannel,
  onSelectChannel,
  channels,
  onOpenCustomStreamModal,
  navigate,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [showEpg, setShowEpg] = useState(false);

  const distinctCategories = useMemo(
    () => Array.from(new Set(channels.map((c) => c.category))),
    [channels],
  );

  const filteredChannels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return channels.filter((c) => {
      const catOk = selectedCategory === "All" || c.category === selectedCategory;
      const searchOk =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        (c.channelNumber ? String(c.channelNumber).includes(q) : false);
      return catOk && searchOk;
    });
  }, [channels, selectedCategory, searchQuery]);

  const handleSelectChannel = (ch: Channel) => {
    onSelectChannel(ch);
    showAppToast(`Tuned to ${ch.name}`, { appName: "Watch (Win32)" });
  };

  const handleNext = () => {
    if (channels.length === 0) return;
    const idx = channels.findIndex((c) => c.id === currentChannel.id);
    handleSelectChannel(channels[(idx + 1) % channels.length]);
  };

  const handlePrev = () => {
    if (channels.length === 0) return;
    const idx = channels.findIndex((c) => c.id === currentChannel.id);
    handleSelectChannel(channels[(idx - 1 + channels.length) % channels.length]);
  };

  const handleRandom = () => {
    const pool = channels.filter((c) => c.id !== currentChannel.id);
    if (pool.length > 0) {
      handleSelectChannel(pool[Math.floor(Math.random() * pool.length)]);
    }
  };

  return (
    <div
      id="watch-win32-app"
      style={{ background: "#f0f0f0", color: "#111111" }}
      className="win32-classic-surface w-full h-full flex flex-col select-none overflow-hidden text-[12px]"
    >
      {/* Classic Win32 Media Toolbar */}
      <div
        style={{ background: "#ffffff", borderBottom: "1px solid #d4d4d4" }}
        className="px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 shrink-0"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <Win32Button onClick={handlePrev}>Prev</Win32Button>
          <Win32Button onClick={handleNext}>Next</Win32Button>
          <Win32Button onClick={handleRandom}>Shuffle</Win32Button>
          <Win32Button onClick={() => setShowEpg((v) => !v)}>
            {showEpg ? "Hide Guide" : "Show Guide"}
          </Win32Button>
          <Win32Button onClick={onOpenCustomStreamModal}>Add Stream...</Win32Button>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Channel category"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="h-[24px] px-1.5 bg-white border border-[#ababab] text-[11.5px] text-[#111111]"
          >
            <option value="All">All Categories ({channels.length})</option>
            {distinctCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Find channel..."
            aria-label="Search Watch Win32 channels"
            className="h-[24px] w-[140px] sm:w-[175px] px-2 bg-white border border-[#ababab] text-[11.5px] focus:outline-none focus:border-[#0078d7]"
          />
          {navigate && (
            <Win32Button primary onClick={() => navigate("/live-tv")}>
              WinUI Watch ↗
            </Win32Button>
          )}
        </div>
      </div>

      {/* Main Sunken Split: Left Channel ListView + Right Video Stage */}
      <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
        {/* Left ListView */}
        <aside className="w-full md:w-[255px] h-[170px] md:h-auto shrink-0 bg-white border-b md:border-b-0 md:border-r border-[#c8c8c8] flex flex-col">
          <div className="px-2.5 py-1 bg-[#f5f6f7] border-b border-[#dcdcdc] flex items-center justify-between text-[11px] font-semibold text-[#333333]">
            <span>Channel Playlist</span>
            <span className="font-normal text-[#555555]">{filteredChannels.length}</span>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-[#eeeeee]">
            {filteredChannels.map((ch) => {
              const selected = ch.id === currentChannel.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => handleSelectChannel(ch)}
                  style={{
                    background: selected ? "#cce8ff" : "transparent",
                    borderLeft: selected ? "3px solid #0066cc" : "3px solid transparent",
                  }}
                  className="w-full px-2.5 py-1.5 text-left flex items-center gap-2 hover:bg-[#e5f3ff]"
                >
                  {ch.logo ? (
                    <img
                      src={ch.logo}
                      alt=""
                      className="w-5 h-5 object-contain shrink-0 bg-white border border-[#e0e0e0] p-0.5"
                    />
                  ) : (
                    <span className="w-5 h-5 shrink-0 bg-[#f0f0f0] border border-[#cccccc] text-[9px] flex items-center justify-center">
                      TV
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-[11.5px] font-medium truncate text-[#111111]">
                      {ch.name}
                    </div>
                    <div className="text-[10.5px] text-[#555555] truncate">
                      {ch.category}
                      {ch.channelNumber ? ` · Ch ${ch.channelNumber}` : ""}
                    </div>
                  </div>
                </button>
              );
            })}
            {filteredChannels.length === 0 && (
              <div className="p-4 text-center text-[11.5px] text-[#666666]">
                No channels matched &ldquo;{searchQuery}&rdquo;.
              </div>
            )}
          </div>
        </aside>

        {/* Right Video Viewport */}
        <div className="flex-1 min-w-0 min-h-0 flex flex-col bg-[#f0f0f0] overflow-y-auto p-3 gap-3">
          <div className="bg-black border border-[#707070] overflow-hidden shrink-0">
            <VideoPlayer
              channel={currentChannel}
              onOpenCustomStreamModal={onOpenCustomStreamModal}
              isTheaterMode={false}
              onToggleTheaterMode={() => {}}
              onNextChannel={handleNext}
              onPrevChannel={handlePrev}
              onRandomChannel={handleRandom}
              onOpenEpg={() => setShowEpg((v) => !v)}
            />
          </div>

          <div className="bg-white border border-[#cfcfcf] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
            <div className="min-w-0">
              <span className="font-semibold text-[#003399]">Now Playing: </span>
              <span>{currentChannel.name}</span>
              <span className="text-[#555555]"> ({currentChannel.category})</span>
            </div>
            <span className="font-mono text-[10.5px] text-[#555555]">
              Win32 Media Tuner · Build {SODIUM_BUILD}
            </span>
          </div>

          {showEpg && (
            <div className="bg-white border border-[#cfcfcf] p-2">
              <EpgScheduleWidget channel={currentChannel} />
            </div>
          )}
        </div>
      </div>

      {/* Classic Win32 Status Bar */}
      <div
        style={{ background: "#f0f0f0", borderTop: "1px solid #d4d4d4" }}
        className="h-[22px] px-3 flex items-center justify-between text-[11px] text-[#333333] shrink-0"
      >
        <span>Ready · {currentChannel.name}</span>
        <span className="font-mono">Watch Win32 · Build {SODIUM_BUILD}</span>
      </div>
    </div>
  );
};
