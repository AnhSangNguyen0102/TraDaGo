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

### 2. Transaction and Mock Data
* **File:** `seed_user_planning.py`
* **Purpose:** Generates synthetic users via `Faker`, assigns preferences, and creates day-by-day itineraries.
* **Affected Tables:** `users`, `user_profiles`, `preference_tag_weights`, `planning_sessions`, `itineraries`, `itinerary_days`, `itinerary_stops`.
* **Execution Frequency:** Run multiple times during development to reset or populate test data for AI algorithms and itinerary UI.
