import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CalendarCheck, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";

interface Subject {
  id: string;
  name: string;
  color_tag: string;
  daily_target_minutes: number;
  total_time_minutes: number;
}

interface Session {
  id: string;
  subject_id: string | null;
  duration_minutes: number;
  started_at: string;
  ended_at: string | null;
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const HOURS = ["10 AM", "1 AM", "5 AM", "7 AM", "5 AM", "10 AM"];

export const SessionsTimetable = () => {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [generatedSchedule, setGeneratedSchedule] = useState<Record<string, { subject: Subject; minutes: number }[]>>({});

  useEffect(() => {
    if (!user) return;
    fetchData();
  }, [user]);

  const fetchData = async () => {
    if (!user) return;
    const [subRes, sessRes] = await Promise.all([
      supabase.from("subjects").select("*").eq("user_id", user.id),
      supabase
        .from("study_sessions")
        .select("*")
        .eq("user_id", user.id)
        .gte("started_at", new Date(Date.now() - 7 * 86400000).toISOString())
        .order("started_at", { ascending: true }),
    ]);
    if (subRes.data) setSubjects(subRes.data as any);
    if (sessRes.data) setSessions(sessRes.data as any);
  };

  const generateTimetable = () => {
    if (subjects.length === 0) return;
    // AI-like scheduling: distribute subjects across week prioritizing those with less study time
    const sorted = [...subjects].sort((a, b) => a.total_time_minutes - b.total_time_minutes);
    const schedule: Record<string, { subject: Subject; minutes: number }[]> = {};

    WEEKDAYS.forEach((day, dayIdx) => {
      schedule[day] = [];
      // Assign 2-3 subjects per day, cycling and prioritizing weak ones
      const count = Math.min(subjects.length, 3);
      for (let i = 0; i < count; i++) {
        const subj = sorted[(dayIdx * count + i) % sorted.length];
        schedule[day].push({
          subject: subj,
          minutes: subj.daily_target_minutes,
        });
      }
    });

    setGeneratedSchedule(schedule);
  };

  const hasSchedule = Object.keys(generatedSchedule).length > 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      whileHover={{ scale: 1.01, transition: { duration: 0.2 } }}
      className="relative bg-slate-900/60 backdrop-blur-sm rounded-2xl p-6 border border-white/10 group overflow-hidden"
    >
      <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-10 transition-opacity duration-300 blur-xl bg-gradient-to-r from-purple-500 to-cyan-400" />

      <div className="relative">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <CalendarCheck className="w-5 h-5 text-green-400" />
            <h3 className="text-lg font-semibold text-white">Sessions Past Week</h3>
          </div>
        </div>

        {/* Session Grid */}
        <div className="overflow-x-auto">
          <div className="min-w-[500px]">
            {/* Day headers */}
            <div className="grid grid-cols-8 gap-1 mb-2">
              <div />
              {WEEKDAYS.map((day) => (
                <div key={day} className="text-center text-xs text-slate-400 font-medium">
                  {day}
                </div>
              ))}
            </div>

            {/* Time slots */}
            {HOURS.map((hour, hIdx) => (
              <div key={hIdx} className="grid grid-cols-8 gap-1 mb-1">
                <div className="text-[10px] text-slate-500 text-right pr-2 self-center">
                  {hour}
                </div>
                {WEEKDAYS.map((day, dIdx) => {
                  const scheduleItem = hasSchedule ? generatedSchedule[day]?.[hIdx % (generatedSchedule[day]?.length || 1)] : null;
                  const hasSession = sessions.some((s) => {
                    const d = new Date(s.started_at);
                    const sessionDay = d.getDay();
                    const mappedDay = sessionDay === 0 ? 6 : sessionDay - 1;
                    return mappedDay === dIdx;
                  });

                  return (
                    <motion.div
                      key={`${day}-${hIdx}`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: (dIdx * HOURS.length + hIdx) * 0.01 }}
                      className={`h-10 rounded-lg flex items-center justify-center text-[9px] font-medium transition-all cursor-pointer ${
                        scheduleItem
                          ? "text-white"
                          : hasSession
                          ? "bg-slate-700/50 text-slate-300"
                          : "bg-slate-800/30 border border-slate-800/50"
                      }`}
                      style={
                        scheduleItem
                          ? { backgroundColor: scheduleItem.subject.color_tag + "40", borderLeft: `2px solid ${scheduleItem.subject.color_tag}` }
                          : undefined
                      }
                    >
                      {scheduleItem && (
                        <div className="truncate px-1">
                          <div className="truncate">{scheduleItem.subject.name.substring(0, 6)}...</div>
                          <div className="text-[8px] opacity-70">{scheduleItem.minutes} mins</div>
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Bottom controls */}
        <div className="flex items-center justify-between mt-4 pt-3 border-t border-white/5">
          <div className="flex items-center gap-4 text-xs text-slate-500">
            <span className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-amber-500" /> Monthly
            </span>
            <span className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-slate-500" /> Study time
            </span>
          </div>
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.96 }}>
            <Button
              size="sm"
              onClick={generateTimetable}
              className="bg-gradient-to-r from-purple-500 to-indigo-600 text-white border-0 text-xs shadow-lg shadow-purple-500/20 hover:shadow-purple-500/40 transition-shadow"
            >
              <RefreshCw className="w-3 h-3 mr-1" />
              Regenerate Timetable
            </Button>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
};
