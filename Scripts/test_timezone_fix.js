import mongoose from 'mongoose';
import Workout from '../Models/workoutPlan.js';

const testTimezoneFix = async () => {
    try {
        await mongoose.connect('mongodb://localhost:27017/fittrack');
        console.log('✅ Connected to MongoDB');

        // Test the new date processing logic
        console.log('\n🔧 TESTING TIMEZONE FIX');
        console.log('================================');
        
        const testDate = '2026-03-16';
        console.log(`Testing date: ${testDate}`);
        
        // New logic (fixed)
        const [year, month, day] = testDate.split('-');
        const workoutDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
        
        console.log(`Fixed date storage: ${workoutDate.toISOString()}`);
        console.log(`Local display: ${workoutDate.toLocaleString()}`);
        console.log(`Local date: ${workoutDate.getDate()}/${workoutDate.getMonth() + 1}/${workoutDate.getFullYear()}`);
        
        // Create a test workout with the new logic
        const testWorkout = await Workout.create({
            name: "Timezone Test Workout",
            description: "Testing timezone fix",
            createdBy: new mongoose.Types.ObjectId(),
            assignedTo: [new mongoose.Types.ObjectId()],
            exercises: [{ name: "Test", sets: 1, reps: 1 }],
            date: workoutDate,
            status: "scheduled",
            completedBy: [],
            attendanceMarked: false,
            completionRate: 0
        });
        
        console.log(`✅ Test workout created: ${testWorkout._id}`);
        
        // Test the new getTodayWorkouts logic
        const today = new Date();
        const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        const todayEnd = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
        
        console.log(`\n🔍 Today's range (local):`);
        console.log(`   Start: ${todayStart.toISOString()} (${todayStart.toLocaleDateString()})`);
        console.log(`   End: ${todayEnd.toISOString()} (${todayEnd.toLocaleDateString()})`);
        
        // Check if our test workout appears in today's workouts
        const todayWorkouts = await Workout.find({
            date: { 
                $gte: todayStart, 
                $lt: todayEnd 
            }
        });
        
        console.log(`\n📋 Today's workouts found: ${todayWorkouts.length}`);
        todayWorkouts.forEach(workout => {
            console.log(`   - ${workout.name} (${workout.date.toISOString()})`);
        });
        
        // Check if our test workout is included
        const isFound = todayWorkouts.some(w => w._id.toString() === testWorkout._id.toString());
        console.log(`\n✅ Test workout appears in today's workouts: ${isFound ? 'YES' : 'NO'}`);
        
        // Clean up
        await Workout.findByIdAndDelete(testWorkout._id);
        console.log('\n🧹 Test workout cleaned up');
        
    } catch (error) {
        console.error('❌ Timezone fix test failed:', error);
    } finally {
        await mongoose.disconnect();
    }
};

testTimezoneFix();
