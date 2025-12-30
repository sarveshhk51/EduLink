-- Drop existing trigger first
DROP TRIGGER IF EXISTS on_answer_verified ON public.answers;

-- Create function to notify user when their answer is verified
CREATE OR REPLACE FUNCTION public.notify_answer_verified()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  doubt_title TEXT;
  doubt_user_id UUID;
BEGIN
  -- Only trigger when status changes to verified
  IF NEW.is_verified = 'verified' AND (OLD.is_verified IS NULL OR OLD.is_verified != 'verified') THEN
    -- Get the doubt info
    SELECT title, user_id INTO doubt_title, doubt_user_id
    FROM public.doubts
    WHERE id = NEW.doubt_id;
    
    -- Notify the answer author that their answer was approved
    INSERT INTO public.notifications (user_id, type, title, message, related_id)
    VALUES (
      NEW.user_id,
      'answer_approved',
      'Answer Approved! +10 Points',
      'Your answer to "' || COALESCE(LEFT(doubt_title, 50), 'a question') || '" has been verified and you earned 10 points!',
      NEW.doubt_id
    );
    
    -- Notify the doubt owner that their question received a verified answer
    IF doubt_user_id IS NOT NULL AND doubt_user_id != NEW.user_id THEN
      INSERT INTO public.notifications (user_id, type, title, message, related_id)
      VALUES (
        doubt_user_id,
        'doubt_answered',
        'Verified Answer Received',
        'Your question "' || COALESCE(LEFT(doubt_title, 50), '') || '" received a verified answer!',
        NEW.doubt_id
      );
    END IF;
  END IF;
  
  -- Notify when answer is rejected
  IF NEW.is_verified = 'rejected' AND (OLD.is_verified IS NULL OR OLD.is_verified != 'rejected') THEN
    SELECT title INTO doubt_title FROM public.doubts WHERE id = NEW.doubt_id;
    
    INSERT INTO public.notifications (user_id, type, title, message, related_id)
    VALUES (
      NEW.user_id,
      'answer_rejected',
      'Answer Not Approved',
      'Your answer to "' || COALESCE(LEFT(doubt_title, 50), 'a question') || '" was not approved by the admin.',
      NEW.doubt_id
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger for answer verification notifications
CREATE TRIGGER on_answer_verified
  AFTER UPDATE ON public.answers
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_answer_verified();