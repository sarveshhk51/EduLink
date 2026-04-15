import { motion } from "framer-motion";
import { BarChart3, MoreVertical } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface WeeklyData {
  week_start: string;
  doubts_asked: number;
  answers_given: number;
  points_earned: number;
  accuracy_percentage: number;
}

interface ProductivityChartProps {
  weeklyData: WeeklyData[];
}

export const ProductivityChart = ({ weeklyData }: ProductivityChartProps) => {
  const maxValue = Math.max(...weeklyData.map((w) => Math.max(w.doubts_asked, w.answers_given)), 1);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.1 }}
      whileHover={{ scale: 1.02, transition: { duration: 0.2 } }}
      className="relative bg-slate-900/60 backdrop-blur-sm rounded-2xl p-6 border border-white/10 group overflow-hidden"
    >
      <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-15 transition-opacity duration-300 blur-xl bg-gradient-to-r from-amber-500 to-orange-500" />

      <div className="relative">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <BarChart3 className="w-5 h-5 text-amber-400" />
            <h3 className="text-lg font-semibold text-white">Productivity Score</h3>
          </div>
          <MoreVertical className="w-4 h-4 text-slate-500" />
        </div>

        {/* Scale labels */}
        <div className="flex">
          <div className="flex flex-col justify-between text-[10px] text-slate-500 pr-2 h-32">
            {[maxValue, Math.round(maxValue * 0.5), 0].map((v) => (
              <span key={v}>{v}</span>
            ))}
          </div>
          <div className="flex-1 flex items-end gap-1 h-32">
            {weeklyData.map((week, idx) => (
              <Tooltip key={week.week_start}>
                <TooltipTrigger asChild>
                  <div className="flex-1 flex items-end gap-[2px]">
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${Math.max((week.doubts_asked / maxValue) * 100, 4)}%` }}
                      transition={{ delay: idx * 0.08, duration: 0.6, ease: "easeOut" }}
                      className="flex-1 rounded-t bg-gradient-to-t from-indigo-600 to-indigo-400 cursor-pointer hover:opacity-80 transition-opacity"
                    />
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${Math.max((week.answers_given / maxValue) * 100, 4)}%` }}
                      transition={{ delay: idx * 0.08 + 0.05, duration: 0.6, ease: "easeOut" }}
                      className="flex-1 rounded-t bg-gradient-to-t from-cyan-600 to-cyan-400 cursor-pointer hover:opacity-80 transition-opacity"
                    />
                  </div>
                </TooltipTrigger>
                <TooltipContent className="bg-slate-800 border-slate-700 text-white text-xs">
                  <p>{new Date(week.week_start).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</p>
                  <p className="text-indigo-400">{week.doubts_asked} doubts</p>
                  <p className="text-cyan-400">{week.answers_given} answers</p>
                </TooltipContent>
              </Tooltip>
            ))}
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 mt-3 text-xs text-slate-500">
          <span className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-indigo-500" /> Mo 3
          </span>
          <span className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-cyan-500" /> Metrics 2
          </span>
        </div>
      </div>
    </motion.div>
  );
};
