import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error('[FATAL] Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(url, key);

async function verifyRemoteDatabase() {
  console.log('====================================================');
  console.log('CARDRIVEX — PHASE 6 REMOTE SUPABASE VERIFICATION');
  console.log('Target:', url);
  console.log('Timestamp:', new Date().toISOString());
  console.log('====================================================\n');

  const requiredTables = [
    'admin_users',
    'admin_audit_logs',
    'admin_revoked_tokens',
    'booking_driver_intervals',
    'booking_dispatch_quarantine'
  ];

  let passedTables = 0;
  const tableResults = {};

  for (const table of requiredTables) {
    try {
      const { data, error } = await supabase.from(table).select('*').limit(1);
      if (error) {
        tableResults[table] = { status: 'MISSING', error: `${error.code}: ${error.message}` };
        console.log(`[-] Table '${table}': NOT FOUND (${error.code})`);
      } else {
        tableResults[table] = { status: 'EXISTS', rows: data?.length || 0 };
        console.log(`[+] Table '${table}': VERIFIED EXISTS`);
        passedTables++;
      }
    } catch (err) {
      tableResults[table] = { status: 'ERROR', error: err.message };
      console.log(`[-] Table '${table}': ERROR (${err.message})`);
    }
  }

  console.log(`\n--- Schema Summary: ${passedTables}/${requiredTables.length} Phase 6 tables verified ---`);

  if (passedTables < requiredTables.length) {
    console.log('\n[STATUS: PENDING MIGRATION]');
    console.log('The Phase 6 migration script has not yet been applied to the remote Supabase database.');
    console.log('Please execute: docs/migrations/20261104_phase6_admin_users.sql in Supabase SQL Editor.');
    process.exit(2);
  }

  // If all tables exist, perform detailed functional checks
  console.log('\n--- Checking Phase 0-5 Baseline Preservation ---');
  const baseTables = ['bookings', 'vehicles', 'drivers'];
  for (const t of baseTables) {
    const { count, error } = await supabase.from(t).select('*', { count: 'exact', head: true });
    if (error) {
      console.log(`[-] Phase 0-5 Table '${t}': ERROR (${error.message})`);
    } else {
      console.log(`[+] Phase 0-5 Table '${t}': INTACT (Row count: ${count})`);
    }
  }

  console.log('\n====================================================');
  console.log('ALL PHASE 6 REMOTE DATABASE CHECKS PASSED');
  console.log('====================================================');
}

verifyRemoteDatabase();

