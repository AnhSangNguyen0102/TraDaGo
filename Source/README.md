# 🇻🇳 Smart Tourism Vietnam

Smart tourism platform empowering travelers to explore Vietnam with gamification mechanics, interest-based itinerary planning, AI photo verification, and community features.

---

## 📸 Screenshots

> _Screenshots of the application will be updated here._

---

## ✨ Key Features

### For Travelers
- **Authentication & Profiles** – Email OTP, Google OAuth, and Supabase Auth.
- **Location Exploration** – Search, category filtering, and location detail exploration on interactive maps.
- **Itinerary Planning** – Places ranked by interest tags (Jaccard similarity) and budget; travelers pick the stops, and the app splits them across days and allocates the budget.
- **Gamification Mechanics** – Daily Quests, Achievements, Leaderboards, and Hidden Treasure Chests.
- **Social Quests** – Real-time two-player quests over WebSocket, with Redis locks for matching.
- **Hidden Quests** – Discovery quests unlocking secret locations and cultural landmarks.
- **AI-Powered Verification** – Camera-based location check-in verification via Google Gemini AI Vision.
- **Community Feed** – Posts, comments, likes, and travel story sharing.
- **Support Chat** – Direct assistance and customer support channels.
- **Voucher Redemption** – Exchange accumulated Reward Points for enterprise promotion vouchers.

### For Enterprises
- **Location Registration** – Submit and manage tourism business locations.
- **Enterprise Events** – Host and advertise events tied to business locations.
- **Voucher Campaigns** – Create, distribute, and track promotional vouchers.

### For Administrators
- **Admin Dashboard** – Location approval, enterprise verification, and user management.
- **Content Moderation** – Moderation tools for community feed posts and comments.

---

## 🛠️ Tech Stack

### Backend
| Technology | Description |
|------------|-------------|
| **FastAPI** | High-performance Python async web framework |
| **SQLModel** | ORM unifying SQLAlchemy 2.0 and Pydantic validation |
| **Supabase** | Managed PostgreSQL database and authentication |
| **Redis** | Distributed locks for Social Quest matching and voucher claims |
| **Google Gemini AI** | Multimodal AI for check-in photo validation and the support chatbot |
| **Uvicorn** | Production-ready ASGI server |

### Frontend
| Technology | Description |
|------------|-------------|
| **React 19** | Component-driven UI framework |
| **Capacitor** | Native runtime wrapper producing Android APK packages |
| **Leaflet** | Lightweight interactive mapping library |
| **Supabase JS** | Client SDK for authentication and OAuth flow |
| **Axios** | HTTP client for REST API communication |
| **Lucide React** | Modern SVG icon suite |

### Infrastructure
| Technology | Description |
|------------|-------------|
| **Render** | Backend deployment platform |
| **Vercel** | Frontend web application hosting |
| **Docker** | Backend container image (`Backend/Dockerfile`) |

---

## 📁 Repository Structure

```
TraDaGo/
├── docs/                       # System documentation and architecture specifications
│   ├── README.md               # Documentation table of contents
│   ├── GLOSSARY.md             # Standard terminology glossary (VI - EN)
│   ├── architecture.html       # System Architecture Specification
│   ├── backend.html            # Backend Specification
│   ├── database.html           # Database Schema & Entity Relationship
│   ├── api-reference.html      # REST API Reference
│   ├── ui-design.html          # User Interface Design System
│   ├── features-and-user-guide.html # Features Specification & User Manual
│   └── deployment-and-security.html # Deployment & Security Specification
├── Source/
│   ├── Backend/                # FastAPI Application Server
│   │   ├── api/                # Specialized endpoints (planning, trips, leaderboard)
│   │   ├── core/               # Configuration, security, and middleware
│   │   ├── crud/               # Database query and CRUD layer
│   │   ├── database_seeding/   # Mock datasets and Python seed scripts
│   │   ├── migrations/         # Database migration scripts
│   │   ├── routers/            # Feature routers (auth, gamification, quests, admin)
│   │   ├── services/           # Business logic and external service integrations
│   │   ├── tests/              # Automated test suites
│   │   ├── main.py             # FastAPI entry point
│   │   ├── models.py           # SQLModel ORM schema definitions
│   │   ├── schemas.py          # Pydantic request/response schemas
│   │   ├── database.py         # SQLAlchemy engine and session management
│   │   ├── requirements.txt    # Production dependencies
│   │   ├── Dockerfile          # Docker container configuration
│   │   └── .env.example        # Environment variable template
│   ├── Frontend/               # React & Capacitor Client Application
│   │   ├── android/            # Capacitor native Android configuration
│   │   ├── public/             # Static public assets
│   │   ├── src/                # React application source code
│   │   ├── package.json        # Frontend dependencies and build scripts
│   │   └── .env.example        # Frontend environment variable template
│   └── README.md               # Main repository documentation
```

---

## 🚀 Local Installation & Setup

### System Requirements
- **Python** >= 3.10
- **Node.js** >= 18.0.0
- **PostgreSQL** >= 15 (Supabase recommended)
- **Redis** >= 7 (optional in development)

### Backend Setup

```bash
cd Source/Backend

# Create and activate Python virtual environment
python -m venv venv
# On Windows:
.\venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment variables
cp .env.example .env
# Edit .env with your database URL, secret key, and Gemini API keys

# Start the development server
uvicorn main:app --reload --port 8000
```

### Frontend Setup

```bash
cd Source/Frontend

# Install dependencies
npm install

# Configure environment variables
cp .env.example .env
# Edit .env with your backend API URL and Supabase credentials

# Start development server
npm start
```

The web client will be running at `http://localhost:3000`.

---

## ⚙️ Environment Variables

### Backend (`Source/Backend/.env`)

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `SECRET_KEY` | JWT signing secret key (minimum 32 characters) | Yes |
| `SUPABASE_URL` | Supabase project URL | Yes |
| `ENVIRONMENT` | Runtime environment (`development` or `production`) | Yes |
| `REDIS_URL` | Redis connection URL | Recommended (locks for Social Quests and voucher claims) |
| `GEMINI_API_KEY` | Primary Google Gemini API key | Yes (for AI features) |
| `GEMINI_API_KEY_1..6` | Additional API keys for rotation | Optional |
| `CORS_ORIGINS` | Comma-separated list of allowed CORS origins | Optional |
| `SMTP_HOST` | Outgoing SMTP server host | Optional (for email OTP) |
| `SMTP_PORT` | Outgoing SMTP server port | Optional |
| `SMTP_USERNAME` | SMTP authentication username | Optional |
| `SMTP_PASSWORD` | SMTP authentication password | Optional |
| `SMTP_SENDER` | Sender email address | Optional |

> For comprehensive documentation, refer to `Source/Backend/.env.example`.

### Frontend (`Source/Frontend/.env`)

| Variable | Description | Required |
|----------|-------------|----------|
| `REACT_APP_API_URL` | Backend API base URL | Yes |
| `REACT_APP_SUPABASE_URL` | Supabase project URL | Yes |
| `REACT_APP_SUPABASE_ANON_KEY` | Supabase public anonymous API key | Yes |
| `REACT_APP_GOOGLE_CLIENT_ID` | Google OAuth Client ID | Optional (for Google Auth) |
| `REACT_APP_AUTH_REDIRECT_URL` | Post-authentication redirect callback URL | Optional |

> For comprehensive documentation, refer to `Source/Frontend/.env.example`.

---

## 🌐 Production Deployment

The web app runs on Vercel (frontend, `Frontend/vercel.json`) and Render (backend, `render.yaml` at the repo root).

### Android APK Build

```bash
cd Source/Frontend

# Build production bundle
npm run build

# Synchronize web assets with Capacitor
npx cap sync android

# Launch Android Studio to generate signed APK
npx cap open android
```

---

## 📖 API Documentation & Reference

When the backend server is running locally:
- **Interactive Swagger UI**: `http://localhost:8000/docs`
- **ReDoc Technical Reference**: `http://localhost:8000/redoc`
- **Detailed System Specifications**: See [docs/README.md](../docs/README.md)

---

## ❓ Frequently Asked Questions (FAQ)

**Q: Database connection fails during local development?**
> Verify `DATABASE_URL` in `.env`. For Supabase, use the **Transaction pooler** URI; the direct host is IPv6-only.

**Q: Google OAuth login fails?**
> Ensure `REACT_APP_GOOGLE_CLIENT_ID` is set to an authorized OAuth 2.0 Web Client ID registered in Google Cloud Console.

**Q: Social Quests fail to update in real time?**
> Check that the WebSocket connection to `/ws/social_quest/{user_id}` is open and that both devices share their location. Player state is kept in memory, so run a single backend process.

**Q: Backend returns HTTP 429 Too Many Requests?**
> Rate limiting is active. Adjust `RATE_LIMIT_REQUESTS` and `RATE_LIMIT_WINDOW_SECONDS` in `Backend/.env`.

**Q: How do I test the app on a physical mobile device?**
> Set `REACT_APP_API_URL` in `Frontend/.env` to the host machine's local LAN IPv4 address (e.g. `http://192.168.1.10:8000`).

---

## 🔧 Troubleshooting

| Issue | Resolution |
|-------|------------|
| Production `SECRET_KEY` error | Provide a cryptographic secret of at least 32 characters; default values are rejected |
| CORS blocking API requests | Add frontend origin URL to `CORS_ORIGINS` in `Backend/.env` |
| Gemini AI API timeout | Ensure API key quota is valid; configure backup rotation keys `GEMINI_API_KEY_1..6` |
| Redis connection refused | Verify Redis daemon status and network accessibility |
| Frontend build failures | Remove `node_modules` and run `npm install`; ensure Node.js >= 18 |

---

## 📄 License

This project is released under proprietary terms. Contact the author for licensing and commercial usage.
