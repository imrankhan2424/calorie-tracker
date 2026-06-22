/**
 * migrate.js
 * Incremental database migration runner for Supabase.
 * Checks the database '_migrations' table to see which SQL files in 'migrations/'
 * have already been applied, and runs/prints only the new ones.
 */

import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';

// 1. Load environment variables from .env and .env.local
const env = {};
function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    for (const line of content.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const idx = trimmed.indexOf('=');
      if (idx > 0) {
        let key = trimmed.slice(0, idx).trim();
        let value = trimmed.slice(idx + 1).trim();
        // Strip optional surrounding quotes
        if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
          value = value.slice(1, -1);
        }
        env[key] = value;
      }
    }
  } catch (err) {
    console.warn(`⚠️ Warning: Could not read ${filePath}:`, err.message);
  }
}

loadEnvFile('.env');
loadEnvFile('.env.local');

const SUPABASE_URL = process.env.SUPABASE_URL || env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || env.SUPABASE_SERVICE_KEY;
const SUPABASE_PAT = process.env.SUPABASE_PAT || env.SUPABASE_PAT;

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error('❌ Error: SUPABASE_URL and SUPABASE_SERVICE_KEY must be set in .env or .env.local');
  process.exit(1);
}

// Extract project reference ID from the Supabase URL
let projectRef = 'npqwxkfsvascsvqpzbgl'; // Fallback ref
if (SUPABASE_URL) {
  const match = SUPABASE_URL.match(/https:\/\/([^.]+)\.supabase\./);
  if (match) {
    projectRef = match[1];
  }
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

const migrationsDir = './migrations';
const BOOTSTRAP_SQL = `
CREATE TABLE IF NOT EXISTS _migrations (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  run_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`;

async function run() {
  console.log('🔄 Checking database migration status...');

  // A. Check if migrations directory exists
  if (!fs.existsSync(migrationsDir)) {
    console.error(`❌ Error: Migrations directory "${migrationsDir}" not found.`);
    process.exit(1);
  }

  // B. Get all SQL migration files sorted alphabetically
  const migrationFiles = fs.readdirSync(migrationsDir)
    .filter(f => f.endsWith('.sql'))
    .sort();

  if (migrationFiles.length === 0) {
    console.log('ℹ️ No migration SQL files found in the "migrations/" directory.');
    return;
  }

  // C. Determine already applied migrations
  let appliedMigrations = [];
  let hasMigrationsTable = false;

  try {
    const { data, error } = await supabase
      .from('_migrations')
      .select('name')
      .order('id', { ascending: true });

    if (error) {
      if (error.code === '42P01' || error.message.includes('does not exist')) {
        console.log('ℹ️ "_migrations" table does not exist in the database yet.');
      } else {
        throw error;
      }
    } else {
      hasMigrationsTable = true;
      appliedMigrations = data.map(row => row.name);
    }
  } catch (err) {
    console.warn('⚠️ Could not query _migrations table:', err.message);
  }

  // D. If migrations table doesn't exist, check if schema already exists (tables profile or logs)
  // This helps prevent re-running 0001 if the user already has tables but hasn't run migrations table tracking.
  if (!hasMigrationsTable && appliedMigrations.length === 0) {
    try {
      const { error: profileError } = await supabase.from('profile').select('id').limit(1);
      const profileExists = !profileError || (profileError.code !== '42P01' && !profileError.message.includes('does not exist'));

      if (profileExists) {
        console.log('💡 Detected existing profile/logs tables in database.');
        console.log('👉 Initial schema (0001_initial_schema.sql) is already applied.');
        appliedMigrations.push('0001_initial_schema.sql');
      }
    } catch (err) {
      // Ignore detection errors
    }
  }

  // E. Filter down to pending migrations
  const pendingFiles = migrationFiles.filter(file => !appliedMigrations.includes(file));

  if (pendingFiles.length === 0) {
    console.log('✅ Database is up-to-date! No pending migrations.');
    return;
  }

  console.log(`\nFound ${pendingFiles.length} pending migration(s):`);
  pendingFiles.forEach(f => console.log(` - ${f}`));
  console.log('');

  // F. Attempt to run them automatically
  let autoSuccess = true;
  let appliedThisRun = [];

  // If migrations table needs to be bootstrapped first
  if (!hasMigrationsTable) {
    try {
      await executeSQLQuery(BOOTSTRAP_SQL);
      hasMigrationsTable = true;
      console.log('✅ Bootstrapped "_migrations" table in database.');
    } catch (err) {
      autoSuccess = false;
      console.log('ℹ️ Automatic DDL execution not available (requires personal access token). Switching to manual fallback.');
    }
  }

  if (autoSuccess) {
    for (const file of pendingFiles) {
      console.log(`🚀 Applying ${file}...`);
      try {
        const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
        await executeSQLQuery(sql);

        // Record execution in _migrations table
        const { error: insertErr } = await supabase
          .from('_migrations')
          .insert({ name: file });
        
        if (insertErr) throw insertErr;

        console.log(`✅ Applied ${file} successfully.`);
        appliedThisRun.push(file);
      } catch (err) {
        console.error(`❌ Failed to apply ${file}:`, err.message);
        autoSuccess = false;
        break; // Stop running further migrations
      }
    }
  }

  // G. If automatic execution failed/unsupported, show manual fallback instructions
  if (!autoSuccess) {
    const remainingPending = pendingFiles.filter(f => !appliedThisRun.includes(f));
    
    console.log('\n========================================================================');
    console.log('📋 MANUAL FALLBACK INSTRUCTIONS');
    console.log('========================================================================');
    console.log('Please copy and run the SQL below in the Supabase SQL Editor:');
    console.log(`👉 https://supabase.com/dashboard/project/${projectRef}/sql/new\n`);

    if (!hasMigrationsTable) {
      console.log('-- Bootstrap migrations tracking table');
      console.log(BOOTSTRAP_SQL.trim());
      console.log('');
      // If we skipped 0001 initial schema because profile exists, insert it manually
      if (appliedMigrations.includes('0001_initial_schema.sql')) {
        console.log(`INSERT INTO _migrations (name) VALUES ('0001_initial_schema.sql') ON CONFLICT (name) DO NOTHING;\n`);
      }
    }

    for (const file of remainingPending) {
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      console.log(`-- ========================================================================`);
      console.log(`-- Migration: ${file}`);
      console.log(`-- ========================================================================`);
      console.log(sql.trim());
      console.log('');
      console.log(`INSERT INTO _migrations (name) VALUES ('${file}') ON CONFLICT (name) DO NOTHING;`);
      console.log('');
    }
    console.log('========================================================================\n');
  } else {
    console.log('🎉 All pending migrations applied successfully.');
  }
}

/**
 * Executes raw SQL against Supabase database query API
 */
async function executeSQLQuery(sql) {
  const token = SUPABASE_PAT || SUPABASE_SERVICE_KEY;
  const res = await fetch(`https://api.supabase.com/v1/projects/${projectRef}/database/query`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({ query: sql }),
  });

  if (!res.ok) {
    const details = await res.text();
    throw new Error(`Supabase API responded with status ${res.status}: ${details}`);
  }
  return res.json();
}

run().catch(err => {
  console.error('Fatal migration error:', err);
  process.exit(1);
});
