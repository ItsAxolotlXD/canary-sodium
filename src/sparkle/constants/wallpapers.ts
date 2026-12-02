// @ts-nocheck -- ported as-is from the original Sparkle project, which was not written for this strict TypeScript setup.
export interface WallpaperOption {
  id: string;
  label: string;
  mode: "light" | "dark";
  image: string;
  accent: string;
  taskbarBg: string;
  isDefault?: boolean;
  isSpotlight?: boolean;
}

export const DEFAULT_WALLPAPER_ID = "sodium-server-2027";
export const SPOTLIGHT_COLLECTION_THEME_ID = "spotlight-collection";

export const WINDOWS_WALLPAPERS: WallpaperOption[] = [
  {
    id: "sodium-server-2027",
    label: "Sodium Server 2027",
    mode: "dark",
    image: "/assets/aistudio/image_9c628196.png",
    accent: "#4cc2ff",
    taskbarBg: "bg-[#1c2026]/90",
    isDefault: true,
  },
  {
    id: "waves-ocean-light",
    label: "Waves Ocean Light",
    mode: "light",
    image: "/__l5e/assets-v1/a019a795-0bee-4577-9bf5-17b8a18c8165/light_60c42542.jpg",
    accent: "#0067b8",
    taskbarBg: "bg-white/85",
  },
  {
    id: "waves-ocean-dark",
    label: "Waves Ocean Dark",
    mode: "dark",
    image: "/__l5e/assets-v1/6d43bd8b-5d34-4864-98e6-d54db09872d0/dark_0d3ad39a.jpg",
    accent: "#4cc2ff",
    taskbarBg: "bg-[#1c2026]/90",
  },
  {
    id: "waves-lavender-light",
    label: "Waves Lavender Light",
    mode: "light",
    image: "/__l5e/assets-v1/ff042012-d6db-428f-a541-9d00201531f4/01-Purple_LM-4K_e12d77d6.png",
    accent: "#0067b8",
    taskbarBg: "bg-white/85",
  },
  {
    id: "waves-lavender-dark",
    label: "Waves Lavender Dark",
    mode: "dark",
    image: "/__l5e/assets-v1/f32ee5e0-6360-405b-98da-cfaea3b9d78e/01-Purple_DM-4K_b8cfa939.png",
    accent: "#4cc2ff",
    taskbarBg: "bg-[#1c2026]/90",
  },
  {
    id: "waves-emerald-light",
    label: "Waves Emerald Light",
    mode: "light",
    image: "/__l5e/assets-v1/dcc5e35e-067a-48ea-9a35-45cb715575d6/02-Green_Blue_LM-4K_18e2263a.png",
    accent: "#0067b8",
    taskbarBg: "bg-white/85",
  },
  {
    id: "waves-emerald-dark",
    label: "Waves Emerald Dark",
    mode: "dark",
    image: "/__l5e/assets-v1/224d0957-f0f5-40cf-a813-d785fee48983/02-Green_Blue_DM-4K_ee0b7443.png",
    accent: "#4cc2ff",
    taskbarBg: "bg-[#1c2026]/90",
  },
  {
    id: "waves-fire-light",
    label: "Waves Fire Light",
    mode: "light",
    image:
      "/__l5e/assets-v1/2c108608-55cb-41a9-a59b-78aae9df8baa/04-Pink_Orange_LM-4K_2ba4977f.png",
    accent: "#0067b8",
    taskbarBg: "bg-white/85",
  },
  {
    id: "waves-fire-dark",
    label: "Waves Fire Dark",
    mode: "dark",
    image:
      "/__l5e/assets-v1/3eb2c150-3fa6-4afc-8233-19b0790273c5/04-Pink_Orange_DM-4K_4829cf04.png",
    accent: "#4cc2ff",
    taskbarBg: "bg-[#1c2026]/90",
  },
  {
    id: SPOTLIGHT_COLLECTION_THEME_ID,
    label: "Spotlight Collection",
    mode: "dark",
    image:
      "https://windows10spotlight.com/wp-content/uploads/2026/11/cd1c7235eb2abeed54f1175115966672.jpg",
    accent: "#4cc2ff",
    taskbarBg: "bg-[#1c2026]/90",
    isSpotlight: true,
  },
];

export const getWallpaperById = (id?: string | null): WallpaperOption => {
  return WINDOWS_WALLPAPERS.find((w) => w.id === id) || WINDOWS_WALLPAPERS[0];
};

export const getWallpaperForMode = (
  currentWallpaperId: string | undefined | null,
  mode: "light" | "dark",
): string => {
  if (currentWallpaperId === SPOTLIGHT_COLLECTION_THEME_ID) {
    return SPOTLIGHT_COLLECTION_THEME_ID;
  }
  const current = getWallpaperById(currentWallpaperId);
  if (current.id === DEFAULT_WALLPAPER_ID) {
    return DEFAULT_WALLPAPER_ID;
  }
  const baseFamily = current.id.replace(/-(light|dark)$/, "");
  const candidateId = `${baseFamily}-${mode}`;
  if (WINDOWS_WALLPAPERS.some((w) => w.id === candidateId)) {
    return candidateId;
  }
  return DEFAULT_WALLPAPER_ID;
};
