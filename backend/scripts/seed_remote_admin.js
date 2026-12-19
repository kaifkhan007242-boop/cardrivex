import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error('[FATAL] Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(url, key);

async function seedAdmin() {
  console.log('--- REMOTE ADMIN ACCOUNT INITIAL PROVISIONING ---');

  // Check if admin_users exists
  const { data: existing, error: checkError } = await supabase
    .from('admin_users')
    .select('id, username, role, is_active')
    .limit(5);

  if (checkError) {
    console.error('[ERROR] Cannot access admin_users:', checkError.message);
    process.exit(1);
  }

  if (existing && existing.length > 0) {
    console.log(`[INFO] Admin accounts already exist in remote database (${existing.length} accounts found).`);
    existing.forEach(a => console.log(` - User: ${a.username}, Role: ${a.role}, Active: ${a.is_active}`));
    return;
  }

  console.log('[PROVISIONING] Generating secure bcrypt salt and hash...');
  const salt = await bcrypt.genSalt(12);
  const passwordHash = await bcrypt.hash('AdminPassword123!', salt);

  const initialAdmins = [
    {
      username: 'admin',
      password_hash: passwordHash,
      display_name: 'Lead Dispatch Administrator',
      role: 'super_admin',
      is_active: true,
      token_version: 1
    },
    {
      username: 'dispatcher1',
      password_hash: passwordHash,
      display_name: 'Senior Shift Dispatcher',
      role: 'dispatcher',
      is_active: true,
      token_version: 1
    }
  ];

  const { data: inserted, error: insertError } = await supabase
    .from('admin_users')
    .insert(initialAdmins)
    .select('id, username, role, is_active');

  if (insertError) {
    console.error('[ERROR] Failed to insert admin users:', insertError.message);
    process.exit(1);
  }

  console.log('[SUCCESS] Remote initial admin accounts securely provisioned:');
  inserted.forEach(a => console.log(` + Provisioned: ${a.username} (${a.role}) - ID: ${a.id}`));
}

seedAdmin();

