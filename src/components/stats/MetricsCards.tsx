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
  const cards = [
    { icon: Clock, label: "Total Study Time", value: `${Math.floor(totalStudyTime / 60)}h ${totalStudyTime % 60}m`, color: "#8b5cf6", tip: "Total minutes studied across all subjects" },
    { icon: Zap, label: "Focus Today", value: `${focusToday}m`, color: "#f59e0b", tip: "Minutes of focused study today" },
    { icon: MessageSquare, label: "Doubts Asked", value: doubtsAsked, color: "#3b82f6", tip: "Total questions posted" },
    { icon: CheckCircle, label: "Answers Given", value: answersGiven, color: "#22c55e", tip: "Total answers contributed" },
    { icon: Target, label: "Accuracy", value: `${accuracy.toFixed(0)}%`, color: "#ef4444", tip: "Percentage of verified correct answers" },
    { icon: TrendingUp, label: "Confidence", value: `${confidence.toFixed(0)}%`, color: "#06b6d4", tip: "Overall confidence score across topics" },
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
              whileHover={{ scale: 1.04, transition: { duration: 0.2 } }}
              className="bg-slate-900/60 backdrop-blur-sm rounded-2xl p-4 border border-white/10 hover:border-white/20 transition-colors cursor-default"
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: `${card.color}15` }}
                >
                  <card.icon className="w-5 h-5" style={{ color: card.color }} />
                </div>
                <div className="min-w-0">
                  <p className="text-slate-500 text-[11px] truncate">{card.label}</p>
                  <p className="text-lg font-bold text-white">{card.value}</p>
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
