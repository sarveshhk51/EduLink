import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CalendarDays } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface DayData {
  date: string;
  score: number;
}

export const ActivityHeatmap = () => {
  const { user } = useAuth();
  const [days, setDays] = useState<DayData[]>([]);

  useEffect(() => {
    if (!user) return;
    fetchActivity();
  }, [user]);

  const fetchActivity = async () => {
    if (!user) return;
    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

    const { data } = await supabase
      .from("daily_activity")
      .select("activity_date, doubts_count, answers_count, study_minutes, productivity_score")
      .eq("user_id", user.id)
      .gte("activity_date", threeMonthsAgo.toISOString().split("T")[0])
      .order("activity_date", { ascending: true });

    if (data) {
      setDays(
        (data as any[]).map((d) => ({
          date: d.activity_date,
          score: d.doubts_count + d.answers_count + Math.floor(d.study_minutes / 10),
        }))
      );
    }
  };

  const grid: DayData[] = [];
  const today = new Date();
  for (let i = 90; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dateStr = d.toISOString().split("T")[0];
    const found = days.find((x) => x.date === dateStr);
    grid.push({ date: dateStr, score: found?.score || 0 });
  }

  const getColor = (score: number) => {
    if (score === 0) return "bg-slate-800";
    if (score <= 2) return "bg-emerald-900/60";
    if (score <= 5) return "bg-emerald-700/70";
    if (score <= 10) return "bg-emerald-500/80";
    return "bg-emerald-400";
  };

  const weeks: DayData[][] = [];
  for (let i = 0; i < grid.length; i += 7) {
    weeks.push(grid.slice(i, i + 7));
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.1 }}
      whileHover={{ scale: 1.02, transition: { duration: 0.2 } }}
      className="relative bg-slate-900/60 backdrop-blur-sm rounded-2xl p-6 border border-white/10 group overflow-hidden"
    >
      <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-15 transition-opacity duration-300 blur-xl bg-gradient-to-r from-emerald-500 to-cyan-500" />

      <div className="relative">
        <div className="flex items-center gap-3 mb-4">
          <CalendarDays className="w-5 h-5 text-emerald-400" />
          <h3 className="text-lg font-semibold text-white">Activity Heatmap</h3>
        </div>

        <div className="flex gap-[3px] overflow-x-auto pb-2">
          {weeks.map((week, wi) => (
            <div key={wi} className="flex flex-col gap-[3px]">
              {week.map((day, di) => (
                <Tooltip key={day.date}>
                  <TooltipTrigger asChild>
                    <motion.div
                      initial={{ opacity: 0, scale: 0.5 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: (wi * 7 + di) * 0.005, duration: 0.3 }}
                      whileHover={{ scale: 1.5 }}
                      className={`w-3 h-3 rounded-sm cursor-pointer ${getColor(day.score)} transition-colors`}
                    />
                  </TooltipTrigger>
                  <TooltipContent className="bg-slate-800 border-slate-700 text-white text-xs">
                    <p>{new Date(day.date).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</p>
                    <p className="text-slate-400">{day.score} activities</p>
                  </TooltipContent>
                </Tooltip>
              ))}
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 mt-3 text-xs text-slate-500">
          <span>Less</span>
          {["bg-slate-800", "bg-emerald-900/60", "bg-emerald-700/70", "bg-emerald-500/80", "bg-emerald-400"].map((c, i) => (
            <div key={i} className={`w-3 h-3 rounded-sm ${c}`} />
          ))}
          <span>More</span>
        </div>
      </div>
    </motion.div>
  );
};
