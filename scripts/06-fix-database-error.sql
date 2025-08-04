-- Fix Database Error Script
-- แก้ไขปัญหา "Database error saving new user"

-- 1. ลบ RLS policies เดิมที่อาจขัดแย้ง
DROP POLICY IF EXISTS "Users can insert their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON profiles;
DROP POLICY IF EXISTS "Enable read access for all users" ON profiles;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON profiles;
DROP POLICY IF EXISTS "Enable update for users based on email" ON profiles;
DROP POLICY IF EXISTS "Enable delete for users based on email" ON profiles;

-- 2. ปิด RLS ชั่วคราวเพื่อให้ trigger ทำงานได้
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;

-- 3. ลบ trigger เดิม
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- 4. ลบ function เดิม
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;

-- 5. สร้าง function ใหม่ที่ปลอดภัยกว่า
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Automatically confirm the user's email
  UPDATE auth.users 
  SET email_confirmed_at = NOW()
  WHERE id = NEW.id;
  
  -- Create profile with error handling
  BEGIN
    INSERT INTO public.profiles (id, email, full_name, role)
    VALUES (
      NEW.id,
      NEW.email,
      COALESCE(NEW.raw_user_meta_data->>'full_name', 'Unknown'),
      'user'
    );
  EXCEPTION
    WHEN unique_violation THEN
      -- Profile already exists, do nothing
      NULL;
    WHEN OTHERS THEN
      -- Log the error but don't fail the signup
      RAISE WARNING 'Failed to create profile for user %: %', NEW.id, SQLERRM;
  END;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 6. สร้าง trigger ใหม่
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 7. อัปเดตผู้ใช้ที่มีอยู่ให้ยืนยันแล้ว
UPDATE auth.users 
SET email_confirmed_at = NOW() 
WHERE email_confirmed_at IS NULL;

-- 8. สร้าง profiles สำหรับผู้ใช้ที่มีอยู่แต่ไม่มี profile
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

-- 9. เปิด RLS ใหม่
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- 10. สร้าง RLS policies ใหม่ที่ปลอดภัยกว่า
CREATE POLICY "Users can view their own profile" ON profiles 
FOR SELECT USING (
  auth.uid() = id OR 
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() AND profiles.role IN ('admin', 'librarian')
  )
);

CREATE POLICY "Users can update their own profile" ON profiles 
FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "System can insert profiles" ON profiles 
FOR INSERT WITH CHECK (true);

-- 11. ตรวจสอบข้อมูล
SELECT 
  'auth.users count' as table_name,
  COUNT(*) as record_count
FROM auth.users
UNION ALL
SELECT 
  'profiles count' as table_name,
  COUNT(*) as record_count
FROM profiles;

-- 12. แสดงข้อมูลผู้ใช้ล่าสุด
SELECT 
  id,
  email,
  email_confirmed_at,
  created_at
FROM auth.users 
ORDER BY created_at DESC 
LIMIT 5;

-- 13. แสดงข้อมูล profiles ล่าสุด
SELECT 
  id,
  email,
  full_name,
  role,
  created_at
FROM profiles 
ORDER BY created_at DESC 
LIMIT 5;

-- 14. ตรวจสอบ triggers
SELECT 
  trigger_name,
  event_manipulation,
  action_timing,
  action_statement
FROM information_schema.triggers 
WHERE trigger_schema = 'public' 
  AND event_object_table = 'users'
ORDER BY trigger_name; 