#!/usr/bin/env node

/**
 * Multi-user isolation functionality test
 * Verify system user data security isolation
 */

const fetch = require('node-fetch');

const API_BASE_URL = 'http://localhost:8000';

// Test users
const USER_1 = 'user_001';
const USER_2 = 'user_002';

async function testUserIsolation() {
    console.log('🔒 Verifying multi-user data isolation...\n');

  try {
    // 1. User 1 creates Job
    console.log('👤 User 1 creating Job...');
    const job1Response = await fetch(`${API_BASE_URL}/jobs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-User-ID': USER_1,
      },
      body: JSON.stringify({
        tasks: [
          { type: 'gaussian_blur', parameters: { kernel_size: 15 } }
        ]
      })
    });
    const job1 = await job1Response.json();
    console.log(`✅ User 1 Job created successfully: ${job1.job_id}`);

    // 2. User 2 creates Job
    console.log('👤 User 2 creating Job...');
    const job2Response = await fetch(`${API_BASE_URL}/jobs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-User-ID': USER_2,
      },
      body: JSON.stringify({
        tasks: [
          { type: 'resize', parameters: { target_size: [512, 512] } }
        ]
      })
    });
    const job2 = await job2Response.json();
    console.log(`✅ User 2 Job created successfully: ${job2.job_id}`);

    // 3. Verify User 1 can only see their own Job
    console.log('\n🔍 Verifying User 1 can only access their own Job...');
    const user1JobResponse = await fetch(`${API_BASE_URL}/jobs/${job1.job_id}`, {
      headers: { 'X-User-ID': USER_1 }
    });
    if (user1JobResponse.ok) {
      console.log('✅ User 1 can access their own Job');
    } else {
      console.log('❌ User 1 cannot access their own Job');
    }

    // 4. Verify User 1 cannot access User 2's Job
    console.log('🔍 Verifying User 1 cannot access User 2\'s Job...');
    const user1AccessUser2Job = await fetch(`${API_BASE_URL}/jobs/${job2.job_id}`, {
      headers: { 'X-User-ID': USER_1 }
    });
    if (user1AccessUser2Job.status === 404) {
      console.log('✅ User 1 cannot access User 2\'s Job (correct isolation)');
    } else {
      console.log('❌ User 1 can access User 2\'s Job (isolation failed)');
    }

    // 5. Verify User 2 can only see their own Job
    console.log('\n🔍 Verifying User 2 can only access their own Job...');
    const user2JobResponse = await fetch(`${API_BASE_URL}/jobs/${job2.job_id}`, {
      headers: { 'X-User-ID': USER_2 }
    });
    if (user2JobResponse.ok) {
      console.log('✅ User 2 can access their own Job');
    } else {
      console.log('❌ User 2 cannot access their own Job');
    }

    // 6. Verify User 2 cannot access User 1's Job
    console.log('🔍 Verifying User 2 cannot access User 1\'s Job...');
    const user2AccessUser1Job = await fetch(`${API_BASE_URL}/jobs/${job1.job_id}`, {
      headers: { 'X-User-ID': USER_2 }
    });
    if (user2AccessUser1Job.status === 404) {
      console.log('✅ User 2 cannot access User 1\'s Job (correct isolation)');
    } else {
      console.log('❌ User 2 can access User 1\'s Job (isolation failed)');
    }

    console.log('\n✅ Multi-user data isolation verification completed!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run test
if (require.main === module) {
  testUserIsolation();
}

module.exports = { testUserIsolation };
