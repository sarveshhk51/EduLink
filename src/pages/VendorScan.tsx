import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Coffee, CheckCircle2, XCircle, Loader2, ScanLine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';

type RedemptionData = {
  id: string;
  user_id: string;
  status: string;
  points_used: number;
  created_at: string;
  profiles?: {
    full_name: string | null;
    email: string;
  };
};

const VendorScan = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const code = searchParams.get('code');
  
  const [status, setStatus] = useState<'loading' | 'valid' | 'invalid' | 'used' | 'confirmed'>('loading');
  const [redemption, setRedemption] = useState<RedemptionData | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);

  useEffect(() => {
    if (code) {
      validateCode(code);
    } else {
      setStatus('invalid');
    }
  }, [code]);

  const validateCode = async (qrCode: string) => {
    const { data, error } = await supabase
      .from('redemptions')
      .select('*')
      .eq('qr_code', qrCode)
      .maybeSingle();

    if (error || !data) {
      setStatus('invalid');
      return;
    }

    if (data.status === 'confirmed') {
      setStatus('used');
      return;
    }

    if (data.status === 'cancelled') {
      setStatus('invalid');
      return;
    }

    // Fetch user profile
    const { data: profileRow } = await supabase
      .rpc('get_public_profile', { p_user_id: data.user_id })
      .maybeSingle();
    const profile = profileRow ? { full_name: (profileRow as any).full_name, email: '' } : null;

    setRedemption({
      ...data,
      profiles: profile || undefined,
    });
    setStatus('valid');
  };

  const handleConfirmScan = async () => {
    if (!redemption) return;
    
    setIsConfirming(true);

    // Update status to 'scanned' - this will trigger the real-time update on user's side
    const { error } = await supabase
      .from('redemptions')
      .update({ status: 'scanned' })
      .eq('id', redemption.id);

    if (!error) {
      setStatus('confirmed');
    }
    
    setIsConfirming(false);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        {/* Loading State */}
        {status === 'loading' && (
          <div className="bg-slate-900 rounded-3xl p-8 text-center border border-white/10">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
              className="w-16 h-16 mx-auto mb-4"
            >
              <ScanLine className="w-16 h-16 text-amber-400" />
            </motion.div>
            <h2 className="text-xl font-bold text-white mb-2">Validating Voucher...</h2>
            <p className="text-slate-400">Please wait while we verify the QR code</p>
          </div>
        )}

        {/* Valid Voucher */}
        {status === 'valid' && redemption && (
          <div className="bg-slate-900 rounded-3xl overflow-hidden border border-white/10">
            <div className="bg-gradient-to-r from-amber-500 to-yellow-500 p-6 text-center">
              <Coffee className="w-12 h-12 mx-auto text-slate-900 mb-2" />
              <h2 className="text-2xl font-bold text-slate-900">Valid Coffee Voucher!</h2>
            </div>
            
            <div className="p-6">
              <div className="bg-slate-800/50 rounded-2xl p-4 mb-6">
                <div className="text-center">
                  <p className="text-slate-400 text-sm mb-1">Student</p>
                  <p className="text-white text-lg font-medium">
                    {redemption.profiles?.full_name || redemption.profiles?.email || 'Unknown'}
                  </p>
                </div>
                <div className="border-t border-slate-700 mt-4 pt-4 text-center">
                  <p className="text-slate-400 text-sm mb-1">Points Being Redeemed</p>
                  <p className="text-amber-400 text-2xl font-bold">{redemption.points_used}</p>
                </div>
              </div>

              <Button
                onClick={handleConfirmScan}
                disabled={isConfirming}
                className="w-full bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-900 font-bold py-4 text-lg hover:opacity-90"
              >
                {isConfirming ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  'Confirm & Give Coffee'
                )}
              </Button>
              
              <p className="text-slate-500 text-sm text-center mt-4">
                Click the button after giving the coffee to the student
              </p>
            </div>
          </div>
        )}

        {/* Invalid Voucher */}
        {status === 'invalid' && (
          <div className="bg-slate-900 rounded-3xl p-8 text-center border border-red-500/20">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring' }}
            >
              <XCircle className="w-20 h-20 mx-auto text-red-500 mb-4" />
            </motion.div>
            <h2 className="text-2xl font-bold text-white mb-2">Invalid Voucher</h2>
            <p className="text-slate-400 mb-6">
              This QR code is invalid or has been cancelled
            </p>
            <Button
              onClick={() => navigate('/')}
              variant="outline"
              className="border-slate-600 text-slate-300"
            >
              Go Home
            </Button>
          </div>
        )}

        {/* Already Used */}
        {status === 'used' && (
          <div className="bg-slate-900 rounded-3xl p-8 text-center border border-yellow-500/20">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring' }}
            >
              <Coffee className="w-20 h-20 mx-auto text-yellow-500 mb-4" />
            </motion.div>
            <h2 className="text-2xl font-bold text-white mb-2">Already Redeemed</h2>
            <p className="text-slate-400 mb-6">
              This voucher has already been used
            </p>
            <Button
              onClick={() => navigate('/')}
              variant="outline"
              className="border-slate-600 text-slate-300"
            >
              Go Home
            </Button>
          </div>
        )}

        {/* Confirmed */}
        {status === 'confirmed' && (
          <div className="bg-slate-900 rounded-3xl p-8 text-center border border-green-500/20">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring' }}
            >
              <CheckCircle2 className="w-20 h-20 mx-auto text-green-500 mb-4" />
            </motion.div>
            <h2 className="text-2xl font-bold text-white mb-2">Voucher Confirmed!</h2>
            <p className="text-slate-400 mb-6">
              The student will confirm receipt on their device
            </p>
            <Button
              onClick={() => window.close()}
              className="bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-900"
            >
              Done
            </Button>
          </div>
        )}

        {/* Footer */}
        <div className="text-center mt-6">
          <p className="text-slate-500 text-sm">EduLink Coffee Redemption System</p>
        </div>
      </motion.div>
    </div>
  );
};

export default VendorScan;
