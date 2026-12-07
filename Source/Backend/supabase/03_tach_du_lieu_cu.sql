-- =====================================================================
--  03 – TÁCH DỮ LIỆU ĐỊA ĐIỂM CŨ RA (chạy TRƯỚC script 05)
--  (sinh tự động bởi scripts/build_supabase_schema.py)
--
--  Dùng khi DB đã có cities/locations/locations_image từ trước mà có dữ liệu
--  khác (đánh giá, yêu thích, lịch trình, nhiệm vụ...) đang trỏ vào.
--   1. Sao lưu bản sao mọi bảng phụ thuộc vào schema backup_truoc_05 (bansao_*)
--   2. CHUYỂN nguyên 3 bảng cũ sang backup_truoc_05 (không xoá dòng nào);
--      khoá ngoại của bảng phụ thuộc tạm thời trỏ theo bảng cũ
--   3. Tạo lại cities / locations / locations_image TRỐNG trong public
--  => Script 05 chạy nguyên văn. Sau đó chạy 04_noi_lai_sau_05.sql.
--  Nên TẮT backend trong lúc chạy 03 -> 05 -> 04.
-- =====================================================================

BEGIN;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'backup_truoc_05') THEN
    RAISE EXCEPTION 'Schema backup_truoc_05 đã tồn tại: script 03 đã chạy rồi, không chạy lại.';
  END IF;
END $$;

CREATE SCHEMA backup_truoc_05;

-- 1. Bản sao dữ liệu các bảng phụ thuộc (để khôi phục nếu cần)
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT DISTINCT cl.relname
    FROM pg_constraint c
    JOIN pg_class cl ON cl.oid = c.conrelid
    WHERE c.contype = 'f'
      AND c.confrelid IN ('public.cities'::regclass, 'public.locations'::regclass, 'public.locations_image'::regclass)
      AND c.conrelid NOT IN ('public.cities'::regclass, 'public.locations'::regclass, 'public.locations_image'::regclass)
  LOOP
    EXECUTE format('CREATE TABLE backup_truoc_05.%I AS TABLE public.%I', 'bansao_' || r.relname, r.relname);
  END LOOP;
END $$;

-- 2. Chuyển nguyên 3 bảng cũ (kèm sequence, index, ràng buộc) sang schema sao lưu
ALTER TABLE public.locations_image SET SCHEMA backup_truoc_05;
ALTER TABLE public.locations       SET SCHEMA backup_truoc_05;
ALTER TABLE public.cities          SET SCHEMA backup_truoc_05;

-- 3. Tạo lại 3 bảng trống (cùng cấu trúc với 01_schema.sql)

CREATE TABLE IF NOT EXISTS cities (
	city_id SERIAL NOT NULL, 
	city_name VARCHAR(255) NOT NULL, 
	region VARCHAR(100) NOT NULL, 
	country VARCHAR(100) DEFAULT 'VIETNAM' NOT NULL, 
	description VARCHAR(255), 
	image_url VARCHAR(500), 
	image_source_url TEXT, 
	image_author TEXT, 
	image_license VARCHAR(100), 
	latitude NUMERIC(10, 6) NOT NULL, 
	longitude NUMERIC(10, 6) NOT NULL, 
	is_active BOOLEAN DEFAULT TRUE NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (city_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS ix_cities_city_name ON cities (city_name);

CREATE TABLE IF NOT EXISTS locations (
	location_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	location_name VARCHAR(255) NOT NULL, 
	address VARCHAR(500), 
	latitude NUMERIC(10, 6) NOT NULL, 
	longitude NUMERIC(10, 6) NOT NULL, 
	city_id INTEGER NOT NULL, 
	open_time TIME WITHOUT TIME ZONE NOT NULL, 
	close_time TIME WITHOUT TIME ZONE NOT NULL, 
	min_price NUMERIC(18, 2) NOT NULL, 
	max_price NUMERIC(18, 2) NOT NULL, 
	currency currencyenum DEFAULT 'VND' NOT NULL, 
	is_active BOOLEAN DEFAULT TRUE NOT NULL, 
	deleted_at TIMESTAMP WITHOUT TIME ZONE, 
	create_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	update_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (location_id), 
	CONSTRAINT uq_location_coord UNIQUE (latitude, longitude), 
	FOREIGN KEY(city_id) REFERENCES cities (city_id)
);

CREATE INDEX IF NOT EXISTS ix_locations_city_id ON locations (city_id);

CREATE INDEX IF NOT EXISTS ix_locations_location_name ON locations (location_name);

CREATE TABLE IF NOT EXISTS locations_image (
	image_id SERIAL NOT NULL, 
	location_id UUID NOT NULL, 
	url VARCHAR(500) NOT NULL, 
	display_order INTEGER DEFAULT 1 NOT NULL, 
	update_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	source_url TEXT, 
	author TEXT, 
	license VARCHAR(100), 
	license_url TEXT, 
	PRIMARY KEY (image_id), 
	FOREIGN KEY(location_id) REFERENCES locations (location_id), 
	UNIQUE (url)
);

CREATE INDEX IF NOT EXISTS ix_locations_image_location_id ON locations_image (location_id);

ALTER TABLE locations ADD COLUMN IF NOT EXISTS BASE_REWARD_EXP INT NOT NULL DEFAULT 10 CHECK (BASE_REWARD_EXP >= 0);

ALTER TABLE locations ADD COLUMN IF NOT EXISTS BASE_REWARD_COIN INT NOT NULL DEFAULT 10 CHECK (BASE_REWARD_COIN >= 0);

ALTER TABLE public.cities ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.locations_image ENABLE ROW LEVEL SECURITY;

COMMIT;

