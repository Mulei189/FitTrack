import axios from 'axios';

const testRealAPI = async () => {
    try {
        console.log('🔍 TESTING REAL API CALLS');
        console.log('============================');
        
        // First, let's try to login to see what happens
        console.log('\n1️⃣ Testing login...');
        try {
            const loginResponse = await axios.post('http://localhost:5500/api/auth/login', {
                email: 'donaldtrump@example.com',
                password: 'password123'
            });
            console.log('✅ Login successful');
            console.log('Token received:', loginResponse.data.token ? 'YES' : 'NO');
            
            const token = loginResponse.data.token;
            
            // Get members
            console.log('\n2️⃣ Getting members...');
            const membersResponse = await axios.get('http://localhost:5500/api/users/members', {
                headers: { Authorization: `Bearer ${token}` }
            });
            console.log('✅ Members retrieved:', membersResponse.data.length);
            
            if (membersResponse.data.length === 0) {
                console.log('❌ No members found');
                return;
            }
            
            const member = membersResponse.data[0];
            console.log('Using member:', member.name || member.email);
            
            // Create workout with today's date
            console.log('\n3️⃣ Creating today\'s workout...');
            const todayWorkoutData = {
                name: "Today API Test Workout",
                description: "Testing today's workout creation via API",
                date: new Date().toISOString().split('T')[0], // Today
                assignedTo: member._id,
                exercises: [
                    { name: "Push-ups", sets: 3, reps: 15 },
                    { name: "Squats", sets: 3, reps: 20 }
                ]
            };
            
            console.log('Sending data:', todayWorkoutData);
            
            const todayResponse = await axios.post(
                'http://localhost:5500/api/workouts/create',
                todayWorkoutData,
                { headers: { Authorization: `Bearer ${token}` } }
            );
            
            console.log('✅ Today workout created!');
            console.log('Response:', todayResponse.data);
            
            // Create workout with tomorrow's date
            console.log('\n4️⃣ Creating tomorrow\'s workout...');
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            const tomorrowWorkoutData = {
                name: "Tomorrow API Test Workout",
                description: "Testing tomorrow's workout creation via API",
                date: tomorrow.toISOString().split('T')[0], // Tomorrow
                assignedTo: member._id,
                exercises: [
                    { name: "Push-ups", sets: 3, reps: 15 },
                    { name: "Squats", sets: 3, reps: 20 }
                ]
            };
            
            console.log('Sending data:', tomorrowWorkoutData);
            
            const tomorrowResponse = await axios.post(
                'http://localhost:5500/api/workouts/create',
                tomorrowWorkoutData,
                { headers: { Authorization: `Bearer ${token}` } }
            );
            
            console.log('✅ Tomorrow workout created!');
            console.log('Response:', tomorrowResponse.data);
            
            // Check today's workouts
            console.log('\n5️⃣ Checking today\'s workouts...');
            const todayWorkoutsResponse = await axios.get('http://localhost:5500/api/workouts/today', {
                headers: { Authorization: `Bearer ${token}` }
            });
            
            console.log('Today\'s workouts response:', todayWorkoutsResponse.data);
            const todayWorkouts = todayWorkoutsResponse.data.data?.allWorkouts || [];
            console.log('Today\'s workouts found:', todayWorkouts.length);
            
            todayWorkouts.forEach(workout => {
                console.log(`  - ${workout.name} (${workout.date})`);
            });
            
            // Check all workouts
            console.log('\n6️⃣ Checking all workouts...');
            const allWorkoutsResponse = await axios.get('http://localhost:5500/api/workouts', {
                headers: { Authorization: `Bearer ${token}` }
            });
            
            console.log('All workouts response:', allWorkoutsResponse.data);
            const allWorkouts = allWorkoutsResponse.data.workouts || [];
            console.log('All workouts found:', allWorkouts.length);
            
            allWorkouts.forEach(workout => {
                console.log(`  - ${workout.name} (${workout.date})`);
            });
            
        } catch (authError) {
            console.log('❌ Auth failed:', authError.response?.data || authError.message);
        }
        
    } catch (error) {
        console.error('❌ API test failed:', error.response?.data || error.message);
    }
};

testRealAPI();
