import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  Check,
  Copy,
  Eraser,
  MoreHorizontal,
  MousePointer,
  Scan,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { Fluent3DTextDetectorIcon } from "./Fluent3DIcons";
import { contextMenuMotionProps, flyoutPanelClassName, flyoutPanelStyle } from "./FlyoutDropdown";
import { showAppToast } from "../utils/toast";

interface TextDetectorOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ScreenTextToken {
  id: string;
  text: string;
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

interface SelectionRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "SVG"]);

function isElementVisible(el: HTMLElement): boolean {
  if (!el.isConnected) return false;
  if (el.closest("[data-text-detector-ignore='true']")) return false;
  if (el.closest("[inert]")) return false;

  let cur: HTMLElement | null = el;
  while (cur && cur !== document.body) {
    const style = window.getComputedStyle(cur);
    if (
      style.display === "none" ||
      style.visibility === "hidden" ||
      style.visibility === "collapse" ||
      parseFloat(style.opacity || "1") <= 0.05
    ) {
      return false;
    }
    cur = cur.parentElement;
  }
  return true;
}

function getClippedRectForElement(el: HTMLElement, rawRect: DOMRect): SelectionRect | null {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let left = Math.max(0, rawRect.left);
  let top = Math.max(0, rawRect.top);
  let right = Math.min(vw, rawRect.right);
  let bottom = Math.min(vh, rawRect.bottom);

  let cur: HTMLElement | null = el.parentElement;
  while (cur && cur !== document.body && cur !== document.documentElement) {
    const style = window.getComputedStyle(cur);
    const overflowX = style.overflowX;
    const overflowY = style.overflowY;
    if (
      overflowX === "hidden" ||
      overflowX === "clip" ||
      overflowX === "auto" ||
      overflowX === "scroll" ||
      overflowY === "hidden" ||
      overflowY === "clip" ||
      overflowY === "auto" ||
      overflowY === "scroll"
    ) {
      const parentRect = cur.getBoundingClientRect();
      left = Math.max(left, parentRect.left);
      top = Math.max(top, parentRect.top);
      right = Math.min(right, parentRect.right);
      bottom = Math.min(bottom, parentRect.bottom);
    }
    cur = cur.parentElement;
  }

  const width = right - left;
  const height = bottom - top;
  if (width < 2 || height < 2) return null;
  return { left, top, right, bottom, width, height };
}

function isOccludedByHigherLayer(el: HTMLElement, rect: SelectionRect): boolean {
  const cx = Math.min(window.innerWidth - 1, Math.max(0, (rect.left + rect.right) / 2));
  const cy = Math.min(window.innerHeight - 1, Math.max(0, (rect.top + rect.bottom) / 2));
  const stack = document.elementsFromPoint(cx, cy);
  for (const node of stack) {
    if (!(node instanceof HTMLElement)) continue;
    if (node.closest("[data-text-detector-ignore='true']")) continue;
    const style = window.getComputedStyle(node);
    if (style.pointerEvents === "none") continue;
    if (node === el || el.contains(node) || node.contains(el)) {
      return false;
    }
    const elWin = el.closest("[data-window-id]");
    const topWin = node.closest("[data-window-id]");
    if (topWin && topWin !== elWin) {
      return true;
    }
    if (
      node.closest(
        "#windows-start-menu, #windows-taskbar-search-flyout, #windows-widgets-board, #windows-direct-command-flyout, #windows-taskbar, [data-windows-context-menu='true']",
      )
    ) {
      return true;
    }
    return false;
  }
  return false;
}

function scanVisibleScreenTokens(): ScreenTextToken[] {
  if (typeof document === "undefined") return [];
  const tokens: ScreenTextToken[] = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let tokenIdx = 0;

  let currentNode = walker.nextNode();
  while (currentNode) {
    const textNode = currentNode as Text;
    const rawText = textNode.nodeValue || "";
    const parentEl = textNode.parentElement;

    if (
      parentEl &&
      !SKIP_TAGS.has(parentEl.tagName) &&
      rawText.trim().length > 0 &&
      isElementVisible(parentEl)
    ) {
      range.selectNodeContents(textNode);
      const nodeRect = range.getBoundingClientRect();
      const clippedNodeRect = getClippedRectForElement(parentEl, nodeRect);

      if (clippedNodeRect && !isOccludedByHigherLayer(parentEl, clippedNodeRect)) {
        const wordRegex = /\S+/g;
        let match: RegExpExecArray | null;
        while ((match = wordRegex.exec(rawText)) !== null) {
          const word = match[0];
          const start = match.index;
          const end = start + word.length;
          try {
            range.setStart(textNode, start);
            range.setEnd(textNode, end);
            const rects = range.getClientRects();
            for (let i = 0; i < rects.length; i++) {
              const r = rects[i];
              if (!r || r.width < 1.5 || r.height < 1.5) continue;
              const clipped = getClippedRectForElement(parentEl, r);
              if (!clipped) continue;
              tokens.push({
                id: `td-tok-${tokenIdx++}`,
                text: word,
                ...clipped,
              });
            }
          } catch {
            // Ignore transient DOM mutation range errors
          }
        }
      }
    }

    currentNode = walker.nextNode();
  }

  // Also capture visible text inputs/textareas with user-entered values
  const inputs = document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
    "input[type='text'], input[type='search'], input:not([type]), textarea",
  );
  inputs.forEach((input) => {
    const val = input.value.trim();
    if (!val || !isElementVisible(input)) return;
    const clipped = getClippedRectForElement(input, input.getBoundingClientRect());
    if (!clipped || isOccludedByHigherLayer(input, clipped)) return;
    tokens.push({
      id: `td-tok-${tokenIdx++}`,
      text: val,
      ...clipped,
    });
  });

  return tokens;
}

function rectsIntersect(a: SelectionRect, b: SelectionRect): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function formatTokensToReadableText(tokens: ScreenTextToken[]): string {
  if (tokens.length === 0) return "";
  const sorted = [...tokens].sort((a, b) => {
    const avgH = Math.max(8, Math.min(a.height, b.height));
    const midA = (a.top + a.bottom) / 2;
    const midB = (b.top + b.bottom) / 2;
    if (Math.abs(midA - midB) <= avgH * 0.55) {
      return a.left - b.left;
    }
    return a.top - b.top;
  });

  const lines: ScreenTextToken[][] = [];
  for (const tok of sorted) {
    const lastLine = lines[lines.length - 1];
    if (!lastLine) {
      lines.push([tok]);
      continue;
    }
    const ref = lastLine[0];
    const refMid = (ref.top + ref.bottom) / 2;
    const tokMid = (tok.top + tok.bottom) / 2;
    const threshold = Math.max(8, Math.min(ref.height, tok.height) * 0.6);
    if (Math.abs(tokMid - refMid) <= threshold) {
      lastLine.push(tok);
    } else {
      lines.push([tok]);
    }
  }

  return lines
    .map((line) =>
      line
        .sort((a, b) => a.left - b.left)
        .map((t) => t.text)
        .join(" "),
    )
    .join("\n");
}

function mergeTokensIntoVisualHighlights(tokens: ScreenTextToken[]): SelectionRect[] {
  if (tokens.length === 0) return [];
  const sorted = [...tokens].sort((a, b) => {
    const midA = (a.top + a.bottom) / 2;
    const midB = (b.top + b.bottom) / 2;
    const threshold = Math.max(6, Math.min(a.height, b.height) * 0.55);
    if (Math.abs(midA - midB) <= threshold) {
      return a.left - b.left;
    }
    return a.top - b.top;
  });

  const merged: SelectionRect[] = [];
  for (const tok of sorted) {
    const prev = merged[merged.length - 1];
    if (prev) {
      const prevMid = (prev.top + prev.bottom) / 2;
      const tokMid = (tok.top + tok.bottom) / 2;
      const sameLine =
        Math.abs(prevMid - tokMid) <= Math.max(6, Math.min(prev.height, tok.height) * 0.55);
      const closeHorizontally = tok.left - prev.right <= Math.max(14, tok.height * 0.9);
      if (sameLine && closeHorizontally && tok.left >= prev.left - 4) {
        prev.left = Math.min(prev.left, tok.left);
        prev.top = Math.min(prev.top, tok.top);
        prev.right = Math.max(prev.right, tok.right);
        prev.bottom = Math.max(prev.bottom, tok.bottom);
        prev.width = prev.right - prev.left;
        prev.height = prev.bottom - prev.top;
        continue;
      }
    }
    merged.push({
      left: tok.left,
      top: tok.top,
      right: tok.right,
      bottom: tok.bottom,
      width: tok.width,
      height: tok.height,
    });
  }
  return merged;
}

export const TextDetectorOverlay: React.FC<TextDetectorOverlayProps> = ({ isOpen, onClose }) => {
  const [isDragMode, setIsDragMode] = useState(true);
  const [showAllScreenTokens, setShowAllScreenTokens] = useState(false);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [allTokens, setAllTokens] = useState<ScreenTextToken[]>([]);
  const [selectedTokens, setSelectedTokens] = useState<ScreenTextToken[]>([]);
  const [dragBox, setDragBox] = useState<SelectionRect | null>(null);
  const [copiedJustNow, setCopiedJustNow] = useState(false);

  const cachedTokensRef = useRef<ScreenTextToken[]>([]);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);

  const resetDetectorState = useCallback(() => {
    setIsDragMode(true);
    setShowAllScreenTokens(false);
    setIsMoreMenuOpen(false);
    setSearchQuery("");
    setAllTokens([]);
    setSelectedTokens([]);
    setDragBox(null);
    setCopiedJustNow(false);
    cachedTokensRef.current = [];
    dragStartRef.current = null;
  }, []);

  useEffect(() => {
    if (!isOpen) {
      resetDetectorState();
      return;
    }
    // Pre-scan visible text on screen when opened
    const frame = requestAnimationFrame(() => {
      const scanned = scanVisibleScreenTokens();
      cachedTokensRef.current = scanned;
      setAllTokens(scanned);
    });
    return () => cancelAnimationFrame(frame);
  }, [isOpen, resetDetectorState]);

  useEffect(() => {
    if (!isMoreMenuOpen) return;
    const handleOutside = (e: PointerEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setIsMoreMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", handleOutside);
    return () => document.removeEventListener("pointerdown", handleOutside);
  }, [isMoreMenuOpen]);

  const detectedText = useMemo(() => formatTokensToReadableText(selectedTokens), [selectedTokens]);

  const highlightRects = useMemo(
    () => mergeTokensIntoVisualHighlights(selectedTokens),
    [selectedTokens],
  );

  const searchMatchedTokens = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return allTokens.filter((t) => t.text.toLowerCase().includes(q));
  }, [allTokens, searchQuery]);

  const allTokenRects = useMemo(() => {
    if (searchQuery.trim()) {
      return mergeTokensIntoVisualHighlights(searchMatchedTokens);
    }
    if (showAllScreenTokens) {
      return mergeTokensIntoVisualHighlights(allTokens);
    }
    return [];
  }, [allTokens, searchMatchedTokens, searchQuery, showAllScreenTokens]);

  const handleCopyText = useCallback(
    async (textToCopy?: string, closeAfter = false) => {
      const value = (textToCopy ?? detectedText).trim();
      if (!value) {
        showAppToast("No text selected to copy", { appName: "Text Detector" });
        return;
      }
      try {
        await navigator.clipboard.writeText(value);
        setCopiedJustNow(true);
        showAppToast("Copied detected text to clipboard", { appName: "Text Detector" });
        setTimeout(() => setCopiedJustNow(false), 1800);
        if (closeAfter) {
          onClose();
        }
      } catch {
        showAppToast("Unable to access clipboard", { appName: "Text Detector" });
      }
    },
    [detectedText, onClose],
  );

  const handleScanAllScreen = useCallback(() => {
    const scanned = scanVisibleScreenTokens();
    cachedTokensRef.current = scanned;
    setAllTokens(scanned);
    setShowAllScreenTokens(true);
    setSelectedTokens(scanned);
    setDragBox(null);
    setIsMoreMenuOpen(false);
  }, []);

  const handleClearSelection = useCallback(() => {
    setSelectedTokens([]);
    setShowAllScreenTokens(false);
    setSearchQuery("");
    setDragBox(null);
    setIsMoreMenuOpen(false);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        if (isMoreMenuOpen) {
          setIsMoreMenuOpen(false);
          return;
        }
        if (selectedTokens.length > 0 || showAllScreenTokens || searchQuery.trim()) {
          handleClearSelection();
          return;
        }
        onClose();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "c" && detectedText) {
        const active = document.activeElement;
        if (active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA")) {
          const inputEl = active as HTMLInputElement;
          if ((inputEl.selectionEnd ?? 0) > (inputEl.selectionStart ?? 0)) return;
        }
        e.preventDefault();
        void handleCopyText(detectedText);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    isOpen,
    isMoreMenuOpen,
    selectedTokens.length,
    showAllScreenTokens,
    searchQuery,
    detectedText,
    handleClearSelection,
    handleCopyText,
    onClose,
  ]);

  const handleBackdropPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    setIsMoreMenuOpen(false);
    const scanned = scanVisibleScreenTokens();
    cachedTokensRef.current = scanned;
    setAllTokens(scanned);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    const initialBox: SelectionRect = {
      left: e.clientX,
      top: e.clientY,
      right: e.clientX,
      bottom: e.clientY,
      width: 0,
      height: 0,
    };
    setDragBox(initialBox);
    setSelectedTokens([]);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleBackdropPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start) return;
    const left = Math.min(start.x, e.clientX);
    const top = Math.min(start.y, e.clientY);
    const right = Math.max(start.x, e.clientX);
    const bottom = Math.max(start.y, e.clientY);
    const box: SelectionRect = {
      left,
      top,
      right,
      bottom,
      width: right - left,
      height: bottom - top,
    };
    setDragBox(box);
    if (box.width > 4 || box.height > 4) {
      const hits = cachedTokensRef.current.filter((tok) => rectsIntersect(box, tok));
      setSelectedTokens(hits);
    }
  };

  const handleBackdropPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start) return;
    dragStartRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore release errors
    }

    const left = Math.min(start.x, e.clientX);
    const top = Math.min(start.y, e.clientY);
    const right = Math.max(start.x, e.clientX);
    const bottom = Math.max(start.y, e.clientY);
    const width = right - left;
    const height = bottom - top;

    if (width < 5 && height < 5) {
      // Single click: select individual word/token under cursor if any
      const pointBox: SelectionRect = {
        left: e.clientX - 2,
        top: e.clientY - 2,
        right: e.clientX + 2,
        bottom: e.clientY + 2,
        width: 4,
        height: 4,
      };
      const clickedToken = cachedTokensRef.current.find((tok) => rectsIntersect(pointBox, tok));
      setDragBox(null);
      if (clickedToken) {
        setSelectedTokens([clickedToken]);
      } else {
        setSelectedTokens([]);
      }
      return;
    }

    const finalBox: SelectionRect = { left, top, right, bottom, width, height };
    const hits = cachedTokensRef.current.filter((tok) => rectsIntersect(finalBox, tok));
    setSelectedTokens(hits);
    setDragBox(null);
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    const scanned = scanVisibleScreenTokens();
    cachedTokensRef.current = scanned;
    setAllTokens(scanned);
    const q = value.trim().toLowerCase();
    if (q) {
      setSelectedTokens(scanned.filter((t) => t.text.toLowerCase().includes(q)));
    } else if (!showAllScreenTokens) {
      setSelectedTokens([]);
    }
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          id="text-detector-root"
          data-text-detector-ignore="true"
          className="fixed inset-0 z-[94000] pointer-events-none select-none"
          style={{
            fontFamily:
              "'Segoe UI Variable Text', 'Segoe UI', 'Be Vietnam Pro', system-ui, sans-serif",
          }}
        >
          {/* Full-screen Drag-to-Select Region Layer */}
          {isDragMode && (
            <div
              data-text-detector-ignore="true"
              onPointerDown={handleBackdropPointerDown}
              onPointerMove={handleBackdropPointerMove}
              onPointerUp={handleBackdropPointerUp}
              className="fixed inset-0 pointer-events-auto cursor-crosshair bg-black/[0.06] dark:bg-black/[0.16] transition-colors"
              aria-label="Drag across the screen to detect text"
            />
          )}

          {/* Subtle ambient boxes when scanning entire screen or filtering by query */}
          {allTokenRects.length > 0 && (
            <div className="fixed inset-0 pointer-events-none">
              {allTokenRects.map((rect, idx) => (
                <div
                  key={`td-all-${idx}`}
                  style={{
                    left: rect.left - 2,
                    top: rect.top - 1,
                    width: rect.width + 4,
                    height: rect.height + 2,
                  }}
                  className="fixed rounded-[4px] bg-white/75 dark:bg-[#1e293b]/70 border border-[#0078d4]/45 dark:border-[#4cc2ff]/55 shadow-[0_1px_4px_rgba(0,0,0,0.12)]"
                />
              ))}
            </div>
          )}

          {/* Selected / Detected Text Highlight Boxes */}
          {highlightRects.length > 0 && (
            <div className="fixed inset-0 pointer-events-none">
              {highlightRects.map((rect, idx) => (
                <div
                  key={`td-sel-${idx}`}
                  style={{
                    left: rect.left - 2,
                    top: rect.top - 1,
                    width: rect.width + 4,
                    height: rect.height + 2,
                  }}
                  className="fixed rounded-[4px] bg-[#0078d4]/25 dark:bg-[#4cc2ff]/28 border border-[#0078d4]/80 dark:border-[#4cc2ff]/85 shadow-[0_0_0_1px_rgba(76,194,255,0.2)]"
                />
              ))}
            </div>
          )}

          {/* Active Drag Selection Marquee */}
          {dragBox && (dragBox.width > 2 || dragBox.height > 2) && (
            <div
              style={{
                left: dragBox.left,
                top: dragBox.top,
                width: dragBox.width,
                height: dragBox.height,
              }}
              className="fixed rounded-[6px] border-[1.5px] border-[#0078d4] dark:border-[#4cc2ff] bg-[#0078d4]/12 dark:bg-[#4cc2ff]/12 shadow-[0_0_0_1px_rgba(255,255,255,0.25)] pointer-events-none"
            />
          )}

          {/* Floating Top-Center Pill Toolbar (Matching Images 1 & 2) */}
          <motion.div
            data-text-detector-ignore="true"
            initial={{ opacity: 0, y: -18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="fixed top-3.5 left-1/2 -translate-x-1/2 z-[94020] pointer-events-auto flex flex-col items-center gap-2.5 max-w-[calc(100vw-24px)]"
          >
            <div
              className="h-[46px] px-2.5 rounded-full flex items-center gap-1.5 bg-white/88 dark:bg-[#132233]/86 border border-black/[0.1] dark:border-white/[0.15] text-[#111827] dark:text-white shadow-[0_12px_36px_rgba(0,0,0,0.22)] dark:shadow-[0_14px_40px_rgba(0,0,0,0.52)]"
              style={{
                backdropFilter: "blur(36px) saturate(180%)",
                WebkitBackdropFilter: "blur(36px) saturate(180%)",
              }}
            >
              {/* App Icon */}
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                title="Text Detector"
              >
                <Fluent3DTextDetectorIcon className="w-[22px] h-[22px]" />
              </div>

              {/* Search / Find on Screen Capsule */}
              <div className="h-[34px] px-3 rounded-full flex items-center gap-2 bg-black/[0.05] dark:bg-white/[0.07] border border-black/[0.08] dark:border-white/[0.12] focus-within:border-[#0078d4] dark:focus-within:border-[#4cc2ff] transition-colors">
                <Search className="w-3.5 h-3.5 text-neutral-500 dark:text-white/65 shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="Find on screen"
                  aria-label="Find on screen"
                  className="w-[128px] sm:w-[190px] bg-transparent border-none outline-none text-[13px] text-[#111827] dark:text-white placeholder:text-neutral-500 dark:placeholder:text-white/65"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => handleSearchChange("")}
                    aria-label="Clear search"
                    className="w-4 h-4 rounded-full flex items-center justify-center text-neutral-500 hover:text-neutral-900 dark:text-white/60 dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* Drag-to-Select Region Toggle */}
              <button
                type="button"
                onClick={() => setIsDragMode((prev) => !prev)}
                title={
                  isDragMode
                    ? "Drag to detect text (Active — click to interact with windows)"
                    : "Activate drag-to-detect text"
                }
                aria-label="Drag to detect text"
                aria-pressed={isDragMode}
                className={`relative w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                  isDragMode
                    ? "bg-[#0078d4]/14 dark:bg-[#4cc2ff]/18 text-[#0078d4] dark:text-[#60cdff]"
                    : "text-neutral-700 dark:text-white/80 hover:bg-black/[0.06] dark:hover:bg-white/[0.1]"
                }`}
              >
                <Scan className="w-4 h-4" />
                {isDragMode && (
                  <span className="absolute bottom-[3px] left-1/2 -translate-x-1/2 w-3 h-[2px] rounded-full bg-[#0078d4] dark:bg-[#60cdff]" />
                )}
              </button>

              {/* Scan All Screen Text */}
              <button
                type="button"
                onClick={handleScanAllScreen}
                title="Detect all text on current screen"
                aria-label="Detect all text on current screen"
                className={`relative w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                  showAllScreenTokens
                    ? "bg-[#0078d4]/14 dark:bg-[#4cc2ff]/18 text-[#0078d4] dark:text-[#60cdff]"
                    : "text-neutral-700 dark:text-white/80 hover:bg-black/[0.06] dark:hover:bg-white/[0.1]"
                }`}
              >
                <Sparkles className="w-4 h-4" />
              </button>

              {/* More Options Menu */}
              <div ref={moreMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setIsMoreMenuOpen((prev) => !prev)}
                  title="More options"
                  aria-label="More options"
                  aria-expanded={isMoreMenuOpen}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-neutral-700 dark:text-white/80 hover:bg-black/[0.06] dark:hover:bg-white/[0.1] transition-colors cursor-pointer"
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>

                <AnimatePresence>
                  {isMoreMenuOpen && (
                    <div
                      className="fluent-context-menu-wrapper absolute right-0 top-full mt-2 z-50 pointer-events-auto"
                      style={{ overflow: "clip" }}
                    >
                      <motion.div {...contextMenuMotionProps}>
                        <div
                          role="menu"
                          aria-label="Text Detector options"
                          style={flyoutPanelStyle}
                          className={`w-[228px] p-1.5 ${flyoutPanelClassName} fluent-context-menu shadow-none`}
                        >
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setIsMoreMenuOpen(false);
                              setIsDragMode(true);
                            }}
                            className="w-full h-[34px] px-3 rounded-[5px] flex items-center gap-2.5 text-[13px] text-left hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer"
                          >
                            <Scan className="w-4 h-4 shrink-0" />
                            <span>Drag area to detect</span>
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={handleScanAllScreen}
                            className="w-full h-[34px] px-3 rounded-[5px] flex items-center gap-2.5 text-[13px] text-left hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer"
                          >
                            <Sparkles className="w-4 h-4 shrink-0" />
                            <span>Detect all screen text</span>
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setIsMoreMenuOpen(false);
                              setIsDragMode((prev) => !prev);
                            }}
                            className="w-full h-[34px] px-3 rounded-[5px] flex items-center gap-2.5 text-[13px] text-left hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer"
                          >
                            <MousePointer className="w-4 h-4 shrink-0" />
                            <span>
                              {isDragMode ? "Interact with screen" : "Enable screen drag"}
                            </span>
                          </button>
                          <div className="h-px bg-black/10 dark:bg-white/10 my-1 mx-1" />
                          <button
                            type="button"
                            role="menuitem"
                            disabled={!detectedText}
                            onClick={() => {
                              setIsMoreMenuOpen(false);
                              void handleCopyText(detectedText);
                            }}
                            className="w-full h-[34px] px-3 rounded-[5px] flex items-center justify-between gap-2.5 text-[13px] text-left hover:bg-black/[0.05] dark:hover:bg-white/[0.08] disabled:opacity-45 cursor-pointer"
                          >
                            <span className="flex items-center gap-2.5">
                              <Copy className="w-4 h-4 shrink-0" />
                              <span>Copy detected text</span>
                            </span>
                            <span className="text-[11px] opacity-60">Ctrl+C</span>
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={handleClearSelection}
                            className="w-full h-[34px] px-3 rounded-[5px] flex items-center gap-2.5 text-[13px] text-left hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer"
                          >
                            <Eraser className="w-4 h-4 shrink-0" />
                            <span>Clear selection</span>
                          </button>
                        </div>
                      </motion.div>
                    </div>
                  )}
                </AnimatePresence>
              </div>

              <div className="h-5 w-px bg-black/15 dark:bg-white/15 mx-0.5 shrink-0" />

              {/* Close Text Detector */}
              <button
                type="button"
                onClick={onClose}
                title="Close Text Detector (Esc)"
                aria-label="Close Text Detector"
                className="w-8 h-8 rounded-full flex items-center justify-center text-neutral-700 dark:text-white/85 hover:bg-black/[0.07] dark:hover:bg-white/[0.12] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Compact Detected Text Preview & Copy Card */}
            <AnimatePresence>
              {detectedText && (
                <motion.div
                  data-text-detector-ignore="true"
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.98 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="w-[340px] sm:w-[440px] max-w-[calc(100vw-24px)] rounded-[16px] p-3 bg-white/92 dark:bg-[#1a222d]/92 border border-black/[0.1] dark:border-white/[0.14] text-[#111827] dark:text-white shadow-[0_14px_38px_rgba(0,0,0,0.25)] dark:shadow-[0_18px_46px_rgba(0,0,0,0.55)]"
                  style={{
                    backdropFilter: "blur(36px) saturate(180%)",
                    WebkitBackdropFilter: "blur(36px) saturate(180%)",
                  }}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[12px] font-semibold text-[#0078d4] dark:text-[#60cdff]">
                        Detected text
                      </span>
                      <span className="text-[11px] text-neutral-500 dark:text-white/55 tabular-nums">
                        {selectedTokens.length} {selectedTokens.length === 1 ? "word" : "words"}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={handleClearSelection}
                        className="h-7 px-2.5 rounded-[7px] text-[12px] font-medium text-neutral-700 dark:text-white/80 hover:bg-black/[0.06] dark:hover:bg-white/[0.09] transition-colors cursor-pointer"
                      >
                        Clear
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCopyText(detectedText)}
                        className="h-7 px-3 rounded-[7px] inline-flex items-center gap-1.5 text-[12px] font-medium bg-[#0067b8] hover:bg-[#1879c7] dark:bg-[#4cc2ff] dark:hover:bg-[#6bd0ff] text-white dark:text-[#0a0a0a] transition-colors cursor-pointer"
                      >
                        {copiedJustNow ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <textarea
                    readOnly
                    value={detectedText}
                    rows={Math.min(6, Math.max(2, detectedText.split("\n").length))}
                    aria-label="Detected text output"
                    className="w-full rounded-[10px] px-2.5 py-2 text-[12.5px] leading-relaxed bg-black/[0.04] dark:bg-black/30 border border-black/[0.08] dark:border-white/[0.1] text-[#111827] dark:text-[#f3f4f6] outline-none resize-none select-text"
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
};
