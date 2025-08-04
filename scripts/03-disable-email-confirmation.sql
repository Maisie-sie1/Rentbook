-- Disable email confirmation for user registration
-- This script should be run in Supabase SQL Editor

-- Update auth.users to mark all users as confirmed
UPDATE auth.users 
SET email_confirmed_at = NOW() 
WHERE email_confirmed_at IS NULL;

-- Create a function to automatically confirm new users
CREATE OR REPLACE FUNCTION public.handle_new_user_confirmation()
RETURNS TRIGGER AS $$
BEGIN
  -- Automatically confirm the user's email
  UPDATE auth.users 
  SET email_confirmed_at = NOW()
  WHERE id = NEW.id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to automatically confirm new users
DROP TRIGGER IF EXISTS on_auth_user_confirmation ON auth.users;
CREATE TRIGGER on_auth_user_confirmation
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_confirmation();

-- Update the existing handle_new_user function to ensure profile creation works
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Automatically confirm the user's email
  UPDATE auth.users 
  SET email_confirmed_at = NOW()
  WHERE id = NEW.id;
  
  -- Create profile
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'Unknown'),
    'user'
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a function to allow any email format
CREATE OR REPLACE FUNCTION public.validate_email_format(email TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  -- Allow any email format for testing purposes
  -- In production, you might want to add proper validation
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update RLS policies to allow profile creation without email confirmation
DROP POLICY IF EXISTS "Users can insert their own profile" ON profiles;
CREATE POLICY "Users can insert their own profile" ON profiles 
FOR INSERT WITH CHECK (auth.uid() = id);

-- Allow profile updates for confirmed users
DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
CREATE POLICY "Users can update their own profile" ON profiles 
FOR UPDATE USING (auth.uid() = id);

-- Allow profile viewing for confirmed users
DROP POLICY IF EXISTS "Users can view their own profile" ON profiles;
CREATE POLICY "Users can view their own profile" ON profiles 
FOR SELECT USING (
  auth.uid() = id OR 
  EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role IN ('admin', 'librarian'))
);

-- Create a function to check if user is confirmed
CREATE OR REPLACE FUNCTION public.is_user_confirmed(user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM auth.users 
    WHERE id = user_id AND email_confirmed_at IS NOT NULL
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update sign-in function to not require email confirmation
CREATE OR REPLACE FUNCTION public.allow_sign_in_without_confirmation()
RETURNS TRIGGER AS $$
BEGIN
  -- Allow sign in even if email is not confirmed
  IF NEW.email_confirmed_at IS NULL THEN
    NEW.email_confirmed_at = NOW();
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for automatic email confirmation on sign in
DROP TRIGGER IF EXISTS on_auth_user_sign_in ON auth.users;
CREATE TRIGGER on_auth_user_sign_in
  BEFORE UPDATE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.allow_sign_in_without_confirmation();

-- Insert a test admin user (optional - for testing purposes)
-- This will create an admin user that can be used for testing
INSERT INTO auth.users (
  id,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_user_meta_data,
  created_at,
  updated_at
) VALUES (
  gen_random_uuid(),
  'admin@bookrenthub.com',
  crypt('admin123', gen_salt('bf')),
  NOW(),
  '{"full_name": "Admin User"}'::jsonb,
  NOW(),
  NOW()
) ON CONFLICT (email) DO NOTHING;

-- Get the admin user ID and insert into profiles
DO $$
DECLARE
  admin_user_id UUID;
BEGIN
  SELECT id INTO admin_user_id FROM auth.users WHERE email = 'admin@bookrenthub.com';
  
  IF admin_user_id IS NOT NULL THEN
    INSERT INTO profiles (id, email, full_name, role)
    VALUES (admin_user_id, 'admin@bookrenthub.com', 'Admin User', 'admin')
    ON CONFLICT (id) DO UPDATE SET
      email = EXCLUDED.email,
      full_name = EXCLUDED.full_name,
      role = EXCLUDED.role;
  END IF;
END $$; 