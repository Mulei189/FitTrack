import mongoose from 'mongoose';
import Workout from './Models/workoutPlan.js';

const debugSpecificWorkout = async () => {
    try {
        await mongoose.connect('mongodb://localhost:27017/fittrack');
        console.log('Connected to MongoDB');

        const targetId = '69a816e6b852dd989153ba2e';
        
        // Try to find the specific workout
        const workout = await Workout.findById(targetId);
        console.log(`\n🔍 Looking for workout: ${targetId}`);
        console.log(`📋 Found: ${workout ? 'YES' : 'NO'}`);
        
        if (workout) {
            console.log(`🏋️ Workout details:`);
            console.log(`   Name: ${workout.name}`);
            console.log(`   Date: ${workout.date}`);
            console.log(`   Status: ${workout.status || 'UNDEFINED'}`);
            console.log(`   AssignedTo: ${workout.assignedTo}`);
            console.log(`   CompletedBy: ${workout.completedBy || 'EMPTY'}`);
        }

        // Get all workouts to see what's available
        const allWorkouts = await Workout.find({});
        console.log(`\n📋 All workouts in database (${allWorkouts.length}):`);
        
        allWorkouts.forEach((workout, index) => {
            console.log(`${index + 1}. ID: ${workout._id}`);
            console.log(`   Name: ${workout.name}`);
            console.log(`   Date: ${new Date(workout.date).toLocaleString()}`);
            console.log(`   Status: ${workout.status || 'UNDEFINED'}`);
            console.log('');
        });

        // Check if any workout ID starts with the same prefix
        const prefix = targetId.substring(0, 8);
        const similarWorkouts = allWorkouts.filter(w => 
            w._id.toString().startsWith(prefix)
        );
        
        console.log(`\n🔍 Workouts with similar ID prefix "${prefix}": ${similarWorkouts.length}`);
        similarWorkouts.forEach(workout => {
            console.log(`   - ${workout.name} (${workout._id})`);
        });

    } catch (error) {
        console.error('❌ Debug error:', error);
    } finally {
        await mongoose.disconnect();
    }
};

debugSpecificWorkout();
