import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Flame } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { AnimatedCounter } from "./AnimatedCounter";

interface StreakData {
  current_streak: number;
  longest_streak: number;
  last_activity_timestamp: string | null;
}

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const StreakCard = () => {
  const { user } = useAuth();
  const [streak, setStreak] = useState<StreakData | null>(null);
  const [weekActivity, setWeekActivity] = useState<boolean[]>(Array(7).fill(false));

  useEffect(() => {
    if (!user) return;
    fetchStreak();
    fetchWeekActivity();

    const channel = supabase
      .channel("streak-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "user_streaks", filter: `user_id=eq.${user.id}` }, () => {
        fetchStreak();
        fetchWeekActivity();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const fetchStreak = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("user_streaks")
      .select("current_streak, longest_streak, last_activity_timestamp")
      .eq("user_id", user.id)
      .maybeSingle();
    if (data) setStreak(data as any);
  };

  const fetchWeekActivity = async () => {
    if (!user) return;
    const today = new Date();
    const dayOfWeek = today.getDay(); // 0=Sun
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(today);
    monday.setDate(today.getDate() + mondayOffset);
    monday.setHours(0, 0, 0, 0);

    const dates: string[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      dates.push(d.toISOString().split("T")[0]);
    }

    const { data } = await supabase
      .from("daily_activity")
      .select("activity_date")
      .eq("user_id", user.id)
      .gte("activity_date", dates[0])
      .lte("activity_date", dates[6]);

    const activeDates = new Set((data || []).map((d: any) => d.activity_date));
    const todayIdx = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    // Only show activity for today and past days, NEVER future
    setWeekActivity(dates.map((d, i) => i <= todayIdx && activeDates.has(d)));
  };

  const currentStreak = streak?.current_streak || 0;
  const todayIndex = new Date().getDay() === 0 ? 6 : new Date().getDay() - 1;

  const todayActive = weekActivity[todayIndex];
  const goalProgress = todayActive ? 100 : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      whileHover={{ scale: 1.02, transition: { duration: 0.2 } }}
      className="relative bg-slate-900/60 backdrop-blur-sm rounded-2xl p-6 border border-white/10 hover:border-orange-500/30 transition-colors group overflow-hidden"
    >
      {/* Hover glow */}
      <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-15 transition-opacity duration-300 blur-xl bg-gradient-to-br from-orange-500 to-red-500" />

      <div className="relative">
        {/* Streak Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <motion.div
              animate={currentStreak > 0 ? { scale: [1, 1.15, 1] } : {}}
              transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
              className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center shadow-lg shadow-orange-500/30"
            >
              <Flame className="w-7 h-7 text-white" />
            </motion.div>
            <div>
              <p className="text-slate-400 text-xs uppercase tracking-wider font-medium">Streak</p>
              <p className="text-3xl font-bold text-white">
                <AnimatedCounter value={currentStreak} />{" "}
                <span className="text-base font-medium text-orange-400">DAYS</span>
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-slate-500 text-xs">Best</p>
            <p className="text-lg font-bold text-amber-400">
              <AnimatedCounter value={streak?.longest_streak || 0} />
            </p>
          </div>
        </div>

        {/* Weekly Tracker */}
        <div className="flex items-center justify-between gap-2 mb-6">
          {DAYS.map((day, idx) => {
            const isToday = idx === todayIndex;
            const isActive = weekActivity[idx];
            const isFuture = idx > todayIndex;

            return (
              <motion.div
                key={day}
                whileHover={{ scale: 1.1 }}
                className="flex flex-col items-center gap-1.5"
              >
                <span className={`text-[10px] font-medium ${isToday ? "text-orange-400" : "text-slate-500"}`}>
                  {day}
                </span>
                <div className="relative">
                  {isToday && (
                    <motion.div
                      className="absolute inset-0 rounded-full border-2 border-orange-400"
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 3, ease: "linear" }}
                      style={{ margin: "-3px" }}
                    />
                  )}
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                      isActive
                        ? "bg-gradient-to-br from-green-400 to-emerald-500 shadow-lg shadow-green-500/30"
                        : isFuture
                        ? "bg-slate-800/50 border border-slate-800"
                        : "bg-slate-800 border border-slate-700"
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="w-2 h-2 rounded-full bg-white"
                      />
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Daily Goal Progress */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-400">Daily Goal</span>
            <span className="text-sm font-medium text-white">{goalProgress}%</span>
          </div>
          <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${goalProgress}%` }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-400"
            />
          </div>
        </div>
      </div>
    </motion.div>
  );
};
