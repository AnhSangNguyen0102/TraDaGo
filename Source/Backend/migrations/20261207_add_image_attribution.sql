-- Lưu nguồn, tác giả và giấy phép của ảnh lấy từ Wikimedia Commons
-- (giấy phép CC BY / CC BY-SA bắt buộc ghi công tác giả khi hiển thị).

ALTER TABLE locations_image
    ADD COLUMN IF NOT EXISTS source_url  TEXT NULL,
    ADD COLUMN IF NOT EXISTS author      TEXT NULL,
    ADD COLUMN IF NOT EXISTS license     VARCHAR(100) NULL,
    ADD COLUMN IF NOT EXISTS license_url TEXT NULL;

ALTER TABLE cities
    ADD COLUMN IF NOT EXISTS image_source_url TEXT NULL,
    ADD COLUMN IF NOT EXISTS image_author     TEXT NULL,
    ADD COLUMN IF NOT EXISTS image_license    VARCHAR(100) NULL;
