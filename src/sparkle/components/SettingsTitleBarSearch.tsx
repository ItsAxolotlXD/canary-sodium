import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronRight, Search, X } from "lucide-react";

export interface SettingsSearchEntry {
  id: string;
  title: string;
  sectionLabel: string;
  description?: string;
  keywords?: string;
  onSelect: () => void;
}

interface SettingsTitleBarSearchProps {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  entries?: SettingsSearchEntry[];
  portalTarget?: HTMLDivElement | null;
  onEnterWithoutSelection?: () => void;
  className?: string;
}

export const SettingsTitleBarSearch: React.FC<SettingsTitleBarSearchProps> = ({
  value,
  onChange,
  placeholder = "Find a setting",
  ariaLabel = "Find a setting",
  entries = [],
  portalTarget,
  onEnterWithoutSelection,
  className = "",
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const normalizedQuery = value.trim().toLowerCase();

  const matches = useMemo(() => {
    if (!entries.length) return [];
    if (!normalizedQuery) return [];
    const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
    const scored = entries
      .map((entry) => {
        const titleLower = entry.title.toLowerCase();
        const sectionLower = entry.sectionLabel.toLowerCase();
        const descLower = (entry.description || "").toLowerCase();
        const keywordsLower = (entry.keywords || "").toLowerCase();
        const haystack = `${titleLower} ${sectionLower} ${descLower} ${keywordsLower}`;
        if (!tokens.every((tok) => haystack.includes(tok))) return null;

        let score = 0;
        if (titleLower === normalizedQuery) score += 100;
        else if (titleLower.startsWith(normalizedQuery)) score += 65;
        else if (titleLower.includes(normalizedQuery)) score += 45;
        if (sectionLower.includes(normalizedQuery)) score += 25;
        if (descLower.includes(normalizedQuery)) score += 15;
        if (keywordsLower.includes(normalizedQuery)) score += 10;
        return { entry, score };
      })
      .filter((item): item is { entry: SettingsSearchEntry; score: number } => item !== null)
      .sort((a, b) => b.score - a.score || a.entry.title.localeCompare(b.entry.title));
    return scored.slice(0, 10).map((item) => item.entry);
  }, [entries, normalizedQuery]);

  useEffect(() => {
    setActiveIndex(0);
  }, [normalizedQuery]);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [isOpen]);

  const handlePick = (entry: SettingsSearchEntry) => {
    entry.onSelect();
    setIsOpen(false);
  };

  const showDropdown = isOpen && entries.length > 0 && normalizedQuery.length > 0;

  const searchNode = (
    <div
      ref={containerRef}
      data-window-no-drag="true"
      data-settings-titlebar-search="true"
      className={`relative w-full max-w-[360px] ${className}`}
    >
      <div
        onClick={() => inputRef.current?.focus()}
        className="app-search-box relative h-[30px] px-2.5 rounded-[6px] flex items-center gap-2 bg-black/[0.045] dark:bg-white/[0.075] hover:bg-black/[0.065] dark:hover:bg-white/[0.105] border border-black/[0.08] dark:border-white/[0.1] focus-within:bg-white dark:focus-within:bg-[#23272f] focus-within:border-[#0067b8] dark:focus-within:border-[#4cc2ff] transition-colors cursor-text"
      >
        <Search className="w-3.5 h-3.5 text-[#52525b] dark:text-[#cbd5e1] shrink-0 pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={showDropdown}
          aria-autocomplete="list"
          aria-label={ariaLabel}
          value={value}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setIsOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" && matches.length > 0) {
              e.preventDefault();
              setIsOpen(true);
              setActiveIndex((prev) => (prev + 1) % matches.length);
              return;
            }
            if (e.key === "ArrowUp" && matches.length > 0) {
              e.preventDefault();
              setIsOpen(true);
              setActiveIndex((prev) => (prev - 1 + matches.length) % matches.length);
              return;
            }
            if (e.key === "Enter") {
              if (showDropdown && matches[activeIndex]) {
                e.preventDefault();
                handlePick(matches[activeIndex]);
              } else if (onEnterWithoutSelection) {
                e.preventDefault();
                onEnterWithoutSelection();
              }
              return;
            }
            if (e.key === "Escape") {
              e.stopPropagation();
              if (showDropdown) {
                setIsOpen(false);
              } else if (value) {
                onChange("");
              } else {
                inputRef.current?.blur();
              }
            }
          }}
          placeholder={placeholder}
          className="flex-1 min-w-0 !bg-transparent text-[12.5px] text-[#111827] dark:text-white placeholder:text-[#6b7280] dark:placeholder:text-[#9ca3af] !outline-none !border-none !border-b-0 !shadow-none leading-none py-0"
        />
        {value && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange("");
              setIsOpen(false);
              inputRef.current?.focus();
            }}
            aria-label="Clear settings search"
            className="w-5 h-5 rounded-[4px] flex items-center justify-center hover:bg-black/[0.08] dark:hover:bg-white/[0.12] text-[#52525b] dark:text-[#cbd5e1] cursor-pointer border-none bg-transparent shrink-0"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>

      {showDropdown && (
        <div
          role="listbox"
          aria-label="Settings search suggestions"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-[140] rounded-[8px] border border-black/[0.1] dark:border-white/[0.12] bg-white/95 dark:bg-[#242830]/95 backdrop-blur-2xl shadow-[0_14px_34px_rgba(0,0,0,0.24)] overflow-hidden py-1.5 max-h-[340px] overflow-y-auto"
        >
          {matches.length > 0 ? (
            matches.map((entry, idx) => {
              const isHighlighted = idx === activeIndex;
              return (
                <button
                  key={entry.id}
                  type="button"
                  role="option"
                  aria-selected={isHighlighted}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePick(entry);
                  }}
                  className={`relative w-full px-3 py-2 flex items-center justify-between gap-2.5 text-left transition-colors cursor-pointer border-none ${
                    isHighlighted
                      ? "bg-black/[0.06] dark:bg-white/[0.1] text-[#111827] dark:text-white"
                      : "bg-transparent hover:bg-black/[0.04] dark:hover:bg-white/[0.06] text-[#18181b] dark:text-[#f3f3f3]"
                  }`}
                >
                  {isHighlighted && (
                    <span
                      aria-hidden="true"
                      className="absolute left-1 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-full bg-[#0067b8] dark:bg-[#4cc2ff]"
                    />
                  )}
                  <div className="min-w-0 flex-1 pl-1">
                    <div className="text-[12.5px] font-medium truncate">{entry.title}</div>
                    <div className="text-[11px] text-[#6b7280] dark:text-[#9ca3af] truncate">
                      {entry.sectionLabel}
                      {entry.description ? ` · ${entry.description}` : ""}
                    </div>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 opacity-55 shrink-0" />
                </button>
              );
            })
          ) : (
            <div className="px-3.5 py-3 text-[12px] text-[#6b7280] dark:text-[#9ca3af]">
              No settings matched "{value.trim()}".
            </div>
          )}
        </div>
      )}
    </div>
  );

  if (portalTarget) {
    return createPortal(searchNode, portalTarget);
  }
  return searchNode;
};
