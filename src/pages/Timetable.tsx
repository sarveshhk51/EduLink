import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Calendar, Sparkles, RefreshCw, Save } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { TimetableSetupForm } from "@/components/timetable/TimetableSetupForm";
import { TimetableCalendar } from "@/components/timetable/TimetableCalendar";
import { TimetableStatsCards } from "@/components/timetable/TimetableStatsCards";
import { generateTimetable, type GAConfig, type GASubject, type TimetableSlot } from "@/lib/geneticAlgorithm";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface Subject {
  id: string;
  name: string;
  color_tag: string;
  daily_target_minutes: number;
  priority?: number | null;
  exam_date?: string | null;
}

const Timetable = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [config, setConfig] = useState<any>(null);
  const [timetableSlots, setTimetableSlots] = useState<TimetableSlot[]>([]);
  const [activeTimetableId, setActiveTimetableId] = useState<string | null>(null);
  const [fitnessScore, setFitnessScore] = useState(0);
  const [slotDbIdMap, setSlotDbIdMap] = useState<Map<string, string>>(new Map());
  const [completedSlotIds, setCompletedSlotIds] = useState<Set<string>>(new Set());
  const [missedSlotIds, setMissedSlotIds] = useState<Set<string>>(new Set());
  const [activeStudySlot, setActiveStudySlot] = useState<string | null>(null);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    if (!user) { navigate("/login"); return; }
    loadAll();
  }, [user]);

  // Timer tick (pauses when isPaused)
  useEffect(() => {
    if (!activeStudySlot || isPaused) return;
    const interval = setInterval(() => setTimerSeconds(s => s + 1), 1000);
    return () => clearInterval(interval);
  }, [activeStudySlot, isPaused]);




  const loadAll = async () => {
    if (!user) return;
    setLoading(true);
    await Promise.all([loadSubjects(), loadConfig(), loadTimetable(), loadStreak()]);
    setLoading(false);
  };

  const loadSubjects = async () => {
    const { data } = await supabase.from("subjects").select("id, name, color_tag, daily_target_minutes, priority, exam_date").eq("user_id", user!.id);
    if (data) setSubjects(data as any);
  };

  const loadConfig = async () => {
    const { data } = await supabase.from("timetable_configs").select("*").eq("user_id", user!.id).maybeSingle();
    if (data) setConfig(data);
  };

  const loadTimetable = async () => {
    const { data: tt } = await supabase
      .from("generated_timetables")
      .select("*")
      .eq("user_id", user!.id)
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (tt) {
      setActiveTimetableId(tt.id);
      setTimetableSlots((tt as any).timetable_data as TimetableSlot[] || []);
      setFitnessScore(Number((tt as any).fitness_score) || 0);

      // Load slots from DB
      const { data: dbSlots } = await supabase
        .from("timetable_slots")
        .select("*")
        .eq("timetable_id", tt.id);

      if (dbSlots) {
        const idMap = new Map<string, string>();
        const completed = new Set<string>();
        const missed = new Set<string>();
        const toAutoMiss: string[] = [];
        const todayIdx = new Date().getDay() === 0 ? 6 : new Date().getDay() - 1;
        const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
        for (const s of dbSlots as any[]) {
          idMap.set(`${s.day_of_week}-${s.start_time}`, s.id);
          if (s.is_completed) completed.add(s.id);
          if (s.is_missed) missed.add(s.id);
          // Auto-detect missed: past day OR (today AND endTime passed) AND not completed/missed AND not break
          if (s.slot_type !== "break" && !s.is_completed && !s.is_missed) {
            const [eh, em] = (s.end_time || "00:00").split(":").map(Number);
            const endMin = eh * 60 + em;
            const isPast = s.day_of_week < todayIdx || (s.day_of_week === todayIdx && endMin < nowMin);
            if (isPast) {
              missed.add(s.id);
              toAutoMiss.push(s.id);
            }
          }
        }
        // Persist auto-detected missed slots
        if (toAutoMiss.length > 0) {
          await supabase.from("timetable_slots").update({ is_missed: true } as any).in("id", toAutoMiss);
        }
        setSlotDbIdMap(idMap);
        setCompletedSlotIds(completed);
        setMissedSlotIds(missed);
      }
    }
  };

  const loadStreak = async () => {
    const { data } = await supabase.from("user_streaks").select("current_streak").eq("user_id", user!.id).maybeSingle();
    if (data) setStreak((data as any).current_streak || 0);
  };

  const handleSetupSubmit = async (formConfig: any) => {
    if (!user) return;
    // Upsert config
    await supabase.from("timetable_configs").upsert({
      user_id: user.id,
      preferred_slots: formConfig.preferredSlots,
      break_duration_minutes: formConfig.breakDuration,
      break_frequency_slots: formConfig.breakFrequency,
      weekly_available_hours: formConfig.weeklyHours,
      daily_target_hours: formConfig.dailyTargetHours,
    } as any, { onConflict: "user_id" });

    setConfig(formConfig);
    await generateAndSave(formConfig);
  };

  const generateAndSave = async (cfg?: any) => {
    if (!user) return;
    setGenerating(true);

    const useConfig = cfg || config;
    if (!useConfig || subjects.length === 0) {
      toast({ title: "Add subjects first", description: "Go to Subjects page to add your subjects", variant: "destructive" });
      setGenerating(false);
      return;
    }

    const gaSubjects: GASubject[] = subjects.map((s) => ({
      id: s.id,
      name: s.name,
      color: s.color_tag,
      priority: s.priority || 3,
      dailyTarget: s.daily_target_minutes,
      examDate: s.exam_date || null,
    }));

    const gaConfig: GAConfig = {
      subjects: gaSubjects,
      weeklyHours: useConfig.weekly_available_hours || useConfig.weeklyHours || 20,
      dailyTargetHours: Number(useConfig.daily_target_hours || useConfig.dailyTargetHours || 3),
      preferredSlots: useConfig.preferred_slots || useConfig.preferredSlots || ["morning", "evening"],
      breakDuration: useConfig.break_duration_minutes || useConfig.breakDuration || 10,
      breakFrequency: useConfig.break_frequency_slots || useConfig.breakFrequency || 3,
    };

    const { timetable, fitnessScore: score } = generateTimetable(gaConfig);

    // Deactivate old timetables
    await supabase
      .from("generated_timetables")
      .update({ is_active: false } as any)
      .eq("user_id", user.id);

    // Save new timetable
    const { data: newTT } = await supabase
      .from("generated_timetables")
      .insert({
        user_id: user.id,
        timetable_data: timetable as any,
        fitness_score: score,
        is_active: true,
      } as any)
      .select()
      .single();

    if (newTT) {
      const ttId = (newTT as any).id;
      setActiveTimetableId(ttId);
      setTimetableSlots(timetable);
      setFitnessScore(score);

      // Save individual slots
      const slotsToInsert = timetable.map(slot => ({
        user_id: user.id,
        timetable_id: ttId,
        day_of_week: slot.day,
        start_time: slot.startTime,
        end_time: slot.endTime,
        subject_id: slot.subjectId,
        subject_name: slot.subjectName,
        slot_type: slot.type,
      }));

      const { data: insertedSlots } = await supabase.from("timetable_slots").insert(slotsToInsert as any).select();

      if (insertedSlots) {
        const idMap = new Map<string, string>();
        for (const s of insertedSlots as any[]) {
          idMap.set(`${s.day_of_week}-${s.start_time}`, s.id);
        }
        setSlotDbIdMap(idMap);
        setCompletedSlotIds(new Set());
        setMissedSlotIds(new Set());
      }

      toast({ title: "Timetable Generated! ✨", description: `Fitness score: ${score}` });
    }

    setGenerating(false);
  };

  const handleStartStudy = (slot: TimetableSlot, slotDbId: string) => {
    setActiveStudySlot(slotDbId);
    setTimerSeconds(0);
    setIsPaused(false);
  };

  const handleSwapSlots = async (dbIdA: string, dbIdB: string) => {
    if (!user || dbIdA === dbIdB) return;
    const slotA = timetableSlots.find(s => slotDbIdMap.get(`${s.day}-${s.startTime}`) === dbIdA);
    const slotB = timetableSlots.find(s => slotDbIdMap.get(`${s.day}-${s.startTime}`) === dbIdB);
    if (!slotA || !slotB) return;
    // Swap subjects between two slots
    await Promise.all([
      supabase.from("timetable_slots").update({ subject_id: slotB.subjectId, subject_name: slotB.subjectName } as any).eq("id", dbIdA),
      supabase.from("timetable_slots").update({ subject_id: slotA.subjectId, subject_name: slotA.subjectName } as any).eq("id", dbIdB),
    ]);
    setTimetableSlots(prev => prev.map(s => {
      const k = slotDbIdMap.get(`${s.day}-${s.startTime}`);
      if (k === dbIdA) return { ...s, subjectId: slotB.subjectId, subjectName: slotB.subjectName, color: slotB.color };
      if (k === dbIdB) return { ...s, subjectId: slotA.subjectId, subjectName: slotA.subjectName, color: slotA.color };
      return s;
    }));
    toast({ title: "Slots swapped" });
  };

  const handleMarkComplete = async (slotDbId: string) => {
    if (!user) return;

    const minutes = Math.max(1, Math.floor(timerSeconds / 60));

    // Update slot as completed
    await supabase.from("timetable_slots").update({ is_completed: true } as any).eq("id", slotDbId);

    // Log study session
    await supabase.from("study_sessions").insert({
      user_id: user.id,
      duration_minutes: minutes,
      started_at: new Date(Date.now() - timerSeconds * 1000).toISOString(),
      ended_at: new Date().toISOString(),
    } as any);

    // Update streak
    await supabase.rpc("update_user_streak" as any, { p_user_id: user.id });

    setCompletedSlotIds(prev => new Set([...prev, slotDbId]));
    setActiveStudySlot(null);
    setTimerSeconds(0);
    loadStreak();

    toast({ title: `Session completed: ${minutes} min 🎉` });
  };

  const handleEditSlot = async (slotDbId: string, newSubjectId: string) => {
    if (!user) return;
    const subj = subjects.find(s => s.id === newSubjectId);
    if (!subj) return;
    await supabase.from("timetable_slots").update({
      subject_id: subj.id,
      subject_name: subj.name,
    } as any).eq("id", slotDbId);
    setTimetableSlots(prev => prev.map(s => {
      const k = `${s.day}-${s.startTime}`;
      if (slotDbIdMap.get(k) === slotDbId) {
        return { ...s, subjectId: subj.id, subjectName: subj.name, color: subj.color_tag };
      }
      return s;
    }));
    toast({ title: "Slot updated" });
  };

  const handleAddActivity = async (day: number, startTime: string, endTime: string, subjectId: string) => {
    if (!user || !activeTimetableId) return;
    const subj = subjects.find(s => s.id === subjectId);
    if (!subj) return;
    const { data: inserted, error } = await supabase.from("timetable_slots").insert({
      user_id: user.id,
      timetable_id: activeTimetableId,
      day_of_week: day,
      start_time: startTime,
      end_time: endTime,
      subject_id: subj.id,
      subject_name: subj.name,
      slot_type: "study",
    } as any).select().single();
    if (error || !inserted) {
      toast({ title: "Failed to add activity", variant: "destructive" });
      return;
    }
    const newSlot: TimetableSlot = {
      day,
      startTime,
      endTime,
      subjectId: subj.id,
      subjectName: subj.name,
      color: subj.color_tag,
      type: "study",
    };
    setTimetableSlots(prev => [...prev, newSlot]);
    setSlotDbIdMap(prev => {
      const next = new Map(prev);
      next.set(`${day}-${startTime}`, (inserted as any).id);
      return next;
    });
    toast({ title: `Added ${subj.name}` });
  };

  const totalStudySlots = timetableSlots.filter(s => s.type !== "break").length;
  const totalStudyMinutes = totalStudySlots * 45;

  const showSetup = !config && !loading;
  const hasTimetable = timetableSlots.length > 0;

  return (
    <DashboardLayout activeRoute="/timetable">
      <div className="p-4 sm:p-6 space-y-6">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
              <Calendar className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">AI Timetable</h1>
              <p className="text-slate-400 text-sm">Genetic Algorithm optimized schedule</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {hasTimetable && (
              <motion.button
                whileHover={{ rotate: 180 }}
                whileTap={{ scale: 0.96 }}
                transition={{ duration: 0.4 }}
                onClick={() => generateAndSave()}
                disabled={generating}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
                title="Regenerate"
              >
                <RefreshCw className={`w-5 h-5 ${generating ? "animate-spin" : ""}`} />
              </motion.button>
            )}
          </div>
        </motion.div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <motion.div
                key={i}
                initial={{ opacity: 0 }}
                animate={{ opacity: [0.3, 0.6, 0.3] }}
                transition={{ repeat: Infinity, duration: 1.5, delay: i * 0.2 }}
                className="h-24 rounded-2xl bg-slate-800/50"
              />
            ))}
          </div>
        ) : (
          <>
            {/* Setup Form (shown if no config) */}
            {showSetup && (
              <div className="max-w-lg mx-auto">
                {subjects.length === 0 && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 mb-4 text-amber-400 text-sm"
                  >
                    ⚠️ Add subjects first in the <button onClick={() => navigate("/subjects")} className="underline font-semibold">Subjects</button> page before generating a timetable.
                  </motion.div>
                )}
                <TimetableSetupForm onSubmit={handleSetupSubmit} initialConfig={null} />
              </div>
            )}

            {/* Calendar (Hero - biggest component) */}
            {hasTimetable && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="bg-slate-900/60 backdrop-blur-sm rounded-2xl p-4 sm:p-6 border border-white/10"
              >
                <TimetableCalendar
                  slots={timetableSlots}
                  completedSlotIds={completedSlotIds}
                  missedSlotIds={missedSlotIds}
                  onStartStudy={handleStartStudy}
                  onMarkComplete={handleMarkComplete}
                  slotDbIdMap={slotDbIdMap}
                  activeStudySlot={activeStudySlot}
                  timerSeconds={timerSeconds}
                  subjects={subjects.map(s => ({ id: s.id, name: s.name, color: s.color_tag }))}
                  onEditSlot={handleEditSlot}
                  onSwapSlots={handleSwapSlots}
                  onAddActivity={handleAddActivity}
                  isPaused={isPaused}
                  onPause={() => setIsPaused(true)}
                  onResume={() => setIsPaused(false)}
                />
              </motion.div>
            )}

            {/* Stats Cards */}
            {hasTimetable && (
              <TimetableStatsCards
                totalStudyMinutes={totalStudyMinutes}
                sessionsCompleted={completedSlotIds.size}
                totalSlots={totalStudySlots}
                streak={streak}
                fitnessScore={fitnessScore}
                subjectCount={subjects.length}
              />
            )}

            {/* Edit Config Button */}
            {config && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-center">
                <Button
                  variant="ghost"
                  onClick={() => setConfig(null)}
                  className="text-slate-400 hover:text-white"
                >
                  <Sparkles className="w-4 h-4 mr-2" /> Edit Preferences & Regenerate
                </Button>
              </motion.div>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Timetable;
