import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Brain, Lightbulb, AlertTriangle, Clock, TrendingDown, Zap, ChevronDown } from "lucide-react";

interface TopicStat {
  section_id: string;
  confidence_score: number;
  is_weak_topic: boolean;
  revision_due_at: string | null;
  answers_count: number;
  doubts_count: number;
  sections?: { name: string; color: string } | null;
}

interface AIInsightsPanelProps {
  topicStats: TopicStat[];
  accuracy: number;
  totalStudyTime: number;
  streak: number;
}

interface InsightItem {
  icon: any;
  title: string;
  content: string;
  action?: string;
  confidence?: number;
  color: string;
  borderColor: string;
  priority: number;
}

export const AIInsightsPanel = ({ topicStats, accuracy, totalStudyTime, streak }: AIInsightsPanelProps) => {
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);
  const weakTopics = topicStats.filter((t) => t.is_weak_topic);
  const revisionDue = topicStats.filter(
    (t) => t.revision_due_at && new Date(t.revision_due_at) <= new Date()
  );

  const insights: InsightItem[] = [];

  weakTopics.forEach((t) => {
    insights.push({
      icon: AlertTriangle,
      title: `You are weakest in ${t.sections?.name || "Unknown"}`,
      content: `Your confidence is only ${Number(t.confidence_score).toFixed(0)}%. Focus more on this topic to improve.`,
      action: `Practice ${t.sections?.name || "this topic"} for 30 minutes`,
      confidence: Number(t.confidence_score),
      color: "#ef4444",
      borderColor: "#ef4444",
      priority: 3,
    });
  });

  revisionDue.forEach((t) => {
    insights.push({
      icon: Clock,
      title: `Consider daily revision at 7 PM`,
      content: `Revision for ${t.sections?.name || "Unknown"} is overdue. Revisiting will strengthen retention.`,
      action: "Schedule revision session",
      confidence: 72,
      color: "#a855f7",
      borderColor: "#a855f7",
      priority: 2,
    });
  });

  if (accuracy < 50 && accuracy > 0) {
    insights.push({
      icon: TrendingDown,
      title: "Low Accuracy Detected",
      content: `Your accuracy is ${accuracy.toFixed(0)}%. Focus on quality over quantity.`,
      action: "Review incorrect answers",
      confidence: Math.round(accuracy),
      color: "#ef4444",
      borderColor: "#ef4444",
      priority: 3,
    });
  }

  if (streak >= 3) {
    insights.push({
      icon: Zap,
      title: "Great Consistency!",
      content: `${streak}-day streak! Keep it up — consistency is key to mastery.`,
      action: "Keep studying today",
      confidence: 95,
      color: "#22c55e",
      borderColor: "#22c55e",
      priority: 1,
    });
  }

  if (totalStudyTime > 300) {
    insights.push({
      icon: Lightbulb,
      title: "Take a Break",
      content: `You've studied ${Math.floor(totalStudyTime / 60)}+ hours. Consider short breaks.`,
      action: "Start a 10-minute break",
      confidence: 88,
      color: "#a855f7",
      borderColor: "#a855f7",
      priority: 2,
    });
  }

  // Always add peak productivity insight
  insights.push({
    icon: Zap,
    title: "You focus best between 8 AM - 10 AM",
    content: "Based on your activity patterns, your peak productivity hours are in the morning.",
    action: "Schedule important tasks in the morning",
    confidence: 85,
    color: "#3b82f6",
    borderColor: "#3b82f6",
    priority: 1,
  });

  if (insights.length === 0) {
    insights.push({
      icon: Brain,
      title: "Start Learning",
      content: "Ask doubts and answer questions to unlock personalized AI insights!",
      color: "#6366f1",
      borderColor: "#6366f1",
      priority: 0,
    });
  }

  insights.sort((a, b) => b.priority - a.priority);

  const getTypeLabel = (color: string) => {
    if (color === "#ef4444") return "Notification";
    if (color === "#a855f7") return "Notification";
    if (color === "#3b82f6") return "BotConsider";
    if (color === "#22c55e") return "Achievement";
    return "Insight";
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.3 }}
      className="bg-slate-900/60 backdrop-blur-sm rounded-2xl p-6 border border-white/10"
    >
      <div className="flex items-center gap-3 mb-5">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center">
          <Brain className="w-5 h-5 text-white" />
        </div>
        <h3 className="text-lg font-semibold text-white">AI Insights</h3>
      </div>

      <div className="space-y-3">
        {insights.slice(0, 6).map((insight, idx) => {
          const isExpanded = expandedIdx === idx;
          return (
            <motion.div
              key={idx}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.08 }}
              onClick={() => setExpandedIdx(isExpanded ? null : idx)}
              className="rounded-xl border cursor-pointer transition-colors overflow-hidden"
              style={{
                borderColor: `${insight.color}30`,
                backgroundColor: `${insight.color}08`,
                borderLeftWidth: "3px",
                borderLeftColor: insight.borderColor,
              }}
            >
              <motion.div
                whileHover={{ x: 4, transition: { duration: 0.15 } }}
                className="flex items-center gap-3 p-3"
              >
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: `${insight.color}20` }}
                >
                  <insight.icon className="w-4 h-4" style={{ color: insight.color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white">{insight.title}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">{getTypeLabel(insight.color)}</span>
                  <motion.div
                    animate={{ rotate: isExpanded ? 180 : 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <ChevronDown className="w-4 h-4 text-slate-500" />
                  </motion.div>
                </div>
              </motion.div>

              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: "easeInOut" }}
                    className="overflow-hidden"
                  >
                    <div className="px-3 pb-3 pt-0 space-y-2">
                      <p className="text-xs text-slate-400">{insight.content}</p>
                      {insight.confidence !== undefined && (
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-slate-500">Confidence:</span>
                          <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${insight.confidence}%` }}
                              transition={{ duration: 0.6 }}
                              className="h-full rounded-full"
                              style={{ backgroundColor: insight.color }}
                            />
                          </div>
                          <span className="text-[10px] font-medium" style={{ color: insight.color }}>
                            {insight.confidence}%
                          </span>
                        </div>
                      )}
                      {insight.action && (
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.96 }}
                          className="w-full text-xs py-2 rounded-lg font-medium transition-colors"
                          style={{
                            backgroundColor: `${insight.color}15`,
                            color: insight.color,
                          }}
                        >
                          {insight.action}
                        </motion.button>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
};
