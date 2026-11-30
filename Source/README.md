# 🇻🇳 Du Lịch Thông Minh Việt Nam (Smart Tourism Vietnam)

Nền tảng du lịch thông minh hỗ trợ AI, giúp du khách khám phá Việt Nam với trải nghiệm gamification, lập kế hoạch hành trình tự động, và tương tác cộng đồng thời gian thực.

## 📸 Ảnh chụp màn hình

> _Phần này sẽ được bổ sung ảnh chụp màn hình thực tế của ứng dụng._

## ✨ Tính năng chính

### Người dùng
- **Đăng ký / Đăng nhập** – Email OTP, Google OAuth, Supabase Auth
- **Khám phá địa điểm** – Tìm kiếm, lọc theo danh mục, xem chi tiết địa điểm trên bản đồ
- **Lập kế hoạch hành trình** – AI tự động gợi ý lịch trình dựa trên sở thích và vị trí
- **Gamification** – Nhiệm vụ hàng ngày, thành tựu, bảng xếp hạng, rương kho báu
- **Social Quest** – Nhiệm vụ nhóm thời gian thực (multiplayer) qua Redis Pub/Sub
- **Hidden Quest** – Nhiệm vụ ẩn, khám phá địa điểm bí mật
- **Xác minh bằng AI** – Chụp ảnh tại địa điểm, Gemini AI xác minh check-in
- **Cộng đồng** – Bài viết, bình luận, chia sẻ trải nghiệm du lịch
- **Chat hỗ trợ** – Hệ thống chat hỗ trợ người dùng
- **Voucher** – Đổi điểm lấy voucher khuyến mãi

### Doanh nghiệp
- **Đăng ký địa điểm** – Doanh nghiệp đăng ký và quản lý địa điểm du lịch
- **Sự kiện doanh nghiệp** – Tạo và quản lý sự kiện tại địa điểm
- **Voucher doanh nghiệp** – Phát hành voucher khuyến mãi

### Quản trị viên
- **Dashboard quản trị** – Duyệt địa điểm, quản lý người dùng
- **Kiểm duyệt nội dung** – Duyệt bài viết cộng đồng

## 🛠️ Tech Stack

### Backend
| Công nghệ | Mô tả |
|-----------|-------|
| **FastAPI** | Web framework Python hiệu năng cao |
| **SQLModel** | ORM kết hợp SQLAlchemy + Pydantic |
| **Supabase** | PostgreSQL database + Auth |
| **Redis** | Cache & Pub/Sub cho Social Quest real-time |
| **Google Gemini AI** | Xác minh ảnh check-in, gợi ý hành trình |
| **Uvicorn** | ASGI server |

### Frontend
| Công nghệ | Mô tả |
|-----------|-------|
| **React 19** | UI framework |
| **Capacitor** | Đóng gói APK cho Android |
| **Leaflet** | Bản đồ tương tác |
| **Supabase JS** | Auth client (Google OAuth) |
| **Axios** | HTTP client |
| **Lucide React** | Icon library |

### Infrastructure
| Công nghệ | Mô tả |
|-----------|-------|
| **Render** | Deploy Backend |
| **Vercel** | Deploy Frontend (Web) |
| **Docker** | Container hóa cho phát triển local |
| **GitHub Actions** | CI/CD |

## 📁 Cấu trúc thư mục

```
SmartTourismSystem/
├── Backend/                    # API Server (FastAPI)
│   ├── api/                    # Route handlers (planning, locations, trips, ...)
│   ├── core/                   # Cấu hình, bảo mật, middleware
│   ├── crud/                   # Tầng truy vấn CSDL (CRUD operations)
│   ├── routers/                # Định tuyến API (auth, gamification, ...)
│   ├── services/               # Logic nghiệp vụ (AI, key manager, ...)
│   ├── migrations/             # SQL migration scripts
│   ├── tests/                  # Unit tests
│   ├── main.py                 # Entry point ứng dụng
│   ├── models.py               # SQLModel schema
│   ├── schemas.py              # Pydantic validation models
│   ├── database.py             # Kết nối CSDL
│   ├── requirements.txt        # Dependencies
│   ├── Dockerfile              # Container build
│   └── .env.example            # Mẫu biến môi trường
├── Frontend/                   # Ứng dụng React
│   ├── src/
│   │   ├── components/         # React components
│   │   ├── screens/            # Màn hình chính
│   │   ├── services/           # API service layer
│   │   ├── config/             # Cấu hình (API URL, auth redirect)
│   │   ├── lib/                # Thư viện (Supabase client)
│   │   └── App.js              # Root component
│   ├── public/                 # Static files
│   ├── package.json            # Dependencies
│   └── .env.example            # Mẫu biến môi trường
├── docker-compose.yml          # Docker Compose cho dev local
├── render.yaml                 # Cấu hình deploy Render
├── .vercelignore               # File ignore cho Vercel
└── README.md                   # Tài liệu này
```

## 🚀 Cài đặt & Chạy Local

### Yêu cầu hệ thống
- **Python** >= 3.10
- **Node.js** >= 18
- **PostgreSQL** >= 15 (hoặc dùng Docker)
- **Redis** >= 7 (hoặc dùng Docker)

### Cách 1: Chạy bằng Docker (Khuyến nghị)

```bash
# Clone repository
git clone https://github.com/your-org/SmartTourismSystem.git
cd SmartTourismSystem

# Tạo file .env (tùy chọn - Docker Compose có giá trị mặc định cho dev)
cp Backend/.env.example Backend/.env

# Khởi chạy tất cả services
docker-compose up --build
```

Backend sẽ chạy tại `http://localhost:8000`, Database tại `localhost:5432`, Redis tại `localhost:6379`.

### Cách 2: Chạy thủ công

#### Backend

```bash
cd Backend

# Tạo môi trường ảo Python
python -m venv venv
# Windows:
.\venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Cài đặt dependencies
pip install -r requirements.txt

# Tạo file .env từ mẫu và điền giá trị thực tế
cp .env.example .env
# Chỉnh sửa .env với thông tin CSDL, API key, ...

# Khởi chạy server
uvicorn main:app --reload --port 8000
```

#### Frontend

```bash
cd Frontend

# Cài đặt dependencies
npm install

# Tạo file .env từ mẫu
cp .env.example .env
# Chỉnh sửa .env (API URL, Supabase, Google OAuth)

# Khởi chạy development server
npm start
```

Frontend sẽ chạy tại `http://localhost:3000`.

## ⚙️ Biến Môi trường

### Backend (`Backend/.env`)

| Biến | Mô tả | Bắt buộc |
|------|-------|----------|
| `DATABASE_URL` | Connection string PostgreSQL | ✅ |
| `SECRET_KEY` | Khóa bí mật JWT (>= 32 ký tự) | ✅ |
| `SUPABASE_URL` | URL dự án Supabase | ✅ |
| `ENVIRONMENT` | `development` hoặc `production` | ✅ |
| `REDIS_URL` | Connection string Redis | ✅ (cho Social Quest) |
| `GEMINI_API_KEY` | Google Gemini API key | ✅ (cho AI) |
| `GEMINI_API_KEY_1..6` | Key xoay vòng bổ sung | Tùy chọn |
| `CORS_ORIGINS` | Danh sách origin cho phép (phân tách bằng dấu phẩy) | Tùy chọn |
| `SMTP_HOST` | SMTP server host | Tùy chọn (cho email) |
| `SMTP_PORT` | SMTP server port | Tùy chọn |
| `SMTP_USERNAME` | SMTP username | Tùy chọn |
| `SMTP_PASSWORD` | SMTP password | Tùy chọn |
| `SMTP_SENDER` | Email người gửi | Tùy chọn |

> Xem đầy đủ tại `Backend/.env.example`

### Frontend (`Frontend/.env`)

| Biến | Mô tả | Bắt buộc |
|------|-------|----------|
| `REACT_APP_API_URL` | URL Backend API | ✅ |
| `REACT_APP_SUPABASE_URL` | URL dự án Supabase | ✅ |
| `REACT_APP_SUPABASE_ANON_KEY` | Supabase anonymous key | ✅ |
| `REACT_APP_GOOGLE_CLIENT_ID` | Google OAuth Client ID | ✅ (cho Google Login) |
| `REACT_APP_AUTH_REDIRECT_URL` | URL redirect sau xác thực | Tùy chọn |

> Xem đầy đủ tại `Frontend/.env.example`

## 🌐 Deploy Production

### Backend → Render

1. Kết nối repository GitHub với Render
2. Render sẽ tự động đọc `render.yaml` để cấu hình
3. Thiết lập biến môi trường trong Render Dashboard → Environment
4. Deploy tự động khi push lên branch `main`

### Frontend → Vercel

1. Import repository vào Vercel
2. Chọn thư mục root: `Frontend`
3. Thiết lập biến môi trường trong Vercel Dashboard → Settings → Environment Variables
4. Deploy tự động khi push lên branch `main`

### Build APK Android

```bash
cd Frontend

# Build production
npm run build

# Đồng bộ với Capacitor
npx cap sync android

# Mở Android Studio để build APK
npx cap open android
```

> Lưu ý: Cần cài đặt Android Studio và SDK trước khi build APK.

## 📖 API Documentation

Sau khi khởi chạy Backend, truy cập:
- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`

## ❓ FAQ

**Q: Lỗi kết nối Database khi chạy local?**
> Kiểm tra `DATABASE_URL` trong `.env`. Nếu dùng Docker, chạy `docker-compose up db` trước.

**Q: Google Login không hoạt động?**
> Đảm bảo đã thiết lập `REACT_APP_GOOGLE_CLIENT_ID` với Client ID hợp lệ từ Google Cloud Console.

**Q: Social Quest không hoạt động?**
> Social Quest cần Redis. Kiểm tra `REDIS_URL` trong `.env` của Backend.

**Q: Backend trả về lỗi 429 (Too Many Requests)?**
> Rate limiting đang bật. Điều chỉnh `RATE_LIMIT_REQUESTS` và `RATE_LIMIT_WINDOW_SECONDS` trong `.env`.

**Q: Làm sao để chạy trên điện thoại thật?**
> Đổi `REACT_APP_API_URL` trong `Frontend/.env` thành IP LAN của máy (ví dụ: `http://192.168.1.10:8000`).

## 🔧 Troubleshooting

| Vấn đề | Giải pháp |
|--------|-----------|
| `SECRET_KEY` lỗi trong production | Đảm bảo SECRET_KEY >= 32 ký tự và không phải giá trị mặc định |
| Lỗi CORS | Thêm origin của frontend vào `CORS_ORIGINS` |
| Gemini AI timeout | Kiểm tra API key hợp lệ, hoặc thêm nhiều key xoay vòng |
| Redis connection refused | Đảm bảo Redis đang chạy và `REDIS_URL` đúng |
| Build Frontend lỗi | Chạy `npm install` lại, kiểm tra Node.js >= 18 |

## 📄 Giấy phép

Dự án này được phát hành theo giấy phép riêng. Liên hệ đội ngũ phát triển để biết thêm chi tiết.
