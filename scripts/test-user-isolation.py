#!/usr/bin/env python3
"""
Multi-user data isolation test
Verify system user data security isolation
"""

import asyncio
import aiohttp
import json

API_BASE_URL = 'http://localhost:8000'

# Test users
USER_1 = 'user_001'
USER_2 = 'user_002'

async def test_user_isolation():
    """Test multi-user isolation functionality"""
    print('🔒 Verifying multi-user data isolation...\n')
    
    async with aiohttp.ClientSession() as session:
        try:
            # 1. User 1 creates Job
            print('👤 User 1 creating Job...')
            job1_data = {
                "tasks": [
                    {"type": "gaussian_blur", "parameters": {"kernel_size": 15}}
                ]
            }
            async with session.post(
                f'{API_BASE_URL}/jobs',
                headers={'Content-Type': 'application/json', 'X-User-ID': USER_1},
                json=job1_data
            ) as response:
                job1 = await response.json()
                print(f'✅ User 1 Job created successfully: {job1["job_id"]}')

            # 2. User 2 creates Job
            print('👤 User 2 creating Job...')
            job2_data = {
                "tasks": [
                    {"type": "resize", "parameters": {"target_size": [512, 512]}}
                ]
            }
            async with session.post(
                f'{API_BASE_URL}/jobs',
                headers={'Content-Type': 'application/json', 'X-User-ID': USER_2},
                json=job2_data
            ) as response:
                job2 = await response.json()
                print(f'✅ User 2 Job created successfully: {job2["job_id"]}')

            # 3. Verify User 1 can only see their own Job
            print('\n🔍 Verifying User 1 can only access their own Job...')
            async with session.get(
                f'{API_BASE_URL}/jobs/{job1["job_id"]}',
                headers={'X-User-ID': USER_1}
            ) as response:
                if response.status == 200:
                    print('✅ User 1 can access their own Job')
                else:
                    print('❌ User 1 cannot access their own Job')

            # 4. Verify User 1 cannot access User 2's Job
            print('🔍 Verifying User 1 cannot access User 2\'s Job...')
            async with session.get(
                f'{API_BASE_URL}/jobs/{job2["job_id"]}',
                headers={'X-User-ID': USER_1}
            ) as response:
                if response.status == 404:
                    print('✅ User 1 cannot access User 2\'s Job (correct isolation)')
                else:
                    print('❌ User 1 can access User 2\'s Job (isolation failed)')

            # 5. Verify User 2 can only see their own Job
            print('\n🔍 Verifying User 2 can only access their own Job...')
            async with session.get(
                f'{API_BASE_URL}/jobs/{job2["job_id"]}',
                headers={'X-User-ID': USER_2}
            ) as response:
                if response.status == 200:
                    print('✅ User 2 can access their own Job')
                else:
                    print('❌ User 2 cannot access their own Job')

            # 6. Verify User 2 cannot access User 1's Job
            print('🔍 Verifying User 2 cannot access User 1\'s Job...')
            async with session.get(
                f'{API_BASE_URL}/jobs/{job1["job_id"]}',
                headers={'X-User-ID': USER_2}
            ) as response:
                if response.status == 404:
                    print('✅ User 2 cannot access User 1\'s Job (correct isolation)')
                else:
                    print('❌ User 2 can access User 1\'s Job (isolation failed)')

            print('\n✅ Multi-user data isolation verification completed!')

        except Exception as error:
            print(f'❌ Test failed: {error}')

if __name__ == '__main__':
    asyncio.run(test_user_isolation())
