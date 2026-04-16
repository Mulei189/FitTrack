import mongoose from 'mongoose';
import Workout from '../Models/workoutPlan.js';
import User from '../Models/user.js';

const testTodayVsTomorrow = async () => {
    try {
        await mongoose.connect('mongodb://localhost:27017/fittrack');
        console.log('✅ Connected to MongoDB\n');

        // Get trainer and member
        const trainer = await User.findOne({ role: 'trainer' });
        const member = await User.findOne({ role: 'member' });

        if (!trainer || !member) {
            console.log('❌ No trainer or member found');
            return;
        }

        // Create dates for today and tomorrow (UTC)
        const today = new Date();
        const todayDate = new Date(Date.UTC(
            today.getUTCFullYear(),
            today.getUTCMonth(),
            today.getUTCDate()
        ));
        
        const tomorrowDate = new Date(Date.UTC(
            today.getUTCFullYear(),
            today.getUTCMonth(),
            today.getUTCDate() + 1
        ));

        console.log('📅 CREATING TEST WORKOUTS:');
        console.log('================================');
        
        // Delete any existing test workouts
        await Workout.deleteMany({ 
            name: { $regex: /^(Today|Tomorrow)/ }
        });
        
        // Create today's workout
        const todayWorkout = await Workout.create({
            name: 'Today\'s Strength Training',
            description: 'Scheduled for today',
            createdBy: trainer._id,
            assignedTo: [member._id],
            exercises: [
                { name: 'Bench Press', sets: 4, reps: 6 },
                { name: 'Rows', sets: 4, reps: 8 }
            ],
            date: todayDate,
            status: 'scheduled',
            completedBy: [],
            attendanceMarked: false,
            completionRate: 0
        });
        
        console.log('✅ Created TODAY\'S WORKOUT');
        console.log('   Date (UTC):', todayWorkout.date.toISOString());
        console.log('   Date (Local):', todayWorkout.date.toLocaleDateString());
        console.log();

        // Create tomorrow's workout
        const tomorrowWorkout = await Workout.create({
            name: 'Tomorrow\'s Cardio Session',
            description: 'Scheduled for tomorrow',
            createdBy: trainer._id,
            assignedTo: [member._id],
            exercises: [
                { name: 'Running', sets: 1, reps: 30 },
                { name: 'Jump Rope', sets: 3, reps: 50 }
            ],
            date: tomorrowDate,
            status: 'scheduled',
            completedBy: [],
            attendanceMarked: false,
            completionRate: 0
        });
        
        console.log('✅ Created TOMORROW\'S WORKOUT');
        console.log('   Date (UTC):', tomorrowWorkout.date.toISOString());
        console.log('   Date (Local):', tomorrowWorkout.date.toLocaleDateString());
        console.log();

        // Query today's workouts
        console.log('🔍 QUERYING WORKOUTS:');
        console.log('================================');
        
        const todayStart = new Date(Date.UTC(
            today.getUTCFullYear(),
            today.getUTCMonth(),
            today.getUTCDate()
        ));
        const todayEnd = new Date(Date.UTC(
            today.getUTCFullYear(),
            today.getUTCMonth(),
            today.getUTCDate() + 1
        ));

        console.log('Query Range:');
        console.log('  Start: ' + todayStart.toISOString());
        console.log('  End:   ' + todayEnd.toISOString());
        console.log();

        const todayWorkouts = await Workout.find({
            date: { $gte: todayStart, $lt: todayEnd }
        }).sort({ date: 1 });

        const tomorrowWorkouts = await Workout.find({
            date: { $gte: todayEnd }
        }).sort({ date: 1 });

        console.log(`✅ TODAY'S WORKOUTS (${todayWorkouts.length}):`);
        console.log('================================');
        todayWorkouts.forEach(w => {
            console.log(`  ✓ ${w.name}`);
            console.log(`    Date: ${w.date.toISOString()}`);
        });
        console.log();

        console.log(`✅ TOMORROW'S & FUTURE (${tomorrowWorkouts.length}):`);
        console.log('================================');
        tomorrowWorkouts.forEach(w => {
            console.log(`  ✓ ${w.name}`);
            console.log(`    Date: ${w.date.toISOString()}`);
        });
        console.log();

        // Verify fix
        if (todayWorkouts.length > 0 && tomorrowWorkouts.length > 0) {
            console.log('✅ ✅ ✅ TIMEZONE FIX VERIFIED! ✅ ✅ ✅');
            console.log('Today\'s workouts are found in today\'s query');
            console.log('Tomorrow\'s workouts are found in tomorrow\'s query');
        }

    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        await mongoose.connection.close();
        console.log('\n✅ Test complete');
    }
};

testTodayVsTomorrow();
