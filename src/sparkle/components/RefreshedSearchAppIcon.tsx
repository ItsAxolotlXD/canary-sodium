import React, { useState } from "react";
import { Search } from "lucide-react";
import { useSettings } from "../hooks/useSettings";

export const REFRESHED_SEARCH_ICON_URLS = {
  focused:
    "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Focused.png-C6h07cJuZkQ7qxr3AwmqXxINQya0tI.x-icon",
  light:
    "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Light.png-HoVpbl8N1AMI4rRIqBouhKXe4NoTxd.x-icon",
  dark: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Dark.png-5e1aw6TgUECnUtZ4mPQmegFRSvNg6x.x-icon",
} as const;

interface RefreshedSearchAppIconProps {
  className?: string;
  focused?: boolean;
  alt?: string;
}

export const RefreshedSearchAppIcon: React.FC<RefreshedSearchAppIconProps> = ({
  className = "w-8 h-8",
  focused = false,
  alt = "Advanced Search Features",
}) => {
  const { settings } = useSettings();
  const [hasError, setHasError] = useState(false);

  const isLightMode = settings.theme === "light";
  const src = focused
    ? REFRESHED_SEARCH_ICON_URLS.focused
    : isLightMode
      ? REFRESHED_SEARCH_ICON_URLS.light
      : REFRESHED_SEARCH_ICON_URLS.dark;

  if (hasError) {
    return (
      <span
        className={`${className} inline-flex items-center justify-center rounded-[22%] bg-[#0067b8]/15 dark:bg-[#4cc2ff]/18 text-[#0067b8] dark:text-[#4cc2ff] shrink-0`}
        aria-hidden={alt === "" ? true : undefined}
      >
        <Search className="w-[62%] h-[62%]" strokeWidth={2} />
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      aria-hidden={alt === "" ? true : undefined}
      draggable={false}
      onError={() => setHasError(true)}
      className={`${className} object-contain shrink-0 select-none pointer-events-none`}
    />
  );
};
