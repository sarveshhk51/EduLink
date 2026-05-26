import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Trophy, Medal, Star, TrendingUp, MessageSquare, CheckCircle2, BadgeCheck } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { PullToRefresh } from "@/components/PullToRefresh";
import { VerifiedBadge } from "@/components/VerifiedBadge";

interface LeaderboardEntry {
  user_id: string;
  full_name: string | null;
  email: string;
  answer_count: number;
  verified_count: number;
  rank: number;
  is_id_verified: boolean;
}

const Leaderboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [leaders, setLeaders] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate("/login");
        return;
      }
      fetchLeaderboard();
    };
    
    checkAuth();

    // Real-time subscription for answers
    const channel = supabase
      .channel('leaderboard-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'answers' },
        () => fetchLeaderboard()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [navigate]);

  const fetchLeaderboard = async () => {
    // Get answer counts per user
    const { data: answers, error } = await supabase
      .from("answers")
      .select("user_id, is_verified");

    if (error) {
      console.error("Error fetching answers:", error);
      setLoading(false);
      return;
    }

    // Get profiles with id_verified status (safe public fields only)
    const { data: profiles } = await supabase
      .rpc("get_public_profiles") as { data: any[] | null };

    // Aggregate by user
    const userStats: Record<string, { answer_count: number; verified_count: number }> = {};
    
    answers?.forEach(answer => {
      if (!userStats[answer.user_id]) {
        userStats[answer.user_id] = { answer_count: 0, verified_count: 0 };
      }
      userStats[answer.user_id].answer_count++;
      if (answer.is_verified === 'verified') {
        userStats[answer.user_id].verified_count++;
      }
    });

    // Build leaderboard
    const leaderboard: LeaderboardEntry[] = Object.entries(userStats)
      .map(([user_id, stats]) => {
        const profile = profiles?.find(p => p.id === user_id);
        return {
          user_id,
          full_name: profile?.full_name || null,
          email: profile?.email || 'Unknown',
          answer_count: stats.answer_count,
          verified_count: stats.verified_count,
          rank: 0,
          is_id_verified: profile?.id_verified === 'verified'
        };
      })
      .sort((a, b) => {
        // Sort by verified count first, then answer count
        if (b.verified_count !== a.verified_count) return b.verified_count - a.verified_count;
        return b.answer_count - a.answer_count;
      })
      .map((entry, index) => ({ ...entry, rank: index + 1 }));

    setLeaders(leaderboard);
    setLoading(false);
  };

  const getMedalColor = (rank: number) => {
    switch (rank) {
      case 1: return { bg: "from-yellow-400 to-amber-500", text: "text-yellow-400", glow: "shadow-yellow-500/50" };
      case 2: return { bg: "from-slate-300 to-slate-400", text: "text-slate-300", glow: "shadow-slate-400/50" };
      case 3: return { bg: "from-amber-600 to-amber-700", text: "text-amber-600", glow: "shadow-amber-600/50" };
      default: return { bg: "from-slate-600 to-slate-700", text: "text-slate-500", glow: "" };
    }
  };

  const MedalIcon = ({ rank }: { rank: number }) => {
    const colors = getMedalColor(rank);
    
    if (rank > 3) {
      return (
        <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center">
          <span className="text-slate-400 font-bold">{rank}</span>
        </div>
      );
    }

    return (
      <motion.div
        initial={{ scale: 0, rotate: -180 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ 
          type: "spring", 
          stiffness: 260, 
          damping: 20, 
          delay: rank * 0.1 
        }}
        className={`relative w-14 h-14 rounded-full bg-gradient-to-br ${colors.bg} flex items-center justify-center shadow-lg ${colors.glow}`}
      >
        <motion.div
          animate={{ 
            rotate: [0, 10, -10, 10, 0],
            scale: [1, 1.1, 1, 1.1, 1]
          }}
          transition={{ 
            duration: 2, 
            repeat: Infinity, 
            repeatDelay: 3 
          }}
        >
          {rank === 1 && <Trophy className="w-7 h-7 text-slate-900" />}
          {rank === 2 && <Medal className="w-7 h-7 text-slate-700" />}
          {rank === 3 && <Medal className="w-7 h-7 text-slate-900" />}
        </motion.div>
        
        {/* Sparkle effect for top 3 */}
        <motion.div
          animate={{ 
            opacity: [0, 1, 0],
            scale: [0.5, 1.2, 0.5]
          }}
          transition={{ 
            duration: 1.5, 
            repeat: Infinity, 
            repeatDelay: 2 
          }}
          className="absolute -top-1 -right-1"
        >
          <Star className={`w-4 h-4 ${colors.text} fill-current`} />
        </motion.div>
      </motion.div>
    );
  };

  return (
    <DashboardLayout activeRoute="/leaderboard">
      <PullToRefresh onRefresh={fetchLeaderboard} className="h-full">
        <div className="p-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
            <Trophy className="w-8 h-8 text-amber-400" />
            Leaderboard
          </h1>
          <p className="text-slate-400">Top contributors in our community</p>
        </motion.div>

        {loading ? (
          <div className="grid gap-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-24 rounded-2xl bg-slate-800/50 animate-pulse" />
            ))}
          </div>
        ) : leaders.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-16"
          >
            <TrendingUp className="w-20 h-20 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-400 text-lg">No contributors yet.</p>
            <p className="text-slate-500 mt-2">Be the first to answer a doubt!</p>
          </motion.div>
        ) : (
          <div className="space-y-4">
            {/* Top 3 Podium */}
            <div className="grid grid-cols-3 gap-2 sm:gap-4 mb-8">
              {[2, 1, 3].map((rank) => {
                const leader = leaders.find(l => l.rank === rank);
                if (!leader) return <div key={rank} />;
                
                const colors = getMedalColor(rank);
                const height = rank === 1 ? "h-36 sm:h-48" : rank === 2 ? "h-28 sm:h-40" : "h-24 sm:h-32";
                
                return (
                  <motion.div
                    key={rank}
                    initial={{ opacity: 0, y: 50 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: rank * 0.2, type: "spring", stiffness: 200 }}
                    className={`flex flex-col items-center justify-end ${rank === 1 ? "order-2" : rank === 2 ? "order-1" : "order-3"}`}
                  >
                    <motion.div
                      whileHover={{ scale: 1.05 }}
                      className={`${height} w-full bg-gradient-to-t from-slate-800 to-slate-900 rounded-t-2xl border border-white/10 flex flex-col items-center justify-center p-2 sm:p-4`}
                    >
                      <MedalIcon rank={rank} />
                      <p className="text-white font-semibold mt-2 sm:mt-3 text-center truncate w-full text-xs sm:text-base flex items-center justify-center gap-1">
                        {leader.full_name || leader.email.split('@')[0]}
                        {leader.is_id_verified && <VerifiedBadge size="sm" showTooltip={false} />}
                      </p>
                      <div className="flex items-center gap-1 sm:gap-2 mt-1 sm:mt-2">
                        <span className={`text-xs sm:text-sm ${colors.text}`}>
                          {leader.verified_count} <span className="hidden sm:inline">verified</span>
                        </span>
                      </div>
                    </motion.div>
                  </motion.div>
                );
              })}
            </div>

            {/* Rest of the leaderboard */}
            <AnimatePresence>
              {leaders.slice(3).map((leader, index) => (
                <motion.div
                  key={leader.user_id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  whileHover={{ scale: 1.01, x: 5 }}
                  className={`bg-slate-900/50 rounded-2xl p-4 border border-white/10 hover:border-amber-500/30 transition-all ${
                    leader.user_id === user?.id ? "ring-2 ring-amber-500/50" : ""
                  }`}
                >
                  <div className="flex items-center gap-3 sm:gap-4">
                    <MedalIcon rank={leader.rank} />
                    
                    <div className="flex-1 min-w-0">
                      <p className="text-white font-semibold truncate text-sm sm:text-base flex items-center gap-1">
                        {leader.full_name || leader.email.split('@')[0]}
                        {leader.is_id_verified && <VerifiedBadge size="sm" />}
                        {leader.user_id === user?.id && (
                          <span className="ml-1 text-xs text-amber-400">(You)</span>
                        )}
                      </p>
                      <p className="text-slate-500 text-xs sm:text-sm truncate">{leader.email}</p>
                    </div>
                    
                    <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1 sm:gap-6 text-xs sm:text-sm">
                      <div className="flex items-center gap-1 sm:gap-2 text-slate-400">
                        <MessageSquare className="w-3 h-3 sm:w-4 sm:h-4" />
                        <span>{leader.answer_count}</span>
                      </div>
                      <div className="flex items-center gap-1 sm:gap-2 text-green-400">
                        <CheckCircle2 className="w-3 h-3 sm:w-4 sm:h-4" />
                        <span>{leader.verified_count}</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
        </div>
      </PullToRefresh>
    </DashboardLayout>
  );
};

export default Leaderboard;
