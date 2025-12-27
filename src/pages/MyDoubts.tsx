import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { MessageSquare, Clock, X, ChevronDown, CheckCircle2, Send, Reply } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import DashboardLayout from "@/components/layout/DashboardLayout";

interface Answer {
  id: string;
  content: string;
  user_id: string;
  doubt_id: string;
  created_at: string;
  is_verified: string;
}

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
  const { toast } = useToast();
  const [doubts, setDoubts] = useState<Doubt[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedDoubt, setExpandedDoubt] = useState<string | null>(null);
  
  // Answer state
  const [answers, setAnswers] = useState<Record<string, Answer[]>>({});
  const [showAnswerForm, setShowAnswerForm] = useState<string | null>(null);
  const [newAnswerContent, setNewAnswerContent] = useState("");
  const [submittingAnswer, setSubmittingAnswer] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }
    fetchMyDoubts();
    
    // Real-time subscription for user's doubts
    const doubtsChannel = supabase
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

    // Real-time subscription for answers
    const answersChannel = supabase
      .channel('my-doubts-answers')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'answers'
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const newAnswer = payload.new as Answer;
            fetchAnswerWithProfile(newAnswer.id, newAnswer.doubt_id);
          } else if (payload.eventType === 'UPDATE') {
            const updatedAnswer = payload.new as Answer;
            setAnswers(prev => ({
              ...prev,
              [updatedAnswer.doubt_id]: prev[updatedAnswer.doubt_id]?.map(a => 
                a.id === updatedAnswer.id ? { ...a, ...updatedAnswer } : a
              ) || []
            }));
          } else if (payload.eventType === 'DELETE') {
            const deletedAnswer = payload.old as Answer;
            setAnswers(prev => ({
              ...prev,
              [deletedAnswer.doubt_id]: prev[deletedAnswer.doubt_id]?.filter(a => a.id !== deletedAnswer.id) || []
            }));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(doubtsChannel);
      supabase.removeChannel(answersChannel);
    };
  }, [user, navigate]);

  const fetchAnswerWithProfile = async (answerId: string, doubtId: string) => {
    const { data } = await supabase
      .from("answers")
      .select(`*`)
      .eq("id", answerId)
      .maybeSingle();
    
    if (data) {
      setAnswers(prev => ({
        ...prev,
        [doubtId]: [...(prev[doubtId] || []), data]
      }));
    }
  };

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

  const fetchAnswersForDoubt = async (doubtId: string) => {
    const { data } = await supabase
      .from("answers")
      .select(`*`)
      .eq("doubt_id", doubtId)
      .order("created_at", { ascending: true });

    if (data) {
      setAnswers(prev => ({ ...prev, [doubtId]: data }));
    }
  };

  const handleSubmitAnswer = async (doubtId: string) => {
    if (!user || !newAnswerContent.trim()) return;
    
    setSubmittingAnswer(true);
    
    const { error } = await supabase
      .from("answers")
      .insert({
        content: newAnswerContent.trim(),
        doubt_id: doubtId,
        user_id: user.id
      });

    if (error) {
      toast({
        title: "Error",
        description: "Failed to post your answer. Please try again.",
        variant: "destructive"
      });
    } else {
      toast({
        title: "Success!",
        description: "Your answer has been posted."
      });
      setNewAnswerContent("");
      setShowAnswerForm(null);
    }
    
    setSubmittingAnswer(false);
  };

  const handleDoubtClick = (doubtId: string) => {
    if (expandedDoubt === doubtId) {
      setExpandedDoubt(null);
    } else {
      setExpandedDoubt(doubtId);
      if (!answers[doubtId]) {
        fetchAnswersForDoubt(doubtId);
      }
    }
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
                  className={`relative bg-slate-900/50 rounded-2xl border transition-all overflow-hidden ${
                    expandedDoubt === doubt.id 
                      ? "border-amber-500/50 shadow-lg shadow-amber-500/10" 
                      : "border-white/10 hover:border-amber-500/30"
                  }`}
                >
                  <div 
                    className="p-6 cursor-pointer"
                    onClick={() => handleDoubtClick(doubt.id)}
                  >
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
                  
                  {/* Answers section when expanded */}
                  <AnimatePresence>
                    {expandedDoubt === doubt.id && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="border-t border-white/10"
                      >
                        <div className="p-6">
                          <div className="flex items-center justify-between mb-4">
                            <h4 className="text-white font-semibold flex items-center gap-2">
                              <MessageSquare className="w-4 h-4" />
                              {answers[doubt.id]?.length || 0} Answers
                            </h4>
                            <Button
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                setShowAnswerForm(showAnswerForm === doubt.id ? null : doubt.id);
                              }}
                              className="bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-900"
                            >
                              <Reply className="w-4 h-4 mr-1" />
                              Answer
                            </Button>
                          </div>

                          {/* Answer Form */}
                          <AnimatePresence>
                            {showAnswerForm === doubt.id && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                exit={{ opacity: 0, height: 0 }}
                                className="mb-4"
                              >
                                <Textarea
                                  placeholder="Write your answer..."
                                  value={newAnswerContent}
                                  onChange={(e) => setNewAnswerContent(e.target.value)}
                                  className="bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500 min-h-24 mb-2"
                                  onClick={(e) => e.stopPropagation()}
                                />
                                <div className="flex gap-2">
                                  <Button
                                    size="sm"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleSubmitAnswer(doubt.id);
                                    }}
                                    disabled={submittingAnswer || !newAnswerContent.trim()}
                                    className="bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-900"
                                  >
                                    {submittingAnswer ? "Posting..." : "Post Answer"}
                                    <Send className="w-4 h-4 ml-1" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setShowAnswerForm(null);
                                      setNewAnswerContent("");
                                    }}
                                    className="border-slate-700 text-slate-400 hover:text-white"
                                  >
                                    Cancel
                                  </Button>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>

                          {/* Answers List */}
                          <div className="space-y-3">
                            {answers[doubt.id]?.map((answer, answerIndex) => (
                              <motion.div
                                key={answer.id}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: answerIndex * 0.05 }}
                                className={`p-4 rounded-xl border ${
                                  answer.is_verified === "verified"
                                    ? "bg-green-500/10 border-green-500/30"
                                    : "bg-slate-800/50 border-white/10"
                                }`}
                              >
                                <div className="flex items-start gap-3">
                                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-500/20 to-yellow-500/20 flex items-center justify-center flex-shrink-0">
                                    <span className="text-amber-400 text-sm font-bold">S</span>
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-1">
                                      <span className="text-white font-medium text-sm">Student</span>
                                      {answer.is_verified === "verified" && (
                                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-green-500/20 text-green-400 flex items-center gap-1">
                                          <CheckCircle2 className="w-3 h-3" />
                                          Verified
                                        </span>
                                      )}
                                      <span className="text-slate-500 text-xs">
                                        {new Date(answer.created_at).toLocaleDateString()}
                                      </span>
                                    </div>
                                    <p className="text-slate-300 text-sm whitespace-pre-wrap">{answer.content}</p>
                                  </div>
                                </div>
                              </motion.div>
                            ))}
                            
                            {(!answers[doubt.id] || answers[doubt.id].length === 0) && (
                              <p className="text-slate-500 text-sm text-center py-4">
                                No answers yet. Be the first to help!
                              </p>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  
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