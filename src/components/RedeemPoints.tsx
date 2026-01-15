import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Coffee, X, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { SuccessPopup } from './SuccessPopup';
import coffeeQrImage from '@/assets/coffee-qr.png';

interface RedeemPointsProps {
  points: number;
  onPointsUpdate: () => void;
}

export const RedeemPoints: React.FC<RedeemPointsProps> = ({ points, onPointsUpdate }) => {
  const { user } = useAuth();
  const [showRedeemModal, setShowRedeemModal] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);

  const POINTS_REQUIRED = 150;
  const canRedeem = points >= POINTS_REQUIRED;

  const handleStartRedemption = () => {
    if (!canRedeem) return;
    setShowRedeemModal(true);
    setShowConfirmation(false);
  };

  const handleQrClick = () => {
    setShowConfirmation(true);
  };

  const handleConfirmCoffee = async (received: boolean) => {
    if (!user) return;
    
    setIsProcessing(true);

    if (received) {
      // Deduct points from user profile
      const { error: pointsError } = await supabase
        .from('profiles')
        .update({ points: points - POINTS_REQUIRED })
        .eq('id', user.id);

      if (!pointsError) {
        setShowConfirmation(false);
        setShowRedeemModal(false);
        setIsProcessing(false);
        setShowSuccessPopup(true);
        onPointsUpdate();
        return;
      }
    }

    // Close modal if cancelled or error
    setShowConfirmation(false);
    setShowRedeemModal(false);
    setIsProcessing(false);
  };

  const handleCloseModal = () => {
    setShowRedeemModal(false);
    setShowConfirmation(false);
  };

  const progressPercent = Math.min((points / POINTS_REQUIRED) * 100, 100);
  const pointsRemaining = Math.max(POINTS_REQUIRED - points, 0);

  return (
    <>
      {/* Progress Bar & Redeem Button */}
      <div className="space-y-3">
        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">Progress to free coffee</span>
            <span className={canRedeem ? 'text-amber-400 font-semibold' : 'text-slate-500'}>
              {points}/{POINTS_REQUIRED}
            </span>
          </div>
          <div className="h-2.5 bg-slate-700 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progressPercent}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              className={`h-full rounded-full ${
                canRedeem 
                  ? 'bg-gradient-to-r from-amber-500 to-yellow-400' 
                  : 'bg-gradient-to-r from-amber-600/60 to-yellow-500/60'
              }`}
            />
          </div>
          <p className="text-xs text-center text-slate-500">
            {canRedeem ? (
              <span className="text-amber-400">🎉 Ready to redeem!</span>
            ) : (
              <>{pointsRemaining} more points for a free coffee ☕</>
            )}
          </p>
        </div>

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
      </div>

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
              className="relative z-10 w-full max-w-md mx-4 bg-white rounded-3xl overflow-hidden border border-slate-200"
            >
              {/* Content */}
              <div className="p-6">
                {!showConfirmation ? (
                  <>
                    <p className="text-slate-600 text-center mb-6">
                      Tap the QR code after the vendor scans it
                    </p>
                    
                    {/* Static QR Code Image */}
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', delay: 0.2 }}
                      className="mx-auto w-fit cursor-pointer"
                      onClick={handleQrClick}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <img 
                        src={coffeeQrImage} 
                        alt="Coffee QR Code" 
                        className="w-72 h-auto"
                      />
                    </motion.div>
                  </>
                ) : (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center py-4"
                  >
                    <h3 className="text-xl font-bold text-slate-900 mb-2">
                      Did you receive your coffee?
                    </h3>
                    <p className="text-slate-600 mb-6">
                      Confirming will deduct {POINTS_REQUIRED} points from your account
                    </p>

                    <div className="flex gap-4 justify-center">
                      <Button
                        onClick={() => handleConfirmCoffee(false)}
                        variant="outline"
                        disabled={isProcessing}
                        className="border-slate-600 text-slate-300 hover:bg-slate-800"
                      >
                        No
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
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-300 transition-colors"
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
