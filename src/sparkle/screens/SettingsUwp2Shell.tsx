import React, { useState } from "react";
import { motion } from "motion/react";
import {
  Accessibility24Regular as Accessibility, Apps24Regular as AppWindow,
  ArrowLeft24Regular as ArrowLeft, ArrowSync24Regular as RefreshCw,
  Bluetooth24Regular as Bluetooth, Clock24Regular as Clock3, Games24Regular as Gamepad2,
  Globe24Regular as Globe2, Home24Regular as Home, Laptop24Regular as Laptop,
  LockClosed24Regular as LockKeyhole, PaintBrush24Regular as Paintbrush,
  Person24Regular as UserRound, PuzzlePiece24Regular as Puzzle, Search24Regular as Search,
} from "@fluentui/react-icons";
import type { UwpCategoryId } from "./SettingsUwp";
import "./settings-uwp2.css";

type Category = { id: UwpCategoryId; label: string; subPages: { id: string; label: string }[] };
type SearchItem = { id: string; label: string; categoryLabel: string; onSelect: () => void };
type Tile = { label: string; description: string; category: UwpCategoryId; subPage: string; icon: React.ElementType };

const tiles: Tile[] = [
  { label: "System", description: "Display, sound, notifications, power", category: "devices", subPage: "display", icon: Laptop },
  { label: "Devices", description: "Bluetooth, printers, mouse", category: "devices", subPage: "bluetooth", icon: Bluetooth },
  { label: "Network & Internet", description: "Wi-Fi, airplane mode, connections", category: "network", subPage: "connections", icon: Globe2 },
  { label: "Personalization", description: "Background, lock screen, colors", category: "personalization", subPage: "background", icon: Paintbrush },
  { label: "Apps", description: "Uninstall, defaults, optional features", category: "search-apps", subPage: "apps", icon: AppWindow },
  { label: "Accounts", description: "Your accounts, sign-in options", category: "accounts", subPage: "your-account", icon: UserRound },
  { label: "Time & Language", description: "Date, time, region, language", category: "time-language", subPage: "date-time", icon: Clock3 },
  { label: "Gaming", description: "Game Mode and captures", category: "search-apps", subPage: "gaming", icon: Gamepad2 },
  { label: "Ease of Access", description: "Display, keyboard, cursor", category: "ease-of-access", subPage: "vision", icon: Accessibility },
  { label: "Privacy", description: "Location, camera, microphone", category: "privacy", subPage: "general", icon: LockKeyhole },
  { label: "Update & Security", description: "Updates, recovery, backup", category: "update-recovery", subPage: "sodium-update", icon: RefreshCw },
  { label: "Add-ons", description: "Customize your Sodium experience", category: "addons", subPage: "presets", icon: Puzzle },
];

interface SettingsUwp2ShellProps {
  activeCategory: UwpCategoryId | null;
  activeSubPage: string;
  reduceMotion: boolean;
  category: Category | null;
  availableCategories: Category[];
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  searchResults: SearchItem[];
  openCategory: (category: UwpCategoryId, subPage?: string) => void;
  setActiveSubPage: (subPage: string) => void;
  goHome: () => void;
  children: React.ReactNode;
}

export function SettingsUwp2Shell({ activeCategory, activeSubPage, reduceMotion, category, availableCategories, searchQuery, setSearchQuery, searchResults, openCategory, setActiveSubPage, goHome, children }: SettingsUwp2ShellProps) {
  const [selectedTile, setSelectedTile] = useState<string | null>(null);
  const visibleTiles = tiles.filter((tile) => availableCategories.some((item) => item.id === tile.category));
  const matchingTile = visibleTiles.find((tile) => tile.label === selectedTile && tile.category === activeCategory)
    ?? visibleTiles.find((tile) => tile.category === activeCategory && tile.subPage === activeSubPage)
    ?? visibleTiles.find((tile) => tile.category === activeCategory);
  const home = () => { setSelectedTile(null); setSearchQuery(""); goHome(); };
  const search = (
    <div className="uwp2-search-wrap">
      <div className="uwp2-search">
        <input aria-label="Find a setting" placeholder="Find a setting" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} />
        <Search fontSize={17} aria-hidden="true" />
      </div>
      {searchQuery.trim() && (
        <div className="uwp2-search-results" role="region" aria-label="Settings search results">
          {searchResults.length ? searchResults.map((item) => (
            <button key={item.id} type="button" onClick={() => { setSelectedTile(null); item.onSelect(); }}>
              <span>{item.label}</span><small>{item.categoryLabel}</small>
            </button>
          )) : <p>No matching settings found.</p>}
        </div>
      )}
    </div>
  );

  return (
    <div className="uwp2" data-settings-uwp2="true">
      {!activeCategory ? (
        <main className="uwp2-home">
          <motion.div className="uwp2-home-inner" initial={reduceMotion ? false : { opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={reduceMotion ? { duration: 0 } : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }}>
            <h1>Windows Settings</h1>
            <div className="uwp2-home-search">{search}</div>
            <div className="uwp2-grid">
              {visibleTiles.map((tile) => {
                const Icon = tile.icon;
                return <button key={tile.label} type="button" className="uwp2-tile" onClick={() => { setSelectedTile(tile.label); openCategory(tile.category, tile.subPage); }}>
                  <Icon fontSize={30} aria-hidden="true" />
                  <span><strong>{tile.label}</strong><small>{tile.description}</small></span>
                </button>;
              })}
            </div>
          </motion.div>
        </main>
      ) : (
        <div className="uwp2-page">
          <aside className="uwp2-sidebar">
            <button className="uwp2-back" type="button" onClick={home} aria-label="Back to Windows Settings"><ArrowLeft fontSize={18} aria-hidden="true" /></button>
            <button className="uwp2-home-link" type="button" onClick={home}><Home fontSize={17} aria-hidden="true" /> Home</button>
            {search}
            <motion.div key={activeCategory} initial={reduceMotion ? false : { opacity: 0, x: 22 }} animate={{ opacity: 1, x: 0 }} transition={reduceMotion ? { duration: 0 } : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }}>
              <h2>{matchingTile?.label ?? category?.label}</h2>
              <nav aria-label="Settings sections">
                {category?.subPages.map((sub) => (
                  <button key={sub.id} type="button" aria-current={activeSubPage === sub.id ? "page" : undefined} onClick={() => setActiveSubPage(sub.id)}>{sub.label}</button>
                ))}
              </nav>
            </motion.div>
          </aside>
          <main className="uwp2-content">
            <motion.div key={`${activeCategory}:${activeSubPage}`} data-settings-uwp-page={`${activeCategory}:${activeSubPage}`} initial={reduceMotion ? false : { opacity: 0, x: 28 }} animate={{ opacity: 1, x: 0 }} transition={reduceMotion ? { duration: 0 } : { duration: 0.24, ease: [0.16, 1, 0.3, 1] }}>
              {children}
            </motion.div>
          </main>
        </div>
      )}
    </div>
  );
}
