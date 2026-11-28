import http from 'http';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { User, Project, Proposal, Notification, ProjectEvent } from './models/index.js';
import { generateToken } from './utils/generateToken.js';

async function testStage7() {
  console.log('========================================================');
  console.log('       STAGE 7: PROPOSAL SYSTEM LIFECYCLE TESTS         ');
  console.log('========================================================\n');

  let httpServer;
  const testPort = 5059;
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

    let freelancer1 = await User.findOne({ email: 'freelancer@example.com' });
    if (!freelancer1) {
      freelancer1 = await User.create({
        name: 'Demo Freelancer',
        email: 'freelancer@example.com',
        password: 'Password123!',
        role: 'FREELANCER',
        skills: ['React', 'Node.js'],
        hourlyRate: 50
      });
    }

    let freelancer2 = await User.findOne({ email: 'freelancer2@test.com' });
    if (!freelancer2) {
      freelancer2 = await User.create({
        name: 'Second Freelancer',
        email: 'freelancer2@test.com',
        password: 'Password123!',
        role: 'FREELANCER',
        skills: ['UI/UX', 'Figma'],
        hourlyRate: 65
      });
    }

    const clientToken = generateToken(client);
    const freelancer1Token = generateToken(freelancer1);
    const freelancer2Token = generateToken(freelancer2);

    // Clean up past stage 7 test entities
    await Project.deleteMany({ title: { $regex: /Stage 7/ } });
    await Proposal.deleteMany({ freelancer: { $in: [freelancer1._id, freelancer2._id] } });

    console.log('[Setup] Created test users and cleaned prior test state.');

    // 1. Create a test project owned by client
    const project = await Project.create({
      title: 'Stage 7: Full Stack SaaS Platform',
      description: 'Need an experienced engineer to build the backend and React dashboard.',
      category: 'Web Development',
      skillsRequired: ['React', 'Node.js', 'MongoDB'],
      budget: 2500,
      deadline: new Date(Date.now() + 15 * 86400000),
      status: 'OPEN',
      client: client._id
    });
    console.log(`[Setup] Created test OPEN project: "${project.title}" (ID: ${project._id})`);

    // 2. Freelancer 1 submits a proposal
    console.log('\n[Test 1] Freelancer submits proposal to OPEN project...');
    const submitRes = await fetch(`${baseUrl}/projects/${project._id}/proposals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${freelancer1Token}`
      },
      body: JSON.stringify({
        bidAmount: 2200,
        estimatedDays: 14,
        coverLetter: 'I have extensive experience with full-stack React and Express. I can deliver high quality work.'
      })
    });

    const submitJson = await submitRes.json();
    if (submitRes.status !== 201 || !submitJson.success) {
      throw new Error(`Failed to submit proposal: ${JSON.stringify(submitJson)}`);
    }
    const prop1 = submitJson.data.proposal;
    console.log(`✓ Proposal submitted successfully with ID: ${prop1._id}, status: ${prop1.status}, bid: $${prop1.bidAmount}`);

    // Verify proposalsCount on project incremented
    const updatedProject = await Project.findById(project._id);
    if (updatedProject.proposalsCount !== 1) {
      throw new Error(`Expected proposalsCount 1, got ${updatedProject.proposalsCount}`);
    }
    console.log(`✓ Project proposalsCount correctly incremented to ${updatedProject.proposalsCount}`);

    // Verify Notification & ProjectEvent created
    const notif = await Notification.findOne({ proposal: prop1._id, recipient: client._id });
    if (!notif) throw new Error('Notification for client not created');
    console.log(`✓ Notification created for client: "${notif.message}"`);

    const event1 = await ProjectEvent.findOne({ project: project._id, action: 'PROPOSAL_SUBMITTED' });
    if (!event1) throw new Error('ProjectEvent PROPOSAL_SUBMITTED not created');
    console.log(`✓ ProjectEvent recorded: ${event1.action}`);

    // 3. Prevent duplicate proposal by same freelancer
    console.log('\n[Test 2] Preventing duplicate proposal from same freelancer...');
    const dupRes = await fetch(`${baseUrl}/projects/${project._id}/proposals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${freelancer1Token}`
      },
      body: JSON.stringify({
        bidAmount: 2000,
        estimatedDays: 10,
        coverLetter: 'Second proposal attempt which should be rejected by server logic.'
      })
    });
    const dupJson = await dupRes.json();
    if (dupRes.status === 400 && dupJson.error.includes('already submitted')) {
      console.log(`✓ Correctly rejected duplicate proposal with 400: "${dupJson.error}"`);
    } else {
      throw new Error(`Expected 400 duplicate error, got: ${dupRes.status} ${JSON.stringify(dupJson)}`);
    }

    // 4. Role Authorization: Prevent Client from submitting proposal
    console.log('\n[Test 3] Role Authorization: Blocking Client role from proposal submission endpoint...');
    const clientBidRes = await fetch(`${baseUrl}/projects/${project._id}/proposals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${clientToken}`
      },
      body: JSON.stringify({
        bidAmount: 1500,
        estimatedDays: 5,
        coverLetter: 'Attempting to bid on project as a client.'
      })
    });
    if (clientBidRes.status === 403) {
      console.log('✓ Successfully blocked Client role with 403 Forbidden');
    } else {
      throw new Error(`Expected 403 Forbidden for Client role, got status ${clientBidRes.status}`);
    }

    // 5. Freelancer 2 submits a competing proposal
    console.log('\n[Test 4] Second Freelancer submits competing proposal...');
    const prop2Res = await fetch(`${baseUrl}/projects/${project._id}/proposals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${freelancer2Token}`
      },
      body: JSON.stringify({
        bidAmount: 2400,
        estimatedDays: 18,
        coverLetter: 'Experienced freelance engineer ready to take on this project immediately with full dedication.'
      })
    });
    const prop2Json = await prop2Res.json();
    if (prop2Res.status !== 201) {
      throw new Error(`Failed to submit second proposal: ${JSON.stringify(prop2Json)}`);
    }
    const prop2 = prop2Json.data.proposal;
    console.log(`✓ Second proposal submitted with ID: ${prop2._id}`);

    // 6. Client retrieves proposals for project
    console.log('\n[Test 5] Client retrieves received proposals for their project...');
    const getPropsRes = await fetch(`${baseUrl}/projects/${project._id}/proposals`, {
      headers: { Authorization: `Bearer ${clientToken}` }
    });
    const getPropsJson = await getPropsRes.json();
    if (getPropsRes.status === 200 && getPropsJson.data.proposals.length === 2) {
      console.log(`✓ Client retrieved ${getPropsJson.data.proposals.length} proposals successfully.`);
    } else {
      throw new Error(`Failed to retrieve project proposals: ${JSON.stringify(getPropsJson)}`);
    }

    // 7. Freelancer views their submitted proposals
    console.log('\n[Test 6] Freelancer retrieves their submitted proposals via /api/proposals/my...');
    const myPropsRes = await fetch(`${baseUrl}/proposals/my`, {
      headers: { Authorization: `Bearer ${freelancer1Token}` }
    });
    const myPropsJson = await myPropsRes.json();
    if (myPropsRes.status === 200 && myPropsJson.data.proposals.length > 0) {
      console.log(`✓ Freelancer retrieved ${myPropsJson.data.proposals.length} proposal(s). Populated project title: "${myPropsJson.data.proposals[0].project.title}"`);
    } else {
      throw new Error(`Failed to retrieve freelancer proposals: ${JSON.stringify(myPropsJson)}`);
    }

    // 8. Client accepts Freelancer 1's proposal
    console.log('\n[Test 7] Client accepts Freelancer 1 proposal...');
    const acceptRes = await fetch(`${baseUrl}/proposals/${prop1._id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${clientToken}`
      },
      body: JSON.stringify({ status: 'ACCEPTED' })
    });
    const acceptJson = await acceptRes.json();
    if (acceptRes.status !== 200 || !acceptJson.success) {
      throw new Error(`Failed to accept proposal: ${JSON.stringify(acceptJson)}`);
    }
    console.log(`✓ Proposal accepted. Message: "${acceptJson.message}"`);

    // Verify Proposal status is ACCEPTED
    const acceptedProposal = await Proposal.findById(prop1._id);
    if (acceptedProposal.status !== 'ACCEPTED') {
      throw new Error(`Expected proposal status ACCEPTED, got ${acceptedProposal.status}`);
    }
    console.log(`✓ Proposal ${prop1._id} status is ACCEPTED`);

    // Verify Project status is IN_PROGRESS and assignedFreelancer is set
    const inProgressProject = await Project.findById(project._id);
    if (inProgressProject.status !== 'IN_PROGRESS' || inProgressProject.assignedFreelancer.toString() !== freelancer1._id.toString()) {
      throw new Error(`Expected project status IN_PROGRESS and assigned to freelancer1, got status ${inProgressProject.status}`);
    }
    console.log(`✓ Project transitioned to IN_PROGRESS. Assigned freelancer: ${inProgressProject.assignedFreelancer}`);

    // Verify competing proposal (prop2) was automatically marked REJECTED
    const competingProp = await Proposal.findById(prop2._id);
    if (competingProp.status !== 'REJECTED') {
      throw new Error(`Expected competing proposal status REJECTED, got ${competingProp.status}`);
    }
    console.log(`✓ Competing proposal automatically updated to REJECTED`);

    // 9. Prevent submitting proposals to non-OPEN project
    console.log('\n[Test 8] Prevent submitting proposals to IN_PROGRESS project...');
    const lateSubmitRes = await fetch(`${baseUrl}/projects/${project._id}/proposals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${freelancer2Token}`
      },
      body: JSON.stringify({
        bidAmount: 1800,
        estimatedDays: 7,
        coverLetter: 'Trying to apply to a project that is already in progress.'
      })
    });
    const lateJson = await lateSubmitRes.json();
    if (lateSubmitRes.status === 400 && lateJson.error.includes('IN_PROGRESS')) {
      console.log(`✓ Blocked proposal to IN_PROGRESS project: "${lateJson.error}"`);
    } else {
      throw new Error(`Expected 400 error for non-OPEN project, got ${lateSubmitRes.status}`);
    }

    // 10. Withdrawal Test
    console.log('\n[Test 9] Freelancer withdrawal of PENDING proposal...');
    // Create a 2nd project
    const project2 = await Project.create({
      title: 'Stage 7: Secondary Project for Withdrawal Test',
      description: 'Testing freelancer voluntary proposal withdrawal flow.',
      category: 'UI/UX Design',
      skillsRequired: ['Figma'],
      budget: 800,
      deadline: new Date(Date.now() + 10 * 86400000),
      status: 'OPEN',
      client: client._id
    });

    const propWithdrawRes = await fetch(`${baseUrl}/projects/${project2._id}/proposals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${freelancer2Token}`
      },
      body: JSON.stringify({
        bidAmount: 750,
        estimatedDays: 4,
        coverLetter: 'Initial interest in this design assignment with relevant work samples.'
      })
    });
    const propWithdrawJson = await propWithdrawRes.json();
    const withdrawPropId = propWithdrawJson.data.proposal._id;

    // Withdraw the proposal
    const withdrawRes = await fetch(`${baseUrl}/proposals/${withdrawPropId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${freelancer2Token}` }
    });
    const withdrawJson = await withdrawRes.json();
    if (withdrawRes.status === 200 && withdrawJson.success) {
      console.log(`✓ Proposal withdrawn successfully.`);
    } else {
      throw new Error(`Failed to withdraw proposal: ${JSON.stringify(withdrawJson)}`);
    }

    const withdrawnDoc = await Proposal.findById(withdrawPropId);
    if (withdrawnDoc.status !== 'WITHDRAWN') {
      throw new Error(`Expected proposal status WITHDRAWN, got ${withdrawnDoc.status}`);
    }
    console.log(`✓ Proposal status confirmed as WITHDRAWN in MongoDB`);

    // Clean up test projects & proposals
    await Project.deleteMany({ title: { $regex: /Stage 7/ } });
    await Proposal.deleteMany({ freelancer: { $in: [freelancer1._id, freelancer2._id] } });
    await ProjectEvent.deleteMany({ project: { $in: [project._id, project2._id] } });
    await Notification.deleteMany({ project: { $in: [project._id, project2._id] } });
    console.log('\n[Cleanup] Successfully cleaned up all Stage 7 test records.');

    console.log('\n========================================================');
    console.log('       STAGE 7 PROPOSAL TESTS PASSED COMPLETELY!        ');
    console.log('========================================================');
  } catch (err) {
    console.error('\n❌ STAGE 7 TEST FAILED:', err);
    process.exitCode = 1;
  } finally {
    if (httpServer) {
      await new Promise((resolve) => httpServer.close(resolve));
    }
    await disconnectDB();
  }
}

testStage7();
