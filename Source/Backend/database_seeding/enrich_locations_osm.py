"""Lấy toạ độ, địa chỉ và giờ mở cửa THẬT từ OpenStreetMap (Nominatim) cho bảng `locations`.

Quy trình (chạy trong thư mục Source/Backend/database_seeding):

  1) python enrich_locations_osm.py fetch [--city "Hà Nội"] [--limit 20]
       -> tạo output/osm_enrichment.csv (KHÔNG ghi gì vào DB)
  2) Mở CSV kiểm tra:
       - status=ok       : khớp trong bán kính thành phố, sẽ được ghi
       - status=far      : tìm thấy nhưng xa trung tâm, kiểm tra trên osm_url
       - status=not_found: không tìm thấy, có thể tự điền new_lat/new_lng
     Muốn ghi một dòng thì đặt status=ok; muốn bỏ qua thì xoá dòng hoặc đổi status.
  3) python enrich_locations_osm.py apply output/osm_enrichment.csv
       -> cập nhật latitude, longitude, address, open_time, close_time

Chính sách Nominatim: tối đa 1 request/giây, phải có User-Agent riêng
(đặt SEED_USER_AGENT trong .env). Kết quả được cache trong output/nominatim_cache.json
nên chạy lại không gọi API lần nữa.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import time
from pathlib import Path

from seed_common import OUTPUT_DIR, USER_AGENT, get_engine, haversine_km, read_csv, write_csv

import httpx
from sqlalchemy import text

NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"
MIN_INTERVAL_SECONDS = 1.1
MAX_DISTANCE_KM = 40.0  # Bà Nà, Lang Biang, Vịnh Hạ Long... cách trung tâm khá xa
BOX_DEGREES = 0.4
CACHE_PATH = OUTPUT_DIR / "nominatim_cache.json"
DEFAULT_CSV = OUTPUT_DIR / "osm_enrichment.csv"

CSV_FIELDS = [
    "location_id", "city", "location_name", "status", "distance_km",
    "old_lat", "old_lng", "new_lat", "new_lng", "address",
    "opening_hours_raw", "open_time", "close_time", "osm_name", "osm_url",
]


# ---------------------------------------------------------------------------
# Nominatim
# ---------------------------------------------------------------------------

class Nominatim:
    def __init__(self) -> None:
        self.client = httpx.Client(timeout=20.0, headers={"User-Agent": USER_AGENT})
        self.cache: dict[str, list] = {}
        if CACHE_PATH.exists():
            self.cache = json.loads(CACHE_PATH.read_text(encoding="utf-8"))
        self._last_call = 0.0

    def search(self, params: dict) -> list[dict]:
        full = {
            "format": "jsonv2",
            "limit": 5,
            "countrycodes": "vn",
            "addressdetails": 1,
            "extratags": 1,
            "accept-language": "vi",
            **params,
        }
        key = json.dumps(full, sort_keys=True, ensure_ascii=False)
        if key in self.cache:
            return self.cache[key]

        wait = MIN_INTERVAL_SECONDS - (time.monotonic() - self._last_call)
        if wait > 0:
            time.sleep(wait)

        for attempt in range(3):
            self._last_call = time.monotonic()
            resp = self.client.get(NOMINATIM_URL, params=full)
            if resp.status_code == 429 or resp.status_code >= 500:
                time.sleep(5 * (attempt + 1))
                continue
            resp.raise_for_status()
            results = resp.json()
            self.cache[key] = results
            return results
        resp.raise_for_status()
        return []

    def save_cache(self) -> None:
        CACHE_PATH.parent.mkdir(parents=True, exist_ok=True)
        CACHE_PATH.write_text(json.dumps(self.cache, ensure_ascii=False), encoding="utf-8")


# ---------------------------------------------------------------------------
# Parsing
# ---------------------------------------------------------------------------

_RANGE_RE = re.compile(r"(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})")


def parse_opening_hours(raw: str | None) -> tuple[str | None, str | None]:
    """Rút giờ mở sớm nhất / đóng muộn nhất từ tag opening_hours của OSM.

    Ví dụ: "Mo-Su 07:30-17:00" -> ("07:30:00", "17:00:00"); "24/7" -> cả ngày.
    Trả về (None, None) nếu không hiểu được, khi đó giữ nguyên giá trị cũ.
    """
    if not raw:
        return None, None
    if raw.strip() == "24/7":
        return "00:00:00", "23:59:00"

    ranges = _RANGE_RE.findall(raw)
    if not ranges:
        return None, None

    opens, closes = [], []
    for h1, m1, h2, m2 in ranges:
        start = int(h1) * 60 + int(m1)
        end = int(h2) * 60 + int(m2)
        if end <= start or end >= 24 * 60:  # qua nửa đêm hoặc "24:00"
            end = 23 * 60 + 59
        opens.append(start)
        closes.append(end)

    def fmt(minutes: int) -> str:
        return f"{minutes // 60:02d}:{minutes % 60:02d}:00"

    return fmt(min(opens)), fmt(max(closes))


def build_address(result: dict) -> str:
    a = result.get("address") or {}
    street = " ".join(p for p in (a.get("house_number"), a.get("road")) if p)
    parts = [street] + [
        a.get(k)
        for k in ("quarter", "suburb", "village", "city_district", "town", "city", "county", "state")
    ]
    seen: list[str] = []
    for p in parts:
        if p and p not in seen:
            seen.append(p)
    address = ", ".join(seen) if seen else result.get("display_name", "")
    return address[:500]


def pick_result(results: list[dict], center: tuple[float, float]) -> tuple[dict | None, float | None]:
    best, best_dist = None, None
    for r in results:
        d = haversine_km(center[0], center[1], float(r["lat"]), float(r["lon"]))
        if best is None or d < best_dist:
            best, best_dist = r, d
    return best, best_dist


# ---------------------------------------------------------------------------
# Commands
# ---------------------------------------------------------------------------

def load_locations(conn, city: str | None, limit: int | None) -> list[dict]:
    sql = """
        SELECT l.location_id, l.location_name, l.latitude, l.longitude,
               c.city_name, c.latitude AS city_lat, c.longitude AS city_lng
        FROM locations l
        JOIN cities c ON c.city_id = l.city_id
        WHERE l.deleted_at IS NULL
    """
    params: dict = {}
    if city:
        sql += " AND c.city_name = :city"
        params["city"] = city
    sql += " ORDER BY c.city_name, l.location_name"
    if limit:
        sql += " LIMIT :limit"
        params["limit"] = limit
    return [dict(r._mapping) for r in conn.execute(text(sql), params)]


def cmd_fetch(args: argparse.Namespace) -> None:
    with get_engine().connect() as conn:
        locations = load_locations(conn, args.city, args.limit)
    if not locations:
        sys.exit("Không có địa điểm nào để xử lý.")

    geo = Nominatim()
    rows = []
    try:
        for i, loc in enumerate(locations, 1):
            name, city = loc["location_name"], loc["city_name"]
            center = (float(loc["city_lat"]), float(loc["city_lng"]))
            lat, lng = center
            viewbox = f"{lng - BOX_DEGREES},{lat + BOX_DEGREES},{lng + BOX_DEGREES},{lat - BOX_DEGREES}"

            # Lần 1: chỉ tìm trong khung quanh thành phố; lần 2: tìm rộng kèm tên thành phố
            results = geo.search({"q": name, "viewbox": viewbox, "bounded": 1})
            if not results:
                results = geo.search({"q": f"{name}, {city}"})

            best, dist = pick_result(results, center)
            row = {
                "location_id": loc["location_id"],
                "city": city,
                "location_name": name,
                "old_lat": loc["latitude"],
                "old_lng": loc["longitude"],
            }
            if best is None:
                row["status"] = "not_found"
            else:
                raw_hours = (best.get("extratags") or {}).get("opening_hours")
                open_t, close_t = parse_opening_hours(raw_hours)
                row.update({
                    "status": "ok" if dist <= MAX_DISTANCE_KM else "far",
                    "distance_km": round(dist, 2),
                    "new_lat": round(float(best["lat"]), 6),
                    "new_lng": round(float(best["lon"]), 6),
                    "address": build_address(best),
                    "opening_hours_raw": raw_hours or "",
                    "open_time": open_t or "",
                    "close_time": close_t or "",
                    "osm_name": best.get("name") or best.get("display_name", "")[:120],
                    "osm_url": f"https://www.openstreetmap.org/{best['osm_type']}/{best['osm_id']}",
                })
            rows.append(row)
            print(f"[{i}/{len(locations)}] {row['status']:<9} {city} | {name}")
    finally:
        geo.save_cache()

    out = Path(args.out)
    write_csv(out, CSV_FIELDS, rows)
    summary = {s: sum(1 for r in rows if r["status"] == s) for s in ("ok", "far", "not_found")}
    print(f"\nĐã ghi {len(rows)} dòng vào {out}")
    print(f"ok={summary['ok']}  far={summary['far']}  not_found={summary['not_found']}")
    print("Kiểm tra CSV rồi chạy: python enrich_locations_osm.py apply", out)


def cmd_apply(args: argparse.Namespace) -> None:
    rows = read_csv(Path(args.csv))
    allowed = {"ok", "far"} if args.include_far else {"ok"}
    updated = skipped = 0

    engine = get_engine()
    for row in rows:
        if row.get("status") not in allowed or not row.get("new_lat") or not row.get("new_lng"):
            continue
        lat = round(float(row["new_lat"]), 6)
        lng = round(float(row["new_lng"]), 6)

        with engine.begin() as conn:
            # locations có UNIQUE(latitude, longitude): bỏ qua nếu điểm khác đã dùng toạ độ này
            clash = conn.execute(
                text("""SELECT location_name FROM locations
                        WHERE latitude = :lat AND longitude = :lng AND location_id <> :id"""),
                {"lat": lat, "lng": lng, "id": row["location_id"]},
            ).first()
            if clash:
                print(f"  - Bỏ qua {row['location_name']}: trùng toạ độ với '{clash[0]}'")
                skipped += 1
                continue

            sets = ["latitude = :lat", "longitude = :lng", "update_at = NOW()"]
            params = {"lat": lat, "lng": lng, "id": row["location_id"]}
            if row.get("address"):
                sets.append("address = :address")
                params["address"] = row["address"][:500]
            if row.get("open_time") and row.get("close_time"):
                sets += ["open_time = :open_t", "close_time = :close_t"]
                params["open_t"], params["close_t"] = row["open_time"], row["close_time"]

            if args.dry_run:
                print(f"  ~ (dry-run) {row['location_name']} -> {lat}, {lng}")
            else:
                conn.execute(text(f"UPDATE locations SET {', '.join(sets)} WHERE location_id = :id"), params)
                print(f"  + {row['location_name']} -> {lat}, {lng}")
            updated += 1

    verb = "Sẽ cập nhật" if args.dry_run else "Đã cập nhật"
    print(f"\n{verb} {updated} địa điểm, bỏ qua {skipped} do trùng toạ độ.")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="command", required=True)

    p_fetch = sub.add_parser("fetch", help="Tra cứu OSM và xuất CSV để duyệt")
    p_fetch.add_argument("--city", help="Chỉ xử lý một thành phố (đúng tên trong bảng cities)")
    p_fetch.add_argument("--limit", type=int, help="Giới hạn số địa điểm (để chạy thử)")
    p_fetch.add_argument("--out", default=str(DEFAULT_CSV))
    p_fetch.set_defaults(func=cmd_fetch)

    p_apply = sub.add_parser("apply", help="Ghi CSV đã duyệt vào bảng locations")
    p_apply.add_argument("csv")
    p_apply.add_argument("--include-far", action="store_true", help="Ghi cả các dòng status=far")
    p_apply.add_argument("--dry-run", action="store_true", help="Chỉ in ra, không ghi DB")
    p_apply.set_defaults(func=cmd_apply)

    args = parser.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
