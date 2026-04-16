import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../Models/user.js';
import Workout from '../Models/workoutPlan.js';

const testCompleteWorkoutFlow = async () => {
    try {
        await mongoose.connect('mongodb://localhost:27017/fittrack');
        console.log('✅ Connected to MongoDB');

        // Get trainer and member
        const trainer = await User.findOne({ role: 'trainer' });
        const member = await User.findOne({ role: 'member' });
        
        if (!trainer) {
            return console.log('❌ No trainer found in database');
        }
        if (!member) {
            return console.log('❌ No member found in database');
        }

        console.log(`👨‍💼 Trainer: ${trainer.name} (ID: ${trainer._id})`);
        console.log(`👥 Member: ${member.name} (ID: ${member._id})`);

        // Create JWT token for trainer (simulating login)
        const token = jwt.sign(
            { id: trainer._id, role: trainer.role },
            process.env.JWT_SECRET || 'your_jwt_secret_key_here',
            { expiresIn: '24h' }
        );
        console.log('✅ Created JWT token for trainer');

        // Test workout creation data (simulating frontend request)
        const workoutData = {
            name: "Test Full Body Workout",
            description: "Complete workout for testing",
            date: new Date().toISOString().split('T')[0], // Today's date
            assignedTo: member._id,
            exercises: [
                { name: "Push-ups", sets: 3, reps: 15 },
                { name: "Squats", sets: 3, reps: 20 },
                { name: "Plank", sets: 1, reps: 60 }
            ]
        };

        console.log('🔍 Creating workout with data:', workoutData);

        // Create workout (simulating the controller logic)
        let workout;
        try {
            workout = await Workout.create({
                ...workoutData,
                createdBy: trainer._id,
                assignedTo: [member._id], // Ensure it's an array
                status: "scheduled",
                completedBy: [],
                attendanceMarked: false,
                completionRate: 0
            });
            console.log('✅ Workout created successfully!');
            console.log(`   ID: ${workout._id}`);
            console.log(`   Name: ${workout.name}`);
            console.log(`   Assigned to: ${workout.assignedTo}`);
        } catch (createError) {
            console.error('❌ Failed to create workout:', createError);
            return;
        }

        // Verify workout was saved
        const verifyWorkout = await Workout.findById(workout._id);
        if (verifyWorkout) {
            console.log('✅ Workout verified in database!');
            console.log(`   Found workout: ${verifyWorkout.name}`);
        } else {
            console.log('❌ Workout NOT found in database after creation!');
            return;
        }

        // Test fetching workouts for the trainer
        const trainerWorkouts = await Workout.find({ 
            createdBy: trainer._id 
        }).populate('assignedTo', 'name email');

        console.log(`📋 Trainer's workouts: ${trainerWorkouts.length}`);
        trainerWorkouts.forEach((w, index) => {
            console.log(`  ${index + 1}. ${w.name} for ${w.assignedTo[0]?.name || 'Unknown'}`);
        });

        // Test fetching workouts for the member
        const memberWorkouts = await Workout.find({ 
            assignedTo: member._id 
        }).populate('createdBy', 'name email');

        console.log(`📋 Member's workouts: ${memberWorkouts.length}`);
        memberWorkouts.forEach((w, index) => {
            console.log(`  ${index + 1}. ${w.name} by ${w.createdBy?.name || 'Unknown'}`);
        });

        // Test workout completion (simulating member completion)
        console.log('\n🔍 Testing workout completion...');
        const completionData = {
            member: member._id,
            completedAt: new Date(),
            duration: 45,
            difficulty: "moderate",
            notes: "Workout completed successfully",
            trainerNotes: "Great performance!"
        };

        verifyWorkout.completedBy.push(completionData);
        verifyWorkout.attendanceMarked = true;
        verifyWorkout.completionRate = (verifyWorkout.completedBy.length / verifyWorkout.assignedTo.length) * 100;
        
        if (verifyWorkout.completionRate === 100) {
            verifyWorkout.status = "completed";
        }

        await verifyWorkout.save();
        console.log('✅ Workout marked as completed!');

        // Final verification
        const finalWorkout = await Workout.findById(workout._id);
        console.log(`📊 Final status: ${finalWorkout.status}`);
        console.log(`📊 Completion rate: ${finalWorkout.completionRate}%`);
        console.log(`📊 Completed by: ${finalWorkout.completedBy.length} member(s)`);

        console.log('\n🎉 Complete workout flow test PASSED!');

    } catch (error) {
        console.error('❌ Test failed:', error);
    } finally {
        await mongoose.disconnect();
    }
};

testCompleteWorkoutFlow();
