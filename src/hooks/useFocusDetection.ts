import { useEffect, useRef, useState, useCallback } from "react";

export type FocusState = "idle" | "focused" | "distracted" | "absent" | "loading" | "error";

interface Options {
  enabled: boolean;
  /** Seconds of no-face before declaring "absent" / distracted. */
  absenceThresholdSec?: number;
  /** Seconds of continuous presence required to mark focused again. */
  recoveryThresholdSec?: number;
  /** Sampling interval in ms. */
  sampleIntervalMs?: number;
  onDistracted?: () => void;
  onFocused?: () => void;
}

// Browser FaceDetector typings (Shape Detection API, Chromium-based)
declare global {
  interface Window {
    FaceDetector?: any;
  }
}

/**
 * Lightweight focus detection using webcam + native FaceDetector when available,
 * with a skin-tone heuristic fallback. Runs entirely in-browser; no data leaves the device.
 */
export function useFocusDetection({
  enabled,
  absenceThresholdSec = 6,
  recoveryThresholdSec = 3,
  sampleIntervalMs = 1500,
  onDistracted,
  onFocused,
}: Options) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectorRef = useRef<any>(null);
  const lastSeenRef = useRef<number>(Date.now());
  const presentSinceRef = useRef<number | null>(null);
  const intervalRef = useRef<number | null>(null);
  const isDistractedRef = useRef<boolean>(false);
  const distractionCountRef = useRef<number>(0);

  const [state, setState] = useState<FocusState>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [distractionCount, setDistractionCount] = useState(0);

  // Setup webcam
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    setState("loading");
    setErrorMessage(null);

    const start = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 320, height: 240, facingMode: "user" },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        if (window.FaceDetector) {
          try {
            detectorRef.current = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 1 });
          } catch {
            detectorRef.current = null;
          }
        }
        lastSeenRef.current = Date.now();
        presentSinceRef.current = Date.now();
        setState("focused");
      } catch (err: any) {
        setState("error");
        setErrorMessage(err?.message || "Camera unavailable");
      }
    };
    start();

    return () => {
      cancelled = true;
      if (intervalRef.current) window.clearInterval(intervalRef.current);
      intervalRef.current = null;
      streamRef.current?.getTracks().forEach(t => t.stop());
      streamRef.current = null;
      detectorRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
      isDistractedRef.current = false;
      presentSinceRef.current = null;
      setState("idle");
    };
  }, [enabled]);

  // Fallback heuristic: count skin-tone pixels in the central region
  const detectViaPixels = useCallback((): boolean => {
    const video = videoRef.current;
    if (!video || video.readyState < 2) return false;
    if (!canvasRef.current) canvasRef.current = document.createElement("canvas");
    const canvas = canvasRef.current;
    const w = 64, h = 48;
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return false;
    try {
      ctx.drawImage(video, 0, 0, w, h);
      const { data } = ctx.getImageData(w * 0.2, h * 0.15, w * 0.6, h * 0.7);
      let skin = 0, total = data.length / 4;
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i], g = data[i + 1], b = data[i + 2];
        // Simple skin-tone heuristic
        if (r > 80 && g > 40 && b > 20 && r > g && r > b && Math.abs(r - g) > 12) {
          skin++;
        }
      }
      return skin / total > 0.12;
    } catch {
      return false;
    }
  }, []);

  // Sampling loop
  useEffect(() => {
    if (!enabled || state === "error" || state === "idle") return;

    const tick = async () => {
      const video = videoRef.current;
      if (!video || video.readyState < 2) return;

      let facePresent = false;
      if (detectorRef.current) {
        try {
          const faces = await detectorRef.current.detect(video);
          facePresent = Array.isArray(faces) && faces.length > 0;
        } catch {
          facePresent = detectViaPixels();
        }
      } else {
        facePresent = detectViaPixels();
      }

      const now = Date.now();
      if (facePresent) {
        lastSeenRef.current = now;
        if (presentSinceRef.current === null) presentSinceRef.current = now;

        if (isDistractedRef.current) {
          const presentMs = now - presentSinceRef.current;
          if (presentMs >= recoveryThresholdSec * 1000) {
            isDistractedRef.current = false;
            setState("focused");
            onFocused?.();
          }
        } else {
          setState("focused");
        }
      } else {
        presentSinceRef.current = null;
        const awayMs = now - lastSeenRef.current;
        if (awayMs >= absenceThresholdSec * 1000 && !isDistractedRef.current) {
          isDistractedRef.current = true;
          distractionCountRef.current += 1;
          setDistractionCount(distractionCountRef.current);
          setState("absent");
          onDistracted?.();
        } else if (!isDistractedRef.current) {
          setState("focused");
        }
      }
    };

    intervalRef.current = window.setInterval(tick, sampleIntervalMs);
    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
    };
  }, [enabled, state === "error" || state === "idle", sampleIntervalMs, absenceThresholdSec, recoveryThresholdSec, detectViaPixels, onDistracted, onFocused]);

  const acknowledge = useCallback(() => {
    lastSeenRef.current = Date.now();
    presentSinceRef.current = Date.now();
    isDistractedRef.current = false;
    setState("focused");
  }, []);

  return { videoRef, state, errorMessage, distractionCount, acknowledge };
}
