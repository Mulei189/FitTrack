import mongoose from 'mongoose';
import Workout from '../Models/workoutPlan.js';

const testTimezoneIssues = async () => {
    try {
        await mongoose.connect('mongodb://localhost:27017/fittrack');
        console.log('✅ Connected to MongoDB');

        // Test different timezone scenarios
        console.log('\n🌍 TIMEZONE ANALYSIS');
        console.log('================================');
        
        // Get current timezone info
        const now = new Date();
        console.log('Current timezone:', Intl.DateTimeFormat().resolvedOptions().timeZone);
        console.log('Current local time:', now.toLocaleString());
        console.log('Current UTC time:', now.toISOString());
        
        // Test how dates are processed in the controller
        console.log('\n📅 DATE PROCESSING TEST');
        console.log('================================');
        
        const testDates = [
            '2026-03-16',  // YYYY-MM-DD format (from frontend)
            '2026-03-16T10:30:00.000Z',  // ISO format
            new Date()  // Date object
        ];
        
        for (const testDate of testDates) {
            console.log(`\n🔍 Testing date: ${testDate}`);
            
            let workoutDate;
            if (typeof testDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(testDate)) {
                const [year, month, day] = testDate.split('-');
                workoutDate = new Date(Date.UTC(parseInt(year), parseInt(month) - 1, parseInt(day), 0, 0, 0, 0));
                console.log('   Processed as UTC midnight (YYYY-MM-DD)');
            } else if (typeof testDate === 'string' && testDate.includes('T')) {
                workoutDate = new Date(testDate);
                console.log('   Processed as ISO string');
            } else {
                workoutDate = new Date(testDate);
                console.log('   Processed as Date object');
            }
            
            console.log(`   ISO: ${workoutDate.toISOString()}`);
            console.log(`   Local: ${workoutDate.toLocaleString()}`);
            console.log(`   UTC Date: ${workoutDate.getUTCDate()}/${workoutDate.getUTCMonth() + 1}/${workoutDate.getUTCFullYear()}`);
            console.log(`   Local Date: ${workoutDate.getDate()}/${workoutDate.getMonth() + 1}/${workoutDate.getFullYear()}`);
        }
        
        // Check existing workouts and their dates
        console.log('\n💾 EXISTING WORKOUTS ANALYSIS');
        console.log('================================');
        
        const workouts = await Workout.find({});
        console.log(`Found ${workouts.length} workouts in database`);
        
        workouts.forEach((workout, index) => {
            console.log(`\n📋 Workout ${index + 1}: ${workout.name}`);
            console.log(`   Stored ISO: ${workout.date.toISOString()}`);
            console.log(`   Local display: ${workout.date.toLocaleString()}`);
            console.log(`   UTC date: ${workout.date.getUTCDate()}/${workout.date.getUTCMonth() + 1}/${workout.date.getUTCFullYear()}`);
            console.log(`   Local date: ${workout.date.getDate()}/${workout.date.getMonth() + 1}/${workout.date.getFullYear()}`);
            
            // Check if this workout should appear in "today's" workouts
            const today = new Date();
            const todayStart = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
            const todayEnd = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate() + 1));
            
            const isToday = workout.date >= todayStart && workout.date < todayEnd;
            console.log(`   Should appear in today's workouts: ${isToday ? 'YES' : 'NO'}`);
        });
        
        // Test today's workout query logic
        console.log('\n🔍 TODAY\'S WORKOUT QUERY TEST');
        console.log('================================');
        
        const today = new Date();
        const todayStart = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
        const todayEnd = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate() + 1));
        
        console.log(`Today start (UTC): ${todayStart.toISOString()}`);
        console.log(`Today end (UTC): ${todayEnd.toISOString()}`);
        console.log(`Today start (local): ${todayStart.toLocaleString()}`);
        console.log(`Today end (local): ${todayEnd.toLocaleString()}`);
        
        const todayWorkouts = await Workout.find({
            date: { 
                $gte: todayStart, 
                $lt: todayEnd 
            }
        });
        
        console.log(`Today's workouts found: ${todayWorkouts.length}`);
        todayWorkouts.forEach(workout => {
            console.log(`   - ${workout.name} (${workout.date.toISOString()})`);
        });
        
    } catch (error) {
        console.error('❌ Timezone test failed:', error);
    } finally {
        await mongoose.disconnect();
    }
};

testTimezoneIssues();
