import http from 'http';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { User, Project, ProjectEvent } from './models/index.js';

async function testStage5() {
  console.log('========================================================');
  console.log('   STAGE 5: PROJECT MANAGEMENT & OWNERSHIP GUARD TESTS  ');
  console.log('========================================================\n');

  let httpServer;
  const testPort = 5057;
  const authUrl = `http://localhost:${testPort}/api/auth`;
  const projectsUrl = `http://localhost:${testPort}/api/projects`;

  try {
    await connectDB();
    httpServer = http.createServer(app);
    await new Promise((resolve) => httpServer.listen(testPort, resolve));
    console.log(`[Test Server] Listening on port ${testPort}`);

    // Clean up previous test artifacts
    await User.deleteMany({ email: 'otherclient@test.com' });
    await Project.deleteMany({ title: { $regex: /Stage 5/ } });

    // 1. Authenticate users
    console.log('\n[Test 1] Authenticating Test Users...');
    
    // Login Client
    const clientLogin = await fetch(`${authUrl}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'client@example.com', password: 'Password123!' })
    });
    const clientData = await clientLogin.json();
    const clientToken = clientData.data.token;
    console.log('[PASS] Client authenticated.');

    // Login Freelancer
    const freelancerLogin = await fetch(`${authUrl}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'freelancer@example.com', password: 'Password123!' })
    });
    const freelancerData = await freelancerLogin.json();
    const freelancerToken = freelancerData.data.token;
    console.log('[PASS] Freelancer authenticated.');

    // Register second client (to test ownership spoofing)
    const otherClientReg = await fetch(`${authUrl}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Other Client',
        email: 'otherclient@test.com',
        password: 'Password123!',
        role: 'CLIENT',
        companyName: 'Other Enterprises'
      })
    });
    const otherClientData = await otherClientReg.json();
    const otherClientToken = otherClientData.data.token;
    console.log('[PASS] Secondary Client authenticated for ownership attack simulation.');

    // 2. Freelancer attempts to create project (Must Fail 403)
    console.log('\n[Test 2] Freelancer attempts to create project (Must Fail 403)...');
    const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const freelancerCreate = await fetch(projectsUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${freelancerToken}`
      },
      body: JSON.stringify({
        title: 'Stage 5 Illegal Freelancer Project',
        description: 'Freelancers should never be allowed to create projects on the platform.',
        category: 'Web Development',
        skillsRequired: ['React'],
        budget: 500,
        deadline: futureDate
      })
    });
    if (freelancerCreate.status !== 403) {
      throw new Error(`Expected 403 for freelancer creating project, got ${freelancerCreate.status}`);
    }
    console.log('[PASS] Freelancer blocked from project creation (403 Forbidden).');

    // 3. Client creates valid project (Must Succeed 201)
    console.log('\n[Test 3] Client creates valid project (Must Succeed 201)...');
    const createProjectRes = await fetch(projectsUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${clientToken}`
      },
      body: JSON.stringify({
        title: 'Stage 5: High Performance E-Commerce Storefront',
        description: 'We need an experienced full-stack engineer to build a high performance React storefront with Tailwind CSS.',
        category: 'Web Development',
        skillsRequired: ['React', 'Node.js', 'Tailwind CSS', 'MongoDB'],
        budget: 2500,
        deadline: futureDate
      })
    });
    const createData = await createProjectRes.json();
    if (createProjectRes.status !== 201 || !createData.data?.project) {
      throw new Error(`Project creation failed: ${JSON.stringify(createData)}`);
    }
    const projectId = createData.data.project._id;
    console.log(`[PASS] Project created successfully with ID: ${projectId}. Status: ${createData.data.project.status}`);

    // Verify ProjectEvent was logged
    const event = await ProjectEvent.findOne({ project: projectId, action: 'PROJECT_CREATED' });
    if (!event) throw new Error('PROJECT_CREATED audit event was not recorded!');
    console.log('[PASS] Audit log verified: PROJECT_CREATED event saved.');

    // 4. Client fetches own projects (GET /my-projects)
    console.log('\n[Test 4] Client fetches own projects (GET /my-projects)...');
    const myProjectsRes = await fetch(`${projectsUrl}/my-projects`, {
      headers: { Authorization: `Bearer ${clientToken}` }
    });
    const myProjectsData = await myProjectsRes.json();
    if (myProjectsRes.status !== 200 || !Array.isArray(myProjectsData.data?.projects)) {
      throw new Error(`GET /my-projects failed: ${JSON.stringify(myProjectsData)}`);
    }
    console.log(`[PASS] Retrieved ${myProjectsData.data.projects.length} project(s) for client.`);

    // 5. Public / Client gets single project details
    console.log('\n[Test 5] Fetching single project details (GET /:id)...');
    const singleProjectRes = await fetch(`${projectsUrl}/${projectId}`);
    const singleData = await singleProjectRes.json();
    if (singleProjectRes.status !== 200 || singleData.data.project._id !== projectId) {
      throw new Error(`GET /:id failed: ${JSON.stringify(singleData)}`);
    }
    console.log(`[PASS] Project details retrieved: "${singleData.data.project.title}". Client: ${singleData.data.project.client.name}`);

    // 6. Ownership Spoofing Test: Other Client attempts to edit project (Must Fail 403)
    console.log('\n[Test 6] Ownership Check: Other Client attempts to update project (Must Fail 403)...');
    const unauthorizedUpdate = await fetch(`${projectsUrl}/${projectId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${otherClientToken}`
      },
      body: JSON.stringify({
        budget: 9999
      })
    });
    if (unauthorizedUpdate.status !== 403) {
      throw new Error(`Expected 403 for unauthorized project edit, got ${unauthorizedUpdate.status}`);
    }
    console.log('[PASS] Imposter client blocked from updating project (403 Forbidden).');

    // 7. Legitimate Owner updates project (Must Succeed 200)
    console.log('\n[Test 7] Legitimate Owner updates project terms (Must Succeed 200)...');
    const authorizedUpdate = await fetch(`${projectsUrl}/${projectId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${clientToken}`
      },
      body: JSON.stringify({
        title: 'Stage 5: High Performance E-Commerce Storefront (Updated)',
        budget: 3000
      })
    });
    const updateData = await authorizedUpdate.json();
    if (authorizedUpdate.status !== 200 || updateData.data.project.budget !== 3000) {
      throw new Error(`Update failed: ${JSON.stringify(updateData)}`);
    }
    console.log(`[PASS] Project updated successfully. New budget: $${updateData.data.project.budget}`);

    // 8. Legitimate Owner cancels project (PATCH /:id/status)
    console.log('\n[Test 8] Legitimate Owner updates project status to CANCELLED...');
    const statusUpdateRes = await fetch(`${projectsUrl}/${projectId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${clientToken}`
      },
      body: JSON.stringify({ status: 'CANCELLED' })
    });
    const statusData = await statusUpdateRes.json();
    if (statusUpdateRes.status !== 200 || statusData.data.project.status !== 'CANCELLED') {
      throw new Error(`Status update failed: ${JSON.stringify(statusData)}`);
    }
    console.log('[PASS] Project status transitioned to CANCELLED.');

    // 9. Testing Project Deletion
    console.log('\n[Test 9] Testing Project Deletion on an OPEN project...');
    const tempProjRes = await fetch(projectsUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${clientToken}`
      },
      body: JSON.stringify({
        title: 'Stage 5 Temporary Project To Delete',
        description: 'This is a temporary project meant to verify the deletion functionality.',
        category: 'Backend & API',
        skillsRequired: ['Node.js'],
        budget: 500,
        deadline: futureDate
      })
    });
    const tempProjData = await tempProjRes.json();
    const tempId = tempProjData.data.project._id;

    // Delete with legitimate owner
    const deleteRes = await fetch(`${projectsUrl}/${tempId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${clientToken}` }
    });
    if (deleteRes.status !== 200) {
      throw new Error(`Delete failed: ${deleteRes.status}`);
    }
    console.log('[PASS] Project deleted successfully.');

    // Confirm it is now 404
    const confirm404 = await fetch(`${projectsUrl}/${tempId}`);
    if (confirm404.status !== 404) {
      throw new Error(`Expected 404 after deletion, got ${confirm404.status}`);
    }
    console.log('[PASS] Confirmed deleted project returns 404 Not Found.');

    // Cleanup
    await Project.deleteMany({ title: { $regex: /Stage 5/ } });
    await User.deleteOne({ email: 'otherclient@test.com' });

    console.log('\n========================================================');
    console.log('   >>> ALL STAGE 5 PROJECT MANAGEMENT TESTS PASSED! <<< ');
    console.log('========================================================');

  } catch (error) {
    console.error('\n[STAGE 5 TEST FAILURE]:', error);
    process.exitCode = 1;
  } finally {
    if (httpServer) {
      await new Promise((resolve) => httpServer.close(resolve));
    }
    await disconnectDB();
  }
}

testStage5();
