# 📘 CRUD Query Documentation
## Smart Tourism Vietnam – Backend Database Layer

> **Overview:** The database layer consists of **14 CRUD modules** providing **109 query functions** covering all application use cases, built on **FastAPI + SQLModel + PostgreSQL (Supabase)**.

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

| # | Function | Exact Signature | Operation | Target Table(s) | Description |
|---|----------|-----------------|-----------|-----------------|-------------|
| Q1 | `get_user_by_email` | `(db: Session, email: str) -> Optional[Users]` | SELECT | `users` | Retrieve account by email for login authentication |
| Q2 | `get_active_sessions_count` | `(db: Session, user_id: UUID) -> int` | SELECT | `user_sessions` | Count active user sessions (compare against device limit) |
| Q3 | `get_active_sessions` | `(db: Session, user_id: UUID) -> list[UserSessions]` | SELECT | `user_sessions` | Retrieve all active sessions for a user |
| Q4 | `get_session_by_device` | `(db: Session, user_id: UUID, device_id: str) -> Optional[UserSessions]` | SELECT | `user_sessions` | Lookup active session by specific `device_id` |
| Q5 | `revoke_oldest_sessions` | `(db: Session, user_id: UUID, keep_limit: int = 3) -> int` | UPDATE | `user_sessions` | Revoke oldest sessions when device limit is exceeded |
| Q6 | `revoke_session_by_device` | `(db: Session, user_id: UUID, device_id: str) -> bool` | UPDATE | `user_sessions` | Revoke session for a specific device upon logout |
| Q7 | `revoke_all_sessions` | `(db: Session, user_id: UUID) -> int` | UPDATE | `user_sessions` | Revoke all sessions (log out from all devices) |
| Q8 | `create_user_session` | `(db: Session, user_id: UUID, device_id: str, refresh_token_hash: str, expires_at: datetime) -> UserSessions` | INSERT | `user_sessions` | Create a new session, storing hashed refresh token and `device_id` |
| Q9 | `get_user_profile_with_preferences` | `(db: Session, user_id: UUID) -> dict` | SELECT | `user_profiles`, `preference_tag_weights` | Retrieve avatar, display name, and preferences post-login |
| Q10 | `get_session_by_refresh_token` | `(db: Session, refresh_token_hash: str) -> Optional[UserSessions]` | SELECT | `user_sessions` | Validate session by hashed refresh token |
| Q11 | `update_session_token` | `(db: Session, session_id: UUID, new_refresh_token_hash: str) -> Optional[UserSessions]` | UPDATE | `user_sessions` | Rotate refresh token upon token refresh request |
| Q12 | `create_activity_log` | `(db: Session, user_id: UUID, action: str, status: str = 'SUCCESS', ip_address: Optional[str] = None, user_agent: Optional[str] = None) -> ActivityLog` | INSERT | `activity_log` | Log user security and authentication events |

---

## 👤 Module 2 – `crud/crud_user.py`
**Use Case: User Management, Preferences & KYC**

| # | Function | Exact Signature | Operation | Target Table(s) | Description |
|---|----------|-----------------|-----------|-----------------|-------------|
| Q1 | `get_user_by_email` | `(db: Session, email: str) -> Optional[Users]` | SELECT | `users` | Verify email availability during registration |
| Q2 | `create_user` | `(db: Session, *, full_name: str, email: str, password: str, social_id: Optional[str] = None, register_type: RegisterType = RegisterType.EMAIL, role: UserRole = UserRole.USER, status: UserStatus = UserStatus.PENDING, user_id: Optional[UUID] = None) -> Users` | INSERT | `users` | Create new account with hashed password and PENDING status |
| Q3 | `get_user_by_id` | `(db: Session, user_id: UUID) -> Optional[Users]` | SELECT | `users` | Retrieve user by primary UUID |
| Q4 | `get_user_tag_weights` | `(db: Session, user_id: UUID) -> list[PreferenceTagWeights]` | SELECT | `preference_tag_weights` | Fetch user preference tag weights |
| Q5 | `update_user_tag_weights` | `(db: Session, user_id: UUID, tag_id: int, new_weight: float) -> Optional[PreferenceTagWeights]` | UPSERT | `preference_tag_weights` | Update or learn user preference weights from interactions |
| Q6 | `get_user_category_history` | `(db: Session, user_id: UUID) -> list[CategoryVisitHistory]` | SELECT | `category_visit_history` | Retrieve user historical category visits |
| Q7 | `update_category_visit_history` | `(db: Session, user_id: UUID, category_id: int, increment: int = 1) -> CategoryVisitHistory` | UPSERT | `category_visit_history` | Increment visit score when visiting a category |
| Q8 | `get_user_avg_budget` | `(db: Session, user_id: UUID) -> Optional[Decimal]` | SELECT | `planning_sessions` | Calculate historical average budget from planning sessions |
| Q9 | `update_user_status` | `(db: Session, user_id: UUID, new_status: UserStatus) -> Optional[Users]` | UPDATE | `users` | Update account status (`PENDING` → `ACTIVE`, `BANNED`, etc.) |
| Q10 | `create_user_profile` | `(db: Session, *, user_id: UUID, full_name: str, date_of_birth: date, gender: GenderEnum, avatar_url: Optional[str] = None, bio: Optional[str] = None, base_location: Optional[str] = None, travel_style: Optional[TravelStyle] = None, privacy_status: PrivacyStatus = PrivacyStatus.PUBLIC) -> UserProfiles` | INSERT | `user_profiles` | Initialize blank profile upon email verification |
| Q11 | `update_user_role` | `(db: Session, user_id: UUID, new_role: UserRole) -> Optional[Users]` | UPDATE | `users` | Upgrade user role (`USER` → `ENTERPRISE` upon Admin approval) |
| Q12 | `update_user_profile` | `(db: Session, user_id: UUID, **kwargs) -> Optional[UserProfiles]` | UPDATE | `user_profiles` | Update personal details, avatar URL, travel style |
| Q13 | `update_user_kyc_status` | `(db: Session, user_id: UUID, new_kyc_status: KycStatus) -> Optional[UserProfiles]` | UPDATE | `user_profiles` | Update KYC verification status (`PENDING`, `APPROVED`, `REJECTED`) |
| Q14 | `create_social_user` | `(db: Session, full_name: str, email: str, social_id: str, register_type: str) -> None` | INSERT | `users`, `user_profiles` | Create user authenticated via OAuth provider |
| Q15 | `update_enterprise_profile` | `(db: Session, user_id: UUID, **kwargs) -> Optional[EnterpriseProfiles]` | UPDATE | `enterprise_profiles` | Update enterprise business profile details |
| Q16 | `create_user_session` | `(db: Session, user_id: UUID, device_id: str, refresh_token: str, expires_delta_days: int = 7) -> UserSessions` | INSERT | `user_sessions` | Create a new authenticated user device session with refresh token and expiration |
| Q17 | `revoke_session` | `(db: Session, user_id: UUID, refresh_token: str) -> bool` | UPDATE | `user_sessions` | Revoke active user session matching refresh token upon logout |

---

## 🏢 Module 3 – `crud/crud_enterprise.py`
**Use Case: Enterprise Partner & Verification**

| # | Function | Exact Signature | Operation | Target Table(s) | Description |
|---|----------|-----------------|-----------|-----------------|-------------|
| Q1 | `create_enterprise_profile` | `(db: Session, *, user_id: UUID, business_name: str, contact_person: str, contact_email: str, contact_phone: str, status: EnterpriseStatus = EnterpriseStatus.PENDING) -> EnterpriseProfiles` | INSERT | `enterprise_profiles` | Save new enterprise application with `PENDING` status |
| Q2 | `get_pending_enterprise_profiles` | `(db: Session) -> list[EnterpriseProfiles]` | SELECT | `enterprise_profiles` | Retrieve pending enterprise profiles awaiting Admin moderation |
| Q3 | `update_enterprise_status` | `(db: Session, enterprise_id: UUID, new_status: EnterpriseStatus) -> Optional[EnterpriseProfiles]` | UPDATE | `enterprise_profiles` | Approve (`ACTIVE`) or reject (`REJECTED`) enterprise application |
| Q4 | `create_verification_log` | `(db: Session, *, enterprise_id: UUID, admin_id: UUID, action: VerificationAction, reason: Optional[str] = None) -> VerificationLogs` | INSERT | `verification_logs` | Audit Admin approval/rejection action with moderation notes |
| Q5 | `get_business_locations` | `(db: Session, enterprise_id: UUID) -> list[BusinessLocation]` | SELECT | `business_locations` | Fetch registered business locations linked to enterprise |

---

## 📚 Module 4 – `crud/crud_reference.py`
**Use Case: Reference Data & Metadata**

| # | Function | Exact Signature | Operation | Target Table(s) | Description |
|---|----------|-----------------|-----------|-----------------|-------------|
| Q1 | `get_active_cities` | `(db: Session) -> list[Cities]` | SELECT | `cities` | Retrieve supported active cities (`is_active = true`) |
| Q2 | `get_all_categories` | `(db: Session) -> list[Categories]` | SELECT | `categories` | Retrieve all location categories (Sightseeing, Dining, etc.) |
| Q3 | `get_all_tags` | `(db: Session) -> list[Tags]` | SELECT | `tags` | Retrieve all preference tags for onboarding selection |

---

## 📍 Module 5 – `crud/crud_location.py`
**Use Case: Tourist Location & Analytics**

| # | Function | Exact Signature | Operation | Target Table(s) | Description |
|---|----------|-----------------|-----------|-----------------|-------------|
| Q1 | `get_locations_by_city_and_categories` | `(db: Session, city_name: str, category_ids: list[int]) -> list` | SELECT | `locations`, `location_categories`, `cities` | Query locations filtered by city and category for AI recommendation |
| Q2 | `get_location_tags` | `(db: Session, location_id: UUID) -> list` | SELECT | `tags`, `location_tags` | Fetch tags linked to a specific location |
| Q3 | `get_location_by_ids` | `(db: Session, location_ids: list[UUID]) -> list[Locations]` | SELECT | `locations` | Batch retrieve location details by ID list |
| Q4 | `get_location_images` | `(db: Session, location_id: UUID) -> list[LocationsImage]` | SELECT | `locations_image` | Fetch image gallery records for a location |
| Q5 | `increment_location_view_count` | `(db: Session, location_id: UUID) -> LocationStats` | UPSERT | `location_stats` | Increment view counter for location analytics |
| Q6 | `increment_location_checkin_count` | `(db: Session, location_id: UUID) -> LocationStats` | UPSERT | `location_stats` | Increment check-in counter for location analytics |
| Q7 | `get_location_stats` | `(db: Session, location_id: UUID) -> Optional[LocationStats]` | SELECT | `location_stats` | Fetch aggregate stats for a location |
| Q8 | `get_locations_by_city` | `(db: Session, city_id: int) -> list[Locations]` | SELECT | `locations` | List all locations within a city |
| Q9 | `check_location_exists` | `(db: Session, location_name: str, city_id: int) -> Optional[Locations]` | SELECT | `locations` | Check if location name exists in city |
| Q10 | `create_location` | `(db: Session, *, location_name: str, latitude: Decimal, longitude: Decimal, city_id: int, open_time, close_time, min_price: Decimal, max_price: Decimal, currency, address: str) -> Locations` | INSERT | `locations` | Insert new location record |
| Q11 | `create_business_location` | `(db: Session, *, business_id: UUID, location_id: UUID) -> BusinessLocation` | INSERT | `business_locations` | Link location to enterprise account |
| Q12 | `create_location_categories` | `(db: Session, *, location_id: UUID, category_ids: list[int]) -> list[LocationCategories]` | INSERT | `location_categories` | Associate categories with location |
| Q13 | `create_location_tags` | `(db: Session, *, location_id: UUID, tag_ids: list[int]) -> list[LocationTags]` | INSERT | `location_tags` | Associate tags with location |

---

## 📝 Module 6 – `crud/crud_planning.py`
**Use Case: Trip Planning Session**

| # | Function | Exact Signature | Operation | Target Table(s) | Description |
|---|----------|-----------------|-----------|-----------------|-------------|
| Q1 | `create_planning_session` | `(db: Session, *, user_id: UUID, city_id: int, pax_adult: int, pax_children: int, budget: Decimal, currency: CurrencyEnum = CurrencyEnum.VND, start_day: date, end_day: date, status: PlanningStatus = PlanningStatus.PENDING) -> PlanningSessions` | INSERT | `planning_sessions` | Create planning session record with budget, dates, and traveler count |
| Q2 | `create_session_preferences` | `(db: Session, session_id: UUID, tag_ids: list[int]) -> list[TravelRequestPreferences]` | INSERT | `travel_request_preferences` | Save user-selected preference tags for the session |
| Q3 | `get_planning_session` | `(db: Session, session_id: UUID) -> Optional[PlanningSessions]` | SELECT | `planning_sessions` | Fetch planning session details by `session_id` |
| Q4 | `update_session_status` | `(db: Session, session_id: UUID, new_status: PlanningStatus) -> Optional[PlanningSessions]` | UPDATE | `planning_sessions` | Update planning status (`PENDING` → `SUGGESTING` → `CONFIRMED`) |
| Q5 | `create_request_history_log` | `(db: Session, session_id: UUID, action_type: 'RequestActionType', state_before: Optional[str] = None) -> RequestHistoryLogs` | INSERT | `request_history_logs` | Audit planning queries and search history |

---

## 🗓️ Module 7 – `crud/crud_itinerary.py`
**Use Case: Trip Itinerary & Schedules**

| # | Function | Exact Signature | Operation | Target Table(s) | Description |
|---|----------|-----------------|-----------|-----------------|-------------|
| Q1 | `create_itinerary` | `(db: Session, *, session_id: UUID, user_id: UUID, name: Optional[str] = None, status: ItineraryStatus = ItineraryStatus.DRAFT, total_budget: Decimal, currency: CurrencyEnum = CurrencyEnum.VND, total_travel_time: int, total_distance: Decimal) -> Itineraries` | INSERT | `itineraries` | Save high-level trip itinerary (title, dates, total budget) |
| Q2 | `create_itinerary_days` | `(db: Session, days_data: list[dict]) -> list[ItineraryDays]` | INSERT | `itinerary_days` | Generate day schedules (Day 1, Day 2, etc.) |
| Q3 | `create_itinerary_stops` | `(db: Session, stops_data: list[dict]) -> list[ItineraryStops]` | INSERT | `itinerary_stops` | Save stops planned for each day |
| Q4 | `create_itinerary_routes` | `(db: Session, routes_data: list[dict]) -> list[ItineraryRoutes]` | INSERT | `itinerary_routes` | Save polyline route metadata between stops |
| Q5 | `get_itinerary_full` | `(db: Session, itinerary_id: UUID) -> list` | SELECT | `itineraries`, `itinerary_days`, `itinerary_stops` | Retrieve complete trip hierarchy: Itinerary → Days → Stops |
| Q6 | `update_itinerary_status` | `(db: Session, itinerary_id: UUID, new_status: ItineraryStatus) -> Optional[Itineraries]` | UPDATE | `itineraries` | Update trip status (`DRAFT` → `CONFIRMED` → `COMPLETED` / `CANCELLED`) |
| Q7 | `get_itinerary_history` | `(db: Session, user_id: UUID) -> list` | SELECT | `itineraries` | Retrieve user itinerary history |
| Q8 | `get_itinerary_stops_with_locations` | `(db: Session, itinerary_id: UUID) -> list` | SELECT | `itinerary_days`, `itinerary_stops`, `locations` | Retrieve stops with coordinates for map visualization |
| Q9 | `auto_cancel_expired_trips` | `(db: Session, user_id: Optional[UUID] = None) -> list[Itineraries]` | UPDATE | `itineraries` | Auto-cancel past-due confirmed trips that were never completed |

---

## 🎯 Module 8 – `crud/crud_tracking.py`
**Use Case: Check-in Tracking & GPS Verification**

| # | Function | Exact Signature | Operation | Target Table(s) | Description |
|---|----------|-----------------|-----------|-----------------|-------------|
| Q1 | `create_checkin_progress` | `(db: Session, *, user_id: UUID, stop_id: int, latitude: Decimal, longitude: Decimal, checkin_time: Optional[datetime] = None) -> CheckinProgress` | INSERT | `checkin_progress` | Initialize check-in progress record for an itinerary stop |
| Q2 | `update_checkin_status` | `(db: Session, progress_id: int, stop_id: int, latitude: Optional[Decimal] = None, longitude: Optional[Decimal] = None) -> tuple[Optional[CheckinProgress], Optional[ItineraryStops], bool]` | UPDATE | `checkin_progress`, `itinerary_stops` | Mark check-in completed and update stop status to `COMPLETED` |
| Q3 | `create_gps_log` | `(db: Session, *, progress_id: int, latitude: Decimal, longitude: Decimal, tracking_time: Optional[datetime] = None) -> GpsTrackingLogs` | INSERT | `gps_tracking_logs` | Record traveler GPS breadcrumbs for route verification |
| Q4 | `create_deviation_log` | `(db: Session, *, itinerary_id: UUID, latitude: Decimal, longitude: Decimal, alert_time: Optional[datetime] = None) -> DeviationLogs` | INSERT | `itinerary_deviation_logs` | Log itinerary route deviations |
| Q5 | `verify_stop_in_itinerary` | `(db: Session, itinerary_id: UUID, stop_id: int) -> bool` | SELECT | `itinerary_stops` | Verify that stop belongs to target itinerary |
| Q6 | `get_checkin_by_stop` | `(db: Session, user_id: UUID, stop_id: int) -> Optional[CheckinProgress]` | SELECT | `checkin_progress` | Check prior check-in attempts for stop |
| Q7 | `get_stop_with_radius` | `(db: Session, stop_id: int) -> None` | SELECT | `itinerary_stops`, `locations` | Retrieve stop coordinates and location geofence radius |
| Q8 | `get_stop_with_ownership` | `(db: Session, user_id: UUID, stop_id: int) -> None` | SELECT | `itinerary_stops`, `locations`, `itineraries` | Verify user ownership of target stop |
| Q9 | `verify_stop_ownership` | `(db: Session, user_id: UUID, stop_id: int) -> bool` | SELECT | `itineraries`, `itinerary_days`, `itinerary_stops` | Check authorization to perform stop operations |
| Q10 | `complete_itinerary_stop` | `(db: Session, user_id: UUID, stop_id: int) -> bool` | UPDATE | `itinerary_stops` | Finalize itinerary stop completion |

---

## 🏆 Module 9 – `crud/crud_gamification.py`
**Use Case: Gamification & Reward Points**

| # | Function | Exact Signature | Operation | Target Table(s) | Description |
|---|----------|-----------------|-----------|-----------------|-------------|
| Q1 | `check_newbie_gift` | `(session: Session, user_id: uuid.UUID) -> bool` | SELECT | `user_rewards` | Check if user has claimed Newbie Welcome Gift |
| Q2 | `claim_newbie_gift` | `(session: Session, user_id: uuid.UUID) -> bool` | INSERT | `user_rewards`, `user_points` | Grant welcome bonus points and register claim |
| Q3 | `daily_attendance` | `(session: Session, user_id: uuid.UUID) -> Dict[str, Any]` | UPSERT | `user_attendance`, `user_points` | Perform daily check-in, update streak, award Reward Points |
| Q4 | `get_nearby_treasures` | `(session: Session, user_id: uuid.UUID) -> List[Dict[str, Any]]` | SELECT | `treasure_chests`, `treasure_spawns` | Find hidden treasure chests near user's GPS coordinates |
| Q5 | `claim_treasure` | `(session: Session, user_id: uuid.UUID, spawn_id: uuid.UUID, item_id: Optional[int] = None) -> bool` | INSERT/UPDATE | `treasure_claims`, `user_points` | Open hidden treasure chest, grant points/badges |
| Q6 | `get_leaderboard` | `(session: Session, city_id: int, period_type: str, period_value: str) -> List[Dict[str, Any]]` | SELECT | `user_points`, `user_profiles` | Query regional or global leaderboard rankings |
| Q7 | `get_hot_locations` | `(session: Session) -> List[Dict[str, Any]]` | SELECT | `location_stats`, `locations` | Query top trending check-in locations |

---

## 🎟️ Module 10 – `crud/crud_voucher.py`
**Use Case: Enterprise Vouchers & Redemption**

| # | Function | Exact Signature | Operation | Target Table(s) | Description |
|---|----------|-----------------|-----------|-----------------|-------------|
| Q1 | `create_voucher` | `(db: Session, voucher_data: schemas.VoucherCreate, business_id: UUID = None) -> Vouchers` | INSERT | `vouchers` | Create new promotion voucher for enterprise location |
| Q2 | `get_voucher_by_id` | `(db: Session, voucher_id: UUID) -> Vouchers` | SELECT | `vouchers` | Retrieve voucher details by UUID |
| Q3 | `get_vouchers_by_location` | `(db: Session, location_id: UUID) -> None` | SELECT | `vouchers` | List active vouchers available at specific location |
| Q4 | `get_user_vouchers` | `(db: Session, user_id: UUID) -> None` | SELECT | `user_vouchers`, `vouchers` | List vouchers redeemed/held by traveler |
| Q5 | `claim_voucher` | `(db: Session, user_id: UUID, voucher_id: UUID) -> schemas.ClaimVoucherResponse` | INSERT | `user_vouchers`, `vouchers` | Redeem voucher using Reward Points |
| Q6 | `use_voucher` | `(db: Session, user_id: UUID, user_voucher_id: UUID) -> None` | UPDATE | `user_vouchers` | Mark voucher as redeemed/used at business check-in |
| Q7 | `get_vouchers_by_enterprise` | `(db: Session, enterprise_id: UUID) -> None` | SELECT | `vouchers` | Query vouchers managed by enterprise account |
| Q8 | `delete_voucher` | `(db: Session, voucher_id: UUID, user_id: UUID) -> None` | DELETE | `vouchers` | Delete or deactivate voucher campaign |

---

## 🚗 Module 11 – `crud/crud_trip.py`
**Use Case: Trip Creation & Step Tracking**

| # | Function | Exact Signature | Operation | Target Table(s) | Description |
|---|----------|-----------------|-----------|-----------------|-------------|
| Q1 | `create_itinerary_with_days` | `(db: Session, user_id: UUID, session_id: UUID, itinerary_in: ItineraryCreate, days_data: list[dict]) -> Itineraries` | INSERT | `itineraries`, `itinerary_days`, `itinerary_stops` | Transactionally build multi-day itinerary with stops |
| Q2 | `create_itinerary` | `(db: Session, session_id: UUID, user_id: UUID, name: str, total_travel_time: int, budget_category: str = 'MEDIUM', commit: bool = True) -> Itineraries` | INSERT | `itineraries` | Direct itinerary header creation |
| Q3 | `create_itinerary_day` | `(db: Session, itinerary_id: UUID, day_order: int, travel_date: str, total_time: int, estimated_budget: float = 0, commit: bool = True) -> ItineraryDays` | INSERT | `itinerary_days` | Day creation for itinerary |
| Q4 | `create_itinerary_stop` | `(db: Session, day_id: int, location_id: UUID, stop_order: int, arrival_time = None, departure_time = None, estimated_price: float = 0, commit: bool = True) -> ItineraryStops` | INSERT | `itinerary_stops` | Stop creation with estimated budget |
| Q5 | `create_itinerary_route` | `(db: Session, from_stop_id: int, to_stop_id: int, travel_time: int, distance: float, polyline: str, commit: bool = True) -> ItineraryRoutes` | INSERT | `itinerary_routes` | Route segment creation with travel duration and distance |
| Q6 | `get_itinerary_stop` | `(db: Session, stop_id: int) -> Optional[ItineraryStops]` | SELECT | `itinerary_stops` | Retrieve single stop record |
| Q7 | `mark_stop_completed` | `(db: Session, user_id: UUID, stop_id: int, lat: float, lng: float) -> CheckinProgress` | UPDATE | `itinerary_stops`, `checkin_progress` | Mark stop verified and update completion status |
| Q8 | `get_user_itineraries` | `(db: Session, user_id: UUID) -> Sequence[Itineraries]` | SELECT | `itineraries` | Retrieve trips for user filtered by status |
| Q9 | `get_itinerary_by_id` | `(db: Session, itinerary_id: UUID) -> Optional[Itineraries]` | SELECT | `itineraries` | Fetch single itinerary with full day/stop relationships |

---

## 📍 Module 12 – `crud/crud_task.py`
**Use Case: Cultural & QR Location Tasks**

| # | Function | Exact Signature | Operation | Target Table(s) | Description |
|---|----------|-----------------|-----------|-----------------|-------------|
| Q1 | `calculate_haversine_distance` | `(lat1: float, lon1: float, lat2: float, lon2: float) -> float` | COMPUTATION | N/A | Calculate distance between coordinate pairs in kilometers |
| Q2 | `get_qa_tasks_by_location` | `(db: Session, location_id: UUID) -> list[QATasks]` | SELECT | `qa_tasks` | Retrieve location-specific cultural Q&A quiz challenge tasks |
| Q3 | `submit_qa_answer` | `(db: Session, user_id: UUID, payload: QASubmissionRequest) -> TaskCompletionResponse` | INSERT/UPDATE | `qa_tasks`, `user_task_progress` | Validate traveler quiz answer, calculate EXP/Coin rewards, and record task completion |
| Q4 | `scan_qr_task` | `(db: Session, user_id: UUID, payload: QRScanRequest) -> TaskCompletionResponse` | INSERT/UPDATE | `qr_tasks`, `user_task_progress` | Verify physical QR code token scanned at partner destination and award rewards |
| Q5 | `get_aggregated_tasks` | `(db: Session, user_id: UUID, location_id: UUID) -> list[dict]` | SELECT | `photo_tasks`, `qa_tasks`, `qr_tasks`, `user_task_progress` | Retrieve all task types for a destination aggregated with traveler completion progress |

---

## ⭐ Module 13 – `crud/crud_feedback.py`
**Use Case: User Feedback & Bug Reports**

| # | Function | Exact Signature | Operation | Target Table(s) | Description |
|---|----------|-----------------|-----------|-----------------|-------------|
| Q1 | `create_user_feedback` | `(db: Session, user_id: UUID, feedback_type: FeedbackType, content: str) -> UserFeedbacks` | INSERT | `user_feedbacks` | Save user feedback (`BUG`, `SUGGESTION`, `REPORT`) |
| Q2 | `get_system_feedbacks` | `(db: Session, status_filter: FeedbackStatus \| None = None) -> list[UserFeedbacks]` | SELECT | `user_feedbacks` | Retrieve feedback list for Admin review |
| Q3 | `get_user_feedbacks` | `(db: Session, user_id: UUID) -> list[UserFeedbacks]` | SELECT | `user_feedbacks` | Retrieve feedback submitted by specific user |

---

## ⚙️ Module 14 – `crud/crud_system.py`
**Use Case: System Settings & Exports**

| # | Function | Exact Signature | Operation | Target Table(s) | Description |
|---|----------|-----------------|-----------|-----------------|-------------|
| Q1 | `get_system_setting` | `(db: Session, config_key: str) -> Optional[SystemSettings]` | SELECT | `system_settings` | Retrieve system parameter by `config_key` (e.g., `max_devices`) |
| Q2 | `create_export_history` | `(db: Session, user_id: UUID, export_format: ExportFormat, file_url: str) -> ExportHistories` | INSERT | `export_histories` | Initialize report export task with `PROCESSING` status |
| Q3 | `update_export_status` | `(db: Session, export_id: UUID, new_status: ExportStatus) -> Optional[ExportHistories]` | UPDATE | `export_histories` | Update export result (`COMPLETED` / `FAILED`) with file download URL |

---

## 🔐 Security Layer – `core/security.py`

| Function | Exact Signature | Description |
|----------|-----------------|-------------|
| `verify_password` | `(plain_password: str, hashed_password: str) -> bool` | Validates plaintext password against stored bcrypt hash |
| `get_password_hash` | `(password: str) -> str` | Hashes plaintext password using bcrypt prior to database storage |
| `create_access_token` | `(data: dict) -> str` | Issues short-lived JWT Access Token |
| `create_refresh_token` | `(data: dict) -> str` | Issues long-lived JWT Refresh Token (default 7 days) |
| `verify_token` | `(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict` | FastAPI Dependency validating Bearer token from `Authorization` header |

---

## 📊 Summary

| Module | File | Function Count |
|--------|------|----------------|
| Authentication | `crud_auth.py` | 12 |
| User Management, Preferences | `crud_user.py` | 17 |
| Enterprise Partner | `crud_enterprise.py` | 5 |
| Reference Data | `crud_reference.py` | 3 |
| Tourist Location | `crud_location.py` | 13 |
| Trip Planning Session | `crud_planning.py` | 5 |
| Trip Itinerary | `crud_itinerary.py` | 9 |
| Check-in Tracking | `crud_tracking.py` | 10 |
| Gamification | `crud_gamification.py` | 7 |
| Enterprise Vouchers | `crud_voucher.py` | 8 |
| Trip Creation | `crud_trip.py` | 9 |
| Cultural | `crud_task.py` | 5 |
| User Feedback | `crud_feedback.py` | 3 |
| System Settings | `crud_system.py` | 3 |
| **TOTAL** | | **109 functions** |
