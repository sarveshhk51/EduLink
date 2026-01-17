-- Add notes_url column to answers table for file attachments
ALTER TABLE public.answers ADD COLUMN notes_url TEXT;