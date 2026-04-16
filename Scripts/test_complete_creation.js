import axios from 'axios';

const testCompleteWorkoutCreation = async () => {
    try {
        console.log('🚀 TESTING COMPLETE WORKOUT CREATION FLOW');
        console.log('==========================================');
        
        // Step 1: Login as trainer to get token
        console.log('\n1️⃣ Logging in as trainer...');
        const loginResponse = await axios.post('http://localhost:5500/api/auth/login', {
            email: 'donaldtrump@example.com', // Update with actual trainer email
            password: 'password123' // Update with actual password
        }).catch(err => {
            console.log('❌ Login failed. You may need to update credentials in this script.');
            console.log('💡 Try logging in via browser first to get a valid token');
            return null;
        });
        
        if (!loginResponse) return;
        
        const token = loginResponse.data.token;
        console.log('✅ Login successful');
        
        // Step 2: Get available members
        console.log('\n2️⃣ Fetching available members...');
        const membersResponse = await axios.get('http://localhost:5500/api/users/members', {
            headers: { Authorization: `Bearer ${token}` }
        });
        
        const members = membersResponse.data;
        console.log(`✅ Found ${members.length} members`);
        
        if (members.length === 0) {
            console.log('❌ No members found. Cannot create workout.');
            return;
        }
        
        const member = members[0];
        console.log(`📋 Using member: ${member.name || member.email} (ID: ${member._id})`);
        
        // Step 3: Create a workout
        console.log('\n3️⃣ Creating workout...');
        const workoutData = {
            name: "Test Workout - Timezone Fixed",
            description: "Testing workout creation after timezone fix",
            date: new Date().toISOString().split('T')[0], // Today's date in YYYY-MM-DD
            assignedTo: member._id,
            exercises: [
                { name: "Push-ups", sets: 3, reps: 15 },
                { name: "Squats", sets: 3, reps: 20 },
                { name: "Plank", sets: 1, reps: 60 }
            ]
        };
        
        console.log('📤 Sending workout data:', workoutData);
        
        const createResponse = await axios.post(
            'http://localhost:5500/api/workouts/create',
            workoutData,
            { headers: { Authorization: `Bearer ${token}` } }
        );
        
        console.log('✅ Workout created successfully!');
        console.log('📋 Response:', createResponse.data);
        
        const workoutId = createResponse.data.workout._id;
        console.log(`🆔 Workout ID: ${workoutId}`);
        
        // Step 4: Verify workout appears in today's workouts
        console.log('\n4️⃣ Checking today\'s workouts...');
        const todayResponse = await axios.get('http://localhost:5500/api/workouts/today', {
            headers: { Authorization: `Bearer ${token}` }
        });
        
        console.log('✅ Today\'s workouts response:', todayResponse.data);
        
        const todayWorkouts = todayResponse.data.data?.allWorkouts || [];
        console.log(`📋 Today's workouts found: ${todayWorkouts.length}`);
        
        // Check if our workout is in today's list
        const ourWorkout = todayWorkouts.find(w => w._id === workoutId);
        if (ourWorkout) {
            console.log('🎉 SUCCESS: Workout appears in today\'s workouts!');
            console.log(`📋 Workout: ${ourWorkout.name}`);
            console.log(`📅 Date: ${ourWorkout.date}`);
        } else {
            console.log('❌ ISSUE: Workout not found in today\'s workouts');
        }
        
        // Step 5: Fetch all workouts for trainer
        console.log('\n5️⃣ Fetching all trainer workouts...');
        const allWorkoutsResponse = await axios.get('http://localhost:5500/api/workouts', {
            headers: { Authorization: `Bearer ${token}` }
        });
        
        const allWorkouts = allWorkoutsResponse.data.workouts || [];
        console.log(`📋 Total workouts for trainer: ${allWorkouts.length}`);
        
        const ourWorkoutInAll = allWorkouts.find(w => w._id === workoutId);
        if (ourWorkoutInAll) {
            console.log('✅ Workout found in trainer\'s complete list');
        } else {
            console.log('❌ Workout not found in trainer\'s list');
        }
        
        console.log('\n🎉 WORKOUT CREATION TEST COMPLETE!');
        console.log('==========================================');
        
    } catch (error) {
        console.error('❌ Test failed:', error.response?.data || error.message);
        if (error.response?.status === 401) {
            console.log('💡 Authentication failed - check login credentials');
        }
        if (error.response?.status === 403) {
            console.log('💡 Authorization failed - user may not have trainer role');
        }
        if (error.code === 'ECONNREFUSED') {
            console.log('💡 Server not running - start with: npm start');
        }
    }
};

testCompleteWorkoutCreation();
