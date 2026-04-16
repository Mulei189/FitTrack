import mongoose from 'mongoose';
import Workout from './Models/workoutPlan.js';

const diagnoseTodayVsTomorrow = async () => {
    try {
        await mongoose.connect('mongodb://localhost:27017/fittrack');
        console.log('✅ Connected to MongoDB');

        const today = new Date();
        console.log('\n📅 CURRENT DATE ANALYSIS');
        console.log('================================');
        console.log('Current local time:', today.toLocaleString());
        console.log('Current ISO:', today.toISOString());
        console.log('Timezone:', Intl.DateTimeFormat().resolvedOptions().timeZone);

        // Test today's date processing (trainerWorkoutController logic)
        console.log('\n🔧 WORKOUT CREATION LOGIC');
        console.log('================================');
        
        const todayString = today.toISOString().split('T')[0]; // YYYY-MM-DD
        console.log('Today string:', todayString);
        
        const [year, month, day] = todayString.split('-');
        const workoutDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
        
        console.log('Workout date (creation):', workoutDate.toISOString());
        console.log('Workout date (local):', workoutDate.toLocaleString());

        // Test today's query logic (workoutController logic)
        console.log('\n🔍 TODAY\'S WORKOUT QUERY LOGIC');
        console.log('================================');
        
        const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        const todayEnd = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
        
        console.log('Today start (query):', todayStart.toISOString());
        console.log('Today end (query):', todayEnd.toISOString());
        console.log('Today start (local):', todayStart.toLocaleString());
        console.log('Today end (local):', todayEnd.toLocaleString());

        // Check if workout date falls within query range
        const isInRange = workoutDate >= todayStart && workoutDate < todayEnd;
        console.log('\n🎯 RANGE CHECK');
        console.log('================================');
        console.log('Workout date >= todayStart:', workoutDate >= todayStart);
        console.log('Workout date < todayEnd:', workoutDate < todayEnd);
        console.log('Will workout appear in today\'s query:', isInRange);

        // Test with tomorrow's date
        console.log('\n🔮 TOMORROW\'S DATE ANALYSIS');
        console.log('================================');
        
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowString = tomorrow.toISOString().split('T')[0];
        console.log('Tomorrow string:', tomorrowString);
        
        const [tYear, tMonth, tDay] = tomorrowString.split('-');
        const tomorrowWorkoutDate = new Date(parseInt(tYear), parseInt(tMonth) - 1, parseInt(tDay));
        
        console.log('Tomorrow workout date:', tomorrowWorkoutDate.toISOString());
        console.log('Tomorrow workout date (local):', tomorrowWorkoutDate.toLocaleString());

        const isTomorrowInRange = tomorrowWorkoutDate >= todayStart && tomorrowWorkoutDate < todayEnd;
        console.log('Will tomorrow workout appear in today\'s query:', isTomorrowInRange);

        // Create test workouts to verify
        console.log('\n🧪 CREATING TEST WORKOUTS');
        console.log('================================');
        
        // Clear existing test workouts
        await Workout.deleteMany({ name: { $regex: /Test|Tomorrow/ } });

        // Create today's workout
        const todayWorkout = await Workout.create({
            name: "Today Test Workout",
            description: "Testing today's workout",
            createdBy: new mongoose.Types.ObjectId(),
            assignedTo: [new mongoose.Types.ObjectId()],
            exercises: [{ name: "Test", sets: 1, reps: 1 }],
            date: workoutDate,
            status: "scheduled",
            completedBy: [],
            attendanceMarked: false,
            completionRate: 0
        });

        // Create tomorrow's workout
        const tomorrowWorkout = await Workout.create({
            name: "Tomorrow Test Workout",
            description: "Testing tomorrow's workout",
            createdBy: new mongoose.Types.ObjectId(),
            assignedTo: [new mongoose.Types.ObjectId()],
            exercises: [{ name: "Test", sets: 1, reps: 1 }],
            date: tomorrowWorkoutDate,
            status: "scheduled",
            completedBy: [],
            attendanceMarked: false,
            completionRate: 0
        });

        console.log('✅ Test workouts created');

        // Query today's workouts
        const todayWorkouts = await Workout.find({
            date: { 
                $gte: todayStart, 
                $lt: todayEnd 
            }
        });

        console.log('\n📋 QUERY RESULTS');
        console.log('================================');
        console.log('Today\'s workouts found:', todayWorkouts.length);
        todayWorkouts.forEach(workout => {
            console.log(`  - ${workout.name} (${workout.date.toISOString()})`);
        });

        // Check which test workouts are found
        const todayFound = todayWorkouts.some(w => w.name === "Today Test Workout");
        const tomorrowFound = todayWorkouts.some(w => w.name === "Tomorrow Test Workout");

        console.log('\n🎯 RESULTS');
        console.log('================================');
        console.log('Today workout found in query:', todayFound ? 'YES' : 'NO');
        console.log('Tomorrow workout found in query:', tomorrowFound ? 'YES' : 'NO');

        if (!todayFound && tomorrowFound) {
            console.log('🚨 ISSUE CONFIRMED: Tomorrow workouts appear but today workouts do not!');
        }

        // Clean up
        await Workout.deleteMany({ _id: { $in: [todayWorkout._id, tomorrowWorkout._id] } });
        console.log('\n🧹 Test workouts cleaned up');

    } catch (error) {
        console.error('❌ Diagnosis failed:', error);
    } finally {
        await mongoose.disconnect();
    }
};

diagnoseTodayVsTomorrow();
