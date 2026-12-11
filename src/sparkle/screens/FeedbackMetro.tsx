import React, { useMemo, useState } from "react";
import {
  Activity,
  ArrowUp,
  CheckCircle2,
  Lightbulb,
  MessageSquare,
  Monitor,
  Plus,
  Send,
  Star,
  AlertCircle,
} from "lucide-react";
import { showAppToast } from "../utils/toast";

interface FeedbackMetroProps {
  navigate?: (route: string, state?: unknown) => void;
  routeState?: unknown;
}

type FeedbackKind = "suggestion" | "problem" | "compliment";
type FeedbackStatus = "We've got it" | "We're working on this" | "We've made improvements";
type FeedbackSection = "overview" | "submit" | "community" | "mine" | "diagnostics";

interface FeedbackComment {
  id: string;
  author: string;
  text: string;
  createdAt: number;
}

interface FeedbackEntry {
  id: string;
  type: FeedbackKind;
  title: string;
  description: string;
  category: string;
  status: FeedbackStatus;
  isPublic: boolean;
  votes: number;
  upvotedByMe?: boolean;
  comments: FeedbackComment[];
  createdAt: number;
  isMine: boolean;
}

interface CommunityInteractionState {
  upvotedIds: string[];
  reportedIds: string[];
  commentsById: Record<string, FeedbackComment[]>;
}

const USER_FEEDBACKS_KEY = "waves_user_feedbacks";
const COMMUNITY_INTERACTIONS_KEY = "sodium_community_feedback_interactions_v1";
const LOCAL_DIAGNOSTICS_KEY = "sodium_feedback_diagnostics_v1";

const CATEGORIES = [
  "Live TV & Watch",
  "Desktop & Dockbar",
  "Start Menu & Search",
  "Settings & Personalization",
  "Gallery & Photos",
  "Notes & Productivity",
  "Performance & Reliability",
  "Other",
];

const SEEDED_COMMUNITY: FeedbackEntry[] = [
  {
    id: "comm-1",
    type: "suggestion",
    title: "Add mini picture-in-picture playback when switching between desktop apps",
    description:
      "Having an automatic mini floating player while multitasking makes watching live streams effortless.",
    category: "Live TV & Watch",
    status: "We've made improvements",
    isPublic: true,
    votes: 4243,
    comments: [],
    createdAt: Date.now() - 86400000 * 12,
    isMine: false,
  },
  {
    id: "comm-2",
    type: "suggestion",
    title: "Support independent Metro full-screen apps alongside WinUI 3 desktop windows",
    description:
      "Launching full-screen Metro experiences for Photos, Watch, Camera, and Store completes the hybrid desktop workflow.",
    category: "Start Menu & Search",
    status: "We've made improvements",
    isPublic: true,
    votes: 2953,
    comments: [],
    createdAt: Date.now() - 86400000 * 7,
    isMine: false,
  },
  {
    id: "comm-3",
    type: "problem",
    title: "Dockbar widgets board occasionally takes an extra frame on cold open",
    description:
      "Pre-warming weather forecast cards before drawer open would make the animation instantaneous.",
    category: "Desktop & Dockbar",
    status: "We're working on this",
    isPublic: true,
    votes: 1482,
    comments: [],
    createdAt: Date.now() - 86400000 * 4,
    isMine: false,
  },
];

function loadUserFeedbacks(): FeedbackEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(USER_FEEDBACKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Partial<FeedbackEntry>[];
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item, idx) => ({
      id: item.id || `fb-metro-${idx}`,
      type:
        item.type === "problem" || item.type === "compliment" || item.type === "suggestion"
          ? item.type
          : "suggestion",
      title: item.title || "Untitled feedback",
      description: item.description || "",
      category: item.category || "Other",
      status: item.status || "We've got it",
      isPublic: Boolean(item.isPublic),
      votes: typeof item.votes === "number" ? item.votes : 1,
      upvotedByMe: item.upvotedByMe ?? true,
      comments: Array.isArray(item.comments) ? item.comments : [],
      createdAt: typeof item.createdAt === "number" ? item.createdAt : Date.now(),
      isMine: true,
    }));
  } catch {
    return [];
  }
}

function loadCommunityInteractions(): CommunityInteractionState {
  if (typeof window === "undefined") {
    return { upvotedIds: [], reportedIds: [], commentsById: {} };
  }
  try {
    const raw = localStorage.getItem(COMMUNITY_INTERACTIONS_KEY);
    if (!raw) return { upvotedIds: [], reportedIds: [], commentsById: {} };
    const parsed = JSON.parse(raw) as Partial<CommunityInteractionState>;
    return {
      upvotedIds: Array.isArray(parsed.upvotedIds) ? parsed.upvotedIds : [],
      reportedIds: Array.isArray(parsed.reportedIds) ? parsed.reportedIds : [],
      commentsById:
        parsed.commentsById && typeof parsed.commentsById === "object" ? parsed.commentsById : {},
    };
  } catch {
    return { upvotedIds: [], reportedIds: [], commentsById: {} };
  }
}

export const FeedbackMetro: React.FC<FeedbackMetroProps> = ({ navigate = () => {} }) => {
  const [section, setSection] = useState<FeedbackSection>("overview");
  const [userFeedbacks, setUserFeedbacks] = useState<FeedbackEntry[]>(() => loadUserFeedbacks());
  const [interactions, setInteractions] = useState<CommunityInteractionState>(() =>
    loadCommunityInteractions(),
  );

  const [kind, setKind] = useState<FeedbackKind>("suggestion");
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [title, setTitle] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [diagSavedAt, setDiagSavedAt] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(LOCAL_DIAGNOSTICS_KEY);
  });

  const communityEntries = useMemo(() => {
    const merged = [...userFeedbacks.filter((f) => f.isPublic), ...SEEDED_COMMUNITY];
    return merged.map((entry) => {
      const upvoted = interactions.upvotedIds.includes(entry.id) || Boolean(entry.upvotedByMe);
      const extraComments = interactions.commentsById[entry.id] || [];
      return {
        ...entry,
        upvotedByMe: upvoted,
        votes: entry.votes + (interactions.upvotedIds.includes(entry.id) ? 1 : 0),
        comments: [...entry.comments, ...extraComments],
      };
    });
  }, [interactions, userFeedbacks]);

  const handleToggleUpvote = (entryId: string) => {
    setInteractions((prev) => {
      const exists = prev.upvotedIds.includes(entryId);
      const next: CommunityInteractionState = {
        ...prev,
        upvotedIds: exists
          ? prev.upvotedIds.filter((id) => id !== entryId)
          : [...prev.upvotedIds, entryId],
      };
      try {
        localStorage.setItem(COMMUNITY_INTERACTIONS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleSubmitFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      showAppToast("Please enter a short summary before submitting", {
        appName: "Feedback (Metro)",
      });
      return;
    }

    const nextEntry: FeedbackEntry = {
      id: `fb-${Date.now()}`,
      type: kind,
      title: trimmedTitle,
      description: description.trim(),
      category,
      status: "We've got it",
      isPublic: true,
      votes: 1,
      upvotedByMe: true,
      comments: [],
      createdAt: Date.now(),
      isMine: true,
    };

    const nextList = [nextEntry, ...userFeedbacks];
    setUserFeedbacks(nextList);
    try {
      localStorage.setItem(USER_FEEDBACKS_KEY, JSON.stringify(nextList));
    } catch {
      // ignore storage errors
    }

    setTitle("");
    setDescription("");
    setSection("mine");
    showAppToast("Thank you! Your feedback has been submitted.", { appName: "Feedback (Metro)" });
  };

  const handleCaptureDiagnostics = () => {
    const stamp = new Date().toLocaleString();
    const payload = JSON.stringify({
      capturedAt: stamp,
      userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "Unknown",
      platform: "Sodium OS Metro",
    });
    try {
      localStorage.setItem(LOCAL_DIAGNOSTICS_KEY, payload);
    } catch {
      // ignore storage errors
    }
    setDiagSavedAt(payload);
    showAppToast("System diagnostics snapshot saved", { appName: "Feedback (Metro)" });
  };

  return (
    <div
      data-testid="metro-app-feedback"
      className="h-full w-full flex flex-col bg-[#120e1c] text-white select-none overflow-hidden rounded-none"
    >
      {/* Top Metro Purple Header */}
      <header className="shrink-0 px-6 md:px-10 pt-5 pb-4 bg-[#5133ab] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <MessageSquare className="w-7 h-7 text-white shrink-0" />
          <h1 className="text-[28px] leading-none font-light tracking-tight text-white">
            Feedback
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSection("submit")}
            className="px-3.5 py-2 bg-black/25 hover:bg-black/40 text-white text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 rounded-none cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Feedback</span>
          </button>
          <button
            type="button"
            onClick={() => navigate("/feedback")}
            className="px-3.5 py-2 bg-black/25 hover:bg-black/40 text-white text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 rounded-none cursor-pointer"
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>Desktop Hub</span>
          </button>
        </div>
      </header>

      {/* Metro Section Bar */}
      <nav className="shrink-0 px-6 md:px-10 py-3 bg-[#1a1429] border-b border-white/10 flex flex-wrap items-center gap-2">
        {(
          [
            { id: "overview", label: "Overview" },
            { id: "submit", label: "Submit" },
            { id: "community", label: "Community" },
            { id: "mine", label: `My Feedback (${userFeedbacks.length})` },
            { id: "diagnostics", label: "Diagnostics" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSection(tab.id)}
            className={`px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider rounded-none cursor-pointer transition-colors ${
              section === tab.id
                ? "bg-[#5133ab] text-white"
                : "bg-white/10 text-white/75 hover:bg-white/15 hover:text-white"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {/* Main Content */}
      <div className="flex-1 min-h-0 overflow-y-auto px-6 md:px-10 py-6">
        {section === "overview" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                type="button"
                onClick={() => {
                  setKind("suggestion");
                  setSection("submit");
                }}
                className="p-6 bg-[#5133ab] hover:bg-[#5f3ec4] text-left rounded-none cursor-pointer space-y-2"
              >
                <Lightbulb className="w-7 h-7 text-white" />
                <h2 className="text-xl font-light text-white">Suggest a feature</h2>
                <p className="text-xs text-white/80">
                  Share an idea to improve Sodium OS and Metro apps.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setKind("problem");
                  setSection("submit");
                }}
                className="p-6 bg-[#ac193d] hover:bg-[#c42149] text-left rounded-none cursor-pointer space-y-2"
              >
                <AlertCircle className="w-7 h-7 text-white" />
                <h2 className="text-xl font-light text-white">Report a problem</h2>
                <p className="text-xs text-white/80">
                  Let us know if something behaves unexpectedly.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setKind("compliment");
                  setSection("submit");
                }}
                className="p-6 bg-[#008299] hover:bg-[#0099b4] text-left rounded-none cursor-pointer space-y-2"
              >
                <Star className="w-7 h-7 text-white" />
                <h2 className="text-xl font-light text-white">Send a compliment</h2>
                <p className="text-xs text-white/80">Tell the team what you love in this build.</p>
              </button>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-widest text-white/60">
                Top Community Items
              </h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {communityEntries.slice(0, 4).map((entry) => (
                  <div
                    key={entry.id}
                    className="p-4 bg-[#1c162b] border border-white/10 flex items-start justify-between gap-4 rounded-none"
                  >
                    <div className="min-w-0 space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-purple-300">
                        {entry.type} • {entry.category}
                      </span>
                      <h4 className="text-sm font-semibold text-white">{entry.title}</h4>
                      <p className="text-xs text-white/70 line-clamp-2">{entry.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleUpvote(entry.id)}
                      className={`px-3 py-2 flex flex-col items-center shrink-0 rounded-none cursor-pointer ${
                        entry.upvotedByMe
                          ? "bg-[#5133ab] text-white"
                          : "bg-white/10 text-white/80 hover:bg-white/20"
                      }`}
                    >
                      <ArrowUp className="w-4 h-4" />
                      <span className="text-xs font-bold">{entry.votes}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {section === "submit" && (
          <form
            onSubmit={handleSubmitFeedback}
            className="max-w-2xl bg-[#1c162b] border border-white/15 p-6 space-y-5 rounded-none"
          >
            <h2 className="text-2xl font-light text-white">Submit your feedback</h2>

            <div className="flex flex-wrap gap-2">
              {(["suggestion", "problem", "compliment"] as const).map((itemKind) => (
                <button
                  key={itemKind}
                  type="button"
                  onClick={() => setKind(itemKind)}
                  className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider rounded-none cursor-pointer ${
                    kind === itemKind ? "bg-[#5133ab] text-white" : "bg-white/10 text-white/75"
                  }`}
                >
                  {itemKind}
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="metro-feedback-category"
                className="block text-xs font-semibold uppercase tracking-wider text-white/70"
              >
                Category
              </label>
              <select
                id="metro-feedback-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 bg-[#120e1c] border border-white/20 text-sm text-white rounded-none"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="metro-feedback-title"
                className="block text-xs font-semibold uppercase tracking-wider text-white/70"
              >
                Summary
              </label>
              <input
                id="metro-feedback-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Summarize your feedback..."
                className="w-full px-3 py-2 bg-[#120e1c] border border-white/20 text-sm text-white rounded-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="metro-feedback-details"
                className="block text-xs font-semibold uppercase tracking-wider text-white/70"
              >
                Details
              </label>
              <textarea
                id="metro-feedback-details"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add helpful context..."
                className="w-full px-3 py-2 bg-[#120e1c] border border-white/20 text-sm text-white rounded-none resize-none"
              />
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 bg-[#5133ab] hover:bg-[#6240c8] text-white text-xs font-bold uppercase tracking-wider flex items-center gap-2 rounded-none cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Submit Feedback</span>
            </button>
          </form>
        )}

        {(section === "community" || section === "mine") && (
          <div className="space-y-3">
            {(section === "mine" ? userFeedbacks : communityEntries).length === 0 ? (
              <div className="p-10 bg-[#1c162b] border border-white/10 text-center rounded-none">
                <p className="text-sm text-white/80">No feedback entries here yet.</p>
              </div>
            ) : (
              (section === "mine" ? userFeedbacks : communityEntries).map((entry) => (
                <div
                  key={entry.id}
                  className="p-5 bg-[#1c162b] border border-white/10 flex items-start justify-between gap-4 rounded-none"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-purple-300 font-semibold">
                      <span>{entry.type}</span>
                      <span>•</span>
                      <span>{entry.category}</span>
                      <span>•</span>
                      <span className="text-emerald-300">{entry.status}</span>
                    </div>
                    <h4 className="text-base font-semibold text-white">{entry.title}</h4>
                    {entry.description && (
                      <p className="text-xs text-white/75 leading-relaxed">{entry.description}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleUpvote(entry.id)}
                    className={`px-3 py-2 flex flex-col items-center shrink-0 rounded-none cursor-pointer ${
                      entry.upvotedByMe
                        ? "bg-[#5133ab] text-white"
                        : "bg-white/10 text-white/80 hover:bg-white/20"
                    }`}
                  >
                    <ArrowUp className="w-4 h-4" />
                    <span className="text-xs font-bold">{entry.votes}</span>
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {section === "diagnostics" && (
          <div className="max-w-xl bg-[#1c162b] border border-white/15 p-6 space-y-4 rounded-none">
            <div className="flex items-center gap-3">
              <Activity className="w-6 h-6 text-purple-300" />
              <h2 className="text-xl font-light text-white">Local System Diagnostics</h2>
            </div>
            <p className="text-xs text-white/75 leading-relaxed">
              Capture a local Sodium OS diagnostic snapshot to attach context alongside bug reports.
            </p>
            <button
              type="button"
              onClick={handleCaptureDiagnostics}
              className="px-4 py-2 bg-[#5133ab] hover:bg-[#6240c8] text-white text-xs font-bold uppercase tracking-wider rounded-none cursor-pointer"
            >
              Capture Snapshot
            </button>
            {diagSavedAt && (
              <div className="p-3 bg-black/30 border border-white/10 text-xs text-emerald-300 flex items-center gap-2 rounded-none">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span className="truncate">{diagSavedAt}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
