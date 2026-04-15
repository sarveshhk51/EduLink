import { motion } from "framer-motion";
import { Clock, MoreVertical } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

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

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const WeeklyStudyChart = ({ weeklyData }: WeeklyStudyChartProps) => {
  // Create bar data from weekly data for visualization  
  const maxVal = Math.max(...weeklyData.map((w) => w.doubts_asked + w.answers_given), 1);
  const hours = [0, 3, 5, 7, 10].reverse();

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
            {hours.map((h) => (
              <span key={h}>{h} MM</span>
            ))}
          </div>
          <div className="flex-1 flex items-end gap-2 h-32">
            {DAYS.map((day, idx) => {
              const weekData = weeklyData[idx % weeklyData.length];
              const value = weekData ? weekData.doubts_asked + weekData.answers_given : 0;
              const height = Math.max((value / maxVal) * 100, 5);

              return (
                <Tooltip key={day}>
                  <TooltipTrigger asChild>
                    <div className="flex-1 flex flex-col items-center gap-1">
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${height}%` }}
                        transition={{ delay: idx * 0.08, duration: 0.6, ease: "easeOut" }}
                        className="w-full rounded-t-lg bg-gradient-to-t from-blue-600/60 to-blue-400/30 cursor-pointer hover:from-blue-600/80 hover:to-blue-400/50 transition-colors"
                      />
                    </div>
                  </TooltipTrigger>
                  <TooltipContent className="bg-slate-800 border-slate-700 text-white text-xs">
                    {day}: {value} activities
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </div>
        </div>
        <div className="flex pl-8 mt-1">
          {DAYS.map((day) => (
            <div key={day} className="flex-1 text-center text-[10px] text-slate-500">{day}</div>
          ))}
        </div>

        {/* Legend */}
        <div className="flex items-center gap-3 mt-3 text-xs text-slate-500 flex-wrap">
          <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-green-500" /> Study</span>
          <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-amber-500" /> Active 2</span>
          <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-indigo-500" /> Physs</span>
          <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-red-500" /> Snoo 2</span>
          <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-cyan-500" /> Toomatics</span>
        </div>
      </div>
    </motion.div>
  );
};
