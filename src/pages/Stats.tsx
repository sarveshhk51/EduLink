import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  Brain,
  TrendingUp,
  Target,
  AlertTriangle,
  Clock,
  Flame,
  BarChart3,
  BookOpen,
  Sparkles,
  RefreshCw,
  Zap,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Progress } from "@/components/ui/progress";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface UserStats {
  total_doubts_asked: number;
  total_answers_given: number;
  verified_answers: number;
  study_streak: number;
  total_study_time_minutes: number;
  overall_confidence_score: number;
  accuracy_percentage: number;
  last_active_date: string | null;
}

interface TopicStat {
  section_id: string;
  doubts_count: number;
  answers_count: number;
  verified_count: number;
  confidence_score: number;
  time_spent_minutes: number;
  is_weak_topic: boolean;
  revision_due_at: string | null;
  last_studied_at: string | null;
  sections?: { name: string; color: string } | null;
}

interface WeeklyData {
  week_start: string;
  doubts_asked: number;
  answers_given: number;
  points_earned: number;
  accuracy_percentage: number;
}

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.08, duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
};

const Stats = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [topicStats, setTopicStats] = useState<TopicStat[]>([]);
  const [weeklyData, setWeeklyData] = useState<WeeklyData[]>([]);

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }
    fetchAll();
  }, [user]);

  const fetchAll = async () => {
    if (!user) return;
    setLoading(true);
    await Promise.all([fetchUserStats(), fetchTopicStats(), fetchWeeklyData()]);
    setLoading(false);
  };

  const fetchUserStats = async () => {
    const { data } = await supabase
      .from("user_stats")
      .select("*")
      .eq("user_id", user!.id)
      .maybeSingle();
    if (data) setUserStats(data as any);
  };

  const fetchTopicStats = async () => {
    const { data } = await supabase
      .from("topic_stats")
      .select("*, sections(name, color)")
      .eq("user_id", user!.id)
      .order("confidence_score", { ascending: true });
    if (data) setTopicStats(data as any);
  };

  const fetchWeeklyData = async () => {
    const { data } = await supabase
      .from("weekly_activity")
      .select("*")
      .eq("user_id", user!.id)
      .order("week_start", { ascending: false })
      .limit(8);
    if (data) setWeeklyData((data as any).reverse());
  };

  const hasActivity = userStats && (userStats.total_doubts_asked > 0 || userStats.total_answers_given > 0);
  const weakTopics = topicStats.filter((t) => t.is_weak_topic);
  const revisionDue = topicStats.filter(
    (t) => t.revision_due_at && new Date(t.revision_due_at) <= new Date()
  );

  // Calculate max for bar chart scaling
  const maxWeeklyValue = Math.max(
    ...weeklyData.map((w) => Math.max(w.doubts_asked, w.answers_given)),
    1
  );

  const StatCard = ({
    icon: Icon,
    label,
    value,
    color,
    tooltip,
    index,
  }: {
    icon: any;
    label: string;
    value: string | number;
    color: string;
    tooltip: string;
    index: number;
  }) => (
    <Tooltip>
      <TooltipTrigger asChild>
        <motion.div
          custom={index}
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          whileHover={{ scale: 1.03, transition: { duration: 0.2 } }}
          className="bg-slate-900/60 backdrop-blur-sm rounded-2xl p-5 border border-white/10 hover:border-amber-500/30 transition-colors cursor-default"
        >
          <div className="flex items-center gap-4">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center"
              style={{ backgroundColor: `${color}20` }}
            >
              <Icon className="w-6 h-6" style={{ color }} />
            </div>
            <div>
              <p className="text-slate-400 text-sm">{label}</p>
              <p className="text-2xl font-bold text-white">{value}</p>
            </div>
          </div>
        </motion.div>
      </TooltipTrigger>
      <TooltipContent className="bg-slate-800 border-slate-700 text-white">
        {tooltip}
      </TooltipContent>
    </Tooltip>
  );

  return (
    <DashboardLayout activeRoute="/stats">
      <div className="p-6 space-y-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center">
              <Brain className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">FocusAI Stats</h1>
              <p className="text-slate-400 text-sm">Your AI-powered performance insights</p>
            </div>
          </div>
          <motion.button
            whileHover={{ rotate: 180 }}
            transition={{ duration: 0.4 }}
            onClick={fetchAll}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            <RefreshCw className="w-5 h-5" />
          </motion.button>
        </motion.div>

        {loading ? (
          <div className="space-y-6">
            {[1, 2, 3].map((i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0 }}
                animate={{ opacity: [0.3, 0.6, 0.3] }}
                transition={{ repeat: Infinity, duration: 1.5, delay: i * 0.2 }}
                className="h-28 rounded-2xl bg-slate-800/50"
              />
            ))}
          </div>
        ) : !hasActivity ? (
          /* Empty state */
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-20"
          >
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
            >
              <Sparkles className="w-20 h-20 text-amber-400/40 mx-auto mb-6" />
            </motion.div>
            <h2 className="text-xl font-semibold text-white mb-2">No activity yet</h2>
            <p className="text-slate-400 max-w-md mx-auto">
              Start asking doubts or answering questions to unlock your FocusAI insights.
              All stats begin at zero and update in real-time as you learn!
            </p>
          </motion.div>
        ) : (
          <>
            {/* Overview Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                icon={BarChart3}
                label="Doubts Asked"
                value={userStats?.total_doubts_asked || 0}
                color="#3b82f6"
                tooltip="Total questions you've asked on the platform"
                index={0}
              />
              <StatCard
                icon={Target}
                label="Answers Given"
                value={userStats?.total_answers_given || 0}
                color="#22c55e"
                tooltip="Total answers you've contributed"
                index={1}
              />
              <StatCard
                icon={TrendingUp}
                label="Accuracy"
                value={`${Number(userStats?.accuracy_percentage || 0).toFixed(0)}%`}
                color="#f59e0b"
                tooltip="Percentage of your answers that were verified as correct"
                index={2}
              />
              <StatCard
                icon={Flame}
                label="Streak"
                value={`${userStats?.study_streak || 0} days`}
                color="#ef4444"
                tooltip="Your consecutive days of activity"
                index={3}
              />
            </div>

            {/* Confidence Score */}
            <motion.div
              custom={4}
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              className="bg-slate-900/60 backdrop-blur-sm rounded-2xl p-6 border border-white/10"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <Zap className="w-5 h-5 text-amber-400" />
                  <h3 className="text-lg font-semibold text-white">Overall Confidence</h3>
                </div>
                <span className="text-2xl font-bold text-amber-400">
                  {Number(userStats?.overall_confidence_score || 0).toFixed(0)}%
                </span>
              </div>
              <Progress
                value={Number(userStats?.overall_confidence_score || 0)}
                className="h-3 bg-slate-800"
              />
              <p className="text-slate-500 text-xs mt-2">
                Based on your verified answers and engagement across all topics
              </p>
            </motion.div>

            {/* Topic Performance */}
            {topicStats.length > 0 && (
              <motion.div
                custom={5}
                variants={fadeUp}
                initial="hidden"
                animate="visible"
                className="bg-slate-900/60 backdrop-blur-sm rounded-2xl p-6 border border-white/10"
              >
                <div className="flex items-center gap-3 mb-5">
                  <BookOpen className="w-5 h-5 text-indigo-400" />
                  <h3 className="text-lg font-semibold text-white">Topic Performance</h3>
                </div>
                <div className="space-y-4">
                  {topicStats.map((topic, idx) => (
                    <motion.div
                      key={topic.section_id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.1 }}
                      className="flex items-center gap-4"
                    >
                      <div
                        className="w-3 h-3 rounded-full flex-shrink-0"
                        style={{ backgroundColor: topic.sections?.color || "#6366f1" }}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium text-white truncate">
                            {topic.sections?.name || "Unknown"}
                          </span>
                          <div className="flex items-center gap-2">
                            {topic.is_weak_topic && (
                              <Tooltip>
                                <TooltipTrigger>
                                  <AlertTriangle className="w-4 h-4 text-orange-400" />
                                </TooltipTrigger>
                                <TooltipContent className="bg-slate-800 border-slate-700 text-white">
                                  Weak topic — needs more practice
                                </TooltipContent>
                              </Tooltip>
                            )}
                            <span className="text-xs text-slate-400">
                              {Number(topic.confidence_score).toFixed(0)}%
                            </span>
                          </div>
                        </div>
                        <Progress
                          value={Number(topic.confidence_score)}
                          className="h-2 bg-slate-800"
                        />
                        <div className="flex gap-4 mt-1 text-xs text-slate-500">
                          <span>{topic.doubts_count} doubts</span>
                          <span>{topic.answers_count} answers</span>
                          <span>{topic.verified_count} verified</span>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Weekly Activity Chart */}
            {weeklyData.length > 0 && (
              <motion.div
                custom={6}
                variants={fadeUp}
                initial="hidden"
                animate="visible"
                className="bg-slate-900/60 backdrop-blur-sm rounded-2xl p-6 border border-white/10"
              >
                <div className="flex items-center gap-3 mb-5">
                  <TrendingUp className="w-5 h-5 text-emerald-400" />
                  <h3 className="text-lg font-semibold text-white">Weekly Trends</h3>
                </div>
                <div className="flex items-end gap-2 h-40">
                  {weeklyData.map((week, idx) => (
                    <Tooltip key={week.week_start}>
                      <TooltipTrigger asChild>
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${Math.max((week.doubts_asked + week.answers_given) / (maxWeeklyValue * 2) * 100, 8)}%` }}
                          transition={{ delay: idx * 0.1, duration: 0.5, ease: "easeOut" }}
                          className="flex-1 rounded-t-lg bg-gradient-to-t from-amber-500/60 to-amber-400/30 cursor-pointer hover:from-amber-500/80 hover:to-amber-400/50 transition-colors min-w-0"
                        />
                      </TooltipTrigger>
                      <TooltipContent className="bg-slate-800 border-slate-700 text-white">
                        <p className="font-medium">{new Date(week.week_start).toLocaleDateString()}</p>
                        <p className="text-xs text-slate-400">{week.doubts_asked} doubts · {week.answers_given} answers</p>
                      </TooltipContent>
                    </Tooltip>
                  ))}
                </div>
                <div className="flex justify-between mt-2 text-xs text-slate-500">
                  {weeklyData.length > 0 && (
                    <>
                      <span>{new Date(weeklyData[0].week_start).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                      <span>{new Date(weeklyData[weeklyData.length - 1].week_start).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                    </>
                  )}
                </div>
              </motion.div>
            )}

            {/* Smart Suggestions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Weak Topics */}
              <motion.div
                custom={7}
                variants={fadeUp}
                initial="hidden"
                animate="visible"
                className="bg-slate-900/60 backdrop-blur-sm rounded-2xl p-6 border border-white/10"
              >
                <div className="flex items-center gap-3 mb-4">
                  <AlertTriangle className="w-5 h-5 text-orange-400" />
                  <h3 className="text-lg font-semibold text-white">Weak Topics</h3>
                </div>
                {weakTopics.length === 0 ? (
                  <p className="text-slate-500 text-sm">No weak topics detected yet. Keep studying!</p>
                ) : (
                  <div className="space-y-3">
                    {weakTopics.map((t) => (
                      <div key={t.section_id} className="flex items-center gap-3 px-3 py-2 rounded-lg bg-orange-500/10 border border-orange-500/20">
                        <div
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: t.sections?.color || "#f97316" }}
                        />
                        <span className="text-sm text-white">{t.sections?.name}</span>
                        <span className="text-xs text-orange-400 ml-auto">{Number(t.confidence_score).toFixed(0)}% confidence</span>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>

              {/* Revision Reminders */}
              <motion.div
                custom={8}
                variants={fadeUp}
                initial="hidden"
                animate="visible"
                className="bg-slate-900/60 backdrop-blur-sm rounded-2xl p-6 border border-white/10"
              >
                <div className="flex items-center gap-3 mb-4">
                  <Clock className="w-5 h-5 text-cyan-400" />
                  <h3 className="text-lg font-semibold text-white">Revision Due</h3>
                </div>
                {revisionDue.length === 0 ? (
                  <p className="text-slate-500 text-sm">No revisions due right now. Great job!</p>
                ) : (
                  <div className="space-y-3">
                    {revisionDue.map((t) => (
                      <div key={t.section_id} className="flex items-center gap-3 px-3 py-2 rounded-lg bg-cyan-500/10 border border-cyan-500/20">
                        <RefreshCw className="w-4 h-4 text-cyan-400" />
                        <span className="text-sm text-white">{t.sections?.name}</span>
                        <span className="text-xs text-cyan-400 ml-auto">
                          Due {t.revision_due_at ? new Date(t.revision_due_at).toLocaleDateString() : "now"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Stats;
