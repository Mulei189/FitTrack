import mongoose from 'mongoose';
import Workout from '../Models/workoutPlan.js';
import User from '../Models/user.js';

const createAndFetchTodayWorkout = async () => {
    try {
        await mongoose.connect('mongodb://localhost:27017/fittrack');
        console.log('✅ Connected to MongoDB\n');

        // Get today's date using UTC
        const today = new Date();
        const utcYear = today.getUTCFullYear();
        const utcMonth = today.getUTCMonth();
        const utcDate = today.getUTCDate();
        
        const todayDate = new Date(Date.UTC(utcYear, utcMonth, utcDate));
        
        console.log('📅 TODAY\'S DATE:');
        console.log('================================');
        console.log('UTC:', todayDate.toISOString());
        console.log('Local:', todayDate.toLocaleDateString());
        console.log();

        // Find a trainer and member for the test
        const trainer = await User.findOne({ role: 'trainer' });
        const member = await User.findOne({ role: 'member' });

        if (!trainer || !member) {
            console.log('❌ Error: Could not find trainer or member in database');
            console.log('Available users:');
            const users = await User.find({}, 'name role email').limit(10);
            users.forEach(u => console.log(`  - ${u.name} (${u.role})`));
            return;
        }

        console.log('👤 TEST DATA:');
        console.log('================================');
        console.log('Trainer: ', trainer.name, `(${trainer._id})`);
        console.log('Member:  ', member.name, `(${member._id})`);
        console.log();

        // Create test workout for today
        console.log('📝 CREATING WORKOUT FOR TODAY...');
        console.log('================================');
        
        const workoutPayload = {
            name: 'Today Test Workout',
            description: 'Testing today\'s workout creation with UTC fix',
            createdBy: trainer._id,
            assignedTo: [member._id],
            exercises: [
                { name: 'Bench Press', sets: 3, reps: 8 },
                { name: 'Squats', sets: 3, reps: 10 },
                { name: 'Deadlifts', sets: 2, reps: 5 }
            ],
            date: todayDate,
            status: 'scheduled',
            completedBy: [],
            attendanceMarked: false,
            completionRate: 0
        };

        const workout = await Workout.create(workoutPayload);
        console.log('✅ Workout created successfully');
        console.log('   ID:', workout._id);
        console.log('   Name:', workout.name);
        console.log('   Stored Date (ISO):', workout.date.toISOString());
        console.log();

        // Now fetch today's workouts
        console.log('🔍 FETCHING TODAY\'S WORKOUTS...');
        console.log('================================');
        
        const todayStart = new Date(Date.UTC(utcYear, utcMonth, utcDate));
        const todayEnd = new Date(Date.UTC(utcYear, utcMonth, utcDate + 1));
        
        const todayWorkouts = await Workout.find({
            date: { 
                $gte: todayStart, 
                $lt: todayEnd 
            }
        })
        .populate('createdBy', 'name email role')
        .populate('assignedTo', 'name email')
        .sort({ date: 1 });

        console.log(`✅ FOUND ${todayWorkouts.length} WORKOUT(S) TODAY\n`);
        
        todayWorkouts.forEach((w, index) => {
            console.log(`Workout ${index + 1}:`);
            console.log('  Name:', w.name);
            console.log('  ID:', w._id);
            console.log('  Date:', w.date.toISOString());
            console.log('  Status:', w.status);
            console.log('  Assigned To:', w.assignedTo.map(m => m.name).join(', '));
            console.log('  Exercises:', w.exercises.map(e => e.name).join(', '));
            console.log();
        });

        if (todayWorkouts.find(w => w._id.toString() === workout._id.toString())) {
            console.log('✅ SUCCESS: Today\'s workout was fetched correctly!');
        } else {
            console.log('❌ ERROR: Created workout not found in today\'s fetch');
        }

    } catch (error) {
        console.error('❌ Error:', error.message);
        console.error(error);
    } finally {
        await mongoose.connection.close();
        console.log('\n✅ MongoDB connection closed');
    }
};

createAndFetchTodayWorkout();
