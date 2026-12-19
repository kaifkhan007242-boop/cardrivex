import supabase, { isSupabaseConfigured } from '../src/config/supabase.js';

async function inspectRemote() {
  console.log('--- READ-ONLY REMOTE SUPABASE SCHEMA INSPECTION ---');
  if (!isSupabaseConfigured || !supabase) {
    console.log('Supabase is not configured.');
    return;
  }

  const tablesToCheck = [
    'vehicles',
    'drivers',
    'bookings',
    'pricing_rules',
    'admin_users',
    'admin_audit_logs',
    'admin_revoked_tokens',
    'booking_driver_intervals',
    'booking_dispatch_quarantine'
  ];

  for (const tbl of tablesToCheck) {
    try {
      const { data, error } = await supabase.from(tbl).select('*').limit(1);
      if (error) {
        console.log(`Table '${tbl}': DOES NOT EXIST or ACCESS DENIED (${error.code}: ${error.message})`);
      } else {
        console.log(`Table '${tbl}': EXISTS (sample rows returned: ${data.length})`);
        if (data.length > 0) {
          console.log(`   Sample columns for '${tbl}':`, Object.keys(data[0]));
        }
      }
    } catch (err) {
      console.log(`Table '${tbl}': EXCEPTION (${err.message})`);
    }
  }
  // Check RPC
  try {
    const { data: rpcData, error: rpcError } = await supabase.rpc('set_updated_at_timestamp');
    console.log('RPC set_updated_at_timestamp test:', rpcError ? `${rpcError.code}: ${rpcError.message}` : 'EXISTS');
  } catch (err) {
    console.log('RPC set_updated_at_timestamp exception:', err.message);
  }
}

inspectRemote().catch(console.error);
