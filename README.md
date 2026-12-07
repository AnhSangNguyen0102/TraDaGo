<div align="center">

<img src="Source/Frontend/assets/logo.png" alt="TraDaGo logo" width="120" />

# TraDaGo

**Đi đâu cũng thành chuyến phiêu lưu — du lịch Việt Nam thông minh, vui như chơi game.**

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![FastAPI](https://img.shields.io/badge/FastAPI-Python-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Capacitor](https://img.shields.io/badge/Capacitor-8-119EFF?logo=capacitor&logoColor=white)](https://capacitorjs.com/)
[![three.js](https://img.shields.io/badge/three.js-3D-000000?logo=threedotjs&logoColor=white)](https://threejs.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres-3FCF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![Leaflet](https://img.shields.io/badge/Leaflet-map-199900?logo=leaflet&logoColor=white)](https://leafletjs.com/)
[![Gemini](https://img.shields.io/badge/Google_Gemini-AI-8E75B2?logo=googlegemini&logoColor=white)](https://ai.google.dev/)
[![Android](https://img.shields.io/badge/Android-APK-3DDC84?logo=android&logoColor=white)](https://developer.android.com/)

[Giới thiệu](#-giới-thiệu) ·
[Tính năng](#-tính-năng-nổi-bật) ·
[Kiến trúc](#-kiến-trúc--tech-stack) ·
[Cài đặt](#-cài-đặt--chạy-thử) ·
[Roadmap](#-roadmap) ·
[Đóng góp](#-đóng-góp) ·
[English](#-english-summary)

</div>

---

## 🌏 Giới thiệu

**TraDaGo** là ứng dụng du lịch thông minh dành cho Việt Nam. Bạn chọn thành phố và sở thích, TraDaGo gợi ý một lộ trình gồm các **điểm tham quan, nơi lưu trú và quán ăn**, rồi biến chuyến đi thành một trò chơi: đến tận nơi để check-in, làm nhiệm vụ, mở rương báu, tích **xu** và đổi lấy voucher của doanh nghiệp địa phương.

Ứng dụng chạy trên web và được đóng gói thành app Android bằng Capacitor, với giao diện tự đổi phong cách theo nhóm tuổi, một mascot 3D đồng hành và bản đồ lộ trình 3D dạng diorama.

**Vì sao TraDaGo?**

- 🧭 **Bớt mất thời gian lên kế hoạch:** lộ trình được gợi ý theo sở thích, ngân sách và vị trí, không phải tự ghép từng điểm.
- 🎮 **Đi chơi có động lực:** check-in thật tại điểm đến, nhiệm vụ, bảng xếp hạng, thành tựu.
- 🏪 **Kết nối du khách với doanh nghiệp địa phương:** doanh nghiệp đăng ký điểm, tổ chức sự kiện, phát voucher; du khách dùng xu để đổi.
- 👨‍👩‍👧 **Hợp với mọi lứa tuổi:** từ trẻ em đến người cao tuổi đều có giao diện riêng, dễ dùng.

> 📸 **Ảnh chụp màn hình:** repo hiện chưa có ảnh chụp giao diện. Đóng góp ảnh (đặt trong `docs/screenshots/`) rất được hoan nghênh.

---

## ✨ Tính năng nổi bật

### 🗺️ Lập lộ trình theo thành phố
- Nhập thành phố, sở thích (tag), ngân sách; backend chấm điểm địa điểm bằng độ tương đồng tag (Jaccard) và khoảng cách, sắp xếp thành lộ trình nhiều trạm.
- Danh mục điểm: **Điểm tham quan**, **Nơi lưu trú**, **Quán ăn**.
- Lưu lịch sử chuyến đi, xem lại chi tiết từng trạm; đánh dấu địa điểm yêu thích.

### 🏙️ Bản đồ lộ trình 3D dạng diorama
- Thành phố được dựng thủ tục bằng **three.js** thành một "mảnh đất" thu nhỏ, với **3 mẫu địa hình**: đô thị sông/hồ (Hà Nội, Huế, Hội An, TP.HCM…), thành phố biển (Đà Nẵng, Nha Trang, Phú Quốc…) và đồi núi/cao nguyên (Đà Lạt, Sa Pa, Ninh Bình…).
- **Pin đánh số** cho từng trạm, đường đi nối các trạm, **thẻ địa điểm vuốt ngang** để chuyển trạm.
- Tối ưu cho điện thoại: gộp mesh còn khoảng 20 draw call, tự hạ chất lượng trên máy yếu và **tự quay về bản đồ 2D (Leaflet)** khi thiết bị không hỗ trợ WebGL.

### 📍 Check-in & nhiệm vụ tại điểm đến
- Check-in bằng **GPS**: chỉ hợp lệ khi bạn ở trong bán kính quy định của trạm, có chống check-in trùng.
- Nhiệm vụ tại điểm: trả lời câu hỏi, **quét mã QR**, chụp ảnh được **Google Gemini** kiểm tra.
- Lớp **"sương mù" (fog of war)** trên bản đồ: nơi nào đã check-in thì sương tan.

### 🎁 Gamification
- Nhiệm vụ hằng ngày, chuỗi điểm danh, **thành tựu**, **bảng xếp hạng**.
- **Nhiệm vụ ẩn & rương báu** ẩn quanh các địa điểm.
- **Social Quest** thời gian thực: ghép cặp người chơi ở gần qua WebSocket + Redis.
- Tích **xu** và **đổi voucher** của doanh nghiệp, quản lý voucher đã nhận/đã dùng.

### 🎨 Giao diện theo nhóm tuổi & mascot 3D
- 5 chủ đề chọn trong phần Cài đặt: **Hoạt hình dễ thương** (6–12), **Hiện đại & Pop** (13–17), **Rừng xanh phiêu lưu** (mọi lứa tuổi, mặc định), **Lịch sử & Thiên nhiên** (18–54), **Dễ nhìn** (55+: chữ lớn, tương phản cao, tắt hiệu ứng chuyển động).
- **Mascot 3D động** dựng bằng three.js, xuất hiện cả trong diorama.

### 👥 Cộng đồng & hỗ trợ
- Bảng tin cộng đồng (bài viết, bình luận, lượt thích), tìm bạn đồng hành, trò chuyện.
- **Chatbot hỗ trợ** và gửi phiếu hỗ trợ.
- Đăng nhập bằng **Google** hoặc email (OTP), xác thực JWT.

### 🏢 Dành cho doanh nghiệp & quản trị viên
- **Doanh nghiệp:** đăng ký địa điểm, tạo sự kiện, phát hành và theo dõi voucher.
- **Quản trị viên:** duyệt địa điểm, xác minh doanh nghiệp, kiểm duyệt nội dung cộng đồng.

---

## 🏗️ Kiến trúc & Tech stack

```mermaid
flowchart LR
    subgraph Client["📱 Client — React 19 + Capacitor"]
        UI["Màn hình & chủ đề theo tuổi"]
        Map2D["Leaflet (2D)"]
        Map3D["three.js diorama + mascot"]
        Native["Capacitor: GPS, Camera,<br/>QR, Notifications"]
    end

    subgraph API["⚙️ Backend — FastAPI"]
        Routers["Routers: auth, planning, trips,<br/>tasks, vouchers, community, admin…"]
        Core["Core: thuật toán lộ trình,<br/>GPS, bảo mật, rate limit"]
        Services["Services: AI verification,<br/>email, ảnh địa điểm"]
    end

    DB[("Supabase<br/>PostgreSQL + Storage")]
    Redis[("Redis<br/>Pub/Sub")]
    Gemini["Google Gemini"]
    Google["Google OAuth"]
    OSRM["OSRM (tùy chọn)"]

    Client -- "REST / WebSocket" --> API
    Client -. "Đăng nhập" .-> Google
    API --> DB
    API --> Redis
    Services --> Gemini
    Core -.-> OSRM
```

| Tầng | Công nghệ |
|------|-----------|
| **Frontend** | React 19 (Create React App), Leaflet, three.js, Axios, Lucide React, `@react-oauth/google`, Supabase JS |
| **Mobile** | Capacitor 8 (Android): Geolocation, Camera, Barcode Scanner, Local Notifications, Preferences |
| **Backend** | FastAPI, Uvicorn, SQLModel / SQLAlchemy 2, Pydantic v2, python-jose / PyJWT |
| **Dữ liệu** | Supabase (PostgreSQL + Storage), Redis (Social Quest, khóa phân tán) |
| **AI** | Google Gemini (kiểm tra ảnh check-in, xoay vòng nhiều API key) |
| **Kiểm thử** | pytest (backend), Jest + Testing Library (frontend) |
| **Đóng gói** | Dockerfile cho backend, Android Studio cho APK |

---

## 🚀 Cài đặt & chạy thử

### Yêu cầu

- **Python** 3.10 trở lên (Dockerfile dùng 3.11)
- **Node.js** 18 trở lên và npm
- Một cơ sở dữ liệu **PostgreSQL** (khuyến nghị Supabase)
- **Redis** (chỉ cần cho Social Quest)
- **Android Studio** (chỉ khi build APK)

```bash
git clone https://github.com/AnhSangNguyen0102/TraDaGo.git
cd TraDaGo
```

### 1. Backend (FastAPI)

```bash
cd Source/Backend

python -m venv venv
# Windows (PowerShell)
.\venv\Scripts\Activate.ps1
# macOS / Linux
source venv/bin/activate

pip install -r requirements.txt

cp .env.example .env   # rồi điền giá trị thật vào .env
uvicorn main:app --reload --port 8000
```

Sau khi chạy, tài liệu API tương tác có tại `http://localhost:8000/docs` (Swagger) và `http://localhost:8000/redoc`.

**Biến môi trường chính** (đầy đủ trong [`Source/Backend/.env.example`](Source/Backend/.env.example)):

| Nhóm | Biến | Ghi chú |
|------|------|---------|
| Cơ sở dữ liệu | `DATABASE_URL`, `DB_ECHO` | Chuỗi kết nối PostgreSQL |
| Môi trường | `ENVIRONMENT`, `REQUIRE_HTTPS`, `RATE_LIMIT_*` | Bật/tắt rate limit và HTTPS |
| Bảo mật | `SECRET_KEY`, `ALGORITHM`, `ACCESS_TOKEN_EXPIRE_MINUTES` | `SECRET_KEY` cần đủ dài, không dùng giá trị mặc định khi lên production |
| Supabase | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Service role key **chỉ** dùng cho script seed, không bao giờ đưa vào frontend |
| Google | `GOOGLE_CLIENT_ID` | Thiếu biến này, endpoint đăng nhập Google trả về 503 |
| CORS | `CORS_ORIGINS`, `TRUSTED_HOSTS` | Thêm origin của frontend vào đây |
| AI | `GEMINI_API_KEY`, `GEMINI_API_KEY_1..6` | Các key phụ để xoay vòng khi hết quota |
| Realtime | `REDIS_URL` | Cho Social Quest |
| Email OTP | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_SENDER` | Tùy chọn |
| Lộ trình | `AVG_CITY_SPEED_KMH`, `OSRM_BASE_URL` | Ước lượng thời gian di chuyển |
| Seed dữ liệu | `SEED_USER_AGENT` | User-Agent khi gọi Nominatim/Wikimedia |

> 🗄️ **Cơ sở dữ liệu:** các script SQL cho Supabase nằm trong [`Source/Backend/supabase/`](Source/Backend/supabase/), dữ liệu mẫu và script seed trong [`Source/Backend/database_seeding/`](Source/Backend/database_seeding/) (xem README của từng thư mục).

**Chạy test backend:**

```bash
cd Source/Backend
pytest
```

**Hoặc chạy bằng Docker:**

```bash
cd Source/Backend
docker build -t tradago-backend .
docker run --env-file .env -p 8000:8000 tradago-backend
```

### 2. Frontend (React)

```bash
cd Source/Frontend
npm install
cp .env.example .env   # rồi điền giá trị
npm start
```

Ứng dụng web chạy tại `http://localhost:3000`.

| Biến | Ghi chú |
|------|---------|
| `REACT_APP_API_URL` | URL backend, ví dụ `http://localhost:8000`. Khi thử trên điện thoại thật, dùng IP LAN của máy chạy backend |
| `REACT_APP_SUPABASE_URL`, `REACT_APP_SUPABASE_ANON_KEY` | Supabase (chỉ dùng anon key công khai) |
| `REACT_APP_GOOGLE_CLIENT_ID` | OAuth Client ID (Web) cho đăng nhập Google |
| `REACT_APP_AUTH_REDIRECT_URL` | URL chuyển hướng sau khi đăng nhập |

Chạy test frontend: `npm test`.

### 3. Build bản production & APK Android

```bash
cd Source/Frontend
CI=false npx react-scripts build   # xem "Lỗi đã biết" bên dưới
npx cap sync android
npx cap open android               # build/ký APK trong Android Studio
```

### ⚠️ Lỗi đã biết

- **`npm run build` không chạy được trong cmd của Windows.** Script `build` được khai báo là `CI=false react-scripts build`, cú pháp gán biến môi trường kiểu Unix mà `cmd.exe` không hiểu. Cách khắc phục: chạy trong **bash** (Git Bash, WSL, macOS/Linux):

  ```bash
  CI=false npx react-scripts build
  ```

---

## 📁 Cấu trúc thư mục

```
TraDaGo/
├── docs/                         # Tài liệu hệ thống (kiến trúc, API, CSDL, UI, triển khai)
├── Source/
│   ├── Backend/                  # FastAPI
│   │   ├── main.py               # Điểm vào ứng dụng, đăng ký router & middleware
│   │   ├── api/                  # planning, trips, locations, leaderboard, achievements…
│   │   ├── routers/              # auth, enterprise, voucher, community, admin, social/hidden quest…
│   │   ├── core/                 # Cấu hình, bảo mật, thuật toán lộ trình, GPS, Redis lock
│   │   ├── crud/                 # Lớp truy vấn CSDL
│   │   ├── services/             # Gemini AI, email, ảnh địa điểm, chatbot hỗ trợ
│   │   ├── models.py / schemas.py
│   │   ├── migrations/           # Migration SQL
│   │   ├── supabase/             # Script dựng schema & storage trên Supabase
│   │   ├── database_seeding/     # Dữ liệu mẫu & script seed
│   │   ├── tests/                # Bộ test pytest
│   │   ├── Dockerfile
│   │   └── .env.example
│   └── Frontend/                 # React + Capacitor
│       ├── src/
│       │   ├── screens/          # Màn hình: Home, Trip, Auth, hồ sơ, quản trị…
│       │   ├── components/       # CityDiorama, Mascot, Map, FogOfWar, Voucher, SocialQuest…
│       │   ├── theme/            # Chủ đề giao diện theo nhóm tuổi
│       │   ├── services/         # Client gọi API (Axios)
│       │   ├── platform/         # Lớp trừu tượng web/native (GPS, camera, storage)
│       │   └── navigation/       # Điều hướng
│       ├── android/              # Dự án Android (Capacitor)
│       ├── public/
│       ├── capacitor.config.ts
│       └── package.json
└── README.md
```

Tài liệu chi tiết hơn: [`docs/README.md`](docs/README.md) · [`Source/README.md`](Source/README.md) · [`Source/Frontend/README.md`](Source/Frontend/README.md)

---

## 🛣️ Roadmap

- [x] Lập lộ trình theo thành phố và sở thích
- [x] Check-in GPS, nhiệm vụ Q&A / QR / ảnh AI
- [x] Xu, voucher, thành tựu, bảng xếp hạng, rương báu
- [x] Đăng nhập Google
- [x] Giao diện theo nhóm tuổi + mascot 3D
- [x] Bản đồ lộ trình 3D dạng diorama (3 mẫu địa hình)
- [ ] Ảnh chụp màn hình & video demo trong README
- [ ] Thêm cấu hình riêng (landmark, hồ, bờ biển) cho nhiều thành phố hơn trong diorama
- [ ] Sửa script `build` để chạy được trên mọi hệ điều hành
- [ ] CI tự động chạy test backend & frontend
- [ ] Bản iOS (Capacitor)
- [ ] Hỗ trợ đa ngôn ngữ (Tiếng Anh)

---

## 🤝 Đóng góp

Mọi đóng góp đều được chào đón: báo lỗi, đề xuất tính năng, cải thiện tài liệu hay gửi pull request.

1. Fork repo và tạo nhánh mới: `git checkout -b feat/ten-tinh-nang`
2. Viết code kèm test (backend: `pytest`, frontend: `npm test`).
3. Commit theo chuẩn [Conventional Commits](https://www.conventionalcommits.org/), ví dụ `feat(frontend): ...`, `fix(backend): ...`.
4. Mở pull request vào nhánh `main` và mô tả rõ thay đổi.

**Lưu ý:** không commit file `.env`, API key, mật khẩu hay bất kỳ secret nào. Chỉ cập nhật `.env.example` với giá trị giả.

---

## 📄 Giấy phép

Repo hiện chưa có file `LICENSE`. Nếu muốn dùng lại mã nguồn, vui lòng liên hệ tác giả qua GitHub.

---

## 🇬🇧 English summary

**TraDaGo** is a smart, gamified travel app for Vietnam. Pick a city and your interests, and TraDaGo builds an itinerary of sights, stays and places to eat. Then the trip plays like a game: GPS check-ins at each stop, Q&A, QR and AI-verified photo tasks, hidden treasure, leaderboards, and coins you can trade for vouchers from local businesses. It ships as a web app and an Android app (Capacitor), with five age-group UI themes, an animated 3D mascot and a three.js **3D city diorama** route map with three terrain templates (river city, coastal, highland).

**Stack:** React 19 · three.js · Leaflet · Capacitor 8 · FastAPI · SQLModel · Supabase/PostgreSQL · Redis · Google Gemini.

**Quick start:** backend: `cd Source/Backend && pip install -r requirements.txt && cp .env.example .env && uvicorn main:app --reload`; frontend: `cd Source/Frontend && npm install && npm start`. Note: `npm run build` fails in Windows `cmd`; run `CI=false npx react-scripts build` from bash instead.

<div align="center">

Made with ❤️ for travelers in Vietnam.

</div>
