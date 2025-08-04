-- Seed data for BookRentHub

-- Insert categories
INSERT INTO categories (name, description) VALUES
('นิยาย', 'หนังสือนิยายและเรื่องสั้น'),
('วิทยาศาสตร์', 'หนังสือวิทยาศาสตร์และเทคโนโลยี'),
('ประวัติศาสตร์', 'หนังสือประวัติศาสตร์และโบราณคดี'),
('ศิลปะ', 'หนังสือศิลปะและการออกแบบ'),
('ธุรกิจ', 'หนังสือธุรกิจและการจัดการ'),
('สุขภาพ', 'หนังสือสุขภาพและการแพทย์'),
('การเดินทาง', 'หนังสือท่องเที่ยวและคู่มือการเดินทาง'),
('ปรัชญา', 'หนังสือปรัชญาและศาสนา'),
('การศึกษา', 'หนังสือการศึกษาและตำราเรียน'),
('เด็กและเยาวชน', 'หนังสือสำหรับเด็กและเยาวชน')
ON CONFLICT (name) DO NOTHING;

-- Insert books
INSERT INTO books (title, author, description, isbn, category_id, total_copies, available_copies) VALUES
('ห้าสิบปีแห่งการเปลี่ยนแปลง', 'สมชาย ใจดี', 'หนังสือที่เล่าถึงการเปลี่ยนแปลงของสังคมไทยในช่วง 50 ปีที่ผ่านมา', '978-616-123-456-7', (SELECT id FROM categories WHERE name = 'ประวัติศาสตร์'), 3, 3),
('การเขียนโปรแกรมด้วย Python', 'ดร.วิชัย เทคโนโลยี', 'คู่มือการเขียนโปรแกรม Python สำหรับผู้เริ่มต้น', '978-616-123-457-4', (SELECT id FROM categories WHERE name = 'วิทยาศาสตร์'), 5, 5),
('ศิลปะแห่งการขาย', 'นางสาวขายดี ใจกล้า', 'เทคนิคและกลยุทธ์การขายที่ได้ผล', '978-616-123-458-1', (SELECT id FROM categories WHERE name = 'ธุรกิจ'), 2, 2),
('สุขภาพดีด้วยอาหารไทย', 'คุณหมอสมศรี ใจดี', 'สูตรอาหารไทยเพื่อสุขภาพที่ดี', '978-616-123-459-8', (SELECT id FROM categories WHERE name = 'สุขภาพ'), 4, 4),
('การเดินทางในประเทศไทย', 'นักเดินทาง ใจกล้า', 'คู่มือการเดินทางในประเทศไทย', '978-616-123-460-4', (SELECT id FROM categories WHERE name = 'การเดินทาง'), 3, 3),
('นิทานพื้นบ้านไทย', 'ปู่ย่า ตายาย', 'นิทานพื้นบ้านไทยที่สืบทอดกันมา', '978-616-123-461-1', (SELECT id FROM categories WHERE name = 'เด็กและเยาวชน'), 6, 6),
('ปรัชญาชีวิต', 'อาจารย์ปัญญา ใจดี', 'ปรัชญาชีวิตและการใช้ชีวิตอย่างมีความหมาย', '978-616-123-462-8', (SELECT id FROM categories WHERE name = 'ปรัชญา'), 2, 2),
('ศิลปะการวาดภาพ', 'ศิลปิน ใจกล้า', 'เทคนิคการวาดภาพและการใช้สี', '978-616-123-463-5', (SELECT id FROM categories WHERE name = 'ศิลปะ'), 3, 3),
('คณิตศาสตร์สำหรับเด็ก', 'ครูสอนดี ใจดี', 'หนังสือคณิตศาสตร์สำหรับเด็กประถม', '978-616-123-464-2', (SELECT id FROM categories WHERE name = 'การศึกษา'), 5, 5),
('การจัดการธุรกิจสมัยใหม่', 'ดร.ธุรกิจ ใจกล้า', 'แนวคิดการจัดการธุรกิจในยุคดิจิทัล', '978-616-123-465-9', (SELECT id FROM categories WHERE name = 'ธุรกิจ'), 4, 4)
ON CONFLICT DO NOTHING;

-- Insert sample admin user (this should be created through the app, but for demo purposes)
-- Note: In a real application, admin users should be created through the application
-- This is just for demonstration

-- Insert sample notifications (commented out - will be created by triggers when users sign up)
-- INSERT INTO notifications (user_id, title, message, type) VALUES
-- ('00000000-0000-0000-0000-000000000001', 'ยินดีต้อนรับ', 'ยินดีต้อนรับสู่ BookRentHub!', 'success'),
-- ('00000000-0000-0000-0000-000000000001', 'หนังสือใหม่', 'มีหนังสือใหม่เข้ามาในระบบแล้ว', 'info'),
-- ('00000000-0000-0000-0000-000000000002', 'การยืมหนังสือ', 'คุณได้ยืมหนังสือเรียบร้อยแล้ว', 'success')
-- ON CONFLICT DO NOTHING;

-- Insert sample audit logs (commented out - will be created by triggers when actions occur)
-- INSERT INTO audit_logs (user_id, action, table_name, record_id, old_values, new_values) VALUES
-- ('00000000-0000-0000-0000-000000000001', 'CREATE', 'profiles', '00000000-0000-0000-0000-000000000001', NULL, '{"email": "admin@bookrenthub.com", "full_name": "Admin User", "role": "admin"}'),
-- ('00000000-0000-0000-0000-000000000002', 'CREATE', 'profiles', '00000000-0000-0000-0000-000000000002', NULL, '{"email": "user@bookrenthub.com", "full_name": "Regular User", "role": "user"}'),
-- ('00000000-0000-0000-0000-000000000001', 'INSERT', 'books', '00000000-0000-0000-0000-000000000001', NULL, '{"title": "ห้าสิบปีแห่งการเปลี่ยนแปลง", "author": "สมชาย ใจดี"}')
-- ON CONFLICT DO NOTHING;

-- Create function to log audit events
CREATE OR REPLACE FUNCTION log_audit_event()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO audit_logs (user_id, action, table_name, record_id, new_values)
    VALUES (auth.uid(), 'INSERT', TG_TABLE_NAME, NEW.id, to_jsonb(NEW));
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO audit_logs (user_id, action, table_name, record_id, old_values, new_values)
    VALUES (auth.uid(), 'UPDATE', TG_TABLE_NAME, NEW.id, to_jsonb(OLD), to_jsonb(NEW));
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO audit_logs (user_id, action, table_name, record_id, old_values)
    VALUES (auth.uid(), 'DELETE', TG_TABLE_NAME, OLD.id, to_jsonb(OLD));
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create triggers for audit logging (only on important tables)
CREATE TRIGGER audit_profiles_trigger
  AFTER INSERT OR UPDATE OR DELETE ON profiles
  FOR EACH ROW EXECUTE FUNCTION log_audit_event();

CREATE TRIGGER audit_books_trigger
  AFTER INSERT OR UPDATE OR DELETE ON books
  FOR EACH ROW EXECUTE FUNCTION log_audit_event();

CREATE TRIGGER audit_rentals_trigger
  AFTER INSERT OR UPDATE OR DELETE ON rentals
  FOR EACH ROW EXECUTE FUNCTION log_audit_event();

-- Create function to send notifications
CREATE OR REPLACE FUNCTION send_notification(
  p_user_id UUID,
  p_title TEXT,
  p_message TEXT,
  p_type TEXT DEFAULT 'info'
)
RETURNS VOID AS $$
BEGIN
  INSERT INTO notifications (user_id, title, message, type)
  VALUES (p_user_id, p_title, p_message, p_type);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to send welcome notification when user signs up
CREATE OR REPLACE FUNCTION send_welcome_notification()
RETURNS TRIGGER AS $$
BEGIN
  PERFORM send_notification(
    NEW.id,
    'ยินดีต้อนรับสู่ BookRentHub!',
    'ขอบคุณที่สมัครสมาชิกกับเรา คุณสามารถเริ่มยืมหนังสือได้เลย',
    'success'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to send welcome notification
CREATE TRIGGER send_welcome_notification_trigger
  AFTER INSERT ON profiles
  FOR EACH ROW EXECUTE FUNCTION send_welcome_notification();

-- Create function to check overdue books and send notifications
CREATE OR REPLACE FUNCTION check_overdue_books()
RETURNS VOID AS $$
DECLARE
  overdue_rental RECORD;
BEGIN
  FOR overdue_rental IN 
    SELECT r.id, r.user_id, r.due_date, b.title
    FROM rentals r
    JOIN books b ON r.book_id = b.id
    WHERE r.due_date < CURRENT_DATE 
    AND r.return_date IS NULL
    AND r.status = 'borrowed'
  LOOP
    -- Update status to overdue
    UPDATE rentals 
    SET status = 'overdue'
    WHERE id = overdue_rental.id;
    
    -- Send notification
    PERFORM send_notification(
      overdue_rental.user_id,
      'หนังสือค้างส่ง',
      'หนังสือ "' || overdue_rental.title || '" ค้างส่งแล้ว กรุณาส่งคืนโดยเร็ว',
      'warning'
    );
  END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a scheduled job to check overdue books (this would be set up in Supabase dashboard)
-- For now, we'll create a function that can be called manually
CREATE OR REPLACE FUNCTION daily_maintenance()
RETURNS VOID AS $$
BEGIN
  -- Check and update overdue books
  PERFORM check_overdue_books();
  
  -- Log the maintenance run
  INSERT INTO audit_logs (action, table_name, new_values)
  VALUES ('MAINTENANCE', 'system', '{"maintenance_type": "daily", "timestamp": "' || NOW() || '"}');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
