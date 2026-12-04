# 📖 Terminology Glossary (Bảng Thuật Ngữ Việt – Anh)

This glossary establishes standard terminology across all system documentation, technical specifications, and API guides for **Smart Tourism Vietnam (TraDaGo)**.

---

## 👥 Roles & Entities (Vai Trò & Thực Thể)

| Vietnamese | English | Context / Notes |
|------------|---------|-----------------|
| Du khách / Người dùng | Traveler / User | General platform user or traveler exploring locations |
| Doanh nghiệp | Enterprise | Registered business entity managing locations & events |
| Quản trị viên | Admin | System administrator managing verification & moderation |
| Đại sứ địa phương | Local Ambassador | Trusted community creator with verified local expertise |
| Bạn đồng hành | Travel Companion | Co-traveler joining trips or shared itineraries |
| Hồ sơ người dùng | User Profile | Personal travel profile and preference weights |
| Hồ sơ doanh nghiệp | Enterprise Profile | Business entity registration and verification details |

---

## 🗺️ Travel & Planning (Lập Kế Hoạch & Hành Trình)

| Vietnamese | English | Context / Notes |
|------------|---------|-----------------|
| Lộ trình / Lịch trình | Itinerary | Overall planned route or travel schedule |
| Chuyến đi | Trip | A concrete journey undertaken by a traveler |
| Điểm dừng / Trạm | Stop / Itinerary Stop | Individual planned stop in an itinerary day |
| Lịch trình theo ngày | Itinerary Day | Schedule breakdown for an individual day of a trip |
| Đoạn đường di chuyển | Route / Itinerary Route | Polyline route segment connecting two stops |
| Phiên lập kế hoạch | Planning Session | State session collecting user dates, budget & preferences |
| Danh mục địa điểm | Location Category | Sightseeing, Dining, Lodging, Entertainment |
| Thẻ sở thích | Preference Tag | User interest tags (e.g., Adventure, Nature, Food) |
| Trọng số sở thích | Preference Tag Weight | Weighted scoring used by AI algorithms for personalization |
| Địa điểm | Location | Physical point of interest (POI) |
| Địa điểm doanh nghiệp | Business Location | Verified business-operated location |
| Bán kính định vị / Vùng địa lý | Geofence Radius | Geographic tolerance boundary for check-in verification |
| Độ lệch lộ trình | Route Deviation | Detected deviation from the planned itinerary route |

---

## 🎮 Gamification & Quests (Cơ Chế Trò Chơi Hóa)

| Vietnamese | English | Context / Notes |
|------------|---------|-----------------|
| Nhiệm vụ (game hóa) | Quest | Gamification quests (Daily, Social, Hidden) |
| Nhiệm vụ (thao tác cụ thể) | Task | Specific check-in action (Photo, QA, QR code scan) |
| Nhiệm vụ hằng ngày | Daily Quest | Daily refreshed quests earning points & streaks |
| Nhiệm vụ cộng đồng / nhóm | Social Quest | Real-time multiplayer co-op quests |
| Nhiệm vụ ẩn | Hidden Quest | Discovery quest uncovering secret locations |
| Rương kho báu ẩn | Hidden Treasure Chest | Geolocation-spawned virtual treasure box |
| Điểm danh hằng ngày | Daily Check-in | Consecutive daily attendance streak reward |
| Check-in địa điểm | Location Check-in | Arriving and verifying presence at an itinerary stop |
| Bảng xếp hạng | Leaderboard | Regional and global ranking tables |
| Thành tựu | Achievement | Permanent milestone unlocked by travelers |
| Huy hiệu | Badge | Visual collectible reward representing achievements |
| Điểm thưởng | Reward Points | Virtual loyalty currency earned via quests and check-ins |
| Đổi voucher | Redeem Voucher | Exchanging Reward Points for discount vouchers |
| Quà chào mừng người mới | Newbie Welcome Gift | One-time bonus granted upon initial registration |

---

## 🛡️ Security & Operations (Bảo Mật & Vận Hành)

| Vietnamese | English | Context / Notes |
|------------|---------|-----------------|
| Kiểm duyệt | Moderation | Admin moderation of enterprise profiles and community posts |
| Xác minh danh tính | KYC / Identity Verification | Verification process for enterprise accounts |
| Giới hạn tần suất | Rate Limiting | Request throttling middleware preventing abuse |
| Cấp quyền dựa trên vai trò | Role-Based Access Control (RBAC) | Permission hierarchy (Admin, Enterprise, Traveler) |
| Xoay vòng khóa API | API Key Rotation | Automated pool rotation for Google Gemini AI keys |
| Xác minh hình ảnh AI | AI Vision Verification | Multimodal check-in verification of landmark photos |
| Nhật ký kiểm toán / Truy vết | Audit Log / Verification Log | Immutable record of moderation and administrative actions |
| Thu hồi phiên đăng nhập | Revoke Session | Terminating active refresh token and device sessions |
