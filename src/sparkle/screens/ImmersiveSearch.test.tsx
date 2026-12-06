// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NotesProvider } from "../context/NotesContext";
import { updateGlobalSetting } from "../hooks/useSettings";
import { ImmersiveSearch } from "./ImmersiveSearch";

describe("ImmersiveSearch (Advanced Search Features)", () => {
  beforeEach(() => {
    localStorage.clear();
    updateGlobalSetting("theme", "dark");
    updateGlobalSetting("splitTaskbar", false);
  });

  function renderSearchScreen(navigate = vi.fn(), onLaunchNewWindow = vi.fn()) {
    return render(
      <NotesProvider>
        <ImmersiveSearch
          navigate={navigate}
          onLaunchNewWindow={onLaunchNewWindow}
          onSelectChannel={vi.fn()}
        />
      </NotesProvider>,
    );
  }

  it("renders WinUI 3 Advanced Search Features shell with refreshed taskbar search icon", () => {
    renderSearchScreen();

    expect(screen.getByRole("heading", { name: "Advanced Search Features" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Search scopes" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /All Results/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Settings & Flags/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Notes & Code/i })).toBeInTheDocument();
  });

  it("provides taskbar search parity, inline Velocity toggles, and instant math calculation", () => {
    const navigate = vi.fn();
    renderSearchScreen(navigate);

    const searchInput = screen.getByRole("textbox", {
      name: /Search apps, files, notes, Velocity IDs, commands, or math/i,
    });

    // Math calculation card
    fireEvent.change(searchInput, { target: { value: "15% of 240" } });
    expect(screen.getByText("= 36")).toBeInTheDocument();

    // Velocity flag inline toggle
    fireEvent.change(searchInput, { target: { value: "Split taskbar" } });
    const splitToggles = screen.getAllByRole("switch", { name: /Toggle Split taskbar/i });
    expect(splitToggles.length).toBeGreaterThan(0);
    fireEvent.click(splitToggles[0]!);
    expect(splitToggles[0]!.getAttribute("aria-checked")).toBe("true");

    // Scope filtering
    fireEvent.click(screen.getByRole("button", { name: /Settings & Flags/i }));
    expect(screen.getAllByText(/Split taskbar/i).length).toBeGreaterThan(0);

    // Pin / Unpin Start action in Inspector
    fireEvent.change(searchInput, { target: { value: "Project Odion" } });
    fireEvent.click(screen.getByRole("button", { name: /All Results/i }));
    const pinBtn = screen.getByRole("button", { name: /^(Pin|Unpin) (to|from) Start$/i });
    expect(pinBtn).toBeInTheDocument();
    const initialLabel = pinBtn.textContent || "";
    fireEvent.click(pinBtn);
    expect(
      screen.getByRole("button", { name: /^(Pin|Unpin) (to|from) Start$/i }).textContent,
    ).not.toBe(initialLabel);
  });
});
