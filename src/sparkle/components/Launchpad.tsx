import React, { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { START_APPS } from "../data/startApps";
import { isAppUninstalled, useUninstalledAppIds } from "../services/appInstallStore";
import { useSettings } from "../hooks/useSettings";
import { StartMenuRouteIcon } from "./StartAppIcons";

interface LaunchpadProps {
  onLaunchRoute: (route: string) => void;
}

export const Launchpad: React.FC<LaunchpadProps> = ({ onLaunchRoute }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const { settings } = useSettings();
  const uninstalledAppIds = useUninstalledAppIds();

  useEffect(() => {
    const open = () => {
      setQuery("");
      setIsOpen(true);
    };
    window.addEventListener("sodium:open-launchpad", open);
    return () => window.removeEventListener("sodium:open-launchpad", open);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  const apps = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return START_APPS.filter((app) => {
      if (app.legacyHidden || (app.devOnly && !settings.developerMode)) return false;
      if (app.requiresSetting && !settings[app.requiresSetting]) return false;
      if (isAppUninstalled(app.id, uninstalledAppIds)) return false;
      if (!app.route && !app.externalUrl) return false;
      return (
        !normalizedQuery ||
        `${app.label} ${app.keywords}`.toLocaleLowerCase().includes(normalizedQuery)
      );
    });
  }, [query, settings, uninstalledAppIds]);

  if (!isOpen) return null;

  return (
    <div
      className="launchpad-overlay fixed inset-0 z-[100000] flex flex-col items-center overflow-hidden px-4 pb-8 pt-[3vh] text-white"
      style={{
        backdropFilter: "blur(18px) saturate(145%)",
        WebkitBackdropFilter: "blur(18px) saturate(145%)",
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) setIsOpen(false);
      }}
      role="presentation"
    >
      <section
        id="launchpad-dialog"
        aria-label="Launchpad"
        aria-modal="true"
        role="dialog"
        className="flex min-h-0 w-full max-w-5xl flex-1 flex-col items-center overflow-hidden bg-transparent text-white"
      >
        <div className="relative mb-6 w-full max-w-[420px] shrink-0 sm:mb-7">
          <label className="launchpad-search flex items-center gap-3 rounded-full border border-white/30 bg-white/20 px-5 py-3 pr-12 text-white shadow-lg backdrop-blur-2xl transition focus-within:bg-white/25 focus-within:ring-2 focus-within:ring-white/45">
            <Search className="size-4 shrink-0 text-white/80" aria-hidden="true" />
            <span className="sr-only">Search apps</span>
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search Applications"
              className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/70"
            />
          </label>
          <button
            type="button"
            aria-label="Close Launchpad"
            onClick={() => setIsOpen(false)}
            className="absolute right-3 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-white/75 transition hover:bg-white/20 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="launchpad-app-grid grid w-full max-w-[880px] min-h-0 grid-cols-3 content-start gap-x-2 gap-y-5 overflow-y-auto px-1 pb-6 text-center sm:grid-cols-4 sm:gap-x-5 sm:gap-y-7 md:grid-cols-5 lg:grid-cols-7 lg:gap-x-8">
          {apps.map((app) => (
            <button
              key={app.id}
              type="button"
              onClick={() => {
                setIsOpen(false);
                if (app.route) onLaunchRoute(app.route);
                else if (app.externalUrl)
                  window.open(app.externalUrl, "_blank", "noopener,noreferrer");
              }}
              className="group flex min-w-0 flex-col items-center gap-2 rounded-xl px-1 py-2 text-center transition duration-200 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <span className="launchpad-app-icon flex size-14 items-center justify-center overflow-hidden rounded-[17px] bg-white/15 p-1.5 shadow-[0_5px_14px_rgba(0,0,0,0.28)] transition duration-200 group-hover:-translate-y-1 group-hover:scale-105 sm:size-[68px] sm:rounded-[19px]">
                {app.route ? (
                  <StartMenuRouteIcon
                    route={app.route}
                    className="size-full shrink-0 object-contain"
                  />
                ) : (
                  <span className="text-lg font-semibold" aria-hidden="true">
                    {app.label.slice(0, 1)}
                  </span>
                )}
              </span>
              <span className="max-w-full text-[12px] leading-tight text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)] sm:text-[13px]">
                {app.label}
              </span>
            </button>
          ))}
          {apps.length === 0 && (
            <p className="col-span-full py-12 text-center text-sm text-white/85">No apps found</p>
          )}
        </div>
      </section>
    </div>
  );
};
