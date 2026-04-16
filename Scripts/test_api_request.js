import http from 'http';
import jwt from 'jsonwebtoken';

// Create a test JWT token (use the trainer ID from your database)
const trainerId = '69b2a89133d49a858fbd279a'; // Donald Trump
const memberId = '69b2a86a33d49a858fbd2793'; // Frank Mulei
const JWT_SECRET = 'b44626a149c0c371d3b353e2fbfe6677d58d2af4a3bc9cc13e27685d34659f83';

const token = jwt.sign(
  { id: trainerId, role: 'trainer' },
  JWT_SECRET,
  { expiresIn: '1d' }
);

console.log('Generated token:', token);

// Prepare the exact same data format as the frontend
const workoutData = {
  name: 'Test Workout from API',
  description: 'Testing API endpoint',
  date: new Date().toISOString().split('T')[0],  // YYYY-MM-DD format
  assignedTo: memberId,
  exercises: [
    {
      name: 'Bench Press',
      sets: 3,
      reps: 10
    },
    {
      name: 'Squats',
      sets: 4,
      reps: 15
    }
  ]
};

console.log('\n🔍 Sending request with data:');
console.log(JSON.stringify(workoutData, null, 2));

const postData = JSON.stringify(workoutData);

const options = {
  hostname: 'localhost',
  port: 5500,
  path: '/api/workouts/create',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(postData),
    'Authorization': `Bearer ${token}`
  }
};

console.log('\n📤 Sending HTTP request...');

const req = http.request(options, (res) => {
  let data = '';

  res.on('data', (chunk) => {
    data += chunk;
  });

  res.on('end', () => {
    console.log('\n✅ Response received!');
    console.log('Status:', res.statusCode);
    console.log('Headers:', res.headers);
    
    try {
      const parsed = JSON.parse(data);
      console.log('Response data:');
      console.log(JSON.stringify(parsed, null, 2));
      
      if (parsed?.workout?._id) {
        console.log('\n✓ Workout was created with ID:', parsed.workout._id);
        console.log('✓ Workout name:', parsed.workout.name);
      }
    } catch (e) {
      console.log('Response (raw):', data);
    }
    
    process.exit(res.statusCode === 201 ? 0 : 1);
  });
});

req.on('error', (e) => {
  console.error('\n❌ Error:', e.message);
  process.exit(1);
});

req.write(postData);
req.end();

console.log('Timeout set to 10 seconds...');
setTimeout(() => {
  console.error('\n❌ Request timed out!');
  process.exit(1);
}, 10000);
