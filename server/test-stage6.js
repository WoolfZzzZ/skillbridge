import http from 'http';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { User, Project } from './models/index.js';

async function testStage6() {
  console.log('========================================================');
  console.log('   STAGE 6: MARKETPLACE SEARCH & DISCOVERY TEST SUITE   ');
  console.log('========================================================\n');

  let httpServer;
  const testPort = 5058;
  const projectsUrl = `http://localhost:${testPort}/api/projects`;

  try {
    await connectDB();
    httpServer = http.createServer(app);
    await new Promise((resolve) => httpServer.listen(testPort, resolve));
    console.log(`[Test Server] Listening on port ${testPort}`);

    // Clean up previous test projects
    await Project.deleteMany({ title: { $regex: /Stage 6/ } });

    // Find or create test client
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

    console.log('\n[Setup] Seeding diverse test catalog for discovery testing...');
    const now = Date.now();
    const testCatalog = [
      {
        title: 'Stage 6: Full-Stack React and Node Dashboard',
        description: 'Design and develop an analytics dashboard in React with Node backend and Tailwind.',
        category: 'Web Development',
        skillsRequired: ['React', 'Node.js', 'Tailwind CSS'],
        budget: 1200,
        deadline: new Date(now + 10 * 86400000),
        status: 'OPEN',
        client: client._id
      },
      {
        title: 'Stage 6: Mobile iOS and Android Fitness App',
        description: 'Cross platform fitness tracker mobile application built using React Native and TypeScript.',
        category: 'Mobile Apps',
        skillsRequired: ['React Native', 'Mobile Apps', 'TypeScript'],
        budget: 3500,
        deadline: new Date(now + 20 * 86400000),
        status: 'OPEN',
        client: client._id
      },
      {
        title: 'Stage 6: AI LLM Chatbot Integration',
        description: 'Integrate OpenAI and Gemini LLMs into a high-concurrency Node.js backend with Python microservices.',
        category: 'AI & Machine Learning',
        skillsRequired: ['Python', 'AI', 'Node.js'],
        budget: 2000,
        deadline: new Date(now + 15 * 86400000),
        status: 'OPEN',
        client: client._id
      },
      {
        title: 'Stage 6: Figma UI/UX Redesign for SaaS',
        description: 'Complete user research and UI/UX design overhaul in Figma for a B2B SaaS platform.',
        category: 'UI/UX Design',
        skillsRequired: ['Figma', 'UI/UX Design'],
        budget: 800,
        deadline: new Date(now + 5 * 86400000),
        status: 'OPEN',
        client: client._id
      },
      {
        title: 'Stage 6: DevOps Kubernetes Infrastructure',
        description: 'Setup production-grade multi-region Kubernetes clusters on AWS cloud.',
        category: 'DevOps & Cloud',
        skillsRequired: ['DevOps', 'Kubernetes', 'AWS'],
        budget: 4500,
        deadline: new Date(now + 30 * 86400000),
        status: 'OPEN',
        client: client._id
      }
    ];

    await Project.insertMany(testCatalog);
    console.log(`[PASS] Seeded ${testCatalog.length} sample projects successfully.`);

    // 1. Test Keyword Search
    console.log('\n[Test 1] Testing Keyword Search (search=React)...');
    const res1 = await fetch(`${projectsUrl}?search=React`);
    const data1 = await res1.json();
    if (res1.status !== 200 || data1.data.projects.length < 2) {
      throw new Error(`Expected at least 2 React projects, got ${data1.data?.projects?.length}`);
    }
    console.log(`[PASS] Keyword search "React" matched ${data1.data.projects.length} project(s).`);

    // 2. Test Category Filtering
    console.log('\n[Test 2] Testing Category Filter (category=Mobile Apps)...');
    const res2 = await fetch(`${projectsUrl}?category=Mobile%20Apps`);
    const data2 = await res2.json();
    if (res2.status !== 200 || data2.data.projects.length !== 1 || data2.data.projects[0].category !== 'Mobile Apps') {
      throw new Error(`Expected exactly 1 Mobile Apps project, got ${data2.data?.projects?.length}`);
    }
    console.log(`[PASS] Category filter returned: "${data2.data.projects[0].title}"`);

    // 3. Test Budget Range Filtering
    console.log('\n[Test 3] Testing Budget Range Filter (minBudget=1000&maxBudget=2500)...');
    const res3 = await fetch(`${projectsUrl}?minBudget=1000&maxBudget=2500`);
    const data3 = await res3.json();
    const budgets = data3.data.projects.map(p => p.budget);
    const allInRange = budgets.every(b => b >= 1000 && b <= 2500);
    if (!allInRange || data3.data.projects.length < 2) {
      throw new Error(`Budget filter returned out-of-range projects: ${budgets.join(', ')}`);
    }
    console.log(`[PASS] Budget range returned ${data3.data.projects.length} project(s) with budgets: ${budgets.join(', ')}`);

    // 4. Test Skills Filtering
    console.log('\n[Test 4] Testing Skills Filter (skills=Kubernetes)...');
    const res4 = await fetch(`${projectsUrl}?skills=Kubernetes`);
    const data4 = await res4.json();
    if (res4.status !== 200 || data4.data.projects.length !== 1) {
      throw new Error(`Expected 1 project with Kubernetes skill, got ${data4.data?.projects?.length}`);
    }
    console.log(`[PASS] Skills filter matched: "${data4.data.projects[0].title}"`);

    // 5. Test Sorting (Budget Descending vs Ascending)
    console.log('\n[Test 5] Testing Sorting (sort=budget_desc vs sort=budget_asc)...');
    const resDesc = await fetch(`${projectsUrl}?sort=budget_desc`);
    const dataDesc = await resDesc.json();
    const highestBudget = dataDesc.data.projects[0].budget;

    const resAsc = await fetch(`${projectsUrl}?sort=budget_asc`);
    const dataAsc = await resAsc.json();
    const lowestBudget = dataAsc.data.projects[0].budget;

    if (highestBudget < 4500 || lowestBudget > 800) {
      throw new Error(`Sorting validation failed: Highest=${highestBudget}, Lowest=${lowestBudget}`);
    }
    console.log(`[PASS] Sorting verified: Highest Budget = $${highestBudget}, Lowest Budget = $${lowestBudget}`);

    // 6. Test Server-Side Pagination
    console.log('\n[Test 6] Testing Server-Side Pagination (page=1&limit=2 vs page=2&limit=2)...');
    const page1Res = await fetch(`${projectsUrl}?page=1&limit=2`);
    const page1Data = await page1Res.json();
    const page2Res = await fetch(`${projectsUrl}?page=2&limit=2`);
    const page2Data = await page2Res.json();

    if (page1Data.data.projects.length !== 2 || page2Data.data.projects.length !== 2) {
      throw new Error('Pagination limit was not respected');
    }
    if (page1Data.data.projects[0]._id === page2Data.data.projects[0]._id) {
      throw new Error('Page 1 and Page 2 returned identical items');
    }
    if (page1Data.data.totalPages < 3 || page1Data.data.totalProjects < 5) {
      throw new Error(`Pagination metadata mismatch: totalPages=${page1Data.data.totalPages}, totalProjects=${page1Data.data.totalProjects}`);
    }
    console.log(`[PASS] Server-side pagination verified: Page 1 of ${page1Data.data.totalPages} (Total Projects: ${page1Data.data.totalProjects})`);

    // 7. Test Multi-Parameter Complex Combination
    console.log('\n[Test 7] Testing Complex Multi-Parameter Query (search=Node&category=Web Development&minBudget=1000&maxBudget=2000&sort=newest&page=1&limit=5)...');
    const complexRes = await fetch(`${projectsUrl}?search=Node&category=Web%20Development&minBudget=1000&maxBudget=2000&sort=newest&page=1&limit=5`);
    const complexData = await complexRes.json();
    if (complexRes.status !== 200 || complexData.data.projects.length !== 1 || complexData.data.projects[0].budget !== 1200) {
      throw new Error(`Complex query failed: ${JSON.stringify(complexData)}`);
    }
    console.log(`[PASS] Complex multi-parameter query accurately matched: "${complexData.data.projects[0].title}"`);

    // Cleanup test data
    console.log('\n[Cleanup] Cleaning up test seed projects...');
    await Project.deleteMany({ title: { $regex: /Stage 6/ } });
    console.log('[PASS] Test projects removed.');

    console.log('\n========================================================');
    console.log('   >>> ALL STAGE 6 MARKETPLACE TESTS PASSED! <<<       ');
    console.log('========================================================');

  } catch (error) {
    console.error('\n[STAGE 6 TEST FAILURE]:', error);
    process.exitCode = 1;
  } finally {
    if (httpServer) {
      await new Promise((resolve) => httpServer.close(resolve));
    }
    await disconnectDB();
  }
}

testStage6();
