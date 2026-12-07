-- =====================================================================
--  02 – STORAGE: bucket public "images" cho ảnh địa điểm
--  Chạy trong SQL Editor của project MỚI, sau 01_schema.sql.
--  Bucket public => ảnh đọc được qua
--    https://<project-ref>.supabase.co/storage/v1/object/public/images/<tên file>
--  mà không cần policy đọc. Việc upload làm trong Dashboard (Storage) hoặc bằng service_role key.
-- =====================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('images', 'images', true, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE SET public = true;

-- Kiểm tra
SELECT id, public FROM storage.buckets WHERE id = 'images';
