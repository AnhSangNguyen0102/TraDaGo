"""Tìm ảnh trên Wikimedia Commons, nén WebP, upload lên Supabase Storage và ghi vào DB.

Áp dụng cho:
  - locations thuộc danh mục tham quan/di tích (giống điều kiện fallback của API)
      -> bucket `locations`, bảng `locations_image` (kèm tác giả + giấy phép)
  - cities chưa có ảnh bìa (tuỳ chọn --cities)
      -> bucket `cities`, cột `cities.image_url`

Chuẩn bị:
  - Chạy migration migrations/20261207_add_image_attribution.sql trên Supabase
  - Thêm vào Backend/.env:  SUPABASE_SERVICE_ROLE_KEY=...   (Project Settings > API)
    Key này có toàn quyền, KHÔNG được đưa vào frontend hay commit lên git.

Quy trình (trong thư mục Source/Backend/database_seeding):
  1) python upload_location_images.py fetch [--per-location 3] [--cities] [--city "Huế"] [--limit 10]
       -> output/image_candidates.csv (chỉ tìm kiếm, KHÔNG tải/ghi gì)
  2) Mở CSV, xem từng source_url, XOÁ các dòng ảnh sai địa điểm / chất lượng kém
  3) python upload_location_images.py apply output/image_candidates.csv
       -> tải ảnh, nén WebP, upload, ghi DB. Chạy lại an toàn (bỏ qua ảnh đã có).
"""

from __future__ import annotations

import argparse
import hashlib
import io
import sys
import time
from pathlib import Path

from seed_common import OUTPUT_DIR, USER_AGENT, get_engine, read_csv, require_env, write_csv

import httpx
from PIL import Image
from sqlalchemy import text

from services.external_image_service import (
    WIKIMEDIA_COMMONS_API,
    _metadata_value,
    is_external_image_category_eligible,
)

DEFAULT_CSV = OUTPUT_DIR / "image_candidates.csv"
# Wikimedia chỉ phục vụ thumbnail ở các kích thước chuẩn (…, 960, 1280, 1920)
THUMB_WIDTH = 1280
MIN_SOURCE_WIDTH = 800
WEBP_QUALITY = 80
DOWNLOAD_DELAY_SECONDS = 1.0
ALLOWED_LICENSE_PREFIXES = ("cc by", "cc0", "public domain", "pd")
EXCLUDED_TITLE_WORDS = ("map", "bản đồ", "logo", "flag", "cờ", "plan", "diagram", "coat of arms", "locator")

CSV_FIELDS = [
    "kind", "target_id", "city", "name", "rank", "commons_title", "width", "height",
    "author", "license", "license_url", "source_url", "image_url",
]


# ---------------------------------------------------------------------------
# Wikimedia Commons
# ---------------------------------------------------------------------------

def search_commons(client: httpx.Client, query: str, wanted: int) -> list[dict]:
    params = {
        "action": "query",
        "format": "json",
        "formatversion": 2,
        "generator": "search",
        "gsrsearch": query,
        "gsrnamespace": 6,
        "gsrlimit": 20,
        "prop": "imageinfo",
        "iiprop": "url|mime|size|extmetadata",
        "iiurlwidth": THUMB_WIDTH,
        "iiextmetadatalanguage": "en",
        "iiextmetadatafilter": "Artist|Credit|LicenseShortName|LicenseUrl",
    }
    try:
        resp = client.get(WIKIMEDIA_COMMONS_API, params=params)
        resp.raise_for_status()
    except httpx.HTTPError as exc:
        hint = " (kiểm tra SEED_USER_AGENT)" if "403" in str(exc) else ""
        print(f"  ! Lỗi tìm '{query}': {exc.__class__.__name__}{hint}")
        return []
    pages = resp.json().get("query", {}).get("pages", [])
    pages = sorted(pages, key=lambda p: p.get("index", 0))  # giữ thứ tự liên quan

    found = []
    for page in pages:
        info = (page.get("imageinfo") or [{}])[0]
        title = str(page.get("title", "")).removeprefix("File:")
        if info.get("mime") not in {"image/jpeg", "image/png", "image/webp"}:
            continue
        if (info.get("width") or 0) < MIN_SOURCE_WIDTH:
            continue
        if any(w in title.casefold() for w in EXCLUDED_TITLE_WORDS):
            continue
        meta = info.get("extmetadata") or {}
        license_name = _metadata_value(meta, "LicenseShortName") or ""
        if not license_name.casefold().startswith(ALLOWED_LICENSE_PREFIXES):
            continue
        found.append({
            "commons_title": title,
            "width": info.get("width"),
            "height": info.get("height"),
            "author": (_metadata_value(meta, "Artist") or _metadata_value(meta, "Credit") or "Unknown")[:300],
            "license": license_name[:100],
            "license_url": _metadata_value(meta, "LicenseUrl") or "",
            "source_url": info.get("descriptionurl"),
            "image_url": info.get("thumburl") or info.get("url"),
        })
        if len(found) >= wanted:
            break
    return found


# ---------------------------------------------------------------------------
# Supabase Storage (REST API)
# ---------------------------------------------------------------------------

class Storage:
    def __init__(self, supabase_url: str, service_key: str) -> None:
        self.base = supabase_url.rstrip("/") + "/storage/v1"
        self.public_base = self.base + "/object/public"
        self.client = httpx.Client(
            timeout=60.0,
            headers={"Authorization": f"Bearer {service_key}", "apikey": service_key},
        )

    def ensure_public_bucket(self, bucket: str) -> None:
        if self.client.get(f"{self.base}/bucket/{bucket}").status_code == 200:
            return
        resp = self.client.post(
            f"{self.base}/bucket",
            json={
                "id": bucket,
                "name": bucket,
                "public": True,
                "file_size_limit": 5 * 1024 * 1024,
                "allowed_mime_types": ["image/webp", "image/jpeg", "image/png"],
            },
        )
        if resp.status_code not in (200, 201):
            sys.exit(f"Không tạo được bucket '{bucket}': {resp.status_code} {resp.text}")
        print(f"Đã tạo bucket public '{bucket}'")

    def upload(self, bucket: str, path: str, data: bytes) -> str:
        resp = self.client.post(
            f"{self.base}/object/{bucket}/{path}",
            content=data,
            headers={"Content-Type": "image/webp", "x-upsert": "true", "cache-control": "max-age=31536000"},
        )
        if resp.status_code not in (200, 201):
            raise RuntimeError(f"Upload lỗi {resp.status_code}: {resp.text[:200]}")
        return f"{self.public_base}/{bucket}/{path}"


def download_as_webp(client: httpx.Client, url: str) -> bytes:
    for attempt in range(4):
        resp = client.get(url, follow_redirects=True)
        if resp.status_code == 429:
            delay = int(resp.headers.get("retry-after", "10") or 10)
            time.sleep(min(delay, 60) * (attempt + 1))
            continue
        resp.raise_for_status()
        break
    else:
        raise RuntimeError("Wikimedia trả về 429 quá nhiều lần")

    img = Image.open(io.BytesIO(resp.content))
    img = img.convert("RGB")
    img.thumbnail((THUMB_WIDTH, THUMB_WIDTH * 2))
    out = io.BytesIO()
    img.save(out, format="WEBP", quality=WEBP_QUALITY, method=6)
    return out.getvalue()


# ---------------------------------------------------------------------------
# Commands
# ---------------------------------------------------------------------------

def load_location_targets(conn, city: str | None, limit: int | None) -> list[dict]:
    sql = """
        SELECT l.location_id, l.location_name, c.city_name,
               COALESCE(ARRAY_AGG(DISTINCT cat.category_name)
                        FILTER (WHERE cat.category_name IS NOT NULL), '{}') AS categories,
               (SELECT COUNT(*) FROM locations_image li WHERE li.location_id = l.location_id) AS image_count,
               EXISTS (SELECT 1 FROM business_location b WHERE b.location_id = l.location_id) AS is_business
        FROM locations l
        JOIN cities c ON c.city_id = l.city_id
        LEFT JOIN location_categories lc ON lc.location_id = l.location_id
        LEFT JOIN categories cat ON cat.category_id = lc.category_id
        WHERE l.deleted_at IS NULL AND l.is_active
    """
    params: dict = {}
    if city:
        sql += " AND c.city_name = :city"
        params["city"] = city
    sql += " GROUP BY l.location_id, l.location_name, c.city_name ORDER BY c.city_name, l.location_name"
    rows = [dict(r._mapping) for r in conn.execute(text(sql), params)]
    # Địa điểm của doanh nghiệp phải dùng ảnh do chủ sở hữu cung cấp
    rows = [r for r in rows if not r["is_business"] and is_external_image_category_eligible(r["categories"])]
    return rows[:limit] if limit else rows


def cmd_fetch(args: argparse.Namespace) -> None:
    client = httpx.Client(timeout=20.0, headers={"User-Agent": USER_AGENT})
    rows: list[dict] = []

    with get_engine().connect() as conn:
        locations = load_location_targets(conn, args.city, args.limit)
        cities = []
        if args.cities:
            sql = "SELECT city_id, city_name FROM cities WHERE (image_url IS NULL OR image_url = '')"
            params = {}
            if args.city:
                sql += " AND city_name = :city"
                params["city"] = args.city
            cities = [dict(r._mapping) for r in conn.execute(text(sql), params)]

    for c in cities:
        hits = search_commons(client, f"{c['city_name']} Vietnam", 1)
        for rank, h in enumerate(hits, 1):
            rows.append({"kind": "city", "target_id": c["city_id"], "city": c["city_name"],
                         "name": c["city_name"], "rank": rank, **h})
        print(f"[city] {c['city_name']}: {len(hits)} ảnh")
        time.sleep(0.5)

    for i, loc in enumerate(locations, 1):
        need = args.per_location - int(loc["image_count"])
        if need <= 0:
            continue
        hits = search_commons(client, f"{loc['location_name']} {loc['city_name']}", need)
        if not hits:
            hits = search_commons(client, loc["location_name"], need)
        for rank, h in enumerate(hits, 1):
            rows.append({"kind": "location", "target_id": loc["location_id"], "city": loc["city_name"],
                         "name": loc["location_name"], "rank": rank, **h})
        print(f"[{i}/{len(locations)}] {loc['city_name']} | {loc['location_name']}: {len(hits)}/{need} ảnh")
        time.sleep(0.5)

    out = Path(args.out)
    write_csv(out, CSV_FIELDS, rows)
    print(f"\nĐã ghi {len(rows)} ảnh ứng viên vào {out}")
    print("Hãy mở source_url để kiểm tra và XOÁ dòng sai trước khi chạy: python upload_location_images.py apply", out)


def check_migration(conn) -> None:
    cols = {r[0] for r in conn.execute(text(
        "SELECT column_name FROM information_schema.columns WHERE table_name = 'locations_image'"))}
    if "source_url" not in cols:
        sys.exit("Chưa chạy migrations/20261207_add_image_attribution.sql trên Supabase.")


def cmd_apply(args: argparse.Namespace) -> None:
    rows = read_csv(Path(args.csv))
    if not rows:
        sys.exit("CSV trống.")

    engine = get_engine()
    with engine.connect() as conn:
        check_migration(conn)

    storage = None
    if not args.dry_run:
        storage = Storage(require_env("SUPABASE_URL"), require_env("SUPABASE_SERVICE_ROLE_KEY"))
        for bucket in {"locations" if r["kind"] == "location" else "cities" for r in rows}:
            storage.ensure_public_bucket(bucket)

    wiki = httpx.Client(timeout=60.0, headers={"User-Agent": USER_AGENT})
    done = skipped = failed = 0

    for i, row in enumerate(rows, 1):
        label = f"[{i}/{len(rows)}] {row['name']}"
        try:
            with engine.begin() as conn:
                if row["kind"] == "location":
                    exists = conn.execute(
                        text("SELECT 1 FROM locations_image WHERE location_id = :id AND source_url = :src"),
                        {"id": row["target_id"], "src": row["source_url"]},
                    ).first()
                    if exists:
                        skipped += 1
                        continue
                    order = conn.execute(
                        text("SELECT COALESCE(MAX(display_order), 0) + 1 FROM locations_image WHERE location_id = :id"),
                        {"id": row["target_id"]},
                    ).scalar_one()
                    if args.dry_run:
                        print(f"{label} ~ (dry-run) sẽ upload ảnh #{order}: {row['commons_title']}")
                        done += 1
                        continue

                    data = download_as_webp(wiki, row["image_url"])
                    digest = hashlib.sha1(row["source_url"].encode()).hexdigest()[:10]
                    public_url = storage.upload("locations", f"{row['target_id']}/{digest}.webp", data)
                    conn.execute(
                        text("""INSERT INTO locations_image
                                  (location_id, url, display_order, update_at, source_url, author, license, license_url)
                                VALUES (:id, :url, :ord, NOW(), :src, :author, :lic, :lic_url)
                                ON CONFLICT (url) DO NOTHING"""),
                        {"id": row["target_id"], "url": public_url, "ord": order, "src": row["source_url"],
                         "author": row["author"], "lic": row["license"], "lic_url": row["license_url"]},
                    )
                else:  # city
                    if args.dry_run:
                        print(f"{label} ~ (dry-run) sẽ đặt ảnh bìa: {row['commons_title']}")
                        done += 1
                        continue
                    data = download_as_webp(wiki, row["image_url"])
                    public_url = storage.upload("cities", f"{row['target_id']}.webp", data)
                    conn.execute(
                        text("""UPDATE cities SET image_url = :url, image_source_url = :src,
                                  image_author = :author, image_license = :lic, updated_at = NOW()
                                WHERE city_id = :id"""),
                        {"url": public_url, "src": row["source_url"], "author": row["author"],
                         "lic": row["license"], "id": int(row["target_id"])},
                    )
            print(f"{label} + {len(data) // 1024} KB -> {public_url}")
            done += 1
            time.sleep(DOWNLOAD_DELAY_SECONDS)
        except Exception as exc:  # tiếp tục với ảnh khác, có thể chạy lại sau
            failed += 1
            print(f"{label} ! lỗi: {exc}")

    verb = "Sẽ xử lý" if args.dry_run else "Đã upload"
    print(f"\n{verb} {done} ảnh, bỏ qua {skipped} (đã có), lỗi {failed}.")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="command", required=True)

    p_fetch = sub.add_parser("fetch", help="Tìm ảnh ứng viên và xuất CSV để duyệt")
    p_fetch.add_argument("--per-location", type=int, default=3, help="Số ảnh mong muốn cho mỗi địa điểm")
    p_fetch.add_argument("--cities", action="store_true", help="Tìm thêm ảnh bìa cho thành phố chưa có ảnh")
    p_fetch.add_argument("--city", help="Chỉ xử lý một thành phố")
    p_fetch.add_argument("--limit", type=int, help="Giới hạn số địa điểm (để chạy thử)")
    p_fetch.add_argument("--out", default=str(DEFAULT_CSV))
    p_fetch.set_defaults(func=cmd_fetch)

    p_apply = sub.add_parser("apply", help="Tải, nén, upload và ghi DB theo CSV đã duyệt")
    p_apply.add_argument("csv")
    p_apply.add_argument("--dry-run", action="store_true", help="Chỉ in ra, không tải/upload/ghi DB")
    p_apply.set_defaults(func=cmd_apply)

    args = parser.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
