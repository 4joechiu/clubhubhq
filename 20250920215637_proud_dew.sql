/*
  # Fix Teams Table Schema

  1. Missing Columns
    - Add `season` column (text, required)
    - Add `description` column (text, nullable)
    - Ensure all form fields have corresponding database columns

  2. Complete Teams Table Schema
    - `id` (uuid, primary key)
    - `name` (text, required)
    - `sport` (text, required) 
    - `season` (text, required)
    - `description` (text, nullable)
    - `owner_id` (uuid, foreign key to users)
    - `created_at` (timestamp)
    - `updated_at` (timestamp)

  3. Data Safety
    - Use IF NOT EXISTS to prevent errors
    - Preserve existing data
    - Add default values for new columns
*/

-- Add missing season column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'teams' AND column_name = 'season'
  ) THEN
    ALTER TABLE teams ADD COLUMN season text DEFAULT '' NOT NULL;
  END IF;
END $$;

-- Add missing description column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'teams' AND column_name = 'description'
  ) THEN
    ALTER TABLE teams ADD COLUMN description text DEFAULT '';
  END IF;
END $$;

-- Ensure sport column has proper default if it doesn't already
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'teams' AND column_name = 'sport' AND is_nullable = 'YES'
  ) THEN
    -- Update existing NULL values to empty string
    UPDATE teams SET sport = '' WHERE sport IS NULL;
    -- Make column NOT NULL with default
    ALTER TABLE teams ALTER COLUMN sport SET DEFAULT '';
    ALTER TABLE teams ALTER COLUMN sport SET NOT NULL;
  END IF;
END $$;

-- Ensure season column is NOT NULL with default
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'teams' AND column_name = 'season' AND is_nullable = 'YES'
  ) THEN
    -- Update existing NULL values to empty string
    UPDATE teams SET season = '' WHERE season IS NULL;
    -- Make column NOT NULL with default
    ALTER TABLE teams ALTER COLUMN season SET NOT NULL;
  END IF;
END $$;

-- Verify teams table has all required columns with proper constraints
-- This is a safety check to ensure the schema is correct
DO $$
DECLARE
  missing_columns text[] := ARRAY[]::text[];
BEGIN
  -- Check for required columns
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'teams' AND column_name = 'name') THEN
    missing_columns := array_append(missing_columns, 'name');
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'teams' AND column_name = 'sport') THEN
    missing_columns := array_append(missing_columns, 'sport');
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'teams' AND column_name = 'season') THEN
    missing_columns := array_append(missing_columns, 'season');
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'teams' AND column_name = 'description') THEN
    missing_columns := array_append(missing_columns, 'description');
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'teams' AND column_name = 'owner_id') THEN
    missing_columns := array_append(missing_columns, 'owner_id');
  END IF;

  -- Log any missing columns (for debugging)
  IF array_length(missing_columns, 1) > 0 THEN
    RAISE NOTICE 'Missing columns in teams table: %', array_to_string(missing_columns, ', ');
  ELSE
    RAISE NOTICE 'Teams table schema is complete';
  END IF;
END $$;