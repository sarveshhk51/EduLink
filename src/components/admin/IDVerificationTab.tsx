import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  CreditCard, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  User, 
  Loader2, 
  Search,
  ExternalLink,
  BadgeCheck
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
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

interface StudentProfile {
  id: string;
  full_name: string | null;
  email: string;
  prn_number: string | null;
  id_card_url: string | null;
  id_verified: string;
}

export const IDVerificationTab = () => {
  const { toast } = useToast();
  const [pendingStudents, setPendingStudents] = useState<StudentProfile[]>([]);
  const [verifiedStudents, setVerifiedStudents] = useState<StudentProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<'pending' | 'verified'>('pending');
  const [confirmDialog, setConfirmDialog] = useState<{ id: string; action: 'verify' | 'reject'; name: string } | null>(null);
  const [viewImageDialog, setViewImageDialog] = useState<{ url: string; name: string } | null>(null);
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchStudents();

    // Real-time subscription for profile changes
    const channel = supabase
      .channel('admin-id-verification')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        () => fetchStudents()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchStudents = async () => {
    // Fetch students with pending ID verification
    // Note: id_verified column may not be in generated types yet
    const { data: pending } = await supabase
      .from("profiles")
      .select("*")
      .not("id_card_url", "is", null)
      .order("created_at", { ascending: false }) as { data: any[] | null };

    if (pending) {
      const pendingList = pending.filter((p: any) => p.id_verified === 'pending' || !p.id_verified);
      const verifiedList = pending.filter((p: any) => p.id_verified === 'verified');
      
      setPendingStudents(pendingList as StudentProfile[]);
      setVerifiedStudents(verifiedList as StudentProfile[]);
      
      // Generate signed URLs for all students
      await generateSignedUrls([...pendingList, ...verifiedList] as StudentProfile[]);
    }
    setLoading(false);
  };

  const generateSignedUrls = async (students: StudentProfile[]) => {
    const urls: Record<string, string> = { ...signedUrls };
    
    for (const student of students) {
      if (student.id_card_url && !urls[student.id]) {
        // If it's an external URL (dummy/placeholder), use it directly
        const isStorageUrl = student.id_card_url.includes('/storage/v1/object/') && 
                             student.id_card_url.includes('/id-cards/');
        
        if (isStorageUrl) {
          // Extract file path and generate signed URL for private bucket access
          const urlParts = student.id_card_url.split('/id-cards/');
          if (urlParts.length > 1) {
            const filePath = decodeURIComponent(urlParts[1].split('?')[0]);
            const { data } = await supabase.storage
              .from('id-cards')
              .createSignedUrl(filePath, 3600); // 1 hour expiry
            
            if (data?.signedUrl) {
              urls[student.id] = data.signedUrl;
            } else {
              // Fallback to direct URL if signing fails
              urls[student.id] = student.id_card_url;
            }
          }
        } else {
          // Use external/dummy URL directly
          urls[student.id] = student.id_card_url;
        }
      }
    }
    
    setSignedUrls(urls);
  };

  const handleVerification = async (studentId: string, action: 'verify' | 'reject') => {
    setProcessingId(studentId);

    // Use type assertion since id_verified may not be in generated types yet
    const updateData = { id_verified: action === 'verify' ? 'verified' : 'rejected' } as any;
    
    const { error } = await supabase
      .from("profiles")
      .update(updateData)
      .eq("id", studentId);

    if (error) {
      toast({
        title: "Error",
        description: `Failed to ${action} the student ID.`,
        variant: "destructive"
      });
    } else {
      const student = pendingStudents.find(s => s.id === studentId);
      
      // Create notification for the student
      await supabase.from("notifications").insert({
        user_id: studentId,
        type: action === 'verify' ? 'id_verified' : 'id_rejected',
        title: action === 'verify' ? 'Student ID Verified!' : 'Student ID Not Verified',
        message: action === 'verify' 
          ? 'Your student ID has been verified by an admin. You now have a verified badge!'
          : 'Your student ID could not be verified. Please upload a clearer image of your ID card.',
      });

      toast({
        title: action === 'verify' ? "Student Verified" : "Verification Rejected",
        description: action === 'verify' 
          ? `${student?.full_name || student?.email}'s ID has been verified.`
          : "The student has been notified to reupload their ID."
      });
      
      fetchStudents();
    }

    setProcessingId(null);
    setConfirmDialog(null);
  };

  const displayedStudents = viewMode === 'pending' ? pendingStudents : verifiedStudents;
  const filteredStudents = displayedStudents.filter(student =>
    (student.full_name?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
    student.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (student.prn_number || '').includes(searchQuery)
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
              <p className="text-slate-400 text-sm">Pending Verification</p>
              <p className="text-2xl font-bold text-white">{pendingStudents.length}</p>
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
              <BadgeCheck className="w-6 h-6 text-green-400" />
            </div>
            <div>
              <p className="text-slate-400 text-sm">Verified Students</p>
              <p className="text-2xl font-bold text-white">{verifiedStudents.length}</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* View Toggle & Search */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex gap-2">
          <Button
            variant={viewMode === 'pending' ? 'default' : 'outline'}
            onClick={() => setViewMode('pending')}
            className={viewMode === 'pending' 
              ? 'bg-gradient-to-r from-yellow-500 to-amber-500 text-slate-900' 
              : 'border-slate-600 text-slate-300'}
          >
            <Clock className="w-4 h-4 mr-2" />
            Pending ({pendingStudents.length})
          </Button>
          <Button
            variant={viewMode === 'verified' ? 'default' : 'outline'}
            onClick={() => setViewMode('verified')}
            className={viewMode === 'verified' 
              ? 'bg-gradient-to-r from-green-500 to-emerald-500 text-white' 
              : 'border-slate-600 text-slate-300'}
          >
            <BadgeCheck className="w-4 h-4 mr-2" />
            Verified ({verifiedStudents.length})
          </Button>
        </div>
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
            <Input
              placeholder="Search by name, email, or PRN..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500"
            />
          </div>
        </div>
      </div>

      {/* Student List */}
      <AnimatePresence mode="wait">
        {filteredStudents.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-16"
          >
            <CreditCard className="w-16 h-16 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-400">
              {viewMode === 'pending' 
                ? "No pending ID verifications." 
                : "No verified students yet."}
            </p>
          </motion.div>
        ) : (
          <div className="space-y-4">
            {filteredStudents.map((student, index) => (
              <motion.div
                key={student.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="bg-slate-900/50 rounded-2xl p-4 sm:p-6 border border-white/10"
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  {/* Student Info */}
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-500/20 to-yellow-500/20 flex items-center justify-center flex-shrink-0">
                      <span className="text-amber-400 font-bold text-lg">
                        {student.full_name?.charAt(0).toUpperCase() || student.email.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-white font-semibold truncate">
                          {student.full_name || 'Unknown'}
                        </p>
                        {student.id_verified === 'verified' && (
                          <BadgeCheck className="w-4 h-4 text-green-400 flex-shrink-0" />
                        )}
                      </div>
                      <p className="text-slate-500 text-sm truncate">{student.email}</p>
                      {student.prn_number && (
                        <p className="text-amber-400 text-sm font-mono">PRN: {student.prn_number}</p>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const url = signedUrls[student.id] || student.id_card_url;
                        if (url) {
                          setViewImageDialog({ url, name: student.full_name || student.email });
                        }
                      }}
                      className="border-slate-600 text-slate-300 hover:bg-slate-800"
                    >
                      <ExternalLink className="w-4 h-4 mr-1" />
                      View ID
                    </Button>
                    
                    {viewMode === 'pending' && (
                      <>
                        <Button
                          size="sm"
                          onClick={() => setConfirmDialog({ 
                            id: student.id, 
                            action: 'verify', 
                            name: student.full_name || student.email 
                          })}
                          disabled={processingId === student.id}
                          className="bg-green-600 hover:bg-green-700 text-white"
                        >
                          {processingId === student.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <>
                              <CheckCircle2 className="w-4 h-4 mr-1" />
                              Verify
                            </>
                          )}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setConfirmDialog({ 
                            id: student.id, 
                            action: 'reject', 
                            name: student.full_name || student.email 
                          })}
                          disabled={processingId === student.id}
                          className="border-red-500/30 text-red-400 hover:bg-red-500/10"
                        >
                          <XCircle className="w-4 h-4 mr-1" />
                          Reject
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </AnimatePresence>

      {/* Confirmation Dialog */}
      <AlertDialog open={!!confirmDialog} onOpenChange={() => setConfirmDialog(null)}>
        <AlertDialogContent className="bg-slate-900 border-slate-700">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white">
              {confirmDialog?.action === 'verify' ? 'Verify Student ID?' : 'Reject Verification?'}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-slate-400">
              {confirmDialog?.action === 'verify'
                ? `This will verify ${confirmDialog?.name}'s student ID and they will receive a verified badge.`
                : `This will reject ${confirmDialog?.name}'s ID verification. They will be notified to reupload a clearer image.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-slate-800 text-white border-slate-700 hover:bg-slate-700">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => confirmDialog && handleVerification(confirmDialog.id, confirmDialog.action)}
              className={confirmDialog?.action === 'verify' 
                ? "bg-green-600 hover:bg-green-700 text-white"
                : "bg-red-600 hover:bg-red-700 text-white"}
            >
              {confirmDialog?.action === 'verify' ? 'Verify' : 'Reject'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* View Image Dialog */}
      <Dialog open={!!viewImageDialog} onOpenChange={() => setViewImageDialog(null)}>
        <DialogContent className="bg-slate-900 border-slate-700 max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-amber-400" />
              {viewImageDialog?.name}'s ID Card
            </DialogTitle>
          </DialogHeader>
          <div className="mt-4">
            {viewImageDialog?.url && (
              <img
                src={viewImageDialog.url}
                alt="Student ID Card"
                className="w-full rounded-xl border border-white/10"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/placeholder.svg';
                }}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
