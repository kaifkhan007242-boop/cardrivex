import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import dns from 'dns/promises';

dotenv.config();

async function inspectSupabaseData() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  console.log('=== SUPABASE PRE-MIGRATION STATE INSPECTION ===');
  console.log('Target URL:', url);

  // 1. DNS Resolution
  try {
    const hostname = new URL(url).hostname;
    const addresses = await dns.resolve4(hostname);
    console.log(`[PASS] DNS Resolution for ${hostname}:`, addresses.join(', '));
  } catch (err) {
    console.error('[FAIL] DNS Resolution failed:', err.message);
  }

  // 2. Supabase Client Verification
  const supabase = createClient(url, key);

  // 3. Phase 0-5 Tables & Row Counts
  const tables = ['bookings', 'drivers', 'vehicles'];
  for (const table of tables) {
    try {
      const { data, error, count } = await supabase
        .from(table)
        .select('*', { count: 'exact', head: true });
      if (error) {
        console.log(`[CHECK] Table ${table}: Error ${error.code} - ${error.message}`);
      } else {
        console.log(`[PASS] Phase 0-5 Table '${table}' exists. Total records: ${count}`);
      }
    } catch (err) {
      console.log(`[FAIL] Querying table '${table}' failed:`, err.message);
    }
  }

  // 4. Sample Record Verification (Read-Only)
  try {
    const { data: sampleBookings, error } = await supabase
      .from('bookings')
      .select('id, booking_reference, customer_name, status, pickup_date')
      .limit(3);
    if (!error && sampleBookings) {
      console.log(`[INFO] Sample bookings retrieved (${sampleBookings.length}):`);
      sampleBookings.forEach(b => {
        console.log(`  - Ref: ${b.booking_reference}, Customer: ${b.customer_name}, Status: ${b.status}`);
      });
    }
  } catch (err) {
    console.log('[WARN] Sample bookings query failed:', err.message);
  }

  // 5. Phase 6 Tables Status
  const phase6Tables = [
    'admin_users',
    'admin_audit_logs',
    'admin_revoked_tokens',
    'booking_driver_intervals',
    'booking_dispatch_quarantine'
  ];

  console.log('\n--- Checking Phase 6 Tables (Expected: not yet migrated) ---');
  for (const table of phase6Tables) {
    try {
      const { data, error } = await supabase.from(table).select('*').limit(1);
      if (error) {
        console.log(`[EXPECTED] Phase 6 Table '${table}' is NOT yet present on Supabase (${error.code}: ${error.message})`);
      } else {
        console.log(`[NOTE] Phase 6 Table '${table}' is ALREADY present on Supabase.`);
      }
    } catch (err) {
      console.log(`[EXPECTED] Phase 6 Table '${table}' does not exist:`, err.message);
    }
  }

  console.log('=== PRE-MIGRATION INSPECTION COMPLETE ===');
}

inspectSupabaseData();

