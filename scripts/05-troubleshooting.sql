-- Troubleshooting and Fix Script
-- รันไฟล์นี้เพื่อแก้ไขปัญหาต่างๆ

-- 1. ตรวจสอบและแก้ไข RLS Policies
-- ลบ policies เดิมและสร้างใหม่
DROP POLICY IF EXISTS "Users can insert their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON profiles;

-- สร้าง policies ใหม่
CREATE POLICY "Users can insert their own profile" ON profiles 
FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON profiles 
FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can view their own profile" ON profiles 
FOR SELECT USING (
  auth.uid() = id OR 
  EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role IN ('admin', 'librarian'))
);

-- 2. ตรวจสอบและแก้ไข Triggers
-- ลบ triggers เดิม
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_confirmation ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_sign_in ON auth.users;

-- ลบ functions เดิม
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS public.handle_new_user_confirmation() CASCADE;
DROP FUNCTION IF EXISTS public.allow_sign_in_without_confirmation() CASCADE;

-- สร้าง function ใหม่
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

-- สร้าง trigger ใหม่
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 3. อัปเดตผู้ใช้ที่มีอยู่ให้ยืนยันแล้ว
UPDATE auth.users 
SET email_confirmed_at = NOW() 
WHERE email_confirmed_at IS NULL;

-- 4. ตรวจสอบข้อมูลในตาราง
SELECT 
  'auth.users count' as table_name,
  COUNT(*) as record_count
FROM auth.users
UNION ALL
SELECT 
  'profiles count' as table_name,
  COUNT(*) as record_count
FROM profiles
UNION ALL
SELECT 
  'notifications count' as table_name,
  COUNT(*) as record_count
FROM notifications
UNION ALL
SELECT 
  'audit_logs count' as table_name,
  COUNT(*) as record_count
FROM audit_logs;

-- 5. แสดงข้อมูลผู้ใช้
SELECT 
  id,
  email,
  email_confirmed_at,
  created_at
FROM auth.users 
ORDER BY created_at DESC 
LIMIT 10;

-- 6. แสดงข้อมูล profiles
SELECT 
  id,
  email,
  full_name,
  role,
  created_at
FROM profiles 
ORDER BY created_at DESC 
LIMIT 10;

-- 7. ตรวจสอบ triggers ที่ทำงาน
SELECT 
  trigger_name,
  event_manipulation,
  action_timing,
  action_statement
FROM information_schema.triggers 
WHERE trigger_schema = 'public' 
  AND event_object_table IN ('users', 'profiles')
ORDER BY trigger_name;

-- 8. ตรวจสอบ functions
SELECT 
  routine_name,
  routine_type,
  data_type
FROM information_schema.routines 
WHERE routine_schema = 'public' 
  AND routine_name LIKE '%user%'
ORDER BY routine_name; 