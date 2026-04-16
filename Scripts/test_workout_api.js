import axios from 'axios';

const testWorkoutAPI = async () => {
    try {
        console.log('🔍 Testing workout creation API...');
        
        // First, let's test if we can get a token (you'll need to replace with actual credentials)
        const loginData = {
            email: 'trainer@example.com', // Replace with actual trainer email
            password: 'password123' // Replace with actual password
        };
        
        console.log('🔍 Attempting login...');
        let token;
        try {
            const loginResponse = await axios.post('http://localhost:5500/api/auth/login', loginData);
            token = loginResponse.data.token;
            console.log('✅ Login successful');
        } catch (loginError) {
            console.log('❌ Login failed, using test token...');
            // For testing, you might need to get a valid token from the browser
            token = 'your_test_token_here';
            return console.log('❌ Please get a valid token from browser localStorage and update this script');
        }
        
        // Test fetching members first
        console.log('🔍 Fetching members...');
        const membersResponse = await axios.get('http://localhost:5500/api/users/members', {
            headers: { Authorization: `Bearer ${token}` }
        });
        console.log('✅ Members fetched:', membersResponse.data.length || 'no members found');
        
        if (!membersResponse.data.length) {
            return console.log('❌ No members found. Cannot create workout without a member.');
        }
        
        const firstMember = membersResponse.data[0];
        console.log('🔍 Using member:', firstMember.name, 'ID:', firstMember._id);
        
        // Test workout creation
        const workoutData = {
            name: "Test Workout API",
            description: "Testing workout creation via API",
            date: new Date().toISOString().split('T')[0], // Today's date in YYYY-MM-DD
            assignedTo: firstMember._id,
            exercises: [
                { name: "Push-ups", sets: 3, reps: 15 },
                { name: "Squats", sets: 3, reps: 20 }
            ]
        };
        
        console.log('🔍 Creating workout with data:', workoutData);
        
        const createResponse = await axios.post(
            'http://localhost:5500/api/workouts/create',
            workoutData,
            { headers: { Authorization: `Bearer ${token}` } }
        );
        
        console.log('✅ Workout created successfully!');
        console.log('Response:', createResponse.data);
        
        // Test fetching workouts to verify it was saved
        console.log('🔍 Fetching workouts to verify...');
        const workoutsResponse = await axios.get('http://localhost:5500/api/workouts', {
            headers: { Authorization: `Bearer ${token}` }
        });
        
        console.log('✅ Workouts fetched:', workoutsResponse.data.workouts?.length || 0);
        
        if (workoutsResponse.data.workouts?.length > 0) {
            console.log('📋 Latest workouts:');
            workoutsResponse.data.workouts.slice(-3).forEach((workout, index) => {
                console.log(`  ${index + 1}. ${workout.name} (ID: ${workout._id})`);
            });
        }
        
    } catch (error) {
        console.error('❌ API test failed:', error.response?.data || error.message);
        if (error.response?.status === 401) {
            console.log('❌ Authentication failed. Please check your token.');
        }
        if (error.response?.status === 403) {
            console.log('❌ Authorization failed. User might not have trainer role.');
        }
    }
};

testWorkoutAPI();
