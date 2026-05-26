import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Brain, RefreshCw, BookOpen, AlertTriangle, TrendingUp } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { StreakCard } from "@/components/stats/StreakCard";
import { MetricsCards } from "@/components/stats/MetricsCards";
import { AIInsightsPanel } from "@/components/stats/AIInsightsPanel";
import { ConsistencyDonut } from "@/components/stats/ConsistencyDonut";
import { ProductivityChart } from "@/components/stats/ProductivityChart";
import { WeeklyStudyChart } from "@/components/stats/WeeklyStudyChart";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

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

const Stats = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [topicStats, setTopicStats] = useState<TopicStat[]>([]);
  const [weeklyData, setWeeklyData] = useState<WeeklyData[]>([]);

  useEffect(() => {
    if (!user) { navigate("/login"); return; }
    fetchAll();
  }, [user]);

  const fetchAll = async () => {
    if (!user) return;
    setLoading(true);
    await Promise.all([fetchUserStats(), fetchTopicStats(), fetchWeeklyData()]);
    setLoading(false);
  };

  const fetchUserStats = async () => {
    const { data } = await supabase.from("user_stats").select("*").eq("user_id", user!.id).maybeSingle();
    if (data) setUserStats(data as any);
  };

  const fetchTopicStats = async () => {
    const { data } = await supabase.from("topic_stats").select("*, sections(name, color)").eq("user_id", user!.id).order("confidence_score", { ascending: true });
    if (data) setTopicStats(data as any);
  };

  const fetchWeeklyData = async () => {
    const { data } = await supabase.from("weekly_activity").select("*").eq("user_id", user!.id).order("week_start", { ascending: false }).limit(8);
    if (data) setWeeklyData((data as any).reverse());
  };

  const hasActivity = userStats && (userStats.total_doubts_asked > 0 || userStats.total_answers_given > 0);

  return (
    <DashboardLayout activeRoute="/stats">
      <div className="p-6 space-y-6">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center">
              <Brain className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Stats</h1>
              <p className="text-slate-400 text-sm">AI-powered performance insights</p>
            </div>
          </div>
          <motion.button
            whileHover={{ rotate: 180 }}
            whileTap={{ scale: 0.96 }}
            transition={{ duration: 0.4 }}
            onClick={fetchAll}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            <RefreshCw className="w-5 h-5" />
          </motion.button>
        </motion.div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0 }}
                animate={{ opacity: [0.3, 0.6, 0.3] }}
                transition={{ repeat: Infinity, duration: 1.5, delay: i * 0.2 }}
                className="h-24 rounded-2xl bg-slate-800/50"
              />
            ))}
          </div>
        ) : (
          <>
            {/* Row 1: Streak + Metrics */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-1">
                <StreakCard />
              </div>
              <div className="lg:col-span-2">
                <MetricsCards
                  totalStudyTime={userStats?.total_study_time_minutes || 0}
                  focusToday={0}
                  doubtsAsked={userStats?.total_doubts_asked || 0}
                  answersGiven={userStats?.total_answers_given || 0}
                  accuracy={Number(userStats?.accuracy_percentage || 0)}
                  confidence={Number(userStats?.overall_confidence_score || 0)}
                />
              </div>
            </div>

            {/* Row 2: Productivity + Consistency */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <ProductivityChart weeklyData={weeklyData} />
              <ConsistencyDonut
                consistency={Number(userStats?.overall_confidence_score || 0)}
                goalMetDays={0}
                totalDays={7}
              />
            </div>

            {/* Row 3: Weekly Study + AI Insights */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <WeeklyStudyChart weeklyData={weeklyData} />
              <AIInsightsPanel
                topicStats={topicStats}
                accuracy={Number(userStats?.accuracy_percentage || 0)}
                totalStudyTime={userStats?.total_study_time_minutes || 0}
                streak={userStats?.study_streak || 0}
              />
            </div>



            {topicStats.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="relative bg-gradient-to-br from-slate-900/80 to-slate-900/40 backdrop-blur-sm rounded-2xl p-6 border border-white/10 overflow-hidden"
              >
                <div className="absolute -top-24 -right-24 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

                <div className="relative">
                  <div className="flex items-center justify-between mb-5">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-indigo-400/20 flex items-center justify-center">
                        <BookOpen className="w-4 h-4 text-indigo-300" />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-white leading-none">Topic Performance</h3>
                        <p className="text-[11px] text-slate-500 mt-1">Confidence per subject area</p>
                      </div>
                    </div>
                    <span className="text-[11px] px-2.5 py-1 rounded-full bg-white/5 text-slate-400 border border-white/5">
                      {topicStats.length} topics
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {topicStats.map((topic, idx) => {
                      const score = Number(topic.confidence_score);
                      const color = topic.sections?.color || "#6366f1";
                      const trend = score >= 70 ? "Strong" : score >= 40 ? "Improving" : "Needs work";
                      const trendColor = score >= 70 ? "text-emerald-400" : score >= 40 ? "text-amber-400" : "text-red-400";
                      return (
                        <motion.div
                          key={topic.section_id}
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.05 }}
                          whileHover={{ scale: 1.02, y: -2 }}
                          className="group relative rounded-xl p-4 border border-white/5 bg-slate-950/40 hover:border-white/15 transition-all overflow-hidden"
                          style={{ borderLeftWidth: 3, borderLeftColor: color }}
                        >
                          <div
                            className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                            style={{ background: `radial-gradient(circle at 0% 50%, ${color}18, transparent 60%)` }}
                          />
                          <div className="relative">
                            <div className="flex items-start justify-between gap-3 mb-3">
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-white truncate">
                                  {topic.sections?.name || "Unknown"}
                                </p>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <span className={`text-[10px] font-medium ${trendColor}`}>{trend}</span>
                                  {topic.is_weak_topic && (
                                    <Tooltip>
                                      <TooltipTrigger>
                                        <AlertTriangle className="w-3 h-3 text-orange-400" />
                                      </TooltipTrigger>
                                      <TooltipContent className="bg-slate-800 border-slate-700 text-white">
                                        Weak topic — needs more practice
                                      </TooltipContent>
                                    </Tooltip>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-baseline gap-0.5 flex-shrink-0">
                                <span className="text-2xl font-bold text-white tabular-nums">{score.toFixed(0)}</span>
                                <span className="text-xs text-slate-500">%</span>
                              </div>
                            </div>

                            <div className="relative h-1.5 rounded-full bg-slate-800/80 overflow-hidden mb-3">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${Math.min(100, score)}%` }}
                                transition={{ duration: 0.8, delay: 0.2 + idx * 0.05, ease: "easeOut" }}
                                className="absolute inset-y-0 left-0 rounded-full"
                                style={{ background: `linear-gradient(90deg, ${color}, ${color}cc)` }}
                              />
                            </div>

                            <div className="flex items-center gap-3 text-[11px] text-slate-500">
                              <span className="flex items-center gap-1">
                                <span className="w-1 h-1 rounded-full bg-blue-400" />
                                {topic.doubts_count} doubts
                              </span>
                              <span className="flex items-center gap-1">
                                <span className="w-1 h-1 rounded-full bg-emerald-400" />
                                {topic.answers_count} answers
                              </span>
                              <span className="flex items-center gap-1">
                                <span className="w-1 h-1 rounded-full bg-violet-400" />
                                {topic.verified_count} verified
                              </span>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Stats;
