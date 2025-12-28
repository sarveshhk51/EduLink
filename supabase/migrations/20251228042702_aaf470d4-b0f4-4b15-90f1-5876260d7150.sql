-- Add points column to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS points INTEGER NOT NULL DEFAULT 0;

-- Create redemptions table for tracking voucher redemptions
CREATE TABLE public.redemptions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  points_used INTEGER NOT NULL DEFAULT 150,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'scanned', 'confirmed', 'cancelled')),
  qr_code TEXT NOT NULL UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  confirmed_at TIMESTAMP WITH TIME ZONE
);

-- Enable RLS
ALTER TABLE public.redemptions ENABLE ROW LEVEL SECURITY;

-- Users can view their own redemptions
CREATE POLICY "Users can view their own redemptions"
ON public.redemptions
FOR SELECT
USING (auth.uid() = user_id);

-- Users can create their own redemptions
CREATE POLICY "Users can create their own redemptions"
ON public.redemptions
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can update their own pending redemptions
CREATE POLICY "Users can update their own redemptions"
ON public.redemptions
FOR UPDATE
USING (auth.uid() = user_id);

-- Anyone can update redemption status (for vendor scanning)
CREATE POLICY "Anyone can update redemption status by QR"
ON public.redemptions
FOR UPDATE
USING (true);

-- Enable realtime for redemptions
ALTER PUBLICATION supabase_realtime ADD TABLE public.redemptions;

-- Function to add points when answer is verified
CREATE OR REPLACE FUNCTION public.add_points_for_answer()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.is_verified = 'verified' AND (OLD.is_verified IS NULL OR OLD.is_verified != 'verified') THEN
    UPDATE public.profiles SET points = points + 10 WHERE id = NEW.user_id;
  END IF;
  RETURN NEW;
END;
$$;

-- Trigger to add points when answer is verified
CREATE TRIGGER on_answer_verified
  AFTER UPDATE ON public.answers
  FOR EACH ROW
  EXECUTE FUNCTION public.add_points_for_answer();