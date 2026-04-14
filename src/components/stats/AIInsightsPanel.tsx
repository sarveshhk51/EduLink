import { motion } from "framer-motion";
import { Brain, Lightbulb, AlertTriangle, Clock, TrendingDown, Zap } from "lucide-react";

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

export const AIInsightsPanel = ({ topicStats, accuracy, totalStudyTime, streak }: AIInsightsPanelProps) => {
  const weakTopics = topicStats.filter((t) => t.is_weak_topic);
  const revisionDue = topicStats.filter(
    (t) => t.revision_due_at && new Date(t.revision_due_at) <= new Date()
  );

  const insights: { icon: any; title: string; content: string; color: string; priority: number }[] = [];

  // Weak subject alerts
  weakTopics.forEach((t) => {
    insights.push({
      icon: AlertTriangle,
      title: `Weak: ${t.sections?.name || "Unknown"}`,
      content: `Your confidence is only ${Number(t.confidence_score).toFixed(0)}%. Focus more on this topic to improve.`,
      color: "#f97316",
      priority: 3,
    });
  });

  // Revision reminders
  revisionDue.forEach((t) => {
    insights.push({
      icon: Clock,
      title: `Revise: ${t.sections?.name || "Unknown"}`,
      content: `Revision is overdue. Revisiting this topic will strengthen retention.`,
      color: "#06b6d4",
      priority: 2,
    });
  });

  // Accuracy insight
  if (accuracy < 50 && accuracy > 0) {
    insights.push({
      icon: TrendingDown,
      title: "Low Accuracy Detected",
      content: `Your accuracy is ${accuracy.toFixed(0)}%. Focus on quality over quantity in your answers.`,
      color: "#ef4444",
      priority: 3,
    });
  }

  // Streak encouragement
  if (streak >= 3) {
    insights.push({
      icon: Zap,
      title: "Great Consistency!",
      content: `${streak}-day streak! Keep it up — consistency is key to mastery.`,
      color: "#22c55e",
      priority: 1,
    });
  }

  // Burnout detection
  if (totalStudyTime > 300) {
    insights.push({
      icon: Lightbulb,
      title: "Take a Break",
      content: `You've studied ${Math.floor(totalStudyTime / 60)}+ hours. Consider short breaks to maintain focus.`,
      color: "#a855f7",
      priority: 2,
    });
  }

  if (insights.length === 0) {
    insights.push({
      icon: Brain,
      title: "Start Learning",
      content: "Ask doubts and answer questions to unlock personalized AI insights!",
      color: "#6366f1",
      priority: 0,
    });
  }

  insights.sort((a, b) => b.priority - a.priority);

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
        {insights.slice(0, 6).map((insight, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.08 }}
            whileHover={{ x: 4, transition: { duration: 0.15 } }}
            className="flex items-start gap-3 p-3 rounded-xl border transition-colors cursor-default"
            style={{ borderColor: `${insight.color}30`, backgroundColor: `${insight.color}08` }}
          >
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
              style={{ backgroundColor: `${insight.color}20` }}
            >
              <insight.icon className="w-4 h-4" style={{ color: insight.color }} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-white">{insight.title}</p>
              <p className="text-xs text-slate-400 mt-0.5">{insight.content}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
};
