
-- User Streaks table
CREATE TABLE public.user_streaks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  current_streak INTEGER NOT NULL DEFAULT 0,
  longest_streak INTEGER NOT NULL DEFAULT 0,
  last_activity_timestamp TIMESTAMP WITH TIME ZONE,
  streak_start_date DATE,
  buffer_expiry_timestamp TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.user_streaks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own streaks" ON public.user_streaks FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own streaks" ON public.user_streaks FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own streaks" ON public.user_streaks FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all streaks" ON public.user_streaks FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER update_user_streaks_updated_at BEFORE UPDATE ON public.user_streaks FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Subjects table
CREATE TABLE public.subjects (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  color_tag TEXT NOT NULL DEFAULT '#6366f1',
  daily_target_minutes INTEGER NOT NULL DEFAULT 30,
  total_time_minutes INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own subjects" ON public.subjects FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own subjects" ON public.subjects FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own subjects" ON public.subjects FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own subjects" ON public.subjects FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all subjects" ON public.subjects FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER update_subjects_updated_at BEFORE UPDATE ON public.subjects FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Study Sessions table
CREATE TABLE public.study_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  subject_id UUID REFERENCES public.subjects(id) ON DELETE CASCADE,
  duration_minutes INTEGER NOT NULL DEFAULT 0,
  focus_score INTEGER NOT NULL DEFAULT 0,
  completion_percentage INTEGER NOT NULL DEFAULT 0,
  started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  ended_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own sessions" ON public.study_sessions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own sessions" ON public.study_sessions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own sessions" ON public.study_sessions FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all sessions" ON public.study_sessions FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- AI Insights table
CREATE TABLE public.ai_insights (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  type TEXT NOT NULL DEFAULT 'general',
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  priority INTEGER NOT NULL DEFAULT 0,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.ai_insights ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own insights" ON public.ai_insights FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own insights" ON public.ai_insights FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own insights" ON public.ai_insights FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all insights" ON public.ai_insights FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- Daily activity log for heatmap
CREATE TABLE public.daily_activity (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  activity_date DATE NOT NULL DEFAULT CURRENT_DATE,
  doubts_count INTEGER NOT NULL DEFAULT 0,
  answers_count INTEGER NOT NULL DEFAULT 0,
  study_minutes INTEGER NOT NULL DEFAULT 0,
  sessions_count INTEGER NOT NULL DEFAULT 0,
  productivity_score INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, activity_date)
);

ALTER TABLE public.daily_activity ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own daily activity" ON public.daily_activity FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own daily activity" ON public.daily_activity FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own daily activity" ON public.daily_activity FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all daily activity" ON public.daily_activity FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- Function: update streak on any activity
CREATE OR REPLACE FUNCTION public.update_user_streak(p_user_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_streak RECORD;
  v_now TIMESTAMP WITH TIME ZONE := now();
  v_today DATE := CURRENT_DATE;
  v_last_date DATE;
BEGIN
  -- Get or create streak record
  INSERT INTO public.user_streaks (user_id, current_streak, longest_streak, last_activity_timestamp, streak_start_date, buffer_expiry_timestamp)
  VALUES (p_user_id, 0, 0, NULL, NULL, NULL)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT * INTO v_streak FROM public.user_streaks WHERE user_id = p_user_id;

  IF v_streak.last_activity_timestamp IS NULL THEN
    -- First ever activity
    UPDATE public.user_streaks SET
      current_streak = 1,
      longest_streak = 1,
      last_activity_timestamp = v_now,
      streak_start_date = v_today,
      buffer_expiry_timestamp = (v_today + interval '2 days')::timestamp with time zone
    WHERE user_id = p_user_id;
  ELSE
    v_last_date := (v_streak.last_activity_timestamp AT TIME ZONE 'UTC')::date;
    
    IF v_last_date = v_today THEN
      -- Already active today, just update timestamp
      UPDATE public.user_streaks SET last_activity_timestamp = v_now WHERE user_id = p_user_id;
    ELSIF v_today <= (v_streak.buffer_expiry_timestamp AT TIME ZONE 'UTC')::date THEN
      -- Within buffer window, increment streak
      UPDATE public.user_streaks SET
        current_streak = v_streak.current_streak + 1,
        longest_streak = GREATEST(v_streak.longest_streak, v_streak.current_streak + 1),
        last_activity_timestamp = v_now,
        buffer_expiry_timestamp = (v_today + interval '2 days')::timestamp with time zone
      WHERE user_id = p_user_id;
    ELSE
      -- Buffer expired, reset streak
      UPDATE public.user_streaks SET
        current_streak = 1,
        longest_streak = GREATEST(v_streak.longest_streak, 1),
        last_activity_timestamp = v_now,
        streak_start_date = v_today,
        buffer_expiry_timestamp = (v_today + interval '2 days')::timestamp with time zone
      WHERE user_id = p_user_id;
    END IF;
  END IF;

  -- Upsert daily activity
  INSERT INTO public.daily_activity (user_id, activity_date)
  VALUES (p_user_id, v_today)
  ON CONFLICT (user_id, activity_date) DO NOTHING;
END;
$$;

-- Trigger: update streak when doubt is created
CREATE OR REPLACE FUNCTION public.streak_on_doubt()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.update_user_streak(NEW.user_id);
  UPDATE public.daily_activity SET doubts_count = doubts_count + 1 WHERE user_id = NEW.user_id AND activity_date = CURRENT_DATE;
  RETURN NEW;
END;
$$;

CREATE TRIGGER streak_on_doubt_insert AFTER INSERT ON public.doubts FOR EACH ROW EXECUTE FUNCTION public.streak_on_doubt();

-- Trigger: update streak when answer is created
CREATE OR REPLACE FUNCTION public.streak_on_answer()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.update_user_streak(NEW.user_id);
  UPDATE public.daily_activity SET answers_count = answers_count + 1 WHERE user_id = NEW.user_id AND activity_date = CURRENT_DATE;
  RETURN NEW;
END;
$$;

CREATE TRIGGER streak_on_answer_insert AFTER INSERT ON public.answers FOR EACH ROW EXECUTE FUNCTION public.streak_on_answer();

-- Auto-create streak on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user_streak()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_streaks (user_id) VALUES (NEW.id) ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_profile_create_streak AFTER INSERT ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_streak();

-- Enable realtime for streaks and daily_activity
ALTER PUBLICATION supabase_realtime ADD TABLE public.user_streaks;
ALTER PUBLICATION supabase_realtime ADD TABLE public.daily_activity;
ALTER PUBLICATION supabase_realtime ADD TABLE public.study_sessions;
