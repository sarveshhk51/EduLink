import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Brain, RefreshCw, Sparkles, BookOpen, AlertTriangle, TrendingUp } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { StreakCard } from "@/components/stats/StreakCard";
import { MetricsCards } from "@/components/stats/MetricsCards";
import { ActivityHeatmap } from "@/components/stats/ActivityHeatmap";
import { AIInsightsPanel } from "@/components/stats/AIInsightsPanel";
import { ConsistencyDonut } from "@/components/stats/ConsistencyDonut";
import { ProductivityChart } from "@/components/stats/ProductivityChart";
import { WeeklyStudyChart } from "@/components/stats/WeeklyStudyChart";
import { SessionsTimetable } from "@/components/stats/SessionsTimetable";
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

            {/* Row 4: Heatmap */}
            <ActivityHeatmap />

            {/* Row 5: Sessions Timetable */}
            <SessionsTimetable />

            {/* Row 6: Topic Performance */}
            {topicStats.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                whileHover={{ scale: 1.01, transition: { duration: 0.2 } }}
                className="relative bg-slate-900/60 backdrop-blur-sm rounded-2xl p-6 border border-white/10 group overflow-hidden"
              >
                <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-10 transition-opacity duration-300 blur-xl bg-gradient-to-r from-indigo-500 to-purple-500" />
                <div className="relative">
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
                        <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: topic.sections?.color || "#6366f1" }} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm font-medium text-white truncate">{topic.sections?.name || "Unknown"}</span>
                            <div className="flex items-center gap-2">
                              {topic.is_weak_topic && (
                                <Tooltip>
                                  <TooltipTrigger>
                                    <AlertTriangle className="w-4 h-4 text-orange-400" />
                                  </TooltipTrigger>
                                  <TooltipContent className="bg-slate-800 border-slate-700 text-white">Weak topic — needs more practice</TooltipContent>
                                </Tooltip>
                              )}
                              <span className="text-xs text-slate-400">{Number(topic.confidence_score).toFixed(0)}%</span>
                            </div>
                          </div>
                          <Progress value={Number(topic.confidence_score)} className="h-2 bg-slate-800" />
                          <div className="flex gap-4 mt-1 text-xs text-slate-500">
                            <span>{topic.doubts_count} doubts</span>
                            <span>{topic.answers_count} answers</span>
                            <span>{topic.verified_count} verified</span>
                          </div>
                        </div>
                      </motion.div>
                    ))}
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
