import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Target } from "lucide-react";
import { AnimatedCounter } from "./AnimatedCounter";

interface ConsistencyDonutProps {
  consistency: number;
  goalMetDays: number;
  totalDays: number;
}

export const ConsistencyDonut = ({ consistency, goalMetDays, totalDays }: ConsistencyDonutProps) => {
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (consistency / 100) * circumference;

  const segments = [
    { label: "Work", pct: 0, color: "#8b5cf6" },
    { label: "Study", pct: 0, color: "#22c55e" },
    { label: "Other", pct: 0, color: "#f59e0b" },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.15 }}
      whileHover={{ scale: 1.02, transition: { duration: 0.2 } }}
      className="relative bg-slate-900/60 backdrop-blur-sm rounded-2xl p-6 border border-white/10 group overflow-hidden"
    >
      <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-15 transition-opacity duration-300 blur-xl bg-gradient-to-r from-cyan-500 to-purple-500" />

      <div className="relative">
        <div className="flex items-center gap-3 mb-4">
          <Target className="w-5 h-5 text-cyan-400" />
          <h3 className="text-lg font-semibold text-white">Consistency</h3>
          <span className="text-xs px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400 font-medium">
            <AnimatedCounter value={consistency} suffix="%" />
          </span>
        </div>

        <div className="flex items-center justify-center">
          <div className="relative">
            <svg width="180" height="180" viewBox="0 0 180 180">
              {/* Background circle */}
              <circle
                cx="90"
                cy="90"
                r={radius}
                fill="none"
                stroke="rgba(100,116,139,0.2)"
                strokeWidth="12"
              />
              {/* Animated progress */}
              <motion.circle
                cx="90"
                cy="90"
                r={radius}
                fill="none"
                stroke="url(#consistencyGradient)"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset }}
                transition={{ duration: 1.2, ease: "easeOut" }}
                transform="rotate(-90 90 90)"
              />
              <defs>
                <linearGradient id="consistencyGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#06b6d4" />
                  <stop offset="100%" stopColor="#8b5cf6" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-bold text-white">
                <AnimatedCounter value={consistency} suffix="%" />
              </span>
              <span className="text-xs text-slate-400">Timps: Goal</span>
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center gap-4 mt-3">
          {segments.map((seg) => (
            <div key={seg.label} className="flex items-center gap-1.5 text-xs">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: seg.color }} />
              <span className="text-slate-400">{seg.label}</span>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-center gap-4 mt-1">
          {segments.map((seg) => (
            <span key={seg.label} className="text-xs text-slate-500">
              <span style={{ color: seg.color }}>●</span> {seg.pct}%
            </span>
          ))}
        </div>

        {/* Goal met */}
        <div className="mt-3 flex items-center justify-between text-xs">
          <span className="text-slate-400 flex items-center gap-1">
            <Target className="w-3 h-3 text-red-400" />
            Goal met: {goalMetDays} days
          </span>
          <span className="text-slate-400">{totalDays > 0 ? Math.round((goalMetDays / totalDays) * 100) : 0}%</span>
        </div>
      </div>
    </motion.div>
  );
};
