import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, XCircle, Clock, User, MessageSquare, Shield, Loader2, Coins, Plus, Minus, Search, History, Trash2, AlertTriangle, CreditCard } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { IDVerificationTab } from "@/components/admin/IDVerificationTab";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface AnswerProfile {
  full_name: string | null;
  email: string;
}

interface UserProfile {
  id: string;
  full_name: string | null;
  email: string;
  points: number;
}

interface PointAdjustment {
  id: string;
  user_id: string;
  admin_id: string;
  amount: number;
  reason: string;
  created_at: string;
}

interface Answer {
  id: string;
  content: string;
  user_id: string;
  doubt_id: string;
  created_at: string;
  is_verified: string;
  profile?: AnswerProfile | null;
  doubt?: {
    title: string;
    section_id: string;
    sections?: { name: string; color: string } | null;
  } | null;
}

interface Doubt {
  id: string;
  title: string;
  content: string;
  user_id: string;
  created_at: string;
  answer_count: number;
  section_id: string;
  profile?: AnswerProfile | null;
  sections?: { name: string; color: string } | null;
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
  const [activeTab, setActiveTab] = useState<'pending' | 'verified' | 'points' | 'master' | 'id-verification'>('pending');

  // Points adjustment state
  const [userSearch, setUserSearch] = useState("");
  const [searchResults, setSearchResults] = useState<UserProfile[]>([]);
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [adjustmentAmount, setAdjustmentAmount] = useState("");
  const [adjustmentReason, setAdjustmentReason] = useState("");
  const [adjustmentType, setAdjustmentType] = useState<'add' | 'deduct'>('add');
  const [adjusting, setAdjusting] = useState(false);
  const [showHistoryDialog, setShowHistoryDialog] = useState(false);
  const [adjustmentHistory, setAdjustmentHistory] = useState<PointAdjustment[]>([]);

  // Master control state
  const [allDoubts, setAllDoubts] = useState<Doubt[]>([]);
  const [allAnswers, setAllAnswers] = useState<Answer[]>([]);
  const [masterSearch, setMasterSearch] = useState("");
  const [masterView, setMasterView] = useState<'doubts' | 'answers'>('doubts');
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string; type: 'doubt' | 'answer'; title: string } | null>(null);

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
          fetchAllContent();
        }
      )
      .subscribe();

    // Real-time subscription for doubts
    const doubtsChannel = supabase
      .channel('admin-doubts-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'doubts'
        },
        () => {
          fetchAllContent();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(answersChannel);
      supabase.removeChannel(doubtsChannel);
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
      fetchAllContent();
    } else {
      setIsAdmin(false);
      setLoading(false);
    }
  };

  const fetchAllContent = async () => {
    // Fetch all doubts
    const { data: doubts } = await supabase
      .from("doubts")
      .select(`*, sections(name, color)`)
      .order("created_at", { ascending: false })
      .limit(100);

    if (doubts) {
      const doubtsWithProfiles = await Promise.all(
        doubts.map(async (doubt) => {
          const { data: profile } = await supabase
            .from("profiles")
            .select("full_name, email")
            .eq("id", doubt.user_id)
            .maybeSingle();
          return { ...doubt, profile };
        })
      );
      setAllDoubts(doubtsWithProfiles as Doubt[]);
    }

    // Fetch all answers
    const { data: answers } = await supabase
      .from("answers")
      .select(`*, doubt:doubts(title, section_id, sections(name, color))`)
      .order("created_at", { ascending: false })
      .limit(100);

    if (answers) {
      const answersWithProfiles = await Promise.all(
        answers.map(async (answer) => {
          const { data: profile } = await supabase
            .from("profiles")
            .select("full_name, email")
            .eq("id", answer.user_id)
            .maybeSingle();
          return { ...answer, profile };
        })
      );
      setAllAnswers(answersWithProfiles as Answer[]);
    }
  };

  const handleDeleteDoubt = async (doubtId: string) => {
    setProcessingId(doubtId);
    
    const { error } = await supabase
      .from("doubts")
      .delete()
      .eq("id", doubtId);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to delete doubt: " + error.message,
        variant: "destructive"
      });
    } else {
      toast({
        title: "Doubt Deleted",
        description: "The doubt and all its answers have been permanently removed."
      });
      fetchAllContent();
    }

    setProcessingId(null);
    setDeleteConfirm(null);
  };

  const handleDeleteAnswer = async (answerId: string) => {
    setProcessingId(answerId);
    
    const { error } = await supabase
      .from("answers")
      .delete()
      .eq("id", answerId);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to delete answer: " + error.message,
        variant: "destructive"
      });
    } else {
      toast({
        title: "Answer Deleted",
        description: "The answer has been permanently removed."
      });
      fetchAllContent();
      fetchAnswers();
    }

    setProcessingId(null);
    setDeleteConfirm(null);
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

  // Search users for points adjustment
  const searchUsers = async (query: string) => {
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }
    
    const { data } = await supabase
      .from("profiles")
      .select("id, full_name, email, points")
      .or(`email.ilike.%${query}%,full_name.ilike.%${query}%`)
      .limit(10);
    
    if (data) setSearchResults(data);
  };

  const handleAdjustPoints = async () => {
    if (!selectedUser || !adjustmentAmount || !adjustmentReason.trim()) {
      toast({
        title: "Missing information",
        description: "Please fill in all fields.",
        variant: "destructive"
      });
      return;
    }

    const amount = parseInt(adjustmentAmount);
    if (isNaN(amount) || amount <= 0) {
      toast({
        title: "Invalid amount",
        description: "Please enter a valid positive number.",
        variant: "destructive"
      });
      return;
    }

    setAdjusting(true);
    
    const finalAmount = adjustmentType === 'add' ? amount : -amount;
    
    const { error } = await supabase.rpc('adjust_user_points', {
      target_user_id: selectedUser.id,
      adjustment_amount: finalAmount,
      adjustment_reason: adjustmentReason.trim()
    });

    if (error) {
      toast({
        title: "Error",
        description: "Failed to adjust points. " + error.message,
        variant: "destructive"
      });
    } else {
      toast({
        title: "Points Adjusted",
        description: `${adjustmentType === 'add' ? 'Added' : 'Deducted'} ${amount} points ${adjustmentType === 'add' ? 'to' : 'from'} ${selectedUser.full_name || selectedUser.email}.`
      });
      
      // Update local state
      setSelectedUser(prev => prev ? { 
        ...prev, 
        points: Math.max(0, prev.points + finalAmount) 
      } : null);
      
      setAdjustmentAmount("");
      setAdjustmentReason("");
    }

    setAdjusting(false);
  };

  const fetchAdjustmentHistory = async (userId: string) => {
    const { data } = await supabase
      .from("point_adjustments")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(20);
    
    if (data) setAdjustmentHistory(data);
    setShowHistoryDialog(true);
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
        <div className="flex flex-wrap gap-2 mb-6">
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
          <Button
            variant={activeTab === 'points' ? 'default' : 'outline'}
            onClick={() => setActiveTab('points')}
            className={activeTab === 'points' 
              ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white' 
              : 'border-slate-600 text-slate-300'}
          >
            <Coins className="w-4 h-4 mr-2" />
            Points
          </Button>
          <Button
            variant={activeTab === 'master' ? 'default' : 'outline'}
            onClick={() => setActiveTab('master')}
            className={activeTab === 'master' 
              ? 'bg-gradient-to-r from-red-500 to-orange-500 text-white' 
              : 'border-slate-600 text-slate-300'}
          >
            <Shield className="w-4 h-4 mr-2" />
            Master Control
          </Button>
          <Button
            variant={activeTab === 'id-verification' ? 'default' : 'outline'}
            onClick={() => setActiveTab('id-verification')}
            className={activeTab === 'id-verification' 
              ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white' 
              : 'border-slate-600 text-slate-300'}
          >
            <CreditCard className="w-4 h-4 mr-2" />
            ID Verification
          </Button>
        </div>

        {/* ID Verification Tab Content */}
        {activeTab === 'id-verification' ? (
          <IDVerificationTab />
        ) : null}

        {/* Master Control Tab Content */}
        {activeTab === 'master' ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Warning Banner */}
            <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-4 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-red-400 font-semibold">Master Control Panel</p>
                <p className="text-red-300/70 text-sm">You have full control to delete any doubt or answer. This action is permanent and cannot be undone.</p>
              </div>
            </div>

            {/* View Toggle & Search */}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex gap-2">
                <Button
                  variant={masterView === 'doubts' ? 'default' : 'outline'}
                  onClick={() => setMasterView('doubts')}
                  className={masterView === 'doubts' 
                    ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white' 
                    : 'border-slate-600 text-slate-300'}
                >
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Doubts ({allDoubts.length})
                </Button>
                <Button
                  variant={masterView === 'answers' ? 'default' : 'outline'}
                  onClick={() => setMasterView('answers')}
                  className={masterView === 'answers' 
                    ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white' 
                    : 'border-slate-600 text-slate-300'}
                >
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  Answers ({allAnswers.length})
                </Button>
              </div>
              <div className="flex-1">
                <Input
                  placeholder="Search by title or content..."
                  value={masterSearch}
                  onChange={(e) => setMasterSearch(e.target.value)}
                  className="bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500"
                />
              </div>
            </div>

            {/* Doubts List */}
            {masterView === 'doubts' && (
              <div className="space-y-4">
                {allDoubts
                  .filter(d => 
                    d.title.toLowerCase().includes(masterSearch.toLowerCase()) ||
                    d.content.toLowerCase().includes(masterSearch.toLowerCase())
                  )
                  .map((doubt, index) => (
                    <motion.div
                      key={doubt.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.03 }}
                      className="bg-slate-900/50 rounded-2xl p-4 sm:p-6 border border-white/10"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2">
                            <span
                              className="px-2 py-1 rounded-full text-xs font-medium"
                              style={{
                                backgroundColor: `${doubt.sections?.color || '#f59e0b'}20`,
                                color: doubt.sections?.color || '#f59e0b',
                              }}
                            >
                              {doubt.sections?.name || 'General'}
                            </span>
                            <span className="text-slate-500 text-xs">
                              {doubt.answer_count} answers
                            </span>
                          </div>
                          <h3 className="text-white font-semibold mb-2 truncate">{doubt.title}</h3>
                          <p className="text-slate-400 text-sm line-clamp-2 mb-3">{doubt.content}</p>
                          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                            <span className="flex items-center gap-1">
                              <User className="w-3 h-3" />
                              {doubt.profile?.full_name || doubt.profile?.email || 'Anonymous'}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {new Date(doubt.created_at).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setDeleteConfirm({ id: doubt.id, type: 'doubt', title: doubt.title })}
                          disabled={processingId === doubt.id}
                          className="border-red-500/30 text-red-400 hover:bg-red-500/10 flex-shrink-0"
                        >
                          {processingId === doubt.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <>
                              <Trash2 className="w-4 h-4 mr-1" />
                              Delete
                            </>
                          )}
                        </Button>
                      </div>
                    </motion.div>
                  ))}
                {allDoubts.filter(d => 
                  d.title.toLowerCase().includes(masterSearch.toLowerCase()) ||
                  d.content.toLowerCase().includes(masterSearch.toLowerCase())
                ).length === 0 && (
                  <div className="text-center py-12">
                    <MessageSquare className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                    <p className="text-slate-400">No doubts found.</p>
                  </div>
                )}
              </div>
            )}

            {/* Answers List */}
            {masterView === 'answers' && (
              <div className="space-y-4">
                {allAnswers
                  .filter(a => 
                    a.content.toLowerCase().includes(masterSearch.toLowerCase()) ||
                    (a.doubt?.title || '').toLowerCase().includes(masterSearch.toLowerCase())
                  )
                  .map((answer, index) => (
                    <motion.div
                      key={answer.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.03 }}
                      className="bg-slate-900/50 rounded-2xl p-4 sm:p-6 border border-white/10"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2">
                            <span
                              className="px-2 py-1 rounded-full text-xs font-medium"
                              style={{
                                backgroundColor: `${answer.doubt?.sections?.color || '#f59e0b'}20`,
                                color: answer.doubt?.sections?.color || '#f59e0b',
                              }}
                            >
                              {answer.doubt?.sections?.name || 'General'}
                            </span>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              answer.is_verified === 'verified' 
                                ? 'bg-green-500/20 text-green-400' 
                                : answer.is_verified === 'rejected'
                                ? 'bg-red-500/20 text-red-400'
                                : 'bg-yellow-500/20 text-yellow-400'
                            }`}>
                              {answer.is_verified}
                            </span>
                          </div>
                          <p className="text-slate-400 text-xs mb-2">
                            Re: {answer.doubt?.title || 'Unknown doubt'}
                          </p>
                          <p className="text-white text-sm line-clamp-3 mb-3">{answer.content}</p>
                          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                            <span className="flex items-center gap-1">
                              <User className="w-3 h-3" />
                              {answer.profile?.full_name || answer.profile?.email || 'Anonymous'}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {new Date(answer.created_at).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setDeleteConfirm({ id: answer.id, type: 'answer', title: answer.content.slice(0, 50) + '...' })}
                          disabled={processingId === answer.id}
                          className="border-red-500/30 text-red-400 hover:bg-red-500/10 flex-shrink-0"
                        >
                          {processingId === answer.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <>
                              <Trash2 className="w-4 h-4 mr-1" />
                              Delete
                            </>
                          )}
                        </Button>
                      </div>
                    </motion.div>
                  ))}
                {allAnswers.filter(a => 
                  a.content.toLowerCase().includes(masterSearch.toLowerCase()) ||
                  (a.doubt?.title || '').toLowerCase().includes(masterSearch.toLowerCase())
                ).length === 0 && (
                  <div className="text-center py-12">
                    <CheckCircle2 className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                    <p className="text-slate-400">No answers found.</p>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        ) : activeTab === 'points' ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* User Search */}
            <div className="bg-slate-900/50 rounded-2xl p-6 border border-white/10">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Search className="w-5 h-5 text-slate-400" />
                Find User
              </h3>
              <div className="relative">
                <Input
                  placeholder="Search by name or email..."
                  value={userSearch}
                  onChange={(e) => {
                    setUserSearch(e.target.value);
                    searchUsers(e.target.value);
                  }}
                  className="bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500"
                />
                
                {/* Search Results Dropdown */}
                <AnimatePresence>
                  {searchResults.length > 0 && !selectedUser && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="absolute top-full left-0 right-0 mt-2 bg-slate-800 border border-slate-700 rounded-xl shadow-xl z-10 overflow-hidden"
                    >
                      {searchResults.map((profile) => (
                        <button
                          key={profile.id}
                          onClick={() => {
                            setSelectedUser(profile);
                            setUserSearch("");
                            setSearchResults([]);
                          }}
                          className="w-full px-4 py-3 text-left hover:bg-slate-700 transition-colors flex items-center justify-between"
                        >
                          <div>
                            <p className="text-white font-medium">{profile.full_name || profile.email}</p>
                            <p className="text-slate-400 text-sm">{profile.email}</p>
                          </div>
                          <span className="text-amber-400 font-bold">{profile.points} pts</span>
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Selected User Card */}
            {selectedUser && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-slate-900/50 rounded-2xl p-6 border border-purple-500/30"
              >
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
                      <span className="text-purple-400 font-bold text-xl">
                        {(selectedUser.full_name || selectedUser.email).charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <p className="text-white font-semibold text-lg">{selectedUser.full_name || "No name"}</p>
                      <p className="text-slate-400">{selectedUser.email}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-slate-400 text-sm">Current Points</p>
                    <motion.p
                      key={selectedUser.points}
                      initial={{ scale: 1.2 }}
                      animate={{ scale: 1 }}
                      className="text-3xl font-bold text-amber-400"
                    >
                      {selectedUser.points}
                    </motion.p>
                  </div>
                </div>

                {/* Adjustment Controls */}
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <Button
                      variant={adjustmentType === 'add' ? 'default' : 'outline'}
                      onClick={() => setAdjustmentType('add')}
                      className={adjustmentType === 'add' 
                        ? 'bg-green-600 hover:bg-green-700 text-white flex-1' 
                        : 'border-slate-600 text-slate-300 flex-1'}
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add Points
                    </Button>
                    <Button
                      variant={adjustmentType === 'deduct' ? 'default' : 'outline'}
                      onClick={() => setAdjustmentType('deduct')}
                      className={adjustmentType === 'deduct' 
                        ? 'bg-red-600 hover:bg-red-700 text-white flex-1' 
                        : 'border-slate-600 text-slate-300 flex-1'}
                    >
                      <Minus className="w-4 h-4 mr-2" />
                      Deduct Points
                    </Button>
                  </div>

                  <Input
                    type="number"
                    placeholder="Enter amount..."
                    value={adjustmentAmount}
                    onChange={(e) => setAdjustmentAmount(e.target.value)}
                    min="1"
                    className="bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500"
                  />

                  <Textarea
                    placeholder="Reason for adjustment (required)..."
                    value={adjustmentReason}
                    onChange={(e) => setAdjustmentReason(e.target.value)}
                    className="bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500 min-h-20"
                  />

                  <div className="flex gap-2">
                    <Button
                      onClick={handleAdjustPoints}
                      disabled={adjusting || !adjustmentAmount || !adjustmentReason.trim()}
                      className={`flex-1 ${
                        adjustmentType === 'add' 
                          ? 'bg-gradient-to-r from-green-500 to-emerald-500' 
                          : 'bg-gradient-to-r from-red-500 to-rose-500'
                      } text-white hover:opacity-90`}
                    >
                      {adjusting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          {adjustmentType === 'add' ? <Plus className="w-4 h-4 mr-2" /> : <Minus className="w-4 h-4 mr-2" />}
                          Confirm {adjustmentType === 'add' ? 'Addition' : 'Deduction'}
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => fetchAdjustmentHistory(selectedUser.id)}
                      className="border-slate-600 text-slate-300"
                    >
                      <History className="w-4 h-4 mr-2" />
                      History
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setSelectedUser(null)}
                      className="border-slate-600 text-slate-300"
                    >
                      <XCircle className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}

            {!selectedUser && (
              <div className="text-center py-12">
                <Coins className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                <p className="text-slate-400">Search for a user above to adjust their points.</p>
              </div>
            )}
          </motion.div>
        ) : displayedAnswers.length === 0 ? (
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

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
          <AlertDialogContent className="bg-slate-900 border-slate-700">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-white flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-400" />
                Delete {deleteConfirm?.type === 'doubt' ? 'Doubt' : 'Answer'}
              </AlertDialogTitle>
              <AlertDialogDescription className="text-slate-400">
                Are you sure you want to permanently delete this {deleteConfirm?.type}?
                {deleteConfirm?.type === 'doubt' && ' This will also delete all answers associated with it.'}
                <div className="mt-3 p-3 bg-slate-800/50 rounded-lg">
                  <p className="text-slate-300 text-sm truncate">"{deleteConfirm?.title}"</p>
                </div>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="bg-slate-800 text-white border-slate-700 hover:bg-slate-700">
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  if (deleteConfirm?.type === 'doubt') {
                    handleDeleteDoubt(deleteConfirm.id);
                  } else if (deleteConfirm?.type === 'answer') {
                    handleDeleteAnswer(deleteConfirm.id);
                  }
                }}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete Permanently
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Points History Dialog */}
        <Dialog open={showHistoryDialog} onOpenChange={setShowHistoryDialog}>
          <DialogContent className="bg-slate-900 border-slate-700 max-w-lg max-h-[80vh] overflow-hidden">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center gap-2">
                <History className="w-5 h-5 text-purple-400" />
                Points Adjustment History
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
              {adjustmentHistory.length === 0 ? (
                <p className="text-slate-400 text-center py-8">No adjustment history found.</p>
              ) : (
                adjustmentHistory.map((adj) => (
                  <div
                    key={adj.id}
                    className={`p-4 rounded-xl border ${
                      adj.amount > 0 
                        ? 'bg-green-500/10 border-green-500/30' 
                        : 'bg-red-500/10 border-red-500/30'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className={`font-bold text-lg ${adj.amount > 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {adj.amount > 0 ? '+' : ''}{adj.amount} points
                      </span>
                      <span className="text-slate-500 text-xs">
                        {new Date(adj.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-slate-300 text-sm">{adj.reason}</p>
                  </div>
                ))
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default AdminPanel;
