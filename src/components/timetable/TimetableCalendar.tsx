import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Check, X, ChevronLeft, ChevronRight, AlertCircle, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { to12Hour } from "@/lib/timeFormat";
import type { TimetableSlot } from "@/lib/geneticAlgorithm";

interface CalSubject { id: string; name: string; color: string; }

interface TimetableCalendarProps {
  slots: TimetableSlot[];
  completedSlotIds: Set<string>;
  missedSlotIds: Set<string>;
  onStartStudy: (slot: TimetableSlot, slotDbId: string) => void;
  onMarkComplete: (slotDbId: string) => void;
  slotDbIdMap: Map<string, string>; // "day-startTime" => db id
  activeStudySlot: string | null;
  timerSeconds: number;
  subjects?: CalSubject[];
  onEditSlot?: (slotDbId: string, newSubjectId: string) => void;
}

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const FULL_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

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
}: TimetableCalendarProps) => {
  const [viewMode, setViewMode] = useState<"week" | "day">("week");
  const [selectedDay, setSelectedDay] = useState(new Date().getDay() === 0 ? 6 : new Date().getDay() - 1);
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);

  const todayIdx = new Date().getDay() === 0 ? 6 : new Date().getDay() - 1;

  const formatTimer = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  };

  const getSlotKey = (slot: TimetableSlot) => `${slot.day}-${slot.startTime}`;

  const renderSlot = (slot: TimetableSlot, idx: number) => {
    const key = getSlotKey(slot);
    const dbId = slotDbIdMap.get(key) || "";
    const isCompleted = completedSlotIds.has(dbId);
    const isMissed = missedSlotIds.has(dbId);
    const isActive = activeStudySlot === dbId;
    const isBreak = slot.type === "break";
    const isPast = slot.day < todayIdx;
    const isToday = slot.day === todayIdx;

    return (
      <motion.div
        key={`${key}-${idx}`}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: idx * 0.03 }}
        whileHover={{ scale: 1.02 }}
        className={`relative rounded-xl p-3 border transition-all overflow-hidden ${
          isActive
            ? "border-green-500/50 bg-green-500/10 shadow-lg shadow-green-500/10"
            : isMissed
            ? "border-red-500/40 bg-red-500/10"
            : isCompleted
            ? "border-green-500/30 bg-green-500/5"
            : isBreak
            ? "border-slate-600/30 bg-slate-800/30"
            : "border-white/10 bg-slate-900/40 hover:border-white/20"
        }`}
      >
        {/* Color bar */}
        {!isBreak && (
          <div
            className="absolute left-0 top-0 bottom-0 w-1 rounded-l-xl"
            style={{ backgroundColor: slot.color }}
          />
        )}

        <div className="flex items-center justify-between ml-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className={`text-sm font-semibold truncate ${
                isBreak ? "text-slate-400" : "text-white"
              }`}>
                {slot.subjectName}
              </p>
              {slot.type === "revision" && (
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400 font-medium">
                  Revision
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {slot.startTime} – {slot.endTime}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {isActive && (
              <motion.span
                animate={{ opacity: [1, 0.4, 1] }}
                transition={{ repeat: Infinity, duration: 1 }}
                className="text-green-400 font-mono text-sm font-bold"
              >
                {formatTimer(timerSeconds)}
              </motion.span>
            )}

            {isCompleted && (
              <div className="w-6 h-6 rounded-full bg-green-500/20 flex items-center justify-center">
                <Check className="w-3.5 h-3.5 text-green-400" />
              </div>
            )}

            {isMissed && !isCompleted && (
              <div className="w-6 h-6 rounded-full bg-red-500/20 flex items-center justify-center">
                <X className="w-3.5 h-3.5 text-red-400" />
              </div>
            )}

            {!isBreak && !isCompleted && !isMissed && isToday && !isActive && (
              <Button
                size="sm"
                onClick={() => onStartStudy(slot, dbId)}
                className="bg-green-500/20 text-green-400 hover:bg-green-500/30 border-0 h-7 text-xs px-2"
              >
                <Play className="w-3 h-3 mr-1" /> Study
              </Button>
            )}

            {isActive && (
              <Button
                size="sm"
                onClick={() => onMarkComplete(dbId)}
                className="bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 border-0 h-7 text-xs px-2"
              >
                Done
              </Button>
            )}
          </div>
        </div>
      </motion.div>
    );
  };

  // Week view
  if (viewMode === "week") {
    return (
      <div className="space-y-4">
        {/* View toggle */}
        <div className="flex items-center justify-between">
          <div className="flex gap-2">
            <button
              onClick={() => setViewMode("week")}
              className="px-3 py-1.5 rounded-lg text-sm font-medium bg-violet-500/20 text-violet-400"
            >
              Week
            </button>
            <button
              onClick={() => { setViewMode("day"); setSelectedDay(todayIdx); }}
              className="px-3 py-1.5 rounded-lg text-sm font-medium text-slate-400 hover:bg-white/5"
            >
              Day
            </button>
          </div>
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-2">
          {DAYS.map((day, idx) => (
            <div key={day} className="space-y-2">
              <div
                className={`text-center text-xs font-semibold py-2 rounded-lg ${
                  idx === todayIdx
                    ? "bg-violet-500/20 text-violet-400"
                    : "text-slate-500"
                }`}
              >
                {day}
              </div>
              <div className="space-y-1.5 min-h-[200px]">
                {slots
                  .filter(s => s.day === idx)
                  .map((slot, i) => renderSlot(slot, i))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Day view
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <button
            onClick={() => setViewMode("week")}
            className="px-3 py-1.5 rounded-lg text-sm font-medium text-slate-400 hover:bg-white/5"
          >
            Week
          </button>
          <button
            onClick={() => setViewMode("day")}
            className="px-3 py-1.5 rounded-lg text-sm font-medium bg-violet-500/20 text-violet-400"
          >
            Day
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSelectedDay(Math.max(0, selectedDay - 1))}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className={`text-sm font-medium min-w-[90px] text-center ${
            selectedDay === todayIdx ? "text-violet-400" : "text-white"
          }`}>
            {FULL_DAYS[selectedDay]} {selectedDay === todayIdx && "(Today)"}
          </span>
          <button
            onClick={() => setSelectedDay(Math.min(6, selectedDay + 1))}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="space-y-2">
        {slots
          .filter(s => s.day === selectedDay)
          .map((slot, i) => renderSlot(slot, i))}
        {slots.filter(s => s.day === selectedDay).length === 0 && (
          <p className="text-center text-slate-500 py-8">No slots for this day</p>
        )}
      </div>
    </div>
  );
};
