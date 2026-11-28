import http from 'http';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import User from './models/User.js';

async function testStage4() {
  console.log('========================================================');
  console.log('    STAGE 4: AUTHENTICATION & ROLE-BASED GUARD TESTS    ');
  console.log('========================================================\n');

  let httpServer;
  const testPort = 5056;
  const baseUrl = `http://localhost:${testPort}/api/auth`;

  try {
    await connectDB();
    httpServer = http.createServer(app);
    await new Promise((resolve) => httpServer.listen(testPort, resolve));
    console.log(`[Test Server] Listening on port ${testPort}`);

    // Clean up previous test users
    await User.deleteMany({ email: { $in: ['stage4_client@test.com', 'stage4_freelancer@test.com', 'client@example.com', 'freelancer@example.com'] } });

    // 1. Test Input Validation on Registration
    console.log('\n[Test 1] Testing Registration Input Validation (short password, invalid email)...');
    const badRegRes = await fetch(`${baseUrl}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Bad User',
        email: 'invalid-email',
        password: '123',
        role: 'INVALID_ROLE'
      })
    });
    const badRegData = await badRegRes.json();
    if (badRegRes.status !== 400 || badRegData.success !== false) {
      throw new Error(`Expected 400 for bad registration, got ${badRegRes.status}`);
    }
    console.log('[PASS] Rejected invalid registration with 400 Bad Request.');

    // 2. Test CLIENT Registration
    console.log('\n[Test 2] Testing CLIENT Registration...');
    const clientRegRes = await fetch(`${baseUrl}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Sarah Client',
        email: 'stage4_client@test.com',
        password: 'Password123!',
        role: 'CLIENT',
        companyName: 'Apex Innovations'
      })
    });
    const clientRegData = await clientRegRes.json();
    if (clientRegRes.status !== 201 || !clientRegData.data?.token || clientRegData.data.user.role !== 'CLIENT') {
      throw new Error(`Client registration failed: ${JSON.stringify(clientRegData)}`);
    }
    const clientToken = clientRegData.data.token;
    console.log(`[PASS] CLIENT registered successfully. Token issued (length: ${clientToken.length}). Role: ${clientRegData.data.user.role}`);

    // 3. Test FREELANCER Registration
    console.log('\n[Test 3] Testing FREELANCER Registration...');
    const freelancerRegRes = await fetch(`${baseUrl}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Dave Freelancer',
        email: 'stage4_freelancer@test.com',
        password: 'Password123!',
        role: 'FREELANCER',
        skills: ['React', 'Node.js', 'Tailwind'],
        hourlyRate: 65,
        bio: 'Expert Full-Stack Engineer'
      })
    });
    const freelancerRegData = await freelancerRegRes.json();
    if (freelancerRegRes.status !== 201 || !freelancerRegData.data?.token || freelancerRegData.data.user.role !== 'FREELANCER') {
      throw new Error(`Freelancer registration failed: ${JSON.stringify(freelancerRegData)}`);
    }
    const freelancerToken = freelancerRegData.data.token;
    console.log(`[PASS] FREELANCER registered successfully. Token issued. Role: ${freelancerRegData.data.user.role}`);

    // 4. Test Duplicate Email Prevention
    console.log('\n[Test 4] Testing Duplicate Email Prevention...');
    const dupRes = await fetch(`${baseUrl}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Imposter',
        email: 'stage4_client@test.com',
        password: 'Password123!',
        role: 'CLIENT'
      })
    });
    if (dupRes.status !== 400) {
      throw new Error(`Expected 400 for duplicate email, got ${dupRes.status}`);
    }
    console.log('[PASS] Duplicate registration rejected with 400 Bad Request.');

    // 5. Test Login (Invalid Credentials)
    console.log('\n[Test 5] Testing Login with Invalid Credentials...');
    const badLoginRes = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'stage4_client@test.com',
        password: 'WrongPassword'
      })
    });
    if (badLoginRes.status !== 401) {
      throw new Error(`Expected 401 for wrong password, got ${badLoginRes.status}`);
    }
    console.log('[PASS] Invalid password rejected with 401 Unauthorized.');

    // 6. Test Login (Valid Credentials)
    console.log('\n[Test 6] Testing Login with Valid Credentials...');
    const validLoginRes = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'stage4_client@test.com',
        password: 'Password123!'
      })
    });
    const validLoginData = await validLoginRes.json();
    if (validLoginRes.status !== 200 || !validLoginData.data?.token) {
      throw new Error(`Valid login failed: ${JSON.stringify(validLoginData)}`);
    }
    console.log('[PASS] Login successful, token returned.');

    // 7. Test Protected GET /api/auth/me
    console.log('\n[Test 7] Testing Protected GET /api/auth/me...');
    const meRes = await fetch(`${baseUrl}/me`, {
      headers: { Authorization: `Bearer ${clientToken}` }
    });
    const meData = await meRes.json();
    if (meRes.status !== 200 || meData.data?.user?.email !== 'stage4_client@test.com') {
      throw new Error(`GET /me failed: ${JSON.stringify(meData)}`);
    }
    console.log(`[PASS] GET /me retrieved profile for: ${meData.data.user.name} (${meData.data.user.email})`);

    // 8. Test Protected Route without Token
    console.log('\n[Test 8] Testing GET /api/auth/me without Token...');
    const noTokenRes = await fetch(`${baseUrl}/me`);
    if (noTokenRes.status !== 401) {
      throw new Error(`Expected 401 for missing token, got ${noTokenRes.status}`);
    }
    console.log('[PASS] Unauthenticated request rejected with 401 Unauthorized.');

    // 9. Role-Based Authorization Tests
    console.log('\n[Test 9] Testing Role-Based Authorization Guards...');

    // A: CLIENT accessing /client-only (Must Succeed 200)
    const clientOnClientRes = await fetch(`${baseUrl}/client-only`, {
      headers: { Authorization: `Bearer ${clientToken}` }
    });
    if (clientOnClientRes.status !== 200) {
      throw new Error(`Expected 200 for client on client-only, got ${clientOnClientRes.status}`);
    }
    console.log('[PASS] CLIENT token successfully accessed /api/auth/client-only (200 OK)');

    // B: FREELANCER accessing /client-only (Must Fail 403 Forbidden)
    const freelancerOnClientRes = await fetch(`${baseUrl}/client-only`, {
      headers: { Authorization: `Bearer ${freelancerToken}` }
    });
    if (freelancerOnClientRes.status !== 403) {
      throw new Error(`Expected 403 for freelancer on client-only, got ${freelancerOnClientRes.status}`);
    }
    console.log('[PASS] FREELANCER token correctly blocked from /api/auth/client-only (403 Forbidden)');

    // C: FREELANCER accessing /freelancer-only (Must Succeed 200)
    const freelancerOnFreelancerRes = await fetch(`${baseUrl}/freelancer-only`, {
      headers: { Authorization: `Bearer ${freelancerToken}` }
    });
    if (freelancerOnFreelancerRes.status !== 200) {
      throw new Error(`Expected 200 for freelancer on freelancer-only, got ${freelancerOnFreelancerRes.status}`);
    }
    console.log('[PASS] FREELANCER token successfully accessed /api/auth/freelancer-only (200 OK)');

    // D: CLIENT accessing /freelancer-only (Must Fail 403 Forbidden)
    const clientOnFreelancerRes = await fetch(`${baseUrl}/freelancer-only`, {
      headers: { Authorization: `Bearer ${clientToken}` }
    });
    if (clientOnFreelancerRes.status !== 403) {
      throw new Error(`Expected 403 for client on freelancer-only, got ${clientOnFreelancerRes.status}`);
    }
    console.log('[PASS] CLIENT token correctly blocked from /api/auth/freelancer-only (403 Forbidden)');

    // 10. Seed Demo Accounts for Interactive Testing
    console.log('\n[Test 10] Seeding standard demo accounts (client@example.com, freelancer@example.com)...');
    await User.create({
      name: 'Demo Client',
      email: 'client@example.com',
      password: 'Password123!',
      role: 'CLIENT',
      companyName: 'Acme Global Ventures'
    });

    await User.create({
      name: 'Demo Freelancer',
      email: 'freelancer@example.com',
      password: 'Password123!',
      role: 'FREELANCER',
      bio: 'Full-stack developer specialized in MERN and Socket.IO systems',
      skills: ['React', 'Node.js', 'MongoDB', 'Socket.IO', 'Tailwind CSS'],
      hourlyRate: 55
    });
    console.log('[PASS] Demo accounts seeded for UI instant login testing.');

    console.log('\n========================================================');
    console.log('   >>> ALL STAGE 4 AUTHENTICATION TESTS PASSED! <<<     ');
    console.log('========================================================');

  } catch (error) {
    console.error('\n[STAGE 4 TEST FAILURE]:', error);
    process.exitCode = 1;
  } finally {
    if (httpServer) {
      await new Promise((resolve) => httpServer.close(resolve));
    }
    await disconnectDB();
  }
}

testStage4();
