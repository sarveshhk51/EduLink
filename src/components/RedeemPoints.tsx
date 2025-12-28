import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Coffee, Gift, X, Loader2, CheckCircle2 } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { SuccessPopup } from './SuccessPopup';

interface RedeemPointsProps {
  points: number;
  onPointsUpdate: () => void;
}

export const RedeemPoints: React.FC<RedeemPointsProps> = ({ points, onPointsUpdate }) => {
  const { user } = useAuth();
  const [showRedeemModal, setShowRedeemModal] = useState(false);
  const [redemptionId, setRedemptionId] = useState<string | null>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);

  const POINTS_REQUIRED = 150;
  const canRedeem = points >= POINTS_REQUIRED;

  // Check for pending redemption on load (for QR redirect flow)
  useEffect(() => {
    checkPendingRedemption();
  }, [user]);

  const checkPendingRedemption = async () => {
    if (!user) return;

    // Check if there's a pending/scanned redemption for this user
    const { data } = await supabase
      .from('redemptions')
      .select('*')
      .eq('user_id', user.id)
      .in('status', ['pending', 'scanned'])
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (data) {
      setRedemptionId(data.id);
      setQrCode(data.qr_code);
      if (data.status === 'scanned') {
        setShowConfirmation(true);
      }
      setShowRedeemModal(true);
    }
  };

  // Listen for status changes on the redemption
  useEffect(() => {
    if (!redemptionId) return;

    const channel = supabase
      .channel(`redemption-${redemptionId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'redemptions',
          filter: `id=eq.${redemptionId}`,
        },
        (payload) => {
          const newStatus = payload.new.status as string;
          
          if (newStatus === 'scanned') {
            setShowConfirmation(true);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [redemptionId]);

  const handleStartRedemption = async () => {
    if (!user || !canRedeem) return;

    const uniqueCode = `COFFEE-${Date.now()}-${Math.random().toString(36).substring(7)}`;
    
    const { data, error } = await supabase
      .from('redemptions')
      .insert({
        user_id: user.id,
        qr_code: uniqueCode,
        points_used: POINTS_REQUIRED,
        status: 'pending',
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating redemption:', error);
      return;
    }

    setRedemptionId(data.id);
    setQrCode(uniqueCode);
    setShowConfirmation(false);
    setShowRedeemModal(true);
  };

  const handleConfirmCoffee = async (received: boolean) => {
    if (!redemptionId || !user) return;
    
    setIsProcessing(true);

    if (received) {
      // Deduct points and confirm redemption
      const { error: updateError } = await supabase
        .from('redemptions')
        .update({ 
          status: 'confirmed',
          confirmed_at: new Date().toISOString()
        })
        .eq('id', redemptionId);

      if (!updateError) {
        // Deduct points from user profile
        const { error: pointsError } = await supabase
          .from('profiles')
          .update({ points: points - POINTS_REQUIRED })
          .eq('id', user.id);

        if (!pointsError) {
          setShowConfirmation(false);
          setShowRedeemModal(false);
          setRedemptionId(null);
          setQrCode(null);
          setIsProcessing(false);
          setShowSuccessPopup(true);
          onPointsUpdate();
          return;
        }
      }
    } else {
      // Cancel the redemption
      await supabase
        .from('redemptions')
        .update({ status: 'cancelled' })
        .eq('id', redemptionId);
    }

    setShowConfirmation(false);
    setShowRedeemModal(false);
    setRedemptionId(null);
    setQrCode(null);
    setIsProcessing(false);
  };

  const handleCloseModal = async () => {
    if (redemptionId) {
      // Keep redemption pending - user can come back later
      // Only cancel if they explicitly say no
    }
    setShowRedeemModal(false);
  };

  // Generate QR URL that redirects to the user's account on edulink with the redemption code
  const redemptionUrl = qrCode 
    ? `${window.location.origin}/my-doubts?redeem=${qrCode}`
    : '';

  return (
    <>
      {/* Redeem Button */}
      <motion.button
        onClick={handleStartRedemption}
        disabled={!canRedeem}
        className={`w-full flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-medium transition-all ${
          canRedeem
            ? 'bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-900 hover:shadow-lg hover:shadow-amber-500/30 cursor-pointer'
            : 'bg-slate-700 text-slate-400 cursor-not-allowed'
        }`}
        whileHover={canRedeem ? { scale: 1.02 } : {}}
        whileTap={canRedeem ? { scale: 0.98 } : {}}
      >
        <Coffee className="w-5 h-5" />
        <span>Redeem Coffee</span>
      </motion.button>

      {/* QR Code Modal */}
      <AnimatePresence>
        {showRedeemModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center"
          >
            <div 
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={handleCloseModal}
            />
            
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative z-10 w-full max-w-md mx-4 bg-slate-900 rounded-3xl overflow-hidden border border-white/10"
            >
              {/* Header */}
              <div className="bg-gradient-to-r from-amber-500 to-yellow-500 p-6 text-center">
                <div className="flex items-center justify-center gap-2">
                  <Gift className="w-8 h-8 text-slate-900" />
                  <h2 className="text-2xl font-bold text-slate-900">Free Coffee Voucher</h2>
                </div>
              </div>

              {/* Content */}
              <div className="p-6">
                {!showConfirmation ? (
                  <>
                    <p className="text-slate-400 text-center mb-6">
                      Show this QR code to the canteen vendor. They will scan it to verify your voucher.
                    </p>
                    
                    {/* QR Code */}
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', delay: 0.2 }}
                      className="bg-white p-6 rounded-2xl mx-auto w-fit"
                    >
                      <QRCodeSVG 
                        value={redemptionUrl}
                        size={200}
                        level="H"
                        includeMargin
                      />
                    </motion.div>

                    <div className="mt-6 text-center">
                      <div className="flex items-center justify-center gap-2 text-amber-400">
                        <motion.div
                          animate={{ scale: [1, 1.2, 1] }}
                          transition={{ repeat: Infinity, duration: 2 }}
                        >
                          <Loader2 className="w-5 h-5 animate-spin" />
                        </motion.div>
                        <span>Waiting for vendor to scan...</span>
                      </div>
                      <p className="text-slate-500 text-sm mt-2">
                        After the vendor scans, confirm if you received your coffee
                      </p>
                    </div>
                  </>
                ) : (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center py-4"
                  >
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring' }}
                      className="w-20 h-20 mx-auto bg-gradient-to-br from-amber-500/20 to-yellow-500/20 rounded-full flex items-center justify-center mb-4"
                    >
                      <CheckCircle2 className="w-12 h-12 text-amber-400" />
                    </motion.div>
                    
                    <h3 className="text-xl font-bold text-white mb-2">
                      Vendor Scanned Your QR!
                    </h3>
                    <p className="text-slate-400 mb-6">
                      Did you receive your free coffee?
                    </p>

                    <div className="flex gap-4 justify-center">
                      <Button
                        onClick={() => handleConfirmCoffee(false)}
                        variant="outline"
                        disabled={isProcessing}
                        className="border-slate-600 text-slate-300 hover:bg-slate-800"
                      >
                        No, I didn't
                      </Button>
                      <Button
                        onClick={() => handleConfirmCoffee(true)}
                        disabled={isProcessing}
                        className="bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-900 hover:opacity-90"
                      >
                        {isProcessing ? (
                          <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                          'Yes, I got it!'
                        )}
                      </Button>
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Close button */}
              <button
                onClick={handleCloseModal}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-900/50 flex items-center justify-center text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Success Popup */}
      <SuccessPopup
        isOpen={showSuccessPopup}
        onClose={() => setShowSuccessPopup(false)}
        title="Enjoy your free coffee!!"
        message="Keep up your good work helping fellow students!"
        type="answer"
      />
    </>
  );
};
