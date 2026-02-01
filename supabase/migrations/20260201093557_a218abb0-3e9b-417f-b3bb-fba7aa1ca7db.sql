-- Add id_verified column to profiles table for student ID verification workflow
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS id_verified text DEFAULT 'pending';

-- Add comment to document the column
COMMENT ON COLUMN public.profiles.id_verified IS 'Student ID verification status: pending, verified, or rejected';