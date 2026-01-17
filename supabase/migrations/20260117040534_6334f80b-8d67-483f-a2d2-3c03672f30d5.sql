-- Fix adjust_user_points with explicit admin check to prevent privilege escalation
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
  -- CRITICAL: Explicit admin check at function start
  IF NOT has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Access denied: Admin role required';
  END IF;
  
  -- Validate inputs
  IF target_user_id IS NULL THEN
    RAISE EXCEPTION 'Invalid user ID';
  END IF;
  
  IF adjustment_reason IS NULL OR trim(adjustment_reason) = '' THEN
    RAISE EXCEPTION 'Adjustment reason is required';
  END IF;
  
  -- Update user points (now protected by admin check)
  UPDATE public.profiles 
  SET points = GREATEST(0, points + adjustment_amount)
  WHERE id = target_user_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'User not found';
  END IF;
  
  -- Create audit record
  INSERT INTO public.point_adjustments (user_id, admin_id, amount, reason)
  VALUES (target_user_id, auth.uid(), adjustment_amount, adjustment_reason);
END;
$$;

-- Fix has_role to handle NULL user_id
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE 
    WHEN _user_id IS NULL THEN false
    ELSE EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = _user_id AND role = _role
    )
  END;
$$;