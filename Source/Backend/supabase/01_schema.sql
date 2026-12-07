-- =====================================================================

--  01 – CẤU TRÚC DATABASE (sinh tự động bởi scripts/build_supabase_schema.py)

--  KHÔNG sửa tay: sửa models.py rồi chạy lại script.

--  Chạy trong SQL Editor của project Supabase MỚI. Chạy lại nhiều lần được,

--  kể cả khi backend đã tự tạo một phần bảng trước đó (bỏ qua thứ đã có).

-- =====================================================================


BEGIN;


-- ---------------------------------------------------------------------

-- PHẦN A. KIỂU ENUM, BẢNG VÀ INDEX TỪ models.py

-- ---------------------------------------------------------------------

DO $$ BEGIN CREATE TYPE registertype AS ENUM ('EMAIL', 'CREDENTIALS', 'SOCIAL'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE userrole AS ENUM ('USER', 'ADMIN', 'ENTERPRISE'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE userstatus AS ENUM ('ACTIVE', 'INACTIVE', 'BANNED', 'PENDING'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE genderenum AS ENUM ('MALE', 'FEMALE', 'OTHER'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE travelstyle AS ENUM ('BACKPACKER', 'RESORT', 'CULTURAL', 'ECO', 'ADVENTURE', 'FAMILY', 'FOODIE', 'LUXURY', 'WELLNESS'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE privacystatus AS ENUM ('PUBLIC', 'PRIVATE'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE kycstatus AS ENUM ('UNVERIFIED', 'PENDING', 'APPROVED', 'REJECTED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE enterprisestatus AS ENUM ('PENDING', 'ACTIVE', 'REJECTED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE verificationaction AS ENUM ('APPROVE', 'REJECT'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE currencyenum AS ENUM ('VND', 'USD'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE planningstatus AS ENUM ('PENDING', 'SUGGESTING', 'CONFIRMED', 'CANCELLED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE requestactiontype AS ENUM ('CREATE', 'RE_INPUT', 'CANCEL'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE itinerarystatus AS ENUM ('DRAFT', 'CONFIRMED', 'COMPLETED', 'CANCELLED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE stopstatus AS ENUM ('PENDING', 'VISITING', 'COMPLETED', 'SKIPPED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE exportformat AS ENUM ('excel', 'pdf'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE exportstatus AS ENUM ('PROCESSING', 'COMPLETED', 'FAILED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE feedbacktype AS ENUM ('BUG', 'SUGGESTION', 'REPORT'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE feedbackstatus AS ENUM ('PENDING', 'PROCESSING', 'RESOLVED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE tasktypeenum AS ENUM ('PHOTO', 'CHECKIN', 'QUIZ', 'QA', 'QR'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE taskdifficultyenum AS ENUM ('EASY', 'MEDIUM', 'HARD'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE progressstatusenum AS ENUM ('IN_PROGRESS', 'COMPLETED', 'CANCELLED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE submissionstatusenum AS ENUM ('PENDING', 'APPROVED', 'REJECTED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE socialqueststatus AS ENUM ('PENDING', 'ACTIVE', 'COMPLETED', 'FAILED', 'EXPIRED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE rarityenum AS ENUM ('COMMON', 'RARE', 'EPIC', 'LEGENDARY'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE spawnstatusenum AS ENUM ('ACTIVE', 'CLAIMED', 'EXPIRED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE questtypeenum AS ENUM ('PHOTO', 'QR', 'QUIZ', 'CHECKIN'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE vouchertypeenum AS ENUM ('SYSTEM', 'BUSINESS'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE discounttypeenum AS ENUM ('PERCENT', 'FIXED', 'BOGO', 'CUSTOM'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE voucherstatusenum AS ENUM ('ACTIVE', 'EXPIRED', 'DISABLED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE uservoucherstatusenum AS ENUM ('COLLECTED', 'USED', 'EXPIRED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS users (
	user_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	full_name VARCHAR(100) NOT NULL, 
	passwordhash VARCHAR(255), 
	email VARCHAR(255) NOT NULL, 
	social_id VARCHAR(255), 
	register_type registertype NOT NULL, 
	role userrole DEFAULT 'USER' NOT NULL, 
	status userstatus DEFAULT 'PENDING' NOT NULL, 
	create_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	update_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (user_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_users_social_id ON users (social_id) WHERE social_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS ix_users_email ON users (email);

CREATE TABLE IF NOT EXISTS reference_master_data (
	ref_code VARCHAR(50) NOT NULL, 
	ref_type VARCHAR(50) NOT NULL, 
	ref_value VARCHAR(255) NOT NULL, 
	is_active BOOLEAN DEFAULT TRUE NOT NULL, 
	PRIMARY KEY (ref_code)
);

CREATE INDEX IF NOT EXISTS ix_reference_master_data_ref_type ON reference_master_data (ref_type);

CREATE TABLE IF NOT EXISTS tags (
	tag_id SERIAL NOT NULL, 
	tag_name VARCHAR(50) NOT NULL, 
	PRIMARY KEY (tag_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS ix_tags_tag_name ON tags (tag_name);

CREATE TABLE IF NOT EXISTS categories (
	category_id SERIAL NOT NULL, 
	category_name VARCHAR(50) NOT NULL, 
	PRIMARY KEY (category_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS ix_categories_category_name ON categories (category_name);

CREATE TABLE IF NOT EXISTS cities (
	city_id SERIAL NOT NULL, 
	city_name VARCHAR(255) NOT NULL, 
	region VARCHAR(100) NOT NULL, 
	country VARCHAR(100) DEFAULT 'VIETNAM' NOT NULL, 
	description VARCHAR(255), 
	image_url VARCHAR(500), 
	image_source_url TEXT, 
	image_author TEXT, 
	image_license VARCHAR(100), 
	latitude NUMERIC(10, 6) NOT NULL, 
	longitude NUMERIC(10, 6) NOT NULL, 
	is_active BOOLEAN DEFAULT TRUE NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (city_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS ix_cities_city_name ON cities (city_name);

CREATE TABLE IF NOT EXISTS system_metrics (
	metric_id SERIAL NOT NULL, 
	cpu_usage FLOAT NOT NULL, 
	ram_usage FLOAT NOT NULL, 
	api_latency FLOAT NOT NULL, 
	recorded_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (metric_id)
);

CREATE TABLE IF NOT EXISTS achievements (
	achievement_id VARCHAR NOT NULL, 
	title VARCHAR(100) NOT NULL, 
	description VARCHAR(255) NOT NULL, 
	points_reward INTEGER DEFAULT 50 NOT NULL, 
	badge_icon VARCHAR(20) NOT NULL, 
	condition_type VARCHAR(50) NOT NULL, 
	condition_value INTEGER DEFAULT 1 NOT NULL, 
	PRIMARY KEY (achievement_id)
);

CREATE TABLE IF NOT EXISTS social_quest_instances (
	instance_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	quest_id UUID NOT NULL, 
	status socialqueststatus DEFAULT 'PENDING' NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	expired_at TIMESTAMP WITHOUT TIME ZONE NOT NULL, 
	PRIMARY KEY (instance_id)
);

CREATE TABLE IF NOT EXISTS hidden_chests (
	chest_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	title VARCHAR(100) NOT NULL, 
	description VARCHAR, 
	rarity rarityenum DEFAULT 'COMMON' NOT NULL, 
	min_exp INTEGER DEFAULT 10 NOT NULL, 
	max_exp INTEGER DEFAULT 50 NOT NULL, 
	min_coin INTEGER DEFAULT 5 NOT NULL, 
	max_coin INTEGER DEFAULT 25 NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (chest_id)
);

CREATE TABLE IF NOT EXISTS milestones (
	milestone_id SERIAL NOT NULL, 
	milestone_name VARCHAR(255) NOT NULL, 
	vibe_tag VARCHAR(255) NOT NULL, 
	description TEXT, 
	icon_url TEXT, 
	requirement TEXT, 
	credit_reward INTEGER DEFAULT 100 NOT NULL, 
	PRIMARY KEY (milestone_id)
);

CREATE TABLE IF NOT EXISTS discovery_prompts (
	prompt_id SERIAL NOT NULL, 
	title VARCHAR(255) NOT NULL, 
	description TEXT, 
	difficulty VARCHAR(50), 
	footprint_reward INTEGER DEFAULT 300 NOT NULL, 
	target_count INTEGER DEFAULT 1 NOT NULL, 
	PRIMARY KEY (prompt_id)
);

CREATE TABLE IF NOT EXISTS privileges (
	privilege_id SERIAL NOT NULL, 
	brand_name VARCHAR(255) NOT NULL, 
	title VARCHAR(255) NOT NULL, 
	description TEXT, 
	credit_cost INTEGER DEFAULT 0 NOT NULL, 
	image_url TEXT, 
	is_active BOOLEAN DEFAULT TRUE NOT NULL, 
	PRIMARY KEY (privilege_id)
);

CREATE TABLE IF NOT EXISTS user_profiles (
	profile_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	user_id UUID NOT NULL, 
	full_name VARCHAR(255) NOT NULL, 
	avatar_url VARCHAR, 
	bio VARCHAR(500), 
	date_of_birth DATE NOT NULL, 
	gender genderenum NOT NULL, 
	base_location VARCHAR(100), 
	travel_style travelstyle, 
	privacy_status privacystatus DEFAULT 'PUBLIC' NOT NULL, 
	identity_doc_url VARCHAR, 
	selfie_url VARCHAR, 
	kyc_status kycstatus DEFAULT 'UNVERIFIED' NOT NULL, 
	total_points INTEGER DEFAULT 0 NOT NULL, 
	points_balance INTEGER DEFAULT 0 NOT NULL, 
	last_attendance_date DATE, 
	attendance_streak INTEGER DEFAULT 0 NOT NULL, 
	last_daily_chest_date DATE, 
	updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (profile_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS ix_user_profiles_user_id ON user_profiles (user_id);

CREATE TABLE IF NOT EXISTS user_sessions (
	session_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	user_id UUID NOT NULL, 
	device_id VARCHAR(255) NOT NULL, 
	refresh_token_hash VARCHAR(512) NOT NULL, 
	is_revoked BOOLEAN DEFAULT FALSE NOT NULL, 
	expires_at TIMESTAMP WITHOUT TIME ZONE NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (session_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id)
);

CREATE INDEX IF NOT EXISTS ix_user_sessions_user_id ON user_sessions (user_id);

CREATE TABLE IF NOT EXISTS enterprise_profiles (
	enterprise_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	user_id UUID NOT NULL, 
	business_name VARCHAR(255) NOT NULL, 
	contact_person VARCHAR(255) NOT NULL, 
	contact_email VARCHAR(50) NOT NULL, 
	contact_phone VARCHAR(10) NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	status enterprisestatus DEFAULT 'PENDING' NOT NULL, 
	PRIMARY KEY (enterprise_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id)
);

CREATE INDEX IF NOT EXISTS ix_enterprise_profiles_user_id ON enterprise_profiles (user_id);

CREATE TABLE IF NOT EXISTS preference_tag_weights (
	tag_id INTEGER NOT NULL, 
	user_id UUID NOT NULL, 
	weight FLOAT NOT NULL, 
	update_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (tag_id, user_id), 
	FOREIGN KEY(tag_id) REFERENCES tags (tag_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id)
);

CREATE TABLE IF NOT EXISTS category_visit_history (
	category_id INTEGER NOT NULL, 
	user_id UUID NOT NULL, 
	visit_count INTEGER DEFAULT 0 NOT NULL, 
	last_visit TIMESTAMP WITHOUT TIME ZONE NOT NULL, 
	PRIMARY KEY (category_id, user_id), 
	FOREIGN KEY(category_id) REFERENCES categories (category_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id)
);

CREATE TABLE IF NOT EXISTS locations (
	location_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	location_name VARCHAR(255) NOT NULL, 
	address VARCHAR(500), 
	latitude NUMERIC(10, 6) NOT NULL, 
	longitude NUMERIC(10, 6) NOT NULL, 
	city_id INTEGER NOT NULL, 
	open_time TIME WITHOUT TIME ZONE NOT NULL, 
	close_time TIME WITHOUT TIME ZONE NOT NULL, 
	min_price NUMERIC(18, 2) NOT NULL, 
	max_price NUMERIC(18, 2) NOT NULL, 
	currency currencyenum DEFAULT 'VND' NOT NULL, 
	is_active BOOLEAN DEFAULT TRUE NOT NULL, 
	deleted_at TIMESTAMP WITHOUT TIME ZONE, 
	create_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	update_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (location_id), 
	CONSTRAINT uq_location_coord UNIQUE (latitude, longitude), 
	FOREIGN KEY(city_id) REFERENCES cities (city_id)
);

CREATE INDEX IF NOT EXISTS ix_locations_city_id ON locations (city_id);

CREATE INDEX IF NOT EXISTS ix_locations_location_name ON locations (location_name);

CREATE TABLE IF NOT EXISTS planning_sessions (
	session_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	user_id UUID NOT NULL, 
	city_id INTEGER NOT NULL, 
	pax_adult INTEGER DEFAULT 1 NOT NULL, 
	pax_children INTEGER DEFAULT 0 NOT NULL, 
	budget NUMERIC(18, 2) NOT NULL, 
	currency currencyenum DEFAULT 'VND' NOT NULL, 
	start_day DATE NOT NULL, 
	end_day DATE NOT NULL, 
	status planningstatus DEFAULT 'PENDING' NOT NULL, 
	create_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (session_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id), 
	FOREIGN KEY(city_id) REFERENCES cities (city_id)
);

CREATE INDEX IF NOT EXISTS ix_planning_sessions_user_id ON planning_sessions (user_id);

CREATE INDEX IF NOT EXISTS ix_planning_sessions_city_id ON planning_sessions (city_id);

CREATE TABLE IF NOT EXISTS activity_log (
	log_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	user_id UUID NOT NULL, 
	action VARCHAR(100) NOT NULL, 
	status VARCHAR(50) NOT NULL, 
	ip_address VARCHAR(45), 
	user_agent VARCHAR(500), 
	created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (log_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id)
);

CREATE INDEX IF NOT EXISTS ix_activity_log_user_id ON activity_log (user_id);

CREATE TABLE IF NOT EXISTS system_settings (
	setting_id SERIAL NOT NULL, 
	config_key VARCHAR(100) NOT NULL, 
	config_value VARCHAR NOT NULL, 
	updated_by UUID NOT NULL, 
	update_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (setting_id), 
	FOREIGN KEY(updated_by) REFERENCES users (user_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS ix_system_settings_config_key ON system_settings (config_key);

CREATE TABLE IF NOT EXISTS export_histories (
	export_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	user_id UUID NOT NULL, 
	format exportformat NOT NULL, 
	file_url VARCHAR(500) NOT NULL, 
	status exportstatus DEFAULT 'PROCESSING' NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (export_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id)
);

CREATE INDEX IF NOT EXISTS ix_export_histories_user_id ON export_histories (user_id);

CREATE TABLE IF NOT EXISTS user_feedbacks (
	feedback_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	user_id UUID NOT NULL, 
	feedback_type feedbacktype NOT NULL, 
	content VARCHAR NOT NULL, 
	status feedbackstatus DEFAULT 'PENDING' NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (feedback_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id)
);

CREATE INDEX IF NOT EXISTS ix_user_feedbacks_user_id ON user_feedbacks (user_id);

CREATE TABLE IF NOT EXISTS user_achievement_progress (
	user_id UUID NOT NULL, 
	achievement_id VARCHAR NOT NULL, 
	current_progress INTEGER DEFAULT 0 NOT NULL, 
	is_unlocked BOOLEAN DEFAULT FALSE NOT NULL, 
	unlocked_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (user_id, achievement_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id), 
	FOREIGN KEY(achievement_id) REFERENCES achievements (achievement_id)
);

CREATE INDEX IF NOT EXISTS ix_user_achievement_progress_user_id ON user_achievement_progress (user_id);

CREATE INDEX IF NOT EXISTS ix_user_achievement_progress_achievement_id ON user_achievement_progress (achievement_id);

CREATE TABLE IF NOT EXISTS social_quest_players (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	instance_id UUID NOT NULL, 
	user_id UUID NOT NULL, 
	is_completed BOOLEAN DEFAULT FALSE NOT NULL, 
	joined_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(instance_id) REFERENCES social_quest_instances (instance_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id)
);

CREATE INDEX IF NOT EXISTS ix_social_quest_players_instance_id ON social_quest_players (instance_id);

CREATE INDEX IF NOT EXISTS ix_social_quest_players_user_id ON social_quest_players (user_id);

CREATE TABLE IF NOT EXISTS player_hidden_tasks (
	spawn_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	user_id UUID NOT NULL, 
	task_type VARCHAR(50) NOT NULL, 
	target_id UUID NOT NULL, 
	latitude NUMERIC(10, 6) NOT NULL, 
	longitude NUMERIC(10, 6) NOT NULL, 
	status spawnstatusenum DEFAULT 'ACTIVE' NOT NULL, 
	rarity rarityenum DEFAULT 'COMMON' NOT NULL, 
	expires_at TIMESTAMP WITHOUT TIME ZONE NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	completed_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (spawn_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id)
);

CREATE INDEX IF NOT EXISTS ix_player_hidden_tasks_user_id ON player_hidden_tasks (user_id);

CREATE TABLE IF NOT EXISTS hidden_spawn_logs (
	log_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	user_id UUID NOT NULL, 
	action VARCHAR(100) NOT NULL, 
	target_id UUID NOT NULL, 
	latitude NUMERIC(10, 6) NOT NULL, 
	longitude NUMERIC(10, 6) NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (log_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id)
);

CREATE INDEX IF NOT EXISTS ix_hidden_spawn_logs_user_id ON hidden_spawn_logs (user_id);

CREATE TABLE IF NOT EXISTS hidden_task_cooldowns (
	cooldown_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	user_id UUID NOT NULL, 
	cooldown_until TIMESTAMP WITHOUT TIME ZONE NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (cooldown_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id)
);

CREATE INDEX IF NOT EXISTS ix_hidden_task_cooldowns_user_id ON hidden_task_cooldowns (user_id);

CREATE TABLE IF NOT EXISTS friendships (
	friendship_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	user_id UUID NOT NULL, 
	friend_id UUID NOT NULL, 
	status VARCHAR(50) NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (friendship_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id), 
	FOREIGN KEY(friend_id) REFERENCES users (user_id)
);

CREATE TABLE IF NOT EXISTS chat_messages (
	message_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	sender_id UUID NOT NULL, 
	receiver_id UUID NOT NULL, 
	content TEXT NOT NULL, 
	message_type VARCHAR(20) DEFAULT 'TEXT' NOT NULL, 
	is_read BOOLEAN DEFAULT FALSE NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (message_id), 
	FOREIGN KEY(sender_id) REFERENCES users (user_id), 
	FOREIGN KEY(receiver_id) REFERENCES users (user_id)
);

CREATE TABLE IF NOT EXISTS matching_requests (
	request_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	user_id UUID NOT NULL, 
	city_id INTEGER NOT NULL, 
	start_date DATE NOT NULL, 
	end_date DATE NOT NULL, 
	notes TEXT, 
	status VARCHAR(20) DEFAULT 'OPEN' NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (request_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id), 
	FOREIGN KEY(city_id) REFERENCES cities (city_id)
);

CREATE TABLE IF NOT EXISTS user_milestones (
	user_id UUID NOT NULL, 
	milestone_id INTEGER NOT NULL, 
	unlocked_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (user_id, milestone_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id), 
	FOREIGN KEY(milestone_id) REFERENCES milestones (milestone_id)
);

CREATE INDEX IF NOT EXISTS ix_user_milestones_user_id ON user_milestones (user_id);

CREATE INDEX IF NOT EXISTS ix_user_milestones_milestone_id ON user_milestones (milestone_id);

CREATE TABLE IF NOT EXISTS user_prompts (
	user_id UUID NOT NULL, 
	prompt_id INTEGER NOT NULL, 
	current_progress INTEGER DEFAULT 0 NOT NULL, 
	is_completed BOOLEAN DEFAULT FALSE NOT NULL, 
	updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (user_id, prompt_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id), 
	FOREIGN KEY(prompt_id) REFERENCES discovery_prompts (prompt_id)
);

CREATE INDEX IF NOT EXISTS ix_user_prompts_prompt_id ON user_prompts (prompt_id);

CREATE INDEX IF NOT EXISTS ix_user_prompts_user_id ON user_prompts (user_id);

CREATE TABLE IF NOT EXISTS user_privileges (
	user_id UUID NOT NULL, 
	privilege_id INTEGER NOT NULL, 
	redeemed_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	code VARCHAR(255) NOT NULL, 
	is_used BOOLEAN DEFAULT FALSE NOT NULL, 
	PRIMARY KEY (user_id, privilege_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id), 
	FOREIGN KEY(privilege_id) REFERENCES privileges (privilege_id)
);

CREATE INDEX IF NOT EXISTS ix_user_privileges_privilege_id ON user_privileges (privilege_id);

CREATE UNIQUE INDEX IF NOT EXISTS ix_user_privileges_code ON user_privileges (code);

CREATE INDEX IF NOT EXISTS ix_user_privileges_user_id ON user_privileges (user_id);

CREATE TABLE IF NOT EXISTS user_daily_quests (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	user_id UUID NOT NULL, 
	quest_type VARCHAR(50) NOT NULL, 
	text VARCHAR(255) NOT NULL, 
	reward_exp INTEGER DEFAULT 100 NOT NULL, 
	reward_coin INTEGER DEFAULT 50 NOT NULL, 
	is_completed BOOLEAN DEFAULT FALSE NOT NULL, 
	assigned_date DATE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id)
);

CREATE INDEX IF NOT EXISTS ix_user_daily_quests_user_id ON user_daily_quests (user_id);

CREATE TABLE IF NOT EXISTS verification_logs (
	log_id SERIAL NOT NULL, 
	enterprise_id UUID NOT NULL, 
	admin_id UUID NOT NULL, 
	action verificationaction NOT NULL, 
	reason VARCHAR(255), 
	created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (log_id), 
	FOREIGN KEY(enterprise_id) REFERENCES enterprise_profiles (enterprise_id), 
	FOREIGN KEY(admin_id) REFERENCES users (user_id)
);

CREATE INDEX IF NOT EXISTS ix_verification_logs_enterprise_id ON verification_logs (enterprise_id);

CREATE TABLE IF NOT EXISTS locations_image (
	image_id SERIAL NOT NULL, 
	location_id UUID NOT NULL, 
	url VARCHAR(500) NOT NULL, 
	display_order INTEGER DEFAULT 1 NOT NULL, 
	update_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	source_url TEXT, 
	author TEXT, 
	license VARCHAR(100), 
	license_url TEXT, 
	PRIMARY KEY (image_id), 
	FOREIGN KEY(location_id) REFERENCES locations (location_id), 
	UNIQUE (url)
);

CREATE INDEX IF NOT EXISTS ix_locations_image_location_id ON locations_image (location_id);

CREATE TABLE IF NOT EXISTS user_location_favorites (
	user_id UUID NOT NULL, 
	location_id UUID NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (user_id, location_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id) ON DELETE CASCADE, 
	FOREIGN KEY(location_id) REFERENCES locations (location_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS ix_user_location_favorites_user_id ON user_location_favorites (user_id);

CREATE INDEX IF NOT EXISTS ix_user_location_favorites_location_id ON user_location_favorites (location_id);

CREATE TABLE IF NOT EXISTS location_tags (
	location_id UUID NOT NULL, 
	tag_id INTEGER NOT NULL, 
	PRIMARY KEY (location_id, tag_id), 
	FOREIGN KEY(location_id) REFERENCES locations (location_id), 
	FOREIGN KEY(tag_id) REFERENCES tags (tag_id)
);

CREATE TABLE IF NOT EXISTS location_categories (
	location_id UUID NOT NULL, 
	category_id INTEGER NOT NULL, 
	PRIMARY KEY (location_id, category_id), 
	FOREIGN KEY(location_id) REFERENCES locations (location_id), 
	FOREIGN KEY(category_id) REFERENCES categories (category_id)
);

CREATE TABLE IF NOT EXISTS business_location (
	business_id UUID NOT NULL, 
	location_id UUID NOT NULL, 
	PRIMARY KEY (business_id, location_id), 
	FOREIGN KEY(business_id) REFERENCES enterprise_profiles (enterprise_id), 
	FOREIGN KEY(location_id) REFERENCES locations (location_id)
);

CREATE TABLE IF NOT EXISTS location_stats (
	stat_id SERIAL NOT NULL, 
	location_id UUID NOT NULL, 
	total_views INTEGER DEFAULT 0 NOT NULL, 
	total_checkins INTEGER DEFAULT 0 NOT NULL, 
	completion_rate FLOAT DEFAULT 0.0 NOT NULL, 
	recorded_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (stat_id), 
	FOREIGN KEY(location_id) REFERENCES locations (location_id)
);

CREATE INDEX IF NOT EXISTS ix_location_stats_location_id ON location_stats (location_id);

CREATE TABLE IF NOT EXISTS location_reviews (
	review_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	location_id UUID NOT NULL, 
	user_id UUID NOT NULL, 
	rating INTEGER NOT NULL, 
	comment TEXT, 
	created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (review_id), 
	CONSTRAINT uq_location_user_review UNIQUE (location_id, user_id), 
	FOREIGN KEY(location_id) REFERENCES locations (location_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id)
);

CREATE INDEX IF NOT EXISTS ix_location_reviews_location_id ON location_reviews (location_id);

CREATE INDEX IF NOT EXISTS ix_location_reviews_user_id ON location_reviews (user_id);

CREATE TABLE IF NOT EXISTS request_history_logs (
	log_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	session_id UUID NOT NULL, 
	action_type requestactiontype NOT NULL, 
	state_before VARCHAR, 
	create_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (log_id), 
	FOREIGN KEY(session_id) REFERENCES planning_sessions (session_id)
);

CREATE INDEX IF NOT EXISTS ix_request_history_logs_session_id ON request_history_logs (session_id);

CREATE TABLE IF NOT EXISTS travel_request_preferences (
	session_id UUID NOT NULL, 
	tag_id INTEGER NOT NULL, 
	PRIMARY KEY (session_id, tag_id), 
	FOREIGN KEY(session_id) REFERENCES planning_sessions (session_id), 
	FOREIGN KEY(tag_id) REFERENCES tags (tag_id)
);

CREATE TABLE IF NOT EXISTS itineraries (
	itinerary_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	session_id UUID NOT NULL, 
	user_id UUID NOT NULL, 
	name VARCHAR(255), 
	status itinerarystatus DEFAULT 'DRAFT' NOT NULL, 
	total_budget NUMERIC(18, 2) NOT NULL, 
	currency currencyenum DEFAULT 'VND' NOT NULL, 
	budget_category VARCHAR(20) DEFAULT 'MEDIUM' NOT NULL, 
	total_travel_time INTEGER NOT NULL, 
	total_distance NUMERIC(10, 2) NOT NULL, 
	score_earned INTEGER DEFAULT 0, 
	create_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	update_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (itinerary_id), 
	FOREIGN KEY(session_id) REFERENCES planning_sessions (session_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id)
);

CREATE INDEX IF NOT EXISTS ix_itineraries_user_id ON itineraries (user_id);

CREATE INDEX IF NOT EXISTS ix_itineraries_session_id ON itineraries (session_id);

CREATE TABLE IF NOT EXISTS photo_tasks (
	task_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	location_id UUID NOT NULL, 
	title VARCHAR(255) NOT NULL, 
	description VARCHAR, 
	task_type tasktypeenum DEFAULT 'PHOTO' NOT NULL, 
	reference_image_url VARCHAR(500), 
	reward_exp INTEGER DEFAULT 100 NOT NULL, 
	radius_meters INTEGER DEFAULT 50 NOT NULL, 
	difficulty taskdifficultyenum DEFAULT 'EASY' NOT NULL, 
	latitude NUMERIC(10, 6) NOT NULL, 
	longitude NUMERIC(10, 6) NOT NULL, 
	is_active BOOLEAN DEFAULT TRUE NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (task_id), 
	FOREIGN KEY(location_id) REFERENCES locations (location_id)
);

CREATE INDEX IF NOT EXISTS ix_photo_tasks_location_id ON photo_tasks (location_id);

CREATE TABLE IF NOT EXISTS qa_tasks (
	task_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	location_id UUID NOT NULL, 
	question TEXT NOT NULL, 
	option_a TEXT NOT NULL, 
	option_b TEXT NOT NULL, 
	option_c TEXT NOT NULL, 
	option_d TEXT NOT NULL, 
	correct_answer VARCHAR(5) NOT NULL, 
	question_type VARCHAR(50) DEFAULT 'multiple_choice' NOT NULL, 
	difficulty VARCHAR(20) DEFAULT 'easy' NOT NULL, 
	reward_exp INTEGER DEFAULT 10 NOT NULL, 
	reward_coin INTEGER DEFAULT 5 NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (task_id), 
	FOREIGN KEY(location_id) REFERENCES locations (location_id)
);

CREATE INDEX IF NOT EXISTS ix_qa_tasks_location_id ON qa_tasks (location_id);

CREATE TABLE IF NOT EXISTS qr_tasks (
	qr_task_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	location_id UUID NOT NULL, 
	qr_token VARCHAR(255) NOT NULL, 
	reward_exp INTEGER DEFAULT 15 NOT NULL, 
	reward_coin INTEGER DEFAULT 10 NOT NULL, 
	is_one_time BOOLEAN DEFAULT FALSE NOT NULL, 
	is_used BOOLEAN DEFAULT FALSE NOT NULL, 
	assigned_user_id UUID, 
	expired_at TIMESTAMP WITHOUT TIME ZONE NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (qr_task_id), 
	FOREIGN KEY(location_id) REFERENCES locations (location_id), 
	FOREIGN KEY(assigned_user_id) REFERENCES users (user_id)
);

CREATE INDEX IF NOT EXISTS ix_qr_tasks_location_id ON qr_tasks (location_id);

CREATE UNIQUE INDEX IF NOT EXISTS ix_qr_tasks_qr_token ON qr_tasks (qr_token);

CREATE TABLE IF NOT EXISTS user_task_history (
	history_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	user_id UUID NOT NULL, 
	location_id UUID NOT NULL, 
	task_type VARCHAR(20) NOT NULL, 
	task_id UUID NOT NULL, 
	earned_exp INTEGER DEFAULT 0 NOT NULL, 
	earned_coin INTEGER DEFAULT 0 NOT NULL, 
	completed_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (history_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id), 
	FOREIGN KEY(location_id) REFERENCES locations (location_id)
);

CREATE INDEX IF NOT EXISTS ix_user_task_history_user_id ON user_task_history (user_id);

CREATE INDEX IF NOT EXISTS idx_user_task_daily ON user_task_history (user_id, task_id);

CREATE TABLE IF NOT EXISTS enterprise_events (
	event_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	enterprise_id UUID NOT NULL, 
	title VARCHAR(255) NOT NULL, 
	description TEXT NOT NULL, 
	quest_type questtypeenum DEFAULT 'CHECKIN' NOT NULL, 
	latitude NUMERIC(10, 6) NOT NULL, 
	longitude NUMERIC(10, 6) NOT NULL, 
	radius_meters INTEGER DEFAULT 100 NOT NULL, 
	reward_exp INTEGER DEFAULT 100 NOT NULL, 
	reward_coin INTEGER DEFAULT 50 NOT NULL, 
	multiplier INTEGER DEFAULT 1 NOT NULL, 
	rarity rarityenum DEFAULT 'COMMON' NOT NULL, 
	start_time TIMESTAMP WITHOUT TIME ZONE NOT NULL, 
	end_time TIMESTAMP WITHOUT TIME ZONE NOT NULL, 
	is_active BOOLEAN DEFAULT TRUE NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (event_id), 
	FOREIGN KEY(enterprise_id) REFERENCES enterprise_profiles (enterprise_id)
);

CREATE INDEX IF NOT EXISTS ix_enterprise_events_enterprise_id ON enterprise_events (enterprise_id);

CREATE TABLE IF NOT EXISTS location_submissions (
	submission_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	location_id UUID, 
	enterprise_id UUID NOT NULL, 
	type VARCHAR(50) NOT NULL, 
	status VARCHAR(50) DEFAULT 'PENDING' NOT NULL, 
	data_json TEXT NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	reviewed_at TIMESTAMP WITHOUT TIME ZONE, 
	reviewed_by UUID, 
	reject_reason VARCHAR(255), 
	PRIMARY KEY (submission_id), 
	FOREIGN KEY(location_id) REFERENCES locations (location_id), 
	FOREIGN KEY(enterprise_id) REFERENCES enterprise_profiles (enterprise_id), 
	FOREIGN KEY(reviewed_by) REFERENCES users (user_id)
);

CREATE TABLE IF NOT EXISTS local_ambassadors (
	ambassador_id SERIAL NOT NULL, 
	location_id UUID NOT NULL, 
	user_id UUID NOT NULL, 
	month DATE NOT NULL, 
	checkin_count INTEGER DEFAULT 0 NOT NULL, 
	PRIMARY KEY (ambassador_id), 
	FOREIGN KEY(location_id) REFERENCES locations (location_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id)
);

CREATE INDEX IF NOT EXISTS ix_local_ambassadors_location_id ON local_ambassadors (location_id);

CREATE INDEX IF NOT EXISTS ix_local_ambassadors_user_id ON local_ambassadors (user_id);

CREATE TABLE IF NOT EXISTS vouchers (
	voucher_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	business_id UUID, 
	voucher_type vouchertypeenum NOT NULL, 
	code VARCHAR(50) NOT NULL, 
	title VARCHAR(255) NOT NULL, 
	description TEXT, 
	image_url TEXT, 
	brand_name VARCHAR(255), 
	discount_type discounttypeenum NOT NULL, 
	discount_value NUMERIC(18, 2) NOT NULL, 
	start_date DATE NOT NULL, 
	end_date DATE NOT NULL, 
	quantity INTEGER NOT NULL, 
	remaining_quantity INTEGER NOT NULL, 
	max_per_user INTEGER DEFAULT 1 NOT NULL, 
	point_cost INTEGER DEFAULT 0 NOT NULL, 
	status voucherstatusenum DEFAULT 'ACTIVE' NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (voucher_id), 
	CONSTRAINT check_discount_percent CHECK ((discount_type != 'PERCENT') OR (discount_value > 0 AND discount_value <= 100)), 
	CONSTRAINT check_voucher_dates CHECK (end_date >= start_date), 
	CONSTRAINT check_remaining_quantity CHECK (remaining_quantity >= 0), 
	FOREIGN KEY(business_id) REFERENCES enterprise_profiles (enterprise_id)
);

CREATE INDEX IF NOT EXISTS ix_vouchers_business_id ON vouchers (business_id);

CREATE UNIQUE INDEX IF NOT EXISTS ix_vouchers_code ON vouchers (code);

CREATE TABLE IF NOT EXISTS itinerary_days (
	day_id SERIAL NOT NULL, 
	itinerary_id UUID NOT NULL, 
	day_order INTEGER NOT NULL, 
	travel_date DATE NOT NULL, 
	estimated_budget NUMERIC(18, 2) NOT NULL, 
	currency currencyenum DEFAULT 'VND' NOT NULL, 
	total_time INTEGER NOT NULL, 
	PRIMARY KEY (day_id), 
	FOREIGN KEY(itinerary_id) REFERENCES itineraries (itinerary_id)
);

CREATE INDEX IF NOT EXISTS ix_itinerary_days_itinerary_id ON itinerary_days (itinerary_id);

CREATE TABLE IF NOT EXISTS deviation_logs (
	alert_id SERIAL NOT NULL, 
	itinerary_id UUID NOT NULL, 
	latitude NUMERIC(10, 6) NOT NULL, 
	longitude NUMERIC(10, 6) NOT NULL, 
	alert_time TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (alert_id), 
	FOREIGN KEY(itinerary_id) REFERENCES itineraries (itinerary_id)
);

CREATE INDEX IF NOT EXISTS ix_deviation_logs_itinerary_id ON deviation_logs (itinerary_id);

CREATE TABLE IF NOT EXISTS user_task_progress (
	progress_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	user_id UUID NOT NULL, 
	task_id UUID NOT NULL, 
	itinerary_id UUID NOT NULL, 
	location_id UUID NOT NULL, 
	status progressstatusenum DEFAULT 'IN_PROGRESS' NOT NULL, 
	started_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	completed_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (progress_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id), 
	FOREIGN KEY(task_id) REFERENCES photo_tasks (task_id), 
	FOREIGN KEY(itinerary_id) REFERENCES itineraries (itinerary_id), 
	FOREIGN KEY(location_id) REFERENCES locations (location_id)
);

CREATE INDEX IF NOT EXISTS ix_user_task_progress_user_id ON user_task_progress (user_id);

CREATE INDEX IF NOT EXISTS ix_user_task_progress_task_id ON user_task_progress (task_id);

CREATE INDEX IF NOT EXISTS ix_user_task_progress_itinerary_id ON user_task_progress (itinerary_id);

CREATE TABLE IF NOT EXISTS itinerary_exp (
	itinerary_id UUID NOT NULL, 
	total_exp INTEGER DEFAULT 0 NOT NULL, 
	current_level INTEGER DEFAULT 1 NOT NULL, 
	updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (itinerary_id), 
	FOREIGN KEY(itinerary_id) REFERENCES itineraries (itinerary_id)
);

CREATE TABLE IF NOT EXISTS enterprise_event_qr (
	qr_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	event_id UUID NOT NULL, 
	qr_token VARCHAR(255) NOT NULL, 
	max_scans INTEGER DEFAULT 100 NOT NULL, 
	scanned_count INTEGER DEFAULT 0 NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (qr_id), 
	FOREIGN KEY(event_id) REFERENCES enterprise_events (event_id)
);

CREATE INDEX IF NOT EXISTS ix_enterprise_event_qr_event_id ON enterprise_event_qr (event_id);

CREATE UNIQUE INDEX IF NOT EXISTS ix_enterprise_event_qr_qr_token ON enterprise_event_qr (qr_token);

CREATE TABLE IF NOT EXISTS enterprise_event_steps (
	step_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	event_id UUID NOT NULL, 
	step_type VARCHAR(20) NOT NULL, 
	title VARCHAR(255), 
	prompt TEXT, 
	option_a TEXT, 
	option_b TEXT, 
	option_c TEXT, 
	option_d TEXT, 
	correct_answer VARCHAR(5), 
	sort_order INTEGER DEFAULT 1 NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (step_id), 
	FOREIGN KEY(event_id) REFERENCES enterprise_events (event_id)
);

CREATE INDEX IF NOT EXISTS ix_enterprise_event_steps_event_id ON enterprise_event_steps (event_id);

CREATE TABLE IF NOT EXISTS hidden_event_participants (
	participation_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	user_id UUID NOT NULL, 
	event_id UUID NOT NULL, 
	earned_exp INTEGER NOT NULL, 
	earned_coin INTEGER NOT NULL, 
	feedback_image_url VARCHAR, 
	completed_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (participation_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id), 
	FOREIGN KEY(event_id) REFERENCES enterprise_events (event_id)
);

CREATE INDEX IF NOT EXISTS ix_hidden_event_participants_user_id ON hidden_event_participants (user_id);

CREATE INDEX IF NOT EXISTS ix_hidden_event_participants_event_id ON hidden_event_participants (event_id);

CREATE TABLE IF NOT EXISTS location_verification_logs (
	log_id SERIAL NOT NULL, 
	submission_id UUID, 
	location_id UUID, 
	admin_id UUID, 
	action VARCHAR(50) NOT NULL, 
	reason VARCHAR(255), 
	created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (log_id), 
	FOREIGN KEY(submission_id) REFERENCES location_submissions (submission_id), 
	FOREIGN KEY(location_id) REFERENCES locations (location_id), 
	FOREIGN KEY(admin_id) REFERENCES users (user_id)
);

CREATE TABLE IF NOT EXISTS social_posts (
	post_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	user_id UUID NOT NULL, 
	itinerary_id UUID, 
	caption TEXT, 
	image_url TEXT NOT NULL, 
	location_name VARCHAR(255), 
	likes_count INTEGER DEFAULT 0 NOT NULL, 
	comments_count INTEGER DEFAULT 0 NOT NULL, 
	privacy_status VARCHAR(20) DEFAULT 'PUBLIC' NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (post_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id), 
	FOREIGN KEY(itinerary_id) REFERENCES itineraries (itinerary_id)
);

CREATE TABLE IF NOT EXISTS voucher_locations (
	voucher_id UUID NOT NULL, 
	location_id UUID NOT NULL, 
	PRIMARY KEY (voucher_id, location_id), 
	FOREIGN KEY(voucher_id) REFERENCES vouchers (voucher_id), 
	FOREIGN KEY(location_id) REFERENCES locations (location_id)
);

CREATE TABLE IF NOT EXISTS user_vouchers (
	user_voucher_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	user_id UUID NOT NULL, 
	voucher_id UUID NOT NULL, 
	collected_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	used_at TIMESTAMP WITHOUT TIME ZONE, 
	status uservoucherstatusenum DEFAULT 'COLLECTED' NOT NULL, 
	PRIMARY KEY (user_voucher_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id), 
	FOREIGN KEY(voucher_id) REFERENCES vouchers (voucher_id)
);

CREATE INDEX IF NOT EXISTS ix_user_vouchers_user_id ON user_vouchers (user_id);

CREATE INDEX IF NOT EXISTS ix_user_vouchers_voucher_id ON user_vouchers (voucher_id);

CREATE TABLE IF NOT EXISTS itinerary_stops (
	stop_id SERIAL NOT NULL, 
	day_id INTEGER NOT NULL, 
	location_id UUID NOT NULL, 
	stop_order INTEGER NOT NULL, 
	arrival_time TIME WITHOUT TIME ZONE NOT NULL, 
	departure_time TIME WITHOUT TIME ZONE NOT NULL, 
	checkin_radius INTEGER DEFAULT 100 NOT NULL, 
	reward INTEGER DEFAULT 0 NOT NULL, 
	estimated_price NUMERIC(18, 2) DEFAULT 0 NOT NULL, 
	status stopstatus DEFAULT 'PENDING' NOT NULL, 
	PRIMARY KEY (stop_id), 
	FOREIGN KEY(day_id) REFERENCES itinerary_days (day_id), 
	FOREIGN KEY(location_id) REFERENCES locations (location_id)
);

CREATE INDEX IF NOT EXISTS ix_itinerary_stops_location_id ON itinerary_stops (location_id);

CREATE INDEX IF NOT EXISTS ix_itinerary_stops_day_id ON itinerary_stops (day_id);

CREATE TABLE IF NOT EXISTS task_submissions (
	submission_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	progress_id UUID NOT NULL, 
	submitted_image_url VARCHAR(500) NOT NULL, 
	submitted_latitude NUMERIC(10, 6) NOT NULL, 
	submitted_longitude NUMERIC(10, 6) NOT NULL, 
	distance_meters FLOAT NOT NULL, 
	confidence_score FLOAT NOT NULL, 
	status submissionstatusenum DEFAULT 'PENDING' NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (submission_id), 
	FOREIGN KEY(progress_id) REFERENCES user_task_progress (progress_id)
);

CREATE INDEX IF NOT EXISTS ix_task_submissions_progress_id ON task_submissions (progress_id);

CREATE TABLE IF NOT EXISTS post_likes (
	user_id UUID NOT NULL, 
	post_id UUID NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (user_id, post_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id), 
	FOREIGN KEY(post_id) REFERENCES social_posts (post_id)
);

CREATE TABLE IF NOT EXISTS post_comments (
	comment_id SERIAL NOT NULL, 
	user_id UUID NOT NULL, 
	post_id UUID NOT NULL, 
	content TEXT NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (comment_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id), 
	FOREIGN KEY(post_id) REFERENCES social_posts (post_id)
);

CREATE TABLE IF NOT EXISTS post_saves (
	save_id SERIAL NOT NULL, 
	user_id UUID NOT NULL, 
	post_id UUID NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (save_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id), 
	FOREIGN KEY(post_id) REFERENCES social_posts (post_id)
);

CREATE TABLE IF NOT EXISTS itinerary_routes (
	route_id SERIAL NOT NULL, 
	from_stop_id INTEGER NOT NULL, 
	to_stop_id INTEGER NOT NULL, 
	travel_time INTEGER NOT NULL, 
	distance NUMERIC(10, 2) NOT NULL, 
	polyline_data VARCHAR NOT NULL, 
	PRIMARY KEY (route_id), 
	FOREIGN KEY(from_stop_id) REFERENCES itinerary_stops (stop_id), 
	FOREIGN KEY(to_stop_id) REFERENCES itinerary_stops (stop_id)
);

CREATE TABLE IF NOT EXISTS checkin_progress (
	progress_id SERIAL NOT NULL, 
	user_id UUID NOT NULL, 
	stop_id INTEGER NOT NULL, 
	is_completed BOOLEAN DEFAULT FALSE NOT NULL, 
	checkin_time TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	latitude NUMERIC(10, 6) NOT NULL, 
	longitude NUMERIC(10, 6) NOT NULL, 
	PRIMARY KEY (progress_id), 
	CONSTRAINT uq_checkin UNIQUE (user_id, stop_id), 
	FOREIGN KEY(user_id) REFERENCES users (user_id), 
	FOREIGN KEY(stop_id) REFERENCES itinerary_stops (stop_id)
);

CREATE INDEX IF NOT EXISTS ix_checkin_progress_user_id ON checkin_progress (user_id);

CREATE INDEX IF NOT EXISTS ix_checkin_progress_stop_id ON checkin_progress (stop_id);

CREATE TABLE IF NOT EXISTS gps_tracking_logs (
	log_id SERIAL NOT NULL, 
	progress_id INTEGER NOT NULL, 
	latitude NUMERIC(10, 6) NOT NULL, 
	longitude NUMERIC(10, 6) NOT NULL, 
	tracking_time TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL, 
	PRIMARY KEY (log_id), 
	FOREIGN KEY(progress_id) REFERENCES checkin_progress (progress_id)
);

CREATE INDEX IF NOT EXISTS ix_gps_tracking_logs_progress_id ON gps_tracking_logs (progress_id);


-- ---------------------------------------------------------------------

-- PHẦN A2. BẢNG ĐÃ CÓ SẴN (vd backend đã tự tạo): bổ sung cột thiếu + DEFAULT

-- ---------------------------------------------------------------------

ALTER TABLE achievements ADD COLUMN IF NOT EXISTS title VARCHAR(100) NOT NULL;

ALTER TABLE achievements ADD COLUMN IF NOT EXISTS description VARCHAR(255) NOT NULL;

ALTER TABLE achievements ADD COLUMN IF NOT EXISTS points_reward INTEGER DEFAULT 50 NOT NULL;

ALTER TABLE achievements ADD COLUMN IF NOT EXISTS badge_icon VARCHAR(20) NOT NULL;

ALTER TABLE achievements ADD COLUMN IF NOT EXISTS condition_type VARCHAR(50) NOT NULL;

ALTER TABLE achievements ADD COLUMN IF NOT EXISTS condition_value INTEGER DEFAULT 1 NOT NULL;

ALTER TABLE achievements ALTER COLUMN points_reward SET DEFAULT 50;

ALTER TABLE achievements ALTER COLUMN condition_value SET DEFAULT 1;

ALTER TABLE categories ADD COLUMN IF NOT EXISTS category_name VARCHAR(50) NOT NULL;

ALTER TABLE cities ADD COLUMN IF NOT EXISTS city_name VARCHAR(255) NOT NULL;

ALTER TABLE cities ADD COLUMN IF NOT EXISTS region VARCHAR(100) NOT NULL;

ALTER TABLE cities ADD COLUMN IF NOT EXISTS country VARCHAR(100) DEFAULT 'VIETNAM' NOT NULL;

ALTER TABLE cities ADD COLUMN IF NOT EXISTS description VARCHAR(255);

ALTER TABLE cities ADD COLUMN IF NOT EXISTS image_url VARCHAR(500);

ALTER TABLE cities ADD COLUMN IF NOT EXISTS image_source_url TEXT;

ALTER TABLE cities ADD COLUMN IF NOT EXISTS image_author TEXT;

ALTER TABLE cities ADD COLUMN IF NOT EXISTS image_license VARCHAR(100);

ALTER TABLE cities ADD COLUMN IF NOT EXISTS latitude NUMERIC(10, 6) NOT NULL;

ALTER TABLE cities ADD COLUMN IF NOT EXISTS longitude NUMERIC(10, 6) NOT NULL;

ALTER TABLE cities ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE NOT NULL;

ALTER TABLE cities ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE cities ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE cities ALTER COLUMN country SET DEFAULT 'VIETNAM';

ALTER TABLE cities ALTER COLUMN is_active SET DEFAULT TRUE;

ALTER TABLE cities ALTER COLUMN created_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE cities ALTER COLUMN updated_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE discovery_prompts ADD COLUMN IF NOT EXISTS title VARCHAR(255) NOT NULL;

ALTER TABLE discovery_prompts ADD COLUMN IF NOT EXISTS description TEXT;

ALTER TABLE discovery_prompts ADD COLUMN IF NOT EXISTS difficulty VARCHAR(50);

ALTER TABLE discovery_prompts ADD COLUMN IF NOT EXISTS footprint_reward INTEGER DEFAULT 300 NOT NULL;

ALTER TABLE discovery_prompts ADD COLUMN IF NOT EXISTS target_count INTEGER DEFAULT 1 NOT NULL;

ALTER TABLE discovery_prompts ALTER COLUMN footprint_reward SET DEFAULT 300;

ALTER TABLE discovery_prompts ALTER COLUMN target_count SET DEFAULT 1;

ALTER TABLE hidden_chests ADD COLUMN IF NOT EXISTS title VARCHAR(100) NOT NULL;

ALTER TABLE hidden_chests ADD COLUMN IF NOT EXISTS description VARCHAR;

ALTER TABLE hidden_chests ADD COLUMN IF NOT EXISTS rarity rarityenum DEFAULT 'COMMON' NOT NULL;

ALTER TABLE hidden_chests ADD COLUMN IF NOT EXISTS min_exp INTEGER DEFAULT 10 NOT NULL;

ALTER TABLE hidden_chests ADD COLUMN IF NOT EXISTS max_exp INTEGER DEFAULT 50 NOT NULL;

ALTER TABLE hidden_chests ADD COLUMN IF NOT EXISTS min_coin INTEGER DEFAULT 5 NOT NULL;

ALTER TABLE hidden_chests ADD COLUMN IF NOT EXISTS max_coin INTEGER DEFAULT 25 NOT NULL;

ALTER TABLE hidden_chests ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE hidden_chests ALTER COLUMN chest_id SET DEFAULT gen_random_uuid();

ALTER TABLE hidden_chests ALTER COLUMN rarity SET DEFAULT 'COMMON';

ALTER TABLE hidden_chests ALTER COLUMN min_exp SET DEFAULT 10;

ALTER TABLE hidden_chests ALTER COLUMN max_exp SET DEFAULT 50;

ALTER TABLE hidden_chests ALTER COLUMN min_coin SET DEFAULT 5;

ALTER TABLE hidden_chests ALTER COLUMN max_coin SET DEFAULT 25;

ALTER TABLE hidden_chests ALTER COLUMN created_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE milestones ADD COLUMN IF NOT EXISTS milestone_name VARCHAR(255) NOT NULL;

ALTER TABLE milestones ADD COLUMN IF NOT EXISTS vibe_tag VARCHAR(255) NOT NULL;

ALTER TABLE milestones ADD COLUMN IF NOT EXISTS description TEXT;

ALTER TABLE milestones ADD COLUMN IF NOT EXISTS icon_url TEXT;

ALTER TABLE milestones ADD COLUMN IF NOT EXISTS requirement TEXT;

ALTER TABLE milestones ADD COLUMN IF NOT EXISTS credit_reward INTEGER DEFAULT 100 NOT NULL;

ALTER TABLE milestones ALTER COLUMN credit_reward SET DEFAULT 100;

ALTER TABLE privileges ADD COLUMN IF NOT EXISTS brand_name VARCHAR(255) NOT NULL;

ALTER TABLE privileges ADD COLUMN IF NOT EXISTS title VARCHAR(255) NOT NULL;

ALTER TABLE privileges ADD COLUMN IF NOT EXISTS description TEXT;

ALTER TABLE privileges ADD COLUMN IF NOT EXISTS credit_cost INTEGER DEFAULT 0 NOT NULL;

ALTER TABLE privileges ADD COLUMN IF NOT EXISTS image_url TEXT;

ALTER TABLE privileges ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE NOT NULL;

ALTER TABLE privileges ALTER COLUMN credit_cost SET DEFAULT 0;

ALTER TABLE privileges ALTER COLUMN is_active SET DEFAULT TRUE;

ALTER TABLE reference_master_data ADD COLUMN IF NOT EXISTS ref_type VARCHAR(50) NOT NULL;

ALTER TABLE reference_master_data ADD COLUMN IF NOT EXISTS ref_value VARCHAR(255) NOT NULL;

ALTER TABLE reference_master_data ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE NOT NULL;

ALTER TABLE reference_master_data ALTER COLUMN is_active SET DEFAULT TRUE;

ALTER TABLE social_quest_instances ADD COLUMN IF NOT EXISTS quest_id UUID NOT NULL;

ALTER TABLE social_quest_instances ADD COLUMN IF NOT EXISTS status socialqueststatus DEFAULT 'PENDING' NOT NULL;

ALTER TABLE social_quest_instances ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE social_quest_instances ADD COLUMN IF NOT EXISTS expired_at TIMESTAMP WITHOUT TIME ZONE NOT NULL;

ALTER TABLE social_quest_instances ALTER COLUMN instance_id SET DEFAULT gen_random_uuid();

ALTER TABLE social_quest_instances ALTER COLUMN status SET DEFAULT 'PENDING';

ALTER TABLE social_quest_instances ALTER COLUMN created_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE system_metrics ADD COLUMN IF NOT EXISTS cpu_usage FLOAT NOT NULL;

ALTER TABLE system_metrics ADD COLUMN IF NOT EXISTS ram_usage FLOAT NOT NULL;

ALTER TABLE system_metrics ADD COLUMN IF NOT EXISTS api_latency FLOAT NOT NULL;

ALTER TABLE system_metrics ADD COLUMN IF NOT EXISTS recorded_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE system_metrics ALTER COLUMN recorded_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE tags ADD COLUMN IF NOT EXISTS tag_name VARCHAR(50) NOT NULL;

ALTER TABLE users ADD COLUMN IF NOT EXISTS full_name VARCHAR(100) NOT NULL;

ALTER TABLE users ADD COLUMN IF NOT EXISTS passwordhash VARCHAR(255);

ALTER TABLE users ADD COLUMN IF NOT EXISTS email VARCHAR(255) NOT NULL;

ALTER TABLE users ADD COLUMN IF NOT EXISTS social_id VARCHAR(255);

ALTER TABLE users ADD COLUMN IF NOT EXISTS register_type registertype NOT NULL;

ALTER TABLE users ADD COLUMN IF NOT EXISTS role userrole DEFAULT 'USER' NOT NULL;

ALTER TABLE users ADD COLUMN IF NOT EXISTS status userstatus DEFAULT 'PENDING' NOT NULL;

ALTER TABLE users ADD COLUMN IF NOT EXISTS create_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE users ADD COLUMN IF NOT EXISTS update_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE users ALTER COLUMN user_id SET DEFAULT gen_random_uuid();

ALTER TABLE users ALTER COLUMN role SET DEFAULT 'USER';

ALTER TABLE users ALTER COLUMN status SET DEFAULT 'PENDING';

ALTER TABLE users ALTER COLUMN create_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE users ALTER COLUMN update_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE activity_log ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL;

ALTER TABLE activity_log ADD COLUMN IF NOT EXISTS action VARCHAR(100) NOT NULL;

ALTER TABLE activity_log ADD COLUMN IF NOT EXISTS status VARCHAR(50) NOT NULL;

ALTER TABLE activity_log ADD COLUMN IF NOT EXISTS ip_address VARCHAR(45);

ALTER TABLE activity_log ADD COLUMN IF NOT EXISTS user_agent VARCHAR(500);

ALTER TABLE activity_log ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE activity_log ALTER COLUMN log_id SET DEFAULT gen_random_uuid();

ALTER TABLE activity_log ALTER COLUMN created_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE category_visit_history ADD COLUMN IF NOT EXISTS visit_count INTEGER DEFAULT 0 NOT NULL;

ALTER TABLE category_visit_history ADD COLUMN IF NOT EXISTS last_visit TIMESTAMP WITHOUT TIME ZONE NOT NULL;

ALTER TABLE category_visit_history ALTER COLUMN visit_count SET DEFAULT 0;

ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS sender_id UUID NOT NULL;

ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS receiver_id UUID NOT NULL;

ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS content TEXT NOT NULL;

ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS message_type VARCHAR(20) DEFAULT 'TEXT' NOT NULL;

ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS is_read BOOLEAN DEFAULT FALSE NOT NULL;

ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE chat_messages ALTER COLUMN message_id SET DEFAULT gen_random_uuid();

ALTER TABLE chat_messages ALTER COLUMN message_type SET DEFAULT 'TEXT';

ALTER TABLE chat_messages ALTER COLUMN is_read SET DEFAULT FALSE;

ALTER TABLE chat_messages ALTER COLUMN created_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE enterprise_profiles ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL;

ALTER TABLE enterprise_profiles ADD COLUMN IF NOT EXISTS business_name VARCHAR(255) NOT NULL;

ALTER TABLE enterprise_profiles ADD COLUMN IF NOT EXISTS contact_person VARCHAR(255) NOT NULL;

ALTER TABLE enterprise_profiles ADD COLUMN IF NOT EXISTS contact_email VARCHAR(50) NOT NULL;

ALTER TABLE enterprise_profiles ADD COLUMN IF NOT EXISTS contact_phone VARCHAR(10) NOT NULL;

ALTER TABLE enterprise_profiles ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE enterprise_profiles ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE enterprise_profiles ADD COLUMN IF NOT EXISTS status enterprisestatus DEFAULT 'PENDING' NOT NULL;

ALTER TABLE enterprise_profiles ALTER COLUMN enterprise_id SET DEFAULT gen_random_uuid();

ALTER TABLE enterprise_profiles ALTER COLUMN created_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE enterprise_profiles ALTER COLUMN updated_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE enterprise_profiles ALTER COLUMN status SET DEFAULT 'PENDING';

ALTER TABLE export_histories ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL;

ALTER TABLE export_histories ADD COLUMN IF NOT EXISTS format exportformat NOT NULL;

ALTER TABLE export_histories ADD COLUMN IF NOT EXISTS file_url VARCHAR(500) NOT NULL;

ALTER TABLE export_histories ADD COLUMN IF NOT EXISTS status exportstatus DEFAULT 'PROCESSING' NOT NULL;

ALTER TABLE export_histories ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE export_histories ALTER COLUMN export_id SET DEFAULT gen_random_uuid();

ALTER TABLE export_histories ALTER COLUMN status SET DEFAULT 'PROCESSING';

ALTER TABLE export_histories ALTER COLUMN created_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE friendships ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL;

ALTER TABLE friendships ADD COLUMN IF NOT EXISTS friend_id UUID NOT NULL;

ALTER TABLE friendships ADD COLUMN IF NOT EXISTS status VARCHAR(50) NOT NULL;

ALTER TABLE friendships ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE friendships ALTER COLUMN friendship_id SET DEFAULT gen_random_uuid();

ALTER TABLE friendships ALTER COLUMN created_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE hidden_spawn_logs ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL;

ALTER TABLE hidden_spawn_logs ADD COLUMN IF NOT EXISTS action VARCHAR(100) NOT NULL;

ALTER TABLE hidden_spawn_logs ADD COLUMN IF NOT EXISTS target_id UUID NOT NULL;

ALTER TABLE hidden_spawn_logs ADD COLUMN IF NOT EXISTS latitude NUMERIC(10, 6) NOT NULL;

ALTER TABLE hidden_spawn_logs ADD COLUMN IF NOT EXISTS longitude NUMERIC(10, 6) NOT NULL;

ALTER TABLE hidden_spawn_logs ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE hidden_spawn_logs ALTER COLUMN log_id SET DEFAULT gen_random_uuid();

ALTER TABLE hidden_spawn_logs ALTER COLUMN created_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE hidden_task_cooldowns ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL;

ALTER TABLE hidden_task_cooldowns ADD COLUMN IF NOT EXISTS cooldown_until TIMESTAMP WITHOUT TIME ZONE NOT NULL;

ALTER TABLE hidden_task_cooldowns ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE hidden_task_cooldowns ALTER COLUMN cooldown_id SET DEFAULT gen_random_uuid();

ALTER TABLE hidden_task_cooldowns ALTER COLUMN created_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE locations ADD COLUMN IF NOT EXISTS location_name VARCHAR(255) NOT NULL;

ALTER TABLE locations ADD COLUMN IF NOT EXISTS address VARCHAR(500);

ALTER TABLE locations ADD COLUMN IF NOT EXISTS latitude NUMERIC(10, 6) NOT NULL;

ALTER TABLE locations ADD COLUMN IF NOT EXISTS longitude NUMERIC(10, 6) NOT NULL;

ALTER TABLE locations ADD COLUMN IF NOT EXISTS city_id INTEGER NOT NULL;

ALTER TABLE locations ADD COLUMN IF NOT EXISTS open_time TIME WITHOUT TIME ZONE NOT NULL;

ALTER TABLE locations ADD COLUMN IF NOT EXISTS close_time TIME WITHOUT TIME ZONE NOT NULL;

ALTER TABLE locations ADD COLUMN IF NOT EXISTS min_price NUMERIC(18, 2) NOT NULL;

ALTER TABLE locations ADD COLUMN IF NOT EXISTS max_price NUMERIC(18, 2) NOT NULL;

ALTER TABLE locations ADD COLUMN IF NOT EXISTS currency currencyenum DEFAULT 'VND' NOT NULL;

ALTER TABLE locations ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE NOT NULL;

ALTER TABLE locations ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITHOUT TIME ZONE;

ALTER TABLE locations ADD COLUMN IF NOT EXISTS create_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE locations ADD COLUMN IF NOT EXISTS update_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE locations ALTER COLUMN location_id SET DEFAULT gen_random_uuid();

ALTER TABLE locations ALTER COLUMN currency SET DEFAULT 'VND';

ALTER TABLE locations ALTER COLUMN is_active SET DEFAULT TRUE;

ALTER TABLE locations ALTER COLUMN create_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE locations ALTER COLUMN update_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE matching_requests ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL;

ALTER TABLE matching_requests ADD COLUMN IF NOT EXISTS city_id INTEGER NOT NULL;

ALTER TABLE matching_requests ADD COLUMN IF NOT EXISTS start_date DATE NOT NULL;

ALTER TABLE matching_requests ADD COLUMN IF NOT EXISTS end_date DATE NOT NULL;

ALTER TABLE matching_requests ADD COLUMN IF NOT EXISTS notes TEXT;

ALTER TABLE matching_requests ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'OPEN' NOT NULL;

ALTER TABLE matching_requests ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE matching_requests ALTER COLUMN request_id SET DEFAULT gen_random_uuid();

ALTER TABLE matching_requests ALTER COLUMN status SET DEFAULT 'OPEN';

ALTER TABLE matching_requests ALTER COLUMN created_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE planning_sessions ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL;

ALTER TABLE planning_sessions ADD COLUMN IF NOT EXISTS city_id INTEGER NOT NULL;

ALTER TABLE planning_sessions ADD COLUMN IF NOT EXISTS pax_adult INTEGER DEFAULT 1 NOT NULL;

ALTER TABLE planning_sessions ADD COLUMN IF NOT EXISTS pax_children INTEGER DEFAULT 0 NOT NULL;

ALTER TABLE planning_sessions ADD COLUMN IF NOT EXISTS budget NUMERIC(18, 2) NOT NULL;

ALTER TABLE planning_sessions ADD COLUMN IF NOT EXISTS currency currencyenum DEFAULT 'VND' NOT NULL;

ALTER TABLE planning_sessions ADD COLUMN IF NOT EXISTS start_day DATE NOT NULL;

ALTER TABLE planning_sessions ADD COLUMN IF NOT EXISTS end_day DATE NOT NULL;

ALTER TABLE planning_sessions ADD COLUMN IF NOT EXISTS status planningstatus DEFAULT 'PENDING' NOT NULL;

ALTER TABLE planning_sessions ADD COLUMN IF NOT EXISTS create_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE planning_sessions ALTER COLUMN session_id SET DEFAULT gen_random_uuid();

ALTER TABLE planning_sessions ALTER COLUMN pax_adult SET DEFAULT 1;

ALTER TABLE planning_sessions ALTER COLUMN pax_children SET DEFAULT 0;

ALTER TABLE planning_sessions ALTER COLUMN currency SET DEFAULT 'VND';

ALTER TABLE planning_sessions ALTER COLUMN status SET DEFAULT 'PENDING';

ALTER TABLE planning_sessions ALTER COLUMN create_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE player_hidden_tasks ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL;

ALTER TABLE player_hidden_tasks ADD COLUMN IF NOT EXISTS task_type VARCHAR(50) NOT NULL;

ALTER TABLE player_hidden_tasks ADD COLUMN IF NOT EXISTS target_id UUID NOT NULL;

ALTER TABLE player_hidden_tasks ADD COLUMN IF NOT EXISTS latitude NUMERIC(10, 6) NOT NULL;

ALTER TABLE player_hidden_tasks ADD COLUMN IF NOT EXISTS longitude NUMERIC(10, 6) NOT NULL;

ALTER TABLE player_hidden_tasks ADD COLUMN IF NOT EXISTS status spawnstatusenum DEFAULT 'ACTIVE' NOT NULL;

ALTER TABLE player_hidden_tasks ADD COLUMN IF NOT EXISTS rarity rarityenum DEFAULT 'COMMON' NOT NULL;

ALTER TABLE player_hidden_tasks ADD COLUMN IF NOT EXISTS expires_at TIMESTAMP WITHOUT TIME ZONE NOT NULL;

ALTER TABLE player_hidden_tasks ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE player_hidden_tasks ADD COLUMN IF NOT EXISTS completed_at TIMESTAMP WITHOUT TIME ZONE;

ALTER TABLE player_hidden_tasks ALTER COLUMN spawn_id SET DEFAULT gen_random_uuid();

ALTER TABLE player_hidden_tasks ALTER COLUMN status SET DEFAULT 'ACTIVE';

ALTER TABLE player_hidden_tasks ALTER COLUMN rarity SET DEFAULT 'COMMON';

ALTER TABLE player_hidden_tasks ALTER COLUMN created_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE preference_tag_weights ADD COLUMN IF NOT EXISTS weight FLOAT NOT NULL;

ALTER TABLE preference_tag_weights ADD COLUMN IF NOT EXISTS update_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE preference_tag_weights ALTER COLUMN update_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE social_quest_players ADD COLUMN IF NOT EXISTS instance_id UUID NOT NULL;

ALTER TABLE social_quest_players ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL;

ALTER TABLE social_quest_players ADD COLUMN IF NOT EXISTS is_completed BOOLEAN DEFAULT FALSE NOT NULL;

ALTER TABLE social_quest_players ADD COLUMN IF NOT EXISTS joined_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE social_quest_players ALTER COLUMN id SET DEFAULT gen_random_uuid();

ALTER TABLE social_quest_players ALTER COLUMN is_completed SET DEFAULT FALSE;

ALTER TABLE social_quest_players ALTER COLUMN joined_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE system_settings ADD COLUMN IF NOT EXISTS config_key VARCHAR(100) NOT NULL;

ALTER TABLE system_settings ADD COLUMN IF NOT EXISTS config_value VARCHAR NOT NULL;

ALTER TABLE system_settings ADD COLUMN IF NOT EXISTS updated_by UUID NOT NULL;

ALTER TABLE system_settings ADD COLUMN IF NOT EXISTS update_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE system_settings ALTER COLUMN update_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE user_achievement_progress ADD COLUMN IF NOT EXISTS current_progress INTEGER DEFAULT 0 NOT NULL;

ALTER TABLE user_achievement_progress ADD COLUMN IF NOT EXISTS is_unlocked BOOLEAN DEFAULT FALSE NOT NULL;

ALTER TABLE user_achievement_progress ADD COLUMN IF NOT EXISTS unlocked_at TIMESTAMP WITHOUT TIME ZONE;

ALTER TABLE user_achievement_progress ALTER COLUMN current_progress SET DEFAULT 0;

ALTER TABLE user_achievement_progress ALTER COLUMN is_unlocked SET DEFAULT FALSE;

ALTER TABLE user_daily_quests ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL;

ALTER TABLE user_daily_quests ADD COLUMN IF NOT EXISTS quest_type VARCHAR(50) NOT NULL;

ALTER TABLE user_daily_quests ADD COLUMN IF NOT EXISTS text VARCHAR(255) NOT NULL;

ALTER TABLE user_daily_quests ADD COLUMN IF NOT EXISTS reward_exp INTEGER DEFAULT 100 NOT NULL;

ALTER TABLE user_daily_quests ADD COLUMN IF NOT EXISTS reward_coin INTEGER DEFAULT 50 NOT NULL;

ALTER TABLE user_daily_quests ADD COLUMN IF NOT EXISTS is_completed BOOLEAN DEFAULT FALSE NOT NULL;

ALTER TABLE user_daily_quests ADD COLUMN IF NOT EXISTS assigned_date DATE NOT NULL;

ALTER TABLE user_daily_quests ALTER COLUMN id SET DEFAULT gen_random_uuid();

ALTER TABLE user_daily_quests ALTER COLUMN reward_exp SET DEFAULT 100;

ALTER TABLE user_daily_quests ALTER COLUMN reward_coin SET DEFAULT 50;

ALTER TABLE user_daily_quests ALTER COLUMN is_completed SET DEFAULT FALSE;

ALTER TABLE user_feedbacks ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL;

ALTER TABLE user_feedbacks ADD COLUMN IF NOT EXISTS feedback_type feedbacktype NOT NULL;

ALTER TABLE user_feedbacks ADD COLUMN IF NOT EXISTS content VARCHAR NOT NULL;

ALTER TABLE user_feedbacks ADD COLUMN IF NOT EXISTS status feedbackstatus DEFAULT 'PENDING' NOT NULL;

ALTER TABLE user_feedbacks ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE user_feedbacks ALTER COLUMN feedback_id SET DEFAULT gen_random_uuid();

ALTER TABLE user_feedbacks ALTER COLUMN status SET DEFAULT 'PENDING';

ALTER TABLE user_feedbacks ALTER COLUMN created_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE user_milestones ADD COLUMN IF NOT EXISTS unlocked_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE user_milestones ALTER COLUMN unlocked_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE user_privileges ADD COLUMN IF NOT EXISTS redeemed_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE user_privileges ADD COLUMN IF NOT EXISTS code VARCHAR(255) NOT NULL;

ALTER TABLE user_privileges ADD COLUMN IF NOT EXISTS is_used BOOLEAN DEFAULT FALSE NOT NULL;

ALTER TABLE user_privileges ALTER COLUMN redeemed_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE user_privileges ALTER COLUMN is_used SET DEFAULT FALSE;

ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL;

ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS full_name VARCHAR(255) NOT NULL;

ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS avatar_url VARCHAR;

ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS bio VARCHAR(500);

ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS date_of_birth DATE NOT NULL;

ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS gender genderenum NOT NULL;

ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS base_location VARCHAR(100);

ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS travel_style travelstyle;

ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS privacy_status privacystatus DEFAULT 'PUBLIC' NOT NULL;

ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS identity_doc_url VARCHAR;

ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS selfie_url VARCHAR;

ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS kyc_status kycstatus DEFAULT 'UNVERIFIED' NOT NULL;

ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS total_points INTEGER DEFAULT 0 NOT NULL;

ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS points_balance INTEGER DEFAULT 0 NOT NULL;

ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS last_attendance_date DATE;

ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS attendance_streak INTEGER DEFAULT 0 NOT NULL;

ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS last_daily_chest_date DATE;

ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE user_profiles ALTER COLUMN profile_id SET DEFAULT gen_random_uuid();

ALTER TABLE user_profiles ALTER COLUMN privacy_status SET DEFAULT 'PUBLIC';

ALTER TABLE user_profiles ALTER COLUMN kyc_status SET DEFAULT 'UNVERIFIED';

ALTER TABLE user_profiles ALTER COLUMN total_points SET DEFAULT 0;

ALTER TABLE user_profiles ALTER COLUMN points_balance SET DEFAULT 0;

ALTER TABLE user_profiles ALTER COLUMN attendance_streak SET DEFAULT 0;

ALTER TABLE user_profiles ALTER COLUMN updated_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE user_prompts ADD COLUMN IF NOT EXISTS current_progress INTEGER DEFAULT 0 NOT NULL;

ALTER TABLE user_prompts ADD COLUMN IF NOT EXISTS is_completed BOOLEAN DEFAULT FALSE NOT NULL;

ALTER TABLE user_prompts ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE user_prompts ALTER COLUMN current_progress SET DEFAULT 0;

ALTER TABLE user_prompts ALTER COLUMN is_completed SET DEFAULT FALSE;

ALTER TABLE user_prompts ALTER COLUMN updated_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE user_sessions ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL;

ALTER TABLE user_sessions ADD COLUMN IF NOT EXISTS device_id VARCHAR(255) NOT NULL;

ALTER TABLE user_sessions ADD COLUMN IF NOT EXISTS refresh_token_hash VARCHAR(512) NOT NULL;

ALTER TABLE user_sessions ADD COLUMN IF NOT EXISTS is_revoked BOOLEAN DEFAULT FALSE NOT NULL;

ALTER TABLE user_sessions ADD COLUMN IF NOT EXISTS expires_at TIMESTAMP WITHOUT TIME ZONE NOT NULL;

ALTER TABLE user_sessions ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE user_sessions ALTER COLUMN session_id SET DEFAULT gen_random_uuid();

ALTER TABLE user_sessions ALTER COLUMN is_revoked SET DEFAULT FALSE;

ALTER TABLE user_sessions ALTER COLUMN created_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE enterprise_events ADD COLUMN IF NOT EXISTS enterprise_id UUID NOT NULL;

ALTER TABLE enterprise_events ADD COLUMN IF NOT EXISTS title VARCHAR(255) NOT NULL;

ALTER TABLE enterprise_events ADD COLUMN IF NOT EXISTS description TEXT NOT NULL;

ALTER TABLE enterprise_events ADD COLUMN IF NOT EXISTS quest_type questtypeenum DEFAULT 'CHECKIN' NOT NULL;

ALTER TABLE enterprise_events ADD COLUMN IF NOT EXISTS latitude NUMERIC(10, 6) NOT NULL;

ALTER TABLE enterprise_events ADD COLUMN IF NOT EXISTS longitude NUMERIC(10, 6) NOT NULL;

ALTER TABLE enterprise_events ADD COLUMN IF NOT EXISTS radius_meters INTEGER DEFAULT 100 NOT NULL;

ALTER TABLE enterprise_events ADD COLUMN IF NOT EXISTS reward_exp INTEGER DEFAULT 100 NOT NULL;

ALTER TABLE enterprise_events ADD COLUMN IF NOT EXISTS reward_coin INTEGER DEFAULT 50 NOT NULL;

ALTER TABLE enterprise_events ADD COLUMN IF NOT EXISTS multiplier INTEGER DEFAULT 1 NOT NULL;

ALTER TABLE enterprise_events ADD COLUMN IF NOT EXISTS rarity rarityenum DEFAULT 'COMMON' NOT NULL;

ALTER TABLE enterprise_events ADD COLUMN IF NOT EXISTS start_time TIMESTAMP WITHOUT TIME ZONE NOT NULL;

ALTER TABLE enterprise_events ADD COLUMN IF NOT EXISTS end_time TIMESTAMP WITHOUT TIME ZONE NOT NULL;

ALTER TABLE enterprise_events ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE NOT NULL;

ALTER TABLE enterprise_events ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE enterprise_events ALTER COLUMN event_id SET DEFAULT gen_random_uuid();

ALTER TABLE enterprise_events ALTER COLUMN quest_type SET DEFAULT 'CHECKIN';

ALTER TABLE enterprise_events ALTER COLUMN radius_meters SET DEFAULT 100;

ALTER TABLE enterprise_events ALTER COLUMN reward_exp SET DEFAULT 100;

ALTER TABLE enterprise_events ALTER COLUMN reward_coin SET DEFAULT 50;

ALTER TABLE enterprise_events ALTER COLUMN multiplier SET DEFAULT 1;

ALTER TABLE enterprise_events ALTER COLUMN rarity SET DEFAULT 'COMMON';

ALTER TABLE enterprise_events ALTER COLUMN is_active SET DEFAULT TRUE;

ALTER TABLE enterprise_events ALTER COLUMN created_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE itineraries ADD COLUMN IF NOT EXISTS session_id UUID NOT NULL;

ALTER TABLE itineraries ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL;

ALTER TABLE itineraries ADD COLUMN IF NOT EXISTS name VARCHAR(255);

ALTER TABLE itineraries ADD COLUMN IF NOT EXISTS status itinerarystatus DEFAULT 'DRAFT' NOT NULL;

ALTER TABLE itineraries ADD COLUMN IF NOT EXISTS total_budget NUMERIC(18, 2) NOT NULL;

ALTER TABLE itineraries ADD COLUMN IF NOT EXISTS currency currencyenum DEFAULT 'VND' NOT NULL;

ALTER TABLE itineraries ADD COLUMN IF NOT EXISTS budget_category VARCHAR(20) DEFAULT 'MEDIUM' NOT NULL;

ALTER TABLE itineraries ADD COLUMN IF NOT EXISTS total_travel_time INTEGER NOT NULL;

ALTER TABLE itineraries ADD COLUMN IF NOT EXISTS total_distance NUMERIC(10, 2) NOT NULL;

ALTER TABLE itineraries ADD COLUMN IF NOT EXISTS score_earned INTEGER DEFAULT 0;

ALTER TABLE itineraries ADD COLUMN IF NOT EXISTS create_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE itineraries ADD COLUMN IF NOT EXISTS update_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE itineraries ALTER COLUMN itinerary_id SET DEFAULT gen_random_uuid();

ALTER TABLE itineraries ALTER COLUMN status SET DEFAULT 'DRAFT';

ALTER TABLE itineraries ALTER COLUMN currency SET DEFAULT 'VND';

ALTER TABLE itineraries ALTER COLUMN budget_category SET DEFAULT 'MEDIUM';

ALTER TABLE itineraries ALTER COLUMN score_earned SET DEFAULT 0;

ALTER TABLE itineraries ALTER COLUMN create_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE itineraries ALTER COLUMN update_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE local_ambassadors ADD COLUMN IF NOT EXISTS location_id UUID NOT NULL;

ALTER TABLE local_ambassadors ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL;

ALTER TABLE local_ambassadors ADD COLUMN IF NOT EXISTS month DATE NOT NULL;

ALTER TABLE local_ambassadors ADD COLUMN IF NOT EXISTS checkin_count INTEGER DEFAULT 0 NOT NULL;

ALTER TABLE local_ambassadors ALTER COLUMN checkin_count SET DEFAULT 0;

ALTER TABLE location_reviews ADD COLUMN IF NOT EXISTS location_id UUID NOT NULL;

ALTER TABLE location_reviews ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL;

ALTER TABLE location_reviews ADD COLUMN IF NOT EXISTS rating INTEGER NOT NULL;

ALTER TABLE location_reviews ADD COLUMN IF NOT EXISTS comment TEXT;

ALTER TABLE location_reviews ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE location_reviews ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE location_reviews ALTER COLUMN review_id SET DEFAULT gen_random_uuid();

ALTER TABLE location_reviews ALTER COLUMN created_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE location_reviews ALTER COLUMN updated_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE location_stats ADD COLUMN IF NOT EXISTS location_id UUID NOT NULL;

ALTER TABLE location_stats ADD COLUMN IF NOT EXISTS total_views INTEGER DEFAULT 0 NOT NULL;

ALTER TABLE location_stats ADD COLUMN IF NOT EXISTS total_checkins INTEGER DEFAULT 0 NOT NULL;

ALTER TABLE location_stats ADD COLUMN IF NOT EXISTS completion_rate FLOAT DEFAULT 0.0 NOT NULL;

ALTER TABLE location_stats ADD COLUMN IF NOT EXISTS recorded_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE location_stats ALTER COLUMN total_views SET DEFAULT 0;

ALTER TABLE location_stats ALTER COLUMN total_checkins SET DEFAULT 0;

ALTER TABLE location_stats ALTER COLUMN completion_rate SET DEFAULT 0.0;

ALTER TABLE location_stats ALTER COLUMN recorded_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE location_submissions ADD COLUMN IF NOT EXISTS location_id UUID;

ALTER TABLE location_submissions ADD COLUMN IF NOT EXISTS enterprise_id UUID NOT NULL;

ALTER TABLE location_submissions ADD COLUMN IF NOT EXISTS type VARCHAR(50) NOT NULL;

ALTER TABLE location_submissions ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'PENDING' NOT NULL;

ALTER TABLE location_submissions ADD COLUMN IF NOT EXISTS data_json TEXT NOT NULL;

ALTER TABLE location_submissions ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE location_submissions ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMP WITHOUT TIME ZONE;

ALTER TABLE location_submissions ADD COLUMN IF NOT EXISTS reviewed_by UUID;

ALTER TABLE location_submissions ADD COLUMN IF NOT EXISTS reject_reason VARCHAR(255);

ALTER TABLE location_submissions ALTER COLUMN submission_id SET DEFAULT gen_random_uuid();

ALTER TABLE location_submissions ALTER COLUMN status SET DEFAULT 'PENDING';

ALTER TABLE location_submissions ALTER COLUMN created_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE locations_image ADD COLUMN IF NOT EXISTS location_id UUID NOT NULL;

ALTER TABLE locations_image ADD COLUMN IF NOT EXISTS url VARCHAR(500) NOT NULL;

ALTER TABLE locations_image ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 1 NOT NULL;

ALTER TABLE locations_image ADD COLUMN IF NOT EXISTS update_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE locations_image ADD COLUMN IF NOT EXISTS source_url TEXT;

ALTER TABLE locations_image ADD COLUMN IF NOT EXISTS author TEXT;

ALTER TABLE locations_image ADD COLUMN IF NOT EXISTS license VARCHAR(100);

ALTER TABLE locations_image ADD COLUMN IF NOT EXISTS license_url TEXT;

ALTER TABLE locations_image ALTER COLUMN display_order SET DEFAULT 1;

ALTER TABLE locations_image ALTER COLUMN update_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE photo_tasks ADD COLUMN IF NOT EXISTS location_id UUID NOT NULL;

ALTER TABLE photo_tasks ADD COLUMN IF NOT EXISTS title VARCHAR(255) NOT NULL;

ALTER TABLE photo_tasks ADD COLUMN IF NOT EXISTS description VARCHAR;

ALTER TABLE photo_tasks ADD COLUMN IF NOT EXISTS task_type tasktypeenum DEFAULT 'PHOTO' NOT NULL;

ALTER TABLE photo_tasks ADD COLUMN IF NOT EXISTS reference_image_url VARCHAR(500);

ALTER TABLE photo_tasks ADD COLUMN IF NOT EXISTS reward_exp INTEGER DEFAULT 100 NOT NULL;

ALTER TABLE photo_tasks ADD COLUMN IF NOT EXISTS radius_meters INTEGER DEFAULT 50 NOT NULL;

ALTER TABLE photo_tasks ADD COLUMN IF NOT EXISTS difficulty taskdifficultyenum DEFAULT 'EASY' NOT NULL;

ALTER TABLE photo_tasks ADD COLUMN IF NOT EXISTS latitude NUMERIC(10, 6) NOT NULL;

ALTER TABLE photo_tasks ADD COLUMN IF NOT EXISTS longitude NUMERIC(10, 6) NOT NULL;

ALTER TABLE photo_tasks ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE NOT NULL;

ALTER TABLE photo_tasks ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE photo_tasks ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE photo_tasks ALTER COLUMN task_id SET DEFAULT gen_random_uuid();

ALTER TABLE photo_tasks ALTER COLUMN task_type SET DEFAULT 'PHOTO';

ALTER TABLE photo_tasks ALTER COLUMN reward_exp SET DEFAULT 100;

ALTER TABLE photo_tasks ALTER COLUMN radius_meters SET DEFAULT 50;

ALTER TABLE photo_tasks ALTER COLUMN difficulty SET DEFAULT 'EASY';

ALTER TABLE photo_tasks ALTER COLUMN is_active SET DEFAULT TRUE;

ALTER TABLE photo_tasks ALTER COLUMN created_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE photo_tasks ALTER COLUMN updated_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE qa_tasks ADD COLUMN IF NOT EXISTS location_id UUID NOT NULL;

ALTER TABLE qa_tasks ADD COLUMN IF NOT EXISTS question TEXT NOT NULL;

ALTER TABLE qa_tasks ADD COLUMN IF NOT EXISTS option_a TEXT NOT NULL;

ALTER TABLE qa_tasks ADD COLUMN IF NOT EXISTS option_b TEXT NOT NULL;

ALTER TABLE qa_tasks ADD COLUMN IF NOT EXISTS option_c TEXT NOT NULL;

ALTER TABLE qa_tasks ADD COLUMN IF NOT EXISTS option_d TEXT NOT NULL;

ALTER TABLE qa_tasks ADD COLUMN IF NOT EXISTS correct_answer VARCHAR(5) NOT NULL;

ALTER TABLE qa_tasks ADD COLUMN IF NOT EXISTS question_type VARCHAR(50) DEFAULT 'multiple_choice' NOT NULL;

ALTER TABLE qa_tasks ADD COLUMN IF NOT EXISTS difficulty VARCHAR(20) DEFAULT 'easy' NOT NULL;

ALTER TABLE qa_tasks ADD COLUMN IF NOT EXISTS reward_exp INTEGER DEFAULT 10 NOT NULL;

ALTER TABLE qa_tasks ADD COLUMN IF NOT EXISTS reward_coin INTEGER DEFAULT 5 NOT NULL;

ALTER TABLE qa_tasks ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE qa_tasks ALTER COLUMN task_id SET DEFAULT gen_random_uuid();

ALTER TABLE qa_tasks ALTER COLUMN question_type SET DEFAULT 'multiple_choice';

ALTER TABLE qa_tasks ALTER COLUMN difficulty SET DEFAULT 'easy';

ALTER TABLE qa_tasks ALTER COLUMN reward_exp SET DEFAULT 10;

ALTER TABLE qa_tasks ALTER COLUMN reward_coin SET DEFAULT 5;

ALTER TABLE qa_tasks ALTER COLUMN created_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE qr_tasks ADD COLUMN IF NOT EXISTS location_id UUID NOT NULL;

ALTER TABLE qr_tasks ADD COLUMN IF NOT EXISTS qr_token VARCHAR(255) NOT NULL;

ALTER TABLE qr_tasks ADD COLUMN IF NOT EXISTS reward_exp INTEGER DEFAULT 15 NOT NULL;

ALTER TABLE qr_tasks ADD COLUMN IF NOT EXISTS reward_coin INTEGER DEFAULT 10 NOT NULL;

ALTER TABLE qr_tasks ADD COLUMN IF NOT EXISTS is_one_time BOOLEAN DEFAULT FALSE NOT NULL;

ALTER TABLE qr_tasks ADD COLUMN IF NOT EXISTS is_used BOOLEAN DEFAULT FALSE NOT NULL;

ALTER TABLE qr_tasks ADD COLUMN IF NOT EXISTS assigned_user_id UUID;

ALTER TABLE qr_tasks ADD COLUMN IF NOT EXISTS expired_at TIMESTAMP WITHOUT TIME ZONE NOT NULL;

ALTER TABLE qr_tasks ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE qr_tasks ALTER COLUMN qr_task_id SET DEFAULT gen_random_uuid();

ALTER TABLE qr_tasks ALTER COLUMN reward_exp SET DEFAULT 15;

ALTER TABLE qr_tasks ALTER COLUMN reward_coin SET DEFAULT 10;

ALTER TABLE qr_tasks ALTER COLUMN is_one_time SET DEFAULT FALSE;

ALTER TABLE qr_tasks ALTER COLUMN is_used SET DEFAULT FALSE;

ALTER TABLE qr_tasks ALTER COLUMN created_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE request_history_logs ADD COLUMN IF NOT EXISTS session_id UUID NOT NULL;

ALTER TABLE request_history_logs ADD COLUMN IF NOT EXISTS action_type requestactiontype NOT NULL;

ALTER TABLE request_history_logs ADD COLUMN IF NOT EXISTS state_before VARCHAR;

ALTER TABLE request_history_logs ADD COLUMN IF NOT EXISTS create_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE request_history_logs ALTER COLUMN log_id SET DEFAULT gen_random_uuid();

ALTER TABLE request_history_logs ALTER COLUMN create_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE user_location_favorites ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE user_location_favorites ALTER COLUMN created_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE user_task_history ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL;

ALTER TABLE user_task_history ADD COLUMN IF NOT EXISTS location_id UUID NOT NULL;

ALTER TABLE user_task_history ADD COLUMN IF NOT EXISTS task_type VARCHAR(20) NOT NULL;

ALTER TABLE user_task_history ADD COLUMN IF NOT EXISTS task_id UUID NOT NULL;

ALTER TABLE user_task_history ADD COLUMN IF NOT EXISTS earned_exp INTEGER DEFAULT 0 NOT NULL;

ALTER TABLE user_task_history ADD COLUMN IF NOT EXISTS earned_coin INTEGER DEFAULT 0 NOT NULL;

ALTER TABLE user_task_history ADD COLUMN IF NOT EXISTS completed_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE user_task_history ALTER COLUMN history_id SET DEFAULT gen_random_uuid();

ALTER TABLE user_task_history ALTER COLUMN earned_exp SET DEFAULT 0;

ALTER TABLE user_task_history ALTER COLUMN earned_coin SET DEFAULT 0;

ALTER TABLE user_task_history ALTER COLUMN completed_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE verification_logs ADD COLUMN IF NOT EXISTS enterprise_id UUID NOT NULL;

ALTER TABLE verification_logs ADD COLUMN IF NOT EXISTS admin_id UUID NOT NULL;

ALTER TABLE verification_logs ADD COLUMN IF NOT EXISTS action verificationaction NOT NULL;

ALTER TABLE verification_logs ADD COLUMN IF NOT EXISTS reason VARCHAR(255);

ALTER TABLE verification_logs ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE verification_logs ALTER COLUMN created_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS business_id UUID;

ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS voucher_type vouchertypeenum NOT NULL;

ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS code VARCHAR(50) NOT NULL;

ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS title VARCHAR(255) NOT NULL;

ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS description TEXT;

ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS image_url TEXT;

ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS brand_name VARCHAR(255);

ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS discount_type discounttypeenum NOT NULL;

ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS discount_value NUMERIC(18, 2) NOT NULL;

ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS start_date DATE NOT NULL;

ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS end_date DATE NOT NULL;

ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS quantity INTEGER NOT NULL;

ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS remaining_quantity INTEGER NOT NULL;

ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS max_per_user INTEGER DEFAULT 1 NOT NULL;

ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS point_cost INTEGER DEFAULT 0 NOT NULL;

ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS status voucherstatusenum DEFAULT 'ACTIVE' NOT NULL;

ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE vouchers ALTER COLUMN voucher_id SET DEFAULT gen_random_uuid();

ALTER TABLE vouchers ALTER COLUMN max_per_user SET DEFAULT 1;

ALTER TABLE vouchers ALTER COLUMN point_cost SET DEFAULT 0;

ALTER TABLE vouchers ALTER COLUMN status SET DEFAULT 'ACTIVE';

ALTER TABLE vouchers ALTER COLUMN created_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE deviation_logs ADD COLUMN IF NOT EXISTS itinerary_id UUID NOT NULL;

ALTER TABLE deviation_logs ADD COLUMN IF NOT EXISTS latitude NUMERIC(10, 6) NOT NULL;

ALTER TABLE deviation_logs ADD COLUMN IF NOT EXISTS longitude NUMERIC(10, 6) NOT NULL;

ALTER TABLE deviation_logs ADD COLUMN IF NOT EXISTS alert_time TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE deviation_logs ALTER COLUMN alert_time SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE enterprise_event_qr ADD COLUMN IF NOT EXISTS event_id UUID NOT NULL;

ALTER TABLE enterprise_event_qr ADD COLUMN IF NOT EXISTS qr_token VARCHAR(255) NOT NULL;

ALTER TABLE enterprise_event_qr ADD COLUMN IF NOT EXISTS max_scans INTEGER DEFAULT 100 NOT NULL;

ALTER TABLE enterprise_event_qr ADD COLUMN IF NOT EXISTS scanned_count INTEGER DEFAULT 0 NOT NULL;

ALTER TABLE enterprise_event_qr ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE enterprise_event_qr ALTER COLUMN qr_id SET DEFAULT gen_random_uuid();

ALTER TABLE enterprise_event_qr ALTER COLUMN max_scans SET DEFAULT 100;

ALTER TABLE enterprise_event_qr ALTER COLUMN scanned_count SET DEFAULT 0;

ALTER TABLE enterprise_event_qr ALTER COLUMN created_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE enterprise_event_steps ADD COLUMN IF NOT EXISTS event_id UUID NOT NULL;

ALTER TABLE enterprise_event_steps ADD COLUMN IF NOT EXISTS step_type VARCHAR(20) NOT NULL;

ALTER TABLE enterprise_event_steps ADD COLUMN IF NOT EXISTS title VARCHAR(255);

ALTER TABLE enterprise_event_steps ADD COLUMN IF NOT EXISTS prompt TEXT;

ALTER TABLE enterprise_event_steps ADD COLUMN IF NOT EXISTS option_a TEXT;

ALTER TABLE enterprise_event_steps ADD COLUMN IF NOT EXISTS option_b TEXT;

ALTER TABLE enterprise_event_steps ADD COLUMN IF NOT EXISTS option_c TEXT;

ALTER TABLE enterprise_event_steps ADD COLUMN IF NOT EXISTS option_d TEXT;

ALTER TABLE enterprise_event_steps ADD COLUMN IF NOT EXISTS correct_answer VARCHAR(5);

ALTER TABLE enterprise_event_steps ADD COLUMN IF NOT EXISTS sort_order INTEGER DEFAULT 1 NOT NULL;

ALTER TABLE enterprise_event_steps ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE enterprise_event_steps ALTER COLUMN step_id SET DEFAULT gen_random_uuid();

ALTER TABLE enterprise_event_steps ALTER COLUMN sort_order SET DEFAULT 1;

ALTER TABLE enterprise_event_steps ALTER COLUMN created_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE hidden_event_participants ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL;

ALTER TABLE hidden_event_participants ADD COLUMN IF NOT EXISTS event_id UUID NOT NULL;

ALTER TABLE hidden_event_participants ADD COLUMN IF NOT EXISTS earned_exp INTEGER NOT NULL;

ALTER TABLE hidden_event_participants ADD COLUMN IF NOT EXISTS earned_coin INTEGER NOT NULL;

ALTER TABLE hidden_event_participants ADD COLUMN IF NOT EXISTS feedback_image_url VARCHAR;

ALTER TABLE hidden_event_participants ADD COLUMN IF NOT EXISTS completed_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE hidden_event_participants ALTER COLUMN participation_id SET DEFAULT gen_random_uuid();

ALTER TABLE hidden_event_participants ALTER COLUMN completed_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE itinerary_days ADD COLUMN IF NOT EXISTS itinerary_id UUID NOT NULL;

ALTER TABLE itinerary_days ADD COLUMN IF NOT EXISTS day_order INTEGER NOT NULL;

ALTER TABLE itinerary_days ADD COLUMN IF NOT EXISTS travel_date DATE NOT NULL;

ALTER TABLE itinerary_days ADD COLUMN IF NOT EXISTS estimated_budget NUMERIC(18, 2) NOT NULL;

ALTER TABLE itinerary_days ADD COLUMN IF NOT EXISTS currency currencyenum DEFAULT 'VND' NOT NULL;

ALTER TABLE itinerary_days ADD COLUMN IF NOT EXISTS total_time INTEGER NOT NULL;

ALTER TABLE itinerary_days ALTER COLUMN currency SET DEFAULT 'VND';

ALTER TABLE itinerary_exp ADD COLUMN IF NOT EXISTS total_exp INTEGER DEFAULT 0 NOT NULL;

ALTER TABLE itinerary_exp ADD COLUMN IF NOT EXISTS current_level INTEGER DEFAULT 1 NOT NULL;

ALTER TABLE itinerary_exp ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE itinerary_exp ALTER COLUMN total_exp SET DEFAULT 0;

ALTER TABLE itinerary_exp ALTER COLUMN current_level SET DEFAULT 1;

ALTER TABLE itinerary_exp ALTER COLUMN updated_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE location_verification_logs ADD COLUMN IF NOT EXISTS submission_id UUID;

ALTER TABLE location_verification_logs ADD COLUMN IF NOT EXISTS location_id UUID;

ALTER TABLE location_verification_logs ADD COLUMN IF NOT EXISTS admin_id UUID;

ALTER TABLE location_verification_logs ADD COLUMN IF NOT EXISTS action VARCHAR(50) NOT NULL;

ALTER TABLE location_verification_logs ADD COLUMN IF NOT EXISTS reason VARCHAR(255);

ALTER TABLE location_verification_logs ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE location_verification_logs ALTER COLUMN created_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE social_posts ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL;

ALTER TABLE social_posts ADD COLUMN IF NOT EXISTS itinerary_id UUID;

ALTER TABLE social_posts ADD COLUMN IF NOT EXISTS caption TEXT;

ALTER TABLE social_posts ADD COLUMN IF NOT EXISTS image_url TEXT NOT NULL;

ALTER TABLE social_posts ADD COLUMN IF NOT EXISTS location_name VARCHAR(255);

ALTER TABLE social_posts ADD COLUMN IF NOT EXISTS likes_count INTEGER DEFAULT 0 NOT NULL;

ALTER TABLE social_posts ADD COLUMN IF NOT EXISTS comments_count INTEGER DEFAULT 0 NOT NULL;

ALTER TABLE social_posts ADD COLUMN IF NOT EXISTS privacy_status VARCHAR(20) DEFAULT 'PUBLIC' NOT NULL;

ALTER TABLE social_posts ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE social_posts ALTER COLUMN post_id SET DEFAULT gen_random_uuid();

ALTER TABLE social_posts ALTER COLUMN likes_count SET DEFAULT 0;

ALTER TABLE social_posts ALTER COLUMN comments_count SET DEFAULT 0;

ALTER TABLE social_posts ALTER COLUMN privacy_status SET DEFAULT 'PUBLIC';

ALTER TABLE social_posts ALTER COLUMN created_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE user_task_progress ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL;

ALTER TABLE user_task_progress ADD COLUMN IF NOT EXISTS task_id UUID NOT NULL;

ALTER TABLE user_task_progress ADD COLUMN IF NOT EXISTS itinerary_id UUID NOT NULL;

ALTER TABLE user_task_progress ADD COLUMN IF NOT EXISTS location_id UUID NOT NULL;

ALTER TABLE user_task_progress ADD COLUMN IF NOT EXISTS status progressstatusenum DEFAULT 'IN_PROGRESS' NOT NULL;

ALTER TABLE user_task_progress ADD COLUMN IF NOT EXISTS started_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE user_task_progress ADD COLUMN IF NOT EXISTS completed_at TIMESTAMP WITHOUT TIME ZONE;

ALTER TABLE user_task_progress ALTER COLUMN progress_id SET DEFAULT gen_random_uuid();

ALTER TABLE user_task_progress ALTER COLUMN status SET DEFAULT 'IN_PROGRESS';

ALTER TABLE user_task_progress ALTER COLUMN started_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE user_vouchers ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL;

ALTER TABLE user_vouchers ADD COLUMN IF NOT EXISTS voucher_id UUID NOT NULL;

ALTER TABLE user_vouchers ADD COLUMN IF NOT EXISTS collected_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE user_vouchers ADD COLUMN IF NOT EXISTS used_at TIMESTAMP WITHOUT TIME ZONE;

ALTER TABLE user_vouchers ADD COLUMN IF NOT EXISTS status uservoucherstatusenum DEFAULT 'COLLECTED' NOT NULL;

ALTER TABLE user_vouchers ALTER COLUMN user_voucher_id SET DEFAULT gen_random_uuid();

ALTER TABLE user_vouchers ALTER COLUMN collected_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE user_vouchers ALTER COLUMN status SET DEFAULT 'COLLECTED';

ALTER TABLE itinerary_stops ADD COLUMN IF NOT EXISTS day_id INTEGER NOT NULL;

ALTER TABLE itinerary_stops ADD COLUMN IF NOT EXISTS location_id UUID NOT NULL;

ALTER TABLE itinerary_stops ADD COLUMN IF NOT EXISTS stop_order INTEGER NOT NULL;

ALTER TABLE itinerary_stops ADD COLUMN IF NOT EXISTS arrival_time TIME WITHOUT TIME ZONE NOT NULL;

ALTER TABLE itinerary_stops ADD COLUMN IF NOT EXISTS departure_time TIME WITHOUT TIME ZONE NOT NULL;

ALTER TABLE itinerary_stops ADD COLUMN IF NOT EXISTS checkin_radius INTEGER DEFAULT 100 NOT NULL;

ALTER TABLE itinerary_stops ADD COLUMN IF NOT EXISTS reward INTEGER DEFAULT 0 NOT NULL;

ALTER TABLE itinerary_stops ADD COLUMN IF NOT EXISTS estimated_price NUMERIC(18, 2) DEFAULT 0 NOT NULL;

ALTER TABLE itinerary_stops ADD COLUMN IF NOT EXISTS status stopstatus DEFAULT 'PENDING' NOT NULL;

ALTER TABLE itinerary_stops ALTER COLUMN checkin_radius SET DEFAULT 100;

ALTER TABLE itinerary_stops ALTER COLUMN reward SET DEFAULT 0;

ALTER TABLE itinerary_stops ALTER COLUMN estimated_price SET DEFAULT 0;

ALTER TABLE itinerary_stops ALTER COLUMN status SET DEFAULT 'PENDING';

ALTER TABLE post_comments ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL;

ALTER TABLE post_comments ADD COLUMN IF NOT EXISTS post_id UUID NOT NULL;

ALTER TABLE post_comments ADD COLUMN IF NOT EXISTS content TEXT NOT NULL;

ALTER TABLE post_comments ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE post_comments ALTER COLUMN created_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE post_likes ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE post_likes ALTER COLUMN created_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE post_saves ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL;

ALTER TABLE post_saves ADD COLUMN IF NOT EXISTS post_id UUID NOT NULL;

ALTER TABLE post_saves ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE post_saves ALTER COLUMN created_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE task_submissions ADD COLUMN IF NOT EXISTS progress_id UUID NOT NULL;

ALTER TABLE task_submissions ADD COLUMN IF NOT EXISTS submitted_image_url VARCHAR(500) NOT NULL;

ALTER TABLE task_submissions ADD COLUMN IF NOT EXISTS submitted_latitude NUMERIC(10, 6) NOT NULL;

ALTER TABLE task_submissions ADD COLUMN IF NOT EXISTS submitted_longitude NUMERIC(10, 6) NOT NULL;

ALTER TABLE task_submissions ADD COLUMN IF NOT EXISTS distance_meters FLOAT NOT NULL;

ALTER TABLE task_submissions ADD COLUMN IF NOT EXISTS confidence_score FLOAT NOT NULL;

ALTER TABLE task_submissions ADD COLUMN IF NOT EXISTS status submissionstatusenum DEFAULT 'PENDING' NOT NULL;

ALTER TABLE task_submissions ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE task_submissions ALTER COLUMN submission_id SET DEFAULT gen_random_uuid();

ALTER TABLE task_submissions ALTER COLUMN status SET DEFAULT 'PENDING';

ALTER TABLE task_submissions ALTER COLUMN created_at SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE checkin_progress ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL;

ALTER TABLE checkin_progress ADD COLUMN IF NOT EXISTS stop_id INTEGER NOT NULL;

ALTER TABLE checkin_progress ADD COLUMN IF NOT EXISTS is_completed BOOLEAN DEFAULT FALSE NOT NULL;

ALTER TABLE checkin_progress ADD COLUMN IF NOT EXISTS checkin_time TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE checkin_progress ADD COLUMN IF NOT EXISTS latitude NUMERIC(10, 6) NOT NULL;

ALTER TABLE checkin_progress ADD COLUMN IF NOT EXISTS longitude NUMERIC(10, 6) NOT NULL;

ALTER TABLE checkin_progress ALTER COLUMN is_completed SET DEFAULT FALSE;

ALTER TABLE checkin_progress ALTER COLUMN checkin_time SET DEFAULT (now() AT TIME ZONE 'utc');

ALTER TABLE itinerary_routes ADD COLUMN IF NOT EXISTS from_stop_id INTEGER NOT NULL;

ALTER TABLE itinerary_routes ADD COLUMN IF NOT EXISTS to_stop_id INTEGER NOT NULL;

ALTER TABLE itinerary_routes ADD COLUMN IF NOT EXISTS travel_time INTEGER NOT NULL;

ALTER TABLE itinerary_routes ADD COLUMN IF NOT EXISTS distance NUMERIC(10, 2) NOT NULL;

ALTER TABLE itinerary_routes ADD COLUMN IF NOT EXISTS polyline_data VARCHAR NOT NULL;

ALTER TABLE gps_tracking_logs ADD COLUMN IF NOT EXISTS progress_id INTEGER NOT NULL;

ALTER TABLE gps_tracking_logs ADD COLUMN IF NOT EXISTS latitude NUMERIC(10, 6) NOT NULL;

ALTER TABLE gps_tracking_logs ADD COLUMN IF NOT EXISTS longitude NUMERIC(10, 6) NOT NULL;

ALTER TABLE gps_tracking_logs ADD COLUMN IF NOT EXISTS tracking_time TIMESTAMP WITHOUT TIME ZONE DEFAULT (now() AT TIME ZONE 'utc') NOT NULL;

ALTER TABLE gps_tracking_logs ALTER COLUMN tracking_time SET DEFAULT (now() AT TIME ZONE 'utc');


-- ---------------------------------------------------------------------

-- PHẦN B. CỘT CŨ TỪ schema.sql MÀ SQL THÔ TRONG BACKEND VẪN DÙNG

-- ---------------------------------------------------------------------

ALTER TABLE achievements ADD COLUMN IF NOT EXISTS NAME VARCHAR(255) NULL;

ALTER TABLE achievements ADD COLUMN IF NOT EXISTS ICON_URL VARCHAR(500) NULL;

ALTER TABLE achievements ADD COLUMN IF NOT EXISTS REWARD_EXP INT NOT NULL DEFAULT 0 CHECK (REWARD_EXP >= 0);

ALTER TABLE achievements ADD COLUMN IF NOT EXISTS REWARD_COIN INT NOT NULL DEFAULT 0 CHECK (REWARD_COIN >= 0);

ALTER TABLE achievements ADD COLUMN IF NOT EXISTS RARITY VARCHAR(50) NOT NULL DEFAULT 'COMMON' CHECK (RARITY IN ('COMMON', 'RARE', 'EPIC', 'LEGENDARY', 'EXCLUSIVE'));

ALTER TABLE achievements ADD COLUMN IF NOT EXISTS IS_ACTIVE BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE achievements ADD COLUMN IF NOT EXISTS CREATED_AT TIMESTAMPTZ NOT NULL DEFAULT NOW();

ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS TOTAL_EXP INT NOT NULL DEFAULT 0 CHECK (TOTAL_EXP >= 0);

ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS COIN_BALANCE INT NOT NULL DEFAULT 0 CHECK (COIN_BALANCE >= 0);

ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS CURRENT_LEVEL INT NOT NULL DEFAULT 1;

ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS CURRENT_TITLE VARCHAR(100) NULL;

ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS GAMIFICATION_ENABLED BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS IS_NEWBIE_GIFT_CLAIMED BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS MAP_AVATAR_URL TEXT NULL;

ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS EQUIPPED_MAP_AVATAR_ID INT NULL;

ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS TOTAL_COINS_EARNED INT NOT NULL DEFAULT 0 CHECK (TOTAL_COINS_EARNED >= 0);

ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS TOTAL_DISTANCE NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (TOTAL_DISTANCE >= 0);

ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS TOTAL_ACHIEVEMENTS INT NOT NULL DEFAULT 0 CHECK (TOTAL_ACHIEVEMENTS >= 0);

ALTER TABLE locations ADD COLUMN IF NOT EXISTS BASE_REWARD_EXP INT NOT NULL DEFAULT 10 CHECK (BASE_REWARD_EXP >= 0);

ALTER TABLE locations ADD COLUMN IF NOT EXISTS BASE_REWARD_COIN INT NOT NULL DEFAULT 10 CHECK (BASE_REWARD_COIN >= 0);

ALTER TABLE itinerary_stops ADD COLUMN IF NOT EXISTS REWARD_EXP INT NOT NULL DEFAULT 0 CHECK (REWARD_EXP >= 0);

ALTER TABLE itinerary_stops ADD COLUMN IF NOT EXISTS REWARD_COIN INT NOT NULL DEFAULT 0 CHECK (REWARD_COIN >= 0);

ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS CAMPAIGN_ID UUID NULL;

ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS NAME VARCHAR(255) NULL;

ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS DISCOUNT_AMOUNT NUMERIC(18,2) NULL CHECK (DISCOUNT_AMOUNT >= 0);

ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS TOTAL_QUANTITY INT NULL CHECK (TOTAL_QUANTITY > 0);

ALTER TABLE user_vouchers ADD COLUMN IF NOT EXISTS CLAIMED_AT TIMESTAMPTZ NOT NULL DEFAULT NOW();


-- ---------------------------------------------------------------------

-- PHẦN C. BẢNG CŨ CHỈ CÓ TRONG schema.sql (crud_gamification.py dùng)

-- ---------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS virtual_items (
    ITEM_ID         SERIAL          PRIMARY KEY,
    NAME            VARCHAR(255)    NOT NULL,
    DESCRIPTION     TEXT            NULL,
    ITEM_TYPE       VARCHAR(50)     NOT NULL CHECK (ITEM_TYPE IN ('MAP_AVATAR', 'VOUCHER', 'QUEST_KEY', 'TREASURE_CHEST')),
    ICON_URL        VARCHAR(500)    NULL,
    CREATED_AT      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_inventory (
    USER_ID         UUID            NOT NULL REFERENCES USERS(USER_ID),
    ITEM_ID         INT             NOT NULL REFERENCES VIRTUAL_ITEMS(ITEM_ID),
    QUANTITY        INT             NOT NULL DEFAULT 0 CHECK (QUANTITY >= 0),
    UPDATED_AT      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    PRIMARY KEY (USER_ID, ITEM_ID)
);

CREATE TABLE IF NOT EXISTS map_treasures (
    SPAWN_ID        UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    LOCATION_ID     UUID            NULL REFERENCES LOCATIONS(LOCATION_ID),
    LATITUDE        NUMERIC(10, 6)  NOT NULL CHECK (LATITUDE >= -90 AND LATITUDE <= 90),
    LONGITUDE       NUMERIC(10, 6)  NOT NULL CHECK (LONGITUDE >= -180 AND LONGITUDE <= 180),
    CHECKIN_RADIUS  INT             NOT NULL DEFAULT 50,
    REWARD_ITEM_ID  INT             NULL REFERENCES VIRTUAL_ITEMS(ITEM_ID),
    REWARD_EXP      INT             NOT NULL DEFAULT 0 CHECK (REWARD_EXP >= 0),
    REWARD_COIN     INT             NOT NULL DEFAULT 0 CHECK (REWARD_COIN >= 0),
    IS_HIDDEN_QUEST BOOLEAN         NOT NULL DEFAULT FALSE,
    EXPIRES_AT      TIMESTAMPTZ     NULL,
    CREATED_AT      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_treasure_claims (
    USER_ID         UUID            NOT NULL REFERENCES USERS(USER_ID),
    SPAWN_ID        UUID            NOT NULL REFERENCES MAP_TREASURES(SPAWN_ID),
    CLAIMED_AT      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    PRIMARY KEY (USER_ID, SPAWN_ID)
);

CREATE TABLE IF NOT EXISTS business_campaigns (
    CAMPAIGN_ID     UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    BUSINESS_ID     UUID            NOT NULL REFERENCES ENTERPRISE_PROFILES(ENTERPRISE_ID),
    LOCATION_ID     UUID            NOT NULL REFERENCES LOCATIONS(LOCATION_ID),
    CAMPAIGN_NAME   VARCHAR(255)    NOT NULL,
    EXP_MULTIPLIER  FLOAT           NOT NULL DEFAULT 1.0 CHECK (EXP_MULTIPLIER >= 1.0),
    COIN_MULTIPLIER FLOAT           NOT NULL DEFAULT 1.0 CHECK (COIN_MULTIPLIER >= 1.0),
    START_TIME      TIMESTAMPTZ     NOT NULL,
    END_TIME        TIMESTAMPTZ     NOT NULL CHECK (END_TIME > START_TIME),
    IS_ACTIVE       BOOLEAN         NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS leaderboard_records (
    RECORD_ID       BIGSERIAL       PRIMARY KEY,
    USER_ID         UUID            NOT NULL REFERENCES USERS(USER_ID),
    CITY_ID         INT             NOT NULL REFERENCES CITIES(CITY_ID),
    PERIOD_TYPE     VARCHAR(20)     NOT NULL CHECK (PERIOD_TYPE IN ('WEEK', 'MONTH', 'ALL_TIME')),
    PERIOD_VALUE    VARCHAR(50)     NOT NULL,
    SCORE_EXP       INT             NOT NULL DEFAULT 0,
    SCORE_COIN      INT             NOT NULL DEFAULT 0,
    SCORE_DISTANCE  NUMERIC(10, 2)  NOT NULL DEFAULT 0,
    RANKING         INT             NULL,
    UPDATED_AT      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    CONSTRAINT UQ_LEADERBOARD_RECORD UNIQUE (USER_ID, CITY_ID, PERIOD_TYPE, PERIOD_VALUE)
);


-- ---------------------------------------------------------------------

-- PHẦN D. BẬT ROW LEVEL SECURITY CHO MỌI BẢNG public

--   Backend dùng DATABASE_URL (user postgres, chủ sở hữu bảng) nên không bị chặn.

--   Không có policy => anon key trên frontend KHÔNG đọc/ghi được bảng nào.

-- ---------------------------------------------------------------------

DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;
END $$;


COMMIT;

