// @vitest-environment jsdom
import React from "react";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FinderApp } from "./FinderApp";

class MockResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

describe("FinderApp", () => {
  beforeEach(() => {
    if (typeof globalThis.ResizeObserver === "undefined") {
      globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;
    }
  });

  afterEach(() => {
    cleanup();
  });

  it("renders the macOS-style Finder layout in Documents by default", () => {
    render(<FinderApp />);

    expect(screen.getByRole("heading", { name: "Documents — Local" })).toBeInTheDocument();
    expect(screen.getByRole("complementary", { name: "Finder sidebar" })).toBeInTheDocument();

    const sidebar = screen.getByRole("complementary", { name: "Finder sidebar" });
    for (const label of [
      "Recents",
      "Shared",
      "Applications",
      "Desktop",
      "Documents",
      "Downloads",
      "iCloud Drive",
      "AirDrop",
      "Trash",
      "Red",
      "Orange",
      "Yellow",
      "Green",
      "Blue",
    ]) {
      expect(within(sidebar).getByRole("button", { name: label })).toBeInTheDocument();
    }
    expect(within(sidebar).getByRole("button", { name: "Documents" })).toHaveAttribute(
      "aria-current",
      "page",
    );

    expect(screen.getByRole("option", { name: "Cat Adoption Poster.pdf" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Korean Dinner Presentation.pdf" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Pictures" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Back" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "as Icons" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("navigates into folders, back, forward, and switches sidebar locations", () => {
    render(<FinderApp />);

    fireEvent.doubleClick(screen.getByRole("option", { name: "Pictures" }));
    expect(screen.getByRole("heading", { name: "Pictures — Local" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Golden Hour.jpg" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("heading", { name: "Documents — Local" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Forward" })).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: "Forward" }));
    expect(screen.getByRole("heading", { name: "Pictures — Local" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Downloads" }));
    expect(screen.getByRole("heading", { name: "Downloads — Local" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Invoice-2048.pdf" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Golden Hour.jpg" })).toBeNull();
  });

  it("filters across the Mac from the collapsed search field and restores on Escape", () => {
    render(<FinderApp />);

    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    const search = screen.getByRole("textbox", { name: "Search files" });
    fireEvent.change(search, { target: { value: "poster" } });

    expect(screen.getByRole("heading", { name: "Search — Local" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Sensory Reset Poster.pdf" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Cat Adoption Poster (1).pdf" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Invoice-2048.pdf" })).toBeNull();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.getByRole("heading", { name: "Documents — Local" })).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Search files" })).toBeNull();
  });

  it("switches between icon, list, column, and gallery views", () => {
    render(<FinderApp />);

    fireEvent.click(screen.getByRole("button", { name: "as List" }));
    expect(screen.getByRole("button", { name: "as List" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByText("Date Modified")).toBeInTheDocument();
    expect(screen.getByRole("option", { name: /Cat Adoption Poster\.pdf/ })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "as Columns" }));
    fireEvent.click(screen.getByRole("option", { name: /Mountain Views\.jpeg/ }));
    expect(screen.getByRole("button", { name: "Quick Look" })).toBeInTheDocument();
    expect(screen.getByText("Modified")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "as Gallery" }));
    expect(screen.getByRole("button", { name: "as Gallery" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(screen.getByRole("option", { name: "Picnic Photoshoot.jpeg" }));
    expect(screen.getAllByText("Picnic Photoshoot.jpeg").length).toBeGreaterThanOrEqual(2);
  });

  it("opens Quick Look for files and closes it from the close button", () => {
    render(<FinderApp />);

    fireEvent.doubleClick(screen.getByRole("option", { name: "Mountain Views.jpeg" }));
    const dialog = screen.getByRole("dialog", { name: "Quick Look: Mountain Views.jpeg" });
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByText(/Image · 4\.6 MB/)).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: "Close Quick Look" }));
    expect(screen.queryByRole("dialog", { name: "Quick Look: Mountain Views.jpeg" })).toBeNull();
  });

  it("creates a folder, applies tags, and moves items to Trash and back", () => {
    render(<FinderApp />);

    fireEvent.click(screen.getByRole("button", { name: "More" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "New Folder" }));
    expect(screen.getByRole("heading", { name: "untitled folder — Local" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "This Folder Is Empty" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    fireEvent.click(screen.getByRole("option", { name: "Briefing.pdf" }));
    fireEvent.click(screen.getByRole("button", { name: "Tag" }));
    const tagDialog = screen.getByRole("dialog", { name: "Tag selected item" });
    fireEvent.click(within(tagDialog).getByRole("button", { name: "Green" }));
    expect(screen.getByText("Tagged “Briefing.pdf” as Green")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("option", { name: "Briefing.pdf" }));
    fireEvent.click(screen.getByRole("button", { name: "More" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Move to Trash" }));
    expect(screen.queryByRole("option", { name: "Briefing.pdf" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Trash" }));
    expect(screen.getByRole("heading", { name: "Trash" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("option", { name: "Briefing.pdf" }));
    fireEvent.click(screen.getByRole("button", { name: "More" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Put Back" }));
    expect(screen.getByRole("heading", { name: "Trash Is Empty" })).toBeInTheDocument();
  });
});
