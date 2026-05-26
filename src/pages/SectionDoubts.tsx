import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate, useParams } from "react-router-dom";
import { MessageSquare, Clock, X, ChevronDown, CheckCircle2, Plus, Send, Reply, Trash2, User, FileText } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { SuccessPopup } from "@/components/SuccessPopup";
import { PullToRefresh } from "@/components/PullToRefresh";
import { FileUpload } from "@/components/FileUpload";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Profile {
  full_name: string | null;
  email: string;
}

interface Answer {
  id: string;
  content: string;
  user_id: string;
  doubt_id: string;
  created_at: string;
  is_verified: string;
  notes_url?: string | null;
  profile?: Profile | null;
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
  notes_url?: string | null;
  profile?: Profile | null;
}

interface Section {
  id: string;
  name: string;
  color: string;
  description: string | null;
}

const SectionDoubts = () => {
  const { sectionId } = useParams<{ sectionId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [section, setSection] = useState<Section | null>(null);
  const [doubts, setDoubts] = useState<Doubt[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedDoubt, setExpandedDoubt] = useState<string | null>(null);
  const [showNewDoubt, setShowNewDoubt] = useState(false);
  const [newDoubtTitle, setNewDoubtTitle] = useState("");
  const [newDoubtContent, setNewDoubtContent] = useState("");
  const [notesUrl, setNotesUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  
  // Answer state
  const [answers, setAnswers] = useState<Record<string, Answer[]>>({});
  const [showAnswerForm, setShowAnswerForm] = useState<string | null>(null);
  const [newAnswerContent, setNewAnswerContent] = useState("");
  const [answerNotesUrl, setAnswerNotesUrl] = useState<string | null>(null);
  const [submittingAnswer, setSubmittingAnswer] = useState(false);

  // Success popup
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  // Delete dialogs
  const [deleteDoubtId, setDeleteDoubtId] = useState<string | null>(null);
  const [deleteAnswerId, setDeleteAnswerId] = useState<{ id: string; doubtId: string } | null>(null);

  // Profiles cache
  const [profilesCache, setProfilesCache] = useState<Record<string, Profile>>({});

  const fetchProfile = useCallback(async (userId: string) => {
    if (profilesCache[userId]) return profilesCache[userId];
    
    const { data } = await supabase
      .rpc("get_public_profile", { p_user_id: userId })
      .maybeSingle();

    if (data) {
      const profile = { full_name: (data as any).full_name, email: "" };
      setProfilesCache(prev => ({ ...prev, [userId]: profile }));
      return profile;
    }
    return null;
  }, [profilesCache]);

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate("/login");
        return;
      }
      if (sectionId) {
        fetchSection();
        fetchDoubts();
      }
    };
    
    checkAuth();

    if (!sectionId) return;
      
    // Real-time subscription for doubts
    const doubtsChannel = supabase
      .channel(`section-${sectionId}-doubts`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'doubts',
          filter: `section_id=eq.${sectionId}`
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            fetchDoubts();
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
      .channel(`section-${sectionId}-answers`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'answers'
        },
        async (payload) => {
          if (payload.eventType === 'INSERT') {
            const newAnswer = payload.new as Answer;
            const profile = await fetchProfile(newAnswer.user_id);
            setAnswers(prev => ({
              ...prev,
              [newAnswer.doubt_id]: [...(prev[newAnswer.doubt_id] || []), { ...newAnswer, profile }]
            }));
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
  }, [navigate, sectionId, fetchProfile]);

  const fetchSection = async () => {
    if (!sectionId) return;
    
    const { data } = await supabase
      .from("sections")
      .select("*")
      .eq("id", sectionId)
      .maybeSingle();

    if (data) setSection(data);
  };

  const fetchDoubts = async () => {
    if (!sectionId) return;
    
    const { data } = await supabase
      .from("doubts")
      .select(`*`)
      .eq("section_id", sectionId)
      .order("created_at", { ascending: false });

    if (data) {
      // Fetch profiles for all doubts
      const doubtsWithProfiles = await Promise.all(
        data.map(async (doubt) => {
          const profile = await fetchProfile(doubt.user_id);
          return { ...doubt, profile };
        })
      );
      setDoubts(doubtsWithProfiles);
    }
    setLoading(false);
  };

  const fetchAnswersForDoubt = async (doubtId: string) => {
    const { data } = await supabase
      .from("answers")
      .select(`*`)
      .eq("doubt_id", doubtId)
      .order("created_at", { ascending: true });

    if (data) {
      // Fetch profiles for all answers
      const answersWithProfiles = await Promise.all(
        data.map(async (answer) => {
          const profile = await fetchProfile(answer.user_id);
          return { ...answer, profile };
        })
      );
      setAnswers(prev => ({ ...prev, [doubtId]: answersWithProfiles }));
    }
  };

  const handleSubmitDoubt = async () => {
    if (!user || !sectionId || !newDoubtTitle.trim() || !newDoubtContent.trim()) return;
    
    setSubmitting(true);
    
    const { error } = await supabase
      .from("doubts")
      .insert({
        title: newDoubtTitle.trim(),
        content: newDoubtContent.trim(),
        section_id: sectionId,
        user_id: user.id,
        notes_url: notesUrl
      });

    if (error) {
      toast({
        title: "Error",
        description: "Failed to post your doubt. Please try again.",
        variant: "destructive"
      });
    } else {
      setSuccessMessage("Doubt posted successfully!");
      setShowSuccess(true);
      setNewDoubtTitle("");
      setNewDoubtContent("");
      setNotesUrl(null);
      setShowNewDoubt(false);
    }
    
    setSubmitting(false);
  };

  const handleSubmitAnswer = async (doubtId: string) => {
    if (!user || !newAnswerContent.trim()) return;
    
    setSubmittingAnswer(true);
    
    const { error } = await supabase
      .from("answers")
      .insert({
        content: newAnswerContent.trim(),
        doubt_id: doubtId,
        user_id: user.id,
        notes_url: answerNotesUrl
      });

    if (error) {
      toast({
        title: "Error",
        description: "Failed to post your answer. Please try again.",
        variant: "destructive"
      });
    } else {
      setSuccessMessage("Answer posted! Waiting for admin approval.");
      setShowSuccess(true);
      setNewAnswerContent("");
      setAnswerNotesUrl(null);
      setShowAnswerForm(null);
    }
    
    setSubmittingAnswer(false);
  };

  const handleDeleteDoubt = async () => {
    if (!deleteDoubtId) return;
    
    const { error } = await supabase
      .from("doubts")
      .delete()
      .eq("id", deleteDoubtId);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to delete the doubt.",
        variant: "destructive"
      });
    } else {
      toast({ title: "Deleted", description: "Your doubt has been removed." });
    }
    setDeleteDoubtId(null);
  };

  const handleDeleteAnswer = async () => {
    if (!deleteAnswerId) return;
    
    const { error } = await supabase
      .from("answers")
      .delete()
      .eq("id", deleteAnswerId.id);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to delete the answer.",
        variant: "destructive"
      });
    } else {
      toast({ title: "Deleted", description: "Your answer has been removed." });
    }
    setDeleteAnswerId(null);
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

  const sectionName = section?.name || "Section";
  const sectionColor = section?.color || "#f59e0b";

  const handleRefresh = async () => {
    await fetchDoubts();
  };

  return (
    <DashboardLayout activeRoute={`/section/${sectionId}`}>
      <PullToRefresh onRefresh={handleRefresh} className="h-full">
        <div className="p-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 flex items-center justify-between"
        >
          <div>
            <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
              <span 
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: sectionColor }}
              />
              {sectionName} Doubts
            </h1>
            <p className="text-slate-400">{section?.description || "Browse and ask doubts in this section"}</p>
          </div>
          
          <Dialog open={showNewDoubt} onOpenChange={setShowNewDoubt}>
            <DialogTrigger asChild>
              <Button className="bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-900">
                <Plus className="w-5 h-5 mr-2" />
                Ask Doubt
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-slate-900 border-slate-700">
              <DialogHeader>
                <DialogTitle className="text-white">Ask a New Doubt</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div>
                  <Input
                    placeholder="What's your question?"
                    value={newDoubtTitle}
                    onChange={(e) => setNewDoubtTitle(e.target.value)}
                    className="bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500"
                  />
                </div>
                <div>
                  <Textarea
                    placeholder="Describe your doubt in detail..."
                    value={newDoubtContent}
                    onChange={(e) => setNewDoubtContent(e.target.value)}
                    className="bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500 min-h-32"
                  />
                </div>
                <FileUpload
                  onFileUploaded={(url) => setNotesUrl(url)}
                  currentFile={notesUrl}
                  onRemove={() => setNotesUrl(null)}
                />
                <Button
                  onClick={handleSubmitDoubt}
                  disabled={submitting || !newDoubtTitle.trim() || !newDoubtContent.trim()}
                  className="w-full bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-900"
                >
                  {submitting ? "Posting..." : "Post Doubt"}
                  <Send className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </DialogContent>
          </Dialog>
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
            <p className="text-slate-400 text-lg">No doubts in this section yet.</p>
            <p className="text-slate-500 mt-2">Be the first to ask!</p>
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
                              <p className="text-slate-300 mb-4 whitespace-pre-wrap">{doubt.content}</p>
                              
                              {/* Attached Notes */}
                              {doubt.notes_url && (
                                <a
                                  href={doubt.notes_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  className="inline-flex items-center gap-2 mb-4 px-3 py-2 rounded-lg bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 transition-colors text-sm"
                                >
                                  <FileText className="w-4 h-4" />
                                  View Attached Notes
                                </a>
                              )}
                              
                              <div className="flex items-center gap-4 text-sm text-slate-500 mb-4">
                                <span className="flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {new Date(doubt.created_at).toLocaleDateString()}
                                </span>
                                <span className="flex items-center gap-1">
                                  <User className="w-3 h-3" />
                                  Asked by {doubt.profile?.full_name || "Anonymous"}
                                </span>
                              </div>
                              {/* Delete button for own doubts */}
                              {user?.id === doubt.user_id && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setDeleteDoubtId(doubt.id);
                                  }}
                                  className="border-red-500/30 text-red-400 hover:bg-red-500/10 hover:text-red-300"
                                >
                                  <Trash2 className="w-4 h-4 mr-1" />
                                  Delete Doubt
                                </Button>
                              )}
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
                                <div onClick={(e) => e.stopPropagation()} className="mb-2">
                                  <FileUpload
                                    onFileUploaded={(url) => setAnswerNotesUrl(url)}
                                    currentFile={answerNotesUrl}
                                    onRemove={() => setAnswerNotesUrl(null)}
                                  />
                                </div>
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
                                      setAnswerNotesUrl(null);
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
                                    <span className="text-amber-400 text-sm font-bold">
                                      {answer.profile?.full_name?.charAt(0).toUpperCase() || "A"}
                                    </span>
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                                      <span className="text-white font-medium text-sm">
                                        {answer.profile?.full_name || "Anonymous"}
                                      </span>
                                      {answer.is_verified === "verified" && (
                                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-green-500/20 text-green-400 flex items-center gap-1">
                                          <CheckCircle2 className="w-3 h-3" />
                                          Verified
                                        </span>
                                      )}
                                      <span className="text-slate-500 text-xs">
                                        {new Date(answer.created_at).toLocaleDateString()}
                                      </span>
                                      {/* Delete button for own answers */}
                                      {user?.id === answer.user_id && (
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setDeleteAnswerId({ id: answer.id, doubtId: doubt.id });
                                          }}
                                          className="ml-auto p-1 rounded hover:bg-red-500/20 text-slate-500 hover:text-red-400 transition-colors"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                    </div>
                                    <p className="text-slate-300 text-sm whitespace-pre-wrap">{answer.content}</p>
                                    {answer.notes_url && (
                                      <a
                                        href={answer.notes_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={(e) => e.stopPropagation()}
                                        className="inline-flex items-center gap-2 mt-2 px-3 py-1.5 rounded-lg bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 transition-colors text-xs"
                                      >
                                        <FileText className="w-3 h-3" />
                                        View Attached Notes
                                      </a>
                                    )}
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
      </PullToRefresh>

      {/* Success Popup */}
      <SuccessPopup
        isOpen={showSuccess}
        title="Success!"
        message={successMessage}
        onClose={() => setShowSuccess(false)}
      />

      {/* Delete Doubt Dialog */}
      <AlertDialog open={!!deleteDoubtId} onOpenChange={() => setDeleteDoubtId(null)}>
        <AlertDialogContent className="bg-slate-900 border-slate-700">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white">Delete Doubt?</AlertDialogTitle>
            <AlertDialogDescription className="text-slate-400">
              This action cannot be undone. This will permanently delete your doubt and all its answers.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-slate-800 text-white border-slate-700 hover:bg-slate-700">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteDoubt}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Answer Dialog */}
      <AlertDialog open={!!deleteAnswerId} onOpenChange={() => setDeleteAnswerId(null)}>
        <AlertDialogContent className="bg-slate-900 border-slate-700">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white">Delete Answer?</AlertDialogTitle>
            <AlertDialogDescription className="text-slate-400">
              This action cannot be undone. This will permanently delete your answer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-slate-800 text-white border-slate-700 hover:bg-slate-700">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteAnswer}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
};

export default SectionDoubts;
