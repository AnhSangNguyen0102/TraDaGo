"""
scripts/setup_supabase.py - One-shot setup for a fresh Supabase (PostgreSQL) project.

What it does (in order):
  1. Creates every table defined in models.py (SQLModel.metadata.create_all).
  2. Applies the security rules in supabase/rls_policies.sql
     (RLS on every public table, no Data API access for anon/authenticated).
  3. Seeds reference + sample data for local testing (cities, locations,
     users, itineraries, tasks, vouchers, social feed, ...).

Usage (from Source/Backend, with .env containing the new DATABASE_URL):

    venv\\Scripts\\python.exe scripts\\setup_supabase.py            # tables + RLS + seed
    venv\\Scripts\\python.exe scripts\\setup_supabase.py --no-seed  # tables + RLS only
    venv\\Scripts\\python.exe scripts\\setup_supabase.py --reset    # WIPE all app data, then seed again

Seeding is idempotent: if the sample admin account already exists the seed
step is skipped (use --reset to start over).

All sample accounts share the password in SEED_PASSWORD below; see
supabase/README.md for the account list.
"""

from __future__ import annotations

import argparse
import json
import random
import re
import sys
from datetime import date, datetime, time, timedelta
from decimal import Decimal
from pathlib import Path
from uuid import uuid4

BACKEND_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_ROOT))
sys.stdout.reconfigure(encoding="utf-8")

from dotenv import load_dotenv  # noqa: E402

load_dotenv(BACKEND_ROOT / ".env")

import os  # noqa: E402

_url = os.getenv("DATABASE_URL", "")
if not _url or "PASTE_" in _url or "user:password@localhost" in _url:
    sys.exit("DATABASE_URL is not configured. Paste your Supabase pooler URI into Source/Backend/.env first.")

from sqlalchemy import text  # noqa: E402
from sqlmodel import Session, SQLModel, select  # noqa: E402

import models as m  # noqa: E402
from core.security import get_password_hash  # noqa: E402
from database import DATABASE_URL, engine  # noqa: E402

# Test-only password for every seeded account (never use a real password here).
SEED_PASSWORD = "TraDaGo@2026"
SEED_EMAIL_DOMAIN = "tradago.example.com"
DATASET_FILE = BACKEND_ROOT / "database_seeding" / "Vietnam_tourism_2026.json"
RLS_FILE = BACKEND_ROOT / "supabase" / "rls_policies.sql"

rng = random.Random(2026)  # deterministic sample data
NOW = datetime.utcnow().replace(microsecond=0)
TODAY = NOW.date()


def D(value) -> Decimal:
    return Decimal(str(value))


def img(seed: str, w: int = 800, h: int = 600) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", seed.lower()).strip("-") or "x"
    return f"https://picsum.photos/seed/{slug}/{w}/{h}"


# ---------------------------------------------------------------------------
# Static reference data
# ---------------------------------------------------------------------------

CITIES = {
    # name: (region, lat, lng, description)
    "Hà Nội": ("Miền Bắc", 21.028511, 105.854167, "Thủ đô ngàn năm văn hiến"),
    "Thành phố Hồ Chí Minh": ("Miền Nam", 10.776889, 106.700806, "Thành phố năng động nhất Việt Nam"),
    "Thừa Thiên Huế": ("Miền Trung", 16.463713, 107.590866, "Cố đô với quần thể di tích triều Nguyễn"),
    "Hội An": ("Miền Trung", 15.880058, 108.338047, "Phố cổ đèn lồng, di sản UNESCO"),
    "Đà Lạt": ("Tây Nguyên", 11.940419, 108.458313, "Thành phố ngàn hoa, khí hậu mát mẻ quanh năm"),
    "Đà Nẵng": ("Miền Trung", 16.054407, 108.202167, "Thành phố đáng sống bên biển"),
    "Nha Trang": ("Nam Trung Bộ", 12.238791, 109.196749, "Thiên đường biển đảo"),
    "Hạ Long": ("Miền Bắc", 20.959902, 107.042542, "Vịnh Hạ Long - kỳ quan thiên nhiên thế giới"),
    "Ninh Bình": ("Miền Bắc", 20.253887, 105.974998, "Hạ Long trên cạn"),
    "Phú Quốc": ("Miền Nam", 10.289879, 103.984020, "Đảo ngọc phương Nam"),
}

# Real coordinates for well-known places, so GPS check-in / map features can be
# tested on realistic positions. Everything else is placed near the city centre.
REAL_COORDS = {
    "Hoàng thành Thăng Long": (21.035176, 105.840144),
    "Văn Miếu - Quốc Tử Giám": (21.028236, 105.835631),
    "Hồ Hoàn Kiếm": (21.028767, 105.852235),
    "Lăng Chủ tịch Hồ Chí Minh": (21.036751, 105.834683),
    "Chùa Một Cột": (21.035879, 105.833651),
    "Nhà thờ Lớn Hà Nội": (21.028727, 105.849002),
    "Dinh Độc Lập": (10.777025, 106.695292),
    "Nhà thờ Đức Bà": (10.779785, 106.699018),
    "Bưu điện Thành phố": (10.779911, 106.699957),
    "Chợ Bến Thành": (10.772477, 106.698022),
    "Đại Nội Huế": (16.469861, 107.577563),
    "Chùa Thiên Mụ": (16.453401, 107.544731),
    "Chùa Cầu": (15.877264, 108.326083),
    "Cầu Rồng": (16.061261, 108.227337),
    "Bà Nà Hills": (15.997479, 107.996470),
    "Ngũ Hành Sơn": (16.003565, 108.263788),
    "Bãi biển Mỹ Khê": (16.059778, 108.247444),
    "Hồ Xuân Hương": (11.941944, 108.443889),
    "Tháp Bà Ponagar": (12.265357, 109.195461),
    "Tràng An": (20.255081, 105.893658),
}

CATEGORY_ATTRACTION = "Điểm tham quan"
CATEGORY_LODGING = "Nơi lưu trú"
CATEGORY_FOOD = "Quán ăn"

REFERENCE_DATA = [
    ("BUDGET_LOW", "BUDGET_CATEGORY", "Tiết kiệm"),
    ("BUDGET_MEDIUM", "BUDGET_CATEGORY", "Trung bình"),
    ("BUDGET_HIGH", "BUDGET_CATEGORY", "Cao cấp"),
    ("TRANSPORT_WALK", "TRANSPORT", "Đi bộ"),
    ("TRANSPORT_MOTORBIKE", "TRANSPORT", "Xe máy"),
    ("TRANSPORT_CAR", "TRANSPORT", "Ô tô"),
    ("PACE_RELAX", "TRAVEL_PACE", "Thư thả"),
    ("PACE_BALANCED", "TRAVEL_PACE", "Cân bằng"),
    ("PACE_FAST", "TRAVEL_PACE", "Dày đặc"),
]

QUIZZES = {
    "Hoàng thành Thăng Long": (
        "Hoàng thành Thăng Long được UNESCO công nhận là Di sản Văn hóa Thế giới vào năm nào?",
        ("2008", "2010", "2012", "2015"), "B"),
    "Văn Miếu - Quốc Tử Giám": (
        "Quốc Tử Giám được xem là trường đại học đầu tiên của Việt Nam, thành lập năm nào?",
        ("1070", "1076", "1225", "1428"), "B"),
    "Hồ Hoàn Kiếm": (
        "Ngôi tháp nhỏ nằm giữa hồ Hoàn Kiếm có tên là gì?",
        ("Tháp Bút", "Tháp Rùa", "Tháp Hòa Phong", "Tháp Phổ Minh"), "B"),
    "Dinh Độc Lập": (
        "Dinh Độc Lập còn có tên gọi khác là gì?",
        ("Dinh Norodom", "Dinh Gia Long", "Hội trường Thống Nhất", "Dinh Xã Tây"), "C"),
    "Đại Nội Huế": (
        "Kinh thành Huế là kinh đô của triều đại nào?",
        ("Nhà Lý", "Nhà Trần", "Nhà Lê", "Nhà Nguyễn"), "D"),
    "Chùa Cầu": (
        "Chùa Cầu ở Hội An được in trên tờ tiền mệnh giá nào?",
        ("10.000đ", "20.000đ", "50.000đ", "100.000đ"), "B"),
    "Cầu Rồng": (
        "Cầu Rồng ở Đà Nẵng phun lửa và nước vào thời gian nào?",
        ("Mỗi tối", "Tối thứ 7 và Chủ nhật", "Chỉ dịp Tết", "Sáng Chủ nhật"), "B"),
    "Tràng An": (
        "Quần thể danh thắng Tràng An là di sản thế giới thuộc loại nào?",
        ("Văn hóa", "Thiên nhiên", "Hỗn hợp văn hóa và thiên nhiên", "Phi vật thể"), "C"),
}


def parse_price(price_str: str) -> tuple[Decimal, Decimal]:
    numbers = [n for n in re.findall(r"\d+", (price_str or "").replace(".", "").replace(",", "")) if n]
    if not numbers:
        return D(0), D(0)
    lo = D(numbers[0])
    hi = D(numbers[1]) if len(numbers) > 1 else lo
    return min(lo, hi), max(lo, hi)


# ---------------------------------------------------------------------------
# Steps
# ---------------------------------------------------------------------------

def create_tables() -> None:
    print("[1/3] Creating tables from models.py ...")
    SQLModel.metadata.create_all(engine)
    print(f"      OK - {len(SQLModel.metadata.tables)} tables in metadata")


def apply_rls() -> None:
    if engine.dialect.name != "postgresql":
        print("[2/3] Skipping RLS (not PostgreSQL)")
        return
    print("[2/3] Applying RLS / grants from supabase/rls_policies.sql ...")
    sql = RLS_FILE.read_text(encoding="utf-8")
    raw = engine.raw_connection()
    try:
        with raw.cursor() as cur:
            cur.execute(sql)  # no params, so format('%I') is not treated as a placeholder
        raw.commit()
    finally:
        raw.close()
    with engine.connect() as conn:
        rows = conn.execute(text(
            "SELECT count(*) FILTER (WHERE rowsecurity), count(*) "
            "FROM pg_tables WHERE schemaname = 'public'"
        )).one()
    print(f"      OK - RLS enabled on {rows[0]}/{rows[1]} public tables")


def reset_data() -> None:
    print("[!] --reset: deleting ALL rows from every application table ...")
    names = ", ".join(f'"{t.name}"' for t in SQLModel.metadata.sorted_tables)
    with engine.begin() as conn:
        conn.exec_driver_sql(f"TRUNCATE {names} RESTART IDENTITY CASCADE")
    print("    OK")


def seed(db: Session, with_dataset: bool) -> None:
    print("[3/3] Seeding sample data ...")
    password_hash = get_password_hash(SEED_PASSWORD)

    # --- Built-in seeders already used by the app at startup -----------------
    from api.achievements import seed_default_achievements
    from api.gamification_seeding import seed_default_gamification_shop
    seed_default_achievements(db)
    seed_default_gamification_shop(db)
    _sync_serial_sequences(db, ["milestones", "discovery_prompts", "privileges"])

    # --- Reference data -------------------------------------------------------
    for code, rtype, value in REFERENCE_DATA:
        if not db.get(m.ReferenceMasterData, code):
            db.add(m.ReferenceMasterData(ref_code=code, ref_type=rtype, ref_value=value))

    categories = {}
    for name in (CATEGORY_ATTRACTION, CATEGORY_LODGING, CATEGORY_FOOD):
        cat = db.exec(select(m.Categories).where(m.Categories.category_name == name)).first()
        if not cat:
            cat = m.Categories(category_name=name)
            db.add(cat)
            db.flush()
        categories[name] = cat

    cities = {}
    for name, (region, lat, lng, desc) in CITIES.items():
        city = db.exec(select(m.Cities).where(m.Cities.city_name == name)).first()
        if not city:
            city = m.Cities(city_name=name, region=region, latitude=D(lat), longitude=D(lng),
                            description=desc, image_url=img(f"city-{name}", 1200, 800))
            db.add(city)
            db.flush()
        cities[name] = city

    # --- Locations (from the Kaggle dataset bundled in the repo) ------------
    tags: dict[str, m.Tags] = {}

    def tag(name: str) -> m.Tags:
        name = name.strip()[:50]
        if name not in tags:
            t = db.exec(select(m.Tags).where(m.Tags.tag_name == name)).first()
            if not t:
                t = m.Tags(tag_name=name)
                db.add(t)
                db.flush()
            tags[name] = t
        return tags[name]

    for base in ("Ẩm thực", "Lưu trú", "Biển", "Thiên nhiên", "Lịch sử", "Tâm linh", "Check-in", "Gia đình"):
        tag(base)

    locations: list[m.Locations] = []
    loc_by_name: dict[str, m.Locations] = {}
    loc_category: dict = {}
    used_coords: set = set()

    def add_location(name, city_name, category, min_p, max_p, open_t, close_t, tag_names, desc=None):
        if name in loc_by_name:
            return
        city = cities[city_name]
        if name in REAL_COORDS:
            lat, lng = REAL_COORDS[name]
        else:
            lat = float(city.latitude) + rng.uniform(-0.03, 0.03)
            lng = float(city.longitude) + rng.uniform(-0.03, 0.03)
        key = (round(lat, 6), round(lng, 6))
        while key in used_coords:
            key = (key[0] + 0.000011, key[1])
        used_coords.add(key)
        loc = m.Locations(
            location_name=name[:255], address=f"{name}, {city_name}"[:500] if not desc else f"{desc[:200]} - {city_name}",
            latitude=D(round(key[0], 6)), longitude=D(round(key[1], 6)), city_id=city.city_id,
            open_time=open_t, close_time=close_t, min_price=min_p, max_price=max_p,
        )
        db.add(loc)
        db.flush()
        db.add(m.LocationCategories(location_id=loc.location_id, category_id=categories[category].category_id))
        for tn in dict.fromkeys(tag_names):
            db.add(m.LocationTags(location_id=loc.location_id, tag_id=tag(tn).tag_id))
        db.add(m.LocationsImage(location_id=loc.location_id, url=img(f"loc-{loc.location_id}"), display_order=1))
        db.add(m.LocationStats(location_id=loc.location_id, total_views=rng.randint(50, 5000),
                               total_checkins=rng.randint(0, 600), completion_rate=round(rng.uniform(20, 95), 1)))
        locations.append(loc)
        loc_by_name[name] = loc
        loc_category[loc.location_id] = category

    if with_dataset and DATASET_FILE.exists():
        data = json.loads(DATASET_FILE.read_text(encoding="utf-8-sig"))["Vietnam_Tourism_Dataset_2026"]
        def item_name(it):
            return it.get("ten") or it.get("ten_quan") or it.get("ten_dia_diem") or it.get("token")

        for city_name, cd in data.items():
            if city_name not in cities:
                continue
            for it in cd.get("diem_du_lich", []):
                if not item_name(it):
                    continue
                lo, hi = parse_price(it.get("gia_ve_tham_khao", ""))
                tag_names = [p for p in re.split(r"[/,]", it.get("the_loai", "")) if p.strip()]
                add_location(item_name(it), city_name, CATEGORY_ATTRACTION, lo, hi, time(7, 0), time(18, 0),
                             tag_names, it.get("gioi_thieu"))
            for it in cd.get("noi_luu_tru", []):
                if not item_name(it):
                    continue
                lo, hi = parse_price(it.get("gia_trung_binh", ""))
                add_location(item_name(it), city_name, CATEGORY_LODGING, lo, hi, time(0, 0), time(23, 59),
                             ["Lưu trú"], it.get("gioi_thieu"))
            for it in cd.get("quan_an", []):
                if not item_name(it):
                    continue
                lo, hi = parse_price(it.get("gia_trung_binh", ""))
                add_location(item_name(it), city_name, CATEGORY_FOOD, lo, hi, time(6, 30), time(22, 0),
                             ["Ẩm thực"], it.get("dac_diem") or it.get("mon_noi_bat"))
    # Make sure the landmarks with real coordinates exist even without the dataset.
    landmark_city = {
        "Hoàng thành Thăng Long": "Hà Nội", "Văn Miếu - Quốc Tử Giám": "Hà Nội", "Hồ Hoàn Kiếm": "Hà Nội",
        "Dinh Độc Lập": "Thành phố Hồ Chí Minh", "Đại Nội Huế": "Thừa Thiên Huế", "Chùa Cầu": "Hội An",
        "Cầu Rồng": "Đà Nẵng", "Bà Nà Hills": "Đà Nẵng", "Ngũ Hành Sơn": "Đà Nẵng",
        "Bãi biển Mỹ Khê": "Đà Nẵng", "Hồ Xuân Hương": "Đà Lạt", "Tháp Bà Ponagar": "Nha Trang",
        "Tràng An": "Ninh Bình",
    }
    for name, city_name in landmark_city.items():
        add_location(name, city_name, CATEGORY_ATTRACTION, D(0), D(100000), time(7, 0), time(18, 0),
                     ["Check-in", "Lịch sử"])
    db.flush()
    print(f"      locations: {len(locations)}, tags: {len(tags)}")

    # --- Users ----------------------------------------------------------------
    def user(local, name, role=m.UserRole.USER, status=m.UserStatus.ACTIVE, gender=m.GenderEnum.MALE,
             style=None, points=0, base="Hà Nội", dob=date(1999, 5, 20)):
        u = m.Users(full_name=name, email=f"{local}@{SEED_EMAIL_DOMAIN}", passwordhash=password_hash,
                    register_type=m.RegisterType.EMAIL, role=role, status=status)
        db.add(u)
        db.flush()
        db.add(m.UserProfiles(
            user_id=u.user_id, full_name=name, avatar_url=img(f"avatar-{local}", 256, 256),
            bio=f"Xin chào, mình là {name.split()[-1]}!", date_of_birth=dob, gender=gender,
            base_location=base, travel_style=style, kyc_status=m.KycStatus.APPROVED if points else m.KycStatus.UNVERIFIED,
            total_points=points, points_balance=points // 2, attendance_streak=rng.randint(0, 9),
            last_attendance_date=TODAY - timedelta(days=1),
        ))
        return u

    admin = user("admin", "Quản Trị Viên", role=m.UserRole.ADMIN, base="Hà Nội")
    ent_user1 = user("doanhnghiep1", "Nguyễn Văn Hội", role=m.UserRole.ENTERPRISE, base="Hội An")
    ent_user2 = user("doanhnghiep2", "Trần Thị Biển", role=m.UserRole.ENTERPRISE, base="Đà Nẵng",
                     gender=m.GenderEnum.FEMALE)
    players = [
        user("minh", "Lê Quang Minh", style=m.TravelStyle.BACKPACKER, points=1250, base="Hà Nội"),
        user("lan", "Phạm Ngọc Lan", gender=m.GenderEnum.FEMALE, style=m.TravelStyle.FOODIE, points=640,
             base="Thành phố Hồ Chí Minh", dob=date(2001, 9, 2)),
        user("huy", "Đỗ Gia Huy", style=m.TravelStyle.ADVENTURE, points=320, base="Đà Nẵng", dob=date(1997, 1, 15)),
        user("thao", "Vũ Phương Thảo", gender=m.GenderEnum.FEMALE, style=m.TravelStyle.CULTURAL, points=180,
             base="Huế", dob=date(2002, 3, 8)),
        user("khoa", "Bùi Anh Khoa", style=m.TravelStyle.ECO, points=90, base="Đà Lạt", dob=date(2000, 11, 30)),
        user("ngoc", "Hoàng Bảo Ngọc", gender=m.GenderEnum.FEMALE, style=m.TravelStyle.LUXURY, points=0,
             base="Nha Trang", dob=date(1995, 7, 7)),
    ]
    user("choduyet", "Tài Khoản Chờ Kích Hoạt", status=m.UserStatus.PENDING)
    user("bikhoa", "Tài Khoản Bị Khóa", status=m.UserStatus.BANNED)
    db.flush()
    minh, lan, huy, thao, khoa, ngoc = players

    # --- Enterprises ----------------------------------------------------------
    ent1 = m.EnterpriseProfiles(user_id=ent_user1.user_id, business_name="Hội An Lantern Café",
                                contact_person="Nguyễn Văn Hội", contact_email=f"doanhnghiep1@{SEED_EMAIL_DOMAIN}",
                                contact_phone="0905123456", status=m.EnterpriseStatus.ACTIVE)
    ent2 = m.EnterpriseProfiles(user_id=ent_user2.user_id, business_name="Hải Sản Biển Xanh Đà Nẵng",
                                contact_person="Trần Thị Biển", contact_email=f"doanhnghiep2@{SEED_EMAIL_DOMAIN}",
                                contact_phone="0935987654", status=m.EnterpriseStatus.ACTIVE)
    db.add_all([ent1, ent2])
    db.flush()
    for ent in (ent1, ent2):
        db.add(m.VerificationLogs(enterprise_id=ent.enterprise_id, admin_id=admin.user_id,
                                  action=m.VerificationAction.APPROVE, reason="Hồ sơ hợp lệ"))

    shop1 = m.Locations(location_name="Hội An Lantern Café", address="12 Nguyễn Thái Học, Hội An",
                        latitude=D(15.876900), longitude=D(108.328700), city_id=cities["Hội An"].city_id,
                        open_time=time(7, 0), close_time=time(22, 30), min_price=D(35000), max_price=D(90000))
    shop2 = m.Locations(location_name="Nhà hàng Hải Sản Biển Xanh", address="88 Võ Nguyên Giáp, Đà Nẵng",
                        latitude=D(16.064200), longitude=D(108.246900), city_id=cities["Đà Nẵng"].city_id,
                        open_time=time(10, 0), close_time=time(23, 0), min_price=D(150000), max_price=D(800000))
    db.add_all([shop1, shop2])
    db.flush()
    for shop, ent in ((shop1, ent1), (shop2, ent2)):
        db.add(m.LocationCategories(location_id=shop.location_id, category_id=categories[CATEGORY_FOOD].category_id))
        db.add(m.LocationTags(location_id=shop.location_id, tag_id=tag("Ẩm thực").tag_id))
        db.add(m.LocationsImage(location_id=shop.location_id, url=img(f"shop-{shop.location_name}"), display_order=1))
        db.add(m.BusinessLocation(business_id=ent.enterprise_id, location_id=shop.location_id))
        locations.append(shop)
        loc_by_name[shop.location_name] = shop
        loc_category[shop.location_id] = CATEGORY_FOOD

    db.add(m.LocationSubmissions(
        enterprise_id=ent1.enterprise_id, type="CREATE", status="PENDING",
        data_json=json.dumps({"location_name": "Tiệm Bánh Mì Phố Hội", "city_id": cities["Hội An"].city_id,
                              "latitude": 15.8781, "longitude": 108.3302, "open_time": "06:00:00",
                              "close_time": "21:00:00", "min_price": 20000, "max_price": 45000,
                              "address": "5 Trần Phú, Hội An"}, ensure_ascii=False),
    ))

    # --- Vouchers ---------------------------------------------------------------
    vouchers = [
        m.Vouchers(voucher_type=m.VoucherTypeEnum.SYSTEM, code="TRADAGO10", title="Giảm 10% chuyến đi đầu tiên",
                   description="Áp dụng cho mọi địa điểm đối tác", brand_name="TraDaGo",
                   discount_type=m.DiscountTypeEnum.PERCENT, discount_value=D(10), start_date=TODAY - timedelta(days=10),
                   end_date=TODAY + timedelta(days=90), quantity=500, remaining_quantity=497, point_cost=100,
                   image_url=img("voucher-tradago10")),
        m.Vouchers(voucher_type=m.VoucherTypeEnum.SYSTEM, code="FREESHIP50K", title="Giảm 50.000đ",
                   brand_name="TraDaGo", discount_type=m.DiscountTypeEnum.FIXED, discount_value=D(50000),
                   start_date=TODAY - timedelta(days=5), end_date=TODAY + timedelta(days=60), quantity=200,
                   remaining_quantity=200, point_cost=250, image_url=img("voucher-50k")),
        m.Vouchers(business_id=ent1.enterprise_id, voucher_type=m.VoucherTypeEnum.BUSINESS, code="LANTERN-BOGO",
                   title="Mua 1 tặng 1 cà phê muối", brand_name="Hội An Lantern Café",
                   discount_type=m.DiscountTypeEnum.BOGO, discount_value=D(1), start_date=TODAY,
                   end_date=TODAY + timedelta(days=30), quantity=100, remaining_quantity=99, max_per_user=2,
                   point_cost=50, image_url=img("voucher-lantern")),
        m.Vouchers(business_id=ent2.enterprise_id, voucher_type=m.VoucherTypeEnum.BUSINESS, code="BIENXANH20",
                   title="Giảm 20% hóa đơn hải sản", brand_name="Hải Sản Biển Xanh",
                   discount_type=m.DiscountTypeEnum.PERCENT, discount_value=D(20), start_date=TODAY,
                   end_date=TODAY + timedelta(days=45), quantity=50, remaining_quantity=50, point_cost=150,
                   image_url=img("voucher-bienxanh")),
        m.Vouchers(voucher_type=m.VoucherTypeEnum.SYSTEM, code="HETHAN2025", title="Voucher đã hết hạn (test)",
                   brand_name="TraDaGo", discount_type=m.DiscountTypeEnum.FIXED, discount_value=D(20000),
                   start_date=TODAY - timedelta(days=60), end_date=TODAY - timedelta(days=1), quantity=10,
                   remaining_quantity=10, status=m.VoucherStatusEnum.EXPIRED),
    ]
    db.add_all(vouchers)
    db.flush()
    db.add(m.VoucherLocations(voucher_id=vouchers[2].voucher_id, location_id=shop1.location_id))
    db.add(m.VoucherLocations(voucher_id=vouchers[3].voucher_id, location_id=shop2.location_id))
    db.add(m.UserVouchers(user_id=minh.user_id, voucher_id=vouchers[0].voucher_id))
    db.add(m.UserVouchers(user_id=lan.user_id, voucher_id=vouchers[0].voucher_id,
                          status=m.UserVoucherStatusEnum.USED, used_at=NOW - timedelta(days=2)))
    db.add(m.UserVouchers(user_id=huy.user_id, voucher_id=vouchers[0].voucher_id))
    db.add(m.UserVouchers(user_id=minh.user_id, voucher_id=vouchers[2].voucher_id))

    # --- Itineraries ------------------------------------------------------------
    def build_trip(owner, city_name, stop_names_per_day, status, start, name):
        city = cities[city_name]
        days = len(stop_names_per_day)
        ps = m.PlanningSessions(user_id=owner.user_id, city_id=city.city_id, pax_adult=2, budget=D(3000000 * days),
                                start_day=start, end_day=start + timedelta(days=days - 1),
                                status=m.PlanningStatus.CANCELLED if status == m.ItineraryStatus.CANCELLED
                                else m.PlanningStatus.CONFIRMED)
        db.add(ps)
        db.flush()
        db.add(m.RequestHistoryLogs(session_id=ps.session_id, action_type=m.RequestActionType.CREATE))
        for tn in ("Lịch sử", "Ẩm thực"):
            db.add(m.TravelRequestPreferences(session_id=ps.session_id, tag_id=tag(tn).tag_id))
        it = m.Itineraries(session_id=ps.session_id, user_id=owner.user_id, name=name, status=status,
                           total_budget=D(2500000 * days), total_travel_time=95 * days,
                           total_distance=D(round(12.5 * days, 2)),
                           score_earned=300 if status == m.ItineraryStatus.COMPLETED else 0)
        db.add(it)
        db.flush()
        all_stops = []
        for d_idx, names in enumerate(stop_names_per_day, start=1):
            day = m.ItineraryDays(itinerary_id=it.itinerary_id, day_order=d_idx,
                                  travel_date=start + timedelta(days=d_idx - 1), estimated_budget=D(2500000),
                                  total_time=480)
            db.add(day)
            db.flush()
            prev = None
            for s_idx, lname in enumerate(names, start=1):
                loc = loc_by_name.get(lname)
                if loc is None:
                    continue
                hour = 8 + (s_idx - 1) * 3
                stop = m.ItineraryStops(
                    day_id=day.day_id, location_id=loc.location_id, stop_order=s_idx,
                    arrival_time=time(hour, 0), departure_time=time(hour + 2, 0), reward=50,
                    estimated_price=loc.min_price,
                    status=m.StopStatus.COMPLETED if status == m.ItineraryStatus.COMPLETED else m.StopStatus.PENDING,
                )
                db.add(stop)
                db.flush()
                if prev is not None:
                    db.add(m.ItineraryRoutes(from_stop_id=prev.stop_id, to_stop_id=stop.stop_id, travel_time=20,
                                             distance=D(3.2), polyline_data=""))
                prev = stop
                all_stops.append((stop, loc))
        if status == m.ItineraryStatus.COMPLETED:
            for stop, loc in all_stops:
                cp = m.CheckinProgress(user_id=owner.user_id, stop_id=stop.stop_id, is_completed=True,
                                       checkin_time=datetime.combine(start, stop.arrival_time),
                                       latitude=loc.latitude, longitude=loc.longitude)
                db.add(cp)
                db.flush()
                db.add(m.GpsTrackingLogs(progress_id=cp.progress_id, latitude=loc.latitude,
                                         longitude=loc.longitude, tracking_time=cp.checkin_time))
            db.add(m.ItineraryExp(itinerary_id=it.itinerary_id, total_exp=300, current_level=2))
        return it

    hn = [n for n in ("Hoàng thành Thăng Long", "Văn Miếu - Quốc Tử Giám", "Hồ Hoàn Kiếm") if n in loc_by_name]
    trip_hn = build_trip(minh, "Hà Nội", [hn], m.ItineraryStatus.COMPLETED, TODAY - timedelta(days=20),
                         "Một ngày ở Hà Nội")
    trip_dn = build_trip(minh, "Đà Nẵng", [["Cầu Rồng", "Bãi biển Mỹ Khê", "Nhà hàng Hải Sản Biển Xanh"],
                                           ["Bà Nà Hills", "Ngũ Hành Sơn"]],
                         m.ItineraryStatus.CONFIRMED, TODAY + timedelta(days=3), "Đà Nẵng biển gọi")
    build_trip(lan, "Hội An", [["Chùa Cầu", "Hội An Lantern Café"]], m.ItineraryStatus.DRAFT,
               TODAY + timedelta(days=10), "Hội An đèn lồng")
    build_trip(huy, "Thừa Thiên Huế", [["Đại Nội Huế"]], m.ItineraryStatus.CANCELLED,
               TODAY - timedelta(days=5), "Huế mộng mơ")
    db.add(m.DeviationLogs(itinerary_id=trip_hn.itinerary_id, latitude=D(21.0301), longitude=D(105.8460)))

    # --- Tasks (photo / quiz / QR) ---------------------------------------------
    task_locs = [loc_by_name[n] for n in REAL_COORDS if n in loc_by_name]
    photo_tasks = []
    for i, loc in enumerate(task_locs):
        pt = m.PhotoTasks(location_id=loc.location_id, title=f"Chụp ảnh tại {loc.location_name}",
                          description="Chụp một bức ảnh rõ toàn cảnh địa điểm để AI xác minh.",
                          reference_image_url=img(f"ref-{loc.location_name}"),
                          reward_exp=100 + 50 * (i % 3), radius_meters=100,
                          difficulty=list(m.TaskDifficultyEnum)[i % 3], latitude=loc.latitude, longitude=loc.longitude)
        db.add(pt)
        photo_tasks.append(pt)
    for name, (q, opts, ans) in QUIZZES.items():
        loc = loc_by_name.get(name)
        if loc:
            db.add(m.QATasks(location_id=loc.location_id, question=q, option_a=opts[0], option_b=opts[1],
                             option_c=opts[2], option_d=opts[3], correct_answer=ans, difficulty="medium",
                             reward_exp=20, reward_coin=10))
    qr_tasks = []
    for i, loc in enumerate(task_locs[:6] + [shop1, shop2], start=1):
        qr = m.QRTasks(location_id=loc.location_id, qr_token=f"TRADAGO-QR-{i:03d}",
                       expired_at=NOW + timedelta(days=365))
        db.add(qr)
        qr_tasks.append(qr)
    db.add(m.QRTasks(location_id=shop1.location_id, qr_token="TRADAGO-NPC-HOADON-001", is_one_time=True,
                     assigned_user_id=minh.user_id, reward_exp=50, reward_coin=30,
                     expired_at=NOW + timedelta(days=7)))
    db.flush()

    if photo_tasks:
        pt = photo_tasks[0]
        utp = m.UserTaskProgress(user_id=minh.user_id, task_id=pt.task_id, itinerary_id=trip_hn.itinerary_id,
                                 location_id=pt.location_id, status=m.ProgressStatusEnum.COMPLETED,
                                 completed_at=NOW - timedelta(days=20))
        db.add(utp)
        db.flush()
        db.add(m.TaskSubmissions(progress_id=utp.progress_id, submitted_image_url=img("submission-1"),
                                 submitted_latitude=pt.latitude, submitted_longitude=pt.longitude,
                                 distance_meters=12.4, confidence_score=0.93,
                                 status=m.SubmissionStatusEnum.APPROVED))
    if qr_tasks:
        db.add(m.UserTaskHistory(user_id=minh.user_id, location_id=qr_tasks[0].location_id, task_type="QR",
                                 task_id=qr_tasks[0].qr_task_id, earned_exp=15, earned_coin=10,
                                 completed_at=NOW - timedelta(days=20)))

    # --- Hidden quest: chests + enterprise events -------------------------------
    if not db.exec(select(m.HiddenChests)).first():
        for title, rarity, exp, coin in (("Rương Gỗ", "COMMON", (10, 50), (5, 25)),
                                         ("Rương Bạc", "RARE", (50, 120), (25, 60)),
                                         ("Rương Vàng", "EPIC", (120, 300), (60, 150)),
                                         ("Rương Huyền Thoại", "LEGENDARY", (300, 800), (150, 400))):
            db.add(m.HiddenChests(title=title, description=f"{title} ẩn quanh các địa điểm du lịch",
                                  rarity=m.RarityEnum(rarity), min_exp=exp[0], max_exp=exp[1],
                                  min_coin=coin[0], max_coin=coin[1]))
    ev1 = m.EnterpriseEvents(enterprise_id=ent1.enterprise_id, title="Săn đèn lồng phố Hội",
                             description="Tìm quán, trả lời câu đố và quét mã QR tại quầy để nhận thưởng.",
                             quest_type=m.QuestTypeEnum.QR, latitude=shop1.latitude, longitude=shop1.longitude,
                             radius_meters=150, reward_exp=200, reward_coin=100, multiplier=2,
                             rarity=m.RarityEnum.EPIC, start_time=NOW - timedelta(days=1),
                             end_time=NOW + timedelta(days=30))
    ev2 = m.EnterpriseEvents(enterprise_id=ent2.enterprise_id, title="Check-in Biển Xanh",
                             description="Check-in tại nhà hàng và chụp ảnh món hải sản yêu thích.",
                             quest_type=m.QuestTypeEnum.PHOTO, latitude=shop2.latitude, longitude=shop2.longitude,
                             radius_meters=100, reward_exp=150, reward_coin=80, rarity=m.RarityEnum.RARE,
                             start_time=NOW - timedelta(days=2), end_time=NOW + timedelta(days=14))
    db.add_all([ev1, ev2])
    db.flush()
    db.add(m.EnterpriseEventSteps(event_id=ev1.event_id, step_type="QUIZ", title="Câu đố phố Hội", sort_order=1,
                                  prompt="Hội An được UNESCO công nhận là Di sản Văn hóa Thế giới năm nào?",
                                  option_a="1995", option_b="1999", option_c="2003", option_d="2009",
                                  correct_answer="B"))
    db.add(m.EnterpriseEventSteps(event_id=ev1.event_id, step_type="QR", title="Quét mã tại quầy", sort_order=2))
    db.add(m.EnterpriseEventSteps(event_id=ev2.event_id, step_type="PHOTO", title="Chụp món hải sản",
                                  prompt="Chụp ảnh món ăn có hải sản", sort_order=1))
    db.add(m.EnterpriseEventQR(event_id=ev1.event_id, qr_token="EVENT-LANTERN-2026", max_scans=200, scanned_count=3))
    db.add(m.HiddenEventParticipants(user_id=lan.user_id, event_id=ev1.event_id, earned_exp=400, earned_coin=200))
    db.add(m.PlayerHiddenTasks(user_id=minh.user_id, task_type="DYNAMIC_QUEST", target_id=ev2.event_id,
                               latitude=ev2.latitude, longitude=ev2.longitude, rarity=m.RarityEnum.RARE,
                               expires_at=NOW + timedelta(hours=6)))

    # --- Social ---------------------------------------------------------------
    posts_src = [
        (minh, trip_hn, "Một ngày đi bộ quanh Hồ Gươm và Văn Miếu, quá đã!", "Hồ Hoàn Kiếm"),
        (lan, None, "Cà phê muối ở Hội An ngon xỉu 😍", "Hội An Lantern Café"),
        (huy, None, "Hoàng hôn trên biển Mỹ Khê", "Bãi biển Mỹ Khê"),
        (thao, None, "Đại Nội Huế mùa này đẹp lắm mọi người ơi", "Đại Nội Huế"),
        (khoa, None, "Sáng sớm bên hồ Xuân Hương, sương mù bảng lảng", "Hồ Xuân Hương"),
        (minh, trip_dn, "Sắp lên đường đi Đà Nẵng, ai đi cùng không?", "Cầu Rồng"),
    ]
    posts = []
    for i, (author, trip, caption, place) in enumerate(posts_src):
        p = m.SocialPosts(user_id=author.user_id, itinerary_id=trip.itinerary_id if trip else None, caption=caption,
                          image_url=img(f"post-{i}", 1080, 1080), location_name=place,
                          created_at=NOW - timedelta(hours=6 * (len(posts_src) - i)))
        db.add(p)
        posts.append(p)
    db.flush()
    comments = ["Đẹp quá!", "Lưu lại để đi thử", "Cho mình xin lịch trình với", "Hẹn gặp ở đó nha 😄"]
    for p in posts:
        likers = rng.sample(players, rng.randint(1, 5))
        for u in likers:
            db.add(m.PostLikes(user_id=u.user_id, post_id=p.post_id))
        cmts = rng.sample(players, rng.randint(0, 3))
        for u in cmts:
            db.add(m.PostComments(user_id=u.user_id, post_id=p.post_id, content=rng.choice(comments)))
        p.likes_count, p.comments_count = len(likers), len(cmts)
        db.add(p)
    db.add(m.PostSaves(user_id=lan.user_id, post_id=posts[0].post_id))
    db.add(m.PostSaves(user_id=huy.user_id, post_id=posts[1].post_id))

    for a, b, st in ((minh, lan, "ACCEPTED"), (minh, huy, "ACCEPTED"), (lan, thao, "ACCEPTED"),
                     (khoa, minh, "PENDING"), (ngoc, lan, "PENDING")):
        db.add(m.Friendships(user_id=a.user_id, friend_id=b.user_id, status=st))
    for i, (s, r, txt) in enumerate(((minh, lan, "Cuối tuần này đi Hội An không?"),
                                     (lan, minh, "Đi luôn! Mình đặt phòng nhé"),
                                     (minh, lan, "Ok, mình lo lịch trình"),
                                     (huy, minh, "Đà Nẵng có quán hải sản nào ngon không?"))):
        db.add(m.ChatMessages(sender_id=s.user_id, receiver_id=r.user_id, content=txt, is_read=i < 2,
                              created_at=NOW - timedelta(minutes=30 - i * 5)))
    db.add(m.MatchingRequests(user_id=minh.user_id, city_id=cities["Đà Nẵng"].city_id,
                              start_date=TODAY + timedelta(days=3), end_date=TODAY + timedelta(days=4),
                              notes="Tìm bạn đi Bà Nà, chia tiền xe"))
    db.add(m.MatchingRequests(user_id=huy.user_id, city_id=cities["Đà Nẵng"].city_id,
                              start_date=TODAY + timedelta(days=2), end_date=TODAY + timedelta(days=5),
                              notes="Người địa phương, có thể dẫn đường"))

    # --- Reviews, favourites, preferences, history -------------------------------
    review_txt = ["Rất đáng để ghé thăm!", "Đông người nhưng đẹp", "Giá hợp lý, phục vụ tốt", "Sẽ quay lại",
                  "Cảnh đẹp, nên đi sáng sớm"]
    reviewed = set()
    for u in players[:5]:
        for loc in rng.sample(task_locs + [shop1, shop2], 4):
            if (u.user_id, loc.location_id) in reviewed:
                continue
            reviewed.add((u.user_id, loc.location_id))
            db.add(m.LocationReviews(location_id=loc.location_id, user_id=u.user_id, rating=rng.randint(3, 5),
                                     comment=rng.choice(review_txt)))
        for loc in rng.sample(task_locs, 3):
            db.add(m.UserLocationFavorites(user_id=u.user_id, location_id=loc.location_id))
        for tn in rng.sample(list(tags), 4):
            db.add(m.PreferenceTagWeights(tag_id=tags[tn].tag_id, user_id=u.user_id,
                                          weight=round(rng.uniform(0.1, 0.95), 2)))
        for cat in categories.values():
            db.add(m.CategoryVisitHistory(category_id=cat.category_id, user_id=u.user_id,
                                          visit_count=rng.randint(0, 12), last_visit=NOW - timedelta(days=rng.randint(1, 40))))
    if task_locs:
        db.add(m.LocalAmbassadors(location_id=task_locs[0].location_id, user_id=minh.user_id,
                                  month=TODAY.replace(day=1), checkin_count=14))

    # --- Gamification progress -------------------------------------------------
    for ach in db.exec(select(m.Achievements)).all()[:3]:
        db.add(m.UserAchievements(user_id=minh.user_id, achievement_id=ach.achievement_id,
                                  current_progress=ach.condition_value, is_unlocked=True,
                                  unlocked_at=NOW - timedelta(days=15)))
    ms = db.exec(select(m.Milestones)).first()
    if ms:
        db.add(m.UserMilestones(user_id=minh.user_id, milestone_id=ms.milestone_id))
    prompt = db.exec(select(m.DiscoveryPrompts)).first()
    if prompt:
        db.add(m.UserPrompts(user_id=minh.user_id, prompt_id=prompt.prompt_id, current_progress=1))

    # --- System -----------------------------------------------------------------
    for key, value in (("MAINTENANCE_MODE", "false"), ("DEFAULT_CHECKIN_RADIUS", "100"),
                       ("DAILY_CHEST_ENABLED", "true")):
        if not db.exec(select(m.SystemSettings).where(m.SystemSettings.config_key == key)).first():
            db.add(m.SystemSettings(config_key=key, config_value=value, updated_by=admin.user_id))
    for i in range(6):
        db.add(m.SystemMetrics(cpu_usage=round(rng.uniform(5, 60), 1), ram_usage=round(rng.uniform(30, 70), 1),
                               api_latency=round(rng.uniform(40, 300), 1), recorded_at=NOW - timedelta(hours=i)))
    db.add(m.UserFeedbacks(user_id=lan.user_id, feedback_type=m.FeedbackType.SUGGESTION,
                           content="Nên có chế độ tối cho bản đồ"))
    db.add(m.UserFeedbacks(user_id=huy.user_id, feedback_type=m.FeedbackType.BUG,
                           content="Đôi khi check-in GPS báo sai khoảng cách", status=m.FeedbackStatus.PROCESSING))
    for u in (admin, minh, lan):
        db.add(m.ActivityLog(user_id=u.user_id, action="LOGIN", status="SUCCESS", ip_address="127.0.0.1",
                             user_agent="seed-script"))

    db.commit()
    print(f"      users: {3 + len(players) + 2}, enterprises: 2, vouchers: {len(vouchers)}, posts: {len(posts)}")


def _sync_serial_sequences(db: Session, tables: list[str]) -> None:
    """Built-in seeders insert explicit integer IDs; move the SERIAL sequences past them."""
    if engine.dialect.name != "postgresql":
        return
    for t in tables:
        pk = SQLModel.metadata.tables[t].primary_key.columns.values()[0].name
        db.exec(text(
            f"SELECT setval(pg_get_serial_sequence('{t}', '{pk}'), "
            f"COALESCE((SELECT MAX({pk}) FROM {t}), 1), (SELECT COUNT(*) > 0 FROM {t}))"
        ))


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--no-seed", action="store_true", help="only create tables and apply RLS")
    parser.add_argument("--reset", action="store_true", help="TRUNCATE all app tables before seeding")
    parser.add_argument("--no-dataset", action="store_true",
                        help="skip importing the 360 locations from Vietnam_tourism_2026.json")
    args = parser.parse_args()

    host = DATABASE_URL.split("@")[-1].split("/")[0] if "@" in DATABASE_URL else DATABASE_URL
    print(f"Target database: {host}")

    create_tables()
    apply_rls()
    if args.no_seed:
        return
    if args.reset:
        reset_data()
    with Session(engine) as db:
        if db.exec(select(m.Users).where(m.Users.email == f"admin@{SEED_EMAIL_DOMAIN}")).first():
            print("[3/3] Sample data already present - skipping (use --reset to re-seed)")
            return
        seed(db, with_dataset=not args.no_dataset)
    print("Done.")


if __name__ == "__main__":
    main()
