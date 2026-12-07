"""Tiện ích dùng chung cho các script làm giàu dữ liệu (OSM, Wikimedia, Supabase Storage)."""

from __future__ import annotations

import csv
import math
import os
import sys
from pathlib import Path
from typing import Iterable

SEEDING_DIR = Path(__file__).resolve().parent
BACKEND_DIR = SEEDING_DIR.parent
OUTPUT_DIR = SEEDING_DIR / "output"

# Cho phép import `database`, `services` ... của Backend và đọc Backend/.env
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from dotenv import load_dotenv  # noqa: E402

load_dotenv(BACKEND_DIR / ".env")

# Nominatim và Wikimedia yêu cầu User-Agent nhận diện được ứng dụng.
# Nên đặt SEED_USER_AGENT trong .env kèm email/URL liên hệ của bạn,
# ví dụ: SEED_USER_AGENT="my-tourism-seed/1.0 (contact: you@example.com)"
def _default_user_agent() -> str:
    # Mặc định dùng cùng User-Agent backend đang gửi tới Wikimedia (có URL liên hệ);
    # User-Agent chung chung kiểu "python-httpx" sẽ bị Wikimedia trả 403.
    from services.external_image_service import WIKIMEDIA_USER_AGENT

    return WIKIMEDIA_USER_AGENT.replace("location image fallback", "data seeding script")


USER_AGENT = os.getenv("SEED_USER_AGENT", "").strip() or _default_user_agent()


def get_engine():
    from database import engine

    return engine


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = p2 - p1
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def write_csv(path: Path, fieldnames: list[str], rows: Iterable[dict]) -> int:
    path.parent.mkdir(parents=True, exist_ok=True)
    count = 0
    # utf-8-sig để Excel hiển thị đúng tiếng Việt
    with open(path, "w", newline="", encoding="utf-8-sig") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames, extrasaction="ignore")
        writer.writeheader()
        for row in rows:
            writer.writerow(row)
            count += 1
    return count


def read_csv(path: Path) -> list[dict]:
    with open(path, newline="", encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))


def require_env(name: str) -> str:
    value = os.getenv(name, "").strip()
    if not value or "your-project" in value:
        sys.exit(f"Thiếu biến môi trường {name} trong Backend/.env")
    return value
