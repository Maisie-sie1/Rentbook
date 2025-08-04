-- Check Current Status Script
-- ตรวจสอบสถานะปัจจุบันของระบบ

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
  COUNT(CASE WHEN role = 'librarian' THEN 1 END) as librarian_profiles,
  COUNT(CASE WHEN status = 'active' THEN 1 END) as active_profiles,
  COUNT(CASE WHEN status = 'inactive' THEN 1 END) as inactive_profiles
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
  status,
  created_at
FROM profiles 
ORDER BY created_at DESC 
LIMIT 5;

-- 6. ตรวจสอบ triggers
SELECT 
  trigger_name,
  event_manipulation,
  action_timing,
  action_statement
FROM information_schema.triggers 
WHERE trigger_schema = 'public' 
  AND event_object_table = 'users'
ORDER BY trigger_name;

-- 7. ตรวจสอบ functions
SELECT 
  routine_name,
  routine_type,
  data_type
FROM information_schema.routines 
WHERE routine_schema = 'public' 
  AND routine_name LIKE '%user%'
ORDER BY routine_name;

-- 8. ตรวจสอบ RLS policies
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

-- 9. ตรวจสอบ RLS status
SELECT 
  schemaname,
  tablename,
  rowsecurity
FROM pg_tables 
WHERE tablename = 'profiles';

-- 10. ทดสอบการสร้าง profile ใหม่
-- แทนที่ 'test@example.com' ด้วยอีเมลที่ต้องการทดสอบ
SELECT 
  'Test profile creation' as test,
  p.id,
  p.email,
  p.full_name,
  p.role,
  p.status,
  p.created_at
FROM profiles p
WHERE p.email = 'test@example.com';

-- 11. ตรวจสอบ notifications
SELECT 
  'notifications' as table_name,
  COUNT(*) as total_notifications
FROM notifications;

-- 12. ตรวจสอบ audit_logs
SELECT 
  'audit_logs' as table_name,
  COUNT(*) as total_logs
FROM audit_logs; 