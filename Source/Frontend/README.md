# Smart Tourism Vietnam – Frontend Application

Frontend client application for the **Smart Tourism Vietnam** platform, built with **React 19** and wrapped with **Capacitor** for Android mobile distribution.

---

## ✨ Features

- **Interactive Maps & Navigation:** Leaflet-based interactive maps displaying locations, points of interest, and itinerary stops, plus three.js 3D maps for the trip route and the streets around each place.
- **AI-Powered Check-in:** Camera integration for capturing on-site check-in photos verified by Google Gemini AI.
- **Gamification & Quests:** Daily Quests, Daily Check-in streaks, Hidden Treasure Chest discovery, Leaderboards, and Achievements.
- **Social Quests & Chat:** Real-time two-player quests over WebSocket, and 1-1 chat over the REST API.
- **Itinerary Planning:** Interactive step-by-step trip planner with budget and tag customization.
- **Enterprise Portal:** Business location registration, event creation, and voucher campaign management.
- **Admin Moderation:** Management dashboard for verifying enterprise profiles and moderating community posts.

---

## 🛠️ Tech Stack

| Category | Technology |
|----------|------------|
| UI Framework | **React 19** |
| Mobile Runtime | **Capacitor 8** (Android target) |
| Maps & 3D | **Leaflet**, **three.js** |
| Auth & Backend Services | **Supabase JS Client**, **Axios** |
| UI Icons & Styling | **Lucide React**, Modern CSS |
| Build Tooling | **Create React App** / **Webpack** |

---

## 📁 Directory Structure

```
Frontend/
├── android/                    # Native Android Capacitor project
├── public/                     # Static HTML template and public assets
├── src/
│   ├── components/             # Reusable UI components (Modals, Cards, Navbars)
│   ├── config/                 # Application configuration & API endpoint settings
│   ├── hooks/                  # Custom React hooks
│   ├── lib/                    # Third-party integrations (Supabase client)
│   ├── navigation/             # App navigation routing
│   ├── platform/               # Platform-specific utilities (Web vs. Native Android)
│   ├── screens/                # Main feature screens (Home, Explore, Planning, Quests, Admin)
│   ├── services/               # API service clients (Axios requests)
│   ├── utils/                  # Helper functions & formatting utilities
│   ├── App.js                  # Root application component
│   └── index.js                # React DOM entry point
├── package.json                # Project dependencies and npm scripts
└── .env.example                # Sample environment configuration
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** >= 18.0.0
- **npm** >= 9.0.0
- **Android Studio & SDK** (optional, required only for native Android APK builds)

### 1. Installation

```bash
cd Source/Frontend
npm install
```

### 2. Environment Configuration

Copy the example environment file and configure the backend URL and third-party keys:

```bash
cp .env.example .env
```

| Variable | Description | Required |
|----------|-------------|----------|
| `REACT_APP_API_URL` | Backend API Base URL (e.g. `http://localhost:8000` or production URL) | Yes |
| `REACT_APP_SUPABASE_URL` | Supabase project URL | Yes |
| `REACT_APP_SUPABASE_ANON_KEY` | Supabase anonymous public key | Yes |
| `REACT_APP_GOOGLE_CLIENT_ID` | Google OAuth Client ID for Google Login | Optional |
| `REACT_APP_AUTH_REDIRECT_URL` | OAuth redirect callback URL | Optional |

### 3. Run Development Server

```bash
npm start
```

Runs the application in development mode at [http://localhost:3000](http://localhost:3000).

### 4. Build for Production

```bash
npm run build
```

Compiles optimized production assets into the `build/` directory ready for deployment (e.g. Vercel).

---

## 📱 Mobile APK Build (Android)

1. Build the production web bundle:
   ```bash
   npm run build
   ```

2. Sync assets with the Capacitor Android project:
   ```bash
   npx cap sync android
   ```

3. Open the Android project in Android Studio:
   ```bash
   npx cap open android
   ```

4. Build or run the signed APK directly from Android Studio.
