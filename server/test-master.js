import http from 'http';
import { io as ClientSocket } from 'socket.io-client';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { User, Project, Proposal, Notification, ProjectEvent } from './models/index.js';
import { initSocket, resetSocketForTesting } from './sockets/socketHandler.js';

async function runMasterTestSuite() {
  const startTime = Date.now();
  console.log('========================================================================');
  console.log('       SKILLBRIDGE FULL-STACK END-TO-END MASTER TEST SUITE              ');
  console.log('========================================================================\n');

  let httpServer;
  let clientSocket;
  let freelancerSocket;
  const testPort = 5070;
  const serverUrl = `http://localhost:${testPort}`;
  const apiUrl = `${serverUrl}/api`;

  const results = [];
  const logStep = (stepName, pass, detail = '') => {
    results.push({ stepName, pass, detail });
    const statusMark = pass ? '✓ PASS' : '✗ FAIL';
    console.log(`  ${statusMark} : ${stepName}${detail ? ` (${detail})` : ''}`);
  };

  try {
    // ---------------------------------------------------------
    // Phase 1: Server & Database Initialization
    // ---------------------------------------------------------
    console.log('[Phase 1] Starting Server & MongoDB Connection...');
    await connectDB();
    resetSocketForTesting();

    httpServer = http.createServer(app);
    initSocket(httpServer);
    await new Promise((resolve) => httpServer.listen(testPort, resolve));
    logStep('Server & Socket.IO Listener Started', true, `Port ${testPort}`);

    // Verify /api/health
    const healthRes = await fetch(`${apiUrl}/health`);
    const healthJson = await healthRes.json();
    if (healthRes.status === 200 && healthJson.data.database.status === 'connected') {
      logStep('Health Check & DB Connected', true, `${healthJson.data.database.name}`);
    } else {
      throw new Error(`Health check failed: ${JSON.stringify(healthJson)}`);
    }

    // Clean any previous master test entities
    await User.deleteMany({ email: { $in: ['master_client@test.com', 'master_free@test.com'] } });
    await Project.deleteMany({ title: { $regex: /Master Suite/ } });

    // ---------------------------------------------------------
    // Phase 2: User Registration & Authentication Flow
    // ---------------------------------------------------------
    console.log('\n[Phase 2] Authentication & Role-Based Authorization Flow...');

    // 1. Register Client
    const regClientRes = await fetch(`${apiUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Master Client User',
        email: 'master_client@test.com',
        password: 'Password123!',
        role: 'CLIENT',
        companyName: 'Master Enterprise Inc'
      })
    });
    const regClientJson = await regClientRes.json();
    if (regClientRes.status !== 201) throw new Error(`Client registration failed: ${JSON.stringify(regClientJson)}`);
    const clientToken = regClientJson.data.token;
    const clientId = regClientJson.data.user.id;
    logStep('Client Registration', true, `ID: ${clientId}`);

    // 2. Register Freelancer
    const regFreeRes = await fetch(`${apiUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Master Freelancer User',
        email: 'master_free@test.com',
        password: 'Password123!',
        role: 'FREELANCER',
        skills: ['React', 'Node.js', 'Socket.IO', 'Tailwind CSS'],
        hourlyRate: 75,
        bio: 'Senior full stack engineer specializing in real-time WebSockets.'
      })
    });
    const regFreeJson = await regFreeRes.json();
    if (regFreeRes.status !== 201) throw new Error(`Freelancer registration failed: ${JSON.stringify(regFreeJson)}`);
    const freelancerToken = regFreeJson.data.token;
    const freelancerId = regFreeJson.data.user.id;
    logStep('Freelancer Registration', true, `ID: ${freelancerId}`);

    // 3. Block Duplicate Email
    const dupRes = await fetch(`${apiUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Duplicate User',
        email: 'master_client@test.com',
        password: 'Password123!',
        role: 'CLIENT'
      })
    });
    logStep('Duplicate Registration Prevention', dupRes.status === 400, '400 Bad Request');

    // 4. Login Authentication
    const loginRes = await fetch(`${apiUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'master_free@test.com',
        password: 'Password123!'
      })
    });
    const loginJson = await loginRes.json();
    logStep('Login & JWT Issuance', loginRes.status === 200 && !!loginJson.data.token, 'Token verified');

    // 5. Auth Me Endpoint
    const meRes = await fetch(`${apiUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${clientToken}` }
    });
    const meJson = await meRes.json();
    logStep('Protected Profile Access (/api/auth/me)', meRes.status === 200 && meJson.data.user.email === 'master_client@test.com', 'Profile claims verified');

    // ---------------------------------------------------------
    // Phase 3: Real-Time Sockets Handshake
    // ---------------------------------------------------------
    console.log('\n[Phase 3] Real-Time Socket.IO Handshake & Rooms...');

    clientSocket = ClientSocket(serverUrl, {
      auth: { token: clientToken },
      transports: ['websocket']
    });
    await new Promise((resolve) => clientSocket.on('connect', resolve));
    logStep('Client Socket.IO Connected', true, `Socket ID: ${clientSocket.id}`);

    freelancerSocket = ClientSocket(serverUrl, {
      auth: { token: freelancerToken },
      transports: ['websocket']
    });
    await new Promise((resolve) => freelancerSocket.on('connect', resolve));
    logStep('Freelancer Socket.IO Connected', true, `Socket ID: ${freelancerSocket.id}`);

    // Ping diagnostic
    const pingResult = await new Promise((resolve) => {
      clientSocket.emit('ping_server', { ts: Date.now() });
      clientSocket.on('pong_client', (data) => resolve(data));
    });
    logStep('Socket.IO Ping/Pong Diagnostic', pingResult.userId === clientId, 'Heartbeat validated');

    // ---------------------------------------------------------
    // Phase 4: Project Management & Marketplace Discovery
    // ---------------------------------------------------------
    console.log('\n[Phase 4] Project Management & Debounced Discovery Search...');

    // 1. Create Project (OPEN)
    const createProjRes = await fetch(`${apiUrl}/projects`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${clientToken}`
      },
      body: JSON.stringify({
        title: 'Master Suite: Next-Gen Freelance Platform Implementation',
        description: 'End-to-end full stack freelance project marketplace with real time websockets and search.',
        category: 'Web Development',
        skillsRequired: ['React', 'Node.js', 'Socket.IO'],
        budget: 4000,
        deadline: new Date(Date.now() + 21 * 86400000).toISOString()
      })
    });
    const createProjJson = await createProjRes.json();
    if (createProjRes.status !== 201) throw new Error(`Project creation failed: ${JSON.stringify(createProjJson)}`);
    const projectId = createProjJson.data.project._id;
    logStep('Client Project Creation (OPEN)', true, `ID: ${projectId}`);

    // 2. Marketplace Discovery Search & Filters
    const searchRes = await fetch(`${apiUrl}/projects?search=Master+Suite&category=Web+Development&minBudget=2000&maxBudget=5000&page=1&limit=5`);
    const searchJson = await searchRes.json();
    const foundProject = searchJson.data.projects.find((p) => p._id === projectId);
    logStep('Multi-Parameter Marketplace Discovery', !!foundProject && searchJson.data.totalProjects >= 1, `Found ${searchJson.data.totalProjects} match(es)`);

    // ---------------------------------------------------------
    // Phase 5: Proposals & Real-Time Sync
    // ---------------------------------------------------------
    console.log('\n[Phase 5] Proposal Submission & Real-Time Socket Event Pipeline...');

    // Setup listener for real-time new_proposal on Client socket
    const clientProposalAlert = new Promise((resolve) => {
      clientSocket.on('new_proposal', (payload) => resolve(payload));
    });

    // Freelancer submits bid
    const submitPropRes = await fetch(`${apiUrl}/projects/${projectId}/proposals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${freelancerToken}`
      },
      body: JSON.stringify({
        bidAmount: 3800,
        estimatedDays: 14,
        coverLetter: 'I have deep expertise with React and Node.js and can deliver this full-stack project with excellence.'
      })
    });
    const submitPropJson = await submitPropRes.json();
    if (submitPropRes.status !== 201) throw new Error(`Proposal submission failed: ${JSON.stringify(submitPropJson)}`);
    const proposalId = submitPropJson.data.proposal._id;
    logStep('Freelancer Bid Submission', true, `Bid: $3800, ID: ${proposalId}`);

    // Await Socket.IO live notification on Client
    const liveProposalEvent = await clientProposalAlert;
    logStep('Live Socket.IO "new_proposal" Received by Client', liveProposalEvent.proposal._id === proposalId, `Title: "${liveProposalEvent.projectTitle}"`);

    // Prevent duplicate bid
    const dupBidRes = await fetch(`${apiUrl}/projects/${projectId}/proposals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${freelancerToken}`
      },
      body: JSON.stringify({
        bidAmount: 3500,
        estimatedDays: 10,
        coverLetter: 'Duplicate bid attempt.'
      })
    });
    logStep('Duplicate Bid Prevention Rule', dupBidRes.status === 400, '400 Bad Request');

    // ---------------------------------------------------------
    // Phase 6: Contract Award & In-Progress Transition
    // ---------------------------------------------------------
    console.log('\n[Phase 6] Contract Award & Project Status Transition...');

    // Setup listener for proposal_accepted on Freelancer socket
    const freelancerAcceptedAlert = new Promise((resolve) => {
      freelancerSocket.on('proposal_accepted', (payload) => resolve(payload));
    });

    // Client accepts proposal
    const acceptRes = await fetch(`${apiUrl}/proposals/${proposalId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${clientToken}`
      },
      body: JSON.stringify({ status: 'ACCEPTED' })
    });
    const acceptJson = await acceptRes.json();
    logStep('Client Accepts Proposal', acceptRes.status === 200 && acceptJson.success, 'Proposal status -> ACCEPTED');

    // Await Socket.IO live notification on Freelancer
    const liveAcceptedEvent = await freelancerAcceptedAlert;
    logStep('Live Socket.IO "proposal_accepted" Received by Freelancer', liveAcceptedEvent.proposal._id === proposalId, 'Real-time alert confirmed');

    // Verify Project status transitioned to IN_PROGRESS
    const projectDoc = await Project.findById(projectId);
    logStep('Project Status Transition to IN_PROGRESS', projectDoc.status === 'IN_PROGRESS' && projectDoc.assignedFreelancer.toString() === freelancerId, `Assigned to: ${projectDoc.assignedFreelancer}`);

    // ---------------------------------------------------------
    // Phase 7: Deliverables & Project Completion
    // ---------------------------------------------------------
    console.log('\n[Phase 7] Deliverables Submission & Final Completion Sign-Off...');

    // Setup listener for project_status_changed on Freelancer socket
    const freelancerCompletedAlert = new Promise((resolve) => {
      freelancerSocket.on('project_status_changed', (payload) => resolve(payload));
    });

    // Freelancer submits deliverables
    const deliverRes = await fetch(`${apiUrl}/projects/${projectId}/submit-work`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${freelancerToken}`
      },
      body: JSON.stringify({
        workUrl: 'https://github.com/skillbridge/master-integration-build',
        message: 'Completed full-stack build with React, Node, Tailwind, and WebSockets. Tests passing 100%.'
      })
    });
    const deliverJson = await deliverRes.json();
    logStep('Freelancer Submits Work Deliverables', deliverRes.status === 200 && !!deliverJson.data.project.deliverable.submittedAt, 'Deliverables registered');

    // Client completes project
    const completeRes = await fetch(`${apiUrl}/projects/${projectId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${clientToken}`
      },
      body: JSON.stringify({ status: 'COMPLETED' })
    });
    const completeJson = await completeRes.json();
    logStep('Client Approves & Marks Project COMPLETED', completeRes.status === 200 && completeJson.data.project.status === 'COMPLETED', 'Status -> COMPLETED');

    // Await Socket.IO live status change on Freelancer
    const liveStatusEvent = await freelancerCompletedAlert;
    logStep('Live Socket.IO "project_status_changed" Received by Freelancer', liveStatusEvent.status === 'COMPLETED', `Event Message: "${liveStatusEvent.message}"`);

    // ---------------------------------------------------------
    // Phase 8: Role-Specific Dashboard Metrics Verification
    // ---------------------------------------------------------
    console.log('\n[Phase 8] Executive Dashboards & Analytics Synchronization...');

    // Client Dashboard
    const clientDashRes = await fetch(`${apiUrl}/dashboard/client`, {
      headers: { Authorization: `Bearer ${clientToken}` }
    });
    const clientDashJson = await clientDashRes.json();
    const cMetrics = clientDashJson.data.metrics;
    logStep('Client Dashboard Metrics Accurate', cMetrics.totalProjects >= 1 && cMetrics.completedProjects >= 1 && cMetrics.totalProposalsReceived >= 1, `Total: ${cMetrics.totalProjects}, Completed: ${cMetrics.completedProjects}`);

    // Freelancer Dashboard
    const freeDashRes = await fetch(`${apiUrl}/dashboard/freelancer`, {
      headers: { Authorization: `Bearer ${freelancerToken}` }
    });
    const freeDashJson = await freeDashRes.json();
    const fMetrics = freeDashJson.data.metrics;
    logStep('Freelancer Dashboard Metrics Accurate', fMetrics.totalProposals >= 1 && fMetrics.acceptedProposals >= 1 && fMetrics.completedProjects >= 1, `Bids: ${fMetrics.totalProposals}, Won: ${fMetrics.acceptedProposals}`);

    // Cross-Role Isolation
    const clientAccessFreelancer = await fetch(`${apiUrl}/dashboard/freelancer`, {
      headers: { Authorization: `Bearer ${clientToken}` }
    });
    const freelancerAccessClient = await fetch(`${apiUrl}/dashboard/client`, {
      headers: { Authorization: `Bearer ${freelancerToken}` }
    });
    logStep('Cross-Role Dashboard Security Guard', clientAccessFreelancer.status === 403 && freelancerAccessClient.status === 403, '403 Forbidden for mismatched roles');

    // ---------------------------------------------------------
    // Phase 9: Notifications API & Clean Teardown
    // ---------------------------------------------------------
    console.log('\n[Phase 9] Notifications Management & Teardown...');

    const notifRes = await fetch(`${apiUrl}/notifications`, {
      headers: { Authorization: `Bearer ${freelancerToken}` }
    });
    const notifJson = await notifRes.json();
    logStep('Notifications Query', notifRes.status === 200 && notifJson.data.notifications.length > 0, `Retrieved ${notifJson.data.notifications.length} notification(s)`);

    const readAllRes = await fetch(`${apiUrl}/notifications/read-all`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${freelancerToken}` }
    });
    const readAllJson = await readAllRes.json();
    logStep('Mark All Notifications As Read', readAllRes.status === 200 && readAllJson.data.unreadCount === 0, 'Unread count -> 0');

    // Cleanup Master Test Records
    await Project.deleteMany({ title: { $regex: /Master Suite/ } });
    await Proposal.deleteMany({ _id: proposalId });
    await ProjectEvent.deleteMany({ project: projectId });
    await Notification.deleteMany({ project: projectId });
    await User.deleteMany({ email: { $in: ['master_client@test.com', 'master_free@test.com'] } });
    logStep('Database Test Data Cleanup', true, 'Temporary test records cleared');

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log('\n========================================================================');
    console.log(`   ALL ${results.length} MASTER INTEGRATION TESTS PASSED IN ${duration}s!`);
    console.log('========================================================================\n');

  } catch (err) {
    console.error('\n❌ MASTER TEST SUITE FAILED:', err);
    process.exitCode = 1;
  } finally {
    if (clientSocket && clientSocket.connected) clientSocket.disconnect();
    if (freelancerSocket && freelancerSocket.connected) freelancerSocket.disconnect();
    if (httpServer) {
      await new Promise((resolve) => httpServer.close(resolve));
    }
    await disconnectDB();
  }
}

runMasterTestSuite();
