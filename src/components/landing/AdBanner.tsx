import { motion } from "framer-motion";
import { X } from "lucide-react";
import { useState } from "react";

export function AdBanner() {
  const [isVisible, setIsVisible] = useState(true);

  if (!isVisible) return null;

  return (
    <motion.div
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 100, opacity: 0 }}
      className="fixed bottom-0 left-0 right-0 z-40 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border-t border-white/10"
    >
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="text-xs text-slate-500 uppercase tracking-wider">Ad</span>
          <div className="h-4 w-px bg-white/10" />
          <p className="text-slate-300 text-sm">
            <span className="text-amber-400 font-semibold">Campus Canteen</span> - 20% off on all beverages this week!
          </p>
        </div>
        <button
          onClick={() => setIsVisible(false)}
          className="p-1 text-slate-500 hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
}
