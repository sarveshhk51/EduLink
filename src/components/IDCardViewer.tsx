import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Shield, User, Loader2, BadgeCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { VerifiedBadge } from "./VerifiedBadge";

interface IDCardViewerProps {
  idCardUrl: string;
  prnNumber: string;
  userName: string;
  isVerified?: boolean;
  onBack: () => void;
}

export const IDCardViewer = ({ idCardUrl, prnNumber, userName, isVerified = false, onBack }: IDCardViewerProps) => {
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    generateSignedUrl();
  }, [idCardUrl]);

  const generateSignedUrl = async () => {
    setLoading(true);
    setImageError(false);
    
    // Extract file path from URL
    const urlParts = idCardUrl.split('/id-cards/');
    if (urlParts.length > 1) {
      const filePath = urlParts[1];
      const { data, error } = await supabase.storage
        .from('id-cards')
        .createSignedUrl(filePath, 3600); // 1 hour expiry
      
      if (data?.signedUrl) {
        setSignedUrl(data.signedUrl);
      } else {
        console.error('Failed to generate signed URL:', error);
        setImageError(true);
      }
    } else {
      // If URL format is different, try using it directly
      setSignedUrl(idCardUrl);
    }
    setLoading(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="p-6"
    >
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Button
          variant="ghost"
          size="icon"
          onClick={onBack}
          className="text-slate-400 hover:text-white hover:bg-white/10"
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Shield className="w-5 h-5 text-amber-400" />
            Student ID Card
          </h2>
          <p className="text-slate-400 text-sm">For security verification purposes</p>
        </div>
      </div>

      {/* ID Card Display */}
      <div className="max-w-lg mx-auto">
      {/* PRN Badge */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1 }}
        className="bg-gradient-to-r from-amber-500/20 to-yellow-500/20 rounded-xl p-4 border border-amber-500/30 mb-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center">
              <User className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <p className="text-slate-400 text-xs uppercase tracking-wider">Student Name</p>
              <div className="flex items-center gap-2">
                <p className="text-white font-semibold">{userName}</p>
                {isVerified && <VerifiedBadge size="sm" />}
              </div>
            </div>
          </div>
          <div className="text-right">
            <p className="text-slate-400 text-xs uppercase tracking-wider">PRN Number</p>
            <p className="text-amber-400 font-mono font-bold text-lg">{prnNumber}</p>
          </div>
        </div>
      </motion.div>

      {/* ID Card Image */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.2 }}
        className="relative rounded-2xl overflow-hidden border border-white/10 shadow-2xl bg-slate-800 min-h-[200px]"
      >
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
          </div>
        ) : imageError || !signedUrl ? (
          <div className="flex flex-col items-center justify-center h-64 text-slate-400">
            <Shield className="w-12 h-12 mb-2 text-slate-500" />
            <p>Unable to load ID card image</p>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={generateSignedUrl}
              className="mt-2 border-slate-600 text-slate-300"
            >
              Retry
            </Button>
          </div>
        ) : (
          <img
            src={signedUrl}
            alt="Student ID Card"
            className="w-full object-contain"
            style={{ maxHeight: "60vh" }}
            onError={() => setImageError(true)}
          />
        )}
        
        {/* Watermark */}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-slate-900/90 to-transparent p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Vishwakarma Institute of Technology, Pune</span>
            <span className="flex items-center gap-1">
              {isVerified ? (
                <>
                  <BadgeCheck className="w-3 h-3 text-green-400" />
                  <span className="text-green-400">Verified Student</span>
                </>
              ) : (
                <>
                  <Shield className="w-3 h-3 text-yellow-400" />
                  <span className="text-yellow-400">Pending Verification</span>
                </>
              )}
            </span>
          </div>
        </div>
      </motion.div>

        {/* Security Notice */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="text-center text-slate-500 text-xs mt-4"
        >
          This ID card can be shown to security personnel for verification
        </motion.p>
      </div>
    </motion.div>
  );
};
