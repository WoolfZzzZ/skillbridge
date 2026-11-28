import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { User } from './models/User.js';

const runAuthTests = async () => {
  console.log('--- Starting Stage 4: Authentication API & JWT Verification ---');

  let server;
  const testPort = 5051; // Dedicated test port

  try {
    await connectDB();

    // Start test server
    server = await new Promise((resolve) => {
      const s = app.listen(testPort, () => {
        console.log(`[Test Server] Running on http://127.0.0.1:${testPort}`);
        resolve(s);
      });
    });

    const baseUrl = `http://127.0.0.1:${testPort}/api/auth`;
    const testEmail = 'auth_tester@algocoach.dev';
    const testPassword = 'Password123!';

    // Clean any prior test user
    await User.deleteMany({ email: testEmail });

    // Helper for JSON requests
    const fetchJson = async (url, options = {}) => {
      const res = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {}),
        },
      });
      const data = await res.json();
      return { status: res.status, body: data };
    };

    // 1. Test Registration
    console.log('[Test 1] Testing User Registration (POST /api/auth/register)...');
    const regRes = await fetchJson(`${baseUrl}/register`, {
      method: 'POST',
      body: JSON.stringify({
        name: 'Grandmaster Test',
        email: testEmail,
        password: testPassword,
        codeforcesHandle: 'tourist',
      }),
    });

    if (regRes.status !== 201 || !regRes.body.success || !regRes.body.data.token) {
      throw new Error(`Registration failed: ${JSON.stringify(regRes.body)}`);
    }
    console.log(`✓ Registration succeeded. Token generated. User ID: ${regRes.body.data.user.id}`);

    // 2. Test Duplicate Registration Prevention
    console.log('[Test 2] Testing Duplicate Registration Prevention...');
    const dupRes = await fetchJson(`${baseUrl}/register`, {
      method: 'POST',
      body: JSON.stringify({
        name: 'Duplicate Guy',
        email: testEmail,
        password: testPassword,
      }),
    });

    if (dupRes.status !== 400 || dupRes.body.success) {
      throw new Error(`Duplicate registration was not blocked! Status: ${dupRes.status}`);
    }
    console.log(`✓ Duplicate registration blocked with 400: "${dupRes.body.error}"`);

    // 3. Test Login with Invalid Password
    console.log('[Test 3] Testing Login with Invalid Password (POST /api/auth/login)...');
    const badLoginRes = await fetchJson(`${baseUrl}/login`, {
      method: 'POST',
      body: JSON.stringify({
        email: testEmail,
        password: 'wrong_password_99',
      }),
    });

    if (badLoginRes.status !== 401 || badLoginRes.body.success) {
      throw new Error(`Invalid password was accepted! Status: ${badLoginRes.status}`);
    }
    console.log(`✓ Bad password rejected with 401: "${badLoginRes.body.error}"`);

    // 4. Test Login with Correct Credentials
    console.log('[Test 4] Testing Login with Correct Credentials...');
    const loginRes = await fetchJson(`${baseUrl}/login`, {
      method: 'POST',
      body: JSON.stringify({
        email: testEmail,
        password: testPassword,
      }),
    });

    if (loginRes.status !== 200 || !loginRes.body.success || !loginRes.body.data.token) {
      throw new Error(`Valid login failed: ${JSON.stringify(loginRes.body)}`);
    }
    const token = loginRes.body.data.token;
    console.log(`✓ Login succeeded. Auth token received.`);

    // 5. Test Protected Route without Token (GET /api/auth/me)
    console.log('[Test 5] Testing Protected Route Without Token (GET /api/auth/me)...');
    const noTokenRes = await fetchJson(`${baseUrl}/me`);
    if (noTokenRes.status !== 401 || noTokenRes.body.success) {
      throw new Error(`Protected route allowed unauthenticated request! Status: ${noTokenRes.status}`);
    }
    console.log(`✓ Unauthenticated request rejected with 401: "${noTokenRes.body.error}"`);

    // 6. Test Protected Route with Invalid Token
    console.log('[Test 6] Testing Protected Route with Malformed Token...');
    const badTokenRes = await fetchJson(`${baseUrl}/me`, {
      headers: { Authorization: 'Bearer this_is_an_invalid_garbage_token' },
    });
    if (badTokenRes.status !== 401 || badTokenRes.body.success) {
      throw new Error(`Malformed token was accepted! Status: ${badTokenRes.status}`);
    }
    console.log(`✓ Malformed token rejected with 401: "${badTokenRes.body.error}"`);

    // 7. Test Protected Route with Valid Token
    console.log('[Test 7] Testing Protected Route With Valid Bearer Token...');
    const meRes = await fetchJson(`${baseUrl}/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (meRes.status !== 200 || !meRes.body.success || meRes.body.data.user.email !== testEmail) {
      throw new Error(`Protected profile fetch failed: ${JSON.stringify(meRes.body)}`);
    }
    console.log(`✓ Successfully retrieved authenticated profile for: ${meRes.body.data.user.email} (Handle: ${meRes.body.data.user.codeforcesHandle})`);

    // Cleanup
    await User.deleteMany({ email: testEmail });
    console.log('✓ Test user cleaned up.');

    console.log('\n========================================================');
    console.log(' ALL STAGE 4 AUTHENTICATION TESTS PASSED SUCCESSFULLY!');
    console.log('========================================================\n');

  } catch (err) {
    console.error('❌ Stage 4 Authentication Verification Failed:', err);
    process.exit(1);
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
    process.exit(0);
  }
};

runAuthTests();
