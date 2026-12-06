import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SWRConfig } from "swr";
import { WindowsTaskbar } from "./WindowsTaskbar";
import { updateGlobalSetting } from "../hooks/useSettings";
import { NotesProvider } from "../context/NotesContext";

function renderTaskbar() {
  return render(
    <SWRConfig value={{ provider: () => new Map(), isOnline: () => false }}>
      <NotesProvider>
        <WindowsTaskbar
          tabs={[]}
          activeTabId=""
          windowStates={{}}
          isDesktopRevealed={true}
          isStartMenuOpen={false}
          onToggleStartMenu={vi.fn()}
          onCloseStartMenu={vi.fn()}
          isDirectCommandOpen={false}
          onToggleDirectCommand={vi.fn()}
          onCloseDirectCommand={vi.fn()}
          onTaskbarWindowClick={vi.fn()}
          onLaunchRoute={vi.fn()}
          onLaunchNewWindow={vi.fn()}
          onCreateNewWindow={vi.fn()}
          onCloseWindow={vi.fn()}
          onMinimizeWindow={vi.fn()}
          onToggleMaximizeWindow={vi.fn()}
          onDuplicateWindow={vi.fn()}
          onShowDesktop={vi.fn()}
          channels={[]}
          onSelectChannel={vi.fn()}
        />
      </NotesProvider>
    </SWRConfig>,
  );
}

describe("WindowsTaskbar Search flyout & Split taskbar", () => {
  it("opens the two-column Search flyout without crashing on isRoutePinnedToTaskbar", () => {
    updateGlobalSetting("floatBar", true);
    updateGlobalSetting("splitTaskbar", false);
    updateGlobalSetting("taskbarSearchStyle", "box");

    renderTaskbar();

    const searchInput = screen.getByPlaceholderText("Search");
    expect(searchInput).toBeInTheDocument();

    fireEvent.focus(searchInput);

    const flyout = document.getElementById("windows-taskbar-search-flyout");
    expect(flyout).toBeInTheDocument();
    expect(screen.getByText("Best match")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "All" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Apps" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open" })).toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: "Sodium Store" } });
    expect(screen.getAllByText("Sodium Store").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: "Apps" }));
    expect(flyout).toBeInTheDocument();
  });

  it("renders three split islands when floatBar and splitTaskbar are enabled", () => {
    updateGlobalSetting("floatBar", true);
    updateGlobalSetting("splitTaskbar", true);

    renderTaskbar();

    const taskbar = document.getElementById("windows-taskbar");
    expect(taskbar).toHaveClass("windows-taskbar-split");
    expect(document.querySelectorAll(".windows-taskbar-split-island")).toHaveLength(3);
  });
});
