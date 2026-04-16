import mongoose from 'mongoose';
import Workout from '../Models/workoutPlan.js';

/**
 * Migration script to update existing workouts with new fields
 */
const migrateWorkouts = async () => {
    try {
        // Check if already connected, if not connect
        if (mongoose.connection.readyState !== 1) {
            await mongoose.connect('mongodb://localhost:27017/fittrack');
            console.log('🔄 Connected to MongoDB for workout migration');
        } else {
            console.log('🔄 Using existing MongoDB connection for workout migration');
        }

        // Find all workouts that don't have the new fields
        const workoutsToUpdate = await Workout.find({
            $or: [
                { status: { $exists: false } },
                { completedBy: { $exists: false } },
                { attendanceMarked: { $exists: false } },
                { completionRate: { $exists: false } }
            ]
        });

        console.log(`📋 Found ${workoutsToUpdate.length} workouts to update`);

        if (workoutsToUpdate.length === 0) {
            console.log('✅ All workouts are already up to date');
            return;
        }

        // Update each workout with default values
        const updatePromises = workoutsToUpdate.map(workout => {
            return Workout.updateOne(
                { _id: workout._id },
                {
                    $set: {
                        status: workout.status || 'scheduled',
                        completedBy: workout.completedBy || [],
                        attendanceMarked: workout.attendanceMarked || false,
                        completionRate: workout.completionRate || 0
                    }
                }
            );
        });

        const results = await Promise.all(updatePromises);
        const totalUpdated = results.reduce((sum, result) => sum + result.modifiedCount, 0);

        console.log(`✅ Successfully updated ${totalUpdated} workouts`);

        // Verify the update
        const remainingOutdated = await Workout.countDocuments({
            $or: [
                { status: { $exists: false } },
                { completedBy: { $exists: false } },
                { attendanceMarked: { $exists: false } },
                { completionRate: { $exists: false } }
            ]
        });

        if (remainingOutdated === 0) {
            console.log('✅ Migration completed successfully');
        } else {
            console.log(`⚠️ ${remainingOutdated} workouts still need updates`);
        }

    } catch (error) {
        console.error('❌ Migration error:', error);
    } finally {
        // Only disconnect if we connected in this function
        if (mongoose.connection.readyState !== 1) {
            await mongoose.disconnect();
        }
    }
};

// Export the function for use in app.js
export { migrateWorkouts };

// Run the migration only when this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
    migrateWorkouts();
}
