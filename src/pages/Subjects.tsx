import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  BookOpen,
  Plus,
  Play,
  Square,
  Clock,
  Target,
  Trash2,
  CalendarDays,
  Flame,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { daysUntil } from "@/lib/timeFormat";

interface Subject {
  id: string;
  name: string;
  color_tag: string;
  daily_target_minutes: number;
  total_time_minutes: number;
  exam_date?: string | null;
  exam_name?: string | null;
  priority?: number | null;
}

const COLORS = ["#ef4444", "#f59e0b", "#22c55e", "#3b82f6", "#8b5cf6", "#ec4899", "#06b6d4", "#f97316"];

const Subjects = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState(COLORS[0]);
  const [newTarget, setNewTarget] = useState(30);
  const [newExamDate, setNewExamDate] = useState("");
  const [newExamName, setNewExamName] = useState("");
  const [newPriority, setNewPriority] = useState(3);
  const [activeTimer, setActiveTimer] = useState<string | null>(null);
  const [timerSeconds, setTimerSeconds] = useState(0);

  useEffect(() => {
    if (!user) { navigate("/login"); return; }
    fetchSubjects();
  }, [user]);

  // Timer tick
  useEffect(() => {
    if (!activeTimer) return;
    const interval = setInterval(() => setTimerSeconds((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, [activeTimer]);

  const fetchSubjects = async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from("subjects")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true });
    if (data) setSubjects(data as any);
    setLoading(false);
  };

  const addSubject = async () => {
    if (!user || !newName.trim()) return;
    const { error } = await supabase.from("subjects").insert({
      user_id: user.id,
      name: newName.trim(),
      color_tag: newColor,
      daily_target_minutes: newTarget,
      exam_date: newExamDate || null,
      exam_name: newExamName.trim() || null,
      priority: newPriority,
    } as any);
    if (!error) {
      toast({ title: "Subject added!" });
      setNewName("");
      setNewExamDate("");
      setNewExamName("");
      setNewPriority(3);
      setShowAdd(false);
      fetchSubjects();
    }
  };

  const updatePriority = async (id: string, priority: number) => {
    await supabase.from("subjects").update({ priority } as any).eq("id", id);
    setSubjects(s => s.map(x => x.id === id ? { ...x, priority } : x));
  };

  const deleteSubject = async (id: string) => {
    await supabase.from("subjects").delete().eq("id", id);
    setSubjects((s) => s.filter((x) => x.id !== id));
  };

  const startTimer = (subjectId: string) => {
    setActiveTimer(subjectId);
    setTimerSeconds(0);
  };

  const stopTimer = async () => {
    if (!activeTimer || !user) return;
    const minutes = Math.max(1, Math.floor(timerSeconds / 60));

    // Save study session
    await supabase.from("study_sessions").insert({
      user_id: user.id,
      subject_id: activeTimer,
      duration_minutes: minutes,
      started_at: new Date(Date.now() - timerSeconds * 1000).toISOString(),
      ended_at: new Date().toISOString(),
    });

    // Update subject total
    const subject = subjects.find((s) => s.id === activeTimer);
    if (subject) {
      await supabase
        .from("subjects")
        .update({ total_time_minutes: subject.total_time_minutes + minutes })
        .eq("id", activeTimer);
    }

    // Update streak
    await supabase.rpc("update_user_streak" as any, { p_user_id: user.id });

    toast({ title: `Session saved: ${minutes} min` });
    setActiveTimer(null);
    setTimerSeconds(0);
    fetchSubjects();
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  return (
    <DashboardLayout activeRoute="/subjects">
      <div className="p-6 space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
              <BookOpen className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Subjects</h1>
              <p className="text-slate-400 text-sm">Track your study time per subject</p>
            </div>
          </div>
          <Button
            onClick={() => setShowAdd(!showAdd)}
            className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white border-0"
          >
            <Plus className="w-4 h-4 mr-1" /> Add Subject
          </Button>
        </motion.div>

        {/* Add Subject Form */}
        <AnimatePresence>
          {showAdd && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-slate-900/60 rounded-2xl p-5 border border-white/10 overflow-hidden"
            >
              <div className="space-y-4">
                <Input
                  placeholder="Subject name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="bg-slate-800 border-slate-700 text-white"
                />
                <div>
                  <label className="text-slate-400 text-sm mb-2 block">Color</label>
                  <div className="flex gap-2">
                    {COLORS.map((c) => (
                      <button
                        key={c}
                        onClick={() => setNewColor(c)}
                        className={`w-8 h-8 rounded-full transition-transform ${newColor === c ? "scale-125 ring-2 ring-white" : "hover:scale-110"}`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-slate-400 text-sm mb-2 block">
                    Daily Target: {newTarget} min
                  </label>
                  <input
                    type="range"
                    min={10}
                    max={180}
                    step={10}
                    value={newTarget}
                    onChange={(e) => setNewTarget(Number(e.target.value))}
                    className="w-full accent-indigo-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 text-sm mb-2 block flex items-center gap-1">
                      <CalendarDays className="w-3 h-3" /> Exam Date
                    </label>
                    <Input
                      type="date"
                      value={newExamDate}
                      onChange={(e) => setNewExamDate(e.target.value)}
                      className="bg-slate-800 border-slate-700 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 text-sm mb-2 block">Exam Name (optional)</label>
                    <Input
                      placeholder="Midterm, Final…"
                      value={newExamName}
                      onChange={(e) => setNewExamName(e.target.value)}
                      className="bg-slate-800 border-slate-700 text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-slate-400 text-sm mb-2 block">
                    Priority: {newPriority} {newPriority >= 4 ? "🔥" : ""}
                  </label>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    step={1}
                    value={newPriority}
                    onChange={(e) => setNewPriority(Number(e.target.value))}
                    className="w-full accent-amber-500"
                  />
                </div>
                <Button onClick={addSubject} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white">
                  Add Subject
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Subjects List */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 rounded-2xl bg-slate-800/50 animate-pulse" />
            ))}
          </div>
        ) : subjects.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-20"
          >
            <BookOpen className="w-16 h-16 text-slate-600 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-white mb-2">No subjects yet</h2>
            <p className="text-slate-400">Add your first subject to start tracking study time</p>
          </motion.div>
        ) : (
          <div className="space-y-3">
            {subjects.map((subject, idx) => {
              const isActive = activeTimer === subject.id;
              const dailyProgress = Math.min(100, (subject.total_time_minutes / subject.daily_target_minutes) * 100);

              return (
                <motion.div
                  key={subject.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  whileHover={{ scale: 1.01 }}
                  className={`bg-slate-900/60 rounded-2xl p-5 border transition-all ${
                    isActive ? "border-green-500/50 shadow-lg shadow-green-500/10" : "border-white/10"
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-4 h-4 rounded-full"
                        style={{ backgroundColor: subject.color_tag }}
                      />
                      <h3 className="text-white font-semibold">{subject.name}</h3>
                    </div>
                    <div className="flex items-center gap-2">
                      {isActive ? (
                        <>
                          <motion.span
                            animate={{ opacity: [1, 0.5, 1] }}
                            transition={{ repeat: Infinity, duration: 1 }}
                            className="text-green-400 font-mono font-bold text-lg"
                          >
                            {formatTime(timerSeconds)}
                          </motion.span>
                          <Button
                            size="sm"
                            onClick={stopTimer}
                            className="bg-red-500/20 text-red-400 hover:bg-red-500/30 border-0"
                          >
                            <Square className="w-4 h-4" />
                          </Button>
                        </>
                      ) : (
                        <Button
                          size="sm"
                          onClick={() => startTimer(subject.id)}
                          disabled={!!activeTimer}
                          className="bg-green-500/20 text-green-400 hover:bg-green-500/30 border-0"
                        >
                          <Play className="w-4 h-4 mr-1" /> Study
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => deleteSubject(subject.id)}
                        className="text-slate-500 hover:text-red-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs text-slate-400 mb-2 flex-wrap">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {Math.floor(subject.total_time_minutes / 60)}h {subject.total_time_minutes % 60}m total
                    </span>
                    <span className="flex items-center gap-1">
                      <Target className="w-3 h-3" />
                      {subject.daily_target_minutes}m daily goal
                    </span>
                    {(() => {
                      const d = daysUntil(subject.exam_date);
                      if (d === null) return null;
                      const urgent = d <= 7;
                      const past = d < 0;
                      return (
                        <span className={`flex items-center gap-1 px-2 py-0.5 rounded-full font-medium ${
                          past ? "bg-slate-700/40 text-slate-500"
                            : urgent ? "bg-red-500/20 text-red-400"
                            : d <= 30 ? "bg-amber-500/20 text-amber-400"
                            : "bg-violet-500/20 text-violet-300"
                        }`}>
                          <CalendarDays className="w-3 h-3" />
                          {subject.exam_name || "Exam"}: {past ? "past" : d === 0 ? "today" : `${d}d`}
                        </span>
                      );
                    })()}
                    <span className="flex items-center gap-1">
                      <Flame className="w-3 h-3 text-amber-400" />
                      <select
                        value={subject.priority ?? 3}
                        onChange={(e) => updatePriority(subject.id, Number(e.target.value))}
                        className="bg-transparent text-slate-300 text-xs outline-none cursor-pointer hover:text-white"
                      >
                        {[1, 2, 3, 4, 5].map(p => <option key={p} value={p} className="bg-slate-800">P{p}</option>)}
                      </select>
                    </span>
                  </div>

                  <Progress value={dailyProgress} className="h-1.5 bg-slate-800" />
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Subjects;
