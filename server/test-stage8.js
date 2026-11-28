import http from 'http';
import { io as ClientSocket } from 'socket.io-client';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { User, Project, Proposal, Notification, ProjectEvent } from './models/index.js';
import { initSocket, resetSocketForTesting } from './sockets/socketHandler.js';
import { generateToken } from './utils/generateToken.js';

async function testStage8() {
  console.log('========================================================');
  console.log('    STAGE 8: REAL-TIME SOCKET.IO & NOTIFICATIONS SUITE   ');
  console.log('========================================================\n');

  let httpServer;
  let clientSocket;
  let freelancerSocket;
  const testPort = 5065;
  const serverUrl = `http://localhost:${testPort}`;
  const apiUrl = `${serverUrl}/api`;

  try {
    await connectDB();
    resetSocketForTesting();

    httpServer = http.createServer(app);
    initSocket(httpServer);
    await new Promise((resolve) => httpServer.listen(testPort, resolve));
    console.log(`[Test Server] HTTP & Socket.IO listening on port ${testPort}`);

    // Clean up previous stage 8 records
    await Project.deleteMany({ title: { $regex: /Stage 8/ } });
    await Notification.deleteMany({ message: { $regex: /Stage 8/ } });

    // Setup Test Users
    let clientUser = await User.findOne({ email: 'client@example.com' });
    if (!clientUser) {
      clientUser = await User.create({
        name: 'Demo Client',
        email: 'client@example.com',
        password: 'Password123!',
        role: 'CLIENT',
        companyName: 'Acme Marketplace'
      });
    }

    let freelancerUser = await User.findOne({ email: 'freelancer@example.com' });
    if (!freelancerUser) {
      freelancerUser = await User.create({
        name: 'Demo Freelancer',
        email: 'freelancer@example.com',
        password: 'Password123!',
        role: 'FREELANCER',
        skills: ['React', 'Node.js', 'Socket.IO'],
        hourlyRate: 50
      });
    }

    const clientToken = generateToken(clientUser);
    const freelancerToken = generateToken(freelancerUser);

    console.log('[Setup] Test users authenticated and tokens generated.');

    // 1. Test Handshake Rejection on Invalid Token
    console.log('\n[Test 1] Socket.IO Handshake rejects invalid JWT token...');
    const rejectedSocket = ClientSocket(serverUrl, {
      auth: { token: 'invalid.token.signature' },
      transports: ['websocket'],
      reconnection: false
    });

    const handshakeErrorPromise = new Promise((resolve) => {
      rejectedSocket.on('connect_error', (err) => {
        resolve(err.message);
      });
    });

    const errorMsg = await handshakeErrorPromise;
    rejectedSocket.disconnect();
    if (errorMsg.includes('Authentication error')) {
      console.log(`✓ Handshake correctly rejected: "${errorMsg}"`);
    } else {
      throw new Error(`Expected Authentication error, got: ${errorMsg}`);
    }

    // 2. Connect Authenticated Client Socket
    console.log('\n[Test 2] Connecting authenticated Client Socket...');
    clientSocket = ClientSocket(serverUrl, {
      auth: { token: clientToken },
      transports: ['websocket']
    });
    await new Promise((resolve, reject) => {
      clientSocket.on('connect', resolve);
      clientSocket.on('connect_error', reject);
    });
    console.log(`✓ Client Socket connected successfully (ID: ${clientSocket.id})`);

    // 3. Connect Authenticated Freelancer Socket
    console.log('\n[Test 3] Connecting authenticated Freelancer Socket...');
    freelancerSocket = ClientSocket(serverUrl, {
      auth: { token: freelancerToken },
      transports: ['websocket']
    });
    await new Promise((resolve, reject) => {
      freelancerSocket.on('connect', resolve);
      freelancerSocket.on('connect_error', reject);
    });
    console.log(`✓ Freelancer Socket connected successfully (ID: ${freelancerSocket.id})`);

    // 4. Test Ping / Pong Diagnostic
    console.log('\n[Test 4] Ping / Pong heartbeat test...');
    const pongData = await new Promise((resolve) => {
      clientSocket.emit('ping_server', { clientTime: Date.now() });
      clientSocket.on('pong_client', (data) => resolve(data));
    });
    if (pongData.userId === clientUser._id.toString()) {
      console.log(`✓ Ping/Pong verified with authenticated user ID: ${pongData.userId}`);
    } else {
      throw new Error(`Expected userId ${clientUser._id}, got ${pongData.userId}`);
    }

    // 5. Create OPEN Project
    const project = await Project.create({
      title: 'Stage 8: Real-Time Event Driven Dashboard',
      description: 'Need full-stack Socket.IO live notifications implementation for freelance workflow.',
      category: 'Web Development',
      skillsRequired: ['React', 'Node.js', 'Socket.IO'],
      budget: 1800,
      deadline: new Date(Date.now() + 14 * 86400000),
      status: 'OPEN',
      client: clientUser._id
    });
    console.log(`\n[Setup] Created test OPEN project: "${project.title}" (ID: ${project._id})`);

    // 6. Test Real-time "new_proposal" emission to Client
    console.log('\n[Test 5] Testing real-time "new_proposal" socket event emission...');
    const newProposalReceived = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Timed out waiting for new_proposal event')), 6000);
      clientSocket.on('new_proposal', (payload) => {
        clearTimeout(timeout);
        resolve(payload);
      });
    });

    // Freelancer submits proposal via REST API
    const submitRes = await fetch(`${apiUrl}/projects/${project._id}/proposals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${freelancerToken}`
      },
      body: JSON.stringify({
        bidAmount: 1750,
        estimatedDays: 10,
        coverLetter: 'I am ready to implement the real-time event pipeline with WebSocket tests.'
      })
    });
    const submitJson = await submitRes.json();
    if (submitRes.status !== 201) {
      throw new Error(`Proposal submission failed: ${JSON.stringify(submitJson)}`);
    }
    const propId = submitJson.data.proposal._id;

    // Await Socket.IO emission
    const proposalEventPayload = await newProposalReceived;
    console.log(`✓ Client received "new_proposal" in real time! Project Title: "${proposalEventPayload.projectTitle}"`);
    if (proposalEventPayload.proposal._id !== propId) {
      throw new Error(`Proposal ID mismatch in event: ${proposalEventPayload.proposal._id} vs ${propId}`);
    }

    // 7. Test Real-time "proposal_accepted" emission to Freelancer
    console.log('\n[Test 6] Testing real-time "proposal_accepted" socket event emission...');
    const proposalAcceptedReceived = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Timed out waiting for proposal_accepted event')), 6000);
      freelancerSocket.on('proposal_accepted', (payload) => {
        clearTimeout(timeout);
        resolve(payload);
      });
    });

    // Client accepts proposal via REST API
    const acceptRes = await fetch(`${apiUrl}/proposals/${propId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${clientToken}`
      },
      body: JSON.stringify({ status: 'ACCEPTED' })
    });
    const acceptJson = await acceptRes.json();
    if (acceptRes.status !== 200) {
      throw new Error(`Failed to accept proposal: ${JSON.stringify(acceptJson)}`);
    }

    const acceptedPayload = await proposalAcceptedReceived;
    console.log(`✓ Freelancer received "proposal_accepted" in real time! Notification: "${acceptedPayload.notification?.message}"`);

    // 8. Test Real-time "project_status_changed" emission
    console.log('\n[Test 7] Testing real-time "project_status_changed" event...');
    const statusChangedReceived = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Timed out waiting for project_status_changed event')), 6000);
      freelancerSocket.on('project_status_changed', (payload) => {
        clearTimeout(timeout);
        resolve(payload);
      });
    });

    // Client marks project COMPLETED
    const completeRes = await fetch(`${apiUrl}/projects/${project._id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${clientToken}`
      },
      body: JSON.stringify({ status: 'COMPLETED' })
    });
    const completeJson = await completeRes.json();
    if (completeRes.status !== 200) {
      throw new Error(`Failed to update project status: ${JSON.stringify(completeJson)}`);
    }

    const statusPayload = await statusChangedReceived;
    console.log(`✓ Freelancer received "project_status_changed" in real time: "${statusPayload.message}"`);

    // 9. Test Notification REST Endpoints
    console.log('\n[Test 8] Testing Notification REST APIs...');

    // GET /api/notifications
    const getNotifRes = await fetch(`${apiUrl}/notifications`, {
      headers: { Authorization: `Bearer ${freelancerToken}` }
    });
    const getNotifJson = await getNotifRes.json();
    if (getNotifRes.status !== 200 || !getNotifJson.data.notifications.length) {
      throw new Error(`Failed to fetch notifications: ${JSON.stringify(getNotifJson)}`);
    }
    console.log(`✓ Freelancer fetched ${getNotifJson.data.notifications.length} notification(s). Total unread: ${getNotifJson.data.unreadCount}`);

    const targetNotifId = getNotifJson.data.notifications[0]._id;

    // PATCH /api/notifications/:id/read
    const markOneRes = await fetch(`${apiUrl}/notifications/${targetNotifId}/read`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${freelancerToken}` }
    });
    const markOneJson = await markOneRes.json();
    if (markOneRes.status !== 200 || !markOneJson.data.notification.isRead) {
      throw new Error(`Failed to mark notification as read: ${JSON.stringify(markOneJson)}`);
    }
    console.log(`✓ Marked single notification ${targetNotifId} as read.`);

    // PATCH /api/notifications/read-all
    const markAllRes = await fetch(`${apiUrl}/notifications/read-all`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${freelancerToken}` }
    });
    const markAllJson = await markAllRes.json();
    if (markAllRes.status !== 200 || markAllJson.data.unreadCount !== 0) {
      throw new Error(`Failed to mark all as read: ${JSON.stringify(markAllJson)}`);
    }
    console.log(`✓ Marked all notifications as read. Remaining unreadCount: ${markAllJson.data.unreadCount}`);

    // GET /api/notifications/unread-count
    const unreadCountRes = await fetch(`${apiUrl}/notifications/unread-count`, {
      headers: { Authorization: `Bearer ${freelancerToken}` }
    });
    const unreadCountJson = await unreadCountRes.json();
    if (unreadCountRes.status !== 200 || unreadCountJson.data.unreadCount !== 0) {
      throw new Error(`Expected unreadCount 0, got ${JSON.stringify(unreadCountJson)}`);
    }
    console.log(`✓ Verified unread count API returns: ${unreadCountJson.data.unreadCount}`);

    // Cleanup test records
    await Project.deleteMany({ title: { $regex: /Stage 8/ } });
    await Proposal.deleteMany({ _id: propId });
    await Notification.deleteMany({ recipient: { $in: [clientUser._id, freelancerUser._id] } });
    await ProjectEvent.deleteMany({ project: project._id });
    console.log('\n[Cleanup] Successfully cleared Stage 8 test entities.');

    console.log('\n========================================================');
    console.log('       STAGE 8 REAL-TIME TESTS PASSED COMPLETELY!       ');
    console.log('========================================================');
  } catch (err) {
    console.error('\n❌ STAGE 8 TEST FAILED:', err);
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

testStage8();
