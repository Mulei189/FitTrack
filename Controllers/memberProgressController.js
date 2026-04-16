import User from "../Models/user.js";
import Progress from "../Models/progress.js";
import WorkoutPlan from "../Models/workoutPlan.js";

// Add/update progress entry for a member
export const addProgressEntry = async (req, res) => {
    try {
        const { memberId } = req.params;
        const { 
            weight, 
            height, 
            bodyFat, 
            muscleMass, 
            chest, 
            waist, 
            arms, 
            thighs,
            notes,
            photos,
            workoutPlanId 
        } = req.body;

        // Verify trainer permissions
        if (req.user.role !== 'admin' && req.user.role !== 'trainer') {
            return res.status(403).json({ 
                success: false, 
                message: "Only trainers and admins can add progress" 
            });
        }

        // If trainer, verify member is assigned to them
        if (req.user.role === 'trainer') {
            const member = await User.findById(memberId);
            if (!member || member.assignedTrainer?.trainer?.toString() !== req.user.id) {
                return res.status(403).json({ 
                    success: false, 
                    message: "You can only add progress for your assigned members" 
                });
            }
        }

        // Create progress entry
        const progressEntry = await Progress.create({
            memberId,
            workoutPlanId,
            weight,
            height,
            bodyFat,
            muscleMass,
            measurements: {
                chest,
                waist,
                arms,
                thighs
            },
            notes,
            photos: photos || [],
            status: "completed",
            date: new Date()
        });

        // Update user's latest measurements
        await User.findByIdAndUpdate(memberId, {
            $set: {
                weight,
                height,
                'measurements.chest': chest,
                'measurements.waist': waist,
                'measurements.arms': arms,
                'measurements.thighs': thighs,
                'measurements.lastUpdated': new Date()
            }
        });

        res.status(201).json({
            success: true,
            message: "Progress entry added successfully",
            data: progressEntry
        });

    } catch (error) {
        console.error("Error adding progress entry:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error adding progress entry" 
        });
    }
};

// Get detailed progress history for a member
export const getMemberProgressHistory = async (req, res) => {
    try {
        const { memberId } = req.params;
        const { limit = 50, startDate, endDate } = req.query;

        // Verify permissions
        if (req.user.role !== 'admin' && req.user.role !== 'trainer') {
            return res.status(403).json({ 
                success: false, 
                message: "Access denied" 
            });
        }

        // If trainer, verify member is assigned to them
        if (req.user.role === 'trainer') {
            const member = await User.findById(memberId);
            if (!member || member.assignedTrainer?.trainer?.toString() !== req.user.id) {
                return res.status(403).json({ 
                    success: false, 
                    message: "You can only view progress for your assigned members" 
                });
            }
        }

        // Build query
        const query = { memberId };
        if (startDate || endDate) {
            query.date = {};
            if (startDate) query.date.$gte = new Date(startDate);
            if (endDate) query.date.$lte = new Date(endDate);
        }

        // Get progress history with workout details
        const progressHistory = await Progress.find(query)
            .populate('workoutPlanId', 'name exercises')
            .sort({ date: -1 })
            .limit(parseInt(limit));

        // Get member info
        const member = await User.findById(memberId)
            .select('name email avatar weight height measurements');

        // Calculate progress trends
        const trends = progressHistory.length > 1 ? {
            weightChange: progressHistory[0].weight - progressHistory[progressHistory.length - 1].weight,
            bodyFatChange: progressHistory[0].bodyFat - progressHistory[progressHistory.length - 1].bodyFat,
            muscleMassChange: progressHistory[0].muscleMass - progressHistory[progressHistory.length - 1].muscleMass,
            periodDays: Math.ceil((new Date(progressHistory[0].date) - new Date(progressHistory[progressHistory.length - 1].date)) / (1000 * 60 * 60 * 24))
        } : null;

        // Get workout statistics
        const workoutStats = await WorkoutPlan.aggregate([
            { $match: { assignedTo: memberId } },
            {
                $group: {
                    _id: null,
                    totalWorkouts: { $sum: 1 },
                    completedWorkouts: { 
                        $sum: { 
                            $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] 
                        } 
                    },
                    avgDuration: { $avg: '$duration' }
                }
            }
        ]);

        res.status(200).json({
            success: true,
            data: {
                member,
                progressHistory,
                trends,
                stats: workoutStats[0] || {
                    totalWorkouts: 0,
                    completedWorkouts: 0,
                    avgDuration: 0
                },
                summary: {
                    totalEntries: progressHistory.length,
                    firstEntry: progressHistory[progressHistory.length - 1]?.date,
                    lastEntry: progressHistory[0]?.date,
                    dateRange: {
                        start: startDate || progressHistory[progressHistory.length - 1]?.date,
                        end: endDate || progressHistory[0]?.date
                    }
                }
            }
        });

    } catch (error) {
        console.error("Error fetching progress history:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error fetching progress history" 
        });
    }
};

// Update progress entry
export const updateProgressEntry = async (req, res) => {
    try {
        const { memberId, progressId } = req.params;
        const updateData = req.body;

        // Verify permissions
        if (req.user.role !== 'admin' && req.user.role !== 'trainer') {
            return res.status(403).json({ 
                success: false, 
                message: "Access denied" 
            });
        }

        // If trainer, verify member is assigned to them
        if (req.user.role === 'trainer') {
            const member = await User.findById(memberId);
            if (!member || member.assignedTrainer?.trainer?.toString() !== req.user.id) {
                return res.status(403).json({ 
                    success: false, 
                    message: "You can only update progress for your assigned members" 
                });
            }
        }

        // Update progress entry
        const updatedProgress = await Progress.findByIdAndUpdate(
            progressId,
            { 
                $set: { ...updateData, lastModified: new Date() } 
            },
            { new: true, runValidators: true }
        );

        if (!updatedProgress) {
            return res.status(404).json({ 
                success: false, 
                message: "Progress entry not found" 
            });
        }

        res.status(200).json({
            success: true,
            message: "Progress entry updated successfully",
            data: updatedProgress
        });

    } catch (error) {
        console.error("Error updating progress entry:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error updating progress entry" 
        });
    }
};

// Delete progress entry
export const deleteProgressEntry = async (req, res) => {
    try {
        const { memberId, progressId } = req.params;

        // Verify permissions
        if (req.user.role !== 'admin' && req.user.role !== 'trainer') {
            return res.status(403).json({ 
                success: false, 
                message: "Access denied" 
            });
        }

        // If trainer, verify member is assigned to them
        if (req.user.role === 'trainer') {
            const member = await User.findById(memberId);
            if (!member || member.assignedTrainer?.trainer?.toString() !== req.user.id) {
                return res.status(403).json({ 
                    success: false, 
                    message: "You can only delete progress for your assigned members" 
                });
            }
        }

        // Delete progress entry
        const deletedProgress = await Progress.findByIdAndDelete(progressId);

        if (!deletedProgress) {
            return res.status(404).json({ 
                success: false, 
                message: "Progress entry not found" 
            });
        }

        res.status(200).json({
            success: true,
            message: "Progress entry deleted successfully"
        });

    } catch (error) {
        console.error("Error deleting progress entry:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error deleting progress entry" 
        });
    }
};
