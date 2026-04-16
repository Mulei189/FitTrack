import axios from 'axios';

const testWorkoutRoutes = async () => {
    const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY5YTZkYjIxOGY2NzIxMDM4MTI3MzY5Iiwicm9sZSI6InRyYWluZXIiLCJpYXQiOjE3NzI2MjM1MzEsImV4cCI6MTc3MjcwOTkzMX0.h6KbB6GKEX4i3yI7h9iIFOgMpSz2exk1-UIqAch8HAg';
    
    try {
        console.log('🧪 Testing workout routes...');
        
        // Test 1: Get today's workouts
        console.log('\n1. Testing GET /api/workouts/today');
        try {
            const todayResponse = await axios.get('http://localhost:5500/api/workouts/today', {
                headers: { Authorization: `Bearer ${token}` }
            });
            console.log('✅ /api/workouts/today - SUCCESS');
            console.log(`   Found ${todayResponse.data.data?.allWorkouts?.length || 0} workouts`);
            
            if (todayResponse.data.data?.allWorkouts?.length > 0) {
                const firstWorkout = todayResponse.data.data.allWorkouts[0];
                console.log(`   First workout: ${firstWorkout.name} (${firstWorkout._id})`);
                
                // Test 2: Try to complete the first workout
                console.log('\n2. Testing POST /api/workouts/:id/complete');
                try {
                    const completeResponse = await axios.post(
                        `http://localhost:5500/api/workouts/${firstWorkout._id}/complete`,
                        {
                            memberId: firstWorkout.assignedTo[0]._id,
                            duration: 45,
                            difficulty: 'moderate',
                            notes: 'Test completion'
                        },
                        { headers: { Authorization: `Bearer ${token}` } }
                    );
                    console.log('✅ /api/workouts/:id/complete - SUCCESS');
                    console.log(`   Response: ${completeResponse.data.message}`);
                } catch (completeError) {
                    console.log('❌ /api/workouts/:id/complete - FAILED');
                    console.log(`   Status: ${completeError.response?.status}`);
                    console.log(`   Message: ${completeError.response?.data?.message}`);
                }
            }
        } catch (todayError) {
            console.log('❌ /api/workouts/today - FAILED');
            console.log(`   Status: ${todayError.response?.status}`);
            console.log(`   Message: ${todayError.response?.data?.message}`);
        }
        
        // Test 3: Test route existence
        console.log('\n3. Testing route registration...');
        try {
            const routesResponse = await axios.get('http://localhost:5500/api/workouts', {
                headers: { Authorization: `Bearer ${token}` }
            });
            console.log('✅ /api/workouts - Route exists');
            console.log(`   Found ${routesResponse.data.workouts?.length || 0} total workouts`);
        } catch (routesError) {
            console.log('❌ /api/workouts - Route not found or failed');
            console.log(`   Status: ${routesError.response?.status}`);
        }
        
    } catch (error) {
        console.error('❌ Test failed:', error.message);
    }
};

testWorkoutRoutes();
