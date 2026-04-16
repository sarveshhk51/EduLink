import { useState } from "react";
import { motion } from "framer-motion";
import { Settings, Clock, Coffee, Calendar, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface TimetableSetupFormProps {
  onSubmit: (config: {
    preferredSlots: string[];
    breakDuration: number;
    breakFrequency: number;
    weeklyHours: number;
    dailyTargetHours: number;
  }) => void;
  initialConfig?: {
    preferredSlots: string[];
    breakDuration: number;
    breakFrequency: number;
    weeklyHours: number;
    dailyTargetHours: number;
  } | null;
}

const TIME_SLOTS = [
  { id: "morning", label: "Morning", time: "6AM–12PM", icon: "☀️" },
  { id: "afternoon", label: "Afternoon", time: "12PM–4PM", icon: "🌤️" },
  { id: "evening", label: "Evening", time: "4PM–8PM", icon: "🌅" },
  { id: "night", label: "Night", time: "8PM–11PM", icon: "🌙" },
];

export const TimetableSetupForm = ({ onSubmit, initialConfig }: TimetableSetupFormProps) => {
  const [preferredSlots, setPreferredSlots] = useState<string[]>(initialConfig?.preferredSlots || ["morning", "evening"]);
  const [breakDuration, setBreakDuration] = useState(initialConfig?.breakDuration || 10);
  const [breakFrequency, setBreakFrequency] = useState(initialConfig?.breakFrequency || 3);
  const [weeklyHours, setWeeklyHours] = useState(initialConfig?.weeklyHours || 20);
  const [dailyTargetHours, setDailyTargetHours] = useState(initialConfig?.dailyTargetHours || 3);

  const toggleSlot = (id: string) => {
    setPreferredSlots(prev =>
      prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-slate-900/60 backdrop-blur-sm rounded-2xl p-6 border border-white/10 space-y-6"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
          <Settings className="w-5 h-5 text-white" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-white">Study Preferences</h3>
          <p className="text-slate-400 text-sm">Configure once, reuse forever</p>
        </div>
      </div>

      {/* Preferred Time Slots */}
      <div>
        <label className="text-sm font-medium text-slate-300 mb-3 flex items-center gap-2">
          <Clock className="w-4 h-4 text-violet-400" /> Preferred Study Times
        </label>
        <div className="grid grid-cols-2 gap-2">
          {TIME_SLOTS.map(slot => (
            <button
              key={slot.id}
              onClick={() => toggleSlot(slot.id)}
              className={`p-3 rounded-xl border text-left transition-all ${
                preferredSlots.includes(slot.id)
                  ? "border-violet-500/50 bg-violet-500/10 text-white"
                  : "border-white/10 bg-slate-800/50 text-slate-400 hover:border-white/20"
              }`}
            >
              <span className="text-lg">{slot.icon}</span>
              <p className="text-sm font-medium mt-1">{slot.label}</p>
              <p className="text-xs opacity-60">{slot.time}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Break Settings */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
            <Coffee className="w-4 h-4 text-amber-400" /> Break Duration
          </label>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              value={breakDuration}
              onChange={e => setBreakDuration(Number(e.target.value))}
              min={5}
              max={30}
              className="bg-slate-800 border-slate-700 text-white"
            />
            <span className="text-slate-400 text-sm">min</span>
          </div>
        </div>
        <div>
          <label className="text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
            <Zap className="w-4 h-4 text-blue-400" /> Break Every
          </label>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              value={breakFrequency}
              onChange={e => setBreakFrequency(Number(e.target.value))}
              min={1}
              max={6}
              className="bg-slate-800 border-slate-700 text-white"
            />
            <span className="text-slate-400 text-sm">slots</span>
          </div>
        </div>
      </div>

      {/* Hours */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-green-400" /> Weekly Hours
          </label>
          <Input
            type="number"
            value={weeklyHours}
            onChange={e => setWeeklyHours(Number(e.target.value))}
            min={5}
            max={60}
            className="bg-slate-800 border-slate-700 text-white"
          />
        </div>
        <div>
          <label className="text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
            <Clock className="w-4 h-4 text-cyan-400" /> Daily Target (hrs)
          </label>
          <Input
            type="number"
            value={dailyTargetHours}
            onChange={e => setDailyTargetHours(Number(e.target.value))}
            min={1}
            max={10}
            step={0.5}
            className="bg-slate-800 border-slate-700 text-white"
          />
        </div>
      </div>

      <Button
        onClick={() => onSubmit({ preferredSlots, breakDuration, breakFrequency, weeklyHours, dailyTargetHours })}
        className="w-full bg-gradient-to-r from-violet-500 to-purple-600 text-white border-0 h-12 text-base font-semibold"
      >
        Save & Generate Timetable
      </Button>
    </motion.div>
  );
};
