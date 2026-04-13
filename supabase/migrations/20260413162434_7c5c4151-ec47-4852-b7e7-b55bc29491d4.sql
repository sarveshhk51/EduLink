
-- User study stats table
CREATE TABLE public.user_stats (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  total_doubts_asked INTEGER NOT NULL DEFAULT 0,
  total_answers_given INTEGER NOT NULL DEFAULT 0,
  verified_answers INTEGER NOT NULL DEFAULT 0,
  study_streak INTEGER NOT NULL DEFAULT 0,
  last_active_date DATE,
  total_study_time_minutes INTEGER NOT NULL DEFAULT 0,
  overall_confidence_score NUMERIC(5,2) NOT NULL DEFAULT 0,
  accuracy_percentage NUMERIC(5,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

-- Per-topic stats
CREATE TABLE public.topic_stats (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  section_id UUID NOT NULL,
  doubts_count INTEGER NOT NULL DEFAULT 0,
  answers_count INTEGER NOT NULL DEFAULT 0,
  verified_count INTEGER NOT NULL DEFAULT 0,
  confidence_score NUMERIC(5,2) NOT NULL DEFAULT 0,
  time_spent_minutes INTEGER NOT NULL DEFAULT 0,
  last_studied_at TIMESTAMP WITH TIME ZONE,
  is_weak_topic BOOLEAN NOT NULL DEFAULT false,
  revision_due_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, section_id)
);

-- Weekly activity log for trend charts
CREATE TABLE public.weekly_activity (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  week_start DATE NOT NULL,
  doubts_asked INTEGER NOT NULL DEFAULT 0,
  answers_given INTEGER NOT NULL DEFAULT 0,
  points_earned INTEGER NOT NULL DEFAULT 0,
  accuracy_percentage NUMERIC(5,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, week_start)
);

-- Enable RLS
ALTER TABLE public.user_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topic_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_activity ENABLE ROW LEVEL SECURITY;

-- RLS policies: users can see their own stats
CREATE POLICY "Users can view own stats" ON public.user_stats FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own stats" ON public.user_stats FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own stats" ON public.user_stats FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can view own topic stats" ON public.topic_stats FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own topic stats" ON public.topic_stats FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own topic stats" ON public.topic_stats FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can view own weekly activity" ON public.weekly_activity FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own weekly activity" ON public.weekly_activity FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own weekly activity" ON public.weekly_activity FOR UPDATE USING (auth.uid() = user_id);

-- Admins can view all stats
CREATE POLICY "Admins can view all stats" ON public.user_stats FOR SELECT USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can view all topic stats" ON public.topic_stats FOR SELECT USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can view all weekly activity" ON public.weekly_activity FOR SELECT USING (has_role(auth.uid(), 'admin'));

-- Function to auto-create user_stats on signup
CREATE OR REPLACE FUNCTION public.handle_new_user_stats()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.user_stats (user_id) VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- Trigger: create stats row when profile is created
CREATE TRIGGER on_profile_created_stats
  AFTER INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_stats();

-- Function to update stats when a doubt is created
CREATE OR REPLACE FUNCTION public.update_stats_on_doubt()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Update user_stats
  INSERT INTO public.user_stats (user_id, total_doubts_asked, last_active_date)
  VALUES (NEW.user_id, 1, CURRENT_DATE)
  ON CONFLICT (user_id) DO UPDATE SET
    total_doubts_asked = user_stats.total_doubts_asked + 1,
    last_active_date = CURRENT_DATE,
    updated_at = now();

  -- Update topic_stats
  INSERT INTO public.topic_stats (user_id, section_id, doubts_count, last_studied_at)
  VALUES (NEW.user_id, NEW.section_id, 1, now())
  ON CONFLICT (user_id, section_id) DO UPDATE SET
    doubts_count = topic_stats.doubts_count + 1,
    last_studied_at = now(),
    updated_at = now();

  -- Update weekly_activity
  INSERT INTO public.weekly_activity (user_id, week_start, doubts_asked)
  VALUES (NEW.user_id, date_trunc('week', CURRENT_DATE)::date, 1)
  ON CONFLICT (user_id, week_start) DO UPDATE SET
    doubts_asked = weekly_activity.doubts_asked + 1;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_doubt_created_stats
  AFTER INSERT ON public.doubts
  FOR EACH ROW EXECUTE FUNCTION public.update_stats_on_doubt();

-- Function to update stats when an answer is created
CREATE OR REPLACE FUNCTION public.update_stats_on_answer()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_section_id UUID;
BEGIN
  SELECT section_id INTO v_section_id FROM public.doubts WHERE id = NEW.doubt_id;

  INSERT INTO public.user_stats (user_id, total_answers_given, last_active_date)
  VALUES (NEW.user_id, 1, CURRENT_DATE)
  ON CONFLICT (user_id) DO UPDATE SET
    total_answers_given = user_stats.total_answers_given + 1,
    last_active_date = CURRENT_DATE,
    updated_at = now();

  IF v_section_id IS NOT NULL THEN
    INSERT INTO public.topic_stats (user_id, section_id, answers_count, last_studied_at)
    VALUES (NEW.user_id, v_section_id, 1, now())
    ON CONFLICT (user_id, section_id) DO UPDATE SET
      answers_count = topic_stats.answers_count + 1,
      last_studied_at = now(),
      updated_at = now();
  END IF;

  INSERT INTO public.weekly_activity (user_id, week_start, answers_given)
  VALUES (NEW.user_id, date_trunc('week', CURRENT_DATE)::date, 1)
  ON CONFLICT (user_id, week_start) DO UPDATE SET
    answers_given = weekly_activity.answers_given + 1;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_answer_created_stats
  AFTER INSERT ON public.answers
  FOR EACH ROW EXECUTE FUNCTION public.update_stats_on_answer();

-- Function to update stats when answer is verified
CREATE OR REPLACE FUNCTION public.update_stats_on_verify()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_section_id UUID;
BEGIN
  IF NEW.is_verified = 'verified' AND (OLD.is_verified IS NULL OR OLD.is_verified != 'verified') THEN
    SELECT section_id INTO v_section_id FROM public.doubts WHERE id = NEW.doubt_id;

    UPDATE public.user_stats SET
      verified_answers = verified_answers + 1,
      accuracy_percentage = CASE
        WHEN total_answers_given > 0
        THEN ((verified_answers + 1)::numeric / total_answers_given * 100)
        ELSE 0
      END,
      overall_confidence_score = LEAST(100, overall_confidence_score + 2),
      updated_at = now()
    WHERE user_id = NEW.user_id;

    IF v_section_id IS NOT NULL THEN
      UPDATE public.topic_stats SET
        verified_count = verified_count + 1,
        confidence_score = CASE
          WHEN answers_count > 0
          THEN LEAST(100, ((verified_count + 1)::numeric / answers_count * 100))
          ELSE 0
        END,
        is_weak_topic = CASE
          WHEN answers_count > 0 AND ((verified_count + 1)::numeric / answers_count * 100) < 40
          THEN true ELSE false
        END,
        revision_due_at = now() + interval '3 days',
        updated_at = now()
      WHERE user_id = NEW.user_id AND section_id = v_section_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_answer_verified_stats
  AFTER UPDATE ON public.answers
  FOR EACH ROW EXECUTE FUNCTION public.update_stats_on_verify();
