import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { MessageSquare, Clock, X, ChevronDown, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import DashboardLayout from "@/components/layout/DashboardLayout";

interface Doubt {
  id: string;
  title: string;
  content: string;
  section_id: string;
  user_id: string;
  created_at: string;
  answer_count: number;
  logic_verified: string;
  sections?: { name: string; color: string } | null;
}

const MyDoubts = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [doubts, setDoubts] = useState<Doubt[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedDoubt, setExpandedDoubt] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }
    fetchMyDoubts();
    
    // Real-time subscription
    const channel = supabase
      .channel('my-doubts-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'doubts',
          filter: `user_id=eq.${user.id}`
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            fetchMyDoubts();
          } else if (payload.eventType === 'UPDATE') {
            setDoubts(prev => prev.map(d => d.id === payload.new.id ? { ...d, ...payload.new } : d));
          } else if (payload.eventType === 'DELETE') {
            setDoubts(prev => prev.filter(d => d.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, navigate]);

  const fetchMyDoubts = async () => {
    if (!user) return;
    
    const { data, error } = await supabase
      .from("doubts")
      .select(`*, sections(name, color)`)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (data) setDoubts(data as Doubt[]);
    setLoading(false);
  };

  const handleDoubtClick = (doubtId: string) => {
    setExpandedDoubt(expandedDoubt === doubtId ? null : doubtId);
  };

  return (
    <DashboardLayout activeRoute="/my-doubts">
      <div className="p-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold text-white mb-2">My Doubts</h1>
          <p className="text-slate-400">Track all your questions and their answers</p>
        </motion.div>

        {loading ? (
          <div className="grid gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 rounded-2xl bg-slate-800/50 animate-pulse" />
            ))}
          </div>
        ) : doubts.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-16"
          >
            <MessageSquare className="w-20 h-20 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-400 text-lg">You haven't asked any doubts yet.</p>
            <p className="text-slate-500 mt-2">Start by asking your first question!</p>
          </motion.div>
        ) : (
          <div className="space-y-4">
            <AnimatePresence mode="popLayout">
              {doubts.map((doubt, index) => (
                <motion.div
                  key={doubt.id}
                  layout
                  initial={{ opacity: 0, y: 20, scale: 0.95 }}
                  animate={{ 
                    opacity: 1, 
                    y: 0, 
                    scale: expandedDoubt === doubt.id ? 1.02 : 1,
                    zIndex: expandedDoubt === doubt.id ? 10 : 1
                  }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ 
                    type: "spring", 
                    stiffness: 300, 
                    damping: 25,
                    delay: index * 0.05 
                  }}
                  onClick={() => handleDoubtClick(doubt.id)}
                  className={`relative bg-slate-900/50 rounded-2xl border transition-all cursor-pointer overflow-hidden ${
                    expandedDoubt === doubt.id 
                      ? "border-amber-500/50 shadow-lg shadow-amber-500/10" 
                      : "border-white/10 hover:border-amber-500/30"
                  }`}
                >
                  <div className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <span
                            className="px-2 py-1 rounded-full text-xs font-medium"
                            style={{
                              backgroundColor: `${doubt.sections?.color}20`,
                              color: doubt.sections?.color || "#f59e0b",
                            }}
                          >
                            {doubt.sections?.name || "General"}
                          </span>
                          {doubt.logic_verified === "verified" && (
                            <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-500/20 text-green-400 flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              Verified
                            </span>
                          )}
                        </div>
                        <h3 className="text-lg font-semibold text-white mb-2">
                          {doubt.title}
                        </h3>
                        
                        <AnimatePresence>
                          {expandedDoubt === doubt.id ? (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.3 }}
                            >
                              <p className="text-slate-300 mb-4">{doubt.content}</p>
                              <div className="flex items-center gap-4 text-sm text-slate-500">
                                <span>{doubt.answer_count} answers</span>
                                <span>•</span>
                                <span className="flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {new Date(doubt.created_at).toLocaleDateString()}
                                </span>
                              </div>
                            </motion.div>
                          ) : (
                            <p className="text-slate-400 text-sm line-clamp-2">
                              {doubt.content}
                            </p>
                          )}
                        </AnimatePresence>
                      </div>
                      
                      <div className="flex flex-col items-end gap-2">
                        <motion.div
                          animate={{ rotate: expandedDoubt === doubt.id ? 180 : 0 }}
                          transition={{ duration: 0.3 }}
                        >
                          <ChevronDown className="w-5 h-5 text-slate-400" />
                        </motion.div>
                        {expandedDoubt !== doubt.id && (
                          <div className="text-right">
                            <p className="text-slate-500 text-sm">
                              {doubt.answer_count} answers
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  {/* Minimize button when expanded */}
                  <AnimatePresence>
                    {expandedDoubt === doubt.id && (
                      <motion.button
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setExpandedDoubt(null);
                        }}
                        className="absolute top-4 right-4 p-2 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </motion.button>
                    )}
                  </AnimatePresence>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default MyDoubts;
