# Database Seeding

This directory contains Python scripts (`seed_data`) used to initialize and simulate seed data for the project's database (Supabase / PostgreSQL).

Seeding mock data provides frontend, backend, and AI team members with standardized data to develop and test features such as Location Recommendations, Itinerary Planning, and Tracking without manual application data entry.

---

## 📊 Data Source

* Core sightseeing, lodging, and dining data was extracted and processed from the **Vietnam_tourism_2026_v2** dataset on Kaggle (Author: *prPlayerAnh*).
* 🔗 **Dataset Link:** [Vietnam Tourism 2026 v2](https://www.kaggle.com/datasets/prplayeranh/vietnam-tourism-2026-v2)
* In addition to the Kaggle dataset, synthetic mock datasets (Mock Users, Itineraries, Tracking coordinates, etc.) were created to support application features not covered by the original dataset.

---

## 📦 Prerequisites

Ensure Python and required packages are installed before running scripts.

1. Install required Python packages:
   ```bash
   pip install supabase
   pip install Faker
   ```

2. Verify that the raw data file `Vietnam_tourism_2026.json` is located in the same directory as the scripts.

3. Configure Supabase credentials: Open both `.py` files and replace `url` and `key` with your project's Supabase credentials. (Do not commit real API keys to GitHub).

---

## 📂 Script Structure

Scripts run sequentially in two stages:

### 1. Static Master Data
* **File:** `seed_location_tag.py`
* **Purpose:** Reads raw records from `Vietnam_tourism_2026.json` and loads them into the database.
* **Affected Tables:** `categories`, `cities`, `locations`, `tags`, `location_categories`, `location_tags`.
* **Execution Frequency:** Typically run once when initializing a new database or when the JSON dataset receives major updates.

### 1b. Real Coordinates, Addresses and Images (run after step 1)

Both scripts read `DATABASE_URL` from `Backend/.env` and work in two steps:
`fetch` writes a CSV to `output/` for you to review (nothing is written to the DB),
then `apply` writes the reviewed CSV. Re-running is safe.

**Setup**
1. Run `migrations/20261207_add_image_attribution.sql` in the Supabase SQL editor.
2. Add to `Backend/.env`: `SUPABASE_SERVICE_ROLE_KEY` (Project Settings > API; never ship it to the frontend)
   and optionally `SEED_USER_AGENT` with your contact (required by Nominatim/Wikimedia policy).

**`enrich_locations_osm.py`** – coordinates, address and opening hours from OpenStreetMap (≈1 request/s, ~6 min for 360 locations)
```bash
python enrich_locations_osm.py fetch            # -> output/osm_enrichment.csv
python enrich_locations_osm.py apply output/osm_enrichment.csv [--include-far] [--dry-run]
```
Rows with `status=ok` are applied. Check `far` rows on `osm_url`; fill `new_lat/new_lng` manually for `not_found` rows and set `status=ok`.

**`upload_location_images.py`** – Wikimedia Commons images (CC BY / CC BY-SA / CC0 only) for sightseeing locations and city covers
```bash
python upload_location_images.py fetch --per-location 3 --cities   # -> output/image_candidates.csv
# open each source_url, DELETE rows with wrong or poor images
python upload_location_images.py apply output/image_candidates.csv [--dry-run]
```
Images are resized to 1280px WebP and uploaded to public buckets `locations/{location_id}/…` and `cities/{city_id}.webp`
(created automatically); author/license are saved in `locations_image` and `cities`.
Hotels, restaurants and enterprise locations are skipped – they need their own photos.

### 2. Transaction and Mock Data
* **File:** `seed_user_planning.py`
* **Purpose:** Generates synthetic users via `Faker`, assigns preferences, and creates day-by-day itineraries.
* **Affected Tables:** `users`, `user_profiles`, `preference_tag_weights`, `planning_sessions`, `itineraries`, `itinerary_days`, `itinerary_stops`.
* **Execution Frequency:** Run multiple times during development to reset or populate test data for AI algorithms and itinerary UI.
