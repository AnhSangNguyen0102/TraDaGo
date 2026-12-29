<div align="center">
# TraDaGo

**Turn every trip into an adventure: smart travel in Vietnam that plays like a game.**

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![FastAPI](https://img.shields.io/badge/FastAPI-Python-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Capacitor](https://img.shields.io/badge/Capacitor-8-119EFF?logo=capacitor&logoColor=white)](https://capacitorjs.com/)
[![three.js](https://img.shields.io/badge/three.js-3D-000000?logo=threedotjs&logoColor=white)](https://threejs.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres-3FCF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![Leaflet](https://img.shields.io/badge/Leaflet-map-199900?logo=leaflet&logoColor=white)](https://leafletjs.com/)
[![Gemini](https://img.shields.io/badge/Google_Gemini-AI-8E75B2?logo=googlegemini&logoColor=white)](https://ai.google.dev/)
[![Android](https://img.shields.io/badge/Android-APK-3DDC84?logo=android&logoColor=white)](https://developer.android.com/)

[About](#-about) ·
[Features](#-key-features) ·
[Architecture](#-architecture--tech-stack) ·
[Getting started](#-getting-started) ·
[Roadmap](#-roadmap) ·
[Contributing](#-contributing)

</div>

---

https://github.com/user-attachments/assets/cf103bbd-607c-48c9-a839-4768f819da98


## 🌏 About

**TraDaGo** is a smart travel app for Vietnam. Pick a city and your interests, and TraDaGo suggests an itinerary of **sights, places to stay and places to eat**. Then it turns the trip into a game: go there in person to check in, complete tasks, open treasure chests, earn **coins** and trade them for vouchers from local businesses.

The app runs on the web and ships as an Android app via Capacitor, with a UI that adapts its style to your age group, an animated 3D mascot companion, and a 3D diorama-style route map.

**Why TraDaGo?**

- 🧭 **Less time planning:** itineraries are suggested from your interests, budget and location, so you don't have to piece stops together yourself.
- 🎮 **A reason to get out there:** real on-site check-ins, tasks, leaderboards and achievements.
- 🏪 **Connects travelers with local businesses:** businesses register places, host events and issue vouchers; travelers redeem them with coins.
- 👨‍👩‍👧 **Built for every age:** from kids to seniors, everyone gets an interface that suits them.

> 📸 **Screenshots:** the repo doesn't include UI screenshots yet. Contributions (placed in `docs/screenshots/`) are very welcome.

---

## ✨ Key features

### 🗺️ City-based itinerary planning
- Enter a city, interest tags and a budget; the backend filters out places over budget and ranks the rest by tag similarity (Jaccard). You pick the stops and their order, and the app splits them across days and allocates the budget.
- Place categories: **Sights**, **Stays**, **Food**.
- Trip history with per-stop details; save favorite places.

### 🏙️ 3D diorama route map
- The city is procedurally built with **three.js** as a miniature "piece of land", using **3 terrain templates**: river/lake city (Hanoi, Huế, Hội An, Ho Chi Minh City…), coastal city (Đà Nẵng, Nha Trang, Phú Quốc…) and hills/highlands (Đà Lạt, Sa Pa, Ninh Bình…).
- **Numbered pins** for each stop, a route connecting them, and **horizontally swipeable place cards** to move between stops.
- Mobile-friendly: meshes are merged down to about 20 draw calls, quality drops automatically on low-end devices, and it **falls back to a 2D map (Leaflet)** when WebGL isn't available.

### 📍 On-site check-ins & tasks
- **GPS** check-in: only valid within each stop's check-in radius, with protection against duplicate check-ins.
- On-site tasks: answer questions, **scan QR codes**, take photos verified by **Google Gemini**.

### 🎁 Gamification
- Daily quests, check-in streaks, **achievements**, **leaderboards**.
- **Hidden quests & treasure chests** scattered around places.
- Real-time **Social Quests**: matches nearby players over WebSocket, with Redis locks to prevent double matching.
- Earn **coins** and **redeem vouchers** from businesses; track claimed and used vouchers.

### 🎨 Age-group themes & 3D mascot
- 5 themes selectable in Settings: **Cute Cartoon** (6–12), **Modern & Pop** (13–17), **Jungle Adventure** (all ages, default), **History & Nature** (18–54), **Easy Read** (55+: large text, high contrast, no motion effects).
- An **animated 3D mascot** built with three.js, which also appears in the diorama.

### 👥 Community & support
- Community feed (posts, comments, likes), find travel companions, chat.
- **Support chatbot** and support tickets.
- Sign in with **Google** or email (OTP), JWT authentication.

### 🏢 For businesses & administrators
- **Businesses:** register places, create events, issue and track vouchers.
- **Administrators:** approve places, verify businesses, moderate community content.

---

## 🏗️ Architecture & tech stack

```mermaid
flowchart LR
    subgraph Client["📱 Client — React 19 + Capacitor"]
        UI["Screens & age-group themes"]
        Map2D["Leaflet (2D)"]
        Map3D["three.js diorama + mascot"]
        Native["Capacitor: GPS, Camera,<br/>QR, Notifications"]
    end

    subgraph API["⚙️ Backend — FastAPI"]
        Routers["Routers: auth, planning, trips,<br/>tasks, vouchers, community, admin…"]
        Core["Core: itinerary algorithms,<br/>GPS, security, rate limiting"]
        Services["Services: AI verification,<br/>email, place images"]
    end

    DB[("Supabase<br/>PostgreSQL + Storage")]
    Redis[("Redis<br/>distributed locks")]
    Gemini["Google Gemini"]
    Google["Google OAuth"]

    Client -- "REST / WebSocket" --> API
    Client -. "Sign-in" .-> Google
    API --> DB
    API --> Redis
    Services --> Gemini
```

| Layer | Technologies |
|-------|--------------|
| **Frontend** | React 19 (Create React App), Leaflet, three.js, Axios, Lucide React, `@react-oauth/google`, Supabase JS |
| **Mobile** | Capacitor 8 (Android): Geolocation, Camera, Barcode Scanner, Local Notifications, Preferences |
| **Backend** | FastAPI, Uvicorn, SQLModel / SQLAlchemy 2, Pydantic v2, python-jose / PyJWT |
| **Data** | Supabase (PostgreSQL + Storage), Redis (distributed locks for Social Quests and voucher claims) |
| **AI** | Google Gemini (check-in photo verification, rotating across multiple API keys) |
| **Testing** | pytest (backend), Jest + Testing Library (frontend) |
| **Packaging** | Dockerfile for the backend, Android Studio for the APK |

---

## 🚀 Getting started

### Prerequisites

- **Python** 3.10+ (the Dockerfile uses 3.13)
- **Node.js** 18+ and npm
- A **PostgreSQL** database (Supabase recommended)
- **Redis** (optional in development: locks for Social Quests and voucher claims are skipped when it is unreachable)
- **Android Studio** (only for building the APK)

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

cp .env.example .env   # then fill in real values
uvicorn main:app --reload --port 8000
```

Once running, interactive API docs are available at `http://localhost:8000/docs` (Swagger) and `http://localhost:8000/redoc`.

**Main environment variables** (full list in [`Source/Backend/.env.example`](Source/Backend/.env.example)):

| Group | Variables | Notes |
|-------|-----------|-------|
| Database | `DATABASE_URL`, `DB_ECHO` | PostgreSQL connection string |
| Environment | `ENVIRONMENT`, `REQUIRE_HTTPS`, `RATE_LIMIT_*` | Toggle rate limiting and HTTPS |
| Security | `SECRET_KEY`, `ALGORITHM`, `ACCESS_TOKEN_EXPIRE_MINUTES` | `SECRET_KEY` must be long enough; never use the default in production |
| Supabase | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | The service role key is **only** for seed scripts; never put it in the frontend |
| Google | `GOOGLE_CLIENT_ID` | Without it, the Google sign-in endpoint returns 503 |
| CORS | `CORS_ORIGINS`, `TRUSTED_HOSTS` | Add the frontend origin here |
| AI | `GEMINI_API_KEY`, `GEMINI_API_KEY_1..6` | Extra keys are rotated when a quota runs out |
| Locks | `REDIS_URL` | For Social Quests and voucher claims |
| Email OTP | `RESEND_API_KEY`, `RESEND_FROM`, or `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_SENDER` | Optional |
| Data seeding | `SEED_USER_AGENT` | User-Agent for Nominatim/Wikimedia requests |

> 🗄️ **Database:** SQL scripts for Supabase live in [`Source/Backend/supabase/`](Source/Backend/supabase/); sample data and seed scripts are in [`Source/Backend/database_seeding/`](Source/Backend/database_seeding/) (see each folder's README).

**Run backend tests:**

```bash
cd Source/Backend
pytest
```

**Or run with Docker:**

```bash
cd Source/Backend
docker build -t tradago-backend .
docker run --env-file .env -p 8000:8000 tradago-backend
```

### 2. Frontend (React)

```bash
cd Source/Frontend
npm install
cp .env.example .env   # then fill in values
npm start
```

The web app runs at `http://localhost:3000`.

| Variable | Notes |
|----------|-------|
| `REACT_APP_API_URL` | Backend URL, e.g. `http://localhost:8000`. When testing on a real phone, use the LAN IP of the machine running the backend |
| `REACT_APP_SUPABASE_URL`, `REACT_APP_SUPABASE_ANON_KEY` | Supabase (public anon key only) |
| `REACT_APP_GOOGLE_CLIENT_ID` | OAuth Client ID (Web) for Google sign-in |
| `REACT_APP_AUTH_REDIRECT_URL` | Redirect URL after sign-in |

Run frontend tests: `npm test`.

### 3. Production build & Android APK

```bash
cd Source/Frontend
npm run build
npx cap sync android
npx cap open android               # build/sign the APK in Android Studio
```

### 4. Deploy the web app

Frontend on Vercel, backend on Render, data on Supabase. Configuration: [`Source/Frontend/vercel.json`](Source/Frontend/vercel.json) and [`render.yaml`](render.yaml).

---

## 📁 Project structure

```
TraDaGo/
├── docs/                         # System docs (architecture, API, database, UI, deployment)
├── Source/
│   ├── Backend/                  # FastAPI
│   │   ├── main.py               # App entry point, registers routers & middleware
│   │   ├── api/                  # planning, trips, locations, leaderboard, achievements…
│   │   ├── routers/              # auth, enterprise, voucher, community, admin, social/hidden quests…
│   │   ├── core/                 # Config, security, itinerary algorithms, GPS, Redis locks
│   │   ├── crud/                 # Database query layer
│   │   ├── services/             # Gemini AI, email, place images, support chatbot
│   │   ├── models.py / schemas.py
│   │   ├── migrations/           # SQL migrations
│   │   ├── supabase/             # Schema & storage setup scripts for Supabase
│   │   ├── database_seeding/     # Sample data & seed scripts
│   │   ├── tests/                # pytest suite
│   │   ├── Dockerfile
│   │   └── .env.example
│   └── Frontend/                 # React + Capacitor
│       ├── src/
│       │   ├── screens/          # Screens: Home, Trip, Auth, profile, admin…
│       │   ├── components/       # CityDiorama, PlaceDiorama, Mascot, Map, Voucher, SocialQuest…
│       │   ├── theme/            # Age-group UI themes
│       │   ├── services/         # API clients (Axios)
│       │   ├── platform/         # Web/native abstraction (GPS, camera, storage)
│       │   └── navigation/       # Navigation
│       ├── android/              # Android project (Capacitor)
│       ├── public/
│       ├── capacitor.config.ts
│       └── package.json
└── README.md
```

More detailed docs: [`docs/README.md`](docs/README.md) · [`Source/README.md`](Source/README.md) · [`Source/Frontend/README.md`](Source/Frontend/README.md)

---

## 🛣️ Roadmap

- [x] Itinerary planning by city and interests
- [x] GPS check-ins, Q&A / QR / AI photo tasks
- [x] Coins, vouchers, achievements, leaderboards, treasure chests
- [x] Google sign-in
- [x] Age-group themes + 3D mascot
- [x] 3D diorama route map (3 terrain templates)
- [ ] Screenshots & demo video in the README
- [ ] Fog of war on the trip map (component exists, not wired in yet)
- [ ] Travel time estimates and stop order optimization
- [ ] Per-city overrides (landmarks, lakes, coastlines) for more cities in the diorama
- [x] `build` script works on every OS
- [ ] CI that runs backend & frontend tests automatically
- [ ] iOS build (Capacitor)
- [ ] Multi-language support (English UI)

---

## 🤝 Contributing

All contributions are welcome: bug reports, feature ideas, documentation improvements or pull requests.

1. Fork the repo and create a new branch: `git checkout -b feat/your-feature`
2. Write code with tests (backend: `pytest`, frontend: `npm test`).
3. Use [Conventional Commits](https://www.conventionalcommits.org/), e.g. `feat(frontend): ...`, `fix(backend): ...`.
4. Open a pull request against `main` with a clear description of the change.

**Note:** never commit `.env` files, API keys, passwords or any other secrets. Only update `.env.example`, with placeholder values.

---

## 📄 License

This repo doesn't have a `LICENSE` file yet. If you'd like to reuse the code, please contact the author on GitHub.

<div align="center">

Made with ❤️ for travelers in Vietnam.

</div>
