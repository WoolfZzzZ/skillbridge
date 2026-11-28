import http from 'http';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { User, Project, Proposal, Notification, ProjectEvent } from './models/index.js';
import { generateToken } from './utils/generateToken.js';

async function testStage10() {
  console.log('========================================================');
  console.log('   STAGE 10: PROJECT TRACKING & WORKFLOW TEST SUITE     ');
  console.log('========================================================\n');

  let httpServer;
  const testPort = 5067;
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
        skills: ['React', 'Node.js'],
        hourlyRate: 60
      });
    }

    let rogueFreelancer = await User.findOne({ email: 'rogue@test.com' });
    if (!rogueFreelancer) {
      rogueFreelancer = await User.create({
        name: 'Rogue Freelancer',
        email: 'rogue@test.com',
        password: 'Password123!',
        role: 'FREELANCER',
        skills: ['Python']
      });
    }

    const clientToken = generateToken(client);
    const freelancerToken = generateToken(freelancer);
    const rogueToken = generateToken(rogueFreelancer);

    // Clean prior stage 10 test records
    await Project.deleteMany({ title: { $regex: /Stage 10/ } });

    console.log('[Setup] Test users authenticated and previous test state cleaned.');

    // 1. Client creates a project (OPEN)
    console.log('\n[Test 1] Client creates a new project (OPEN)...');
    const createRes = await fetch(`${baseUrl}/projects`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${clientToken}`
      },
      body: JSON.stringify({
        title: 'Stage 10: E-Commerce Payment Gateway Integration',
        description: 'Implement a Stripe and PayPal checkout integration with webhook verification.',
        category: 'Backend & API',
        skillsRequired: ['Node.js', 'Express', 'Stripe'],
        budget: 2000,
        deadline: new Date(Date.now() + 15 * 86400000).toISOString()
      })
    });
    const createJson = await createRes.json();
    if (createRes.status !== 201 || !createJson.success) {
      throw new Error(`Failed to create project: ${JSON.stringify(createJson)}`);
    }
    const projectId = createJson.data.project._id;
    console.log(`✓ Project created with ID: ${projectId}, status: ${createJson.data.project.status}`);

    // 2. Freelancer submits proposal
    console.log('\n[Test 2] Freelancer submits proposal...');
    const propRes = await fetch(`${baseUrl}/projects/${projectId}/proposals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${freelancerToken}`
      },
      body: JSON.stringify({
        bidAmount: 1900,
        estimatedDays: 7,
        coverLetter: 'I have integrated Stripe and PayPal checkout webhooks in over a dozen production systems.'
      })
    });
    const propJson = await propRes.json();
    if (propRes.status !== 201) throw new Error(`Proposal failed: ${JSON.stringify(propJson)}`);
    const proposalId = propJson.data.proposal._id;
    console.log(`✓ Proposal submitted with ID: ${proposalId}`);

    // 3. Client accepts proposal -> Transition to IN_PROGRESS
    console.log('\n[Test 3] Client accepts proposal -> Transition to IN_PROGRESS...');
    const acceptRes = await fetch(`${baseUrl}/proposals/${proposalId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${clientToken}`
      },
      body: JSON.stringify({ status: 'ACCEPTED' })
    });
    const acceptJson = await acceptRes.json();
    if (acceptRes.status !== 200) throw new Error(`Accept proposal failed: ${JSON.stringify(acceptJson)}`);

    const projectInProgress = await Project.findById(projectId);
    if (projectInProgress.status !== 'IN_PROGRESS' || !projectInProgress.assignedFreelancer) {
      throw new Error(`Expected status IN_PROGRESS and assignedFreelancer set`);
    }
    console.log(`✓ Project successfully transitioned to IN_PROGRESS. Assigned: ${projectInProgress.assignedFreelancer}`);

    // 4. Rogue freelancer attempts to submit deliverables -> Blocked (403)
    console.log('\n[Test 4] Rogue freelancer attempts to submit work deliverables -> Blocked (403)...');
    const rogueDeliverRes = await fetch(`${baseUrl}/projects/${projectId}/submit-work`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${rogueToken}`
      },
      body: JSON.stringify({
        workUrl: 'https://github.com/rogue/fake-repo',
        message: 'Attempting unauthorized submission.'
      })
    });
    if (rogueDeliverRes.status === 403) {
      console.log('✓ Successfully blocked non-assigned freelancer with 403 Forbidden');
    } else {
      throw new Error(`Expected 403 Forbidden, got ${rogueDeliverRes.status}`);
    }

    // 5. Assigned freelancer submits deliverables
    console.log('\n[Test 5] Assigned freelancer submits completed deliverables...');
    const deliverRes = await fetch(`${baseUrl}/projects/${projectId}/submit-work`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${freelancerToken}`
      },
      body: JSON.stringify({
        workUrl: 'https://github.com/skillbridge/stripe-integration-demo',
        message: 'Payment gateway implemented and verified with Stripe test webhooks. Ready for review!'
      })
    });
    const deliverJson = await deliverRes.json();
    if (deliverRes.status !== 200 || !deliverJson.success) {
      throw new Error(`Deliverable submission failed: ${JSON.stringify(deliverJson)}`);
    }
    console.log(`✓ Deliverable submitted. Work URL: ${deliverJson.data.project.deliverable.workUrl}`);

    // Verify Notification and ProjectEvent created
    const deliverEvent = await ProjectEvent.findOne({ project: projectId, action: 'WORK_SUBMITTED' });
    if (!deliverEvent) throw new Error('ProjectEvent WORK_SUBMITTED not created');
    console.log(`✓ ProjectEvent recorded: ${deliverEvent.action}`);

    const clientNotif = await Notification.findOne({ project: projectId, recipient: client._id });
    if (!clientNotif) throw new Error('Notification for client not created');
    console.log(`✓ Notification created for client: "${clientNotif.message}"`);

    // 6. Client reviews deliverables & marks project COMPLETED
    console.log('\n[Test 6] Client approves deliverables & transitions project to COMPLETED...');
    const completeRes = await fetch(`${baseUrl}/projects/${projectId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${clientToken}`
      },
      body: JSON.stringify({ status: 'COMPLETED' })
    });
    const completeJson = await completeRes.json();
    if (completeRes.status !== 200 || !completeJson.success) {
      throw new Error(`Failed to complete project: ${JSON.stringify(completeJson)}`);
    }
    console.log(`✓ Project completed: status is now ${completeJson.data.project.status}`);

    // 7. Verify invalid transition from COMPLETED -> OPEN is rejected (400)
    console.log('\n[Test 7] Preventing invalid transition from COMPLETED -> OPEN (400)...');
    const invalidTransRes = await fetch(`${baseUrl}/projects/${projectId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${clientToken}`
      },
      body: JSON.stringify({ status: 'OPEN' })
    });
    if (invalidTransRes.status === 400) {
      console.log('✓ Correctly rejected invalid transition with 400 Bad Request');
    } else {
      throw new Error(`Expected 400 Bad Request, got ${invalidTransRes.status}`);
    }

    // 8. Full Audit Trail Verification via GET /api/projects/:id
    console.log('\n[Test 8] Complete project audit trail verification via GET /api/projects/:id...');
    const detailRes = await fetch(`${baseUrl}/projects/${projectId}`);
    const detailJson = await detailRes.json();
    if (detailRes.status !== 200 || !detailJson.data.project) {
      throw new Error(`Failed to get project details: ${JSON.stringify(detailJson)}`);
    }

    const { project: finalProject, events } = detailJson.data;
    console.log(`✓ Final project status: ${finalProject.status}`);
    console.log(`✓ Deliverable recorded: ${finalProject.deliverable?.workUrl}`);
    console.log(`✓ Audit timeline has ${events.length} event(s):`);
    events.forEach((evt, idx) => {
      console.log(`   ${idx + 1}. [${evt.action}] by ${evt.actor?.name || 'System'} at ${new Date(evt.timestamp).toISOString()}`);
    });

    const expectedActions = ['PROJECT_CREATED', 'PROPOSAL_SUBMITTED', 'PROPOSAL_ACCEPTED', 'PROJECT_STARTED', 'WORK_SUBMITTED', 'PROJECT_COMPLETED'];
    for (const action of expectedActions) {
      if (!events.some((e) => e.action === action)) {
        throw new Error(`Missing expected audit event: ${action}`);
      }
    }
    console.log('✓ All expected workflow milestones were recorded in the audit trail!');

    // Cleanup test records
    await Project.deleteMany({ title: { $regex: /Stage 10/ } });
    await Proposal.deleteMany({ _id: proposalId });
    await ProjectEvent.deleteMany({ project: projectId });
    await Notification.deleteMany({ project: projectId });
    console.log('\n[Cleanup] Successfully cleaned up Stage 10 test records.');

    console.log('\n========================================================');
    console.log('     STAGE 10 PROJECT WORKFLOW TESTS PASSED 100%!       ');
    console.log('========================================================');
  } catch (err) {
    console.error('\n❌ STAGE 10 TEST FAILED:', err);
    process.exitCode = 1;
  } finally {
    if (httpServer) {
      await new Promise((resolve) => httpServer.close(resolve));
    }
    await disconnectDB();
  }
}

testStage10();
