-- =====================================================================
--  04 – NỐI LẠI DỮ LIỆU CŨ VÀO ĐỊA ĐIỂM MỚI (chạy SAU script 05)
--
--  Trước đó: 03_tach_du_lieu_cu.sql đã chuyển 3 bảng cũ sang backup_truoc_05,
--            script 05 đã nạp cities / locations / locations_image mới.
--
--  Script này:
--   1. Ghép địa điểm CŨ -> MỚI theo tên (không phân biệt hoa thường, bỏ khoảng trắng
--      đầu/cuối; chỉ ghép khi tên là duy nhất ở cả hai phía)
--   2. Chuyển mọi dòng phụ thuộc (đánh giá, yêu thích, lịch trình, nhiệm vụ, tag,
--      danh mục, thống kê...) sang location_id MỚI
--   3. Dòng tag / danh mục / thống kê của địa điểm cũ không ghép được -> bỏ
--      (đã có bản sao trong backup_truoc_05.bansao_*)
--   4. Dòng QUAN TRỌNG (đánh giá, lịch trình, nhiệm vụ...) không ghép được, hoặc
--      trỏ tới city_id không có trong dữ liệu mới -> HUỶ TOÀN BỘ và liệt kê ra
--   5. Nối lại khoá ngoại vào bảng mới trong public
--  Bảng cũ vẫn nằm trong backup_truoc_05 để đối chiếu; xoá sau bằng câu ở cuối file.
-- =====================================================================

BEGIN;

-- Bảng làm việc tạm (schema riêng, xoá ở cuối script)
DROP SCHEMA IF EXISTS ghep_tam CASCADE;
CREATE SCHEMA ghep_tam;

-- =====================================================================
-- CẤU HÌNH: địa điểm cũ KHÔNG trùng tên với dữ liệu 05 nhưng có dữ liệu quan trọng
-- =====================================================================
-- (a) Ghép thủ công: tên địa điểm CŨ -> tên địa điểm MỚI (có trong dữ liệu 05)
CREATE TABLE ghep_tam._ghep_thu_cong (ten_cu text, ten_moi text);
INSERT INTO ghep_tam._ghep_thu_cong (ten_cu, ten_moi) VALUES
  ('Tràng An',      'Quần thể Tràng An'),
  ('Hồ Xuân Hương', 'Quảng trường Lâm Viên');

-- (b) Giữ lại địa điểm cũ: chép sang bảng mới, GIỮ NGUYÊN UUID và ảnh cũ
--     (thêm dòng ngoài 375 địa điểm của dữ liệu 05)
CREATE TABLE ghep_tam._giu_lai (ten_cu text);
INSERT INTO ghep_tam._giu_lai (ten_cu) VALUES
  ('Hội An Lantern Café'),
  ('Nhà hàng Hải Sản Biển Xanh');
-- =====================================================================

CREATE TABLE ghep_tam._ghep_dia_diem AS
WITH cu AS (
  SELECT location_id, lower(btrim(location_name)) AS ten FROM backup_truoc_05.locations
), moi AS (
  SELECT location_id, lower(btrim(location_name)) AS ten FROM public.locations
), cu_duy_nhat AS (
  SELECT ten FROM cu GROUP BY ten HAVING count(*) = 1
), moi_duy_nhat AS (
  SELECT ten FROM moi GROUP BY ten HAVING count(*) = 1
)
SELECT cu.location_id AS old_id, moi.location_id AS new_id
FROM cu JOIN moi USING (ten)
WHERE ten IN (SELECT ten FROM cu_duy_nhat) AND ten IN (SELECT ten FROM moi_duy_nhat);

-- Kiểm tra cấu hình, rồi áp dụng ghép thủ công + giữ lại
DO $$
DECLARE r record; so_cu int; so_moi int; id_cu uuid;
BEGIN
  FOR r IN SELECT * FROM ghep_tam._giu_lai LOOP
    SELECT count(*) INTO so_cu FROM backup_truoc_05.locations WHERE lower(btrim(location_name)) = lower(btrim(r.ten_cu));
    IF so_cu <> 1 THEN
      RAISE EXCEPTION 'Giữ lại "%": tìm thấy % địa điểm cũ (cần đúng 1)', r.ten_cu, so_cu;
    END IF;
    SELECT o.location_id INTO id_cu FROM backup_truoc_05.locations o
      WHERE lower(btrim(o.location_name)) = lower(btrim(r.ten_cu));
    IF EXISTS (SELECT 1 FROM public.locations WHERE location_id = id_cu) THEN
      -- Lần chạy trước đã chép sang rồi: không chép lại
      RAISE NOTICE 'Giữ lại "%": đã có sẵn (cùng UUID cũ), bỏ qua', r.ten_cu;
      DELETE FROM ghep_tam._giu_lai WHERE ten_cu = r.ten_cu;
      CONTINUE;
    END IF;
    SELECT count(*) INTO so_moi FROM public.locations WHERE lower(btrim(location_name)) = lower(btrim(r.ten_cu));
    IF so_moi = 1 THEN
      -- Dữ liệu mới đã có địa điểm cùng tên: ghép vào đó thay vì chép thêm
      RAISE NOTICE 'Giữ lại "%": dữ liệu mới đã có cùng tên, chuyển sang ghép vào địa điểm đó', r.ten_cu;
      INSERT INTO ghep_tam._ghep_thu_cong (ten_cu, ten_moi) VALUES (r.ten_cu, r.ten_cu);
      DELETE FROM ghep_tam._giu_lai WHERE ten_cu = r.ten_cu;
    ELSIF so_moi > 1 THEN
      RAISE EXCEPTION 'Giữ lại "%": dữ liệu mới có % địa điểm cùng tên, hãy dùng ghép thủ công với tên cụ thể', r.ten_cu, so_moi;
    END IF;
  END LOOP;
  FOR r IN SELECT * FROM ghep_tam._ghep_thu_cong LOOP
    SELECT count(*) INTO so_cu  FROM backup_truoc_05.locations WHERE lower(btrim(location_name)) = lower(btrim(r.ten_cu));
    SELECT count(*) INTO so_moi FROM public.locations          WHERE lower(btrim(location_name)) = lower(btrim(r.ten_moi));
    IF so_cu <> 1 OR so_moi <> 1 THEN
      RAISE EXCEPTION 'Ghép thủ công "%" -> "%": tìm thấy % địa điểm cũ và % địa điểm mới (cần đúng 1 và 1)',
        r.ten_cu, r.ten_moi, so_cu, so_moi;
    END IF;
  END LOOP;

END $$;

INSERT INTO ghep_tam._ghep_dia_diem (old_id, new_id)
SELECT o.location_id, n.location_id
FROM ghep_tam._ghep_thu_cong g
JOIN backup_truoc_05.locations o ON lower(btrim(o.location_name)) = lower(btrim(g.ten_cu))
JOIN public.locations n          ON lower(btrim(n.location_name)) = lower(btrim(g.ten_moi))
WHERE NOT EXISTS (SELECT 1 FROM ghep_tam._ghep_dia_diem x WHERE x.old_id = o.location_id);

INSERT INTO public.locations (location_id, location_name, address, latitude, longitude, city_id,
                              open_time, close_time, min_price, max_price, currency, is_active,
                              deleted_at, create_at, update_at, base_reward_exp, base_reward_coin)
SELECT o.location_id, o.location_name, o.address, o.latitude, o.longitude, o.city_id,
       o.open_time, o.close_time, o.min_price, o.max_price, o.currency, o.is_active,
       o.deleted_at, o.create_at, o.update_at, o.base_reward_exp, o.base_reward_coin
FROM backup_truoc_05.locations o
JOIN ghep_tam._giu_lai g ON lower(btrim(o.location_name)) = lower(btrim(g.ten_cu));

-- Ảnh của địa điểm giữ lại: image_id mới nối tiếp sau dữ liệu 05
INSERT INTO public.locations_image (location_id, url, display_order, update_at, source_url, author, license, license_url)
SELECT i.location_id, i.url, i.display_order, i.update_at, i.source_url, i.author, i.license, i.license_url
FROM backup_truoc_05.locations_image i
JOIN backup_truoc_05.locations o ON o.location_id = i.location_id
JOIN ghep_tam._giu_lai g ON lower(btrim(o.location_name)) = lower(btrim(g.ten_cu))
ORDER BY i.image_id
ON CONFLICT (url) DO NOTHING;

DO $$
DECLARE
  r          record;
  u          record;
  khoa_sau_ghep text;
  n          int;
  ten_loi    text;
  van_de     text := '';
  bo_duoc    text[] := ARRAY['location_tags', 'location_categories', 'location_stats'];
  dieu_kien  text;
BEGIN
  IF (SELECT count(*) FROM public.locations) = 0 THEN
    RAISE EXCEPTION 'public.locations đang trống: hãy chạy script 05 trước.';
  END IF;

  -- Ghi lại các khoá ngoại đang trỏ vào bảng cũ, rồi tạm gỡ ra
  -- (nếu không, đổi sang UUID mới sẽ vi phạm khoá ngoại cũ)
  CREATE TABLE ghep_tam._khoa_ngoai AS
  SELECT c.conname, c.conrelid::regclass AS bang, c.confrelid::regclass AS tro_toi,
         a.attname AS cot, array_length(c.conkey, 1) AS so_cot,
         pg_get_constraintdef(c.oid) AS dinh_nghia
  FROM pg_constraint c
  JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
  WHERE c.contype = 'f'
    AND c.confrelid IN ('backup_truoc_05.cities'::regclass,
                        'backup_truoc_05.locations'::regclass,
                        'backup_truoc_05.locations_image'::regclass)
    AND c.connamespace <> 'backup_truoc_05'::regnamespace;

  FOR r IN SELECT * FROM ghep_tam._khoa_ngoai LOOP
    IF r.so_cot <> 1 THEN
      RAISE EXCEPTION 'Khoá ngoại nhiều cột chưa hỗ trợ: %.%', r.bang, r.conname;
    END IF;
    EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I', r.bang, r.conname);
  END LOOP;

  -- Bước 1-4: chuyển giá trị và kiểm tra
  FOR r IN SELECT * FROM ghep_tam._khoa_ngoai LOOP
    IF r.tro_toi = 'backup_truoc_05.locations'::regclass THEN
      -- Nhiều địa điểm cũ có thể ghép vào CÙNG một địa điểm mới (vd "Tràng An" và
      -- "Quần thể Tràng An"): bỏ các dòng sẽ trùng khoá duy nhất sau khi ghép, giữ 1 dòng
      FOR u IN
        SELECT i.indexrelid, array_agg(a.attname::text ORDER BY k.ord) AS cols
        FROM pg_index i
        CROSS JOIN LATERAL unnest(i.indkey::int2[]) WITH ORDINALITY AS k(attnum, ord)
        JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = k.attnum
        WHERE i.indrelid = r.bang AND i.indisunique
        GROUP BY i.indexrelid
      LOOP
        CONTINUE WHEN NOT (r.cot::text = ANY (u.cols));
        SELECT string_agg(CASE WHEN c = r.cot::text THEN format('coalesce(g.new_id, t.%I)', c)
                               ELSE format('t.%I', c) END, ', ')
          INTO khoa_sau_ghep FROM unnest(u.cols) AS c;
        EXECUTE format('WITH x AS (SELECT t.ctid AS dong, row_number() OVER (PARTITION BY %s '
                       'ORDER BY (g.old_id IS NOT NULL), t.ctid) AS stt '
                       'FROM %s t LEFT JOIN ghep_tam._ghep_dia_diem g ON g.old_id = t.%I) '
                       'DELETE FROM %s t USING x WHERE t.ctid = x.dong AND x.stt > 1',
                       khoa_sau_ghep, r.bang, r.cot, r.bang);
        GET DIAGNOSTICS n = ROW_COUNT;
        IF n > 0 THEN
          RAISE NOTICE 'Bỏ % dòng trùng ở % (% địa điểm cũ ghép vào cùng địa điểm mới)', n, r.bang, u.cols;
        END IF;
      END LOOP;

      EXECUTE format('UPDATE %s t SET %I = g.new_id FROM ghep_tam._ghep_dia_diem g WHERE t.%I = g.old_id',
                     r.bang, r.cot, r.cot);
      dieu_kien := format('t.%I IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.locations l WHERE l.location_id = t.%I)',
                          r.cot, r.cot);
    ELSIF r.tro_toi = 'backup_truoc_05.cities'::regclass THEN
      dieu_kien := format('t.%I IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.cities c WHERE c.city_id = t.%I)',
                          r.cot, r.cot);
    ELSE
      dieu_kien := format('t.%I IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.locations_image i WHERE i.image_id = t.%I)',
                          r.cot, r.cot);
    END IF;

    EXECUTE format('SELECT count(*) FROM %s t WHERE %s', r.bang, dieu_kien) INTO n;
    CONTINUE WHEN n = 0;

    IF r.tro_toi = 'backup_truoc_05.locations'::regclass AND r.bang::text = ANY (bo_duoc) THEN
      EXECUTE format('DELETE FROM %s t WHERE %s', r.bang, dieu_kien);
      RAISE NOTICE 'Bỏ % dòng %.% của địa điểm cũ không ghép được', n, r.bang, r.cot;
    ELSE
      IF r.tro_toi = 'backup_truoc_05.locations'::regclass THEN
        EXECUTE format('SELECT string_agg(DISTINCT o.location_name, '', '') FROM %s t '
                       'JOIN backup_truoc_05.locations o ON o.location_id = t.%I WHERE %s',
                       r.bang, r.cot, dieu_kien) INTO ten_loi;
      ELSE
        EXECUTE format('SELECT string_agg(DISTINCT t.%I::text, '', '') FROM %s t WHERE %s',
                       r.cot, r.bang, dieu_kien) INTO ten_loi;
      END IF;
      van_de := van_de || format(E'\n  - %s.%s: %s dòng (%s)', r.bang, r.cot, n, ten_loi);
    END IF;
  END LOOP;

  IF van_de <> '' THEN
    RAISE EXCEPTION E'Không ghép được, đã huỷ, DB giữ nguyên:%', van_de;
  END IF;

  -- Bước 5: nối lại khoá ngoại vào bảng mới (giữ nguyên ON DELETE/ON UPDATE)
  FOR r IN SELECT * FROM ghep_tam._khoa_ngoai LOOP
    EXECUTE format('ALTER TABLE %s ADD CONSTRAINT %I %s', r.bang, r.conname,
                   replace(r.dinh_nghia, 'backup_truoc_05.', 'public.'));
  END LOOP;

  SELECT count(*) INTO n FROM ghep_tam._ghep_dia_diem;
  RAISE NOTICE 'OK: ghép % / % địa điểm cũ sang dữ liệu mới (% địa điểm mới).',
    n, (SELECT count(*) FROM backup_truoc_05.locations), (SELECT count(*) FROM public.locations);
END $$;

DROP SCHEMA ghep_tam CASCADE;

COMMIT;

-- Xem địa điểm cũ KHÔNG ghép được (chỉ để đối chiếu):
/*
SELECT o.location_name, o.city_id
FROM backup_truoc_05.locations o
WHERE NOT EXISTS (SELECT 1 FROM public.locations n
                  WHERE lower(btrim(n.location_name)) = lower(btrim(o.location_name)))
ORDER BY 2, 1;
*/

-- Khi đã kiểm tra app chạy ổn, xoá bản sao lưu:
/*
DROP SCHEMA backup_truoc_05 CASCADE;
*/
