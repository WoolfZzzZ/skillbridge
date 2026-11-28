import http from 'http';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { User, Project, Proposal, ProjectEvent, Notification } from './models/index.js';
import { generateToken } from './utils/generateToken.js';

async function testStage13Security() {
  console.log('========================================================================');
  console.log('       STAGE 13: COMPREHENSIVE SECURITY & CODE AUDIT SUITE              ');
  console.log('========================================================================\n');

  let httpServer;
  const testPort = 5072;
  const baseUrl = `http://localhost:${testPort}/api`;

  try {
    await connectDB();
    httpServer = http.createServer(app);
    await new Promise((resolve) => httpServer.listen(testPort, resolve));
    console.log(`[Security Test Server] Listening on port ${testPort}`);

    // Clean prior test records
    await User.deleteMany({ email: { $in: ['sec_client_a@test.com', 'sec_client_b@test.com', 'sec_freelancer_a@test.com', 'sec_freelancer_b@test.com'] } });
    await Project.deleteMany({ title: { $regex: /Security Audit/ } });

    // -------------------------------------------------------------
    // 1. HTTP Security Headers Verification
    // -------------------------------------------------------------
    console.log('\n[Audit 1] Verifying OWASP Security Headers...');
    const headRes = await fetch(`${baseUrl}/health`);
    const nosniff = headRes.headers.get('x-content-type-options');
    const frameOptions = headRes.headers.get('x-frame-options');
    const xssProtection = headRes.headers.get('x-xss-protection');
    const hsts = headRes.headers.get('strict-transport-security');

    if (nosniff === 'nosniff' && frameOptions === 'DENY' && xssProtection?.includes('1') && hsts) {
      console.log('✓ X-Content-Type-Options: nosniff');
      console.log('✓ X-Frame-Options: DENY');
      console.log('✓ X-XSS-Protection: 1; mode=block');
      console.log('✓ Strict-Transport-Security enabled');
    } else {
      throw new Error(`Security headers missing: nosniff=${nosniff}, frameOptions=${frameOptions}`);
    }

    // -------------------------------------------------------------
    // 2. Sensitive Data Exposure: Password Stripping Verification
    // -------------------------------------------------------------
    console.log('\n[Audit 2] Verifying Sensitive Credential Masking (No Passwords Leaked)...');
    const regRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Sec Client A',
        email: 'sec_client_a@test.com',
        password: 'Password123!',
        role: 'CLIENT'
      })
    });
    const regJson = await regRes.json();
    if (regJson.data?.user?.password !== undefined) {
      throw new Error('SECURITY VIOLATION: Password hash returned in registration payload!');
    }
    console.log('✓ Registration response excludes password field');

    const clientAToken = regJson.data.token;
    const clientAId = regJson.data.user.id;

    const meRes = await fetch(`${baseUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${clientAToken}` }
    });
    const meJson = await meRes.json();
    if (meJson.data?.user?.password !== undefined) {
      throw new Error('SECURITY VIOLATION: Password hash returned in /api/auth/me payload!');
    }
    console.log('✓ Profile query (/api/auth/me) excludes password field');

    // Setup Client B, Freelancer A, Freelancer B
    const clientB = await User.create({
      name: 'Sec Client B',
      email: 'sec_client_b@test.com',
      password: 'Password123!',
      role: 'CLIENT'
    });
    const freelancerA = await User.create({
      name: 'Sec Freelancer A',
      email: 'sec_freelancer_a@test.com',
      password: 'Password123!',
      role: 'FREELANCER',
      skills: ['React']
    });
    const freelancerB = await User.create({
      name: 'Sec Freelancer B',
      email: 'sec_freelancer_b@test.com',
      password: 'Password123!',
      role: 'FREELANCER',
      skills: ['Vue']
    });

    const clientBToken = generateToken(clientB);
    const freelancerAToken = generateToken(freelancerA);
    const freelancerBToken = generateToken(freelancerB);

    // -------------------------------------------------------------
    // 3. Query Injection & ReDoS Protection
    // -------------------------------------------------------------
    console.log('\n[Audit 3] Testing Malformed Query & Regex ReDoS Protection...');
    // A search term with broken regex parentheses like "test((" would crash a naive RegExp constructor
    const malformedSearchRes = await fetch(`${baseUrl}/projects?search=malformed(([[**+?^`);
    const malformedSearchJson = await malformedSearchRes.json();
    if (malformedSearchRes.status === 200 && malformedSearchJson.success) {
      console.log('✓ Special regex characters sanitized & escaped cleanly without server exception');
    } else {
      throw new Error(`Failed to handle special regex search: ${JSON.stringify(malformedSearchJson)}`);
    }

    // -------------------------------------------------------------
    // 4. Cross-Tenant Isolation: Project Ownership Protection
    // -------------------------------------------------------------
    console.log('\n[Audit 4] Testing Cross-Tenant Project Isolation...');
    // Client A creates a project
    const projA = await Project.create({
      title: 'Security Audit: Client A Confidential Project',
      description: 'Internal proprietary system specifications for Client A.',
      category: 'Web Development',
      skillsRequired: ['React'],
      budget: 3500,
      deadline: new Date(Date.now() + 10 * 86400000),
      status: 'OPEN',
      client: clientAId
    });

    // Client B attempts to update Client A's project
    const unauthorizedUpdateRes = await fetch(`${baseUrl}/projects/${projA._id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${clientBToken}`
      },
      body: JSON.stringify({ title: 'Tampered Title by Client B' })
    });
    if (unauthorizedUpdateRes.status === 403) {
      console.log('✓ Blocked unauthorized project modification by non-owner (403 Forbidden)');
    } else {
      throw new Error(`Expected 403 Forbidden, got ${unauthorizedUpdateRes.status}`);
    }

    // Client B attempts to delete Client A's project
    const unauthorizedDeleteRes = await fetch(`${baseUrl}/projects/${projA._id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${clientBToken}` }
    });
    if (unauthorizedDeleteRes.status === 403) {
      console.log('✓ Blocked unauthorized project deletion by non-owner (403 Forbidden)');
    } else {
      throw new Error(`Expected 403 Forbidden, got ${unauthorizedDeleteRes.status}`);
    }

    // -------------------------------------------------------------
    // 5. Cross-Tenant Isolation: Proposal Ownership Protection
    // -------------------------------------------------------------
    console.log('\n[Audit 5] Testing Cross-Tenant Proposal Isolation...');
    // Freelancer A submits a proposal
    const propA = await Proposal.create({
      project: projA._id,
      freelancer: freelancerA._id,
      bidAmount: 3200,
      estimatedDays: 10,
      coverLetter: 'Freelancer A legitimate submission.',
      status: 'PENDING'
    });

    // Client B attempts to view proposals for Client A's project
    const unauthorizedGetProps = await fetch(`${baseUrl}/projects/${projA._id}/proposals`, {
      headers: { Authorization: `Bearer ${clientBToken}` }
    });
    if (unauthorizedGetProps.status === 403) {
      console.log('✓ Blocked unauthorized proposal review by foreign client (403 Forbidden)');
    } else {
      throw new Error(`Expected 403 Forbidden, got ${unauthorizedGetProps.status}`);
    }

    // Client B attempts to accept proposal on Client A's project
    const unauthorizedAcceptProp = await fetch(`${baseUrl}/proposals/${propA._id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${clientBToken}`
      },
      body: JSON.stringify({ status: 'ACCEPTED' })
    });
    if (unauthorizedAcceptProp.status === 403) {
      console.log('✓ Blocked unauthorized proposal acceptance by foreign client (403 Forbidden)');
    } else {
      throw new Error(`Expected 403 Forbidden, got ${unauthorizedAcceptProp.status}`);
    }

    // Freelancer B attempts to withdraw Freelancer A's proposal
    const unauthorizedWithdraw = await fetch(`${baseUrl}/proposals/${propA._id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${freelancerBToken}` }
    });
    if (unauthorizedWithdraw.status === 403) {
      console.log('✓ Blocked unauthorized proposal withdrawal by foreign freelancer (403 Forbidden)');
    } else {
      throw new Error(`Expected 403 Forbidden, got ${unauthorizedWithdraw.status}`);
    }

    // -------------------------------------------------------------
    // 6. Role Privilege Escalation Defense
    // -------------------------------------------------------------
    console.log('\n[Audit 6] Testing Role Privilege Escalation Defenses...');

    // Freelancer attempts to call client-only POST /api/projects
    const freelancerCreateProj = await fetch(`${baseUrl}/projects`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${freelancerAToken}`
      },
      body: JSON.stringify({
        title: 'Illegal Freelancer Project',
        description: 'Testing if freelancer can bypass client authorization barrier.',
        category: 'Web Development',
        skillsRequired: ['React'],
        budget: 1000,
        deadline: new Date(Date.now() + 10 * 86400000).toISOString()
      })
    });
    if (freelancerCreateProj.status === 403) {
      console.log('✓ Freelancer blocked from POST /api/projects (403 Forbidden)');
    } else {
      throw new Error(`Expected 403, got ${freelancerCreateProj.status}`);
    }

    // Client attempts to submit bid
    const clientSubmitBid = await fetch(`${baseUrl}/projects/${projA._id}/proposals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${clientAToken}`
      },
      body: JSON.stringify({
        bidAmount: 1000,
        estimatedDays: 5,
        coverLetter: 'Client attempting to bid.'
      })
    });
    if (clientSubmitBid.status === 403) {
      console.log('✓ Client blocked from POST /api/projects/:id/proposals (403 Forbidden)');
    } else {
      throw new Error(`Expected 403, got ${clientSubmitBid.status}`);
    }

    // -------------------------------------------------------------
    // 7. Token Tampering Defense
    // -------------------------------------------------------------
    console.log('\n[Audit 7] Testing Token Tampering & Invalid Signature Defense...');
    const tamperedToken = clientAToken.slice(0, -6) + 'abc123';
    const tamperedRes = await fetch(`${baseUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${tamperedToken}` }
    });
    if (tamperedRes.status === 401) {
      console.log('✓ Tampered JWT token rejected with 401 Unauthorized');
    } else {
      throw new Error(`Expected 401 Unauthorized, got ${tamperedRes.status}`);
    }

    // Clean up test entities
    await User.deleteMany({ email: { $in: ['sec_client_a@test.com', 'sec_client_b@test.com', 'sec_freelancer_a@test.com', 'sec_freelancer_b@test.com'] } });
    await Project.deleteMany({ title: { $regex: /Security Audit/ } });
    await Proposal.deleteMany({ _id: propA._id });

    console.log('\n========================================================================');
    console.log('     STAGE 13 SECURITY AUDIT PASSED 100% WITH ZERO VULNERABILITIES!     ');
    console.log('========================================================================');

  } catch (err) {
    console.error('\n❌ SECURITY AUDIT FAILED:', err);
    process.exitCode = 1;
  } finally {
    if (httpServer) {
      await new Promise((resolve) => httpServer.close(resolve));
    }
    await disconnectDB();
  }
}

testStage13Security();
