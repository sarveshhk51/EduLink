-- Add storage RLS policies for admin access to id-cards bucket
CREATE POLICY "Admins can view all id cards"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'id-cards' AND
  has_role(auth.uid(), 'admin'::app_role)
);

CREATE POLICY "Users can view their own id card"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'id-cards' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can upload their own id card"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'id-cards' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can update their own id card"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'id-cards' AND
  auth.uid()::text = (storage.foldername(name))[1]
);