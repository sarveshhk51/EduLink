-- Add columns to profiles table for ID card and PRN
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS id_card_url TEXT,
ADD COLUMN IF NOT EXISTS prn_number TEXT;

-- Create storage bucket for ID cards
INSERT INTO storage.buckets (id, name, public)
VALUES ('id-cards', 'id-cards', false)
ON CONFLICT (id) DO NOTHING;

-- Create storage policies for ID cards
CREATE POLICY "Users can upload their own ID card"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'id-cards' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view their own ID card"
ON storage.objects
FOR SELECT
USING (bucket_id = 'id-cards' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update their own ID card"
ON storage.objects
FOR UPDATE
USING (bucket_id = 'id-cards' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own ID card"
ON storage.objects
FOR DELETE
USING (bucket_id = 'id-cards' AND auth.uid()::text = (storage.foldername(name))[1]);