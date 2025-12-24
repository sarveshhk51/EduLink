import React, { useEffect, useState } from 'react';
import { CheckCircle2, Sparkles, PartyPopper, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface SuccessPopupProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  message: string;
  type?: 'doubt' | 'answer';
}

const Confetti: React.FC<{ delay: number; color: string }> = ({ delay, color }) => {
  const randomX = Math.random() * 100;
  const randomDuration = 2 + Math.random() * 2;
  
  return (
    <div
      className="absolute w-3 h-3 rounded-full animate-confetti"
      style={{
        left: `${randomX}%`,
        backgroundColor: color,
        animationDelay: `${delay}s`,
        animationDuration: `${randomDuration}s`,
      }}
    />
  );
};

export const SuccessPopup: React.FC<SuccessPopupProps> = ({
  isOpen,
  onClose,
  title,
  message,
  type = 'doubt',
}) => {
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setShowConfetti(true);
      const timer = setTimeout(() => setShowConfetti(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const confettiColors = ['#818cf8', '#f472b6', '#34d399', '#fbbf24', '#60a5fa', '#a78bfa'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-foreground/40 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />
      
      {/* Confetti Container */}
      {showConfetti && (
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {[...Array(50)].map((_, i) => (
            <Confetti 
              key={i} 
              delay={Math.random() * 0.5} 
              color={confettiColors[i % confettiColors.length]} 
            />
          ))}
        </div>
      )}
      
      {/* Modal */}
      <div className="relative z-10 w-full max-w-md mx-4 animate-bounce-in">
        <div className="bg-card rounded-3xl shadow-2xl overflow-hidden">
          {/* Header with gradient */}
          <div className="gradient-success p-8 text-center relative overflow-hidden">
            {/* Background sparkles */}
            <div className="absolute inset-0 opacity-30">
              <Sparkles className="absolute top-4 left-8 w-6 h-6 text-success-foreground animate-pulse" />
              <Sparkles className="absolute top-12 right-12 w-4 h-4 text-success-foreground animate-pulse" style={{ animationDelay: '0.2s' }} />
              <Sparkles className="absolute bottom-8 left-16 w-5 h-5 text-success-foreground animate-pulse" style={{ animationDelay: '0.4s' }} />
              <PartyPopper className="absolute top-6 right-6 w-8 h-8 text-success-foreground animate-float" />
            </div>
            
            {/* Check icon */}
            <div className="relative inline-flex items-center justify-center w-24 h-24 rounded-full bg-success-foreground/20 mb-4 animate-success-burst">
              <CheckCircle2 className="w-16 h-16 text-success-foreground" strokeWidth={2.5} />
            </div>
            
            <h2 className="text-2xl font-bold text-success-foreground mb-1">{title}</h2>
          </div>
          
          {/* Body */}
          <div className="p-6 text-center">
            <p className="text-muted-foreground text-lg mb-6">{message}</p>
            
            <div className="flex gap-3 justify-center">
              <Button
                onClick={onClose}
                className="gradient-primary text-primary-foreground px-8 py-3 rounded-xl font-semibold hover:opacity-90 transition-all duration-300 shadow-glow"
              >
                Continue
              </Button>
            </div>
          </div>
        </div>
        
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute -top-3 -right-3 w-10 h-10 rounded-full bg-card shadow-lg flex items-center justify-center hover:bg-muted transition-colors"
        >
          <X className="w-5 h-5 text-muted-foreground" />
        </button>
      </div>
    </div>
  );
};
