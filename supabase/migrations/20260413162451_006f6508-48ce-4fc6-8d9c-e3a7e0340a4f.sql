
INSERT INTO public.user_stats (user_id, total_doubts_asked, total_answers_given, verified_answers, last_active_date)
SELECT 
  p.id,
  COALESCE((SELECT COUNT(*) FROM public.doubts d WHERE d.user_id = p.id), 0)::integer,
  COALESCE((SELECT COUNT(*) FROM public.answers a WHERE a.user_id = p.id), 0)::integer,
  COALESCE((SELECT COUNT(*) FROM public.answers a WHERE a.user_id = p.id AND a.is_verified = 'verified'), 0)::integer,
  CURRENT_DATE
FROM public.profiles p
ON CONFLICT (user_id) DO NOTHING;

-- Seed topic_stats from existing doubts
INSERT INTO public.topic_stats (user_id, section_id, doubts_count, last_studied_at)
SELECT d.user_id, d.section_id, COUNT(*)::integer, MAX(d.created_at)
FROM public.doubts d
GROUP BY d.user_id, d.section_id
ON CONFLICT (user_id, section_id) DO NOTHING;
