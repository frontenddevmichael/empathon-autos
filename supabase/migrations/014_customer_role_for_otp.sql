-- Public email-OTP registration creates a Supabase Auth user so the built-in
-- mailer can send the code. Those users must not inherit `staff`, which has
-- write access to content, lots and testimonials.
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('super_admin','admin','staff','editor','customer'));

-- New auth users are customers by default. Admins are promoted explicitly
-- (see supabase/create-admin.sql); never trust client-supplied metadata for
-- the role.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, role)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name', 'customer')
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;
