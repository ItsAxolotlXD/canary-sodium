import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Activity,
  Battery,
  Info,
  LockKeyhole,
  Maximize2,
  Minus,
  Moon,
  Power,
  RotateCcw,
  Search,
  Settings2,
  Wifi,
  X,
  AppWindow,
} from "lucide-react";

export const MAC_MENU_BAR_HEIGHT_PX = 32;

type MenuItem = {
  label: string;
  icon?: ReactNode;
  shortcut?: string;
  disabled?: boolean;
  separator?: boolean;
  action?: () => void;
};

type MacMenuBarProps = {
  activeTitle: string;
  tabs: Array<{ id: string; title: string; route: string; desktopId?: string }>;
  activeTabId: string;
  activeDesktopId: string;
  onOpenApp: (route: string) => void;
  onFocusWindow: (tabId: string) => void;
  onCloseWindow: (tabId: string) => void;
  onMinimizeWindow: (tabId: string) => void;
  onToggleMaximizeWindow?: (tabId: string) => void;
  isActiveWindowMaximized?: boolean;
  onOpenHelp: () => void;
  onShutdown: () => void;
  onRestart: () => void;
  onLock: () => void;
};

export function MacMenuBar({
  activeTitle,
  tabs,
  activeTabId,
  activeDesktopId,
  onOpenApp,
  onFocusWindow,
  onCloseWindow,
  onMinimizeWindow,
  onToggleMaximizeWindow,
  isActiveWindowMaximized = false,
  onOpenHelp,
  onShutdown,
  onRestart,
  onLock,
}: MacMenuBarProps) {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [isSleeping, setIsSleeping] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const rootRef = useRef<HTMLDivElement>(null);
  const currentTab = tabs.find((tab) => tab.id === activeTabId);
  const menuBarTitle =
    activeTitle === "/" || activeTitle === "/address"
      ? "Desktop"
      : currentTab?.title || activeTitle || "Desktop";
  const desktopTabs = useMemo(
    () => tabs.filter((tab) => (tab.desktopId || "desktop-1") === activeDesktopId),
    [tabs, activeDesktopId],
  );

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!isSleeping) return;
    const wake = () => setIsSleeping(false);
    window.addEventListener("keydown", wake, { once: true });
    return () => window.removeEventListener("keydown", wake);
  }, [isSleeping]);

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpenMenu(null);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenMenu(null);
        rootRef.current?.querySelector<HTMLButtonElement>('button[aria-expanded="true"]')?.focus();
        return;
      }

      const target = event.target as HTMLElement | null;
      if (event.key === "ArrowDown" && target?.dataset.menuLabel) {
        event.preventDefault();
        const menuLabel = target.dataset.menuLabel;
        setOpenMenu(menuLabel);
        window.requestAnimationFrame(() => {
          rootRef.current
            ?.querySelector<HTMLButtonElement>(
              `[data-menu="${menuLabel}"] [role="menuitem"]:not(:disabled)`,
            )
            ?.focus();
        });
        return;
      }

      if (
        ["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key) &&
        target?.getAttribute("role") === "menuitem"
      ) {
        const items = Array.from(
          target
            .closest('[role="menu"]')
            ?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ?? [],
        );
        const currentIndex = items.indexOf(target as HTMLButtonElement);
        if (items.length) {
          event.preventDefault();
          const nextIndex =
            event.key === "Home"
              ? 0
              : event.key === "End"
                ? items.length - 1
                : (currentIndex + (event.key === "ArrowDown" ? 1 : items.length - 1)) %
                  items.length;
          items[nextIndex].focus();
        }
        return;
      }

      if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
      if (
        target?.isContentEditable ||
        ["INPUT", "TEXTAREA", "SELECT"].includes(target?.tagName || "")
      )
        return;
      const key = event.key.toLowerCase();
      if (key === "n") {
        event.preventDefault();
        onOpenApp("/notes");
        setOpenMenu(null);
      } else if (key === "w" && activeTabId) {
        event.preventDefault();
        onCloseWindow(activeTabId);
        setOpenMenu(null);
      } else if (key === "m" && activeTabId) {
        event.preventDefault();
        onMinimizeWindow(activeTabId);
        setOpenMenu(null);
      }
    };
    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeTabId, onCloseWindow, onMinimizeWindow, onOpenApp]);

  const menus: Array<{ label: string; items: MenuItem[] }> = [
    {
      label: "Direct Command",
      items: [
        {
          label: "About Sodium",
          icon: <Info className="h-4 w-4" aria-hidden="true" />,
          action: () => onOpenApp("/about"),
        },
        {
          label: "Mission Control",
          icon: <AppWindow className="h-4 w-4" aria-hidden="true" />,
          action: () => document.getElementById("btn-taskbar-taskview")?.click(),
        },
        {
          label: "Activity Monitor",
          icon: <Activity className="h-4 w-4" aria-hidden="true" />,
          action: () => onOpenApp("/task-manager"),
        },
        {
          label: "System Preferences",
          icon: <Settings2 className="h-4 w-4" aria-hidden="true" />,
          action: () => onOpenApp("/pc-settings"),
        },
        { separator: true, label: "" },
        {
          label: "Shut Down",
          icon: <Power className="h-4 w-4" aria-hidden="true" />,
          action: onShutdown,
        },
        {
          label: "Restart",
          icon: <RotateCcw className="h-4 w-4" aria-hidden="true" />,
          action: onRestart,
        },
        {
          label: "Sleep",
          icon: <Moon className="h-4 w-4" aria-hidden="true" />,
          action: () => setIsSleeping(true),
        },
        {
          label: "Lock",
          icon: <LockKeyhole className="h-4 w-4" aria-hidden="true" />,
          action: onLock,
        },
      ],
    },
    {
      label: "File",
      items: [
        { label: "New Note", shortcut: "⌘N", action: () => onOpenApp("/notes") },
        { label: "Open Photos", action: () => onOpenApp("/photos") },
        { separator: true, label: "" },
        {
          label: "Close Window",
          shortcut: "⌘W",
          disabled: !activeTabId,
          action: () => activeTabId && onCloseWindow(activeTabId),
        },
      ],
    },
    {
      label: "Edit",
      items: [
        { label: "Undo", shortcut: "⌘Z", disabled: true },
        { label: "Redo", shortcut: "⇧⌘Z", disabled: true },
        { separator: true, label: "" },
        { label: "Select All", shortcut: "⌘A", action: () => document.execCommand("selectAll") },
      ],
    },
    {
      label: "Window",
      items: [
        {
          label: "Minimize",
          shortcut: "⌘M",
          disabled: !activeTabId,
          action: () => activeTabId && onMinimizeWindow(activeTabId),
        },
        { separator: true, label: "" },
        ...desktopTabs.map((tab) => ({
          label: `${tab.id === activeTabId ? "✓  " : ""}${tab.title || tab.route}`,
          action: () => onFocusWindow(tab.id),
        })),
      ],
    },
    {
      label: "Help",
      items: [{ label: "Sodium Help", action: onOpenHelp }],
    },
  ];

  const formattedDate = new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(now);

  return (
    <div
      ref={rootRef}
      style={{
        height: `calc(${MAC_MENU_BAR_HEIGHT_PX}px + env(safe-area-inset-top, 0px))`,
      }}
      className="fixed inset-x-0 top-0 z-[2147483600] flex items-center justify-between gap-2 border-b border-black/10 bg-white/75 px-2 pt-[env(safe-area-inset-top,0px)] text-[12.5px] text-[#202124] shadow-sm backdrop-blur-2xl dark:border-white/10 dark:bg-[#17181b]/80 dark:text-[#f5f5f7] sm:px-3"
      aria-label="macOS-style menu bar"
    >
      <div className="flex min-w-0 items-center gap-1.5">
        <div
          className="group/traffic flex shrink-0 items-center gap-[7px] pl-0.5 pr-1"
          role="group"
          aria-label="Current window controls"
        >
          <TrafficLightButton
            tone="close"
            label={activeTabId ? "Close current window" : "No window to close"}
            disabled={!activeTabId}
            onClick={() => activeTabId && onCloseWindow(activeTabId)}
          >
            <X className="h-2 w-2" strokeWidth={3.2} aria-hidden="true" />
          </TrafficLightButton>
          <TrafficLightButton
            tone="minimize"
            label={activeTabId ? "Minimize current window" : "No window to minimize"}
            disabled={!activeTabId}
            onClick={() => activeTabId && onMinimizeWindow(activeTabId)}
          >
            <Minus className="h-2 w-2" strokeWidth={3} aria-hidden="true" />
          </TrafficLightButton>
          <TrafficLightButton
            tone="zoom"
            label={
              !activeTabId
                ? "No window to maximize"
                : isActiveWindowMaximized
                  ? "Restore current window"
                  : "Maximize current window"
            }
            disabled={!activeTabId || !onToggleMaximizeWindow}
            onClick={() => activeTabId && onToggleMaximizeWindow?.(activeTabId)}
          >
            <Maximize2 className="h-2 w-2" strokeWidth={2.8} aria-hidden="true" />
          </TrafficLightButton>
        </div>
        <span className="h-4 w-px bg-black/15 dark:bg-white/15" aria-hidden="true" />
        <div className="relative">
          <button
            type="button"
            className="sodium-glass-pill sodium-glass-pill--quiet flex h-7 w-7 shrink-0 items-center justify-center rounded-full p-0 hover:bg-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:hover:bg-white/10"
            aria-label="Direct Command menu"
            aria-haspopup="menu"
            aria-expanded={openMenu === "Direct Command"}
            data-menu-label="Direct Command"
            onClick={() => {
              const willOpen = openMenu !== "Direct Command";
              setOpenMenu(willOpen ? "Direct Command" : null);
              if (willOpen) window.dispatchEvent(new CustomEvent("sparkle:close-control-center"));
            }}
          >
            <img
              src="/assets/aistudio/direct_command_6240d59d.png"
              alt=""
              aria-hidden="true"
              className="h-4 w-4 object-contain"
            />
          </button>
          {openMenu === "Direct Command" && (
            <MenuPopup
              items={menus[0].items}
              menuLabel="Direct Command"
              onSelect={() => setOpenMenu(null)}
            />
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            setOpenMenu(null);
            window.dispatchEvent(new CustomEvent("vplay:focus-topbar-search"));
          }}
          className="mac-menu-bar-search sodium-glass-pill sodium-glass-pill--search flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-black/10 bg-black/[0.045] p-0 text-black/60 shadow-sm transition-colors hover:bg-black/[0.09] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-white/10 dark:bg-white/[0.08] dark:text-white/70 dark:hover:bg-white/[0.14]"
          aria-label="Open search"
          title="Search"
        >
          <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </button>
        <span
          className="mx-0.5 hidden h-4 w-px bg-black/15 dark:bg-white/15 sm:block"
          aria-hidden="true"
        />
        <span
          className="hidden max-w-24 truncate pl-0.5 pr-1 text-[12.5px] font-semibold sm:block sm:max-w-36"
          title={menuBarTitle}
        >
          {menuBarTitle}
        </span>
        <nav className="flex items-center" aria-label="Application menus">
          {menus.slice(1).map((menu) => (
            <div className="relative" key={menu.label}>
              <button
                type="button"
                className="sodium-glass-pill sodium-glass-pill--quiet h-7 rounded-full px-2.5 hover:bg-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:hover:bg-white/10"
                aria-haspopup="menu"
                aria-expanded={openMenu === menu.label}
                data-menu-label={menu.label}
                onClick={() => setOpenMenu(openMenu === menu.label ? null : menu.label)}
                onMouseEnter={() => openMenu && setOpenMenu(menu.label)}
              >
                {menu.label}
              </button>
              {openMenu === menu.label && (
                <MenuPopup
                  items={menu.items}
                  menuLabel={menu.label}
                  onSelect={() => setOpenMenu(null)}
                />
              )}
            </div>
          ))}
        </nav>
      </div>

      {isSleeping && (
        <button
          type="button"
          aria-label="Wake Sodium"
          onClick={() => setIsSleeping(false)}
          className="fixed inset-0 z-[2147483602] cursor-default bg-black/90"
        />
      )}
      <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
        <button
          type="button"
          onClick={() => {
            setOpenMenu(null);
            window.dispatchEvent(new CustomEvent("sparkle:open-control-center"));
          }}
          className="sodium-glass-pill sodium-glass-pill--quiet flex h-7 items-center gap-1.5 rounded-full px-2.5 hover:bg-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:hover:bg-white/10"
          aria-label="Open Control Center: Wi-Fi and battery"
          title="Control Center"
        >
          <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
          <Battery className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => {
            setOpenMenu(null);
            window.dispatchEvent(new CustomEvent("sparkle:open-control-center"));
          }}
          className="sodium-glass-pill sodium-glass-pill--quiet flex h-7 items-center gap-1 rounded-full px-2.5 text-[12px] tabular-nums hover:bg-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:hover:bg-white/10"
          aria-label={`Open Control Center. Date and time: ${formattedDate}`}
          title={formattedDate}
        >
          <span className="hidden md:inline">{formattedDate}</span>
          <span className="md:hidden">
            {new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(now)}
          </span>
        </button>
      </div>
    </div>
  );
}

function TrafficLightButton({
  tone,
  label,
  disabled,
  onClick,
  children,
}: {
  tone: "close" | "minimize" | "zoom";
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  const toneClass =
    tone === "close"
      ? "bg-[#ff5f57]"
      : tone === "minimize"
        ? "bg-[#febc2e]"
        : "bg-[#28c840]";

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      className={`flex h-3 w-3 shrink-0 items-center justify-center rounded-full border border-black/15 text-black/60 shadow-[inset_0_0.5px_0_rgba(255,255,255,0.45),0_1px_1px_rgba(0,0,0,0.16)] transition-[filter,transform,opacity] hover:brightness-95 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-default disabled:opacity-35 disabled:shadow-none ${toneClass}`}
    >
      <span className="flex items-center justify-center opacity-0 transition-opacity duration-100 group-hover/traffic:opacity-85 group-focus-within/traffic:opacity-85">
        {children}
      </span>
    </button>
  );
}

function MenuPopup({
  items,
  menuLabel,
  onSelect,
  align = "left",
}: {
  items: MenuItem[];
  menuLabel: string;
  onSelect: () => void;
  align?: "left" | "right";
}) {
  return (
    <div
      role="menu"
      data-macos-context-menu="true"
      data-menu={menuLabel}
      className={`absolute top-[calc(100%+3px)] ${align === "right" ? "right-0" : "left-0"} z-[2147483601] min-w-56 overflow-hidden rounded-lg border border-black/10 bg-white/90 p-1.5 text-[#202124] shadow-[0_12px_36px_rgba(0,0,0,0.2)] backdrop-blur-2xl dark:border-white/10 dark:bg-[#25262a]/95 dark:text-[#f5f5f7]`}
    >
      {items.map((item, index) =>
        item.separator ? (
          <div
            key={`separator-${index}`}
            className="my-1 h-px bg-black/10 dark:bg-white/10"
            role="separator"
          />
        ) : (
          <button
            key={`${item.label}-${index}`}
            type="button"
            role="menuitem"
            disabled={item.disabled}
            onClick={() => {
              item.action?.();
              onSelect();
            }}
            className="flex h-8 w-full items-center justify-between gap-8 rounded-md px-2.5 text-left text-[13px] outline-none hover:bg-blue-600 hover:text-white focus-visible:bg-blue-600 focus-visible:text-white disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-current"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              {item.icon && (
                <span className="flex h-4 w-4 shrink-0 items-center justify-center opacity-75">
                  {item.icon}
                </span>
              )}
              <span className="truncate">{item.label}</span>
            </span>
            {item.shortcut && <span className="shrink-0 text-xs opacity-60">{item.shortcut}</span>}
          </button>
        ),
      )}
      {items.length === 0 && (
        <p className="px-2.5 py-2 text-xs text-black/55 dark:text-white/55">No open windows</p>
      )}
    </div>
  );
}
