import mongoose from 'mongoose';
import Workout from '../Models/workoutPlan.js';
import User from '../Models/user.js';
import { MONGO_URI } from '../Config/env.js';

async function testWorkoutCreation() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGO_URI);
    console.log('✓ Connected to MongoDB');

    // Get a trainer
    console.log('\nFetching trainer...');
    const trainer = await User.findOne({ role: 'trainer' });
    console.log('Trainer found:', trainer ? `${trainer.name} (${trainer._id})` : 'None');

    if (!trainer) {
      console.error('❌ No trainer found! Please create a trainer first.');
      process.exit(1);
    }

    // Get a member
    console.log('\nFetching member...');
    const member = await User.findOne({ role: 'member' });
    console.log('Member found:', member ? `${member.name} (${member._id})` : 'None');

    if (!member) {
      console.error('❌ No member found! Please create a member first.');
      process.exit(1);
    }

    // Create test workout
    const testWorkout = {
      name: 'Test Workout ' + new Date().toISOString(),
      description: 'This is a test workout',
      createdBy: trainer._id,
      assignedTo: [member._id],
      exercises: [
        {
          name: 'Push-ups',
          sets: 3,
          reps: 10
        },
        {
          name: 'Squats',
          sets: 4,
          reps: 15
        }
      ],
      date: new Date(),
      status: 'scheduled',
      completedBy: [],
      attendanceMarked: false,
      completionRate: 0
    };

    console.log('\n🔍 Attempting to create workout with data:');
    console.log(JSON.stringify(testWorkout, null, 2));

    const createdWorkout = await Workout.create(testWorkout);

    console.log('\n✅ Workout created successfully!');
    console.log('Workout ID:', createdWorkout._id);
    console.log('Workout name:', createdWorkout.name);
    console.log('Created by:', createdWorkout.createdBy);
    console.log('Assigned to:', createdWorkout.assignedTo);
    console.log('Exercises count:', createdWorkout.exercises.length);

    // Verify by fetching
    console.log('\n🔍 Verifying by fetching from database...');
    const fetched = await Workout.findById(createdWorkout._id);
    console.log('Fetched workout:', fetched ? 'Found' : 'Not found');
    
    if (fetched) {
      console.log('Fetched data:', {
        name: fetched.name,
        description: fetched.description,
        createdBy: fetched.createdBy,
        assignedTo: fetched.assignedTo,
        exercisesCount: fetched.exercises.length
      });
    }

    console.log('\n✓ Test completed successfully!');
    process.exit(0);

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    if (error.errors) {
      console.error('Validation errors:', error.errors);
    }
    console.error('Full error:', error);
    process.exit(1);
  }
}

testWorkoutCreation();
