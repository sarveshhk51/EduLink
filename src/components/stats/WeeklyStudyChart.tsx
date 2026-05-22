import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Clock, MoreVertical } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface WeeklyData {
  week_start: string;
  doubts_asked: number;
  answers_given: number;
  points_earned: number;
  accuracy_percentage: number;
}

interface WeeklyStudyChartProps {
  weeklyData: WeeklyData[];
}

interface Subject { id: string; name: string; color_tag: string; }
interface SessionRow { subject_id: string | null; duration_minutes: number; started_at: string; }

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Get this week's Monday (local)
function getWeekStart(): Date {
  const d = new Date();
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

export const WeeklyStudyChart = ({ weeklyData }: WeeklyStudyChartProps) => {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  // dayMinutes[dayIdx][subjectId] = minutes
  const [dayMinutes, setDayMinutes] = useState<Record<number, Record<string, number>>>({});

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: subs } = await supabase
        .from("subjects")
        .select("id, name, color_tag")
        .eq("user_id", user.id);
      const subjectList = (subs as Subject[]) || [];
      setSubjects(subjectList);

      const weekStart = getWeekStart();
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 7);

      const { data: sessions } = await supabase
        .from("study_sessions")
        .select("subject_id, duration_minutes, started_at")
        .eq("user_id", user.id)
        .gte("started_at", weekStart.toISOString())
        .lt("started_at", weekEnd.toISOString());

      const grid: Record<number, Record<string, number>> = {};
      for (let i = 0; i < 7; i++) grid[i] = {};
      for (const s of (sessions as SessionRow[]) || []) {
        if (!s.subject_id) continue;
        const sd = new Date(s.started_at);
        const day = sd.getDay() === 0 ? 6 : sd.getDay() - 1;
        grid[day][s.subject_id] = (grid[day][s.subject_id] || 0) + (s.duration_minutes || 0);
      }
      setDayMinutes(grid);
    })();
  }, [user]);

  const dayTotals = DAYS.map((_, i) =>
    Object.values(dayMinutes[i] || {}).reduce((a, b) => a + b, 0)
  );
  const maxVal = Math.max(...dayTotals, 60);
  const ticks = [maxVal, Math.round(maxVal * 0.5), 0];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.15 }}
      whileHover={{ scale: 1.02, transition: { duration: 0.2 } }}
      className="relative bg-slate-900/60 backdrop-blur-sm rounded-2xl p-6 border border-white/10 group overflow-hidden"
    >
      <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-15 transition-opacity duration-300 blur-xl bg-gradient-to-r from-blue-500 to-indigo-500" />

      <div className="relative">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Clock className="w-5 h-5 text-blue-400" />
            <h3 className="text-lg font-semibold text-white">Weekly Study Time</h3>
          </div>
          <MoreVertical className="w-4 h-4 text-slate-500" />
        </div>

        <div className="flex">
          <div className="flex flex-col justify-between text-[10px] text-slate-500 pr-2 h-32">
            {ticks.map((t, i) => (
              <span key={i}>{t} min</span>
            ))}
          </div>
          <div className="flex-1 flex items-end gap-2 h-32">
            {DAYS.map((day, idx) => {
              const dayMap = dayMinutes[idx] || {};
              const total = dayTotals[idx];
              const heightPct = Math.max((total / maxVal) * 100, total > 0 ? 5 : 1);

              return (
                <Tooltip key={day}>
                  <TooltipTrigger asChild>
                    <div className="flex-1 flex flex-col items-center gap-1 cursor-pointer">
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${heightPct}%` }}
                        transition={{ delay: idx * 0.08, duration: 0.6, ease: "easeOut" }}
                        className="w-full rounded-t-lg overflow-hidden flex flex-col-reverse"
                      >
                        {subjects.map((s) => {
                          const mins = dayMap[s.id] || 0;
                          if (mins === 0) return null;
                          const segPct = (mins / total) * 100;
                          return (
                            <div
                              key={s.id}
                              style={{ height: `${segPct}%`, backgroundColor: s.color_tag, opacity: 0.85 }}
                              className="w-full"
                            />
                          );
                        })}
                        {total === 0 && (
                          <div className="w-full h-full bg-slate-700/30" />
                        )}
                      </motion.div>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent className="bg-slate-800 border-slate-700 text-white text-xs">
                    <p className="font-semibold mb-1">{day}: {total} min total</p>
                    {subjects.map(s => {
                      const m = dayMap[s.id] || 0;
                      if (m === 0) return null;
                      return (
                        <p key={s.id} style={{ color: s.color_tag }}>
                          {s.name}: {m} min
                        </p>
                      );
                    })}
                    {total === 0 && <p className="text-slate-500">No sessions</p>}
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </div>
        </div>
        <div className="flex pl-12 mt-1">
          {DAYS.map((day) => (
            <div key={day} className="flex-1 text-center text-[10px] text-slate-500">{day}</div>
          ))}
        </div>

        {/* Legend — only user subjects */}
        <div className="flex items-center gap-3 mt-3 text-xs text-slate-500 flex-wrap">
          {subjects.length === 0 ? (
            <span className="text-slate-600">Add subjects to see breakdown</span>
          ) : (
            subjects.map(s => (
              <span key={s.id} className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color_tag }} />
                {s.name}
              </span>
            ))
          )}
        </div>
      </div>
    </motion.div>
  );
};
