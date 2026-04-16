import mongoose from 'mongoose';
import Workout from '../Models/workoutPlan.js';

const testTodayWorkouts = async () => {
    try {
        await mongoose.connect('mongodb://localhost:27017/fittrack');
        console.log('✅ Connected to MongoDB\n');

        // Get today's date using UTC (matching the database storage)
        const today = new Date();
        const utcYear = today.getUTCFullYear();
        const utcMonth = today.getUTCMonth();
        const utcDate = today.getUTCDate();
        
        const todayStart = new Date(Date.UTC(utcYear, utcMonth, utcDate));
        const todayEnd = new Date(Date.UTC(utcYear, utcMonth, utcDate + 1));
        
        console.log('📅 TODAY\'S DATE RANGE (UTC):');
        console.log('================================');
        console.log('Start:', todayStart.toISOString());
        console.log('End:  ', todayEnd.toISOString());
        console.log('Local:', todayStart.toLocaleDateString());
        console.log();

        // Query today's workouts
        const query = {
            date: { 
                $gte: todayStart, 
                $lt: todayEnd 
            }
        };
        
        console.log('🔍 QUERYING WORKOUTS:');
        console.log('================================');
        console.log('Query:', JSON.stringify(query, null, 2));
        console.log();

        const todayWorkouts = await Workout.find(query)
            .populate('createdBy', 'name email role')
            .populate('assignedTo', 'name email')
            .sort({ date: 1 });

        console.log(`✅ FOUND ${todayWorkouts.length} WORKOUT(S) TODAY\n`);
        
        if (todayWorkouts.length === 0) {
            console.log('⚠️  No workouts found for today');
        } else {
            todayWorkouts.forEach((workout, index) => {
                console.log(`Workout ${index + 1}:`);
                console.log('  Name:', workout.name);
                console.log('  ID:', workout._id);
                console.log('  Stored Date:', workout.date.toISOString());
                console.log('  Local Date:', workout.date.toLocaleDateString());
                console.log('  Status:', workout.status);
                console.log('  Assigned To:', workout.assignedTo.map(m => m.name).join(', '));
                console.log('  Created By:', workout.createdBy?.name);
                console.log('  Exercises:', workout.exercises.length);
                console.log();
            });
        }

        // Show all workouts in database for reference
        console.log('📊 ALL WORKOUTS IN DATABASE:');
        console.log('================================');
        const allWorkouts = await Workout.find({})
            .select('name date status')
            .sort({ date: 1 });

        allWorkouts.forEach((workout, index) => {
            const isToday = workout.date >= todayStart && workout.date < todayEnd;
            const marker = isToday ? '✅ TODAY' : '   ';
            console.log(`${marker} | ${workout.name.padEnd(30)} | ${workout.date.toISOString().split('T')[0]} | ${workout.status}`);
        });

    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        await mongoose.connection.close();
        console.log('\n✅ MongoDB connection closed');
    }
};

testTodayWorkouts();
