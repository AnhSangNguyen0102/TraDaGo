"""Sinh file supabase/01_schema.sql để dựng một project Supabase MỚI.

Cấu trúc DB thật của dự án là sự kết hợp của:
  1. models.py  – nguồn chính (backend gọi SQLModel.metadata.create_all khi khởi động)
  2. schema.sql – các bảng/cột cũ mà SQL thô vẫn dùng
     (vd: USER_PROFILES.IS_NEWBIE_GIFT_CLAIMED, MAP_TREASURES, LEADERBOARD_RECORDS…)

File sinh ra:
  - tạo kiểu ENUM + toàn bộ bảng của models.py theo đúng thứ tự khoá ngoại
  - thêm DEFAULT phía DB (gen_random_uuid(), now(), giá trị mặc định) để có thể
    INSERT trực tiếp trong SQL Editor mà không cần backend
  - bổ sung cột / bảng cũ chỉ có trong schema.sql
  - bật Row Level Security cho mọi bảng public (backend kết nối bằng user postgres
    nên không bị ảnh hưởng; chặn truy cập trực tiếp bằng anon key từ trình duyệt)

Chạy lại mỗi khi models.py thay đổi:
    python scripts/build_supabase_schema.py
"""

from __future__ import annotations

import datetime as dt
import enum
import re
import sys
import uuid
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

from sqlalchemy import create_mock_engine, text  # noqa: E402
from sqlalchemy.schema import CreateColumn, DefaultClause  # noqa: E402
from sqlmodel import SQLModel  # noqa: E402

import models  # noqa: E402,F401  (đăng ký toàn bộ bảng vào metadata)

LEGACY_SCHEMA = BACKEND_DIR / "schema.sql"
OUTPUT = BACKEND_DIR / "supabase" / "01_schema.sql"

_TABLE_RE = re.compile(r"CREATE TABLE (\w+) \((.*?)\n\);", re.S)
_NON_COLUMN_WORDS = {"PRIMARY", "CONSTRAINT", "UNIQUE", "FOREIGN", "CHECK"}


# ---------------------------------------------------------------------------
# DEFAULT phía DB
# ---------------------------------------------------------------------------

def _sql_literal(value) -> str | None:
    if isinstance(value, bool):
        return "TRUE" if value else "FALSE"
    if isinstance(value, enum.Enum):
        return "'" + value.name.replace("'", "''") + "'"  # SQLAlchemy lưu TÊN enum
    if isinstance(value, (int, float)):
        return str(value)
    if isinstance(value, str):
        return "'" + value.replace("'", "''") + "'"
    return None


def _server_default_for(column) -> str | None:
    default = column.default
    if default is None:
        return None
    arg = default.arg
    if getattr(default, "is_callable", False) or callable(arg):
        fn = getattr(arg, "__wrapped__", arg)
        name = getattr(fn, "__name__", "")
        if fn is uuid.uuid4 or name == "uuid4":
            return "gen_random_uuid()"
        if name in {"utcnow", "now"}:
            return "(now() AT TIME ZONE 'utc')"
        if name == "today":
            return "CURRENT_DATE"
        return None
    return _sql_literal(arg)


def add_server_defaults() -> None:
    for table in SQLModel.metadata.tables.values():
        for column in table.columns:
            if column.server_default is not None:
                continue
            expr = _server_default_for(column)
            if expr:
                column.server_default = DefaultClause(text(expr))


# ---------------------------------------------------------------------------
# DDL từ models.py
# ---------------------------------------------------------------------------

def _make_idempotent(stmt: str) -> str:
    """Cho phép chạy lại trên DB đã có sẵn bảng (vd backend đã create_all trước)."""
    if stmt.startswith("CREATE TYPE"):
        return f"DO $$ BEGIN {stmt} EXCEPTION WHEN duplicate_object THEN NULL; END $$;"
    stmt = re.sub(r"^CREATE TABLE (?!IF NOT EXISTS)", "CREATE TABLE IF NOT EXISTS ", stmt)
    stmt = re.sub(r"^CREATE (UNIQUE )?INDEX (?!IF NOT EXISTS)", r"CREATE \1INDEX IF NOT EXISTS ", stmt)
    return stmt


def model_ddl() -> list[str]:
    statements: list[str] = []

    def collect(sql, *args, **kwargs):
        statements.append(_make_idempotent(str(sql.compile(dialect=engine.dialect)).strip() + ";"))

    engine = create_mock_engine("postgresql+psycopg2://", collect)
    SQLModel.metadata.create_all(engine, checkfirst=False)
    return statements


def existing_table_fixes() -> list[str]:
    """Bảng đã tồn tại (CREATE TABLE IF NOT EXISTS bị bỏ qua) vẫn được bổ sung
    cột còn thiếu và DEFAULT phía DB."""
    dialect = create_mock_engine("postgresql+psycopg2://", lambda *a, **k: None).dialect
    out: list[str] = []
    for table in SQLModel.metadata.sorted_tables:
        for column in table.columns:
            if column.primary_key:
                continue
            col_sql = str(CreateColumn(column).compile(dialect=dialect)).strip()
            out.append(f"ALTER TABLE {table.name} ADD COLUMN IF NOT EXISTS {col_sql};")
        for column in table.columns:
            if column.server_default is not None:
                expr = column.server_default.arg.text
                out.append(f"ALTER TABLE {table.name} ALTER COLUMN {column.name} SET DEFAULT {expr};")
    return out


# ---------------------------------------------------------------------------
# Phần cũ từ schema.sql
# ---------------------------------------------------------------------------

def _relax_legacy_column(definition: str) -> str:
    """Cột cũ được thêm vào bảng mà ORM ghi: không được làm hỏng INSERT của ORM.

    - bỏ REFERENCES/UNIQUE (bảng đích có thể chưa tồn tại, ORM không điền giá trị)
    - NOT NULL mà không có DEFAULT -> cho phép NULL
    """
    definition = re.sub(r"\s+REFERENCES\s+\w+\s*\(\w+\)", "", definition, flags=re.I)
    definition = re.sub(r"\s+UNIQUE\b", "", definition, flags=re.I)
    if re.search(r"\bNOT NULL\b", definition, re.I) and not re.search(r"\bDEFAULT\b", definition, re.I):
        definition = re.sub(r"\bNOT NULL\b", "NULL", definition, flags=re.I)
    return " ".join(definition.split())


skipped_legacy: list[str] = []
_BACKEND_SOURCE: str | None = None


def _used_in_backend(table: str) -> bool:
    """Bảng cũ chỉ được giữ nếu code backend (ngoài tests) còn nhắc tới nó."""
    global _BACKEND_SOURCE
    if _BACKEND_SOURCE is None:
        files = [BACKEND_DIR / "main.py"]
        for folder in ("routers", "crud", "services", "api", "core"):
            files += (BACKEND_DIR / folder).rglob("*.py")
        _BACKEND_SOURCE = "\n".join(f.read_text(encoding="utf-8", errors="ignore") for f in files)
    return re.search(rf"\b{table}\b", _BACKEND_SOURCE, re.I) is not None


def legacy_parts() -> tuple[list[str], list[str]]:
    src = LEGACY_SCHEMA.read_text(encoding="utf-8")
    model_tables = SQLModel.metadata.tables
    alters: list[str] = []
    tables: list[str] = []

    for raw_name, body in _TABLE_RE.findall(src):
        name = raw_name.lower()
        if name not in model_tables:
            if not _used_in_backend(name):
                skipped_legacy.append(name)
                continue
            tables.append(f"CREATE TABLE IF NOT EXISTS {name} ({body}\n);")
            tables += [
                _make_idempotent(stmt.strip() + ";")
                for stmt in re.findall(rf"(CREATE (?:UNIQUE )?INDEX [^;]*\bON {raw_name}\b[^;]*);", src, re.I)
            ]
            continue

        model_cols = {c.name for c in model_tables[name].columns}
        for line in body.splitlines():
            stripped = line.strip().rstrip(",")
            if not stripped or stripped.startswith("--"):
                continue
            col = stripped.split()[0]
            if col.upper() in _NON_COLUMN_WORDS or col.lower() in model_cols:
                continue
            alters.append(f"ALTER TABLE {name} ADD COLUMN IF NOT EXISTS {_relax_legacy_column(stripped)};")
    return alters, tables


RLS_BLOCK = """DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;
END $$;"""


PREPARE_OUTPUT = BACKEND_DIR / "supabase" / "03_tach_du_lieu_cu.sql"
LOCATION_TABLES = ("cities", "locations", "locations_image")

PREPARE_HEADER = """-- =====================================================================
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

-- 3. Tạo lại 3 bảng trống (cùng cấu trúc với 01_schema.sql)"""


def write_prepare_script(ddl: list[str], alters: list[str]) -> None:
    pattern = re.compile(
        rf"^(CREATE TABLE IF NOT EXISTS|CREATE (UNIQUE )?INDEX IF NOT EXISTS \w+ ON) ({'|'.join(LOCATION_TABLES)}) \("
    )
    table_ddl = [s for s in ddl if pattern.match(s)]
    table_alters = [s for s in alters if re.match(rf"ALTER TABLE ({'|'.join(LOCATION_TABLES)}) ", s)]
    rls = [f"ALTER TABLE public.{t} ENABLE ROW LEVEL SECURITY;" for t in LOCATION_TABLES]
    body = "\n\n".join([PREPARE_HEADER, *table_ddl, *table_alters, *rls, "COMMIT;", ""])
    PREPARE_OUTPUT.write_text(body, encoding="utf-8")
    print(f"Đã ghi {PREPARE_OUTPUT} ({len(table_ddl)} lệnh tạo bảng/index)")


def main() -> None:
    add_server_defaults()
    ddl = model_ddl()
    alters, legacy_tables = legacy_parts()

    parts = [
        "-- =====================================================================",
        "--  01 – CẤU TRÚC DATABASE (sinh tự động bởi scripts/build_supabase_schema.py)",
        "--  KHÔNG sửa tay: sửa models.py rồi chạy lại script.",
        "--  Chạy trong SQL Editor của project Supabase MỚI. Chạy lại nhiều lần được,",
        "--  kể cả khi backend đã tự tạo một phần bảng trước đó (bỏ qua thứ đã có).",
        "-- =====================================================================",
        "",
        "BEGIN;",
        "",
        "-- ---------------------------------------------------------------------",
        "-- PHẦN A. KIỂU ENUM, BẢNG VÀ INDEX TỪ models.py",
        "-- ---------------------------------------------------------------------",
        *ddl,
        "",
        "-- ---------------------------------------------------------------------",
        "-- PHẦN A2. BẢNG ĐÃ CÓ SẴN (vd backend đã tự tạo): bổ sung cột thiếu + DEFAULT",
        "-- ---------------------------------------------------------------------",
        *existing_table_fixes(),
        "",
        "-- ---------------------------------------------------------------------",
        "-- PHẦN B. CỘT CŨ TỪ schema.sql MÀ SQL THÔ TRONG BACKEND VẪN DÙNG",
        "-- ---------------------------------------------------------------------",
        *alters,
        "",
        "-- ---------------------------------------------------------------------",
        "-- PHẦN C. BẢNG CŨ CHỈ CÓ TRONG schema.sql (crud_gamification.py dùng)",
        "-- ---------------------------------------------------------------------",
        *legacy_tables,
        "",
        "-- ---------------------------------------------------------------------",
        "-- PHẦN D. BẬT ROW LEVEL SECURITY CHO MỌI BẢNG public",
        "--   Backend dùng DATABASE_URL (user postgres, chủ sở hữu bảng) nên không bị chặn.",
        "--   Không có policy => anon key trên frontend KHÔNG đọc/ghi được bảng nào.",
        "-- ---------------------------------------------------------------------",
        RLS_BLOCK,
        "",
        "COMMIT;",
        "",
    ]
    write_prepare_script(ddl, alters)
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text("\n\n".join(p for p in parts if p is not None).replace("\n\n\n", "\n\n"), encoding="utf-8")
    print(f"Đã ghi {OUTPUT} ({len(ddl)} lệnh từ models, {len(alters)} cột cũ, {len(legacy_tables)} lệnh bảng cũ)")
    print("Bỏ qua bảng cũ không còn dùng:", ", ".join(skipped_legacy) or "(không có)")


if __name__ == "__main__":
    main()
