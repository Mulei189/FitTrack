import { cleanupOldWorkouts, manualCleanup, getCleanupStats, CLEANUP_CONFIG } from "../Utils/workoutCleanup.js";

/**
 * Manual cleanup endpoint for administrators
 */
export const performManualCleanup = async (req, res) => {
    try {
        // Verify admin permissions
        if (req.user.role !== 'admin') {
            return res.status(403).json({ 
                success: false, 
                message: "Access denied. Admin only." 
            });
        }

        const { completedWorkoutAgeDays } = req.body;
        const customConfig = completedWorkoutAgeDays ? { completedWorkoutAgeDays } : {};

        const stats = await manualCleanup(customConfig);

        res.status(200).json({
            success: true,
            message: "Manual cleanup completed successfully",
            data: stats,
            config: customConfig
        });

    } catch (error) {
        console.error("Error during manual cleanup:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error during manual cleanup" 
        });
    }
};

/**
 * Get cleanup statistics without performing cleanup
 */
export const getCleanupStatistics = async (req, res) => {
    try {
        // Verify admin permissions
        if (req.user.role !== 'admin') {
            return res.status(403).json({ 
                success: false, 
                message: "Access denied. Admin only." 
            });
        }

        const stats = await getCleanupStats();

        res.status(200).json({
            success: true,
            message: "Cleanup statistics retrieved successfully",
            data: {
                ...stats,
                config: CLEANUP_CONFIG,
                nextScheduledCleanup: "Daily at 2:00 AM"
            }
        });

    } catch (error) {
        console.error("Error getting cleanup stats:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error retrieving cleanup statistics" 
        });
    }
};

/**
 * Get cleanup configuration
 */
export const getCleanupConfig = async (req, res) => {
    try {
        // Verify admin permissions
        if (req.user.role !== 'admin') {
            return res.status(403).json({ 
                success: false, 
                message: "Access denied. Admin only." 
            });
        }

        res.status(200).json({
            success: true,
            message: "Cleanup configuration retrieved successfully",
            data: CLEANUP_CONFIG
        });

    } catch (error) {
        console.error("Error getting cleanup config:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error retrieving cleanup configuration" 
        });
    }
};
