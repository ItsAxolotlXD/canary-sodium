import React, { useMemo, useState } from "react";
import { Win32Button, Win32GroupBox } from "../components/Win32Primitives";
import { SODIUM_BUILD } from "../constants/buildInfo";
import { showAppToast } from "../utils/toast";

interface FeedbackWin32Props {
  navigate?: (route: string, state?: unknown) => void;
}

type FeedbackTabId = "submit" | "community" | "mine";
type FeedbackKind = "suggestion" | "problem" | "compliment";

interface FeedbackEntryRecord {
  id: string;
  type: FeedbackKind;
  title: string;
  description: string;
  category: string;
  status: string;
  votes: number;
  upvotedByMe?: boolean;
  createdAt: number;
  isMine: boolean;
}

const USER_FEEDBACKS_KEY = "waves_user_feedbacks";

const CATEGORIES = [
  "Live TV & Watch",
  "Desktop & Taskbar",
  "Start Menu & Search",
  "Settings & Personalization",
  "Gallery & Photos",
  "Notes & Productivity",
  "Performance & Reliability",
  "Win32 Compatibility",
];

const SEED_COMMUNITY: FeedbackEntryRecord[] = [
  {
    id: "comm-1",
    type: "suggestion",
    title: "Add mini picture-in-picture playback when switching between desktop apps",
    description:
      "When watching a live channel in Watch and opening Slateboard or File Explorer, having a compact floating player makes multitasking smoother.",
    category: "Live TV & Watch",
    status: "We've made improvements",
    votes: 4243,
    createdAt: Date.now() - 86400000 * 12,
    isMine: false,
  },
  {
    id: "comm-2",
    type: "problem",
    title: "Improve drag responsiveness on multi-window desktops during live blur updates",
    description:
      "Suspending heavy Mica backdrop-filter passes while moving windows keeps frame times consistent.",
    category: "Performance & Reliability",
    status: "We've made improvements",
    votes: 1840,
    createdAt: Date.now() - 86400000 * 5,
    isMine: false,
  },
  {
    id: "comm-3",
    type: "compliment",
    title: "Dedicated Win32 white-titlebar frame pairs great with /launch-win32",
    description:
      "Classic Calc, Winver, Slateboard, and cmd.exe feel distinct alongside WinUI 3 apps.",
    category: "Win32 Compatibility",
    status: "We've got it",
    votes: 932,
    createdAt: Date.now() - 86400000 * 2,
    isMine: false,
  },
];

function loadStoredUserFeedback(): FeedbackEntryRecord[] {
  try {
    const raw = localStorage.getItem(USER_FEEDBACKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item, idx) => ({
      id: typeof item?.id === "string" ? item.id : `user-fb-${idx}`,
      type: item?.type === "problem" || item?.type === "compliment" ? item.type : "suggestion",
      title: typeof item?.title === "string" ? item.title : "Untitled Report",
      description: typeof item?.description === "string" ? item.description : "",
      category: typeof item?.category === "string" ? item.category : "Other",
      status: typeof item?.status === "string" ? item.status : "We've got it",
      votes: typeof item?.votes === "number" ? item.votes : 1,
      upvotedByMe: Boolean(item?.upvotedByMe),
      createdAt: typeof item?.createdAt === "number" ? item.createdAt : Date.now(),
      isMine: true,
    }));
  } catch {
    return [];
  }
}

export const FeedbackWin32: React.FC<FeedbackWin32Props> = ({ navigate }) => {
  const [activeTab, setActiveTab] = useState<FeedbackTabId>("submit");
  const [myItems, setMyItems] = useState<FeedbackEntryRecord[]>(loadStoredUserFeedback);
  const [communityItems, setCommunityItems] = useState<FeedbackEntryRecord[]>(SEED_COMMUNITY);
  const [selectedId, setSelectedId] = useState<string>(SEED_COMMUNITY[0].id);

  // Form states
  const [kind, setKind] = useState<FeedbackKind>("problem");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [attachDiagnostics, setAttachDiagnostics] = useState(true);
  const [filterKind, setFilterKind] = useState<"all" | FeedbackKind>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const persistMine = (next: FeedbackEntryRecord[]) => {
    setMyItems(next);
    try {
      localStorage.setItem(USER_FEEDBACKS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanDesc = description.trim();
    if (!cleanTitle || !cleanDesc) {
      showAppToast("Summarize your report and describe the details first.", {
        appName: "Feedback (Win32)",
      });
      return;
    }
    const created: FeedbackEntryRecord = {
      id: `user-w32-${Date.now()}`,
      type: kind,
      title: cleanTitle,
      description: attachDiagnostics
        ? `${cleanDesc}\n\n[Diagnostics attached · Sodium Build ${SODIUM_BUILD} · Win32 Property Sheet]`
        : cleanDesc,
      category,
      status: "We've got it",
      votes: 1,
      upvotedByMe: true,
      createdAt: Date.now(),
      isMine: true,
    };
    const next = [created, ...myItems];
    persistMine(next);
    setTitle("");
    setDescription("");
    setSelectedId(created.id);
    setActiveTab("mine");
    showAppToast("Feedback submitted to Sodium Build vNext queue", {
      appName: "Feedback (Win32)",
    });
  };

  const handleUpvote = (entry: FeedbackEntryRecord) => {
    if (entry.isMine) {
      const next = myItems.map((it) =>
        it.id === entry.id
          ? { ...it, upvotedByMe: !it.upvotedByMe, votes: it.votes + (it.upvotedByMe ? -1 : 1) }
          : it,
      );
      persistMine(next);
    } else {
      setCommunityItems((prev) =>
        prev.map((it) =>
          it.id === entry.id
            ? { ...it, upvotedByMe: !it.upvotedByMe, votes: it.votes + (it.upvotedByMe ? -1 : 1) }
            : it,
        ),
      );
    }
  };

  const visibleList = useMemo(() => {
    const source = activeTab === "mine" ? myItems : communityItems;
    const q = searchQuery.trim().toLowerCase();
    return source.filter((item) => {
      const kindOk = filterKind === "all" || item.type === filterKind;
      const qOk =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return kindOk && qOk;
    });
  }, [activeTab, myItems, communityItems, filterKind, searchQuery]);

  const selectedEntry = useMemo(
    () => visibleList.find((it) => it.id === selectedId) ?? visibleList[0] ?? null,
    [visibleList, selectedId],
  );

  return (
    <div
      id="feedback-win32-app"
      style={{ background: "#f0f0f0", color: "#111111" }}
      className="win32-classic-surface w-full h-full flex flex-col select-none overflow-hidden text-[12px]"
    >
      {/* Classic Header */}
      <div className="bg-white px-4 py-3 border-b border-[#d5d5d5] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div>
          <h1 className="text-[15px] font-semibold text-[#003399] leading-tight">
            Sodium Problem Reports & Feedback (Win32)
          </h1>
          <p className="text-[11px] text-[#555555]">
            Classic Diagnostic Property Sheet · Build {SODIUM_BUILD}
          </p>
        </div>
        {navigate && (
          <Win32Button onClick={() => navigate("/feedback")}>WinUI Feedback Hub ↗</Win32Button>
        )}
      </div>

      {/* Etched Divider */}
      <div className="h-[2px] w-full shrink-0">
        <div className="h-[1px] bg-[#a0a0a0]" />
        <div className="h-[1px] bg-white" />
      </div>

      {/* Property Sheet Tabs & Body */}
      <div className="flex-1 min-h-0 flex flex-col p-3 overflow-hidden">
        <div className="flex items-end gap-0.5 pl-1 shrink-0">
          {(
            [
              ["submit", "Submit Feedback"],
              ["community", `Community Reports (${communityItems.length})`],
              ["mine", `My Submissions (${myItems.length})`],
            ] as const
          ).map(([id, label]) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`px-3 py-1 text-[11.5px] border border-b-0 ${
                  active
                    ? "bg-white border-[#adadad] font-semibold -mb-[1px] pb-[5px] z-10"
                    : "bg-[#e8e8e8] border-[#c4c4c4] text-[#333333] hover:bg-[#f2f2f2]"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="flex-1 min-h-0 bg-white border border-[#adadad] p-3.5 overflow-y-auto">
          {activeTab === "submit" ? (
            <form onSubmit={handleSubmit} className="max-w-2xl space-y-3">
              <Win32GroupBox title="1. Report Classification">
                <div className="flex flex-wrap items-center gap-4 text-[11.5px]">
                  {(
                    [
                      ["problem", "Problem / Bug"],
                      ["suggestion", "Suggestion"],
                      ["compliment", "Compliment"],
                    ] as const
                  ).map(([val, label]) => (
                    <label key={val} className="flex items-center gap-1.5">
                      <input
                        type="radio"
                        name="w32-fb-kind"
                        checked={kind === val}
                        onChange={() => setKind(val)}
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </Win32GroupBox>

              <Win32GroupBox title="2. Details & Diagnostics">
                <div className="space-y-2.5">
                  <label className="block space-y-1">
                    <span className="text-[11px] font-semibold">Component Category:</span>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full h-[24px] px-2 bg-white border border-[#ababab] text-[11.5px]"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1">
                    <span className="text-[11px] font-semibold">Summary Title:</span>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Short description of the issue or suggestion..."
                      className="w-full h-[24px] px-2 bg-white border border-[#ababab] text-[11.5px] focus:outline-none focus:border-[#0078d7]"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-[11px] font-semibold">Detailed Reproduction Notes:</span>
                    <textarea
                      rows={5}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Steps to reproduce or expected behavior..."
                      className="w-full p-2 bg-white border border-[#ababab] text-[11.5px] resize-y focus:outline-none focus:border-[#0078d7]"
                    />
                  </label>

                  <label className="flex items-center gap-2 text-[11.5px]">
                    <input
                      type="checkbox"
                      checked={attachDiagnostics}
                      onChange={(e) => setAttachDiagnostics(e.target.checked)}
                    />
                    <span>Attach Sodium Build {SODIUM_BUILD} diagnostic snapshot</span>
                  </label>
                </div>
              </Win32GroupBox>

              <div className="flex items-center justify-end gap-2">
                <Win32Button
                  onClick={() => {
                    setTitle("");
                    setDescription("");
                  }}
                >
                  Clear
                </Win32Button>
                <Win32Button type="submit" primary>
                  Submit Report
                </Win32Button>
              </div>
            </form>
          ) : (
            <div className="h-full flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Filter feedback type"
                    value={filterKind}
                    onChange={(e) => setFilterKind(e.target.value as "all" | FeedbackKind)}
                    className="h-[24px] px-2 bg-white border border-[#ababab] text-[11.5px]"
                  >
                    <option value="all">All Types</option>
                    <option value="problem">Problems</option>
                    <option value="suggestion">Suggestions</option>
                    <option value="compliment">Compliments</option>
                  </select>
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter reports..."
                    className="h-[24px] w-[180px] px-2 bg-white border border-[#ababab] text-[11.5px]"
                  />
                </div>
                <Win32Button onClick={() => setActiveTab("submit")}>+ New Report</Win32Button>
              </div>

              <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="border border-[#ababab] overflow-y-auto divide-y divide-[#eeeeee]">
                  {visibleList.map((item) => {
                    const selected = selectedEntry?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedId(item.id)}
                        style={{ background: selected ? "#cce8ff" : "transparent" }}
                        className="w-full p-2.5 text-left hover:bg-[#e5f3ff]"
                      >
                        <div className="flex items-center justify-between gap-2 text-[10.5px] text-[#555555]">
                          <span className="uppercase font-mono">{item.type}</span>
                          <span>+{item.votes} votes</span>
                        </div>
                        <div className="font-semibold text-[11.5px] text-[#111111] mt-0.5 line-clamp-2">
                          {item.title}
                        </div>
                        <div className="text-[10.5px] text-[#555555] mt-0.5">{item.category}</div>
                      </button>
                    );
                  })}
                  {visibleList.length === 0 && (
                    <div className="p-4 text-center text-[11.5px] text-[#666666]">
                      No feedback items in this view.
                    </div>
                  )}
                </div>

                <div className="border border-[#ababab] bg-[#fafafa] p-3 flex flex-col justify-between gap-3 overflow-y-auto">
                  {selectedEntry ? (
                    <>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 border-b border-[#dcdcdc] pb-1.5">
                          <span className="px-1.5 py-0.5 bg-[#eef3fa] border border-[#b5c7de] text-[10.5px] text-[#003399]">
                            {selectedEntry.status}
                          </span>
                          <span className="text-[10.5px] font-mono text-[#555555]">
                            {selectedEntry.category}
                          </span>
                        </div>
                        <h2 className="text-[13px] font-semibold text-[#111111]">
                          {selectedEntry.title}
                        </h2>
                        <p className="text-[11.5px] text-[#222222] whitespace-pre-wrap leading-relaxed select-text">
                          {selectedEntry.description}
                        </p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-[#dcdcdc]">
                        <span className="text-[11px] text-[#555555]">
                          Votes: <strong>{selectedEntry.votes}</strong>
                        </span>
                        <Win32Button
                          primary={!selectedEntry.upvotedByMe}
                          onClick={() => handleUpvote(selectedEntry)}
                        >
                          {selectedEntry.upvotedByMe ? "Upvoted ✓" : "Upvote (+1)"}
                        </Win32Button>
                      </div>
                    </>
                  ) : (
                    <div className="text-[11.5px] text-[#666666]">
                      Select an item from the list to inspect details.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Status Bar */}
      <div
        style={{ background: "#f0f0f0", borderTop: "1px solid #d4d4d4" }}
        className="h-[22px] px-3 flex items-center justify-between text-[11px] text-[#333333] shrink-0"
      >
        <span>Synced with Feedback Hub storage</span>
        <span className="font-mono">Build {SODIUM_BUILD}</span>
      </div>
    </div>
  );
};
