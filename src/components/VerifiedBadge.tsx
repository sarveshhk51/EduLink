import { BadgeCheck } from "lucide-react";
import { motion } from "framer-motion";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface VerifiedBadgeProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  showTooltip?: boolean;
}

export const VerifiedBadge = ({ 
  className = "", 
  size = "sm",
  showTooltip = true 
}: VerifiedBadgeProps) => {
  const sizeClasses = {
    sm: "w-4 h-4",
    md: "w-5 h-5",
    lg: "w-6 h-6"
  };

  const badge = (
    <motion.div
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ type: "spring", stiffness: 500, damping: 25 }}
      className={`inline-flex ${className}`}
    >
      <BadgeCheck className={`${sizeClasses[size]} text-green-400 flex-shrink-0`} />
    </motion.div>
  );

  if (!showTooltip) {
    return badge;
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          {badge}
        </TooltipTrigger>
        <TooltipContent className="bg-slate-800 border-slate-700">
          <p className="text-sm text-white">Verified Student</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};
