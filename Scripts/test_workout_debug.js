import mongoose from 'mongoose';
import Workout from '../Models/workoutPlan.js';

// Test script to debug workout completion issues
const debugWorkout = async () => {
    try {
        // Connect to database
        await mongoose.connect('mongodb://localhost:27017/fittrack');
        console.log('Connected to MongoDB');

        // Get all workouts
        const allWorkouts = await Workout.find({});
        console.log(`\n📋 Total workouts in database: ${allWorkouts.length}`);

        if (allWorkouts.length === 0) {
            console.log('❌ No workouts found in database');
            return;
        }

        // Show details of each workout
        allWorkouts.forEach((workout, index) => {
            console.log(`\n🏋️ Workout ${index + 1}:`);
            console.log(`   ID: ${workout._id}`);
            console.log(`   Name: ${workout.name}`);
            console.log(`   Date: ${workout.date}`);
            console.log(`   Status: ${workout.status || 'UNDEFINED'}`);
            console.log(`   CompletedBy: ${workout.completedBy ? workout.completedBy.length : 0} members`);
            console.log(`   AssignedTo: ${workout.assignedTo ? workout.assignedTo.length : 0} members`);
            console.log(`   Has new fields: ${!!workout.status && !!workout.completedBy}`);
        });

        // Test finding a specific workout (replace with actual ID from error)
        const testId = '69a814c'; // Partial ID from error
        const matchingWorkouts = allWorkouts.filter(w => 
            w._id.toString().startsWith(testId)
        );
        
        console.log(`\n🔍 Workouts matching ID "${testId}": ${matchingWorkouts.length}`);
        matchingWorkouts.forEach(workout => {
            console.log(`   Found: ${workout.name} (${workout._id})`);
        });

        // Check today's workouts
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const todayWorkouts = allWorkouts.filter(workout => {
            const workoutDate = new Date(workout.date);
            return workoutDate >= today && workoutDate < tomorrow;
        });

        console.log(`\n📅 Today's workouts: ${todayWorkouts.length}`);
        todayWorkouts.forEach(workout => {
            console.log(`   - ${workout.name} at ${new Date(workout.date).toLocaleTimeString()}`);
        });

    } catch (error) {
        console.error('❌ Debug error:', error);
    } finally {
        await mongoose.disconnect();
    }
};

debugWorkout();
