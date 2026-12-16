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

export const DEFAULT_WALLPAPER_ID = "placeholder";
export const SPOTLIGHT_COLLECTION_THEME_ID = "spotlight-collection";

export const WINDOWS_WALLPAPERS: WallpaperOption[] = [
  {
    id: "placeholder",
    label: "Placeholder",
    mode: "dark",
    image:
      "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image.png-a61S9iAC0SqZF83dC0yfSpL0QmdnAu.webp",
    accent: "#4cc2ff",
    taskbarBg: "bg-[#1c2026]/90",
    isDefault: true,
  },
  {
    id: "placeholder-light",
    label: "Placeholder Light",
    mode: "light",
    image:
      "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image.png-HJw5LfUMD7WPrKR2pwm4qPNuBNELcx.webp",
    accent: "#0067b8",
    taskbarBg: "bg-white/85",
  },
  {
    id: "sodium-server-2027",
    label: "Sodium Server 2027",
    mode: "dark",
    image: "/assets/aistudio/image_9c628196.png",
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
  if (current.id === DEFAULT_WALLPAPER_ID || current.id === "placeholder-light") {
    return mode === "light" ? "placeholder-light" : DEFAULT_WALLPAPER_ID;
  }
  const baseFamily = current.id.replace(/-(light|dark)$/, "");
  const candidateId = `${baseFamily}-${mode}`;
  if (WINDOWS_WALLPAPERS.some((w) => w.id === candidateId)) {
    return candidateId;
  }
  return current.id;
};
