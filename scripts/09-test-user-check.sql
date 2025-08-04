-- Test User Check Script
-- ทดสอบการตรวจสอบผู้ใช้ใน database

-- 1. ตรวจสอบข้อมูลผู้ใช้ใน auth.users
SELECT 
  'auth.users' as table_name,
  COUNT(*) as total_users,
  COUNT(CASE WHEN email_confirmed_at IS NOT NULL THEN 1 END) as confirmed_users,
  COUNT(CASE WHEN email_confirmed_at IS NULL THEN 1 END) as unconfirmed_users
FROM auth.users;

-- 2. ตรวจสอบข้อมูลผู้ใช้ใน profiles
SELECT 
  'profiles' as table_name,
  COUNT(*) as total_profiles,
  COUNT(CASE WHEN role = 'user' THEN 1 END) as user_profiles,
  COUNT(CASE WHEN role = 'admin' THEN 1 END) as admin_profiles,
  COUNT(CASE WHEN role = 'librarian' THEN 1 END) as librarian_profiles
FROM profiles;

-- 3. ตรวจสอบผู้ใช้ที่ไม่มี profile
SELECT 
  'Users without profiles' as issue,
  u.id,
  u.email,
  u.created_at
FROM auth.users u
LEFT JOIN profiles p ON u.id = p.id
WHERE p.id IS NULL;

-- 4. ตรวจสอบ profiles ที่ไม่มี auth user
SELECT 
  'Profiles without auth users' as issue,
  p.id,
  p.email,
  p.full_name,
  p.created_at
FROM profiles p
LEFT JOIN auth.users u ON p.id = u.id
WHERE u.id IS NULL;

-- 5. แสดงข้อมูลผู้ใช้ล่าสุด
SELECT 
  'Recent auth.users' as source,
  id,
  email,
  email_confirmed_at,
  created_at
FROM auth.users 
ORDER BY created_at DESC 
LIMIT 5;

SELECT 
  'Recent profiles' as source,
  id,
  email,
  full_name,
  role,
  created_at
FROM profiles 
ORDER BY created_at DESC 
LIMIT 5;

-- 6. ทดสอบการค้นหาผู้ใช้ด้วยอีเมล
-- แทนที่ 'test@example.com' ด้วยอีเมลที่ต้องการทดสอบ
SELECT 
  'Test user lookup' as test,
  p.id,
  p.email,
  p.full_name,
  p.role,
  p.created_at
FROM profiles p
WHERE p.email = 'test@example.com';

-- 7. ตรวจสอบ RLS policies สำหรับ profiles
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

-- 8. ตรวจสอบ triggers สำหรับ auth.users
SELECT 
  trigger_name,
  event_manipulation,
  action_timing,
  action_statement
FROM information_schema.triggers 
WHERE trigger_schema = 'public' 
  AND event_object_table = 'users'
ORDER BY trigger_name; 