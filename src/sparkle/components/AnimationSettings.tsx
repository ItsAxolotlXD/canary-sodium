import React from "react";
import { useSettings, type SystemSettings } from "../hooks/useSettings";

const options = [
  ["animateWindows", "Animate windows"],
  ["animateDock", "Animate dock"],
  ["animateDockFlyouts", "Animate dock flyout menus"],
  ["animateContextMenus", "Animate contextual menu"],
  ["animateWindowControls", "Animate controls elements inside windows"],
] as const;

export function AnimationSettings({ onBack }: { onBack?: () => void }) {
  const { settings, updateSetting, updateMultipleSettings } = useSettings();
  const allEnabled = !settings.reduceAllMotion && options.every(([key]) => settings[key]);
  const allDisabled = !settings.reduceAllMotion && options.every(([key]) => !settings[key]);
  const setAll = (enabled: boolean) => {
    const values = Object.fromEntries(options.map(([key]) => [key, enabled])) as Partial<SystemSettings>;
    updateMultipleSettings({ ...values, reduceAllMotion: false });
  };
  return (
    <div className="max-w-[780px] flex flex-col gap-5">
      {onBack && <button type="button" onClick={onBack} className="self-start underline">Back to Accessibility</button>}
      <div><h1 className="text-2xl font-semibold">Animations</h1><p className="mt-1 text-sm opacity-70">Choose which interface elements use animations.</p></div>
      {settings.reduceAllMotion && <p className="text-sm">Reduce all motion is enabled. Turn it off to use these animation settings.</p>}
      <fieldset className="flex flex-col gap-3"><legend className="font-semibold mb-3">Animation options</legend>
        {options.map(([key, label]) => <label key={key} className="flex items-center gap-3 cursor-pointer"><input type="checkbox" checked={Boolean(settings[key])} onChange={(event) => updateSetting(key, event.target.checked)} /> <span>{label}</span></label>)}
      </fieldset>
      <fieldset className="flex flex-col gap-3"><legend className="font-semibold mb-3">Presets</legend>
        <label className="flex items-center gap-3 cursor-pointer"><input type="radio" name="animation-preset" checked={allEnabled} onChange={() => setAll(true)} /> Adjust for best appearance</label>
        <label className="flex items-center gap-3 cursor-pointer"><input type="radio" name="animation-preset" checked={allDisabled} onChange={() => setAll(false)} /> Adjust for best performance</label>
      </fieldset>
    </div>
  );
}
