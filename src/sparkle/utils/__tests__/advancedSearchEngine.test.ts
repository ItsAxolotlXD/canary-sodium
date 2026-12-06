// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS } from "../../hooks/useSettings";
import {
  buildAdvancedSearchCorpus,
  evaluateMathExpression,
  executeAdvancedSearch,
} from "../advancedSearchEngine";

describe("evaluateMathExpression", () => {
  it("evaluates arithmetic, percentages, functions, and hex/binary cleanly without eval", () => {
    expect(evaluateMathExpression("128 * 4")?.formattedResult).toBe("512");
    expect(evaluateMathExpression("(45 + 15) / 3")?.formattedResult).toBe("20");
    expect(evaluateMathExpression("15% of 240")?.formattedResult).toBe("36");
    expect(evaluateMathExpression("sqrt(81) + 2^3")?.formattedResult).toBe("17");
    expect(evaluateMathExpression("0xff + 1")?.formattedResult).toBe("256");
    expect(evaluateMathExpression("0b1010 * 3")?.formattedResult).toBe("30");
  });

  it("ignores bare numbers like Velocity IDs and slash commands", () => {
    expect(evaluateMathExpression("96642006")).toBeNull();
    expect(evaluateMathExpression("/task-run regedit")).toBeNull();
    expect(evaluateMathExpression("hello world")).toBeNull();
  });
});

describe("advancedSearchEngine", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  function createSampleCorpus(onNavigate = vi.fn()) {
    localStorage.setItem(
      "sparkle_html_writer_files_v1",
      JSON.stringify([
        {
          id: "html-custom-1",
          name: "aurora-dashboard.html",
          content: "<main><h1>Aurora Quantum Telemetry</h1></main>",
        },
      ]),
    );

    return buildAdvancedSearchCorpus({
      settings: { ...DEFAULT_SETTINGS },
      updateSetting: vi.fn(),
      uninstalledAppIds: [],
      channels: [
        {
          id: "ch-vtv1",
          name: "VTV1 HD",
          slug: "vtv1-hd",
          category: "News",
          logo: "https://example.com/vtv1.png",
          streamUrl: "https://example.com/vtv1.m3u8",
        },
      ],
      notes: [
        {
          id: "note-1",
          title: "Architecture Specs",
          content: "<p>WinUI Mica backdrop uses layered acrylic surfaces.</p>",
          colorId: "yellow",
          createdAt: 1000,
          updatedAt: 2000,
        },
      ],
      galleryItems: [],
      epgResults: [],
      onNavigate,
      onLaunchNewWindow: vi.fn(),
      onSelectChannel: vi.fn(),
      onSelectNote: vi.fn(),
      onCreateNote: vi.fn(),
      isStickyVisible: false,
      onToggleSticky: vi.fn(),
    });
  }

  it("indexes HTML Writer source code, Note bodies, Velocity IDs, and Direct Commands", () => {
    const corpus = createSampleCorpus();

    const htmlMatch = executeAdvancedSearch(corpus, {
      query: "Quantum Telemetry",
      mode: "smart",
      caseSensitive: false,
      includeSystemDev: false,
      sortBy: "relevance",
    });
    expect(
      htmlMatch.results.some((r) => r.kind === "html-doc" && r.title === "aurora-dashboard.html"),
    ).toBe(true);

    const noteMatch = executeAdvancedSearch(corpus, {
      query: "layered acrylic",
      mode: "smart",
      caseSensitive: false,
      includeSystemDev: false,
      sortBy: "relevance",
    });
    const noteItem = noteMatch.results.find((r) => r.id === "note-note-1");
    expect(noteItem).toBeDefined();
    expect(noteItem?.matchedField).toBe("Content");

    const viveMatch = executeAdvancedSearch(corpus, {
      query: "96642006",
      mode: "smart",
      caseSensitive: false,
      includeSystemDev: false,
      sortBy: "relevance",
    });
    expect(viveMatch.results[0]?.kind).toBe("velocity");
    expect(viveMatch.results[0]?.title).toBe("Refreshed Search Icon");
  });

  it("supports regex and exact-word search modes cleanly", () => {
    const corpus = createSampleCorpus();

    const regexMatch = executeAdvancedSearch(corpus, {
      query: "/^VTV\\d/",
      mode: "regex",
      caseSensitive: false,
      includeSystemDev: false,
      sortBy: "relevance",
    });
    expect(regexMatch.regexError).toBeNull();
    expect(regexMatch.results.some((r) => r.kind === "channel" && r.title === "VTV1 HD")).toBe(
      true,
    );

    const invalidRegex = executeAdvancedSearch(corpus, {
      query: "[unclosed",
      mode: "regex",
      caseSensitive: false,
      includeSystemDev: false,
      sortBy: "relevance",
    });
    expect(invalidRegex.regexError).not.toBeNull();

    const exactMatch = executeAdvancedSearch(corpus, {
      query: "Mica",
      mode: "exact",
      caseSensitive: true,
      includeSystemDev: false,
      sortBy: "relevance",
    });
    expect(exactMatch.results.some((r) => r.id === "note-note-1")).toBe(true);
  });
});
