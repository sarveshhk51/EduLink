import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bot, X, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

interface AIWelcomePopupProps {
  onOpenChat: () => void;
}

export const AIWelcomePopup = ({ onOpenChat }: AIWelcomePopupProps) => {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [userName, setUserName] = useState<string>("");

  useEffect(() => {
    if (!user) return;

    // Always show popup on login (session-based) until user chats
    const hasSeenPopupThisSession = sessionStorage.getItem(`edulink_ai_popup_session_${user.id}`);
    
    if (!hasSeenPopupThisSession) {
      // Fetch user's name
      const fetchUserName = async () => {
        const { data } = await supabase
          .from("profiles")
          .select("full_name")
          .eq("id", user.id)
          .maybeSingle();
        
        if (data?.full_name) {
          setUserName(data.full_name);
        } else {
          setUserName(user.email?.split("@")[0] || "Student");
        }
        
        // Show popup after a short delay
        setTimeout(() => setIsOpen(true), 1000);
      };
      
      fetchUserName();
    }
  }, [user]);

  const handleClose = () => {
    if (user) {
      // Mark popup as seen for this session only
      sessionStorage.setItem(`edulink_ai_popup_session_${user.id}`, "true");
    }
    setIsOpen(false);
  };

  const handleOpenChat = () => {
    handleClose();
    onOpenChat();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
            onClick={handleClose}
          />
          
          {/* Popup */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[90%] max-w-md"
          >
            <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-2xl border border-white/10 shadow-2xl overflow-hidden">
              {/* Header */}
              <div className="relative bg-gradient-to-r from-amber-500 to-yellow-500 p-6 pb-12">
                <button
                  onClick={handleClose}
                  className="absolute top-4 right-4 text-slate-900/50 hover:text-slate-900 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
                
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center">
                    <Bot className="w-7 h-7 text-slate-900" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-slate-900">EduLink AI</h3>
                    <p className="text-slate-800 text-sm">Your Personal Assistant</p>
                  </div>
                </div>
              </div>
              
              {/* Content */}
              <div className="p-6 -mt-6">
                <div className="bg-slate-800/50 rounded-xl p-4 border border-white/10">
                  <div className="flex items-start gap-3 mb-4">
                    <motion.div
                      animate={{ rotate: [0, 10, -10, 0] }}
                      transition={{ duration: 2, repeat: Infinity }}
                    >
                      <Sparkles className="w-5 h-5 text-amber-400 mt-1" />
                    </motion.div>
                    <p className="text-white text-sm leading-relaxed">
                      Hi <span className="text-amber-400 font-semibold">{userName}</span>! Welcome to EduLink. 
                      I am your personal AI Assistant to help you with your studies and doubts efficiently. 
                      Let me know if you need anything!
                    </p>
                  </div>
                  
                  <p className="text-slate-400 text-xs ml-8">
                    Ask me questions, doubts, or anything related to your studies. I'm here 24/7!
                  </p>
                </div>
                
                <div className="flex gap-3 mt-6">
                  <Button
                    variant="outline"
                    onClick={handleClose}
                    className="flex-1 border-slate-700 text-slate-300 hover:bg-slate-800"
                  >
                    Maybe Later
                  </Button>
                  <Button
                    onClick={handleOpenChat}
                    className="flex-1 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-900"
                  >
                    <Bot className="w-4 h-4 mr-2" />
                    Chat Now
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
