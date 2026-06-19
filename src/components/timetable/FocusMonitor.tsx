import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, CameraOff, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFocusDetection } from "@/hooks/useFocusDetection";

interface FocusMonitorProps {
  enabled: boolean;
  isPaused: boolean;
  onPause?: () => void;
  onResume?: () => void;
  color?: string;
}

const QUOTES = [
  "Discipline beats motivation.",
  "Your future self is watching you right now.",
  "Small focus → Big success.",
  "One distraction. One reset. One more rep.",
  "Champions stay when others scroll.",
  "Focus is a superpower — reclaim it.",
];

/**
 * Floating webcam preview + distraction overlay.
 * Auto-pauses the parent timer when the user leaves the desk and
 * resumes only after sustained presence (or manual "I'm Back").
 */
export const FocusMonitor = ({ enabled, isPaused, onPause, onResume, color = "#6366f1" }: FocusMonitorProps) => {
  const [active, setActive] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [showOverlay, setShowOverlay] = useState(false);
  const autoPausedRef = useRef(false);
  const [quote, setQuote] = useState(QUOTES[0]);
  const [feedback, setFeedback] = useState<string | null>(null);

  const { videoRef, state, errorMessage, distractionCount, acknowledge } = useFocusDetection({
    enabled: enabled && active,
    absenceThresholdSec: 6,
    recoveryThresholdSec: 4,
    sampleIntervalMs: 1500,
    onDistracted: () => {
      if (!isPaused) {
        autoPausedRef.current = true;
        onPause?.();
      }
      setQuote(QUOTES[Math.floor(Math.random() * QUOTES.length)]);
      setShowOverlay(true);
    },
    onFocused: () => {
      if (autoPausedRef.current) {
        autoPausedRef.current = false;
        onResume?.();
      }
      setShowOverlay(false);
    },
  });

  // Subtle positive reinforcement
  useEffect(() => {
    if (!active || state !== "focused") return;
    const t = window.setTimeout(() => {
      setFeedback(distractionCount === 0 ? "Great focus! Keep going 🔥" : null);
      window.setTimeout(() => setFeedback(null), 3500);
    }, 60_000);
    return () => window.clearTimeout(t);
  }, [active, state, distractionCount]);

  const smartHint = useMemo(() => {
    if (distractionCount >= 3) return "You seem distracted. Consider taking a short break.";
    return null;
  }, [distractionCount]);

  // Off state — show small enable chip
  if (!enabled) return null;

  if (!active) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="fixed bottom-5 right-5 z-[110] max-w-[260px] rounded-2xl border border-white/10 bg-slate-900/80 backdrop-blur-xl p-4 shadow-2xl"
      >
        <div className="flex items-start gap-2 mb-3">
          <div className="p-1.5 rounded-lg bg-violet-500/15">
            <Camera className="w-4 h-4 text-violet-300" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white leading-tight">Focus Guard</p>
            <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
              Enable camera so we auto-pause when you step away. Nothing is recorded.
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => setActive(true)} className="flex-1 h-8 text-xs bg-violet-500 hover:bg-violet-600">
            Enable
          </Button>
        </div>
      </motion.div>
    );
  }

  return (
    <>
      {/* Floating webcam preview */}
      <motion.div
        layout
        initial={{ opacity: 0, scale: 0.8, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.8, y: 20 }}
        className="fixed bottom-5 right-5 z-[110]"
      >
        <motion.div
          layout
          className={`relative overflow-hidden border border-white/10 bg-slate-900/70 backdrop-blur-xl shadow-2xl ${
            minimized ? "w-16 h-16 rounded-full" : "w-44 h-32 rounded-2xl"
          }`}
          style={{
            boxShadow:
              state === "absent"
                ? "0 0 24px rgba(239,68,68,0.55), 0 10px 30px rgba(0,0,0,0.5)"
                : state === "focused"
                ? `0 0 18px ${color}55, 0 10px 30px rgba(0,0,0,0.5)`
                : "0 10px 30px rgba(0,0,0,0.5)",
          }}
        >
          {state !== "error" ? (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover scale-x-[-1]"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-400 p-2 text-center">
              {errorMessage || "Camera blocked"}
            </div>
          )}

          {/* Status dot */}
          <div className="absolute top-1.5 left-1.5 flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-black/50 backdrop-blur">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                state === "focused"
                  ? "bg-emerald-400 animate-pulse"
                  : state === "absent"
                  ? "bg-red-500 animate-pulse"
                  : state === "loading"
                  ? "bg-amber-400 animate-pulse"
                  : "bg-slate-400"
              }`}
            />
            {!minimized && (
              <span className="text-[9px] uppercase tracking-wider text-white/80 font-semibold">
                {state === "focused" ? "Focused" : state === "absent" ? "Away" : state === "loading" ? "Init" : "—"}
              </span>
            )}
          </div>

          {/* Controls */}
          {!minimized && (
            <div className="absolute bottom-1 right-1 flex gap-1">
              <button
                onClick={() => setMinimized(true)}
                title="Minimize"
                className="p-1 rounded-md bg-black/50 hover:bg-black/70 text-white/80"
              >
                <EyeOff className="w-3 h-3" />
              </button>
              <button
                onClick={() => { setActive(false); autoPausedRef.current = false; }}
                title="Stop focus guard"
                className="p-1 rounded-md bg-black/50 hover:bg-black/70 text-white/80"
              >
                <CameraOff className="w-3 h-3" />
              </button>
            </div>
          )}
          {minimized && (
            <button
              onClick={() => setMinimized(false)}
              className="absolute inset-0 flex items-center justify-center bg-black/30 hover:bg-black/10 transition"
              title="Expand"
            >
              <Eye className="w-4 h-4 text-white" />
            </button>
          )}
        </motion.div>

        {/* Privacy strip */}
        {!minimized && (
          <div className="mt-1.5 flex items-center gap-1 text-[9px] text-slate-400 justify-end pr-1">
            <ShieldCheck className="w-2.5 h-2.5" /> Processed locally. Nothing stored.
          </div>
        )}

        {/* Positive feedback */}
        <AnimatePresence>
          {feedback && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              className="mt-2 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] text-right"
            >
              {feedback}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Distraction overlay */}
      <AnimatePresence>
        {showOverlay && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] flex items-center justify-center p-6 backdrop-blur-xl bg-black/40"
          >
            <motion.div
              initial={{ scale: 0.85, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: "spring", damping: 20 }}
              className="relative max-w-md w-full rounded-3xl border border-red-500/30 bg-slate-900/90 backdrop-blur-2xl p-8 text-center shadow-2xl"
              style={{ boxShadow: "0 0 80px rgba(239,68,68,0.4), 0 25px 60px rgba(0,0,0,0.6)" }}
            >
              <motion.div
                animate={{ scale: [1, 1.08, 1] }}
                transition={{ repeat: Infinity, duration: 1.6 }}
                className="inline-block px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest bg-red-500/20 text-red-300 mb-4"
              >
                🔴 Stay Focused
              </motion.div>
              <h3 className="text-2xl font-bold text-white mb-2">Timer paused</h3>
              <p className="text-slate-300 text-sm italic mb-1">"{quote}"</p>
              {smartHint && (
                <p className="text-amber-300/90 text-xs mt-3">{smartHint}</p>
              )}
              <div className="mt-6 flex items-center justify-center gap-3">
                <Button
                  onClick={() => {
                    acknowledge();
                    setShowOverlay(false);
                    if (autoPausedRef.current) {
                      autoPausedRef.current = false;
                      onResume?.();
                    }
                  }}
                  className="bg-gradient-to-r from-violet-500 to-indigo-600 hover:from-violet-600 hover:to-indigo-700 text-white border-0"
                >
                  I'm Back
                </Button>
              </div>
              <p className="text-[10px] text-slate-500 mt-5">
                Camera is used only for focus detection. No data is stored.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default FocusMonitor;
