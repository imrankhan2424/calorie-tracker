-- 0001_initial_schema.sql
-- Create migrations metadata table
CREATE TABLE IF NOT EXISTS _migrations (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  run_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Profile table
CREATE TABLE IF NOT EXISTS profile (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  weight_kg numeric NOT NULL CHECK (weight_kg > 0),
  height_cm numeric NOT NULL CHECK (height_cm > 0),
  age int NOT NULL CHECK (age > 0),
  sex text NOT NULL CHECK (sex IN ('male', 'female')),
  activity_level text NOT NULL CHECK (activity_level IN ('sedentary', 'moderately_active', 'highly_active')),
  bmi numeric NOT NULL CHECK (bmi > 0),
  goal_calories int NOT NULL CHECK (goal_calories > 0),
  goal_protein int NOT NULL CHECK (goal_protein >= 0),
  goal_carbs int NOT NULL CHECK (goal_carbs >= 0),
  goal_fat int NOT NULL CHECK (goal_fat >= 0),
  goal_reasoning text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Logs table
CREATE TABLE IF NOT EXISTS logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  photo_group_id uuid NOT NULL,
  logged_at timestamptz NOT NULL DEFAULT now(),
  local_date date NOT NULL,
  food_name text NOT NULL,
  grams numeric NOT NULL CHECK (grams > 0),
  calories int NOT NULL CHECK (calories >= 0),
  protein int NOT NULL CHECK (protein >= 0),
  carbs int NOT NULL CHECK (carbs >= 0),
  fat int NOT NULL CHECK (fat >= 0),
  source text NOT NULL CHECK (source IN ('ai-estimated', 'manual-edit')),
  confidence text NOT NULL CHECK (confidence IN ('high', 'medium', 'low', 'manual')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_logs_local_date ON logs (local_date);
CREATE INDEX IF NOT EXISTS idx_logs_logged_at ON logs (logged_at);
CREATE INDEX IF NOT EXISTS idx_logs_photo_group_id ON logs (photo_group_id);

-- Enable RLS
ALTER TABLE profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE logs ENABLE ROW LEVEL SECURITY;
