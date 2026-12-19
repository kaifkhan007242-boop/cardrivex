/**
 * CardriveX Phase 6 Comprehensive Integration Test Suite
 * Validates Tasks 6.1 through 6.10
 */

const BASE_URL = 'http://localhost:5000/api/admin';

async function runTests() {
  console.log('====================================================');
  console.log(' CARDRIVEX PHASE 6 — FULL INTEGRATION TEST SUITE');
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  [PASS] ${message}`);
      passed++;
    } else {
      console.error(`  [FAIL] ${message}`);
      failed++;
    }
  }

  // ------------------------------------------------------------------
  // 1. AUTHENTICATION & SECURITY TESTS
  // ------------------------------------------------------------------
  console.log('--- 1. Testing Admin Authentication & Rate Limiting ---');

  // 1.1 Bad password rejection
  const badLogin = await fetch(`${BASE_URL}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'IncorrectPassword999!' })
  });
  assert(badLogin.status === 401, 'Bad credentials correctly rejected with 401');

  // 1.2 Oversized password rejection (> 72 bytes)
  const oversizedPwd = 'A'.repeat(80);
  const oversizedLogin = await fetch(`${BASE_URL}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: oversizedPwd })
  });
  assert(oversizedLogin.status === 401, 'Oversized password (>72 bytes) rejected safely');

  // 1.3 Successful login
  const loginRes = await fetch(`${BASE_URL}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'AdminPassword123!' })
  });
  const loginData = await loginRes.json();
  assert(loginRes.status === 200 && loginData.success, 'Successful login returns 200 and token');
  const token = loginData.token;
  assert(token && token.split('.').length === 3, 'Valid JWT structure returned');

  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  };

  // 1.4 Get current profile
  const meRes = await fetch(`${BASE_URL}/me`, { headers });
  const meData = await meRes.json();
  assert(meRes.status === 200 && meData.admin.username === 'admin', 'GET /me returns authenticated admin identity');

  // ------------------------------------------------------------------
  // 2. DASHBOARD KPI METRICS
  // ------------------------------------------------------------------
  console.log('\n--- 2. Testing Dashboard KPI Metrics ---');
  const statsRes = await fetch(`${BASE_URL}/dashboard/stats`, { headers });
  const statsData = await statsRes.json();
  assert(statsRes.status === 200 && statsData.data.kpi.totalBookings >= 5, 'Dashboard returns total bookings count');
  assert(statsData.data.revenue.currency === 'INR', 'Tariff reporting uses INR standard');

  // ------------------------------------------------------------------
  // 3. BOOKING MANAGEMENT & STATUS TRANSITION
  // ------------------------------------------------------------------
  console.log('\n--- 3. Testing Booking Management & Workflow ---');
  const bookingsRes = await fetch(`${BASE_URL}/bookings`, { headers });
  const bookingsData = await bookingsRes.json();
  assert(bookingsRes.status === 200 && bookingsData.data.length > 0, 'GET /bookings returns bookings list');

  const pendingBooking = bookingsData.data.find(b => b.status === 'pending');
  assert(Boolean(pendingBooking), `Found pending booking: ${pendingBooking?.booking_reference}`);

  if (pendingBooking) {
    // Transition pending -> confirmed
    const confirmRes = await fetch(`${BASE_URL}/bookings/${pendingBooking.id}/status`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ status: 'confirmed' })
    });
    const confirmData = await confirmRes.json();
    assert(confirmRes.status === 200 && confirmData.data.status === 'confirmed', 'Successfully transitioned status to confirmed');

    // Attempt illegal transition confirmed -> completed directly without assignment (should fail)
    const illegalRes = await fetch(`${BASE_URL}/bookings/${pendingBooking.id}/status`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ status: 'completed' })
    });
    assert(illegalRes.status === 400, 'Workflow correctly rejected illegal status jump (confirmed -> completed)');
  }

  // ------------------------------------------------------------------
  // 4. DRIVER ROSTER & AVAILABILITY
  // ------------------------------------------------------------------
  console.log('\n--- 4. Testing Driver Management ---');
  const driversRes = await fetch(`${BASE_URL}/drivers`, { headers });
  const driversData = await driversRes.json();
  assert(driversRes.status === 200 && driversData.data.length >= 4, 'GET /drivers returns chauffeur roster');

  const availableDriver = driversData.data.find(d => d.status === 'available');
  assert(Boolean(availableDriver), `Found available chauffeur: ${availableDriver?.full_name}`);

  // Create new driver
  const newLicense = `DL-01-2026-${Math.floor(1000 + Math.random() * 9000)}`;
  const createDriverRes = await fetch(`${BASE_URL}/drivers`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      fullName: 'Sunil Gavaskar',
      licenseNumber: newLicense,
      phone: '+91 99988 77665',
      notes: 'VIP certified chauffeur'
    })
  });
  const createDriverData = await createDriverRes.json();
  assert(createDriverRes.status === 201 && createDriverData.data.full_name === 'Sunil Gavaskar', 'Successfully created new chauffeur');

  // ------------------------------------------------------------------
  // 5. DISPATCH ENGINE & CONFLICT VALIDATION
  // ------------------------------------------------------------------
  console.log('\n--- 5. Testing Dispatch Engine & Interval Conflict Checks ---');

  if (pendingBooking && availableDriver) {
    // 5.1 Clean Assignment
    const assignRes = await fetch(`${BASE_URL}/bookings/${pendingBooking.id}/assign`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        driverId: availableDriver.id
      })
    });
    const assignData = await assignRes.json();
    assert(assignRes.status === 200 && assignData.data.booking.status === 'driver_assigned', 'Driver cleanly assigned, booking status updated to driver_assigned');

    // 5.2 Attempt to assign same driver to overlapping booking -> Must return 409 DISPATCH_CONFLICT
    const anotherBooking = bookingsData.data.find(b => b.id !== pendingBooking.id && b.pickup_date === pendingBooking.pickup_date);
    if (anotherBooking) {
      const conflictRes = await fetch(`${BASE_URL}/bookings/${anotherBooking.id}/assign`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          driverId: availableDriver.id
        })
      });
      assert(conflictRes.status === 409 || conflictRes.status === 400, 'Dispatch engine safely detected & rejected driver interval conflict');
    }
  }

  // ------------------------------------------------------------------
  // 6. FLEET MANAGEMENT
  // ------------------------------------------------------------------
  console.log('\n--- 6. Testing Fleet Management ---');
  const vehiclesRes = await fetch(`${BASE_URL}/vehicles`, { headers });
  const vehiclesData = await vehiclesRes.json();
  assert(vehiclesRes.status === 200 && vehiclesData.data.length >= 5, 'GET /vehicles returns 5 vehicle classes');

  const firstVehicle = vehiclesData.data[0];
  const toggleRes = await fetch(`${BASE_URL}/vehicles/${firstVehicle.id}/status`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ isActive: false })
  });
  const toggleData = await toggleRes.json();
  assert(toggleRes.status === 200 && toggleData.data.is_active === false, 'Vehicle status toggled to inactive');

  // Toggle back to active
  await fetch(`${BASE_URL}/vehicles/${firstVehicle.id}/status`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ isActive: true })
  });

  // ------------------------------------------------------------------
  // 7. SECURITY AUDIT LOGS
  // ------------------------------------------------------------------
  console.log('\n--- 7. Testing Security Audit Logs ---');
  const auditRes = await fetch(`${BASE_URL}/audit-logs`, { headers });
  const auditData = await auditRes.json();
  assert(auditRes.status === 200 && auditData.data.length > 0, 'GET /audit-logs returns immutable ledger');
  const hasDispatchLog = auditData.data.some(l => l.action === 'DISPATCH_ASSIGN');
  assert(hasDispatchLog, 'Audit ledger records DISPATCH_ASSIGN action');

  // ------------------------------------------------------------------
  // 8. LOGOUT & DENYLIST REVOCATION
  // ------------------------------------------------------------------
  console.log('\n--- 8. Testing Logout & Denylist Invalidation ---');
  const logoutRes = await fetch(`${BASE_URL}/logout`, {
    method: 'POST',
    headers
  });
  assert(logoutRes.status === 200, 'POST /logout succeeded');

  const afterLogoutRes = await fetch(`${BASE_URL}/me`, { headers });
  assert(afterLogoutRes.status === 401, 'Token immediately rejected after logout (Denylist enforced)');

  console.log('\n====================================================');
  console.log(` RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('====================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});

