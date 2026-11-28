import mongoose from 'mongoose';
import { connectDB, disconnectDB } from './config/db.js';
import {
  User,
  CodeforcesProfile,
  Problem,
  Submission,
  Analytics,
  Recommendation,
} from './models/index.js';

const runDatabaseTest = async () => {
  console.log('--- Starting Stage 3: MongoDB Database Schema & Index Verification ---');

  try {
    await connectDB();

    const testEmail = 'test_athlete@algocoach.dev';

    // 0. Clean prior test records if any
    const existingTestUser = await User.findOne({ email: testEmail });
    if (existingTestUser) {
      await Promise.all([
        CodeforcesProfile.deleteMany({ userId: existingTestUser._id }),
        Submission.deleteMany({ userId: existingTestUser._id }),
        Analytics.deleteMany({ userId: existingTestUser._id }),
        Recommendation.deleteMany({ userId: existingTestUser._id }),
        User.deleteOne({ _id: existingTestUser._id }),
      ]);
    }
    // Also remove test submission if orphaned
    await Submission.deleteMany({ cfSubmissionId: 213456789 });

    console.log('[Setup] Synchronizing schema indexes on MongoDB...');
    await Promise.all([
      User.syncIndexes(),
      CodeforcesProfile.syncIndexes(),
      Problem.syncIndexes(),
      Submission.syncIndexes(),
      Analytics.syncIndexes(),
      Recommendation.syncIndexes(),
    ]);
    console.log('✓ All 6 collection indexes successfully synchronized.');

    // 1. Test User creation & index
    console.log('[Test 1] Creating User...');
    const user = await User.create({
      name: 'Algorithm Master',
      email: testEmail,
      passwordHash: '$2a$10$abcdefghijklmnopqrstuvwxyz1234567890',
      codeforcesHandle: 'tourist',
    });
    console.log(`✓ User created with ID: ${user._id}`);

    // 2. Test CodeforcesProfile creation linked to User
    console.log('[Test 2] Creating CodeforcesProfile...');
    const profile = await CodeforcesProfile.create({
      userId: user._id,
      handle: 'tourist',
      rating: 3800,
      maxRating: 3979,
      rank: 'legendary grandmaster',
      avatar: 'https://userpic.codeforces.org/avatar.jpg',
      organization: 'ITMO University',
    });
    console.log(`✓ CodeforcesProfile created for handle: ${profile.handle}`);

    // 3. Test Problem creation
    console.log('[Test 3] Creating Canonical Problem...');
    await Problem.deleteMany({ problemId: '1850-A' });
    const problem = await Problem.create({
      problemId: '1850-A',
      contestId: 1850,
      index: 'A',
      name: 'To My Critics',
      rating: 800,
      tags: ['math', 'implementation'],
      url: 'https://codeforces.com/contest/1850/problem/A',
    });
    console.log(`✓ Problem stored: ${problem.problemId} (${problem.name})`);

    // 4. Test Submission creation
    console.log('[Test 4] Storing initial Submission...');
    const submission = await Submission.create({
      userId: user._id,
      cfSubmissionId: 213456789,
      problemId: '1850-A',
      contestId: 1850,
      problemIndex: 'A',
      problemName: 'To My Critics',
      verdict: 'OK',
      programmingLanguage: 'GNU C++20',
      passedTestCount: 15,
      timeConsumedMillis: 31,
      memoryConsumedBytes: 1024,
      tags: ['math', 'implementation'],
      rating: 800,
      creationTimeSeconds: 1689000000,
      submissionTime: new Date(1689000000 * 1000),
    });
    console.log(`✓ Submission stored: cfSubmissionId ${submission.cfSubmissionId}`);

    // 5. Test Submission DEDUPLICATION (must reject duplicate cfSubmissionId for same user)
    console.log('[Test 5] Testing Submission Deduplication Enforcement...');
    let duplicateRejected = false;
    try {
      await Submission.create({
        userId: user._id,
        cfSubmissionId: 213456789, // EXACT SAME ID for SAME USER
        problemId: '1850-A',
        contestId: 1850,
        problemIndex: 'A',
        problemName: 'To My Critics',
        verdict: 'OK',
        creationTimeSeconds: 1689000000,
        submissionTime: new Date(1689000000 * 1000),
      });
    } catch (dupError) {
      if (dupError.code === 11000) {
        duplicateRejected = true;
        console.log('✓ Successfully caught duplicate submission via compound unique index (E11000)!');
      } else {
        throw dupError;
      }
    }

    if (!duplicateRejected) {
      throw new Error('FAILURE: Duplicate submission was NOT rejected by unique compound index!');
    }

    // 6. Test Analytics creation
    console.log('[Test 6] Creating Analytics document...');
    const analytics = await Analytics.create({
      userId: user._id,
      totalSubmissions: 50,
      totalSolved: 42,
      acceptanceRate: 84.0,
      solvedByRating: { '800': 15, '1200': 20, '1500': 7 },
      solvedByTag: { 'math': 15, 'implementation': 20, 'dp': 7 },
      weakTags: [
        { tag: 'dp', attempts: 12, solves: 4, failures: 8, failureRate: 0.67, recommendationPriority: 90 },
      ],
      strongTags: [
        { tag: 'math', solves: 15, attempts: 16, accuracy: 93.75 },
      ],
    });
    console.log(`✓ Analytics document created with weak tag: ${analytics.weakTags[0].tag}`);

    // 7. Test Recommendation creation & idempotency
    console.log('[Test 7] Creating Recommendation document...');
    const today = new Date().toISOString().split('T')[0];
    const rec = await Recommendation.create({
      userId: user._id,
      date: today,
      problemOfTheDay: {
        problemId: '1850-A',
        name: 'To My Critics',
        contestId: 1850,
        index: 'A',
        rating: 800,
        tags: ['math'],
        url: 'https://codeforces.com/contest/1850/problem/A',
        score: 95.5,
        targetWeakTag: 'dp',
        reason: 'Recommended to reinforce basic math logic before tackling complex state transitions.',
      },
      practiceProblems: [
        {
          problemId: '1850-A',
          name: 'Practice Problem 1',
          contestId: 1850,
          index: 'A',
          rating: 800,
          tags: ['math'],
          url: 'https://codeforces.com/contest/1850/problem/A',
          score: 88,
          reason: 'Solidify fundamentals',
        },
      ],
      aiInsights: {
        summary: 'Excellent progress today.',
        strengthsAnalysis: 'Strong in math and implementation.',
        weaknessesAdvice: 'Focus on 1D DP transitions.',
      },
    });
    console.log(`✓ Recommendation document created for date: ${rec.date}`);

    // 8. Test Recommendation Deduplication / Idempotency for same day
    console.log('[Test 8] Testing Recommendation Daily Idempotency...');
    let dupRecRejected = false;
    try {
      await Recommendation.create({
        userId: user._id,
        date: today, // SAME DATE FOR SAME USER
        problemOfTheDay: rec.problemOfTheDay,
        practiceProblems: rec.practiceProblems,
      });
    } catch (dupRecErr) {
      if (dupRecErr.code === 11000) {
        dupRecRejected = true;
        console.log('✓ Successfully caught duplicate daily recommendation bundle via compound unique index (E11000)!');
      } else {
        throw dupRecErr;
      }
    }

    if (!dupRecRejected) {
      throw new Error('FAILURE: Duplicate recommendation was NOT rejected for the same date!');
    }

    // Cleanup test artifacts
    await User.deleteMany({ email: testEmail });
    await CodeforcesProfile.deleteMany({ userId: user._id });
    await Submission.deleteMany({ userId: user._id });
    await Analytics.deleteMany({ userId: user._id });
    await Recommendation.deleteMany({ userId: user._id });
    console.log('✓ Test cleanup complete.');

    console.log('\n========================================================');
    console.log(' ALL STAGE 3 DATABASE CHECKS PASSED SUCCESSFULLY!');
    console.log('========================================================\n');

  } catch (err) {
    console.error('❌ Stage 3 Database Verification Failed:', err);
    process.exit(1);
  } finally {
    await disconnectDB();
    process.exit(0);
  }
};

runDatabaseTest();
