import mongoose from 'mongoose';
import Workout from '../Models/workoutPlan.js';

const testWorkoutCreation = async () => {
    try {
        await mongoose.connect('mongodb://localhost:27017/fittrack');
        console.log('✅ Connected to MongoDB');

        // Check current count
        const currentCount = await Workout.countDocuments();
        console.log(`📊 Current workout count: ${currentCount}`);

        // Create a test workout
        const testWorkout = {
            name: "Test Workout for Debug",
            description: "This is a test workout to debug storage issue",
            createdBy: new mongoose.Types.ObjectId(), // Temporary ID
            assignedTo: [new mongoose.Types.ObjectId()], // Temporary ID
            exercises: [
                { name: "Push-ups", sets: 3, reps: 15 },
                { name: "Squats", sets: 3, reps: 20 }
            ],
            date: new Date(),
            status: "scheduled",
            completedBy: [],
            attendanceMarked: false,
            completionRate: 0
        };

        console.log('🔍 Creating test workout...');
        const createdWorkout = await Workout.create(testWorkout);
        console.log('✅ Workout created successfully!');
        console.log(`   ID: ${createdWorkout._id}`);
        console.log(`   Name: ${createdWorkout.name}`);

        // Verify it was saved
        const foundWorkout = await Workout.findById(createdWorkout._id);
        console.log(`🔍 Verification: ${foundWorkout ? 'Found' : 'Not found'}`);

        // Check new count
        const newCount = await Workout.countDocuments();
        console.log(`📊 New workout count: ${newCount}`);

        // List all workouts
        const allWorkouts = await Workout.find({});
        console.log(`\n📋 All workouts in database (${allWorkouts.length}):`);
        allWorkouts.forEach((workout, index) => {
            console.log(`${index + 1}. ${workout.name} (ID: ${workout._id})`);
        });

        // Clean up - remove the test workout
        await Workout.findByIdAndDelete(createdWorkout._id);
        console.log('\n🧹 Test workout cleaned up');

    } catch (error) {
        console.error('❌ Test failed:', error);
    } finally {
        await mongoose.disconnect();
        console.log('🔌 Disconnected from MongoDB');
    }
};

testWorkoutCreation();
