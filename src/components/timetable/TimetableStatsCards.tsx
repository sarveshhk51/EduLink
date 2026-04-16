import { motion } from "framer-motion";
import { Clock, Zap, BookOpen, Target, TrendingUp, Flame } from "lucide-react";
import { AnimatedCounter } from "@/components/stats/AnimatedCounter";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface TimetableStatsCardsProps {
  totalStudyMinutes: number;
  sessionsCompleted: number;
  totalSlots: number;
  streak: number;
  fitnessScore: number;
  subjectCount: number;
}

export const TimetableStatsCards = ({
  totalStudyMinutes,
  sessionsCompleted,
  totalSlots,
  streak,
  fitnessScore,
  subjectCount,
}: TimetableStatsCardsProps) => {
  const hours = Math.floor(totalStudyMinutes / 60);
  const mins = totalStudyMinutes % 60;
  const completionPct = totalSlots > 0 ? Math.round((sessionsCompleted / totalSlots) * 100) : 0;

  const cards = [
    { icon: Clock, label: "Study Time", value: hours, suffix: `h ${mins}m`, color: "#8b5cf6", tip: "Total scheduled study time" },
    { icon: Zap, label: "Completed", value: sessionsCompleted, suffix: `/${totalSlots}`, color: "#22c55e", tip: "Sessions completed vs total" },
    { icon: Target, label: "Completion", value: completionPct, suffix: "%", color: "#f59e0b", tip: "Timetable completion percentage" },
    { icon: Flame, label: "Streak", value: streak, suffix: " days", color: "#ef4444", tip: "Current study streak" },
    { icon: TrendingUp, label: "Fitness", value: fitnessScore, suffix: "", color: "#06b6d4", tip: "GA optimization score" },
    { icon: BookOpen, label: "Subjects", value: subjectCount, suffix: "", color: "#3b82f6", tip: "Subjects in timetable" },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      {cards.map((card, i) => (
        <Tooltip key={card.label}>
          <TooltipTrigger asChild>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06, duration: 0.4 }}
              whileHover={{ scale: 1.04, transition: { duration: 0.2 } }}
              className="relative bg-slate-900/60 backdrop-blur-sm rounded-2xl p-4 border border-white/10 hover:border-white/20 transition-colors cursor-default group overflow-hidden"
            >
              <div
                className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-20 transition-opacity duration-300 blur-xl"
                style={{ background: `linear-gradient(135deg, ${card.color}, transparent)` }}
              />
              <div className="relative flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: `${card.color}15` }}
                >
                  <card.icon className="w-5 h-5" style={{ color: card.color }} />
                </div>
                <div className="min-w-0">
                  <p className="text-slate-500 text-[11px] truncate">{card.label}</p>
                  <p className="text-lg font-bold text-white">
                    <AnimatedCounter value={card.value} suffix={card.suffix} />
                  </p>
                </div>
              </div>
            </motion.div>
          </TooltipTrigger>
          <TooltipContent className="bg-slate-800 border-slate-700 text-white">{card.tip}</TooltipContent>
        </Tooltip>
      ))}
    </div>
  );
};
