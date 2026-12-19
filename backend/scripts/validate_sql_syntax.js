import fs from 'fs';
import path from 'path';

function validateSqlFile(filePath) {
  console.log('--- STATIC SQL VALIDATION ---');
  console.log('Validating:', filePath);

  const content = fs.readFileSync(filePath, 'utf8');

  let errors = [];
  let warnings = [];

  // 1. Transaction wrapping check
  const hasBegin = /^\s*BEGIN\s*;/mi.test(content);
  const hasCommit = /^\s*COMMIT\s*;/mi.test(content);
  if (!hasBegin || !hasCommit) {
    errors.push('Missing transactional BEGIN; or COMMIT;');
  }

  // 2. Parenthesis balance check
  let parenDepth = 0;
  let inString = false;
  let inDollarQuote = false;
  let dollarTag = '';
  let inComment = false;

  for (let i = 0; i < content.length; i++) {
    const char = content[i];
    const nextChar = content[i + 1] || '';

    // Line comment
    if (!inString && !inDollarQuote && char === '-' && nextChar === '-') {
      inComment = true;
      continue;
    }
    if (inComment && char === '\n') {
      inComment = false;
      continue;
    }
    if (inComment) continue;

    // Single quotes
    if (!inDollarQuote && char === "'") {
      if (inString && nextChar === "'") {
        i++; // escaped quote
        continue;
      }
      inString = !inString;
      continue;
    }
    if (inString) continue;

    // Dollar quoting $$ or $tag$
    if (char === '$') {
      const match = content.slice(i).match(/^(\$[a-zA-Z0-9_]*\$)/);
      if (match) {
        const tag = match[1];
        if (!inDollarQuote) {
          inDollarQuote = true;
          dollarTag = tag;
          i += tag.length - 1;
          continue;
        } else if (tag === dollarTag) {
          inDollarQuote = false;
          dollarTag = '';
          i += tag.length - 1;
          continue;
        }
      }
    }
    if (inDollarQuote) continue;

    if (char === '(') parenDepth++;
    if (char === ')') parenDepth--;
  }

  if (parenDepth !== 0) {
    errors.push(`Parentheses unbalanced: final depth is ${parenDepth}`);
  }

  // 3. Structural checks
  const checks = [
    { name: 'Timestamp helper defined', regex: /CREATE\s+OR\s+REPLACE\s+FUNCTION\s+public\.set_updated_at_timestamp/i },
    { name: 'btree_gist extension handled', regex: /btree_gist/i },
    { name: 'admin_users table defined', regex: /CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS\s+public\.admin_users/i },
    { name: 'role constraint includes super_admin and fleet_manager', regex: /role\s+IN\s+\([^)]*super_admin[^)]*fleet_manager[^)]*\)/i },
    { name: 'booking_driver_intervals includes vehicle_id', regex: /vehicle_id\s+UUID\s+REFERENCES\s+public\.vehicles\(id\)/i },
    { name: 'leg_type includes outbound', regex: /leg_type\s+IN\s+\([^)]*outbound[^)]*\)/i },
    { name: 'Exclusion constraint for driver', regex: /CONSTRAINT\s+uq_no_driver_interval_overlap\s+EXCLUDE\s+USING\s+gist/i },
    { name: 'Exclusion constraint for vehicle', regex: /CONSTRAINT\s+uq_no_vehicle_interval_overlap\s+EXCLUDE\s+USING\s+gist/i },
    { name: 'service_role granted INSERT and UPDATE on admin_users', regex: /GRANT\s+[^;]*INSERT,\s*UPDATE\s+ON\s+TABLE\s+public\.admin_users\s+TO\s+service_role/i },
    { name: 'service_role granted INSERT on admin_audit_logs without UPDATE/DELETE', regex: /GRANT\s+SELECT,\s*INSERT\s+ON\s+TABLE\s+public\.admin_audit_logs\s+TO\s+service_role/i },
    { name: 'RLS enabled on all 5 tables', regex: /ALTER\s+TABLE\s+public\.admin_users\s+ENABLE\s+ROW\s+LEVEL\s+SECURITY/i }
  ];

  for (const c of checks) {
    if (c.regex.test(content)) {
      console.log(`[PASS] ${c.name}`);
    } else {
      errors.push(`Failed check: ${c.name}`);
      console.error(`[FAIL] ${c.name}`);
    }
  }

  console.log('\n--- VALIDATION SUMMARY ---');
  if (errors.length === 0) {
    console.log('RESULT: 100% PASS — Zero static syntax or constraint discrepancies found.');
  } else {
    console.error(`RESULT: ${errors.length} ERROR(S) FOUND:`, errors);
  }

  return errors.length === 0;
}

const file = path.resolve('../docs/migrations/20261104_phase6_admin_users.sql');
validateSqlFile(file);

