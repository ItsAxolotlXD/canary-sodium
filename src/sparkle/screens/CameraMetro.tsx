import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera as CameraIcon,
  Grid3X3,
  Images,
  Monitor,
  RefreshCw,
  RotateCw,
  Sparkles,
  Timer,
  Volume2,
  VolumeX,
} from "lucide-react";
import { galleryDB, type GalleryFolder, type GalleryMediaItem } from "../services/galleryStorage";
import { photosDB } from "../services/photosStorage";
import { showAppToast } from "../utils/toast";

interface CameraMetroProps {
  navigate: (route: string, state?: unknown) => void;
}

type AspectRatio = "16:9" | "4:3" | "1:1";
type CameraFilter = "none" | "vivid" | "mono" | "warm" | "cool";

const FILTER_STYLES: Record<CameraFilter, { label: string; css: string }> = {
  none: { label: "Natural", css: "none" },
  vivid: { label: "Vivid", css: "saturate(1.4) contrast(1.1)" },
  mono: { label: "Mono", css: "grayscale(1) contrast(1.15)" },
  warm: { label: "Warm", css: "sepia(0.25) saturate(1.2)" },
  cool: { label: "Cool", css: "saturate(1.1) hue-rotate(15deg) brightness(1.05)" },
};

export const CameraMetro: React.FC<CameraMetroProps> = ({ navigate }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const [isStreamActive, setIsStreamActive] = useState(false);
  const [isRequesting, setIsRequesting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("16:9");
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [timerSeconds, setTimerSeconds] = useState<number>(0);
  const [countdownValue, setCountdownValue] = useState<number>(0);
  const [isCountingDown, setIsCountingDown] = useState<boolean>(false);
  const [activeFilter, setActiveFilter] = useState<CameraFilter>("none");
  const [isShutterSoundOn, setIsShutterSoundOn] = useState<boolean>(true);
  const [isFlashing, setIsFlashing] = useState<boolean>(false);
  const [recentCapture, setRecentCapture] = useState<GalleryMediaItem | null>(null);
  const [cameraRollFolder, setCameraRollFolder] = useState<GalleryFolder | null>(null);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsStreamActive(false);
  }, []);

  const playShutterClick = useCallback(() => {
    if (!isShutterSoundOn || typeof window === "undefined") return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        void ctx.resume();
      }
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(1200, now);
      osc.frequency.exponentialRampToValueAtTime(120, now + 0.06);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.06);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.07);
    } catch {
      // Ignore audio failures in restricted environments
    }
  }, [isShutterSoundOn]);

  const startCamera = useCallback(async () => {
    stopStream();
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setErrorMessage("Camera hardware is unavailable in this browser session.");
      setIsStreamActive(false);
      return;
    }

    setIsRequesting(true);
    setErrorMessage(null);
    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode, width: { ideal: 1920 }, height: { ideal: 1080 } },
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: true });
      }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        void videoRef.current.play().catch(() => undefined);
      }
      setIsStreamActive(true);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to access camera permissions or device.";
      setErrorMessage(message);
      setIsStreamActive(false);
    } finally {
      setIsRequesting(false);
    }
  }, [facingMode, stopStream]);

  useEffect(() => {
    void startCamera();
    return () => {
      stopStream();
    };
  }, [startCamera, stopStream]);

  const executeCapture = useCallback(async () => {
    const videoEl = videoRef.current;
    if (!videoEl || !isStreamActive) {
      showAppToast("Camera viewfinder is not active yet", { appName: "Camera (Metro)" });
      return;
    }

    setIsFlashing(true);
    playShutterClick();
    window.setTimeout(() => setIsFlashing(false), 160);

    try {
      const vw = videoEl.videoWidth || 1280;
      const vh = videoEl.videoHeight || 720;
      let cropW = vw;
      let cropH = vh;

      if (aspectRatio === "1:1") {
        const size = Math.min(vw, vh);
        cropW = size;
        cropH = size;
      } else if (aspectRatio === "4:3") {
        cropW = (vh * 4) / 3;
        cropH = vh;
        if (cropW > vw) {
          cropW = vw;
          cropH = (vw * 3) / 4;
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = Math.round(cropW);
      canvas.height = Math.round(cropH);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      if (activeFilter !== "none") {
        ctx.filter = FILTER_STYLES[activeFilter].css;
      }
      if (facingMode === "user") {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(
        videoEl,
        (vw - cropW) / 2,
        (vh - cropH) / 2,
        cropW,
        cropH,
        0,
        0,
        canvas.width,
        canvas.height,
      );
      ctx.filter = "none";

      const dataUrl = canvas.toDataURL("image/jpeg", 0.94);
      const blob: Blob = await new Promise((resolve) => {
        canvas.toBlob((b) => resolve(b || new Blob()), "image/jpeg", 0.94);
      });

      let targetFolder = cameraRollFolder;
      if (!targetFolder) {
        const folders = await galleryDB.getFolders();
        let found = folders.find((f) => f.name.toLowerCase().includes("camera roll"));
        if (!found) {
          found = await galleryDB.createFolder("Camera Rolls");
        }
        targetFolder = found;
        setCameraRollFolder(found);
      }

      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, "0");
      const fileName = `WIN_${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}_Metro.jpg`;

      const galleryItem: GalleryMediaItem = {
        id: `cam-metro-${Date.now()}`,
        title: fileName,
        type: "image",
        url: dataUrl,
        blobData: blob,
        thumbnailUrl: dataUrl,
        mimeType: "image/jpeg",
        size: blob.size,
        dateAdded: now.toISOString(),
        year: now.getFullYear(),
        dimensions: { width: canvas.width, height: canvas.height },
        aspectRatio: canvas.width / Math.max(1, canvas.height),
        isFavorite: false,
        tags: ["Camera", "Metro", FILTER_STYLES[activeFilter].label],
        description: `Captured with Camera (Metro) (${canvas.width}x${canvas.height})`,
        source: "upload",
        folderId: targetFolder ? targetFolder.id : null,
      };

      await galleryDB.add(galleryItem);
      const capturedFile = new File([blob], fileName, { type: "image/jpeg" });
      await photosDB.importFiles([capturedFile], { folderId: "folder-pictures" });

      setRecentCapture(galleryItem);
      showAppToast("Saved capture to Photos & Camera Rolls", { appName: "Camera (Metro)" });
    } catch {
      showAppToast("Could not save camera capture", { appName: "Camera (Metro)" });
    }
  }, [activeFilter, aspectRatio, cameraRollFolder, facingMode, isStreamActive, playShutterClick]);

  const handleTriggerCapture = () => {
    if (isCountingDown) return;
    if (timerSeconds === 0) {
      void executeCapture();
      return;
    }
    setIsCountingDown(true);
    setCountdownValue(timerSeconds);
  };

  useEffect(() => {
    if (!isCountingDown) return;
    if (countdownValue <= 0) {
      setIsCountingDown(false);
      void executeCapture();
      return;
    }
    const id = window.setTimeout(() => {
      setCountdownValue((prev) => prev - 1);
    }, 1000);
    return () => window.clearTimeout(id);
  }, [countdownValue, executeCapture, isCountingDown]);

  const cycleTimer = () => {
    const order = [0, 3, 5, 10];
    const next = order[(order.indexOf(timerSeconds) + 1) % order.length];
    setTimerSeconds(next);
  };

  const cycleAspectRatio = () => {
    const order: AspectRatio[] = ["16:9", "4:3", "1:1"];
    setAspectRatio(order[(order.indexOf(aspectRatio) + 1) % order.length]);
  };

  const cycleFilter = () => {
    const order: CameraFilter[] = ["none", "vivid", "mono", "warm", "cool"];
    setActiveFilter(order[(order.indexOf(activeFilter) + 1) % order.length]);
  };

  return (
    <div
      data-testid="metro-app-camera"
      className="h-full w-full flex flex-col bg-black text-white select-none overflow-hidden rounded-none"
    >
      {/* Top Metro Header Strip */}
      <header className="shrink-0 px-6 py-3.5 bg-[#120416] border-b border-white/10 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-[#8c0095] flex items-center justify-center rounded-none">
            <CameraIcon className="w-4 h-4 text-white" />
          </div>
          <h1 className="text-2xl font-light tracking-tight text-white">Camera</h1>
          <span className="text-[11px] uppercase tracking-[0.15em] text-fuchsia-300 font-semibold">
            {aspectRatio} • {FILTER_STYLES[activeFilter].label}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate("/photos-metro")}
            className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider bg-white/10 hover:bg-white/20 text-white rounded-none flex items-center gap-1.5 cursor-pointer"
          >
            <Images className="w-3.5 h-3.5" />
            <span>Photos Metro</span>
          </button>
          <button
            type="button"
            onClick={() => navigate("/camera")}
            className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider bg-white/10 hover:bg-white/20 text-white rounded-none flex items-center gap-1.5 cursor-pointer"
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>Desktop Camera</span>
          </button>
        </div>
      </header>

      {/* Edge-to-Edge Live Viewfinder */}
      <div className="relative flex-1 min-h-0 flex items-center justify-center bg-black overflow-hidden">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          style={{
            filter: FILTER_STYLES[activeFilter].css,
            transform: facingMode === "user" ? "scaleX(-1)" : undefined,
          }}
          className="h-full w-full object-cover"
        />

        {showGrid && isStreamActive && (
          <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
            {Array.from({ length: 9 }).map((_, idx) => (
              <div key={idx} className="border border-white/15" />
            ))}
          </div>
        )}

        {isFlashing && <div className="pointer-events-none absolute inset-0 bg-white/80" />}

        {isCountingDown && countdownValue > 0 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/35">
            <span className="text-8xl font-light text-white">{countdownValue}</span>
          </div>
        )}

        {!isStreamActive && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center bg-[#09040b]">
            <CameraIcon className="w-14 h-14 text-[#8c0095]" />
            <p className="text-lg font-light text-white">
              {isRequesting
                ? "Starting Camera..."
                : errorMessage || "Camera viewfinder is waiting for permission."}
            </p>
            <button
              type="button"
              onClick={() => void startCamera()}
              className="px-4 py-2 bg-[#8c0095] hover:bg-[#a600b0] text-white text-xs font-semibold uppercase tracking-wider flex items-center gap-2 rounded-none cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Camera</span>
            </button>
          </div>
        )}

        {/* Recent Capture Thumbnail */}
        {recentCapture && (
          <button
            type="button"
            onClick={() => navigate("/photos-metro")}
            aria-label="Open recent photo in Photos Metro"
            className="absolute bottom-5 left-6 w-16 h-16 border-2 border-white bg-black overflow-hidden rounded-none cursor-pointer"
          >
            <img
              src={recentCapture.thumbnailUrl || recentCapture.url}
              alt={recentCapture.title}
              className="w-full h-full object-cover"
            />
          </button>
        )}
      </div>

      {/* Bottom Windows 8 Metro App Bar */}
      <footer className="shrink-0 px-6 py-4 bg-[#17071d] border-t border-white/15 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={cycleTimer}
            className="px-3 py-2 bg-white/10 hover:bg-white/20 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 rounded-none cursor-pointer"
          >
            <Timer className="w-4 h-4" />
            <span>{timerSeconds === 0 ? "Timer Off" : `${timerSeconds}s`}</span>
          </button>

          <button
            type="button"
            onClick={cycleAspectRatio}
            className="px-3 py-2 bg-white/10 hover:bg-white/20 text-xs font-semibold uppercase tracking-wider rounded-none cursor-pointer"
          >
            Ratio: {aspectRatio}
          </button>

          <button
            type="button"
            onClick={cycleFilter}
            className="px-3 py-2 bg-white/10 hover:bg-white/20 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 rounded-none cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>{FILTER_STYLES[activeFilter].label}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowGrid((prev) => !prev)}
            className={`px-3 py-2 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 rounded-none cursor-pointer ${
              showGrid ? "bg-[#8c0095] text-white" : "bg-white/10 text-white/80 hover:bg-white/20"
            }`}
          >
            <Grid3X3 className="w-4 h-4" />
            <span>Grid</span>
          </button>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsShutterSoundOn((prev) => !prev)}
            aria-label={isShutterSoundOn ? "Mute shutter sound" : "Enable shutter sound"}
            className="p-2.5 bg-white/10 hover:bg-white/20 rounded-none cursor-pointer"
          >
            {isShutterSoundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setFacingMode((prev) => (prev === "user" ? "environment" : "user"))}
            aria-label="Switch camera lens"
            className="p-2.5 bg-white/10 hover:bg-white/20 rounded-none cursor-pointer"
          >
            <RotateCw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleTriggerCapture}
            aria-label="Take photo"
            className="px-6 py-2.5 bg-[#8c0095] hover:bg-[#a600b0] text-white text-xs font-bold uppercase tracking-widest flex items-center gap-2 rounded-none cursor-pointer"
          >
            <CameraIcon className="w-4 h-4" />
            <span>Capture</span>
          </button>
        </div>
      </footer>
    </div>
  );
};
