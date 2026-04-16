
-- Timetable user preferences (one-time input)
CREATE TABLE public.timetable_configs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  preferred_slots TEXT[] NOT NULL DEFAULT '{}',
  break_duration_minutes INTEGER NOT NULL DEFAULT 10,
  break_frequency_slots INTEGER NOT NULL DEFAULT 3,
  weekly_available_hours INTEGER NOT NULL DEFAULT 20,
  daily_target_hours NUMERIC NOT NULL DEFAULT 3,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.timetable_configs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own config" ON public.timetable_configs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own config" ON public.timetable_configs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own config" ON public.timetable_configs FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own config" ON public.timetable_configs FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER update_timetable_configs_updated_at BEFORE UPDATE ON public.timetable_configs FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Generated timetables
CREATE TABLE public.generated_timetables (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  timetable_data JSONB NOT NULL DEFAULT '[]',
  fitness_score NUMERIC NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.generated_timetables ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own timetables" ON public.generated_timetables FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own timetables" ON public.generated_timetables FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own timetables" ON public.generated_timetables FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own timetables" ON public.generated_timetables FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER update_generated_timetables_updated_at BEFORE UPDATE ON public.generated_timetables FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Individual timetable slots for tracking completion
CREATE TABLE public.timetable_slots (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  timetable_id UUID NOT NULL REFERENCES public.generated_timetables(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
  subject_name TEXT NOT NULL,
  slot_type TEXT NOT NULL DEFAULT 'study',
  is_completed BOOLEAN NOT NULL DEFAULT false,
  is_missed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.timetable_slots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own slots" ON public.timetable_slots FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own slots" ON public.timetable_slots FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own slots" ON public.timetable_slots FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own slots" ON public.timetable_slots FOR DELETE USING (auth.uid() = user_id);
