import { connectDB, disconnectDB } from './config/db.js';
import { User, Project, Proposal, Notification, ProjectEvent } from './models/index.js';

async function testStage3() {
  console.log('========================================================');
  console.log('   STAGE 3: MONGODB MODELS, SCHEMAS & CRUD VERIFICATION ');
  console.log('========================================================\n');

  try {
    // 1. Connect to DB
    await connectDB();
    console.log('[Test 1] Database connection established.');

    // Clean up any previous test artifacts
    await User.deleteMany({ email: { $regex: /@test-stage3\.com$/ } });
    await Project.deleteMany({ title: { $regex: /Test Project/ } });

    // Sync Indexes
    console.log('[Test 2] Synchronizing MongoDB Indexes...');
    await Promise.all([
      User.syncIndexes(),
      Project.syncIndexes(),
      Proposal.syncIndexes(),
      Notification.syncIndexes(),
      ProjectEvent.syncIndexes()
    ]);
    console.log('[PASS] Indexes synchronized successfully.');

    // 3. Test User Creation & Password Hashing
    console.log('\n[Test 3] Testing User Model & Password Hashing...');
    const clientUser = await User.create({
      name: 'Alice Client',
      email: 'alice@test-stage3.com',
      password: 'SecurePassword123!',
      role: 'CLIENT',
      companyName: 'Acme Technologies'
    });

    const freelancerUser = await User.create({
      name: 'Bob Freelancer',
      email: 'bob@test-stage3.com',
      password: 'FreelancePassword123!',
      role: 'FREELANCER',
      bio: 'Full-stack React & Node developer with 5 years experience',
      skills: ['React', 'Node.js', 'MongoDB', 'Tailwind CSS'],
      hourlyRate: 50
    });

    // Verify password is not plain text in DB
    const rawClientInDb = await User.findById(clientUser._id).select('+password');
    if (rawClientInDb.password === 'SecurePassword123!') {
      throw new Error('FAILED: Password was stored in plain text!');
    }
    console.log('[PASS] Password successfully hashed with bcrypt:', rawClientInDb.password.substring(0, 20) + '...');

    // Verify matchPassword helper
    const passwordValid = await rawClientInDb.matchPassword('SecurePassword123!');
    const passwordInvalid = await rawClientInDb.matchPassword('WrongPassword');
    if (!passwordValid || passwordInvalid) {
      throw new Error('FAILED: matchPassword method produced incorrect validation!');
    }
    console.log('[PASS] Password matching helper validated correctly.');

    // 4. Test Email Uniqueness Constraint
    console.log('\n[Test 4] Testing User Email Unique Constraint...');
    let duplicateRejected = false;
    try {
      await User.create({
        name: 'Imposter Alice',
        email: 'alice@test-stage3.com',
        password: 'anotherpassword',
        role: 'CLIENT'
      });
    } catch (err) {
      if (err.code === 11000) duplicateRejected = true;
    }
    if (!duplicateRejected) throw new Error('FAILED: Duplicate email was not rejected by database!');
    console.log('[PASS] Duplicate email successfully blocked by unique index.');

    // 5. Test Project Creation & Text Search
    console.log('\n[Test 5] Testing Project Model & Search Indexes...');
    const project = await Project.create({
      title: 'Test Project: Build Real-Time Analytics Platform',
      description: 'Looking for a senior full-stack developer to architect and build a real-time analytics portal using React and Node.',
      category: 'Web Development',
      skillsRequired: ['React', 'Node.js', 'MongoDB', 'Socket.IO'],
      budget: 1500,
      deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 days from now
      client: clientUser._id,
      status: 'OPEN'
    });
    console.log(`[PASS] Project created successfully: "${project.title}" (ID: ${project._id})`);

    // Test text search query
    const searchResults = await Project.find({ $text: { $search: 'Analytics' } });
    if (searchResults.length === 0) throw new Error('FAILED: Text search index did not match expected project!');
    console.log(`[PASS] MongoDB text search found ${searchResults.length} project(s) matching keyword "Analytics".`);

    // 6. Test Proposal Creation & Compound Unique Constraint
    console.log('\n[Test 6] Testing Proposal Submission & Duplicate Prevention...');
    const proposal = await Proposal.create({
      project: project._id,
      freelancer: freelancerUser._id,
      bidAmount: 1400,
      estimatedDays: 10,
      coverLetter: 'I have extensive experience building scalable dashboards with real-time WebSockets and MongoDB. I would love to build this platform for you.'
    });
    console.log(`[PASS] Proposal submitted by Freelancer (ID: ${proposal._id}) for Project (ID: ${project._id})`);

    // Attempt duplicate proposal from same freelancer on same project
    let duplicateProposalBlocked = false;
    try {
      await Proposal.create({
        project: project._id,
        freelancer: freelancerUser._id,
        bidAmount: 1200,
        estimatedDays: 7,
        coverLetter: 'Second proposal attempt which should be rejected by compound unique index.'
      });
    } catch (err) {
      if (err.code === 11000) duplicateProposalBlocked = true;
    }
    if (!duplicateProposalBlocked) throw new Error('FAILED: Freelancer was able to submit duplicate proposal!');
    console.log('[PASS] Duplicate proposal from same freelancer successfully prevented by compound unique index!');

    // 7. Test Notification Model
    console.log('\n[Test 7] Testing Notification Creation & Status...');
    const notification = await Notification.create({
      recipient: clientUser._id,
      sender: freelancerUser._id,
      type: 'PROPOSAL_RECEIVED',
      project: project._id,
      proposal: proposal._id,
      message: `Bob Freelancer submitted a proposal of $1,400 for "${project.title}"`
    });
    console.log(`[PASS] Notification generated: "${notification.message}"`);

    // Verify unread notification query
    const unreadCount = await Notification.countDocuments({ recipient: clientUser._id, isRead: false });
    if (unreadCount !== 1) throw new Error(`Expected 1 unread notification, got ${unreadCount}`);
    console.log(`[PASS] Unread notifications count query confirmed: ${unreadCount}`);

    // 8. Test ProjectEvent Timeline Model
    console.log('\n[Test 8] Testing ProjectEvent Timeline Model...');
    const event1 = await ProjectEvent.create({
      project: project._id,
      actor: clientUser._id,
      action: 'PROJECT_CREATED',
      metadata: { initialBudget: 1500 }
    });

    const event2 = await ProjectEvent.create({
      project: project._id,
      actor: freelancerUser._id,
      action: 'PROPOSAL_SUBMITTED',
      metadata: { proposalId: proposal._id, bidAmount: 1400 }
    });

    const timeline = await ProjectEvent.find({ project: project._id }).sort({ timestamp: 1 });
    if (timeline.length !== 2) throw new Error(`Expected 2 timeline events, got ${timeline.length}`);
    console.log(`[PASS] Project event timeline verified with ${timeline.length} sequential event(s).`);

    // Clean up test records
    console.log('\n[Cleanup] Cleaning up test records...');
    await ProjectEvent.deleteMany({ project: project._id });
    await Notification.deleteMany({ project: project._id });
    await Proposal.deleteMany({ project: project._id });
    await Project.deleteOne({ _id: project._id });
    await User.deleteMany({ _id: { $in: [clientUser._id, freelancerUser._id] } });
    console.log('[PASS] Test records cleaned up.');

    console.log('\n========================================================');
    console.log('   >>> ALL STAGE 3 MONGODB TESTS PASSED 100%! <<<       ');
    console.log('========================================================');

  } catch (error) {
    console.error('\n[STAGE 3 TEST FAILURE]:', error);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

testStage3();
