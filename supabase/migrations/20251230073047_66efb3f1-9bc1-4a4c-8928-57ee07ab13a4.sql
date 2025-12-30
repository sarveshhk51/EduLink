-- Award points when an answer is verified
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relname = 'answers'
      AND t.tgname = 'on_answer_verified_points'
  ) THEN
    CREATE TRIGGER on_answer_verified_points
    AFTER UPDATE OF is_verified ON public.answers
    FOR EACH ROW
    EXECUTE FUNCTION public.add_points_for_answer();
  END IF;
END $$;
