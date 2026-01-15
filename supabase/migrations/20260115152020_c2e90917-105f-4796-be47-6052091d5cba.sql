-- Create storage bucket for notes/attachments
INSERT INTO storage.buckets (id, name, public)
VALUES ('notes', 'notes', true)
ON CONFLICT (id) DO NOTHING;

-- Add notes_url column to doubts table for file attachments
ALTER TABLE public.doubts ADD COLUMN IF NOT EXISTS notes_url TEXT;

-- Storage policies for notes bucket
CREATE POLICY "Anyone can view notes"
ON storage.objects FOR SELECT
USING (bucket_id = 'notes');

CREATE POLICY "Authenticated users can upload notes"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'notes' AND auth.uid() IS NOT NULL);

CREATE POLICY "Users can update their own notes"
ON storage.objects FOR UPDATE
USING (bucket_id = 'notes' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own notes"
ON storage.objects FOR DELETE
USING (bucket_id = 'notes' AND auth.uid()::text = (storage.foldername(name))[1]);