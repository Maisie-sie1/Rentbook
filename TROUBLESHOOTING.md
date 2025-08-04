# การแก้ไขปัญหา BookRentHub

## 🚨 ปัญหา "Failed to fetch"

### สาเหตุและวิธีแก้ไข

#### 1. **ปัญหาการตั้งค่า Environment Variables**

**สาเหตุ**: ไม่ได้ตั้งค่า Supabase URL และ API Key

**วิธีแก้**:
1. สร้างไฟล์ `.env.local` ในโฟลเดอร์หลักของโปรเจค
2. เพิ่มข้อมูลต่อไปนี้:

```bash
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
```

**วิธีหา Supabase URL และ API Key**:
1. ไปที่ **Supabase Dashboard**
2. เลือกโปรเจคของคุณ
3. ไปที่ **Settings** > **API**
4. คัดลอก **Project URL** และ **anon public** key

#### 2. **ปัญหาการเชื่อมต่อกับ Supabase**

**ตรวจสอบ**:
1. ตรวจสอบว่า Supabase URL ถูกต้อง
2. ตรวจสอบว่า API Key ถูกต้อง
3. ตรวจสอบว่าโปรเจค Supabase ยังใช้งานได้

**วิธีแก้**:
```bash
# รีสตาร์ท development server
npm run dev
```

#### 3. **ปัญหาการตั้งค่า CORS**

**วิธีแก้**:
1. ไปที่ **Supabase Dashboard** > **Settings** > **API**
2. ตรวจสอบ **Site URL** ว่าถูกต้อง
3. เพิ่ม domain ของคุณใน **Additional Redirect URLs**

## 🚨 ปัญหา "Foreign Key Constraint"

### สาเหตุ: การเพิ่มข้อมูลใน notifications/audit_logs โดยใช้ user_id ที่ไม่มีอยู่

**วิธีแก้**:
1. รันไฟล์ `scripts/05-troubleshooting.sql`
2. หรือลบข้อมูลที่มีปัญหา:

```sql
-- ลบข้อมูล notifications ที่มีปัญหา
DELETE FROM notifications WHERE user_id NOT IN (SELECT id FROM auth.users);

-- ลบข้อมูล audit_logs ที่มีปัญหา
DELETE FROM audit_logs WHERE user_id NOT IN (SELECT id FROM auth.users);
```

## 🚨 ปัญหา "Trigger Already Exists"

### วิธีแก้:
1. รันไฟล์ `scripts/04-fix-triggers.sql`
2. หรือรันไฟล์ `scripts/05-troubleshooting.sql`

## 🚨 ปัญหา "ข้อมูลไม่เข้า database เมื่อสมัครสมาชิก"

### สาเหตุ: ปัญหา RLS policies หรือ database triggers

### วิธีแก้:
1. รันไฟล์ `scripts/10-fix-registration-complete.sql` (แนะนำ - แก้ไขอย่างครอบคลุม)
2. หรือรันไฟล์ `scripts/08-simple-fix.sql` (แก้ไขพื้นฐาน)
3. หรือรันไฟล์ `scripts/07-fix-data-not-saving.sql` (หากไม่มี syntax error)
4. หรือรันไฟล์ `scripts/06-fix-database-error.sql`

## 🚨 ปัญหา "ไม่พบผู้ใช้ในระบบ"

### สาเหตุ: ผู้ใช้ไม่มีอยู่ใน profiles table

### วิธีแก้:
1. รันไฟล์ `scripts/09-test-user-check.sql` เพื่อตรวจสอบข้อมูล
2. ตรวจสอบว่าผู้ใช้มีอยู่ใน auth.users และ profiles
3. หากไม่มี profile ให้รัน `scripts/08-simple-fix.sql` เพื่อสร้าง profiles

## 🚨 ปัญหา "Database error saving new user"

### สาเหตุ: ปัญหาในการสร้าง profile หรือ RLS policies

### วิธีแก้:
1. รันไฟล์ `scripts/06-fix-database-error.sql`
2. หรือตรวจสอบ RLS Policies และ Database Triggers
3. หรือรันไฟล์ `scripts/05-troubleshooting.sql`

## 🚨 ปัญหา "Profile ไม่ถูกสร้าง"

### วิธีแก้:
1. ตรวจสอบ RLS Policies
2. ตรวจสอบ Database Triggers
3. รันไฟล์ `scripts/05-troubleshooting.sql`

## 📋 ลำดับการแก้ไขปัญหา

### ขั้นตอนที่ 1: ตั้งค่า Environment Variables
```bash
# สร้างไฟล์ .env.local
touch .env.local

# เพิ่มข้อมูล Supabase
echo "NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co" >> .env.local
echo "NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here" >> .env.local
```

### ขั้นตอนที่ 2: รัน SQL Scripts ตามลำดับ
```sql
-- 1. โครงสร้างฐานข้อมูล
scripts/01-create-tables.sql

-- 2. ข้อมูลตัวอย่าง
scripts/02-seed-data.sql

-- 3. ปิดการยืนยันอีเมล
scripts/03-disable-email-confirmation.sql

-- 4. แก้ไขปัญหา trigger (หากมีปัญหา)
scripts/04-fix-triggers.sql

-- 5. แก้ไขปัญหาทั่วไป
scripts/05-troubleshooting.sql

-- 6. แก้ไขปัญหา database error (หากมีปัญหา)
scripts/06-fix-database-error.sql

-- 7. แก้ไขปัญหาข้อมูลไม่เข้า database (หากมีปัญหา)
scripts/08-simple-fix.sql

-- 8. ทดสอบการตรวจสอบผู้ใช้ใน database (หากมีปัญหา)
scripts/09-test-user-check.sql

-- 9. แก้ไขปัญหาสมัครสมาชิกแล้วไม่เพิ่มลง database (หากมีปัญหา)
scripts/10-fix-registration-complete.sql
```

### ขั้นตอนที่ 3: ตรวจสอบการทำงาน
```bash
# รีสตาร์ท development server
npm run dev

# ตรวจสอบ console errors
# เปิด Developer Tools > Console
```

## 🔍 การตรวจสอบปัญหา

### 1. ตรวจสอบ Environment Variables
```javascript
// ใน browser console
console.log(process.env.NEXT_PUBLIC_SUPABASE_URL);
console.log(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
```

### 2. ตรวจสอบการเชื่อมต่อ Supabase
```javascript
// ใน browser console
import { supabase } from '@/lib/supabase';
supabase.auth.getSession().then(console.log);
```

### 3. ตรวจสอบใน Supabase Dashboard
1. **Database** > **Tables** - ดูว่าตารางถูกสร้างแล้ว
2. **Authentication** > **Users** - ดูว่าผู้ใช้ถูกสร้างแล้ว
3. **SQL Editor** - รันคำสั่งตรวจสอบ

## 📞 การขอความช่วยเหลือ

### ข้อมูลที่ต้องเตรียม:
1. **Error Message**: ข้อความข้อผิดพลาดที่ได้รับ
2. **Supabase URL**: URL ของโปรเจค Supabase
3. **Browser Console**: ข้อผิดพลาดใน Developer Tools
4. **SQL Scripts**: ไฟล์ที่รันแล้ว

### ตัวอย่างการรายงานปัญหา:
```
ปัญหา: Failed to fetch
Supabase URL: https://xxx.supabase.co
Error: TypeError: Failed to fetch
Console: [แสดงข้อผิดพลาดจาก console]
```

## ✅ ตรวจสอบหลังแก้ไข

### 1. ทดสอบการสมัครสมาชิก
- ไปที่ `/register`
- กรอกข้อมูลและสมัครสมาชิก
- ตรวจสอบว่าสร้าง profile สำเร็จ

### 2. ทดสอบการเข้าสู่ระบบ
- ไปที่ `/login`
- กรอกอีเมลและรหัสผ่าน
- ตรวจสอบว่าเข้าสู่ระบบสำเร็จ

### 3. ตรวจสอบใน Supabase Dashboard
- **Database** > **Tables** > **profiles** - ดูข้อมูลผู้ใช้
- **Authentication** > **Users** - ดูผู้ใช้ที่สมัครสมาชิก
- **Database** > **Tables** > **notifications** - ดูการแจ้งเตือน

---

**หมายเหตุ**: หากยังมีปัญหา กรุณาแจ้งข้อความข้อผิดพลาดที่ได้รับมาพร้อมกับข้อมูลข้างต้น 