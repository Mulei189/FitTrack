// Simple test to verify API endpoints are working
import axios from 'axios';

const testAPIEndpoints = async () => {
    const baseURL = 'http://localhost:5500';
    
    console.log('🔍 Testing API endpoints...');
    
    try {
        // Test basic server connection
        console.log('1. Testing server connection...');
        const healthResponse = await axios.get(`${baseURL}/`);
        console.log('✅ Server is running:', healthResponse.data.message);
        
        // Test auth endpoint
        console.log('2. Testing auth endpoint...');
        try {
            const authResponse = await axios.post(`${baseURL}/api/auth/login`, {
                email: 'donaldtrump@example.com', // Update with actual trainer email
                password: 'password123' // Update with actual password
            });
            console.log('✅ Auth endpoint working');
            console.log('Token received:', authResponse.data.token ? 'YES' : 'NO');
            
            // Test workout endpoint with token
            if (authResponse.data.token) {
                console.log('3. Testing workout endpoint with token...');
                const workoutsResponse = await axios.get(`${baseURL}/api/workouts`, {
                    headers: { Authorization: `Bearer ${authResponse.data.token}` }
                });
                console.log('✅ Workout endpoint working');
                console.log('Workouts found:', workoutsResponse.data.workouts?.length || 0);
            }
        } catch (authError) {
            console.log('❌ Auth test failed:', authError.response?.data?.message || authError.message);
        }
        
        // Test members endpoint
        console.log('4. Testing members endpoint...');
        try {
            const membersResponse = await axios.get(`${baseURL}/api/users/members`);
            console.log('✅ Members endpoint working');
            console.log('Members found:', membersResponse.data?.length || 0);
        } catch (membersError) {
            console.log('❌ Members test failed:', membersError.response?.data?.message || membersError.message);
        }
        
    } catch (error) {
        console.error('❌ API test failed:', error.message);
        if (error.code === 'ECONNREFUSED') {
            console.log('❌ Server is not running or not accessible');
        }
    }
};

testAPIEndpoints();
