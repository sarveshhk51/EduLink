import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Check, X, ChevronLeft, ChevronRight, AlertCircle, Pencil, Maximize2, Pause, GripVertical, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { to12Hour } from "@/lib/timeFormat";
import type { TimetableSlot } from "@/lib/geneticAlgorithm";
import { FocusMonitor } from "@/components/timetable/FocusMonitor";

interface CalSubject { id: string; name: string; color: string; }

interface TimetableCalendarProps {
  slots: TimetableSlot[];
  completedSlotIds: Set<string>;
  missedSlotIds: Set<string>;
  onStartStudy: (slot: TimetableSlot, slotDbId: string) => void;
  onMarkComplete: (slotDbId: string) => void;
  slotDbIdMap: Map<string, string>;
  activeStudySlot: string | null;
  timerSeconds: number;
  subjects?: CalSubject[];
  onEditSlot?: (slotDbId: string, newSubjectId: string) => void;
  onSwapSlots?: (dbIdA: string, dbIdB: string) => void;
  onAddActivity?: (day: number, startTime: string, endTime: string, subjectId: string) => void;
  isPaused?: boolean;
  onPause?: () => void;
  onResume?: () => void;
}

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const FULL_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const slotDurationMin = (slot: TimetableSlot) => {
  const [sh, sm] = slot.startTime.split(":").map(Number);
  const [eh, em] = slot.endTime.split(":").map(Number);
  return Math.max(1, eh * 60 + em - (sh * 60 + sm));
};

const formatHMS = (s: number) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = m.toString().padStart(2, "0");
  const ss = sec.toString().padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
};

export const TimetableCalendar = ({
  slots,
  completedSlotIds,
  missedSlotIds,
  onStartStudy,
  onMarkComplete,
  slotDbIdMap,
  activeStudySlot,
  timerSeconds,
  subjects = [],
  onEditSlot,
  onSwapSlots,
  onAddActivity,
  isPaused = false,
  onPause,
  onResume,
}: TimetableCalendarProps) => {
  const [viewMode, setViewMode] = useState<"week" | "day">("week");
  const [selectedDay, setSelectedDay] = useState(new Date().getDay() === 0 ? 6 : new Date().getDay() - 1);
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [fullscreenSlot, setFullscreenSlot] = useState<{ slot: TimetableSlot; dbId: string } | null>(null);
  const [pendingStart, setPendingStart] = useState<{ slot: TimetableSlot; dbId: string } | null>(null);
  const [draggingDbId, setDraggingDbId] = useState<string | null>(null);
  const [dragOverDbId, setDragOverDbId] = useState<string | null>(null);
  const [addingCell, setAddingCell] = useState<{ day: number; start: string; end: string } | null>(null);

  const todayIdx = new Date().getDay() === 0 ? 6 : new Date().getDay() - 1;

  // Unique time rows for grid view (sorted)
  const timeRows = useMemo(() => {
    const set = new Set<string>();
    slots.forEach(s => set.add(`${s.startTime}|${s.endTime}`));
    return Array.from(set).sort((a, b) => a.localeCompare(b)).map(s => {
      const [start, end] = s.split("|");
      return { start, end };
    });
  }, [slots]);

  const getSlotKey = (slot: TimetableSlot) => `${slot.day}-${slot.startTime}`;

  const handleSlotClick = (slot: TimetableSlot, dbId: string) => {
    if (slot.type === "break") return;
    if (completedSlotIds.has(dbId)) return;
    // If session already running for this slot, jump straight back into fullscreen
    if (activeStudySlot === dbId) {
      setFullscreenSlot({ slot, dbId });
      return;
    }
    // Otherwise ask for explicit confirmation before starting the timer
    setPendingStart({ slot, dbId });
  };

  const confirmStart = () => {
    if (!pendingStart) return;
    const { slot, dbId } = pendingStart;
    setFullscreenSlot({ slot, dbId });
    onStartStudy(slot, dbId);
    setPendingStart(null);
  };

  const renderGridCell = (slot: TimetableSlot | undefined, dayIdx: number, rowKey: string, start: string, end: string) => {
    if (!slot) {
      const isAdding = addingCell?.day === dayIdx && addingCell.start === start;
      if (isAdding && onAddActivity && subjects.length > 0) {
        return (
          <select
            autoFocus
            defaultValue=""
            onBlur={() => setAddingCell(null)}
            onChange={(e) => {
              if (e.target.value) {
                onAddActivity(dayIdx, start, end, e.target.value);
              }
              setAddingCell(null);
            }}
            className="h-[68px] w-full rounded-lg bg-slate-800 text-white text-xs px-2 outline-none border border-violet-500/60"
          >
            <option value="" disabled>Pick subject</option>
            {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        );
      }
      return (
        <button
          onClick={() => onAddActivity && subjects.length > 0 && setAddingCell({ day: dayIdx, start, end })}
          className="group h-[68px] w-full rounded-lg border border-dashed border-white/10 bg-white/[0.015] hover:border-violet-400/50 hover:bg-violet-500/5 flex items-center justify-center transition-all"
        >
          <span className="flex items-center gap-1 text-[10px] text-slate-600 group-hover:text-violet-300 transition-colors">
            <Plus className="w-3 h-3" /> add activity
          </span>
        </button>
      );
    }

    const key = getSlotKey(slot);
    const dbId = slotDbIdMap.get(key) || "";
    const isCompleted = completedSlotIds.has(dbId);
    const isMissed = missedSlotIds.has(dbId);
    const isActive = activeStudySlot === dbId;
    const isBreak = slot.type === "break";
    const isToday = slot.day === todayIdx;

    if (isBreak) {
      return (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="h-[68px] rounded-lg bg-slate-800/40 border border-slate-700/40 flex items-center justify-center px-2"
        >
          <span className="text-[11px] text-slate-400 font-medium">Break</span>
        </motion.div>
      );
    }

    const baseColor = slot.color || "#6366f1";
    const canDrag = !isCompleted && !!onSwapSlots;
    const isDragging = draggingDbId === dbId;
    const isDragOver = dragOverDbId === dbId && draggingDbId && draggingDbId !== dbId;

    return (
      <div
        draggable={canDrag}
        onDragStart={(e) => {
          if (!canDrag) return;
          setDraggingDbId(dbId);
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", dbId);
        }}
        onDragEnd={() => { setDraggingDbId(null); setDragOverDbId(null); }}
        onDragOver={(e) => {
          if (!canDrag || !draggingDbId || draggingDbId === dbId) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = "move";
          setDragOverDbId(dbId);
        }}
        onDragLeave={() => { if (dragOverDbId === dbId) setDragOverDbId(null); }}
        onDrop={(e) => {
          e.preventDefault();
          const src = e.dataTransfer.getData("text/plain");
          if (src && src !== dbId && onSwapSlots) onSwapSlots(src, dbId);
          setDraggingDbId(null);
          setDragOverDbId(null);
        }}
        className={`h-[68px] w-full ${canDrag ? "cursor-grab active:cursor-grabbing" : ""} ${isDragging ? "opacity-40" : ""}`}
      >
        <motion.button
          layout
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: isDragOver ? 1.04 : 1 }}
          whileHover={{ scale: 1.04, y: -2 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => handleSlotClick(slot, dbId)}
          className={`group relative h-full w-full rounded-lg p-2 text-left overflow-hidden transition-shadow ${
            isDragOver ? "ring-2 ring-violet-400 shadow-[0_0_30px_rgba(139,92,246,0.5)]" : ""
          } ${
            isCompleted ? "ring-1 ring-green-400/60" : isMissed ? "ring-1 ring-red-400/60" : ""
          } ${isActive ? "ring-2 ring-white/80 shadow-[0_0_30px_rgba(255,255,255,0.25)]" : "shadow-md hover:shadow-xl"}`}
          style={{
            background: `linear-gradient(135deg, ${baseColor}f0 0%, ${baseColor}b8 100%)`,
          }}
          title={`${slot.subjectName} • ${to12Hour(slot.startTime)} – ${to12Hour(slot.endTime)}`}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

          <div className="relative flex flex-col h-full justify-between">
            <div className="flex items-start justify-between gap-1">
              <p className="text-[12px] font-bold text-white leading-tight line-clamp-2 drop-shadow-sm">
                {slot.subjectName}
              </p>
              {isCompleted && (
                <div className="w-4 h-4 rounded-full bg-white/30 backdrop-blur flex items-center justify-center flex-shrink-0">
                  <Check className="w-2.5 h-2.5 text-white" strokeWidth={3} />
                </div>
              )}
              {isMissed && !isCompleted && (
                <motion.div animate={{ scale: [1, 1.15, 1] }} transition={{ repeat: Infinity, duration: 1.8 }} className="w-4 h-4 rounded-full bg-red-500/80 flex items-center justify-center flex-shrink-0">
                  <X className="w-2.5 h-2.5 text-white" strokeWidth={3} />
                </motion.div>
              )}
            </div>
            <div className="flex items-center justify-between">
              {slot.type === "revision" ? (
                <span className="text-[9px] px-1.5 py-px rounded-sm bg-amber-300/30 text-amber-50 font-semibold uppercase tracking-wide">Revision</span>
              ) : isToday ? (
                <span className="text-[9px] text-white/90 font-semibold uppercase tracking-wide">Today</span>
              ) : <span />}
              {isActive && (
                <motion.span animate={{ opacity: [1, 0.5, 1] }} transition={{ repeat: Infinity, duration: 1 }} className="text-[10px] text-white font-mono font-bold">
                  ● LIVE
                </motion.span>
              )}
            </div>
          </div>
        </motion.button>
      </div>
    );
  };

  // ===== Day list row (premium card) =====
  const renderDayListRow = (slot: TimetableSlot, idx: number) => {
    const key = getSlotKey(slot);
    const dbId = slotDbIdMap.get(key) || "";
    const isCompleted = completedSlotIds.has(dbId);
    const isMissed = missedSlotIds.has(dbId);
    const isActive = activeStudySlot === dbId;
    const isBreak = slot.type === "break";

    const isDragging = draggingDbId === dbId;
    const isDragOver = dragOverDbId === dbId && draggingDbId && draggingDbId !== dbId;
    const canDrag = !isBreak && !isCompleted && !!onSwapSlots;

    return (
      <motion.div
        key={`${key}-${idx}`}
        layout
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: isDragging ? 0.4 : 1, x: 0, scale: isDragOver ? 1.02 : 1 }}
        transition={{ delay: idx * 0.02 }}
        draggable={canDrag}
        onDragStart={(e) => {
          if (!canDrag) return;
          setDraggingDbId(dbId);
          (e as any).dataTransfer.effectAllowed = "move";
          (e as any).dataTransfer.setData("text/plain", dbId);
        }}
        onDragEnd={() => { setDraggingDbId(null); setDragOverDbId(null); }}
        onDragOver={(e) => {
          if (!canDrag || !draggingDbId || draggingDbId === dbId) return;
          e.preventDefault();
          (e as any).dataTransfer.dropEffect = "move";
          setDragOverDbId(dbId);
        }}
        onDragLeave={() => { if (dragOverDbId === dbId) setDragOverDbId(null); }}
        onDrop={(e) => {
          e.preventDefault();
          const src = (e as any).dataTransfer.getData("text/plain");
          if (src && src !== dbId && onSwapSlots) onSwapSlots(src, dbId);
          setDraggingDbId(null);
          setDragOverDbId(null);
        }}
        whileHover={canDrag ? { scale: 1.01 } : undefined}
        className={`relative rounded-xl p-4 border overflow-hidden transition-all ${
          isDragOver ? "border-violet-400 bg-violet-500/15 ring-2 ring-violet-400/50 shadow-xl shadow-violet-500/20"
          : isActive ? "border-white/40 bg-white/5 shadow-lg shadow-white/10"
          : isMissed ? "border-red-500/40 bg-red-500/10"
          : isCompleted ? "border-green-500/30 bg-green-500/5"
          : isBreak ? "border-slate-600/30 bg-slate-800/30"
          : "border-white/10 bg-slate-900/40 hover:border-white/20"
        } ${canDrag ? "cursor-grab active:cursor-grabbing" : ""}`}
        style={!isBreak ? { borderLeftWidth: 4, borderLeftColor: slot.color } : undefined}
      >
        {isDragOver && (
          <div className="absolute inset-x-0 -top-1 h-0.5 bg-gradient-to-r from-transparent via-violet-400 to-transparent" />
        )}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            {canDrag && (
              <GripVertical className="w-4 h-4 text-slate-600 flex-shrink-0 hover:text-violet-300 transition-colors" />
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                {editingSlotId === dbId && onEditSlot && subjects.length > 0 ? (
                  <select
                    autoFocus
                    defaultValue={slot.subjectId || ""}
                    onBlur={() => setEditingSlotId(null)}
                    onChange={(e) => { onEditSlot(dbId, e.target.value); setEditingSlotId(null); }}
                    className="bg-slate-800 text-white text-sm rounded px-2 py-1 outline-none border border-violet-500/50"
                  >
                    {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                ) : (
                  <p className={`text-base font-semibold ${isBreak ? "text-slate-400" : "text-white"}`}>
                    {slot.subjectName}
                  </p>
                )}
                {slot.type === "revision" && <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 font-medium">Revision</span>}
                {isMissed && !isCompleted && <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 font-medium flex items-center gap-1"><AlertCircle className="w-3 h-3" /> Missed</span>}
                {isCompleted && <span className="text-[10px] px-2 py-0.5 rounded-full bg-green-500/20 text-green-400 font-medium">Completed</span>}
              </div>
              <p className="text-xs text-slate-500 mt-1">{to12Hour(slot.startTime)} – {to12Hour(slot.endTime)} · {slotDurationMin(slot)} min</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!isBreak && onEditSlot && !isActive && (
              <button onClick={() => dbId && setEditingSlotId(dbId)} className="text-slate-500 hover:text-violet-300 p-2 rounded-lg hover:bg-white/5"><Pencil className="w-4 h-4" /></button>
            )}
            {!isBreak && !isCompleted && (
              <Button
                size="sm"
                onClick={() => handleSlotClick(slot, dbId)}
                className="bg-gradient-to-r from-violet-500 to-indigo-600 hover:from-violet-600 hover:to-indigo-700 text-white border-0 shadow-lg shadow-violet-500/30"
              >
                {isActive ? <><Maximize2 className="w-3.5 h-3.5 mr-1.5" /> Resume</> : <><Play className="w-3.5 h-3.5 mr-1.5" /> Start</>}
              </Button>
            )}
          </div>
        </div>
      </motion.div>
    );
  };

  return (
    <>
      <div className="space-y-4">
        {/* Header / view toggle */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2">
            {viewMode === "day" && (
              <>
                <button onClick={() => setSelectedDay(Math.max(0, selectedDay - 1))} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className={`text-base font-bold min-w-[140px] text-center ${selectedDay === todayIdx ? "text-violet-300" : "text-white"}`}>
                  {FULL_DAYS[selectedDay]}{selectedDay === todayIdx && " · Today"}
                </span>
                <button onClick={() => setSelectedDay(Math.min(6, selectedDay + 1))} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
            {viewMode === "week" && <h3 className="text-base font-bold text-white">This Week</h3>}
          </div>
          <div className="flex gap-1 p-1 rounded-lg bg-slate-800/60 border border-white/5">
            <button onClick={() => setViewMode("week")} className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-all ${viewMode === "week" ? "bg-gradient-to-r from-violet-500 to-indigo-600 text-white shadow" : "text-slate-400 hover:text-white"}`}>Week</button>
            <button onClick={() => { setViewMode("day"); setSelectedDay(todayIdx); }} className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-all ${viewMode === "day" ? "bg-gradient-to-r from-violet-500 to-indigo-600 text-white shadow" : "text-slate-400 hover:text-white"}`}>Day</button>
          </div>
        </div>

        {viewMode === "week" ? (
          <div className="overflow-x-auto -mx-2 px-2">
            <div className="min-w-[760px]">
              {/* Day headers */}
              <div className="grid gap-2 mb-2" style={{ gridTemplateColumns: "70px repeat(7, minmax(0,1fr))" }}>
                <div />
                {DAYS.map((day, idx) => (
                  <div
                    key={day}
                    className={`text-center text-[11px] font-bold py-2 rounded-lg uppercase tracking-wider ${
                      idx === todayIdx
                        ? "bg-gradient-to-br from-violet-500/30 to-indigo-500/20 text-violet-200 border border-violet-400/30"
                        : "text-slate-500 bg-slate-800/40"
                    }`}
                  >
                    {day}
                  </div>
                ))}
              </div>

              {/* Rows */}
              <div className="space-y-2">
                {timeRows.map(({ start, end }) => (
                  <div
                    key={`${start}-${end}`}
                    className="grid gap-2 items-stretch"
                    style={{ gridTemplateColumns: "70px repeat(7, minmax(0,1fr))" }}
                  >
                    <div className="flex flex-col justify-center items-end pr-1 text-[10px] text-slate-500 font-mono leading-tight">
                      <span>{to12Hour(start)}</span>
                      <span className="opacity-50">{to12Hour(end)}</span>
                    </div>
                    {DAYS.map((_, dayIdx) => {
                      const slot = slots.find(s => s.day === dayIdx && s.startTime === start && s.endTime === end);
                      return <div key={dayIdx}>{renderGridCell(slot, dayIdx, `${start}-${end}`, start, end)}</div>;
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {slots.filter(s => s.day === selectedDay).map((slot, i) => renderDayListRow(slot, i))}
            {slots.filter(s => s.day === selectedDay).length === 0 && (
              <p className="text-center text-slate-500 py-8">No slots for this day</p>
            )}
          </div>
        )}
      </div>

      {/* ============== FULLSCREEN STUDY MODE ============== */}
      <AnimatePresence>
        {fullscreenSlot && (() => {
          const { slot, dbId } = fullscreenSlot;
          const durationSec = slotDurationMin(slot) * 60;
          const remaining = Math.max(0, durationSec - timerSeconds);
          const progress = Math.min(100, (timerSeconds / durationSec) * 100);
          const isReady = timerSeconds >= durationSec;
          const color = slot.color || "#6366f1";

          return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center p-4 backdrop-blur-2xl"
              style={{ background: `radial-gradient(circle at center, ${color}30 0%, rgba(2,6,23,0.95) 60%)` }}
            >
              <motion.div
                initial={{ scale: 0.9, y: 30 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 30 }}
                transition={{ type: "spring", damping: 22 }}
                className="relative w-full max-w-2xl rounded-3xl p-8 sm:p-12 border border-white/10 bg-slate-900/80 backdrop-blur-xl shadow-2xl"
                style={{ boxShadow: `0 0 80px ${color}40, 0 25px 60px rgba(0,0,0,0.6)` }}
              >
                <button
                  onClick={() => setFullscreenSlot(null)}
                  className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-white hover:bg-white/5 transition"
                  title="Minimize (timer keeps running)"
                >
                  <X className="w-5 h-5" />
                </button>

                <div className="text-center space-y-6">
                  <motion.div
                    animate={{ scale: [1, 1.05, 1] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                    className="inline-block px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest"
                    style={{ background: `${color}30`, color }}
                  >
                    ● Focus Session
                  </motion.div>

                  <div>
                    <h2 className="text-3xl sm:text-4xl font-bold text-white mb-1">{slot.subjectName}</h2>
                    <p className="text-sm text-slate-400">{to12Hour(slot.startTime)} – {to12Hour(slot.endTime)} · {slotDurationMin(slot)} min session</p>
                  </div>

                  {/* Big circular timer — elapsed vs total */}
                  <div className="relative mx-auto w-64 h-64 sm:w-72 sm:h-72">
                    <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100">
                      {/* Track */}
                      <circle cx="50" cy="50" r="44" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="6" />
                      {/* Subtle tick marks every 10% */}
                      {Array.from({ length: 60 }).map((_, i) => {
                        const angle = (i / 60) * 2 * Math.PI;
                        const inner = 40, outer = 43;
                        const x1 = 50 + inner * Math.cos(angle);
                        const y1 = 50 + inner * Math.sin(angle);
                        const x2 = 50 + outer * Math.cos(angle);
                        const y2 = 50 + outer * Math.sin(angle);
                        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="rgba(255,255,255,0.05)" strokeWidth={i % 5 === 0 ? 0.6 : 0.3} />;
                      })}
                      {/* Progress arc */}
                      <motion.circle
                        cx="50" cy="50" r="44" fill="none"
                        stroke={color} strokeWidth="6" strokeLinecap="round"
                        strokeDasharray={`${2 * Math.PI * 44}`}
                        animate={{ strokeDashoffset: 2 * Math.PI * 44 * (1 - progress / 100) }}
                        transition={{ duration: 0.5 }}
                        style={{ filter: `drop-shadow(0 0 14px ${color})` }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-[10px] text-slate-500 uppercase tracking-widest mb-1">
                        {isPaused ? "Paused" : isReady ? "Done" : "Elapsed"}
                      </span>
                      <span className="text-5xl sm:text-6xl font-bold text-white font-mono tabular-nums tracking-tight">
                        {formatHMS(timerSeconds)}
                      </span>
                      <span className="text-xs text-slate-500 mt-2 font-mono">
                        of {formatHMS(durationSec)} total
                      </span>
                      <span className="text-xs font-bold mt-1" style={{ color }}>
                        {Math.round(progress)}% · {formatHMS(remaining)} left
                      </span>
                    </div>
                  </div>

                  {/* Pause / Resume controls */}
                  {!isReady && (onPause || onResume) && (
                    <div className="flex items-center justify-center gap-3">
                      {isPaused ? (
                        <Button
                          onClick={() => onResume && onResume()}
                          size="lg"
                          className="bg-gradient-to-r from-violet-500 to-indigo-600 hover:from-violet-600 hover:to-indigo-700 text-white border-0 shadow-lg shadow-violet-500/30"
                        >
                          <Play className="w-4 h-4 mr-2" /> Resume
                        </Button>
                      ) : (
                        <Button
                          onClick={() => onPause && onPause()}
                          size="lg"
                          variant="outline"
                          className="bg-white/5 border-white/10 text-white hover:bg-white/10"
                        >
                          <Pause className="w-4 h-4 mr-2" /> Pause
                        </Button>
                      )}
                    </div>
                  )}

                  {/* Action area */}
                  <div className="space-y-3">
                    {!isReady ? (
                      <p className="text-sm text-slate-400">
                        {isPaused ? "Timer paused — resume when you're ready." : "Stay focused. Mark this session complete once the timer ends."}
                      </p>
                    ) : (
                      <motion.div
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="space-y-2"
                      >
                        <p className="text-sm font-semibold text-green-400">🎉 Session complete! Great work.</p>
                        <Button
                          onClick={() => { onMarkComplete(dbId); setFullscreenSlot(null); }}
                          size="lg"
                          className="w-full max-w-xs mx-auto bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white border-0 shadow-lg shadow-green-500/40"
                        >
                          <Check className="w-4 h-4 mr-2" /> Mark Complete & Save
                        </Button>
                      </motion.div>
                    )}
                  </div>
                </div>
              </motion.div>

              {/* Webcam-based focus monitor (auto-pauses on distraction) */}
              <FocusMonitor
                enabled={true}
                isPaused={isPaused}
                onPause={onPause}
                onResume={onResume}
                color={color}
              />
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {/* Confirm-before-start dialog */}
      <AlertDialog open={!!pendingStart} onOpenChange={(o) => !o && setPendingStart(null)}>
        <AlertDialogContent className="bg-slate-900 border border-white/10 text-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Start this focus session?</AlertDialogTitle>
            <AlertDialogDescription className="text-slate-400">
              {pendingStart && (
                <>
                  You're about to start{" "}
                  <span className="font-semibold text-white">{pendingStart.slot.subjectName}</span>{" "}
                  ({to12Hour(pendingStart.slot.startTime)} – {to12Hour(pendingStart.slot.endTime)}).
                  The timer will start immediately once confirmed.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-transparent border-white/10 text-slate-300 hover:bg-white/5 hover:text-white">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmStart}
              className="bg-gradient-to-r from-violet-500 to-indigo-600 hover:from-violet-600 hover:to-indigo-700 text-white border-0"
            >
              Start Session
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
