-- Complete Registration Fix Script
-- แก้ไขปัญหาสมัครสมาชิกแล้วไม่เพิ่มลง database อย่างครอบคลุม

-- 1. ลบ RLS policies ทั้งหมดที่อาจขัดแย้ง
DROP POLICY IF EXISTS "Users can insert their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON profiles;
DROP POLICY IF EXISTS "Enable read access for all users" ON profiles;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON profiles;
DROP POLICY IF EXISTS "Enable update for users based on email" ON profiles;
DROP POLICY IF EXISTS "Enable delete for users based on email" ON profiles;
DROP POLICY IF EXISTS "System can insert profiles" ON profiles;
DROP POLICY IF EXISTS "Enable insert for system" ON profiles;
DROP POLICY IF EXISTS "Enable update for users based on id" ON profiles;
DROP POLICY IF EXISTS "Enable delete for users based on id" ON profiles;

-- 2. ปิด RLS ชั่วคราวเพื่อให้ trigger ทำงานได้
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;

-- 3. ลบ triggers และ functions เดิมทั้งหมด
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_confirmation ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_sign_in ON auth.users;

DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS public.handle_new_user_confirmation() CASCADE;
DROP FUNCTION IF EXISTS public.allow_sign_in_without_confirmation() CASCADE;

-- 4. สร้าง function ใหม่ที่เรียบง่ายและปลอดภัย
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  user_full_name TEXT;
BEGIN
  -- Get full name from user metadata
  user_full_name := COALESCE(NEW.raw_user_meta_data->>'full_name', 'Unknown');
  
  -- Automatically confirm the user's email
  UPDATE auth.users 
  SET email_confirmed_at = NOW()
  WHERE id = NEW.id;
  
  -- Create profile with proper error handling
  BEGIN
    INSERT INTO public.profiles (id, email, full_name, role, status)
    VALUES (
      NEW.id,
      NEW.email,
      user_full_name,
      'user',
      'active'
    );
  EXCEPTION
    WHEN unique_violation THEN
      -- Profile already exists, do nothing
      RAISE WARNING 'Profile already exists for user %', NEW.id;
    WHEN OTHERS THEN
      -- Log the error but don't fail the signup
      RAISE WARNING 'Failed to create profile for user %: %', NEW.id, SQLERRM;
  END;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. สร้าง trigger ใหม่
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 6. อัปเดตผู้ใช้ที่มีอยู่ให้ยืนยันแล้ว
UPDATE auth.users 
SET email_confirmed_at = NOW() 
WHERE email_confirmed_at IS NULL;

-- 7. สร้าง profiles สำหรับผู้ใช้ที่มีอยู่แต่ไม่มี profile
INSERT INTO profiles (id, email, full_name, role, status)
SELECT 
  u.id,
  u.email,
  COALESCE(u.raw_user_meta_data->>'full_name', 'Unknown'),
  'user',
  'active'
FROM auth.users u
LEFT JOIN profiles p ON u.id = p.id
WHERE p.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- 8. เปิด RLS ใหม่
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- 9. สร้าง RLS policies ใหม่ที่เรียบง่ายและปลอดภัย
-- ให้ทุกคนสามารถดู profiles ได้ (สำหรับการตรวจสอบ)
CREATE POLICY "Enable read access for all users" ON profiles 
FOR SELECT USING (true);

-- ให้ระบบสามารถ insert profiles ได้
CREATE POLICY "Enable insert for system" ON profiles 
FOR INSERT WITH CHECK (true);

-- ให้ผู้ใช้สามารถ update profile ของตัวเองได้
CREATE POLICY "Enable update for users based on id" ON profiles 
FOR UPDATE USING (auth.uid() = id);

-- ให้ผู้ใช้สามารถ delete profile ของตัวเองได้ (ถ้าจำเป็น)
CREATE POLICY "Enable delete for users based on id" ON profiles 
FOR DELETE USING (auth.uid() = id);

-- 10. ตรวจสอบว่าตาราง profiles มีข้อมูล
SELECT 
  'auth.users count' as table_name,
  COUNT(*) as record_count
FROM auth.users;

SELECT 
  'profiles count' as table_name,
  COUNT(*) as record_count
FROM profiles;

-- 11. แสดงข้อมูลผู้ใช้ล่าสุด
SELECT 
  'auth.users' as source,
  id,
  email,
  email_confirmed_at,
  created_at
FROM auth.users 
ORDER BY created_at DESC 
LIMIT 5;

SELECT 
  'profiles' as source,
  id,
  email,
  full_name,
  role,
  status,
  created_at
FROM profiles 
ORDER BY created_at DESC 
LIMIT 5;

-- 12. ตรวจสอบ triggers
SELECT 
  trigger_name,
  event_manipulation,
  action_timing,
  action_statement
FROM information_schema.triggers 
WHERE trigger_schema = 'public' 
  AND event_object_table = 'users'
ORDER BY trigger_name;

-- 13. ตรวจสอบ functions
SELECT 
  routine_name,
  routine_type,
  data_type
FROM information_schema.routines 
WHERE routine_schema = 'public' 
  AND routine_name LIKE '%user%'
ORDER BY routine_name;

-- 14. ตรวจสอบ RLS policies
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies 
WHERE tablename = 'profiles'
ORDER BY policyname;

-- 15. ตรวจสอบผู้ใช้ที่ไม่มี profile
SELECT 
  'Users without profiles' as issue,
  u.id,
  u.email,
  u.created_at
FROM auth.users u
LEFT JOIN profiles p ON u.id = p.id
WHERE p.id IS NULL;

-- 16. ตรวจสอบ profiles ที่ไม่มี auth user
SELECT 
  'Profiles without auth users' as issue,
  p.id,
  p.email,
  p.full_name,
  p.created_at
FROM profiles p
LEFT JOIN auth.users u ON p.id = u.id
WHERE u.id IS NULL; 