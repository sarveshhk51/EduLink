import { motion } from "framer-motion";
import {
  Clock,
  Target,
  MessageSquare,
  CheckCircle,
  Zap,
  TrendingUp,
} from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { AnimatedCounter } from "./AnimatedCounter";

interface MetricsCardsProps {
  totalStudyTime: number;
  focusToday: number;
  doubtsAsked: number;
  answersGiven: number;
  accuracy: number;
  confidence: number;
}

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.06, duration: 0.4, ease: "easeOut" as const },
  }),
};

export const MetricsCards = ({
  totalStudyTime,
  focusToday,
  doubtsAsked,
  answersGiven,
  accuracy,
  confidence,
}: MetricsCardsProps) => {
  const hours = Math.floor(totalStudyTime / 60);
  const mins = totalStudyTime % 60;

  const cards = [
    { icon: Clock, label: "Total Study Time", numValue: hours, suffix: `h ${mins}m`, useCounter: true, color: "#8b5cf6", tip: "Total minutes studied across all subjects" },
    { icon: Zap, label: "Focus Today", numValue: focusToday, suffix: "m", useCounter: true, color: "#f59e0b", tip: "Minutes of focused study today" },
    { icon: MessageSquare, label: "Doubts Asked", numValue: doubtsAsked, suffix: "", useCounter: true, color: "#3b82f6", tip: "Total questions posted" },
    { icon: CheckCircle, label: "Answers Given", numValue: answersGiven, suffix: "", useCounter: true, color: "#22c55e", tip: "Total answers contributed" },
    { icon: Target, label: "Accuracy", numValue: accuracy, suffix: "%", useCounter: true, color: "#ef4444", tip: "Percentage of verified correct answers" },
    { icon: TrendingUp, label: "Confidence", numValue: confidence, suffix: "%", useCounter: true, color: "#06b6d4", tip: "Overall confidence score across topics" },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
      {cards.map((card, i) => (
        <Tooltip key={card.label}>
          <TooltipTrigger asChild>
            <motion.div
              custom={i}
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              whileHover={{
                scale: 1.04,
                transition: { duration: 0.2 },
              }}
              className="relative bg-slate-900/60 backdrop-blur-sm rounded-2xl p-4 border border-white/10 hover:border-white/20 transition-colors cursor-default group overflow-hidden"
            >
              {/* Hover glow */}
              <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-20 transition-opacity duration-300 blur-xl" style={{ background: `linear-gradient(135deg, ${card.color}, transparent)` }} />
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
                    <AnimatedCounter value={card.numValue} suffix={card.suffix} />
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
