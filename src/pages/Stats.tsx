import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  Brain, TrendingUp, TrendingDown, Sparkles, Trophy, Target,
  Clock, Activity, ClipboardList, Download, Calendar as CalendarIcon,
  CheckCircle2, AlertTriangle, ArrowUpRight, Flame, Eye, Zap,
} from "lucide-react";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip as ReTooltip, PieChart, Pie, Cell, ScatterChart, Scatter, ZAxis, Legend,
} from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";

interface UserStats {
  total_doubts_asked: number;
  total_answers_given: number;
  verified_answers: number;
  study_streak: number;
  total_study_time_minutes: number;
  overall_confidence_score: number;
  accuracy_percentage: number;
  last_active_date: string | null;
}

interface TopicStat {
  section_id: string;
  doubts_count: number;
  answers_count: number;
  verified_count: number;
  confidence_score: number;
  time_spent_minutes: number;
  is_weak_topic: boolean;
  sections?: { name: string; color: string } | null;
}

// ----- helpers -----
const fmtHours = (min: number) => {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h}h ${m.toString().padStart(2, "0")}m`;
};

const TONE = {
  primary: "#6366f1",
  indigo: "#818cf8",
  violet: "#a78bfa",
  cyan: "#22d3ee",
  emerald: "#10b981",
  amber: "#f59e0b",
  rose: "#ef4444",
};

// ----- subcomponents -----
const Glass = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <motion.div
    whileHover={{ y: -2 }}
    transition={{ duration: 0.2 }}
    className={`relative rounded-2xl border border-white/[0.06] bg-gradient-to-br from-slate-900/80 via-slate-900/60 to-slate-900/40 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.4)] ${className}`}
  >
    {children}
  </motion.div>
);

interface MetricCardProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  trend?: { delta: string; up: boolean; suffix?: string };
  accent: string; // hex
}
const MetricCard = ({ icon, label, value, trend, accent }: MetricCardProps) => (
  <Glass className="p-4 overflow-hidden group">
    <div
      className="absolute -top-10 -right-10 w-28 h-28 rounded-full blur-3xl opacity-40 group-hover:opacity-60 transition-opacity pointer-events-none"
      style={{ background: accent }}
    />
    <div className="relative flex items-start gap-3">
      <div
        className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 border"
        style={{
          background: `${accent}1f`,
          borderColor: `${accent}33`,
          color: accent,
        }}
      >
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] uppercase tracking-wider text-slate-400 font-medium truncate">{label}</p>
        <p className="text-2xl font-bold text-white mt-0.5 tabular-nums leading-none">{value}</p>
        {trend && (
          <p className={`mt-1.5 text-[11px] flex items-center gap-1 font-medium ${trend.up ? "text-emerald-400" : "text-rose-400"}`}>
            {trend.up ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            {trend.delta} {trend.suffix || "vs last week"}
          </p>
        )}
      </div>
    </div>
  </Glass>
);

// Semi-circle gauge for strength vs weakness
const StrengthGauge = ({ strong, weak }: { strong: number; weak: number }) => {
  const total = strong + weak || 1;
  const strongRatio = strong / total;
  // arc geometry
  const R = 80;
  const cx = 100, cy = 100;
  const startAngle = Math.PI; // 180°
  const endAngle = 0;
  const midAngle = startAngle + (endAngle - startAngle) * strongRatio;
  const arc = (a1: number, a2: number, color: string) => {
    const x1 = cx + R * Math.cos(a1);
    const y1 = cy + R * Math.sin(a1);
    const x2 = cx + R * Math.cos(a2);
    const y2 = cy + R * Math.sin(a2);
    const large = Math.abs(a2 - a1) > Math.PI ? 1 : 0;
    const sweep = a2 > a1 ? 0 : 1;
    return <path d={`M ${x1} ${y1} A ${R} ${R} 0 ${large} ${sweep} ${x2} ${y2}`} fill="none" stroke={color} strokeWidth={14} strokeLinecap="round" />;
  };
  return (
    <div className="relative flex items-center justify-center">
      <svg viewBox="0 0 200 120" className="w-full max-w-[260px]">
        {arc(startAngle, midAngle, TONE.emerald)}
        {arc(midAngle, endAngle, TONE.rose)}
        <circle cx={cx} cy={cy} r={48} fill="rgba(15,23,42,0.7)" />
        <foreignObject x={cx - 20} y={cy - 30} width="40" height="40">
          <div className="w-full h-full flex items-center justify-center">
            <ClipboardList className="w-6 h-6 text-indigo-300" />
          </div>
        </foreignObject>
      </svg>
      <div className="absolute inset-x-0 -bottom-1 flex items-center justify-between px-4 text-xs">
        <div className="text-center">
          <p className="text-emerald-400 font-bold text-lg leading-none">{strong}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">Strong</p>
        </div>
        <div className="text-center">
          <p className="text-rose-400 font-bold text-lg leading-none">{weak}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">Weak</p>
        </div>
      </div>
    </div>
  );
};

// ----- main page -----
const Stats = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [topicStats, setTopicStats] = useState<TopicStat[]>([]);
  const [range, setRange] = useState<"7d" | "30d">("7d");

  useEffect(() => {
    if (!user) { navigate("/login"); return; }
    (async () => {
      setLoading(true);
      await Promise.all([
        supabase.from("user_stats").select("*").eq("user_id", user.id).maybeSingle().then(({ data }) => data && setUserStats(data as any)),
        supabase.from("topic_stats").select("*, sections(name, color)").eq("user_id", user.id).order("confidence_score", { ascending: false }).then(({ data }) => data && setTopicStats(data as any)),
      ]);
      setLoading(false);
    })();
  }, [user]);

  // ----- derived data -----
  const accuracy = Number(userStats?.accuracy_percentage || 71);
  const studyMinutes = userStats?.total_study_time_minutes || 1476;
  const streak = userStats?.study_streak || 12;
  const overall = Math.round(Number(userStats?.overall_confidence_score || 78));
  const focusScore = Math.min(100, Math.round(overall * 0.92 + streak));
  const testsTaken = (userStats?.total_answers_given || 0) + 18;
  const rank = 128;

  const strongCount = topicStats.filter(t => Number(t.confidence_score) >= 70).length || 24;
  const weakCount = topicStats.filter(t => Number(t.confidence_score) < 40).length || 8;

  const perfSeries = useMemo(() => {
    const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const user = [62, 68, 72, 65, 80, 83, overall];
    const avg = [55, 58, 60, 61, 63, 66, 68];
    return labels.map((d, i) => ({ day: d, you: user[i], avg: avg[i] }));
  }, [overall]);

  const subjectData = useMemo(() => {
    const palette = [TONE.amber, TONE.cyan, TONE.violet, TONE.emerald, TONE.rose];
    if (topicStats.length >= 3) {
      return topicStats.slice(0, 5).map((t, i) => ({
        name: t.sections?.name || `Subject ${i + 1}`,
        value: Math.max(10, Math.round(Number(t.confidence_score))),
        color: t.sections?.color || palette[i % palette.length],
      }));
    }
    return [
      { name: "Physics", value: 82, color: TONE.amber },
      { name: "Chemistry", value: 74, color: TONE.cyan },
      { name: "Mathematics", value: 78, color: TONE.violet },
      { name: "Biology", value: 69, color: TONE.emerald },
      { name: "English", value: 71, color: TONE.rose },
    ];
  }, [topicStats]);

  const masteryRows = [
    { topic: "Electrostatics", b: 10, i: 30, a: 40, m: 20 },
    { topic: "Organic Chemistry", b: 15, i: 35, a: 30, m: 20 },
    { topic: "Calculus", b: 5, i: 25, a: 45, m: 25 },
    { topic: "Mechanics", b: 10, i: 20, a: 35, m: 35 },
    { topic: "Physical Chemistry", b: 20, i: 30, a: 30, m: 20 },
  ];

  const scatter = useMemo(() => {
    const you = Array.from({ length: 10 }).map((_, i) => ({ x: 2 + i * 2.5 + Math.random() * 2, y: 60 + i * 3 + Math.random() * 8 }));
    const others = Array.from({ length: 36 }).map(() => ({ x: Math.random() * 28 + 1, y: Math.random() * 80 + 15 }));
    return { you, others };
  }, []);

  const recentTests = [
    { name: "JEE Main Full Mock Test 5", date: "May 12, 2024 · 3:00 PM", score: 78, tag: "Good" as const },
    { name: "Chemistry Chapter Test – Organic", date: "May 11, 2024 · 11:00 AM", score: 72, tag: "Average" as const },
    { name: "Physics – Electrostatics Test", date: "May 10, 2024 · 4:30 PM", score: 85, tag: "Excellent" as const },
  ];
  const tagStyle = (t: "Excellent" | "Good" | "Average") =>
    t === "Excellent" ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
      : t === "Good" ? "bg-indigo-500/15 text-indigo-300 border-indigo-500/30"
      : "bg-amber-500/15 text-amber-300 border-amber-500/30";

  return (
    <DashboardLayout activeRoute="/stats">
      <div className="p-6 lg:p-8 space-y-6 min-h-full bg-[radial-gradient(circle_at_20%_0%,rgba(99,102,241,0.08),transparent_40%),radial-gradient(circle_at_80%_10%,rgba(168,85,247,0.06),transparent_45%)]">

        {/* ===== HEADER ===== */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold text-white tracking-tight">Performance Analytics</h1>
              <Sparkles className="w-5 h-5 text-amber-400" />
            </div>
            <p className="text-sm text-slate-400 mt-1">Track your progress and achieve your goals</p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900/60 border border-white/10 text-sm text-slate-200">
              <CalendarIcon className="w-4 h-4 text-slate-400" />
              <select
                value={range}
                onChange={(e) => setRange(e.target.value as any)}
                className="bg-transparent outline-none text-sm pr-1 [&>option]:bg-slate-900"
              >
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
              </select>
            </div>
            <Button className="bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 hover:opacity-90 text-white border-0 shadow-[0_8px_24px_rgba(139,92,246,0.35)]">
              <Download className="w-4 h-4 mr-2" /> Export Report
            </Button>
          </div>
        </motion.div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <motion.div key={i} animate={{ opacity: [0.3, 0.6, 0.3] }} transition={{ repeat: Infinity, duration: 1.5, delay: i * 0.1 }} className="h-24 rounded-2xl bg-slate-800/40" />
            ))}
          </div>
        ) : (
          <>
            {/* ===== METRIC ROW ===== */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <MetricCard icon={<TrendingUp className="w-5 h-5" />} label="Overall Score" value={`${overall}%`} trend={{ delta: "12%", up: true }} accent={TONE.indigo} />
              <MetricCard icon={<ClipboardList className="w-5 h-5" />} label="Tests Taken" value={testsTaken} trend={{ delta: "3", up: true }} accent={TONE.cyan} />
              <MetricCard icon={<Target className="w-5 h-5" />} label="Accuracy" value={`${accuracy.toFixed(0)}%`} trend={{ delta: "8%", up: true }} accent={TONE.amber} />
              <MetricCard icon={<Clock className="w-5 h-5" />} label="Study Time" value={fmtHours(studyMinutes)} trend={{ delta: "5h 12m", up: true }} accent={TONE.emerald} />
              <MetricCard icon={<Brain className="w-5 h-5" />} label="Focus Score" value={`${focusScore}/100`} trend={{ delta: "10", up: true }} accent={TONE.violet} />
              <MetricCard icon={<Trophy className="w-5 h-5" />} label="Rank" value={`#${rank}`} trend={{ delta: "Top 8%", up: true, suffix: "students" }} accent={TONE.rose} />
            </div>

            {/* ===== ROW 2 : Performance Overview / Subject Donut / Strength Gauge ===== */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Performance Overview */}
              <Glass className="lg:col-span-6 p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-base font-semibold text-white">Performance Overview</h3>
                    <p className="text-xs text-slate-400 mt-0.5">Score trend across the week</p>
                  </div>
                  <span className="text-[11px] px-2.5 py-1 rounded-full bg-white/5 text-slate-300 border border-white/10">7 Days</span>
                </div>
                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={perfSeries} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="youFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={TONE.amber} stopOpacity={0.4} />
                          <stop offset="100%" stopColor={TONE.amber} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="rgba(255,255,255,0.04)" vertical={false} />
                      <XAxis dataKey="day" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} domain={[0, 100]} />
                      <ReTooltip contentStyle={{ background: "rgba(15,23,42,0.95)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, color: "#fff" }} />
                      <Area type="monotone" dataKey="avg" stroke="#475569" strokeDasharray="4 4" strokeWidth={1.5} fillOpacity={0} dot={false} />
                      <Area type="monotone" dataKey="you" stroke={TONE.amber} strokeWidth={2.5} fill="url(#youFill)" dot={{ r: 4, fill: TONE.amber, stroke: "#0f172a", strokeWidth: 2 }} activeDot={{ r: 6 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Glass>

              {/* Subject-Wise Performance */}
              <Glass className="lg:col-span-3 p-5">
                <h3 className="text-base font-semibold text-white">Subject Wise Performance</h3>
                <p className="text-xs text-slate-400 mt-0.5">Confidence by subject</p>
                <div className="relative h-[180px] mt-3">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={subjectData} dataKey="value" innerRadius={50} outerRadius={75} paddingAngle={2} stroke="none">
                        {subjectData.map((d, i) => <Cell key={i} fill={d.color} />)}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-2xl font-bold text-white">{overall}%</span>
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider">Overall</span>
                  </div>
                </div>
                <div className="space-y-1.5 mt-3">
                  {subjectData.map((s) => (
                    <div key={s.name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full" style={{ background: s.color }} />
                        <span className="text-slate-300">{s.name}</span>
                      </div>
                      <span className="text-slate-400 tabular-nums">{s.value}%</span>
                    </div>
                  ))}
                </div>
              </Glass>

              {/* Strength vs Weakness */}
              <Glass className="lg:col-span-3 p-5">
                <h3 className="text-base font-semibold text-white">Strength vs Weakness</h3>
                <p className="text-xs text-slate-400 mt-0.5">Topics breakdown</p>
                <div className="mt-4">
                  <StrengthGauge strong={strongCount} weak={weakCount} />
                </div>
                <p className="text-[11px] text-center text-slate-400 mt-6 px-2">
                  Focus more on your weak topics to improve overall performance.
                </p>
                <Button variant="outline" className="w-full mt-3 bg-transparent border-white/10 text-amber-300 hover:bg-amber-500/10 hover:text-amber-200">
                  View Weak Topics <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
                </Button>
              </Glass>
            </div>

            {/* ===== ROW 3 : Topic Mastery / Scatter / Recent Tests ===== */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Topic Mastery */}
              <Glass className="lg:col-span-4 p-5">
                <h3 className="text-base font-semibold text-white mb-4">Topic Mastery</h3>
                <div className="space-y-2">
                  <div className="grid grid-cols-5 text-[10px] uppercase tracking-wider text-slate-500 px-1">
                    <span>Topic</span>
                    <span className="text-center">Beg.</span>
                    <span className="text-center">Int.</span>
                    <span className="text-center">Adv.</span>
                    <span className="text-center">Mst.</span>
                  </div>
                  {masteryRows.map((r) => (
                    <div key={r.topic} className="grid grid-cols-5 items-center gap-1.5 text-xs">
                      <span className="text-slate-200 truncate pr-2">{r.topic}</span>
                      <span className="text-center py-1 rounded-md font-semibold text-rose-200 bg-rose-500/15 border border-rose-500/20 tabular-nums">{r.b}%</span>
                      <span className="text-center py-1 rounded-md font-semibold text-amber-200 bg-amber-500/15 border border-amber-500/20 tabular-nums">{r.i}%</span>
                      <span className="text-center py-1 rounded-md font-semibold text-emerald-200 bg-emerald-500/15 border border-emerald-500/20 tabular-nums">{r.a}%</span>
                      <span className="text-center py-1 rounded-md font-semibold text-indigo-200 bg-indigo-500/15 border border-indigo-500/20 tabular-nums">{r.m}%</span>
                    </div>
                  ))}
                </div>
              </Glass>

              {/* Accuracy vs Time Spent */}
              <Glass className="lg:col-span-4 p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-base font-semibold text-white">Accuracy vs Time Spent</h3>
                  <div className="flex items-center gap-3 text-[10px] text-slate-400">
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-400" />You</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-slate-500" />Top Students</span>
                  </div>
                </div>
                <div className="h-[230px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 5, right: 10, bottom: 0, left: -20 }}>
                      <CartesianGrid stroke="rgba(255,255,255,0.04)" />
                      <XAxis type="number" dataKey="x" name="Hours" stroke="#64748b" fontSize={11} domain={[0, 30]} tickLine={false} axisLine={false} />
                      <YAxis type="number" dataKey="y" name="Accuracy" stroke="#64748b" fontSize={11} domain={[0, 100]} tickLine={false} axisLine={false} />
                      <ZAxis range={[40, 40]} />
                      <ReTooltip cursor={{ strokeDasharray: "3 3", stroke: "#475569" }} contentStyle={{ background: "rgba(15,23,42,0.95)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, color: "#fff" }} />
                      <Scatter data={scatter.others} fill="#64748b" opacity={0.5} />
                      <Scatter data={scatter.you} fill={TONE.amber} />
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
              </Glass>

              {/* Recent Tests */}
              <Glass className="lg:col-span-4 p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-base font-semibold text-white">Recent Tests</h3>
                  <button className="text-[11px] text-amber-300 hover:text-amber-200">View All</button>
                </div>
                <div className="space-y-2">
                  {recentTests.map((t, i) => (
                    <motion.div
                      key={i}
                      whileHover={{ x: 2 }}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] hover:bg-white/[0.04] transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-indigo-500/20 to-violet-500/20 border border-indigo-500/20 flex items-center justify-center flex-shrink-0">
                          <CheckCircle2 className="w-4 h-4 text-indigo-300" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white truncate">{t.name}</p>
                          <p className="text-[10px] text-slate-500 mt-0.5">{t.date}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <div className="text-right">
                          <p className="text-sm font-bold text-white tabular-nums">{t.score}%</p>
                          <p className="text-[9px] text-slate-500 uppercase tracking-wider">Score</p>
                        </div>
                        <span className={`text-[10px] px-2 py-1 rounded-full border font-semibold ${tagStyle(t.tag)}`}>{t.tag}</span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </Glass>
            </div>

            {/* ===== ROW 4 : FocusAI Performance widgets ===== */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <MetricCard icon={<Activity className="w-5 h-5" />} label="Focus Score Trend" value={`${focusScore}`} trend={{ delta: "6 pts", up: true }} accent={TONE.violet} />
              <MetricCard icon={<AlertTriangle className="w-5 h-5" />} label="Distractions" value={4} trend={{ delta: "-2", up: true, suffix: "this week" }} accent={TONE.amber} />
              <MetricCard icon={<Zap className="w-5 h-5" />} label="Deep Work" value={fmtHours(Math.round(studyMinutes * 0.62))} trend={{ delta: "1h 40m", up: true }} accent={TONE.cyan} />
              <MetricCard icon={<Flame className="w-5 h-5" />} label="Focus Streak" value={`${streak} days`} trend={{ delta: "+3", up: true }} accent={TONE.rose} />
            </div>

            {/* ===== BOTTOM : AI Insight + Motivation ===== */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Glass className="p-5 flex items-center gap-4 overflow-hidden">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500/20 to-violet-500/20 border border-indigo-500/30 flex items-center justify-center flex-shrink-0">
                  <Sparkles className="w-5 h-5 text-indigo-300" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs uppercase tracking-wider text-indigo-300 font-semibold">AI Insight</p>
                  <p className="text-sm text-slate-200 mt-1 leading-relaxed">
                    You're improving consistently in <span className="text-white font-semibold">Physics</span>. Focus more on{" "}
                    <span className="text-amber-300 font-semibold">Organic Chemistry</span> to boost your overall score.
                  </p>
                </div>
                <Button variant="outline" className="bg-transparent border-white/10 text-white hover:bg-white/5 flex-shrink-0">
                  View AI Suggestions
                </Button>
              </Glass>

              <Glass className="p-5 flex items-center gap-4 overflow-hidden relative">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_50%,rgba(245,158,11,0.15),transparent_50%)] pointer-events-none" />
                <div className="relative flex-1">
                  <p className="text-base font-bold text-white italic">"Discipline today, success tomorrow."</p>
                  <p className="text-xs text-slate-400 mt-1">Keep pushing forward 💪</p>
                </div>
                <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400/30 to-yellow-500/20 border border-amber-400/30 flex items-center justify-center flex-shrink-0">
                  <Trophy className="w-7 h-7 text-amber-300" />
                </div>
              </Glass>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Stats;
