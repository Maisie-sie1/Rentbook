-- Fix triggers that already exist
-- This script should be run if you get "trigger already exists" errors

-- Drop existing triggers if they exist
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_confirmation ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_sign_in ON auth.users;

-- Drop existing functions if they exist
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS public.handle_new_user_confirmation() CASCADE;
DROP FUNCTION IF EXISTS public.allow_sign_in_without_confirmation() CASCADE;

-- Recreate the handle_new_user function with email confirmation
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

-- Create trigger to automatically create profile and confirm email
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create function to allow sign in without confirmation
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
CREATE TRIGGER on_auth_user_sign_in
  BEFORE UPDATE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.allow_sign_in_without_confirmation();

-- Update all existing users to be confirmed
UPDATE auth.users 
SET email_confirmed_at = NOW() 
WHERE email_confirmed_at IS NULL;

-- Verify the setup
SELECT 
  'Triggers created successfully' as status,
  COUNT(*) as trigger_count
FROM information_schema.triggers 
WHERE trigger_name IN ('on_auth_user_created', 'on_auth_user_sign_in');

-- Show existing users and their confirmation status
SELECT 
  id,
  email,
  email_confirmed_at,
  created_at
FROM auth.users 
ORDER BY created_at DESC 
LIMIT 10; 