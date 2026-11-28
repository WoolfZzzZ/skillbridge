import http from 'http';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { User, Project, Proposal, Notification, ProjectEvent } from './models/index.js';
import { generateToken } from './utils/generateToken.js';

async function testStage9() {
  console.log('========================================================');
  console.log('       STAGE 9: CLIENT & FREELANCER DASHBOARDS SUITE     ');
  console.log('========================================================\n');

  let httpServer;
  const testPort = 5066;
  const baseUrl = `http://localhost:${testPort}/api`;

  try {
    await connectDB();
    httpServer = http.createServer(app);
    await new Promise((resolve) => httpServer.listen(testPort, resolve));
    console.log(`[Test Server] Listening on port ${testPort}`);

    // Setup Test Users
    let client = await User.findOne({ email: 'client@example.com' });
    if (!client) {
      client = await User.create({
        name: 'Demo Client',
        email: 'client@example.com',
        password: 'Password123!',
        role: 'CLIENT',
        companyName: 'Acme Marketplace'
      });
    }

    let freelancer = await User.findOne({ email: 'freelancer@example.com' });
    if (!freelancer) {
      freelancer = await User.create({
        name: 'Demo Freelancer',
        email: 'freelancer@example.com',
        password: 'Password123!',
        role: 'FREELANCER',
        skills: ['React', 'Node.js', 'MongoDB'],
        hourlyRate: 60
      });
    }

    const clientToken = generateToken(client);
    const freelancerToken = generateToken(freelancer);

    // Clean prior stage 9 test entities
    await Project.deleteMany({ title: { $regex: /Stage 9/ } });

    console.log('[Setup] Test users authenticated and tokens generated.');

    // 1. Seed diverse projects and proposals for dashboard verification
    console.log('\n[Setup] Seeding projects with different statuses...');

    // Project 1: OPEN
    const openProject = await Project.create({
      title: 'Stage 9: Open Cloud Migration',
      description: 'Looking for a cloud specialist to assist in AWS migration architecture.',
      category: 'DevOps & Cloud',
      skillsRequired: ['React', 'Node.js'],
      budget: 3000,
      deadline: new Date(Date.now() + 20 * 86400000),
      status: 'OPEN',
      client: client._id
    });

    // Project 2: IN_PROGRESS assigned to freelancer
    const inProgressProject = await Project.create({
      title: 'Stage 9: In-Progress Full-Stack App',
      description: 'Active contract currently being implemented by demo freelancer.',
      category: 'Web Development',
      skillsRequired: ['React', 'Node.js', 'MongoDB'],
      budget: 4500,
      deadline: new Date(Date.now() + 30 * 86400000),
      status: 'IN_PROGRESS',
      client: client._id,
      assignedFreelancer: freelancer._id
    });

    // Project 3: COMPLETED
    const completedProject = await Project.create({
      title: 'Stage 9: Completed Brand Redesign',
      description: 'Delivered project milestone for corporate rebranding asset set.',
      category: 'UI/UX Design',
      skillsRequired: ['Figma'],
      budget: 1500,
      deadline: new Date(Date.now() - 5 * 86400000),
      status: 'COMPLETED',
      client: client._id,
      assignedFreelancer: freelancer._id
    });

    // Seed proposal from freelancer on openProject
    const proposal = await Proposal.create({
      project: openProject._id,
      freelancer: freelancer._id,
      bidAmount: 2800,
      estimatedDays: 14,
      coverLetter: 'Excited about the AWS cloud migration project. Ready to deliver.',
      status: 'PENDING'
    });
    await Project.findByIdAndUpdate(openProject._id, { $inc: { proposalsCount: 1 } });

    // Seed activity event
    await ProjectEvent.create({
      project: openProject._id,
      actor: client._id,
      action: 'PROJECT_CREATED',
      metadata: { budget: 3000 }
    });

    console.log('✓ Seeding complete: 1 OPEN, 1 IN_PROGRESS, 1 COMPLETED, 1 Proposal, 1 Event.');

    // 2. Test Client Dashboard API
    console.log('\n[Test 1] Testing Client Dashboard (GET /api/dashboard/client)...');
    const clientDashRes = await fetch(`${baseUrl}/dashboard/client`, {
      headers: { Authorization: `Bearer ${clientToken}` }
    });
    const clientDashJson = await clientDashRes.json();

    if (clientDashRes.status !== 200 || !clientDashJson.success) {
      throw new Error(`Client dashboard failed: ${JSON.stringify(clientDashJson)}`);
    }

    const cData = clientDashJson.data;
    console.log('✓ Client Dashboard Response Received:');
    console.log(`   - Total Projects: ${cData.metrics.totalProjects}`);
    console.log(`   - Open Projects: ${cData.metrics.openProjects}`);
    console.log(`   - Active Projects: ${cData.metrics.activeProjects}`);
    console.log(`   - Completed Projects: ${cData.metrics.completedProjects}`);
    console.log(`   - Total Proposals Received: ${cData.metrics.totalProposalsReceived}`);
    console.log(`   - Recent Projects List Length: ${cData.recentProjects.length}`);
    console.log(`   - Recent Proposals List Length: ${cData.recentProposals.length}`);
    console.log(`   - Recent Events List Length: ${cData.recentEvents.length}`);

    if (cData.metrics.totalProjects < 3) {
      throw new Error(`Expected at least 3 total projects, got ${cData.metrics.totalProjects}`);
    }
    if (cData.metrics.openProjects < 1) {
      throw new Error(`Expected at least 1 open project, got ${cData.metrics.openProjects}`);
    }
    if (cData.metrics.activeProjects < 1) {
      throw new Error(`Expected at least 1 active project, got ${cData.metrics.activeProjects}`);
    }

    // 3. Test Freelancer Dashboard API
    console.log('\n[Test 2] Testing Freelancer Dashboard (GET /api/dashboard/freelancer)...');
    const freeDashRes = await fetch(`${baseUrl}/dashboard/freelancer`, {
      headers: { Authorization: `Bearer ${freelancerToken}` }
    });
    const freeDashJson = await freeDashRes.json();

    if (freeDashRes.status !== 200 || !freeDashJson.success) {
      throw new Error(`Freelancer dashboard failed: ${JSON.stringify(freeDashJson)}`);
    }

    const fData = freeDashJson.data;
    console.log('✓ Freelancer Dashboard Response Received:');
    console.log(`   - Total Proposals: ${fData.metrics.totalProposals}`);
    console.log(`   - Pending Proposals: ${fData.metrics.pendingProposals}`);
    console.log(`   - Active Projects (Contracts): ${fData.metrics.activeProjects}`);
    console.log(`   - Completed Projects: ${fData.metrics.completedProjects}`);
    console.log(`   - Active Projects List Length: ${fData.activeProjects.length}`);
    console.log(`   - Recommended Projects Count: ${fData.recommendedProjects.length}`);

    if (fData.metrics.activeProjects < 1) {
      throw new Error(`Expected at least 1 active project for freelancer, got ${fData.metrics.activeProjects}`);
    }
    if (fData.activeProjects.length < 1) {
      throw new Error(`Expected activeProjects list to contain assigned in-progress project`);
    }
    if (fData.recommendedProjects.length < 1) {
      throw new Error(`Expected recommendedProjects to match skills [React, Node.js]`);
    }

    // 4. Role Authorization: Freelancer cannot access Client Dashboard
    console.log('\n[Test 3] Role Authorization: Freelancer accessing Client Dashboard...');
    const blockFreelancerRes = await fetch(`${baseUrl}/dashboard/client`, {
      headers: { Authorization: `Bearer ${freelancerToken}` }
    });
    if (blockFreelancerRes.status === 403) {
      console.log('✓ Correctly rejected with 403 Forbidden for Freelancer role');
    } else {
      throw new Error(`Expected 403 Forbidden, got ${blockFreelancerRes.status}`);
    }

    // 5. Role Authorization: Client cannot access Freelancer Dashboard
    console.log('\n[Test 4] Role Authorization: Client accessing Freelancer Dashboard...');
    const blockClientRes = await fetch(`${baseUrl}/dashboard/freelancer`, {
      headers: { Authorization: `Bearer ${clientToken}` }
    });
    if (blockClientRes.status === 403) {
      console.log('✓ Correctly rejected with 403 Forbidden for Client role');
    } else {
      throw new Error(`Expected 403 Forbidden, got ${blockClientRes.status}`);
    }

    // Clean up test records
    await Project.deleteMany({ title: { $regex: /Stage 9/ } });
    await Proposal.deleteMany({ _id: proposal._id });
    await ProjectEvent.deleteMany({ project: { $in: [openProject._id, inProgressProject._id, completedProject._id] } });
    console.log('\n[Cleanup] Successfully cleaned up Stage 9 test entities.');

    console.log('\n========================================================');
    console.log('       STAGE 9 DASHBOARDS TESTS PASSED COMPLETELY!      ');
    console.log('========================================================');
  } catch (err) {
    console.error('\n❌ STAGE 9 TEST FAILED:', err);
    process.exitCode = 1;
  } finally {
    if (httpServer) {
      await new Promise((resolve) => httpServer.close(resolve));
    }
    await disconnectDB();
  }
}

testStage9();
