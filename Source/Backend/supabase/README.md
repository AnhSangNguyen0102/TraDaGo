# Supabase setup

The backend (FastAPI) owns all application data and connects straight to Postgres
through `DATABASE_URL`. The frontend uses Supabase **only for Auth**
(email sign-up, Google OAuth). This drives the rules below.

## 1. Fill in the environment files

`Source/Backend/.env` (already created, git-ignored):

| Key | Where to find it in the Supabase dashboard |
| --- | --- |
| `DATABASE_URL` | **Connect → Transaction pooler** URI, e.g. `postgresql://postgres.<ref>:<db-password>@aws-0-<region>.pooler.supabase.com:6543/postgres`. Use the pooler: the direct `db.<ref>.supabase.co` host is IPv6-only. |
| `SUPABASE_URL` | **Project Settings → API → Project URL** (`https://<ref>.supabase.co`). Used to fetch the JWKS that verifies Supabase Auth tokens. |

`Source/Frontend/.env` (already created, git-ignored):

| Key | Value |
| --- | --- |
| `REACT_APP_SUPABASE_URL` | same Project URL |
| `REACT_APP_SUPABASE_ANON_KEY` | **Project Settings → API Keys → anon / publishable** key (public by design) |

Never put the `service_role` / secret key in either file; nothing needs it.

## 2. Create tables, rules and sample data

```powershell
cd "Source/Backend"
venv\Scripts\python.exe scripts\setup_supabase.py
```

* creates the 73 tables from `models.py`
* applies `rls_policies.sql`: RLS on for every `public` table, no policies, and
  `anon` / `authenticated` lose all grants, so the public anon key cannot read or
  write app data through the REST Data API. The backend (table owner) is unaffected.
* seeds sample data (idempotent; `--reset` wipes and re-seeds, `--no-seed` skips it,
  `--no-dataset` skips the 360 locations from `Vietnam_tourism_2026.json`)

Re-run the script after adding new models so new tables get RLS too.

## 3. Supabase Auth settings (dashboard)

* **Authentication → URL Configuration**: Site URL `http://localhost:3000`, add
  redirect URLs for `http://localhost:3000` and `capacitor://localhost`.
* **Authentication → Providers → Google**: enable and paste the Google OAuth client
  if you use Google login.

## Sample accounts

All seeded accounts use the test password `TraDaGo@2026`.

| Email | Role | Notes |
| --- | --- | --- |
| `admin@tradago.example.com` | ADMIN | admin dashboard |
| `doanhnghiep1@tradago.example.com` | ENTERPRISE | Hội An Lantern Café: location, BOGO voucher, event, pending location submission |
| `doanhnghiep2@tradago.example.com` | ENTERPRISE | Hải Sản Biển Xanh Đà Nẵng: location, 20% voucher, event |
| `minh@tradago.example.com` | USER | richest profile: completed Hà Nội trip with check-ins, upcoming Đà Nẵng trip, achievements, vouchers |
| `lan@`, `huy@`, `thao@`, `khoa@`, `ngoc@tradago.example.com` | USER | friends, chats, posts, reviews, favourites |
| `choduyet@tradago.example.com` | USER | PENDING (login must be refused) |
| `bikhoa@tradago.example.com` | USER | BANNED (login must be refused) |

QR tokens for testing scans: `TRADAGO-QR-001` … `TRADAGO-QR-008`,
`TRADAGO-NPC-HOADON-001` (one-time, assigned to minh), event QR `EVENT-LANTERN-2026`.

---

## Alternative: rebuild a new project from the SQL Editor (scripts `01`–`05`)

Use this path to move to a fresh Supabase project by hand (no Python on the
machine) or to split and rejoin the old location data. The steps below are in
Vietnamese.

Chạy theo đúng thứ tự trong **SQL Editor** của project mới. **Tắt backend** trong lúc chạy.

| Bước | File | Việc |
|---|---|---|
| 1 | `01_schema.sql` | Tạo / bổ sung toàn bộ bảng (từ `models.py` + phần cũ của `schema.sql` mà backend còn dùng), bật RLS. Chạy lại nhiều lần được |
| 2 | `02_storage.sql` *(hoặc tự tạo bucket)* | Bucket `images` phải bật **Public** |
| 3 | Dashboard → Storage → `images` | Upload ảnh, giữ đúng tên/thư mục: `01.jpg`…`371.jpg`, `Test URL/banhkem1.jpg`, `banhkem/anh1.jpg`, `banhkem/anh3.jpg` |
| 4 | `03_tach_du_lieu_cu.sql` | **Chỉ khi** `cities`/`locations`/`locations_image` đã có dữ liệu: sao lưu + chuyển 3 bảng cũ sang schema `backup_truoc_05`, tạo lại 3 bảng trống |
| 5 | Script `05 – NẠP DỮ LIỆU ĐỊA ĐIỂM` | Sửa dòng `SET LOCAL app.new_ref` thành Project ID mới rồi chạy nguyên văn |
| 6 | `04_noi_lai_sau_05.sql` | **Chỉ khi đã chạy bước 4**: ghép địa điểm cũ → mới theo tên, chuyển đánh giá/yêu thích/lịch trình/nhiệm vụ/tag… sang UUID mới, nối lại khoá ngoại |
| 7 | Câu kiểm tra ở cuối script 05 | Kết quả rỗng = mọi ảnh trong DB đều có file thật trên Storage |
| 8 | `Backend/.env` | Đổi `DATABASE_URL`, `SUPABASE_URL` sang project mới; frontend đổi URL + anon key |

Nếu bước 6 báo `Không ghép được`, nó đã tự huỷ và liệt kê tên địa điểm cũ có dữ liệu quan trọng
(đánh giá, lịch trình…) nhưng không có tên tương ứng trong dữ liệu 05 — gửi danh sách đó để xử lý
(đổi tên cho khớp hoặc chọn địa điểm mới tương ứng), rồi chạy lại bước 6.
Khi app đã chạy ổn: `DROP SCHEMA backup_truoc_05 CASCADE;` để xoá bản sao lưu.

### Vì sao không dùng `schema.sql` nữa

`schema.sql` đã lỗi thời: thiếu 35 bảng backend đang dùng (`photo_tasks`, `social_posts`,
`enterprise_events`, `location_reviews`…) và `vouchers`/`achievements` là cấu trúc cũ.
`01_schema.sql` được sinh tự động — **không sửa tay**, sửa `models.py` rồi chạy:

```bash
python scripts/build_supabase_schema.py
```

### Ghi chú

- **ID giữ nguyên**: `city_id`, `image_id` là `SERIAL`; script 05 gọi `setval` nên bản ghi thêm mới
  sẽ nối tiếp (city 61487, image 376) mà không trùng ID cũ.
- **Thứ tự dòng**: script 05 chèn đúng thứ tự gốc, nhưng PostgreSQL không đảm bảo thứ tự khi
  `SELECT` không có `ORDER BY`. Muốn hiển thị theo thứ tự nào thì truy vấn phải `ORDER BY` cột đó
  (vd `image_id`, `display_order`).
- **RLS** bật cho mọi bảng `public` nhưng không có policy: backend kết nối bằng user `postgres`
  (chủ bảng) nên không bị ảnh hưởng; anon key nằm trong frontend sẽ không đọc/ghi trực tiếp
  được bảng nào (kể cả `users.passwordhash`).
- Cột thời gian theo `models.py` là `TIMESTAMP` (không múi giờ, lưu UTC); giá trị `+00` trong
  script 05 được lưu đúng.
