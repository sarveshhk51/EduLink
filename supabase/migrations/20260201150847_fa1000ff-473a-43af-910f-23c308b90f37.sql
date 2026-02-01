-- Create a view that joins user_roles with profiles to show user names
CREATE VIEW public.user_roles_with_names
WITH (security_invoker = on) AS
SELECT 
  ur.id,
  ur.user_id,
  ur.role,
  ur.created_at,
  COALESCE(p.full_name, 'Unknown User') as full_name,
  COALESCE(p.email, 'No Email') as email
FROM public.user_roles ur
LEFT JOIN public.profiles p ON ur.user_id = p.id
ORDER BY ur.created_at DESC;