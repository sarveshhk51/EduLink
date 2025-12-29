import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, XCircle, Clock, User, MessageSquare, Shield, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import DashboardLayout from "@/components/layout/DashboardLayout";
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
  profile?: Profile | null;
  doubt?: {
    title: string;
    section_id: string;
    sections?: { name: string; color: string } | null;
  } | null;
}

const AdminPanel = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [pendingAnswers, setPendingAnswers] = useState<Answer[]>([]);
  const [verifiedAnswers, setVerifiedAnswers] = useState<Answer[]>([]);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{ id: string; action: 'verify' | 'reject' } | null>(null);
  const [activeTab, setActiveTab] = useState<'pending' | 'verified'>('pending');

  useEffect(() => {
    const checkAuth = async () => {
      // Wait for auth to be determined
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        navigate("/login");
        return;
      }
      
      checkAdminStatus(session.user.id);
    };
    
    checkAuth();

    // Real-time subscription for answers
    const answersChannel = supabase
      .channel('admin-answers-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'answers'
        },
        () => {
          fetchAnswers();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(answersChannel);
    };
  }, [navigate]);

  const checkAdminStatus = async (userId: string) => {
    const { data } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "admin")
      .maybeSingle();

    if (data) {
      setIsAdmin(true);
      fetchAnswers();
    } else {
      setIsAdmin(false);
      setLoading(false);
    }
  };

  const fetchAnswers = async () => {
    // Fetch pending answers
    const { data: pending } = await supabase
      .from("answers")
      .select(`
        *,
        doubt:doubts(title, section_id, sections(name, color))
      `)
      .eq("is_verified", "pending")
      .order("created_at", { ascending: false });

    // Fetch verified answers
    const { data: verified } = await supabase
      .from("answers")
      .select(`
        *,
        doubt:doubts(title, section_id, sections(name, color))
      `)
      .eq("is_verified", "verified")
      .order("created_at", { ascending: false })
      .limit(50);

    if (pending) {
      const answersWithProfiles = await Promise.all(
        pending.map(async (answer) => {
          const { data: profile } = await supabase
            .from("profiles")
            .select("full_name, email")
            .eq("id", answer.user_id)
            .maybeSingle();
          return { ...answer, profile };
        })
      );
      setPendingAnswers(answersWithProfiles as Answer[]);
    }

    if (verified) {
      const answersWithProfiles = await Promise.all(
        verified.map(async (answer) => {
          const { data: profile } = await supabase
            .from("profiles")
            .select("full_name, email")
            .eq("id", answer.user_id)
            .maybeSingle();
          return { ...answer, profile };
        })
      );
      setVerifiedAnswers(answersWithProfiles as Answer[]);
    }

    setLoading(false);
  };

  const handleVerifyAnswer = async (answerId: string, action: 'verify' | 'reject') => {
    setProcessingId(answerId);

    let error;
    
    if (action === 'verify') {
      // Verify the answer
      const result = await supabase
        .from("answers")
        .update({ is_verified: 'verified' })
        .eq("id", answerId);
      error = result.error;
    } else {
      // Reject = delete the answer entirely
      const result = await supabase
        .from("answers")
        .delete()
        .eq("id", answerId);
      error = result.error;
    }

    if (error) {
      toast({
        title: "Error",
        description: `Failed to ${action} the answer.`,
        variant: "destructive"
      });
    } else {
      toast({
        title: action === 'verify' ? "Answer Verified" : "Answer Rejected",
        description: action === 'verify' 
          ? "The student has been awarded 10 points!" 
          : "The answer has been deleted."
      });
      fetchAnswers();
    }

    setProcessingId(null);
    setConfirmDialog(null);
  };

  if (loading) {
    return (
      <DashboardLayout activeRoute="/admin">
        <div className="flex items-center justify-center h-96">
          <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
        </div>
      </DashboardLayout>
    );
  }

  if (!isAdmin) {
    return (
      <DashboardLayout activeRoute="/admin">
        <div className="p-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-16"
          >
            <Shield className="w-20 h-20 text-red-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">Access Denied</h2>
            <p className="text-slate-400">You don't have permission to access the admin panel.</p>
          </motion.div>
        </div>
      </DashboardLayout>
    );
  }

  const displayedAnswers = activeTab === 'pending' ? pendingAnswers : verifiedAnswers;

  return (
    <DashboardLayout activeRoute="/admin">
      <div className="p-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
            <Shield className="w-8 h-8 text-amber-400" />
            Admin Panel
          </h1>
          <p className="text-slate-400">Verify student answers to award points</p>
        </motion.div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-slate-900/50 rounded-2xl p-6 border border-white/10"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-yellow-500/20 flex items-center justify-center">
                <Clock className="w-6 h-6 text-yellow-400" />
              </div>
              <div>
                <p className="text-slate-400 text-sm">Pending Review</p>
                <p className="text-2xl font-bold text-white">{pendingAnswers.length}</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-slate-900/50 rounded-2xl p-6 border border-white/10"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-green-500/20 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6 text-green-400" />
              </div>
              <div>
                <p className="text-slate-400 text-sm">Verified Answers</p>
                <p className="text-2xl font-bold text-white">{verifiedAnswers.length}</p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          <Button
            variant={activeTab === 'pending' ? 'default' : 'outline'}
            onClick={() => setActiveTab('pending')}
            className={activeTab === 'pending' 
              ? 'bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-900' 
              : 'border-slate-600 text-slate-300'}
          >
            <Clock className="w-4 h-4 mr-2" />
            Pending ({pendingAnswers.length})
          </Button>
          <Button
            variant={activeTab === 'verified' ? 'default' : 'outline'}
            onClick={() => setActiveTab('verified')}
            className={activeTab === 'verified' 
              ? 'bg-gradient-to-r from-green-500 to-emerald-500 text-white' 
              : 'border-slate-600 text-slate-300'}
          >
            <CheckCircle2 className="w-4 h-4 mr-2" />
            Verified ({verifiedAnswers.length})
          </Button>
        </div>

        {/* Answers List */}
        {displayedAnswers.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-16"
          >
            <MessageSquare className="w-20 h-20 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-400 text-lg">
              {activeTab === 'pending' ? 'No pending answers to review!' : 'No verified answers yet.'}
            </p>
          </motion.div>
        ) : (
          <div className="space-y-4">
            {displayedAnswers.map((answer, index) => (
              <motion.div
                key={answer.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="bg-slate-900/50 rounded-2xl p-4 sm:p-6 border border-white/10"
              >
                {/* Doubt Reference */}
                <div className="flex items-center gap-2 mb-3">
                  <span
                    className="px-2 py-1 rounded-full text-xs font-medium"
                    style={{
                      backgroundColor: `${answer.doubt?.sections?.color || '#f59e0b'}20`,
                      color: answer.doubt?.sections?.color || '#f59e0b',
                    }}
                  >
                    {answer.doubt?.sections?.name || 'General'}
                  </span>
                  <span className="text-slate-500 text-sm">•</span>
                  <span className="text-slate-400 text-sm truncate">{answer.doubt?.title}</span>
                </div>

                {/* Answer Content */}
                <div className="bg-slate-800/50 rounded-xl p-4 mb-4">
                  <p className="text-white whitespace-pre-wrap">{answer.content}</p>
                </div>

                {/* Meta */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-sm text-slate-500">
                    <span className="flex items-center gap-1">
                      <User className="w-3 h-3" />
                      {answer.profile?.full_name || answer.profile?.email || 'Anonymous'}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(answer.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  {/* Actions */}
                  {activeTab === 'pending' && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setConfirmDialog({ id: answer.id, action: 'reject' })}
                        disabled={processingId === answer.id}
                        className="border-red-500/30 text-red-400 hover:bg-red-500/10"
                      >
                        <XCircle className="w-4 h-4 mr-1" />
                        Reject
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => setConfirmDialog({ id: answer.id, action: 'verify' })}
                        disabled={processingId === answer.id}
                        className="bg-gradient-to-r from-green-500 to-emerald-500 text-white hover:opacity-90"
                      >
                        {processingId === answer.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <>
                            <CheckCircle2 className="w-4 h-4 mr-1" />
                            Verify (+10 pts)
                          </>
                        )}
                      </Button>
                    </div>
                  )}

                  {activeTab === 'verified' && (
                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-green-500/20 text-green-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      Verified
                    </span>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Confirmation Dialog */}
        <AlertDialog open={!!confirmDialog} onOpenChange={() => setConfirmDialog(null)}>
          <AlertDialogContent className="bg-slate-900 border-slate-700">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-white">
                {confirmDialog?.action === 'verify' ? 'Verify Answer' : 'Reject Answer'}
              </AlertDialogTitle>
              <AlertDialogDescription className="text-slate-400">
                {confirmDialog?.action === 'verify' 
                  ? 'This will mark the answer as verified and award 10 points to the student.' 
                  : 'This will permanently delete the answer. The student will not receive any points.'}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="bg-slate-800 text-white border-slate-700 hover:bg-slate-700">
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={() => confirmDialog && handleVerifyAnswer(confirmDialog.id, confirmDialog.action)}
                className={confirmDialog?.action === 'verify' 
                  ? "bg-green-600 hover:bg-green-700 text-white"
                  : "bg-red-600 hover:bg-red-700 text-white"}
              >
                {confirmDialog?.action === 'verify' ? 'Verify & Award Points' : 'Reject Answer'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </DashboardLayout>
  );
};

export default AdminPanel;
