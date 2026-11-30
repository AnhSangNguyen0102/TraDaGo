# 📘 CRUD Query Documentation
## Smart Tourism Vietnam – Backend Database Layer

> **Overview:** The database layer consists of **14 CRUD modules** providing query functions covering all application use cases, built on **FastAPI + SQLModel + PostgreSQL (Supabase)**.

---

## 🛠️ Tech Stack

| Component | Library |
|-----------|---------|
| Web Framework | `FastAPI >= 0.100` |
| ORM | `SQLModel >= 0.0.8` + `SQLAlchemy >= 2.0.0` |
| Database Driver | `psycopg2-binary >= 2.9.9` |
| Auth / JWT | `PyJWT` / `python-jose[cryptography] >= 3.3.0` |
| Password Hashing | `bcrypt` / `passlib` |
| Validation | `pydantic >= 2.0.0` + `email-validator` |

---

## 🔐 Module 1 – `crud/crud_auth.py`
**Use Case: Authentication & Device Session Management**

| # | Function | Operation | Target Table(s) | Description |
|---|----------|-----------|-----------------|-------------|
| Q1 | `get_user_by_email` | SELECT | `users` | Retrieve account by email for login authentication |
| Q2 | `get_active_sessions_count` | SELECT | `user_sessions` | Count active user sessions (compare against device limit) |
| Q3 | `get_active_sessions` | SELECT | `user_sessions` | Retrieve all active sessions for a user |
| Q4 | `get_session_by_device` | SELECT | `user_sessions` | Lookup active session by specific `device_id` |
| Q5 | `revoke_oldest_sessions` | UPDATE | `user_sessions` | Revoke oldest sessions when device limit is exceeded |
| Q6 | `revoke_session_by_device` | UPDATE | `user_sessions` | Revoke session for a specific device upon logout |
| Q7 | `revoke_all_sessions` | UPDATE | `user_sessions` | Revoke all sessions (log out from all devices) |
| Q8 | `create_user_session` | INSERT | `user_sessions` | Create a new session, storing hashed refresh token and `device_id` |
| Q9 | `get_user_profile_with_preferences` | SELECT | `user_profiles`, `preference_tag_weights` | Retrieve avatar, display name, and preferences post-login |
| Q10 | `get_session_by_refresh_token` | SELECT | `user_sessions` | Validate session by hashed refresh token |
| Q11 | `update_session_token` | UPDATE | `user_sessions` | Rotate refresh token upon token refresh request |
| Q12 | `create_activity_log` | INSERT | `activity_logs` | Log user security and authentication events |

---

## 👤 Module 2 – `crud/crud_user.py`
**Use Case: User Management, Preferences & KYC**

| # | Function | Operation | Target Table(s) | Description |
|---|----------|-----------|-----------------|-------------|
| Q1 | `get_user_by_email` | SELECT | `users` | Verify email availability during registration |
| Q2 | `create_user` | INSERT | `users` | Create new account with hashed password and PENDING status |
| Q3 | `get_user_by_id` | SELECT | `users` | Retrieve user by primary UUID |
| Q4 | `get_user_tag_weights` | SELECT | `preference_tag_weights` | Fetch user preference tag weights |
| Q5 | `update_user_tag_weights` | UPSERT | `preference_tag_weights` | Update or learn user preference weights from interactions |
| Q6 | `get_user_category_history` | SELECT | `category_visit_history` | Retrieve user historical category visits |
| Q7 | `update_category_visit_history` | UPSERT | `category_visit_history` | Increment visit score when visiting a category |
| Q8 | `get_user_avg_budget` | SELECT | `planning_sessions` | Calculate historical average budget from planning sessions |
| Q9 | `update_user_status` | UPDATE | `users` | Update account status (`PENDING` → `ACTIVE`, `BANNED`, etc.) |
| Q10 | `create_user_profile` | INSERT | `user_profiles` | Initialize blank profile upon email verification |
| Q11 | `update_user_role` | UPDATE | `users` | Upgrade user role (`USER` → `ENTERPRISE` upon Admin approval) |
| Q12 | `update_user_profile` | UPDATE | `user_profiles` | Update personal details, avatar URL, travel style |
| Q13 | `update_user_kyc_status` | UPDATE | `user_profiles` | Update KYC verification status (`PENDING`, `APPROVED`, `REJECTED`) |
| Q14 | `create_social_user` | INSERT | `users`, `user_profiles` | Create user authenticated via OAuth provider |
| Q15 | `update_enterprise_profile` | UPDATE | `enterprise_profiles` | Update enterprise business profile details |

---

## 🏢 Module 3 – `crud/crud_enterprise.py`
**Use Case: Enterprise Registration & Profile Moderation**

| # | Function | Operation | Target Table(s) | Description |
|---|----------|-----------|-----------------|-------------|
| Q1 | `create_enterprise_profile` | INSERT | `enterprise_profiles` | Save new enterprise application with `PENDING` status |
| Q2 | `get_pending_enterprise_profiles` | SELECT | `enterprise_profiles` | Retrieve pending enterprise profiles awaiting Admin moderation |
| Q3 | `update_enterprise_status` | UPDATE | `enterprise_profiles` | Approve (`ACTIVE`) or reject (`REJECTED`) enterprise application |
| Q4 | `create_verification_log` | INSERT | `verification_logs` | Audit Admin approval/rejection action with moderation notes |
| Q5 | `get_business_locations` | SELECT | `business_locations` | Fetch registered business locations linked to enterprise |

---

## 🌍 Module 4 – `crud/crud_reference.py`
**Use Case: Reference & Master Data**

| # | Function | Operation | Target Table(s) | Description |
|---|----------|-----------|-----------------|-------------|
| Q1 | `get_active_cities` | SELECT | `cities` | Retrieve supported active cities (`is_active = true`) |
| Q2 | `get_all_categories` | SELECT | `categories` | Retrieve all location categories (Sightseeing, Dining, etc.) |
| Q3 | `get_all_tags` | SELECT | `tags` | Retrieve all preference tags for onboarding selection |

---

## 📍 Module 5 – `crud/crud_location.py`
**Use Case: Location Catalog & Recommendation**

| # | Function | Operation | Target Table(s) | Description |
|---|----------|-----------|-----------------|-------------|
| Q1 | `get_locations_by_city_and_categories` | SELECT | `locations`, `location_categories`, `cities` | Query locations filtered by city and category for AI recommendation |
| Q2 | `get_location_tags` | SELECT | `tags`, `location_tags` | Fetch tags linked to a specific location |
| Q3 | `get_location_by_ids` | SELECT | `locations` | Batch retrieve location details by ID list |
| Q4 | `get_location_images` | SELECT | `locations_image` | Fetch image gallery records for a location |
| Q5 | `increment_location_view_count` | UPSERT | `location_stats` | Increment view counter for location analytics |
| Q6 | `increment_location_checkin_count` | UPSERT | `location_stats` | Increment check-in counter for location analytics |
| Q7 | `get_location_stats` | SELECT | `location_stats` | Fetch aggregate stats for a location |
| Q8 | `get_locations_by_city` | SELECT | `locations` | List all locations within a city |
| Q9 | `check_location_exists` | SELECT | `locations` | Check if location name exists in city |
| Q10 | `create_location` | INSERT | `locations` | Insert new location record |
| Q11 | `create_business_location` | INSERT | `business_locations` | Link location to enterprise account |
| Q12 | `create_location_categories` | INSERT | `location_categories` | Associate categories with location |
| Q13 | `create_location_tags` | INSERT | `location_tags` | Associate tags with location |

---

## 📝 Module 6 – `crud/crud_planning.py`
**Use Case: Itinerary Planning Sessions**

| # | Function | Operation | Target Table(s) | Description |
|---|----------|-----------|-----------------|-------------|
| Q1 | `create_planning_session` | INSERT | `planning_sessions` | Create planning session record with budget, dates, and traveler count |
| Q2 | `create_session_preferences` | INSERT | `travel_request_preferences` | Save user-selected preference tags for the session |
| Q3 | `get_planning_session` | SELECT | `planning_sessions` | Fetch planning session details by `session_id` |
| Q4 | `update_session_status` | UPDATE | `planning_sessions` | Update planning status (`PENDING` → `SUGGESTING` → `CONFIRMED`) |
| Q5 | `create_request_history_log` | INSERT | `request_history_logs` | Audit planning queries and search history |

---

## 🗺️ Module 7 – `crud/crud_itinerary.py`
**Use Case: Itinerary Management**

| # | Function | Operation | Target Table(s) | Description |
|---|----------|-----------|-----------------|-------------|
| Q1 | `create_itinerary` | INSERT | `itineraries` | Save high-level trip itinerary (title, dates, total budget) |
| Q2 | `create_itinerary_days` | INSERT | `itinerary_days` | Generate day schedules (Day 1, Day 2, etc.) |
| Q3 | `create_itinerary_stops` | INSERT | `itinerary_stops` | Save stops planned for each day |
| Q4 | `create_itinerary_routes` | INSERT | `itinerary_routes` | Save polyline route metadata between stops |
| Q5 | `get_itinerary_full` | SELECT | `itineraries`, `itinerary_days`, `itinerary_stops` | Retrieve complete trip hierarchy: Itinerary → Days → Stops |
| Q6 | `update_itinerary_status` | UPDATE | `itineraries` | Update trip status (`DRAFT` → `CONFIRMED` → `COMPLETED` / `CANCELLED`) |
| Q7 | `get_itinerary_history` | SELECT | `itineraries` | Retrieve user itinerary history |
| Q8 | `get_itinerary_stops_with_locations` | SELECT | `itinerary_days`, `itinerary_stops`, `locations` | Retrieve stops with coordinates for map visualization |
| Q9 | `auto_cancel_expired_trips` | UPDATE | `itineraries` | Auto-cancel past-due confirmed trips that were never completed |

---

## 🎯 Module 8 – `crud/crud_tracking.py`
**Use Case: Location Check-in & GPS Verification**

| # | Function | Operation | Target Table(s) | Description |
|---|----------|-----------|-----------------|-------------|
| Q1 | `create_checkin_progress` | INSERT | `checkin_progress` | Initialize check-in progress record for an itinerary stop |
| Q2 | `update_checkin_status` | UPDATE | `checkin_progress`, `itinerary_stops` | Mark check-in completed and update stop status to `COMPLETED` |
| Q3 | `create_gps_log` | INSERT | `gps_tracking_logs` | Record traveler GPS breadcrumbs for route verification |
| Q4 | `create_deviation_log` | INSERT | `itinerary_deviation_logs` | Log itinerary route deviations |
| Q5 | `verify_stop_in_itinerary` | SELECT | `itinerary_stops` | Verify that stop belongs to target itinerary |
| Q6 | `get_checkin_by_stop` | SELECT | `checkin_progress` | Check prior check-in attempts for stop |
| Q7 | `get_stop_with_radius` | SELECT | `itinerary_stops`, `locations` | Retrieve stop coordinates and location geofence radius |
| Q8 | `get_stop_with_ownership` | SELECT | `itinerary_stops`, `locations`, `itineraries` | Verify user ownership of target stop |
| Q9 | `verify_stop_ownership` | SELECT | `itineraries`, `itinerary_days`, `itinerary_stops` | Check authorization to perform stop operations |
| Q10 | `complete_itinerary_stop` | UPDATE | `itinerary_stops` | Finalize itinerary stop completion |

---

## 🎮 Module 9 – `crud/crud_gamification.py`
**Use Case: Gamification, Quests & Rewards**

| # | Function | Operation | Target Table(s) | Description |
|---|----------|-----------|-----------------|-------------|
| Q1 | `check_newbie_gift` | SELECT | `user_rewards` | Check if user has claimed Newbie Welcome Gift |
| Q2 | `claim_newbie_gift` | INSERT | `user_rewards`, `user_points` | Grant welcome bonus points and register claim |
| Q3 | `daily_attendance` | UPSERT | `user_attendance`, `user_points` | Perform daily check-in, update streak, award Reward Points |
| Q4 | `get_nearby_treasures` | SELECT | `treasure_chests`, `treasure_spawns` | Find hidden treasure chests near user's GPS coordinates |
| Q5 | `claim_treasure` | INSERT/UPDATE | `treasure_claims`, `user_points` | Open hidden treasure chest, grant points/badges |
| Q6 | `get_leaderboard` | SELECT | `user_points`, `user_profiles` | Query regional or global leaderboard rankings |
| Q7 | `get_hot_locations` | SELECT | `location_stats`, `locations` | Query top trending check-in locations |

---

## 🎟️ Module 10 – `crud/crud_voucher.py`
**Use Case: Enterprise Vouchers & Redemption**

| # | Function | Operation | Target Table(s) | Description |
|---|----------|-----------|-----------------|-------------|
| Q1 | `create_voucher` | INSERT | `vouchers` | Create new promotion voucher for enterprise location |
| Q2 | `get_voucher_by_id` | SELECT | `vouchers` | Retrieve voucher details by UUID |
| Q3 | `get_vouchers_by_location` | SELECT | `vouchers` | List active vouchers available at specific location |
| Q4 | `get_user_vouchers` | SELECT | `user_vouchers`, `vouchers` | List vouchers redeemed/held by traveler |
| Q5 | `claim_voucher` | INSERT | `user_vouchers`, `vouchers` | Redeem voucher using Reward Points |
| Q6 | `use_voucher` | UPDATE | `user_vouchers` | Mark voucher as redeemed/used at business check-in |
| Q7 | `get_vouchers_by_enterprise` | SELECT | `vouchers` | Query vouchers managed by enterprise account |
| Q8 | `delete_voucher` | DELETE | `vouchers` | Delete or deactivate voucher campaign |

---

## 🚗 Module 11 – `crud/crud_trip.py`
**Use Case: Trip Creation & Step Tracking**

| # | Function | Operation | Target Table(s) | Description |
|---|----------|-----------|-----------------|-------------|
| Q1 | `create_itinerary_with_days` | INSERT | `itineraries`, `itinerary_days`, `itinerary_stops` | Transactionally build multi-day itinerary with stops |
| Q2 | `create_itinerary` | INSERT | `itineraries` | Direct itinerary header creation |
| Q3 | `create_itinerary_day` | INSERT | `itinerary_days` | Day creation for itinerary |
| Q4 | `create_itinerary_stop` | INSERT | `itinerary_stops` | Stop creation with estimated budget |
| Q5 | `create_itinerary_route` | INSERT | `itinerary_routes` | Route segment creation with travel duration and distance |
| Q6 | `get_itinerary_stop` | SELECT | `itinerary_stops` | Retrieve single stop record |
| Q7 | `mark_stop_completed` | UPDATE | `itinerary_stops`, `checkin_progress` | Mark stop verified and update completion status |
| Q8 | `get_user_itineraries` | SELECT | `itineraries` | Retrieve trips for user filtered by status |
| Q9 | `get_itinerary_by_id` | SELECT | `itineraries` | Fetch single itinerary with full day/stop relationships |

---

## 📍 Module 12 – `crud/crud_task.py`
**Use Case: Distance & Geospatial Utilities**

| # | Function | Operation | Target Table(s) | Description |
|---|----------|-----------|-----------------|-------------|
| Q1 | `calculate_haversine_distance` | COMPUTATION | N/A | Calculate distance between coordinate pairs in kilometers |

---

## ⭐ Module 13 – `crud/crud_feedback.py`
**Use Case: User Feedback & Bug Reports**

| # | Function | Operation | Target Table(s) | Description |
|---|----------|-----------|-----------------|-------------|
| Q1 | `create_user_feedback` | INSERT | `user_feedbacks` | Save user feedback (`BUG`, `SUGGESTION`, `REPORT`) |
| Q2 | `get_system_feedbacks` | SELECT | `user_feedbacks` | Retrieve feedback list for Admin review |
| Q3 | `get_user_feedbacks` | SELECT | `user_feedbacks` | Retrieve feedback submitted by specific user |

---

## ⚙️ Module 14 – `crud/crud_system.py`
**Use Case: System Settings & Exports**

| # | Function | Operation | Target Table(s) | Description |
|---|----------|-----------|-----------------|-------------|
| Q1 | `get_system_setting` | SELECT | `system_settings` | Retrieve system parameter by `config_key` (e.g., `max_devices`) |
| Q2 | `create_export_history` | INSERT | `export_histories` | Initialize report export task with `PROCESSING` status |
| Q3 | `update_export_status` | UPDATE | `export_histories` | Update export result (`COMPLETED` / `FAILED`) with file download URL |

---

## 🔐 Security Layer – `core/security.py`

| Function | Description |
|----------|-------------|
| `get_password_hash(password)` | Hashes plaintext password using bcrypt prior to database storage |
| `verify_password(plain, hashed)` | Validates plaintext password against stored bcrypt hash |
| `create_access_token(data)` | Issues short-lived JWT Access Token |
| `create_refresh_token(data)` | Issues long-lived JWT Refresh Token (default 7 days) |
| `verify_token(credentials)` | FastAPI Dependency validating Bearer token from `Authorization` header |

---

## 📊 Summary

| Module | File | Function Count |
|--------|------|----------------|
| Auth | `crud_auth.py` | 12 |
| User | `crud_user.py` | 15 |
| Enterprise | `crud_enterprise.py` | 5 |
| Reference | `crud_reference.py` | 3 |
| Location | `crud_location.py` | 13 |
| Planning | `crud_planning.py` | 5 |
| Itinerary | `crud_itinerary.py` | 9 |
| Tracking | `crud_tracking.py` | 10 |
| Gamification | `crud_gamification.py` | 7 |
| Voucher | `crud_voucher.py` | 8 |
| Trip | `crud_trip.py` | 9 |
| Task | `crud_task.py` | 1 |
| Feedback | `crud_feedback.py` | 3 |
| System | `crud_system.py` | 3 |
| **TOTAL** | | **103 functions** |
