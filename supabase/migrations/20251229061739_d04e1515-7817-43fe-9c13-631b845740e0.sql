-- Create point_adjustments table for audit trail
CREATE TABLE public.point_adjustments (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  admin_id uuid NOT NULL,
  amount integer NOT NULL,
  reason text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.point_adjustments ENABLE ROW LEVEL SECURITY;

-- Admins can view all adjustments
CREATE POLICY "Admins can view all adjustments"
ON public.point_adjustments
FOR SELECT
USING (has_role(auth.uid(), 'admin'));

-- Admins can create adjustments
CREATE POLICY "Admins can create adjustments"
ON public.point_adjustments
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'));

-- Users can view their own adjustments
CREATE POLICY "Users can view own adjustments"
ON public.point_adjustments
FOR SELECT
USING (auth.uid() = user_id);

-- Create function to adjust points atomically
CREATE OR REPLACE FUNCTION public.adjust_user_points(
  target_user_id uuid,
  adjustment_amount integer,
  adjustment_reason text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Update user points
  UPDATE public.profiles 
  SET points = GREATEST(0, points + adjustment_amount)
  WHERE id = target_user_id;
  
  -- Create audit record
  INSERT INTO public.point_adjustments (user_id, admin_id, amount, reason)
  VALUES (target_user_id, auth.uid(), adjustment_amount, adjustment_reason);
END;
$$;