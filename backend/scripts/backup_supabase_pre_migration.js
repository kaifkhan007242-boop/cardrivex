import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

dotenv.config();

async function createBackup() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  console.log('--- EXECUTING PRE-MIGRATION DATA BACKUP ---');
  console.log('Target Supabase URL:', url);

  const supabase = createClient(url, key);
  const tables = ['vehicles', 'drivers', 'bookings'];
  const backupData = {
    timestamp: new Date().toISOString(),
    supabaseUrl: url,
    tables: {}
  };

  for (const table of tables) {
    const { data, error } = await supabase.from(table).select('*');
    if (error) {
      console.error(`[ERROR] Failed to fetch table '${table}':`, error.message);
      backupData.tables[table] = { error: error.message, rows: [] };
    } else {
      console.log(`[PASS] Backed up '${table}': ${data.length} records.`);
      backupData.tables[table] = { count: data.length, rows: data };
    }
  }

  const backupDir = path.resolve(process.cwd(), '../docs/migrations/backups');
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  const backupPath = path.join(backupDir, 'pre_phase6_backup_20261117.json');
  fs.writeFileSync(backupPath, JSON.stringify(backupData, null, 2), 'utf8');
  console.log(`[SUCCESS] Backup successfully written to: ${backupPath}`);
}

createBackup();

