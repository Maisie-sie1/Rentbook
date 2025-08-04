-- Fix Data Not Saving Script
-- แก้ไขปัญหาข้อมูลไม่เข้า database เมื่อสมัครสมาชิก

-- 1. ลบ RLS policies ทั้งหมดที่อาจขัดแย้ง
DROP POLICY IF EXISTS "Users can insert their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON profiles;
DROP POLICY IF EXISTS "Enable read access for all users" ON profiles;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON profiles;
DROP POLICY IF EXISTS "Enable update for users based on email" ON profiles;
DROP POLICY IF EXISTS "Enable delete for users based on email" ON profiles;
DROP POLICY IF EXISTS "System can insert profiles" ON profiles;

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
BEGIN
  -- Automatically confirm the user's email
  UPDATE auth.users 
  SET email_confirmed_at = NOW()
  WHERE id = NEW.id;
  
  -- Create profile without any complex logic
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'Unknown'),
    'user'
  );
  
  RETURN NEW;
EXCEPTION
  WHEN unique_violation THEN
    -- Profile already exists, do nothing
    RETURN NEW;
  WHEN OTHERS THEN
    -- Log the error but don't fail the signup
    RAISE WARNING 'Failed to create profile for user %: %', NEW.id, SQLERRM;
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
INSERT INTO profiles (id, email, full_name, role)
SELECT 
  u.id,
  u.email,
  COALESCE(u.raw_user_meta_data->>'full_name', 'Unknown'),
  'user'
FROM auth.users u
LEFT JOIN profiles p ON u.id = p.id
WHERE p.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- 8. เปิด RLS ใหม่
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- 9. สร้าง RLS policies ใหม่ที่เรียบง่าย
-- ให้ทุกคนสามารถดู profiles ได้ (สำหรับการตรวจสอบ)
CREATE POLICY "Enable read access for all users" ON profiles 
FOR SELECT USING (true);

-- ให้ระบบสามารถ insert profiles ได้
CREATE POLICY "Enable insert for system" ON profiles 
FOR INSERT WITH CHECK (true);

-- ให้ผู้ใช้สามารถ update profile ของตัวเองได้
CREATE POLICY "Enable update for users based on id" ON profiles 
FOR UPDATE USING (auth.uid() = id);

-- 10. ตรวจสอบว่าตาราง profiles มีข้อมูล
SELECT 
  'auth.users count' as table_name,
  COUNT(*) as record_count
FROM auth.users
UNION ALL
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