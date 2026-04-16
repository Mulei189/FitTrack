import User from "../Models/user.js";
import Progress from "../Models/progress.js";
import WorkoutPlan from "../Models/workoutPlan.js";
import Workout from "../Models/workoutPlan.js";

// Get progress overview for all assigned members
export const getTrainerProgressOverview = async (req, res) => {
    try {
        const trainerId = req.user.id;
        
        // Get all assigned members
        const assignedMembers = await User.find({ 
            'assignedTrainer.trainer': trainerId,
            role: 'member'
        }).select('name email weight height measurements workouts attendance');

        if (!assignedMembers || assignedMembers.length === 0) {
            return res.status(200).json({
                success: true,
                data: {
                    members: [],
                    overallStats: {
                        totalMembers: 0,
                        averageCompletionRate: 0,
                        averageAttendanceRate: 0,
                        membersWithProgress: 0
                    }
                }
            });
        }

        const membersProgress = await Promise.all(
            assignedMembers.map(async (member) => {
                try {
                    // Get baseline and progress data
                    const { baseline, progressEntries } = await Progress.getProgressWithBaseline(member._id);
                    
                    // Get workout statistics directly from Workout collection
                    const totalWorkoutsAssigned = await Workout.countDocuments({
                        assignedTo: member._id
                    });
                    
                    console.log(`🎯 Checking workouts for member ${member.name} (${member._id}):`);
                    console.log(`   Total workouts assigned: ${totalWorkoutsAssigned}`);
                    
                    // Get all workouts assigned to this member
                    const memberWorkouts = await Workout.find({ assignedTo: member._id }).select('name completedBy');
                    
                    // Count how many have this member in completedBy
                    let workoutsCompleted = 0;
                    memberWorkouts.forEach(workout => {
                        const completed = workout.completedBy.some(
                            comp => comp.member.toString() === member._id.toString()
                        );
                        if (completed) {
                            workoutsCompleted++;
                        }
                    });
                    
                    console.log(`   Workouts completed: ${workoutsCompleted}`);
                    console.log(`   All workouts for ${member.name}:`);
                    memberWorkouts.forEach((workout, idx) => {
                        const completedByList = workout.completedBy.map(c => c.member?.toString()).join(', ') || 'none';
                        const isCompletedByMember = workout.completedBy.some(c => c.member.toString() === member._id.toString());
                        console.log(`     ${idx + 1}. ${workout.name} - Completed by: ${completedByList} - Completed by this member: ${isCompletedByMember}`);
                    });
                    
                    // Get latest progress entry WITH VALID WEIGHT data
                    // Find the most recent entry that has actual weight measurements
                    let latestProgress = null;
                    for (let i = progressEntries.length - 1; i >= 0; i--) {
                        if (progressEntries[i].weight !== undefined && progressEntries[i].weight !== null) {
                            latestProgress = progressEntries[i];
                            break;
                        }
                    }
                    
                    // If no progress entry with valid weight found, use baseline
                    if (!latestProgress && baseline) {
                        latestProgress = baseline;
                    }

                    // Calculate trends from baseline
                    let weightTrend = 0;
                    if (baseline && latestProgress && baseline.weight && latestProgress.weight) {
                        weightTrend = latestProgress.weight - baseline.weight;
                    } else if (progressEntries.length > 1) {
                        // Fallback to first and last progress entries
                        weightTrend = progressEntries[progressEntries.length - 1].weight - progressEntries[0].weight;
                    }

                    // Workout completion rate from actual data
                    const completionRate = totalWorkoutsAssigned > 0 ? 
                        (workoutsCompleted / totalWorkoutsAssigned * 100).toFixed(1) : 0;

                    // Attendance rate
                    const attendanceRate = member.attendance.totalDays > 0 ? 
                        (member.attendance.present / member.attendance.totalDays * 100).toFixed(1) : 0;

                    // Calculate BMI - prioritize current progress measurements, fallback to baseline, then user profile
                    let bmi = null;
                    let currentWeight = null;
                    let currentHeight = null;
                    
                    // Use current progress measurements if available
                    if (latestProgress && latestProgress.weight && latestProgress.height) {
                        currentWeight = latestProgress.weight;
                        currentHeight = latestProgress.height;
                        // If BMI is already calculated in progress entry, use it
                        if (latestProgress.bmi) {
                            bmi = latestProgress.bmi;
                        } else {
                            // Calculate BMI from progress measurements
                            const heightM = currentHeight / 100;
                            bmi = (currentWeight / (heightM * heightM)).toFixed(1);
                        }
                    } 
                    // Fallback to baseline measurements
                    else if (baseline && baseline.weight && baseline.height) {
                        currentWeight = baseline.weight;
                        currentHeight = baseline.height;
                        if (baseline.bmi) {
                            bmi = baseline.bmi;
                        } else {
                            const heightM = currentHeight / 100;
                            bmi = (currentWeight / (heightM * heightM)).toFixed(1);
                        }
                    }
                    // Final fallback to user profile
                    else if (member.weight && member.height) {
                        currentWeight = member.weight;
                        currentHeight = member.height;
                        const heightM = currentHeight / 100;
                        bmi = (currentWeight / (heightM * heightM)).toFixed(1);
                    }
                    
                    return {
                        memberId: member._id,
                        name: member.name,
                        email: member.email,
                        currentWeight: latestProgress?.weight || member.weight || 'N/A',
                        baselineWeight: baseline?.weight || 'Not set',
                        latestProgress,
                        baseline,
                        weightTrend,
                        bmi: bmi || 'N/A',
                        completionRate: parseFloat(completionRate),
                        attendanceRate: parseFloat(attendanceRate),
                        workoutsCompleted: workoutsCompleted,
                        totalWorkouts: totalWorkoutsAssigned,
                        lastProgressDate: latestProgress?.date,
                        progressEntries: progressEntries.length,
                        hasBaseline: !!baseline
                    };
                } catch (error) {
                    console.error(`Error processing member ${member.name}:`, error);
                    return {
                        memberId: member._id,
                        name: member.name,
                        email: member.email,
                        currentWeight: 'N/A',
                        baselineWeight: 'Not set',
                        latestProgress: null,
                        baseline: null,
                        weightTrend: 0,
                        bmi: 'N/A',
                        completionRate: 0,
                        attendanceRate: 0,
                        workoutsCompleted: 0,
                        totalWorkouts: 0,
                        lastProgressDate: null,
                        progressEntries: 0,
                        hasBaseline: false,
                        bmi: 'N/A'
                    };
                }
            })
        );

        // Calculate overall stats
        const overallStats = {
            totalMembers: assignedMembers.length,
            averageCompletionRate: membersProgress.length > 0 ? 
                (membersProgress.reduce((sum, m) => sum + m.completionRate, 0) / membersProgress.length).toFixed(1) : 0,
            averageAttendanceRate: membersProgress.length > 0 ? 
                (membersProgress.reduce((sum, m) => sum + m.attendanceRate, 0) / membersProgress.length).toFixed(1) : 0,
            membersWithProgress: membersProgress.filter(m => m.progressEntries > 0).length
        };

        res.status(200).json({
            success: true,
            data: {
                members: membersProgress,
                overallStats,
                lastUpdated: new Date()
            }
        });

    } catch (error) {
        console.error("Error fetching trainer progress overview:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error fetching progress overview" 
        });
    }
};

// Get detailed progress for a specific member
export const getMemberProgressDetails = async (req, res) => {
    try {
        const { memberId } = req.params;
        const { startDate, endDate, limit = 50 } = req.query;

        // Verify trainer permissions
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

        // Get progress history
        const progressHistory = await Progress.find(query)
            .populate('workoutPlanId', 'name exercises')
            .sort({ date: -1 })
            .limit(parseInt(limit));

        // Get member info
        const member = await User.findById(memberId)
            .select('name email weight height measurements workouts attendance');

        // Prepare chart data
        const weightData = progressHistory
            .filter(p => p.weight)
            .map(p => ({
                date: p.date,
                weight: p.weight,
                bmi: p.weight && p.height ? (p.weight / Math.pow(p.height / 100, 2)).toFixed(1) : null
            }))
            .reverse();

        const measurementData = progressHistory
            .filter(p => p.measurements)
            .map(p => ({
                date: p.date,
                chest: p.measurements.chest,
                waist: p.measurements.waist,
                arms: p.measurements.arms,
                thighs: p.measurements.thighs
            }))
            .reverse();

        const bodyCompositionData = progressHistory
            .filter(p => p.bodyFat || p.muscleMass)
            .map(p => ({
                date: p.date,
                bodyFat: p.bodyFat,
                muscleMass: p.muscleMass
            }))
            .reverse();

        // Calculate trends
        const trends = progressHistory.length > 1 ? {
            weightChange: progressHistory[0].weight - progressHistory[progressHistory.length - 1].weight,
            bodyFatChange: progressHistory[0].bodyFat - progressHistory[progressHistory.length - 1].bodyFat,
            muscleMassChange: progressHistory[0].muscleMass - progressHistory[progressHistory.length - 1].muscleMass,
            periodDays: Math.ceil((new Date(progressHistory[0].date) - new Date(progressHistory[progressHistory.length - 1].date)) / (1000 * 60 * 60 * 24))
        } : null;

        res.status(200).json({
            success: true,
            data: {
                member,
                progressHistory,
                charts: {
                    weightData,
                    measurementData,
                    bodyCompositionData
                },
                trends,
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
        console.error("Error fetching member progress details:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error fetching progress details" 
        });
    }
};

// Get progress analytics and insights
export const getProgressAnalytics = async (req, res) => {
    try {
        const trainerId = req.user.id;
        const { period = '30' } = req.query; // default to last 30 days

        const startDate = new Date();
        startDate.setDate(startDate.getDate() - parseInt(period));

        // Get assigned members
        const assignedMembers = await User.find({ 
            'assignedTrainer.trainer': trainerId,
            role: 'member'
        }).select('_id name');

        const memberIds = assignedMembers.map(m => m._id);

        // Progress analytics
        const progressAnalytics = await Progress.aggregate([
            {
                $match: {
                    memberId: { $in: memberIds },
                    date: { $gte: startDate }
                }
            },
            {
                $sort: { date: 1 } // Sort by date to use $first and $last correctly
            },
            {
                $group: {
                    _id: '$memberId',
                    totalEntries: { $sum: 1 },
                    avgWeight: { $avg: '$weight' },
                    firstWeight: { $first: '$weight' },
                    lastWeight: { $last: '$weight' },
                    completedWorkouts: {
                        $sum: { $cond: [{ $eq: ['$workoutCompleted', true] }, 1, 0] }
                    },
                    avgDuration: { $avg: '$duration' }
                }
            },
            {
                $addFields: {
                    weightLoss: { $subtract: ['$firstWeight', '$lastWeight'] }
                }
            },
            {
                $lookup: {
                    from: 'users',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'member'
                }
            },
            {
                $unwind: '$member'
            }
        ]);

        // Overall trends
        const overallTrends = await Progress.aggregate([
            {
                $match: {
                    memberId: { $in: memberIds },
                    date: { $gte: startDate }
                }
            },
            {
                $group: {
                    _id: {
                        year: { $year: '$date' },
                        month: { $month: '$date' },
                        day: { $dayOfMonth: '$date' }
                    },
                    avgWeight: { $avg: '$weight' },
                    avgBodyFat: { $avg: '$bodyFat' },
                    totalWorkouts: { $sum: 1 },
                    completedWorkouts: {
                        $sum: { $cond: [{ $eq: ['$workoutCompleted', true] }, 1, 0] }
                    }
                }
            },
            {
                $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 }
            }
        ]);

        // Top performers
        const topPerformers = await User.aggregate([
            {
                $match: {
                    _id: { $in: memberIds },
                    role: 'member'
                }
            },
            {
                $addFields: {
                    completionRate: {
                        $cond: [
                            { $eq: ['$workouts.total', 0] },
                            0,
                            { $multiply: [{ $divide: ['$workouts.completed', '$workouts.total'] }, 100] }
                        ]
                    },
                    attendanceRate: {
                        $cond: [
                            { $eq: ['$attendance.totalDays', 0] },
                            0,
                            { $multiply: [{ $divide: ['$attendance.present', '$attendance.totalDays'] }, 100] }
                        ]
                    }
                }
            },
            {
                $sort: { completionRate: -1, attendanceRate: -1 }
            },
            {
                $limit: 5
            },
            {
                $project: {
                    name: 1,
                    email: 1,
                    completionRate: { $round: ['$completionRate', 1] },
                    attendanceRate: { $round: ['$attendanceRate', 1] },
                    workoutsCompleted: '$workouts.completed',
                    totalWorkouts: '$workouts.total'
                }
            }
        ]);

        res.status(200).json({
            success: true,
            data: {
                progressAnalytics,
                overallTrends,
                topPerformers,
                period: `${period} days`,
                generatedAt: new Date()
            }
        });

    } catch (error) {
        console.error("Error fetching progress analytics:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error fetching progress analytics" 
        });
    }
};

// Create baseline entry for a member
export const createBaselineEntry = async (req, res) => {
    try {
        const { memberId } = req.params;
        const baselineData = req.body;

        // Verify trainer permissions
        if (req.user.role === 'trainer') {
            const member = await User.findById(memberId);
            if (!member || member.assignedTrainer?.trainer?.toString() !== req.user.id) {
                return res.status(403).json({ 
                    success: false, 
                    message: "You can only create baseline for your assigned members" 
                });
            }
        }

        // Check if baseline already exists
        const existingBaseline = await Progress.getBaseline(memberId);
        if (existingBaseline) {
            return res.status(400).json({ 
                success: false, 
                message: "Baseline entry already exists for this member" 
            });
        }

        // Create baseline entry
        // Calculate BMI for baseline
        const calculatedBMI = baselineData.weight && baselineData.height ? 
            (baselineData.weight / Math.pow(baselineData.height / 100, 2)).toFixed(1) : null;
            
        const baseline = new Progress({
            memberId,
            entryType: 'baseline',
            status: 'completed',
            weight: baselineData.weight,
            height: baselineData.height,
            bmi: calculatedBMI,
            bodyFat: baselineData.bodyFat,
            muscleMass: baselineData.muscleMass,
            measurements: baselineData.measurements,
            notes: baselineData.notes || 'Initial baseline measurements',
            photos: baselineData.photos || []
        });

        await baseline.save();

        res.status(201).json({
            success: true,
            message: "Baseline entry created successfully",
            data: baseline
        });

    } catch (error) {
        console.error("Error creating baseline entry:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error creating baseline entry" 
        });
    }
};

// Update baseline entry (if needed)
export const updateBaselineEntry = async (req, res) => {
    try {
        const { memberId } = req.params;
        const updateData = req.body;

        // Verify trainer permissions
        if (req.user.role === 'trainer') {
            const member = await User.findById(memberId);
            if (!member || member.assignedTrainer?.trainer?.toString() !== req.user.id) {
                return res.status(403).json({ 
                    success: false, 
                    message: "You can only update baseline for your assigned members" 
                });
            }
        }

        // Find existing baseline
        const baseline = await Progress.getBaseline(memberId);
        if (!baseline) {
            return res.status(404).json({ 
                success: false, 
                message: "No baseline entry found for this member" 
            });
        }

        // Update baseline
        Object.assign(baseline, updateData);
        await baseline.save();

        res.status(200).json({
            success: true,
            message: "Baseline entry updated successfully",
            data: baseline
        });

    } catch (error) {
        console.error("Error updating baseline entry:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error updating baseline entry" 
        });
    }
};

// Get member's baseline and progress comparison
export const getBaselineComparison = async (req, res) => {
    try {
        const { memberId } = req.params;

        // Verify trainer permissions
        if (req.user.role === 'trainer') {
            const member = await User.findById(memberId);
            if (!member || member.assignedTrainer?.trainer?.toString() !== req.user.id) {
                return res.status(403).json({ 
                    success: false, 
                    message: "You can only view baseline for your assigned members" 
                });
            }
        }

        // Get baseline and progress data
        const { baseline, progressEntries } = await Progress.getProgressWithBaseline(memberId);
        const latestProgress = progressEntries.length > 0 ? 
            progressEntries[progressEntries.length - 1] : null;

        // Calculate improvements
        const improvements = {};
        if (baseline && latestProgress) {
            if (baseline.weight && latestProgress.weight) {
                improvements.weightChange = latestProgress.weight - baseline.weight;
            }
            if (baseline.bodyFat && latestProgress.bodyFat) {
                improvements.bodyFatChange = latestProgress.bodyFat - baseline.bodyFat;
            }
            if (baseline.muscleMass && latestProgress.muscleMass) {
                improvements.muscleMassChange = latestProgress.muscleMass - baseline.muscleMass;
            }
            
            // Measurement changes
            if (baseline.measurements && latestProgress.measurements) {
                improvements.measurementsChange = {
                    chest: (latestProgress.measurements.chest || 0) - (baseline.measurements.chest || 0),
                    waist: (latestProgress.measurements.waist || 0) - (baseline.measurements.waist || 0),
                    arms: (latestProgress.measurements.arms || 0) - (baseline.measurements.arms || 0),
                    thighs: (latestProgress.measurements.thighs || 0) - (baseline.measurements.thighs || 0)
                };
            }
        }

        res.status(200).json({
            success: true,
            data: {
                baseline,
                latestProgress,
                improvements,
                hasBaseline: !!baseline,
                progressEntriesCount: progressEntries.length
            }
        });

    } catch (error) {
        console.error("Error fetching baseline comparison:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error fetching baseline comparison" 
        });
    }
};

// Get member's own progress data (for member viewing)
export const getMemberOwnProgress = async (req, res) => {
    try {
        const memberId = req.user.id; // Member can only view their own progress
        
        // Get member info
        const member = await User.findById(memberId)
            .select('name email weight height measurements workouts attendance');

        if (!member) {
            return res.status(404).json({ 
                success: false, 
                message: "Member not found" 
            });
        }

        // Get baseline and progress data
        const { baseline, progressEntries } = await Progress.getProgressWithBaseline(memberId);
        
        // Get latest progress entry with valid weight data
        let latestProgress = null;
        for (let i = progressEntries.length - 1; i >= 0; i--) {
            if (progressEntries[i].weight !== undefined && progressEntries[i].weight !== null) {
                latestProgress = progressEntries[i];
                break;
            }
        }
        
        // If no progress entry with valid weight found, use baseline
        if (!latestProgress && baseline) {
            latestProgress = baseline;
        }

        // Calculate trends from baseline
        let weightTrend = 0;
        if (baseline && latestProgress && baseline.weight && latestProgress.weight) {
            weightTrend = latestProgress.weight - baseline.weight;
        } else if (progressEntries.length > 1) {
            // Fallback to first and last progress entries
            weightTrend = progressEntries[progressEntries.length - 1].weight - progressEntries[0].weight;
        }

        // Get workout statistics
        const Workout = WorkoutPlan; // Using the imported WorkoutPlan model
        const totalWorkoutsAssigned = await Workout.countDocuments({
            assignedTo: memberId
        });
        
        const memberWorkouts = await Workout.find({ assignedTo: memberId }).select('name completedBy');
        
        let workoutsCompleted = 0;
        memberWorkouts.forEach(workout => {
            const completed = workout.completedBy.some(
                comp => comp.member.toString() === memberId.toString()
            );
            if (completed) {
                workoutsCompleted++;
            }
        });

        // Workout completion rate
        const completionRate = totalWorkoutsAssigned > 0 ? 
            (workoutsCompleted / totalWorkoutsAssigned * 100).toFixed(1) : 0;

        // Attendance rate
        const attendanceRate = member.attendance.totalDays > 0 ? 
            (member.attendance.present / member.attendance.totalDays * 100).toFixed(1) : 0;

        // Calculate BMI
        let bmi = null;
        let currentWeight = null;
        let currentHeight = null;
        
        if (latestProgress && latestProgress.weight && latestProgress.height) {
            currentWeight = latestProgress.weight;
            currentHeight = latestProgress.height;
            if (latestProgress.bmi) {
                bmi = latestProgress.bmi;
            } else {
                const heightM = currentHeight / 100;
                bmi = (currentWeight / (heightM * heightM)).toFixed(1);
            }
        } 
        else if (baseline && baseline.weight && baseline.height) {
            currentWeight = baseline.weight;
            currentHeight = baseline.height;
            if (baseline.bmi) {
                bmi = baseline.bmi;
            } else {
                const heightM = currentHeight / 100;
                bmi = (currentWeight / (heightM * heightM)).toFixed(1);
            }
        }
        else if (member.weight && member.height) {
            currentWeight = member.weight;
            currentHeight = member.height;
            const heightM = currentHeight / 100;
            bmi = (currentWeight / (heightM * heightM)).toFixed(1);
        }

        // Prepare chart data
        const weightData = progressEntries
            .filter(p => p.weight)
            .map(p => ({
                date: p.date,
                weight: p.weight,
                bmi: p.weight && p.height ? (p.weight / Math.pow(p.height / 100, 2)).toFixed(1) : null
            }))
            .reverse();

        const measurementData = progressEntries
            .filter(p => p.measurements)
            .map(p => ({
                date: p.date,
                chest: p.measurements.chest,
                waist: p.measurements.waist,
                arms: p.measurements.arms,
                thighs: p.measurements.thighs
            }))
            .reverse();

        const bodyCompositionData = progressEntries
            .filter(p => p.bodyFat || p.muscleMass)
            .map(p => ({
                date: p.date,
                bodyFat: p.bodyFat,
                muscleMass: p.muscleMass
            }))
            .reverse();

        res.status(200).json({
            success: true,
            data: {
                member: {
                    memberId: member._id,
                    name: member.name,
                    email: member.email
                },
                progress: {
                    currentWeight: latestProgress?.weight || member.weight || 'N/A',
                    baselineWeight: baseline?.weight || 'Not set',
                    latestProgress,
                    baseline,
                    weightTrend,
                    bmi: bmi || 'N/A',
                    completionRate: parseFloat(completionRate),
                    attendanceRate: parseFloat(attendanceRate),
                    workoutsCompleted: workoutsCompleted,
                    totalWorkouts: totalWorkoutsAssigned,
                    lastProgressDate: latestProgress?.date,
                    progressEntries: progressEntries.length,
                    hasBaseline: !!baseline
                },
                charts: {
                    weightData,
                    measurementData,
                    bodyCompositionData
                },
                summary: {
                    totalEntries: progressEntries.length,
                    firstEntry: progressEntries.length > 0 ? progressEntries[progressEntries.length - 1]?.date : null,
                    lastEntry: progressEntries.length > 0 ? progressEntries[0]?.date : null
                }
            }
        });

    } catch (error) {
        console.error("Error fetching member's own progress:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error fetching progress data" 
        });
    }
};
