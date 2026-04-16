import Workout from "../Models/workoutPlan.js";
import cron from 'node-cron';

/**
 * Automatic Workout Cleanup Service
 * 
 * This service runs daily to clean up old workouts based on configurable rules.
 * By default, it removes completed workouts older than 30 days.
 */

// Configuration
const CLEANUP_CONFIG = {
  // How old a workout must be before cleanup (in days)
  COMPLETED_WORKOUT_AGE_DAYS: 30,
  
  // How old a missed/cancelled workout must be before cleanup (in days)
  MISSED_WORKOUT_AGE_DAYS: 7,
  
  // How old a scheduled workout must be before cleanup (in days)
  SCHEDULED_WORKOUT_AGE_DAYS: 90,
  
  // Run cleanup daily at 2:00 AM
  CRON_SCHEDULE: '0 2 * * *',
  
  // Enable/disable cleanup (set to false to disable)
  ENABLED: false, // Temporarily disabled for debugging
};

/**
 * Clean up old workouts based on their status and age
 */
const cleanupOldWorkouts = async () => {
  if (!CLEANUP_CONFIG.ENABLED) {
    console.log('🧹 Workout cleanup is disabled');
    return;
  }

  try {
    console.log('🧹 Starting workout cleanup service...');
    
    const now = new Date();
    const stats = {
      completed: 0,
      missed: 0,
      cancelled: 0,
      scheduled: 0,
      total: 0
    };

    // Clean up completed workouts
    const completedCutoff = new Date(now);
    completedCutoff.setDate(completedCutoff.getDate() - CLEANUP_CONFIG.COMPLETED_WORKOUT_AGE_DAYS);
    
    const completedResult = await Workout.deleteMany({
      date: { $lt: completedCutoff },
      status: 'completed'
    });
    stats.completed = completedResult.deletedCount;

    // Clean up missed workouts
    const missedCutoff = new Date(now);
    missedCutoff.setDate(missedCutoff.getDate() - CLEANUP_CONFIG.MISSED_WORKOUT_AGE_DAYS);
    
    const missedResult = await Workout.deleteMany({
      date: { $lt: missedCutoff },
      status: 'missed'
    });
    stats.missed = missedResult.deletedCount;

    // Clean up cancelled workouts
    const cancelledCutoff = new Date(now);
    cancelledCutoff.setDate(cancelledCutoff.getDate() - CLEANUP_CONFIG.MISSED_WORKOUT_AGE_DAYS);
    
    const cancelledResult = await Workout.deleteMany({
      date: { $lt: cancelledCutoff },
      status: 'cancelled'
    });
    stats.cancelled = cancelledResult.deletedCount;

    // Clean up very old scheduled workouts (that were never completed)
    const scheduledCutoff = new Date(now);
    scheduledCutoff.setDate(scheduledCutoff.getDate() - CLEANUP_CONFIG.SCHEDULED_WORKOUT_AGE_DAYS);
    
    const scheduledResult = await Workout.deleteMany({
      date: { $lt: scheduledCutoff },
      status: 'scheduled'
    });
    stats.scheduled = scheduledResult.deletedCount;

    stats.total = stats.completed + stats.missed + stats.cancelled + stats.scheduled;

    console.log('🧹 Workout cleanup completed:', {
      ...stats,
      completedCutoff: completedCutoff.toISOString().split('T')[0],
      missedCutoff: missedCutoff.toISOString().split('T')[0],
      cancelledCutoff: cancelledCutoff.toISOString().split('T')[0],
      scheduledCutoff: scheduledCutoff.toISOString().split('T')[0]
    });

    return stats;

  } catch (error) {
    console.error('❌ Error during workout cleanup:', error);
    throw error;
  }
};

/**
 * Manual cleanup function (can be called from admin routes)
 */
const manualCleanup = async (customConfig = {}) => {
  const config = { ...CLEANUP_CONFIG, ...customConfig };
  
  try {
    console.log('🧹 Starting manual workout cleanup with custom config:', config);
    
    const now = new Date();
    const stats = { total: 0 };

    // Clean up based on custom age settings
    if (config.completedWorkoutAgeDays) {
      const cutoff = new Date(now);
      cutoff.setDate(cutoff.getDate() - config.completedWorkoutAgeDays);
      
      const result = await Workout.deleteMany({
        date: { $lt: cutoff },
        status: 'completed'
      });
      stats.completed = result.deletedCount;
      stats.total += result.deletedCount;
    }

    console.log('🧹 Manual cleanup completed:', stats);
    return stats;

  } catch (error) {
    console.error('❌ Error during manual cleanup:', error);
    throw error;
  }
};

/**
 * Get cleanup statistics without actually deleting
 */
const getCleanupStats = async () => {
  try {
    const now = new Date();
    const stats = {};

    // Count workouts that would be cleaned up
    const completedCutoff = new Date(now);
    completedCutoff.setDate(completedCutoff.getDate() - CLEANUP_CONFIG.COMPLETED_WORKOUT_AGE_DAYS);
    
    stats.completedToClean = await Workout.countDocuments({
      date: { $lt: completedCutoff },
      status: 'completed'
    });

    const missedCutoff = new Date(now);
    missedCutoff.setDate(missedCutoff.getDate() - CLEANUP_CONFIG.MISSED_WORKOUT_AGE_DAYS);
    
    stats.missedToClean = await Workout.countDocuments({
      date: { $lt: missedCutoff },
      status: 'missed'
    });

    const cancelledCutoff = new Date(now);
    cancelledCutoff.setDate(cancelledCutoff.getDate() - CLEANUP_CONFIG.MISSED_WORKOUT_AGE_DAYS);
    
    stats.cancelledToClean = await Workout.countDocuments({
      date: { $lt: cancelledCutoff },
      status: 'cancelled'
    });

    const scheduledCutoff = new Date(now);
    scheduledCutoff.setDate(scheduledCutoff.getDate() - CLEANUP_CONFIG.SCHEDULED_WORKOUT_AGE_DAYS);
    
    stats.scheduledToClean = await Workout.countDocuments({
      date: { $lt: scheduledCutoff },
      status: 'scheduled'
    });

    stats.totalToClean = stats.completedToClean + stats.missedToClean + stats.cancelledToClean + stats.scheduledToClean;

    return stats;

  } catch (error) {
    console.error('❌ Error getting cleanup stats:', error);
    throw error;
  }
};

/**
 * Initialize the cleanup service
 */
const initializeCleanupService = () => {
  if (!CLEANUP_CONFIG.ENABLED) {
    console.log('🧹 Workout cleanup service is disabled');
    return;
  }

  // Schedule daily cleanup at 2:00 AM
  cron.schedule(CLEANUP_CONFIG.CRON_SCHEDULE, async () => {
    try {
      await cleanupOldWorkouts();
    } catch (error) {
      console.error('❌ Scheduled workout cleanup failed:', error);
    }
  });

  console.log('🧹 Workout cleanup service initialized');
  console.log(`📅 Schedule: ${CLEANUP_CONFIG.CRON_SCHEDULE} (daily at 2:00 AM)`);
  console.log(`⏰ Completed workouts older than ${CLEANUP_CONFIG.COMPLETED_WORKOUT_AGE_DAYS} days will be removed`);
  console.log(`⏰ Missed/cancelled workouts older than ${CLEANUP_CONFIG.MISSED_WORKOUT_AGE_DAYS} days will be removed`);
  console.log(`⏰ Scheduled workouts older than ${CLEANUP_CONFIG.SCHEDULED_WORKOUT_AGE_DAYS} days will be removed`);
};

// Export functions and configuration
export {
  cleanupOldWorkouts,
  manualCleanup,
  getCleanupStats,
  initializeCleanupService,
  CLEANUP_CONFIG
};

// Auto-initialize when module is imported
if (process.env.NODE_ENV !== 'test') {
  initializeCleanupService();
}
