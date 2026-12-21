import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronRight,
  ExternalLink,
  FlaskConical,
  Info,
  Keyboard,
  Layers,
  LayoutGrid,
  Lightbulb,
  Palette,
  PanelBottom,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { Channel } from "../types";
import { AppSettingsPage } from "../components/AppSettingsPage";
import { DiscoverBasicShowcase } from "../components/DiscoverBasicShowcase";
import { START_APP_ICONS } from "../components/StartAppIcons";
import {
  DISCOVER_ALL_NAV_ORDER,
  DISCOVER_APPS_AZ,
  DISCOVER_TOPICS,
  type AppGuideCategory,
  type DiscoverAppGuideItem,
  type DiscoverGuideTopic,
} from "../data/discoverGuideData";
import { useSettings } from "../hooks/useSettings";
import { getAccountLabel, useAuthSession } from "../services/authSession";
import {
  resetAppPreferenceSection,
  updateAppPreferenceSection,
  useAppPreferences,
} from "../services/appPreferences";
import { showAppToast } from "../utils/toast";

interface HomePreviewProps {
  channels?: Channel[];
  onSelectChannel?: (channel: Channel) => void;
  navigate: (route: string, state?: Record<string, unknown>) => void;
  routeState?: { appSection?: string; sectionNonce?: number };
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  onClose?: () => void;
}

const WINUI_ENTER_EASE = [0.16, 1, 0.3, 1] as const;
const WINUI_EXIT_EASE = [0.4, 0, 1, 1] as const;

const APP_CATEGORIES: readonly ("All" | AppGuideCategory)[] = [
  "All",
  "System",
  "Productivity",
  "Media & Creative",
  "Web & Community",
];

function getTopicIcon(topicId: string): React.ReactNode {
  switch (topicId) {
    case "what-is-sodium":
      return <Info className="w-5 h-5" />;
    case "basic-start-menu":
      return <LayoutGrid className="w-5 h-5" />;
    case "basic-taskbar":
      return <PanelBottom className="w-5 h-5" />;
    case "basic-search":
      return <Search className="w-5 h-5" />;
    case "basic-task-view":
      return <Layers className="w-5 h-5" />;
    case "basic-control-center":
      return <SlidersHorizontal className="w-5 h-5" />;
    case "adv-design-principles":
      return <Palette className="w-5 h-5" />;
    case "adv-insider-program":
      return <FlaskConical className="w-5 h-5" />;
    default:
      return <BookOpen className="w-5 h-5" />;
  }
}

function getGuideItemMeta(id: string): { label: string; group: string } | null {
  if (id === "home") return { label: "Home", group: "Discover" };
  const topic = DISCOVER_TOPICS.find((t) => t.id === id);
  if (topic) return { label: topic.title, group: topic.group };
  const app = DISCOVER_APPS_AZ.find((a) => a.id === id);
  if (app) return { label: app.name, group: "Apps" };
  return null;
}

export const HomePreview: React.FC<HomePreviewProps> = ({
  navigate,
  routeState,
  searchQuery = "",
  onSearchChange,
  onClose,
}) => {
  const { settings } = useSettings();
  const homePrefs = useAppPreferences().home;
  const session = useAuthSession();
  const accountName = getAccountLabel(session) || "Sodium User";
  const reduceMotion = Boolean(settings.reduceAllMotion);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [selectedAppCategory, setSelectedAppCategory] = useState<"All" | AppGuideCategory>("All");

  const rawSection = routeState?.appSection || "home";
  const activeSection = rawSection === "top" ? "home" : rawSection;

  const scrollContainerToTop = () => {
    const scroller = rootRef.current?.closest(".window-content-area");
    if (scroller) {
      scroller.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    } else if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    }
  };

  useEffect(() => {
    scrollContainerToTop();
  }, [activeSection, routeState?.sectionNonce]);

  const openGuideSection = (sectionId: string) => {
    if (searchQuery && onSearchChange) {
      onSearchChange("");
    }
    navigate("/", { appSection: sectionId, sectionNonce: Date.now() });
  };

  const launchRoute = (route: string, state?: Record<string, unknown>) => {
    if (route === "/" && state?.appSection) {
      openGuideSection(String(state.appSection));
      return;
    }
    navigate(route, state);
  };

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const searchResults = useMemo(() => {
    if (!trimmedQuery) {
      return { topics: [] as DiscoverGuideTopic[], apps: [] as DiscoverAppGuideItem[] };
    }
    const topics = DISCOVER_TOPICS.filter((topic) => {
      const haystack = [
        topic.title,
        topic.subtitle,
        topic.summary,
        ...topic.highlights.map((h) => `${h.title} ${h.description}`),
        ...topic.steps.map((s) => `${s.title} ${s.detail}`),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(trimmedQuery);
    });

    const apps = DISCOVER_APPS_AZ.filter((app) => {
      const haystack = [
        app.name,
        app.category,
        app.tagline,
        app.overview,
        ...app.capabilities.map((c) => `${c.title} ${c.description}`),
        ...app.howToUse,
        ...app.tips,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(trimmedQuery);
    });

    return { topics, apps };
  }, [trimmedQuery]);

  const filteredHomeApps = useMemo(() => {
    if (selectedAppCategory === "All") return DISCOVER_APPS_AZ;
    return DISCOVER_APPS_AZ.filter((app) => app.category === selectedAppCategory);
  }, [selectedAppCategory]);

  const basicTopics = useMemo(() => DISCOVER_TOPICS.filter((topic) => topic.group === "Basic"), []);

  const advancedTopics = useMemo(
    () => DISCOVER_TOPICS.filter((topic) => topic.group === "Advanced"),
    [],
  );

  const activeTopic = useMemo(
    () => DISCOVER_TOPICS.find((t) => t.id === activeSection) || null,
    [activeSection],
  );

  const activeAppGuide = useMemo(
    () => DISCOVER_APPS_AZ.find((a) => a.id === activeSection) || null,
    [activeSection],
  );

  const { prevItem, nextItem } = useMemo(() => {
    const idx = DISCOVER_ALL_NAV_ORDER.indexOf(activeSection);
    if (idx === -1) return { prevItem: null, nextItem: null };
    const prevId = idx > 0 ? DISCOVER_ALL_NAV_ORDER[idx - 1] : null;
    const nextId = idx < DISCOVER_ALL_NAV_ORDER.length - 1 ? DISCOVER_ALL_NAV_ORDER[idx + 1] : null;
    return {
      prevItem: prevId ? { id: prevId, ...getGuideItemMeta(prevId)! } : null,
      nextItem: nextId ? { id: nextId, ...getGuideItemMeta(nextId)! } : null,
    };
  }, [activeSection]);

  const handleCloseDiscoverApp = () => {
    if (onClose) {
      onClose();
    } else {
      navigate("/live-tv");
    }
  };

  if (!settings.discoverFunctional) {
    return (
      <div
        ref={rootRef}
        style={{
          fontFamily: '"Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, sans-serif',
        }}
        className="w-full min-h-full flex items-center justify-center p-6 sm:p-10 text-[#111827] dark:text-[#f5f5f5] select-none"
      >
        <div className="w-full max-w-[460px] flex flex-col items-center text-center space-y-4">
          <div className="w-16 h-16 flex items-center justify-center">
            {START_APP_ICONS["app-home"]?.("w-14 h-14")}
          </div>
          <div className="space-y-2">
            <h1 className="text-[22px] sm:text-[24px] font-semibold tracking-tight leading-snug">
              Discover app is under major construction
            </h1>
            <p className="text-[13.5px] sm:text-[14px] text-black/70 dark:text-white/70 leading-relaxed">
              We&apos;re rebuilding Discover with WinUI design principles, a nice and modern look.
              Stay tuned for more updates
            </p>
          </div>
          <div className="pt-2">
            <button
              type="button"
              id="btn-discover-close-app"
              onClick={handleCloseDiscoverApp}
              className="sodium-glass-pill sodium-glass-pill--primary h-9 px-5 rounded-full bg-[#0078d4] hover:bg-[#106ebe] dark:bg-[#4cc2ff] dark:hover:bg-[#60cdff] text-white dark:text-[#0c141c] text-[13px] font-semibold inline-flex items-center justify-center transition-colors cursor-pointer border-0"
            >
              Close app
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (activeSection === "settings") {
    return (
      <div ref={rootRef} className="w-full min-h-full">
        <AppSettingsPage
          appName="Discover"
          versionLabel="Version: 27.vNext.0 · Sodium User Guide"
          className="px-4 sm:px-6 py-5 max-w-[760px] mx-auto"
          primaryCards={[
            {
              kind: "toggle",
              id: "home-hero-carousel",
              title: "Show featured guide banner",
              description: "Display the top welcome banner on the Discover Home page",
              checked: homePrefs.showHeroCarousel,
              onChange: () =>
                updateAppPreferenceSection("home", (p) => ({
                  ...p,
                  showHeroCarousel: !p.showHeroCarousel,
                })),
            },
            {
              kind: "toggle",
              id: "home-show-recommended",
              title: "Show keyboard shortcuts",
              description: "Include keyboard shortcut reference rows on feature and app pages",
              checked: homePrefs.showRecommended,
              onChange: () =>
                updateAppPreferenceSection("home", (p) => ({
                  ...p,
                  showRecommended: !p.showRecommended,
                })),
            },
          ]}
          moreAccordionTitle="Home layout blocks"
          moreAccordionDescription="Control which sections appear on the Discover Home overview"
          moreItems={[
            {
              id: "home-show-greeting",
              label: "Show personalized greeting on Home",
              checked: homePrefs.showGreeting,
              onChange: () =>
                updateAppPreferenceSection("home", (p) => ({
                  ...p,
                  showGreeting: !p.showGreeting,
                })),
            },
            {
              id: "home-show-quick-access",
              label: "Show Basics quick-start cards on Home",
              checked: homePrefs.showQuickAccess,
              onChange: () =>
                updateAppPreferenceSection("home", (p) => ({
                  ...p,
                  showQuickAccess: !p.showQuickAccess,
                })),
            },
          ]}
          aboutActions={[
            {
              label: "Open WinUI 3 Gallery",
              onClick: () => navigate("/winui-3"),
            },
            {
              label: "Open Project Odion",
              onClick: () => navigate("/project-odion"),
            },
            {
              label: "Give feedback",
              onClick: () => navigate("/feedback"),
            },
            {
              label: "Restore default Discover preferences",
              onClick: () => {
                resetAppPreferenceSection("home");
                showAppToast("Discover settings restored to defaults", { appName: "Discover" });
              },
            },
          ]}
        />
      </div>
    );
  }

  const cardSurfaceClass =
    "bg-white/70 dark:bg-white/[0.045] border border-black/[0.08] dark:border-white/[0.08]";
  const interactiveCardClass =
    "bg-white/70 hover:bg-white/95 dark:bg-white/[0.045] dark:hover:bg-white/[0.08] border border-black/[0.08] hover:border-black/[0.15] dark:border-white/[0.08] dark:hover:border-white/[0.16] transition-colors";
  const hairlineDividerClass = "divide-y divide-black/[0.06] dark:divide-white/[0.07]";
  const primaryButtonClass =
    "sodium-glass-pill sodium-glass-pill--primary h-9 px-4 rounded-full bg-[#0078d4] hover:bg-[#106ebe] dark:bg-[#4cc2ff] dark:hover:bg-[#60cdff] text-white dark:text-[#0c141c] text-[13px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer border-0 whitespace-nowrap shrink-0";
  const secondaryButtonClass =
    "sodium-glass-pill sodium-glass-pill--secondary h-9 px-4 rounded-full bg-white/80 hover:bg-white dark:bg-white/[0.08] dark:hover:bg-white/[0.13] border border-black/[0.1] dark:border-white/[0.12] text-[#111827] dark:text-white text-[13px] font-medium inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0";

  const renderPagerFooter = () => {
    if (!prevItem && !nextItem) return null;
    return (
      <div className="pt-4 border-t border-black/[0.07] dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
        {prevItem ? (
          <button
            type="button"
            onClick={() => openGuideSection(prevItem.id)}
            className={`px-3.5 py-2.5 rounded-[8px] flex items-center gap-2.5 text-left cursor-pointer ${interactiveCardClass}`}
          >
            <ArrowLeft className="w-4 h-4 text-black/60 dark:text-white/60 shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] text-black/55 dark:text-white/55">Previous</div>
              <div className="text-[13px] font-semibold text-[#111827] dark:text-white truncate">
                {prevItem.label}
              </div>
            </div>
          </button>
        ) : (
          <span />
        )}

        {nextItem && (
          <button
            type="button"
            onClick={() => openGuideSection(nextItem.id)}
            className={`px-3.5 py-2.5 rounded-[8px] flex items-center gap-2.5 text-right cursor-pointer ml-auto ${interactiveCardClass}`}
          >
            <div className="min-w-0">
              <div className="text-[11px] text-black/55 dark:text-white/55">Next</div>
              <div className="text-[13px] font-semibold text-[#111827] dark:text-white truncate">
                {nextItem.label}
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-black/60 dark:text-white/60 shrink-0" />
          </button>
        )}
      </div>
    );
  };

  return (
    <div
      ref={rootRef}
      style={{
        fontFamily: '"Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, sans-serif',
      }}
      className="w-full min-h-full text-[#111827] dark:text-[#f5f5f5] select-none"
    >
      <div className="w-full max-w-[940px] mx-auto px-5 sm:px-9 py-6 sm:py-8">
        {trimmedQuery ? (
          <motion.div
            key={`search-${trimmedQuery}`}
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={reduceMotion ? { duration: 0 } : { duration: 0.2, ease: WINUI_ENTER_EASE }}
            className="space-y-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[12px] text-black/55 dark:text-white/55">
                  Discover · Guide search
                </p>
                <h1 className="text-[24px] font-semibold tracking-tight text-balance">
                  Results for &ldquo;{searchQuery.trim()}&rdquo;
                </h1>
              </div>
              {onSearchChange && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  className={secondaryButtonClass}
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Clear search</span>
                </button>
              )}
            </div>

            {searchResults.topics.length === 0 && searchResults.apps.length === 0 ? (
              <div className={`rounded-[10px] p-8 text-center space-y-3 ${cardSurfaceClass}`}>
                <Search className="w-8 h-8 mx-auto text-black/45 dark:text-white/45" />
                <div className="space-y-1">
                  <h2 className="text-[16px] font-semibold">No matching guide entries</h2>
                  <p className="text-[13px] text-black/65 dark:text-white/65 max-w-[420px] mx-auto">
                    Try searching for an app like File Explorer, Notes, or Screenbox, or explore
                    Basic controls such as Dockbar and Task View.
                  </p>
                </div>
                {onSearchChange && (
                  <button
                    type="button"
                    onClick={() => onSearchChange("")}
                    className={primaryButtonClass}
                  >
                    <span>Back to guide</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-6">
                {searchResults.topics.length > 0 && (
                  <section className="space-y-2.5">
                    <h2 className="text-[14px] font-semibold text-black/75 dark:text-white/80">
                      Features & Concepts ({searchResults.topics.length})
                    </h2>
                    <div
                      className={`rounded-[8px] overflow-hidden ${cardSurfaceClass} ${hairlineDividerClass}`}
                    >
                      {searchResults.topics.map((topic) => (
                        <button
                          key={topic.id}
                          type="button"
                          onClick={() => openGuideSection(topic.id)}
                          className="w-full px-4 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-black/[0.03] dark:hover:bg-white/[0.04] transition-colors cursor-pointer border-0 bg-transparent"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div className="w-9 h-9 rounded-[6px] bg-black/[0.04] dark:bg-white/[0.06] text-[#111827]/85 dark:text-white/90 flex items-center justify-center shrink-0">
                              {getTopicIcon(topic.id)}
                            </div>
                            <div className="min-w-0">
                              <div className="text-[13.5px] font-semibold truncate">
                                {topic.title}
                              </div>
                              <div className="text-[12px] text-black/60 dark:text-white/60 truncate">
                                {topic.group} · {topic.summary}
                              </div>
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-black/45 dark:text-white/45 shrink-0" />
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                {searchResults.apps.length > 0 && (
                  <section className="space-y-2.5">
                    <h2 className="text-[14px] font-semibold text-black/75 dark:text-white/80">
                      Apps A–Z ({searchResults.apps.length})
                    </h2>
                    <div
                      className={`rounded-[8px] overflow-hidden ${cardSurfaceClass} ${hairlineDividerClass}`}
                    >
                      {searchResults.apps.map((app) => {
                        const renderIcon = START_APP_ICONS[app.startAppId];
                        return (
                          <button
                            key={app.id}
                            type="button"
                            onClick={() => openGuideSection(app.id)}
                            className="w-full px-4 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-black/[0.03] dark:hover:bg-white/[0.04] transition-colors cursor-pointer border-0 bg-transparent"
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div className="w-9 h-9 rounded-[6px] bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-center shrink-0">
                                {renderIcon ? renderIcon("w-6 h-6") : null}
                              </div>
                              <div className="min-w-0">
                                <div className="text-[13.5px] font-semibold truncate">
                                  {app.name}
                                </div>
                                <div className="text-[12px] text-black/60 dark:text-white/60 truncate">
                                  {app.category} · {app.tagline}
                                </div>
                              </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-black/45 dark:text-white/45 shrink-0" />
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}
              </div>
            )}
          </motion.div>
        ) : (
          <AnimatePresence mode="wait" initial={false} onExitComplete={scrollContainerToTop}>
            {activeSection === "home" && (
              <motion.div
                key="discover-home"
                initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={
                  reduceMotion
                    ? undefined
                    : {
                        opacity: 0,
                        y: -10,
                        transition: { duration: 0.11, ease: WINUI_EXIT_EASE },
                      }
                }
                transition={
                  reduceMotion ? { duration: 0 } : { duration: 0.28, ease: WINUI_ENTER_EASE }
                }
                className="space-y-8"
              >
                {/* Hero Banner */}
                {homePrefs.showHeroCarousel ? (
                  <section
                    className={`relative overflow-hidden rounded-[10px] p-6 sm:p-8 ${cardSurfaceClass}`}
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-12 -top-12 w-64 h-64 rounded-full bg-black/[0.03] dark:bg-white/[0.04] blur-3xl"
                    />
                    <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                      <div className="space-y-2.5 max-w-[580px]">
                        {homePrefs.showGreeting && (
                          <p className="text-[12.5px] font-medium text-black/60 dark:text-white/65">
                            Welcome, {accountName} · Sodium 27 Guide
                          </p>
                        )}
                        <h1 className="text-[26px] sm:text-[32px] font-semibold tracking-tight leading-[1.18] text-balance">
                          Everything you can do in Sodium
                        </h1>
                        <p className="text-[13.5px] sm:text-[14px] text-black/70 dark:text-white/75 leading-relaxed">
                          Explore how the Start menu, Dockbar, Aero Snap, Task View, and Control
                          center work together—plus step-by-step guides for all{" "}
                          <span className="tabular-nums font-medium">
                            {DISCOVER_APPS_AZ.length}
                          </span>{" "}
                          apps built into Sodium 27.
                        </p>
                        <div className="pt-2 flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => openGuideSection("what-is-sodium")}
                            className={primaryButtonClass}
                          >
                            <span>What is Sodium?</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openGuideSection("basic-start-menu")}
                            className={secondaryButtonClass}
                          >
                            <span>Start with Basics</span>
                          </button>
                        </div>
                      </div>

                      <div className="hidden sm:flex flex-col items-end justify-center shrink-0 text-right">
                        <div className="w-16 h-16 rounded-[12px] bg-white/85 dark:bg-white/[0.08] border border-black/[0.08] dark:border-white/[0.1] flex items-center justify-center shadow-xs">
                          {START_APP_ICONS["app-home"]?.("w-10 h-10")}
                        </div>
                        <span className="mt-2.5 text-[11.5px] text-black/55 dark:text-white/55 tabular-nums">
                          Build vNext · WinUI 3
                        </span>
                      </div>
                    </div>
                  </section>
                ) : (
                  <header className="space-y-1">
                    {homePrefs.showGreeting && (
                      <p className="text-[12.5px] font-medium text-black/60 dark:text-white/65">
                        Welcome, {accountName}
                      </p>
                    )}
                    <h1 className="text-[28px] font-semibold tracking-tight text-balance">
                      Discover Sodium 27
                    </h1>
                    <p className="text-[13.5px] text-black/65 dark:text-white/70">
                      WinUI 3 user handbook for desktop basics, built-in apps, and Insider tools.
                    </p>
                  </header>
                )}

                {/* Basics Quick Start */}
                {homePrefs.showQuickAccess && (
                  <section className="space-y-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <h2 className="text-[16px] font-semibold">Basic workspace controls</h2>
                      <span className="text-[12px] text-black/55 dark:text-white/55">
                        5 core guides
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {basicTopics.map((topic) => (
                        <button
                          key={topic.id}
                          type="button"
                          onClick={() => openGuideSection(topic.id)}
                          className={`rounded-[8px] p-4 flex items-start gap-3 text-left cursor-pointer ${interactiveCardClass}`}
                        >
                          <div className="w-9 h-9 rounded-[6px] bg-black/[0.04] dark:bg-white/[0.06] text-[#111827]/85 dark:text-white/90 flex items-center justify-center shrink-0">
                            {getTopicIcon(topic.id)}
                          </div>
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="text-[13.5px] font-semibold flex items-center justify-between gap-2">
                              <span className="truncate">{topic.title}</span>
                              <ChevronRight className="w-3.5 h-3.5 text-black/40 dark:text-white/40 shrink-0" />
                            </div>
                            <p className="text-[12px] text-black/65 dark:text-white/65 line-clamp-2 leading-snug">
                              {topic.summary}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                {/* Apps A-Z Directory */}
                <section className="space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-[16px] font-semibold">Apps A–Z</h2>
                      <p className="text-[12.5px] text-black/60 dark:text-white/60">
                        Select any app to view features, usage steps, and shortcuts
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1 p-1 rounded-[7px] bg-black/[0.04] dark:bg-white/[0.06]">
                      {APP_CATEGORIES.map((category) => {
                        const active = selectedAppCategory === category;
                        return (
                          <button
                            key={category}
                            type="button"
                            onClick={() => setSelectedAppCategory(category)}
                            className={`px-2.5 py-1 rounded-[5px] text-[12px] font-medium transition-colors cursor-pointer border-0 whitespace-nowrap shrink-0 ${
                              active
                                ? "bg-white dark:bg-[#2c3037] text-[#111827] dark:text-white shadow-xs"
                                : "bg-transparent text-black/65 dark:text-white/65 hover:text-black dark:hover:text-white"
                            }`}
                          >
                            {category}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {filteredHomeApps.map((app) => {
                      const renderIcon = START_APP_ICONS[app.startAppId];
                      return (
                        <button
                          key={app.id}
                          type="button"
                          onClick={() => openGuideSection(app.id)}
                          className={`rounded-[8px] p-3.5 flex items-start gap-3 text-left cursor-pointer ${interactiveCardClass}`}
                        >
                          <div className="w-10 h-10 rounded-[7px] bg-black/[0.035] dark:bg-white/[0.06] flex items-center justify-center shrink-0">
                            {renderIcon ? renderIcon("w-6 h-6") : null}
                          </div>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="text-[13.5px] font-semibold truncate">{app.name}</div>
                            <div className="text-[11.5px] text-black/55 dark:text-white/55">
                              {app.category}
                            </div>
                            <p className="text-[12px] text-black/70 dark:text-white/70 line-clamp-2 pt-0.5 leading-snug">
                              {app.tagline}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Advanced Guides Split */}
                <section className="space-y-3">
                  <h2 className="text-[16px] font-semibold">Advanced</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {advancedTopics.map((topic) => (
                      <button
                        key={topic.id}
                        type="button"
                        onClick={() => openGuideSection(topic.id)}
                        className={`rounded-[8px] p-5 flex items-start gap-3.5 text-left cursor-pointer ${interactiveCardClass}`}
                      >
                        <div className="w-10 h-10 rounded-[8px] bg-black/[0.04] dark:bg-white/[0.06] text-[#111827]/85 dark:text-white/90 flex items-center justify-center shrink-0">
                          {getTopicIcon(topic.id)}
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="text-[14px] font-semibold flex items-center justify-between gap-2">
                            <span>{topic.title}</span>
                            <ChevronRight className="w-4 h-4 text-black/45 dark:text-white/45 shrink-0" />
                          </div>
                          <p className="text-[12.5px] text-black/65 dark:text-white/65 leading-relaxed">
                            {topic.summary}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              </motion.div>
            )}

            {activeTopic && (
              <motion.div
                key={`topic-${activeTopic.id}`}
                initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={
                  reduceMotion
                    ? undefined
                    : {
                        opacity: 0,
                        y: -10,
                        transition: { duration: 0.11, ease: WINUI_EXIT_EASE },
                      }
                }
                transition={
                  reduceMotion ? { duration: 0 } : { duration: 0.28, ease: WINUI_ENTER_EASE }
                }
                className="space-y-7"
              >
                {/* Header */}
                <header className="space-y-3">
                  <div className="flex items-center gap-2 text-[12px] text-black/55 dark:text-white/55">
                    <button
                      type="button"
                      onClick={() => openGuideSection("home")}
                      className="hover:text-black dark:hover:text-white transition-colors cursor-pointer border-0 bg-transparent p-0 text-inherit"
                    >
                      Discover
                    </button>
                    <span aria-hidden="true">/</span>
                    <span>{activeTopic.subtitle}</span>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-[8px] bg-black/[0.045] dark:bg-white/[0.07] border border-black/[0.07] dark:border-white/[0.09] text-[#111827]/85 dark:text-white/90 flex items-center justify-center shrink-0 mt-0.5">
                      {getTopicIcon(activeTopic.id)}
                    </div>
                    <div className="space-y-1.5 min-w-0">
                      <h1 className="text-[26px] sm:text-[30px] font-semibold tracking-tight leading-tight text-balance">
                        {activeTopic.title}
                      </h1>
                      <p className="text-[14px] text-black/75 dark:text-white/75 leading-relaxed max-w-[700px]">
                        {activeTopic.summary}
                      </p>
                    </div>
                  </div>

                  {(activeTopic.actionLabel || activeTopic.secondaryActionLabel) && (
                    <div className="pt-1 flex flex-wrap items-center gap-2.5">
                      {activeTopic.actionLabel && activeTopic.actionRoute && (
                        <button
                          type="button"
                          onClick={() =>
                            launchRoute(activeTopic.actionRoute!, activeTopic.actionState)
                          }
                          className={primaryButtonClass}
                        >
                          <span>{activeTopic.actionLabel}</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {activeTopic.secondaryActionLabel && activeTopic.secondaryActionRoute && (
                        <button
                          type="button"
                          onClick={() =>
                            launchRoute(
                              activeTopic.secondaryActionRoute!,
                              activeTopic.secondaryActionState,
                            )
                          }
                          className={secondaryButtonClass}
                        >
                          <span>{activeTopic.secondaryActionLabel}</span>
                        </button>
                      )}
                    </div>
                  )}
                </header>

                {activeTopic.group === "Basic" && (
                  <DiscoverBasicShowcase key={activeTopic.id} topicId={activeTopic.id} />
                )}

                {/* Key Capabilities */}
                <section className="space-y-3">
                  <h2 className="text-[15.5px] font-semibold">Key capabilities</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {activeTopic.highlights.map((item) => (
                      <div
                        key={item.title}
                        className={`rounded-[8px] p-4 space-y-1.5 ${cardSurfaceClass}`}
                      >
                        <h3 className="text-[13.5px] font-semibold">{item.title}</h3>
                        <p className="text-[12.5px] text-black/70 dark:text-white/70 leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Step-by-Step Guide */}
                <section className="space-y-3">
                  <h2 className="text-[15.5px] font-semibold">How to use it</h2>
                  <div
                    className={`rounded-[8px] overflow-hidden ${cardSurfaceClass} ${hairlineDividerClass}`}
                  >
                    {activeTopic.steps.map((step, index) => (
                      <div key={step.title} className="px-4 py-3.5 flex items-start gap-3.5">
                        <span className="w-6 h-6 rounded-[5px] bg-black/[0.05] dark:bg-white/[0.08] text-[#111827]/80 dark:text-white/85 text-[12px] font-semibold tabular-nums flex items-center justify-center shrink-0 mt-0.5">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <div className="space-y-0.5 min-w-0">
                          <div className="text-[13.5px] font-semibold">{step.title}</div>
                          <p className="text-[12.5px] text-black/70 dark:text-white/70 leading-relaxed">
                            {step.detail}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Keyboard Shortcuts */}
                {homePrefs.showRecommended &&
                  activeTopic.shortcuts &&
                  activeTopic.shortcuts.length > 0 && (
                    <section className="space-y-3">
                      <div className="flex items-center gap-2">
                        <Keyboard className="w-4 h-4 text-black/60 dark:text-white/60" />
                        <h2 className="text-[15.5px] font-semibold">Shortcuts & gestures</h2>
                      </div>
                      <div
                        className={`rounded-[8px] overflow-hidden ${cardSurfaceClass} ${hairlineDividerClass}`}
                      >
                        {activeTopic.shortcuts.map((sc) => (
                          <div
                            key={`${sc.keys.join("+")}-${sc.action}`}
                            className="px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                          >
                            <span className="text-[13px] text-black/80 dark:text-white/80">
                              {sc.action}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              {sc.keys.map((keyLabel, kIdx) => (
                                <React.Fragment key={`${keyLabel}-${kIdx}`}>
                                  {kIdx > 0 && (
                                    <span className="text-[11px] text-black/45 dark:text-white/45">
                                      +
                                    </span>
                                  )}
                                  <kbd className="px-2 py-0.5 rounded-[4px] bg-white dark:bg-[#2a2e36] border border-black/15 dark:border-white/15 font-mono text-[11.5px] font-medium text-[#111827] dark:text-white">
                                    {keyLabel}
                                  </kbd>
                                </React.Fragment>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                {renderPagerFooter()}
              </motion.div>
            )}

            {activeAppGuide && (
              <motion.div
                key={`app-${activeAppGuide.id}`}
                initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={
                  reduceMotion
                    ? undefined
                    : {
                        opacity: 0,
                        y: -10,
                        transition: { duration: 0.11, ease: WINUI_EXIT_EASE },
                      }
                }
                transition={
                  reduceMotion ? { duration: 0 } : { duration: 0.28, ease: WINUI_ENTER_EASE }
                }
                className="space-y-7"
              >
                {/* App Header */}
                <header className="space-y-3">
                  <div className="flex items-center gap-2 text-[12px] text-black/55 dark:text-white/55">
                    <button
                      type="button"
                      onClick={() => openGuideSection("home")}
                      className="hover:text-black dark:hover:text-white transition-colors cursor-pointer border-0 bg-transparent p-0 text-inherit"
                    >
                      Discover
                    </button>
                    <span aria-hidden="true">/</span>
                    <span>Apps</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeAppGuide.category}</span>
                    {activeAppGuide.devOnly && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Developer mode</span>
                      </>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-4 min-w-0">
                      <div className="w-14 h-14 rounded-[10px] bg-white/80 dark:bg-white/[0.07] border border-black/[0.08] dark:border-white/[0.1] flex items-center justify-center shrink-0">
                        {START_APP_ICONS[activeAppGuide.startAppId]?.("w-9 h-9")}
                      </div>
                      <div className="min-w-0 space-y-1">
                        <h1 className="text-[26px] sm:text-[30px] font-semibold tracking-tight leading-tight">
                          {activeAppGuide.name}
                        </h1>
                        <p className="text-[13.5px] text-black/65 dark:text-white/70">
                          {activeAppGuide.tagline}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {activeAppGuide.externalUrl ? (
                        <a
                          href={activeAppGuide.externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`${primaryButtonClass} no-underline`}
                        >
                          <span>Open {activeAppGuide.name}</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : activeAppGuide.route && activeAppGuide.route !== "/" ? (
                        <button
                          type="button"
                          onClick={() => navigate(activeAppGuide.route!)}
                          className={primaryButtonClass}
                        >
                          <span>Open {activeAppGuide.name}</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openGuideSection("home")}
                          className={secondaryButtonClass}
                        >
                          <span>Browse Home</span>
                        </button>
                      )}
                    </div>
                  </div>
                </header>

                {/* Overview */}
                <section className={`rounded-[8px] p-5 ${cardSurfaceClass}`}>
                  <p className="text-[13.5px] text-black/80 dark:text-white/85 leading-relaxed">
                    {activeAppGuide.overview}
                  </p>
                </section>

                {/* Capabilities */}
                <section className="space-y-3">
                  <h2 className="text-[15.5px] font-semibold">What you can do</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {activeAppGuide.capabilities.map((cap) => (
                      <div
                        key={cap.title}
                        className={`rounded-[8px] p-4 space-y-1.5 ${cardSurfaceClass}`}
                      >
                        <h3 className="text-[13.5px] font-semibold">{cap.title}</h3>
                        <p className="text-[12.5px] text-black/70 dark:text-white/70 leading-relaxed">
                          {cap.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Step-by-step usage */}
                <section className="space-y-3">
                  <h2 className="text-[15.5px] font-semibold">How to use {activeAppGuide.name}</h2>
                  <div
                    className={`rounded-[8px] overflow-hidden ${cardSurfaceClass} ${hairlineDividerClass}`}
                  >
                    {activeAppGuide.howToUse.map((stepText, idx) => (
                      <div key={stepText} className="px-4 py-3.5 flex items-start gap-3.5">
                        <span className="w-6 h-6 rounded-[5px] bg-black/[0.05] dark:bg-white/[0.08] text-[#111827]/80 dark:text-white/85 text-[12px] font-semibold tabular-nums flex items-center justify-center shrink-0 mt-0.5">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <p className="text-[13px] text-black/80 dark:text-white/80 leading-relaxed">
                          {stepText}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Tips */}
                {activeAppGuide.tips.length > 0 && (
                  <section className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Lightbulb className="w-4 h-4 text-black/65 dark:text-white/70" />
                      <h2 className="text-[15.5px] font-semibold">Tips</h2>
                    </div>
                    <div
                      className={`rounded-[8px] overflow-hidden ${cardSurfaceClass} ${hairlineDividerClass}`}
                    >
                      {activeAppGuide.tips.map((tip) => (
                        <div
                          key={tip}
                          className="px-4 py-3 text-[13px] text-black/75 dark:text-white/75 leading-relaxed"
                        >
                          {tip}
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* Shortcuts */}
                {homePrefs.showRecommended &&
                  activeAppGuide.shortcuts &&
                  activeAppGuide.shortcuts.length > 0 && (
                    <section className="space-y-3">
                      <div className="flex items-center gap-2">
                        <Keyboard className="w-4 h-4 text-black/60 dark:text-white/60" />
                        <h2 className="text-[15.5px] font-semibold">Keyboard shortcuts</h2>
                      </div>
                      <div
                        className={`rounded-[8px] overflow-hidden ${cardSurfaceClass} ${hairlineDividerClass}`}
                      >
                        {activeAppGuide.shortcuts.map((sc) => (
                          <div
                            key={`${sc.keys.join("+")}-${sc.action}`}
                            className="px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                          >
                            <span className="text-[13px] text-black/80 dark:text-white/80">
                              {sc.action}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              {sc.keys.map((keyLabel, kIdx) => (
                                <React.Fragment key={`${keyLabel}-${kIdx}`}>
                                  {kIdx > 0 && (
                                    <span className="text-[11px] text-black/45 dark:text-white/45">
                                      +
                                    </span>
                                  )}
                                  <kbd className="px-2 py-0.5 rounded-[4px] bg-white dark:bg-[#2a2e36] border border-black/15 dark:border-white/15 font-mono text-[11.5px] font-medium text-[#111827] dark:text-white">
                                    {keyLabel}
                                  </kbd>
                                </React.Fragment>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                {renderPagerFooter()}
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
};
