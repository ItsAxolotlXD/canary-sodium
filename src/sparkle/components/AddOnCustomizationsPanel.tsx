import React, { useEffect, useState } from "react";
import {
  AppWindow,
  Check,
  Code2,
  Copy,
  Download,
  LayoutGrid,
  MousePointerClick,
  PanelBottom,
  Puzzle,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Snowflake,
  Sparkles,
  Terminal,
  Upload,
} from "lucide-react";
import {
  ULTIMATE_LINUX_PRESETS,
  applyUltimatePreset,
  buildIconFilterString,
  exportUltimateConfigJson,
  hexToRgba,
  importUltimateConfigJson,
  resetUltimateCustomization,
  updateChristmasConfig,
  updateUltimateSection,
  useChristmasHoliday,
  useUltimateCustomization,
  type UltimateAppIconsConfig,
} from "../services/addOnStore";
import { START_APP_ICONS } from "./StartAppIcons";
import { showAppToast } from "../utils/toast";

export type AddOnCustomizerCategory =
  | "presets"
  | "taskbar"
  | "startMenu"
  | "controlCenter"
  | "widgets"
  | "contextMenu"
  | "searchMenu"
  | "appIcons"
  | "json";

interface AddOnCustomizationsPanelProps {
  variant: "odion" | "uwp";
  initialCategory?: AddOnCustomizerCategory;
}

const CATEGORY_TABS: readonly {
  id: AddOnCustomizerCategory;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "presets", label: "Linux Presets", icon: Terminal },
  { id: "taskbar", label: "Dockbar", icon: PanelBottom },
  { id: "startMenu", label: "Start Menu", icon: LayoutGrid },
  { id: "controlCenter", label: "Control Center", icon: SlidersHorizontal },
  { id: "widgets", label: "Widgets", icon: AppWindow },
  { id: "contextMenu", label: "Context Menu", icon: MousePointerClick },
  { id: "searchMenu", label: "Search Menu", icon: Search },
  { id: "appIcons", label: "App Icons", icon: Sparkles },
  { id: "json", label: "Import / Export", icon: Code2 },
];

export const AddOnCustomizationsPanel: React.FC<AddOnCustomizationsPanelProps> = ({
  variant,
  initialCategory = "presets",
}) => {
  const { config } = useUltimateCustomization();
  const { isInstalled: hasChristmas, config: christmasConfig } = useChristmasHoliday();
  const [activeTab, setActiveTab] = useState<AddOnCustomizerCategory>(initialCategory);
  const [jsonText, setJsonText] = useState(() => exportUltimateConfigJson());
  const [jsonError, setJsonError] = useState("");

  useEffect(() => {
    setActiveTab(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    if (activeTab === "json") {
      setJsonText(exportUltimateConfigJson());
      setJsonError("");
    }
  }, [activeTab, config]);

  const isUwp = variant === "uwp";
  const cardCls = isUwp
    ? "border border-black/15 bg-[#f9f9fb] text-[#111111]"
    : "rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-white/80 dark:bg-[#2c3037]/80";
  const accentBtnCls = isUwp
    ? "bg-[#5b2be0] hover:bg-[#491fc4] text-white"
    : "bg-[#0067b8] dark:bg-[#4cc2ff] hover:opacity-95 text-white dark:text-[#0b1116]";
  const secondaryBtnCls = isUwp
    ? "border border-black/25 bg-white hover:bg-black/[0.04] text-[#111111]"
    : "border border-black/15 dark:border-white/15 bg-black/[0.04] dark:bg-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.14]";
  const headingAccentCls = isUwp ? "text-[#5b2be0]" : "text-[#0067b8] dark:text-[#4cc2ff]";
  const mutedTextCls = isUwp ? "text-[#555555]" : "text-[#6b7280] dark:text-[#a1a1aa]";
  const borderCls = isUwp ? "border-black/15" : "border-black/[0.08] dark:border-white/[0.08]";

  const renderToggleRow = (
    label: string,
    description: string,
    checked: boolean,
    onToggle: () => void,
  ) => (
    <div
      className={`p-3.5 flex items-center justify-between gap-4 border-b last:border-b-0 ${borderCls}`}
    >
      <div className="min-w-0">
        <div className="text-[13.5px] font-medium">{label}</div>
        <div className={`text-[12px] mt-0.5 ${mutedTextCls}`}>{description}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={onToggle}
        className={`relative inline-flex items-center w-[42px] h-[22px] ${
          isUwp ? "rounded-none" : "rounded-full"
        } transition-colors cursor-pointer shrink-0 ${
          checked
            ? isUwp
              ? "bg-[#5b2be0] border border-transparent"
              : "bg-[#0067b8] dark:bg-[#4cc2ff] border border-transparent"
            : "bg-black/15 dark:bg-white/20 border border-black/25 dark:border-white/30"
        }`}
      >
        <span
          className={`block w-[14px] h-[14px] ${
            isUwp ? "rounded-none" : "rounded-full"
          } transition-transform ${
            checked
              ? isUwp
                ? "translate-x-[22px] bg-white"
                : "translate-x-[22px] bg-white dark:bg-[#0f172a]"
              : "translate-x-[3px] bg-white"
          }`}
        />
      </button>
    </div>
  );

  const renderSliderRow = (
    label: string,
    value: number,
    min: number,
    max: number,
    unit: string,
    onChange: (val: number) => void,
  ) => (
    <div className={`p-3.5 space-y-2 border-b last:border-b-0 ${borderCls}`}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-[13px] font-medium">{label}</span>
        <span className={`text-[12px] font-mono tabular-nums font-semibold ${headingAccentCls}`}>
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[#0078d4] cursor-pointer"
      />
    </div>
  );

  const renderColorRow = (label: string, value: string, onChange: (val: string) => void) => (
    <div
      className={`p-3.5 flex items-center justify-between gap-4 border-b last:border-b-0 ${borderCls}`}
    >
      <div className="min-w-0">
        <div className="text-[13px] font-medium">{label}</div>
        <div className={`text-[11.5px] font-mono ${mutedTextCls}`}>{value}</div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <input
          type="color"
          aria-label={`${label} picker`}
          value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : "#181c24"}
          onChange={(e) => onChange(e.target.value)}
          className="w-9 h-7 p-0 border border-black/20 cursor-pointer bg-transparent"
        />
        <input
          type="text"
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`w-24 h-7 px-2 text-[12px] font-mono border ${
            isUwp
              ? "border-black/25 bg-white text-[#111111]"
              : "rounded-[5px] border-black/15 dark:border-white/15 bg-black/[0.04] dark:bg-black/25"
          }`}
        />
      </div>
    </div>
  );

  const renderSegmentedRow = <T extends string>(
    label: string,
    current: T,
    options: readonly { value: T; label: string }[],
    onSelect: (value: T) => void,
  ) => (
    <div
      className={`p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b last:border-b-0 ${borderCls}`}
    >
      <span className="text-[13px] font-medium">{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => {
          const active = current === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onSelect(opt.value)}
              className={`h-7 px-2.5 text-[12px] font-medium cursor-pointer transition-colors ${
                isUwp ? "rounded-none" : "rounded-[5px]"
              } ${active ? `${accentBtnCls} border-none` : secondaryBtnCls}`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );

  const applyIconPreset = (preset: UltimateAppIconsConfig["shapePreset"]) => {
    const patchMap: Record<
      UltimateAppIconsConfig["shapePreset"],
      Partial<UltimateAppIconsConfig>
    > = {
      default: {
        shapePreset: "default",
        radiusPercent: 18,
        saturationPercent: 100,
        hueRotateDeg: 0,
        glowPercent: 0,
        showPlate: false,
      },
      squircle: {
        shapePreset: "squircle",
        radiusPercent: 28,
        saturationPercent: 112,
        hueRotateDeg: 0,
        glowPercent: 16,
        showPlate: true,
      },
      circle: {
        shapePreset: "circle",
        radiusPercent: 50,
        saturationPercent: 100,
        hueRotateDeg: 0,
        glowPercent: 0,
        showPlate: true,
      },
      sharp: {
        shapePreset: "sharp",
        radiusPercent: 0,
        saturationPercent: 105,
        hueRotateDeg: 0,
        glowPercent: 0,
        showPlate: true,
      },
      neon: {
        shapePreset: "neon",
        radiusPercent: 14,
        saturationPercent: 145,
        hueRotateDeg: 18,
        glowPercent: 60,
        showPlate: true,
      },
      monochrome: {
        shapePreset: "monochrome",
        radiusPercent: 18,
        saturationPercent: 55,
        hueRotateDeg: 0,
        glowPercent: 0,
        showPlate: true,
      },
      retro: {
        shapePreset: "retro",
        radiusPercent: 8,
        saturationPercent: 95,
        hueRotateDeg: 350,
        glowPercent: 0,
        showPlate: true,
      },
    };
    updateUltimateSection("appIcons", { enabled: true, ...patchMap[preset] });
  };

  return (
    <div className="space-y-5 pb-10" data-addon-customizer={variant}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2
            className={`text-[24px] font-semibold tracking-tight flex items-center gap-2 ${isUwp ? "font-light text-[#5b2be0]" : ""}`}
          >
            <Puzzle className={`w-5 h-5 ${headingAccentCls}`} />
            <span>Add-ons — Ultimate Customization Tool</span>
          </h2>
          <p className={`text-[12.5px] mt-0.5 ${mutedTextCls}`}>
            Deep Linux-inspired shell customization across Dockbar, Start Menu, Control Center,
            Widgets, Menus, and Icons.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetUltimateCustomization();
            showAppToast("Reset all Ultimate Customization Tool overrides", {
              appName: "Ultimate Customization Tool",
            });
          }}
          className={`h-8 px-3.5 text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0 self-start sm:self-auto ${
            isUwp ? "rounded-none" : "rounded-[6px]"
          } ${secondaryBtnCls}`}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset all tweaks</span>
        </button>
      </div>

      {/* Category Pills / Tabs */}
      <div
        className="flex flex-wrap gap-1.5"
        role="tablist"
        aria-label="Ultimate customization sections"
      >
        {CATEGORY_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`h-8 px-3 text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                isUwp ? "rounded-none" : "rounded-[6px]"
              } ${active ? `${accentBtnCls} border-none` : secondaryBtnCls}`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Presets & Global Tab */}
      {activeTab === "presets" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {ULTIMATE_LINUX_PRESETS.map((preset) => {
              const selected = config.activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    applyUltimatePreset(preset.id);
                    showAppToast(`Applied "${preset.name}" shell profile`, {
                      appName: "Ultimate Customization Tool",
                    });
                  }}
                  className={`p-4 text-left cursor-pointer transition-all flex flex-col justify-between gap-2.5 ${cardCls} ${
                    selected
                      ? isUwp
                        ? "ring-2 ring-[#5b2be0]"
                        : "ring-2 ring-[#0067b8] dark:ring-[#4cc2ff]"
                      : ""
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[14px] font-semibold">{preset.name}</span>
                      <span
                        className={`px-2 py-0.5 text-[10.5px] font-mono uppercase ${
                          isUwp
                            ? "bg-[#5b2be0]/10 text-[#5b2be0]"
                            : "rounded-[4px] bg-black/[0.06] dark:bg-white/[0.1]"
                        }`}
                      >
                        {preset.badge}
                      </span>
                    </div>
                    <p className={`text-[12px] mt-1 leading-relaxed ${mutedTextCls}`}>
                      {preset.subtitle}
                    </p>
                  </div>
                  <div
                    className={`text-[11.5px] font-semibold flex items-center gap-1 ${headingAccentCls}`}
                  >
                    {selected ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Active profile</span>
                      </>
                    ) : (
                      <span>Apply desktop preset</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className={cardCls}>
            <div
              className={`px-3.5 py-2.5 text-[12px] font-semibold uppercase tracking-wider border-b ${borderCls} ${mutedTextCls}`}
            >
              Global Shell Tweaks
            </div>
            {renderToggleRow(
              "Monospace shell typography",
              "Use crisp developer monospace typography across desktop dockbar, Start menu, and widgets (tiling WM feel)",
              config.global.fontMonoOverride,
              () =>
                updateUltimateSection("global", {
                  fontMonoOverride: !config.global.fontMonoOverride,
                }),
            )}
            {renderToggleRow(
              "Crisp window & panel outlines",
              "Highlight active desktop surfaces with sharp tiling-style accent borders",
              config.global.crispBorders,
              () =>
                updateUltimateSection("global", {
                  crispBorders: !config.global.crispBorders,
                }),
            )}
            {renderColorRow("Global OS override accent", config.global.customAccentColor, (val) =>
              updateUltimateSection("global", { customAccentColor: val }),
            )}
          </div>

          {hasChristmas && (
            <div className={cardCls}>
              <div
                className={`px-3.5 py-2.5 text-[12px] font-semibold uppercase tracking-wider border-b ${borderCls} flex items-center gap-2 ${headingAccentCls}`}
              >
                <Snowflake className="w-3.5 h-3.5" />
                <span>Christmas Holiday Celebration Pack Controls</span>
              </div>
              {renderToggleRow(
                "Enable Christmas Decorations",
                "Master switch for snowfall, top fairy lights, dockbar garland, and holiday badges",
                christmasConfig.enabled,
                () => updateChristmasConfig({ enabled: !christmasConfig.enabled }),
              )}
              {renderToggleRow(
                "Animated desktop snowfall",
                "Render gentle click-through snowflakes across the screen",
                christmasConfig.snowfall,
                () => updateChristmasConfig({ snowfall: !christmasConfig.snowfall }),
              )}
              {renderSegmentedRow(
                "Snowfall density",
                christmasConfig.snowDensity,
                [
                  { value: "light", label: "Light" },
                  { value: "cozy", label: "Cozy" },
                  { value: "blizzard", label: "Blizzard" },
                ],
                (val) => updateChristmasConfig({ snowDensity: val }),
              )}
              {renderToggleRow(
                "Top-edge twinkling fairy lights",
                "Warm festive multi-color string bulbs along the top viewport edge",
                christmasConfig.fairyLights,
                () => updateChristmasConfig({ fairyLights: !christmasConfig.fairyLights }),
              )}
              {renderToggleRow(
                "Dockbar holiday garland & corner ornaments",
                "Subtle pine & holly accents along the dockbar and desktop corners",
                christmasConfig.taskbarGarland,
                () =>
                  updateChristmasConfig({
                    taskbarGarland: !christmasConfig.taskbarGarland,
                    desktopOrnaments: !christmasConfig.taskbarGarland,
                  }),
              )}
            </div>
          )}
        </div>
      )}

      {/* Dockbar Tab */}
      {activeTab === "taskbar" && (
        <div className={cardCls}>
          {renderToggleRow(
            "Enable Dockbar customization",
            "Override Sodium dockbar geometry, glass blur, border, spacing, labels, and active indicator styling",
            config.taskbar.enabled,
            () => updateUltimateSection("taskbar", { enabled: !config.taskbar.enabled }),
          )}
          {renderSliderRow(
            "Dockbar thickness / height",
            config.taskbar.heightPx,
            36,
            72,
            "px",
            (val) => updateUltimateSection("taskbar", { enabled: true, heightPx: val }),
          )}
          {renderSliderRow("Corner radius", config.taskbar.cornerRadiusPx, 0, 24, "px", (val) =>
            updateUltimateSection("taskbar", { enabled: true, cornerRadiusPx: val }),
          )}
          {renderSliderRow("Floating edge gap", config.taskbar.floatingGapPx, 0, 24, "px", (val) =>
            updateUltimateSection("taskbar", { enabled: true, floatingGapPx: val }),
          )}
          {renderSliderRow("Background opacity", config.taskbar.bgOpacity, 10, 100, "%", (val) =>
            updateUltimateSection("taskbar", { enabled: true, bgOpacity: val }),
          )}
          {renderSliderRow("Backdrop blur", config.taskbar.blurPx, 0, 60, "px", (val) =>
            updateUltimateSection("taskbar", { enabled: true, blurPx: val }),
          )}
          {renderSliderRow("App icon gap", config.taskbar.iconGapPx, 2, 16, "px", (val) =>
            updateUltimateSection("taskbar", { enabled: true, iconGapPx: val }),
          )}
          {renderSliderRow("Border width", config.taskbar.borderWidthPx, 0, 3, "px", (val) =>
            updateUltimateSection("taskbar", { enabled: true, borderWidthPx: val }),
          )}
          {renderColorRow("Background color", config.taskbar.bgColor, (val) =>
            updateUltimateSection("taskbar", { enabled: true, bgColor: val }),
          )}
          {renderColorRow("Border color", config.taskbar.borderColor, (val) =>
            updateUltimateSection("taskbar", { enabled: true, borderColor: val }),
          )}
          {renderColorRow("Running indicator accent color", config.taskbar.accentColor, (val) =>
            updateUltimateSection("taskbar", { enabled: true, accentColor: val }),
          )}
          {renderSegmentedRow(
            "Running app indicator style",
            config.taskbar.indicatorStyle,
            [
              { value: "pill", label: "Pill" },
              { value: "dot", label: "Linux Dot" },
              { value: "underline", label: "Underline" },
              { value: "full-bar", label: "Full Bar" },
            ],
            (val) => updateUltimateSection("taskbar", { enabled: true, indicatorStyle: val }),
          )}
          {renderToggleRow(
            "Show window title labels on dockbar buttons",
            "Linux/XFCE-style expanded app labels alongside pinned & open dockbar buttons",
            config.taskbar.showLabels,
            () =>
              updateUltimateSection("taskbar", {
                enabled: true,
                showLabels: !config.taskbar.showLabels,
              }),
          )}
          {renderToggleRow(
            "Dockbar elevation shadow",
            "Render soft depth shadow beneath the dockbar surface",
            config.taskbar.shadowEnabled,
            () =>
              updateUltimateSection("taskbar", {
                enabled: true,
                shadowEnabled: !config.taskbar.shadowEnabled,
              }),
          )}
        </div>
      )}

      {/* Start Menu Tab */}
      {activeTab === "startMenu" && (
        <div className={cardCls}>
          {renderToggleRow(
            "Enable Start Menu customization",
            "Customize Start Menu width, height, glass transparency, grid columns, tile radius, and density",
            config.startMenu.enabled,
            () => updateUltimateSection("startMenu", { enabled: !config.startMenu.enabled }),
          )}
          {renderSliderRow("Menu width", config.startMenu.widthPx, 460, 960, "px", (val) =>
            updateUltimateSection("startMenu", { enabled: true, widthPx: val }),
          )}
          {renderSliderRow(
            "Maximum viewport height",
            config.startMenu.maxHeightVh,
            55,
            92,
            "vh",
            (val) => updateUltimateSection("startMenu", { enabled: true, maxHeightVh: val }),
          )}
          {renderSliderRow(
            "Panel corner radius",
            config.startMenu.cornerRadiusPx,
            0,
            28,
            "px",
            (val) => updateUltimateSection("startMenu", { enabled: true, cornerRadiusPx: val }),
          )}
          {renderSliderRow("App grid columns", config.startMenu.gridColumns, 4, 8, " cols", (val) =>
            updateUltimateSection("startMenu", { enabled: true, gridColumns: val }),
          )}
          {renderSliderRow(
            "Tile / button radius",
            config.startMenu.tileRadiusPx,
            0,
            20,
            "px",
            (val) => updateUltimateSection("startMenu", { enabled: true, tileRadiusPx: val }),
          )}
          {renderSliderRow("Background opacity", config.startMenu.bgOpacity, 15, 100, "%", (val) =>
            updateUltimateSection("startMenu", { enabled: true, bgOpacity: val }),
          )}
          {renderSliderRow("Backdrop blur", config.startMenu.blurPx, 0, 60, "px", (val) =>
            updateUltimateSection("startMenu", { enabled: true, blurPx: val }),
          )}
          {renderSliderRow("Border width", config.startMenu.borderWidthPx, 0, 3, "px", (val) =>
            updateUltimateSection("startMenu", { enabled: true, borderWidthPx: val }),
          )}
          {renderColorRow("Background color", config.startMenu.bgColor, (val) =>
            updateUltimateSection("startMenu", { enabled: true, bgColor: val }),
          )}
          {renderColorRow("Border color", config.startMenu.borderColor, (val) =>
            updateUltimateSection("startMenu", { enabled: true, borderColor: val }),
          )}
          {renderToggleRow(
            "Compact launcher density",
            "Reduce padding around pinned icons and app tiles for higher information density",
            config.startMenu.compactDensity,
            () =>
              updateUltimateSection("startMenu", {
                enabled: true,
                compactDensity: !config.startMenu.compactDensity,
              }),
          )}
          {renderToggleRow(
            "Hide Recommended / Recent files",
            "Show a clean app-drawer-only Start Menu like GNOME / Plasma Kickoff",
            config.startMenu.hideRecommended,
            () =>
              updateUltimateSection("startMenu", {
                enabled: true,
                hideRecommended: !config.startMenu.hideRecommended,
              }),
          )}
        </div>
      )}

      {/* Control Center Tab */}
      {activeTab === "controlCenter" && (
        <div className={cardCls}>
          {renderToggleRow(
            "Enable Control Center customization",
            "Tune the quick settings flyout dimensions, quick-action tile radii, blur, opacity, and colors",
            config.controlCenter.enabled,
            () =>
              updateUltimateSection("controlCenter", {
                enabled: !config.controlCenter.enabled,
              }),
          )}
          {renderSliderRow("Flyout width", config.controlCenter.widthPx, 300, 480, "px", (val) =>
            updateUltimateSection("controlCenter", { enabled: true, widthPx: val }),
          )}
          {renderSliderRow(
            "Flyout corner radius",
            config.controlCenter.cornerRadiusPx,
            0,
            24,
            "px",
            (val) => updateUltimateSection("controlCenter", { enabled: true, cornerRadiusPx: val }),
          )}
          {renderSliderRow(
            "Quick action tile radius",
            config.controlCenter.tileRadiusPx,
            0,
            20,
            "px",
            (val) => updateUltimateSection("controlCenter", { enabled: true, tileRadiusPx: val }),
          )}
          {renderSliderRow(
            "Background opacity",
            config.controlCenter.bgOpacity,
            15,
            100,
            "%",
            (val) => updateUltimateSection("controlCenter", { enabled: true, bgOpacity: val }),
          )}
          {renderSliderRow("Backdrop blur", config.controlCenter.blurPx, 0, 60, "px", (val) =>
            updateUltimateSection("controlCenter", { enabled: true, blurPx: val }),
          )}
          {renderColorRow("Background color", config.controlCenter.bgColor, (val) =>
            updateUltimateSection("controlCenter", { enabled: true, bgColor: val }),
          )}
          {renderColorRow("Active toggle accent", config.controlCenter.accentColor, (val) =>
            updateUltimateSection("controlCenter", { enabled: true, accentColor: val }),
          )}
          {renderColorRow("Border color", config.controlCenter.borderColor, (val) =>
            updateUltimateSection("controlCenter", { enabled: true, borderColor: val }),
          )}
          {renderToggleRow(
            "Compact quick-setting tiles",
            "Use slimmer control center button heights and tighter grid spacing",
            config.controlCenter.compactTiles,
            () =>
              updateUltimateSection("controlCenter", {
                enabled: true,
                compactTiles: !config.controlCenter.compactTiles,
              }),
          )}
        </div>
      )}

      {/* Widgets Tab */}
      {activeTab === "widgets" && (
        <div className={cardCls}>
          {renderToggleRow(
            "Enable Widgets Board customization",
            "Customize Widgets Dashboard width, card radii, frosted tint opacity, blur, and column layout",
            config.widgets.enabled,
            () => updateUltimateSection("widgets", { enabled: !config.widgets.enabled }),
          )}
          {renderSliderRow("Board width", config.widgets.widthPx, 520, 1100, "px", (val) =>
            updateUltimateSection("widgets", { enabled: true, widthPx: val }),
          )}
          {renderSliderRow(
            "Board corner radius",
            config.widgets.boardRadiusPx,
            0,
            24,
            "px",
            (val) => updateUltimateSection("widgets", { enabled: true, boardRadiusPx: val }),
          )}
          {renderSliderRow(
            "Widget card corner radius",
            config.widgets.cardRadiusPx,
            0,
            24,
            "px",
            (val) => updateUltimateSection("widgets", { enabled: true, cardRadiusPx: val }),
          )}
          {renderSliderRow(
            "Card background opacity",
            config.widgets.cardOpacity,
            15,
            100,
            "%",
            (val) => updateUltimateSection("widgets", { enabled: true, cardOpacity: val }),
          )}
          {renderSliderRow("Backdrop blur", config.widgets.blurPx, 0, 60, "px", (val) =>
            updateUltimateSection("widgets", { enabled: true, blurPx: val }),
          )}
          {renderColorRow("Board & card tint", config.widgets.bgTint, (val) =>
            updateUltimateSection("widgets", { enabled: true, bgTint: val }),
          )}
          {renderColorRow("Widget highlight accent", config.widgets.accentColor, (val) =>
            updateUltimateSection("widgets", { enabled: true, accentColor: val }),
          )}
          {renderSegmentedRow(
            "Widget card columns",
            config.widgets.columns,
            [
              { value: "auto", label: "Auto" },
              { value: "1", label: "1 Column" },
              { value: "2", label: "2 Columns" },
              { value: "3", label: "3 Columns" },
            ],
            (val) => updateUltimateSection("widgets", { enabled: true, columns: val }),
          )}
          {renderToggleRow(
            "Compact widget card spacing",
            "Tighten card padding and gaps inside the widgets feed",
            config.widgets.compactSpacing,
            () =>
              updateUltimateSection("widgets", {
                enabled: true,
                compactSpacing: !config.widgets.compactSpacing,
              }),
          )}
        </div>
      )}

      {/* Context Menu Tab */}
      {activeTab === "contextMenu" && (
        <div className={cardCls}>
          {renderToggleRow(
            "Enable Context Menu customization",
            "Override right-click desktop and window context menu width, item padding, blur, hover color, and border",
            config.contextMenu.enabled,
            () => updateUltimateSection("contextMenu", { enabled: !config.contextMenu.enabled }),
          )}
          {renderSliderRow("Menu width", config.contextMenu.widthPx, 190, 320, "px", (val) =>
            updateUltimateSection("contextMenu", { enabled: true, widthPx: val }),
          )}
          {renderSliderRow("Corner radius", config.contextMenu.cornerRadiusPx, 0, 20, "px", (val) =>
            updateUltimateSection("contextMenu", { enabled: true, cornerRadiusPx: val }),
          )}
          {renderSliderRow(
            "Menu item vertical padding",
            config.contextMenu.itemPaddingY,
            2,
            12,
            "px",
            (val) => updateUltimateSection("contextMenu", { enabled: true, itemPaddingY: val }),
          )}
          {renderSliderRow(
            "Background opacity",
            config.contextMenu.bgOpacity,
            20,
            100,
            "%",
            (val) => updateUltimateSection("contextMenu", { enabled: true, bgOpacity: val }),
          )}
          {renderSliderRow("Backdrop blur", config.contextMenu.blurPx, 0, 60, "px", (val) =>
            updateUltimateSection("contextMenu", { enabled: true, blurPx: val }),
          )}
          {renderSliderRow("Border width", config.contextMenu.borderWidthPx, 0, 3, "px", (val) =>
            updateUltimateSection("contextMenu", { enabled: true, borderWidthPx: val }),
          )}
          {renderColorRow("Background color", config.contextMenu.bgColor, (val) =>
            updateUltimateSection("contextMenu", { enabled: true, bgColor: val }),
          )}
          {renderColorRow("Item hover fill", config.contextMenu.hoverColor, (val) =>
            updateUltimateSection("contextMenu", { enabled: true, hoverColor: val }),
          )}
          {renderColorRow("Border color", config.contextMenu.borderColor, (val) =>
            updateUltimateSection("contextMenu", { enabled: true, borderColor: val }),
          )}
        </div>
      )}

      {/* Search Menu Tab */}
      {activeTab === "searchMenu" && (
        <div className={cardCls}>
          {renderToggleRow(
            "Enable Search Menu customization",
            "Style the Dockbar Search flyout width, input radius, frosted background, and result density",
            config.searchMenu.enabled,
            () => updateUltimateSection("searchMenu", { enabled: !config.searchMenu.enabled }),
          )}
          {renderSliderRow("Search panel width", config.searchMenu.widthPx, 480, 860, "px", (val) =>
            updateUltimateSection("searchMenu", { enabled: true, widthPx: val }),
          )}
          {renderSliderRow(
            "Panel corner radius",
            config.searchMenu.cornerRadiusPx,
            0,
            24,
            "px",
            (val) => updateUltimateSection("searchMenu", { enabled: true, cornerRadiusPx: val }),
          )}
          {renderSliderRow(
            "Search input box radius",
            config.searchMenu.inputRadiusPx,
            0,
            24,
            "px",
            (val) => updateUltimateSection("searchMenu", { enabled: true, inputRadiusPx: val }),
          )}
          {renderSliderRow("Background opacity", config.searchMenu.bgOpacity, 20, 100, "%", (val) =>
            updateUltimateSection("searchMenu", { enabled: true, bgOpacity: val }),
          )}
          {renderSliderRow("Backdrop blur", config.searchMenu.blurPx, 0, 60, "px", (val) =>
            updateUltimateSection("searchMenu", { enabled: true, blurPx: val }),
          )}
          {renderColorRow("Background color", config.searchMenu.bgColor, (val) =>
            updateUltimateSection("searchMenu", { enabled: true, bgColor: val }),
          )}
          {renderColorRow("Search highlight accent", config.searchMenu.accentColor, (val) =>
            updateUltimateSection("searchMenu", { enabled: true, accentColor: val }),
          )}
          {renderToggleRow(
            "Compact result rows",
            "Show tighter vertical spacing in search suggestions & launcher results",
            config.searchMenu.compactResults,
            () =>
              updateUltimateSection("searchMenu", {
                enabled: true,
                compactResults: !config.searchMenu.compactResults,
              }),
          )}
        </div>
      )}

      {/* App Icons Tab */}
      {activeTab === "appIcons" && (
        <div className="space-y-4">
          <div
            className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${cardCls}`}
          >
            <div>
              <div className="text-[13px] font-semibold">Live App Icon Theme Preview</div>
              <div className={`text-[12px] ${mutedTextCls}`}>
                Applies across Desktop, Dockbar, Start Menu, and Search results.
              </div>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              {[
                "app-file-explorer",
                "app-store",
                "app-project-odion",
                "app-calculator",
                "app-notes",
              ].map((id) => {
                const iconFn = START_APP_ICONS[id];
                const previewStyle: React.CSSProperties = config.appIcons.enabled
                  ? {
                      transform: `scale(${(config.appIcons.scalePercent / 100).toFixed(2)})`,
                      borderRadius: `${config.appIcons.radiusPercent}%`,
                      filter: buildIconFilterString(config.appIcons),
                      backgroundColor: config.appIcons.showPlate
                        ? hexToRgba(config.appIcons.plateColor, 82)
                        : "transparent",
                      border: config.appIcons.showPlate
                        ? `1px solid ${hexToRgba(config.appIcons.plateBorderColor, 40)}`
                        : "none",
                    }
                  : undefined;
                return (
                  <div
                    key={id}
                    style={previewStyle}
                    className="w-11 h-11 flex items-center justify-center transition-all"
                  >
                    {iconFn ? iconFn("w-7 h-7") : null}
                  </div>
                );
              })}
            </div>
          </div>

          <div className={cardCls}>
            {renderToggleRow(
              "Enable App Icon customization",
              "Apply custom icon scale, corner radius, color filters, neon glow, and Linux-style backdrop plates OS-wide",
              config.appIcons.enabled,
              () => updateUltimateSection("appIcons", { enabled: !config.appIcons.enabled }),
            )}
            {renderSegmentedRow(
              "Icon style preset",
              config.appIcons.shapePreset,
              [
                { value: "default", label: "Stock" },
                { value: "squircle", label: "Squircle" },
                { value: "circle", label: "Circle" },
                { value: "sharp", label: "Sharp" },
                { value: "neon", label: "Neon" },
                { value: "monochrome", label: "Nord/Mono" },
                { value: "retro", label: "Retro" },
              ],
              applyIconPreset,
            )}
            {renderSliderRow("Icon scale", config.appIcons.scalePercent, 75, 130, "%", (val) =>
              updateUltimateSection("appIcons", { enabled: true, scalePercent: val }),
            )}
            {renderSliderRow(
              "Icon container corner radius",
              config.appIcons.radiusPercent,
              0,
              50,
              "%",
              (val) => updateUltimateSection("appIcons", { enabled: true, radiusPercent: val }),
            )}
            {renderSliderRow(
              "Color saturation",
              config.appIcons.saturationPercent,
              0,
              200,
              "%",
              (val) => updateUltimateSection("appIcons", { enabled: true, saturationPercent: val }),
            )}
            {renderSliderRow("Hue rotation", config.appIcons.hueRotateDeg, 0, 360, "deg", (val) =>
              updateUltimateSection("appIcons", { enabled: true, hueRotateDeg: val }),
            )}
            {renderSliderRow("Glow intensity", config.appIcons.glowPercent, 0, 100, "%", (val) =>
              updateUltimateSection("appIcons", { enabled: true, glowPercent: val }),
            )}
            {renderToggleRow(
              "Show uniform Linux backdrop plate behind icons",
              "Wraps app icons in a matching rounded/sharp tile surface like Papirus / Tela icon packs",
              config.appIcons.showPlate,
              () =>
                updateUltimateSection("appIcons", {
                  enabled: true,
                  showPlate: !config.appIcons.showPlate,
                }),
            )}
            {renderColorRow("Plate background color", config.appIcons.plateColor, (val) =>
              updateUltimateSection("appIcons", { enabled: true, plateColor: val }),
            )}
            {renderColorRow("Plate & glow border color", config.appIcons.plateBorderColor, (val) =>
              updateUltimateSection("appIcons", { enabled: true, plateBorderColor: val }),
            )}
          </div>
        </div>
      )}

      {/* JSON Import / Export Tab */}
      {activeTab === "json" && (
        <div className={`p-4 space-y-3 ${cardCls}`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-[14px] font-semibold">Dotfile JSON Configuration</div>
              <div className={`text-[12px] ${mutedTextCls}`}>
                Export your entire Sodium shell rice or paste a shared JSON profile to apply
                immediately.
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  const fresh = exportUltimateConfigJson();
                  setJsonText(fresh);
                  navigator.clipboard?.writeText(fresh).catch(() => {});
                  showAppToast("Copied JSON config to clipboard", {
                    appName: "Ultimate Customization Tool",
                  });
                }}
                className={`h-8 px-3 text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                  isUwp ? "rounded-none" : "rounded-[5px]"
                } ${secondaryBtnCls}`}
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy JSON</span>
              </button>
              <button
                type="button"
                onClick={() => setJsonText(exportUltimateConfigJson())}
                className={`h-8 px-3 text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                  isUwp ? "rounded-none" : "rounded-[5px]"
                } ${secondaryBtnCls}`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          <textarea
            aria-label="Ultimate customization JSON configuration"
            value={jsonText}
            onChange={(e) => {
              setJsonText(e.target.value);
              if (jsonError) setJsonError("");
            }}
            rows={14}
            className={`w-full p-3 font-mono text-[12px] border outline-none ${
              isUwp
                ? "rounded-none border-black/25 bg-white text-[#111111]"
                : "rounded-[6px] border-black/15 dark:border-white/15 bg-black/[0.04] dark:bg-black/35"
            }`}
          />

          {jsonError && <div className="text-[12px] font-medium text-red-500">{jsonError}</div>}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                const res = importUltimateConfigJson(jsonText);
                if (!res.ok) {
                  setJsonError(res.error || "Invalid JSON configuration");
                  return;
                }
                setJsonError("");
                showAppToast("Applied imported JSON shell configuration", {
                  appName: "Ultimate Customization Tool",
                });
              }}
              className={`h-8 px-4 text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer border-none ${
                isUwp ? "rounded-none" : "rounded-[5px]"
              } ${accentBtnCls}`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Apply JSON config</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
