# Dựng project Supabase mới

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

## Vì sao không dùng `schema.sql` nữa

`schema.sql` đã lỗi thời: thiếu 35 bảng backend đang dùng (`photo_tasks`, `social_posts`,
`enterprise_events`, `location_reviews`…) và `vouchers`/`achievements` là cấu trúc cũ.
`01_schema.sql` được sinh tự động — **không sửa tay**, sửa `models.py` rồi chạy:

```bash
python scripts/build_supabase_schema.py
```

## Ghi chú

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
