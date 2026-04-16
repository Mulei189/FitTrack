import User from "../Models/user.js";
import Progress from "../Models/progress.js";
import Workout from "../Models/workoutPlan.js";
import CompletedWorkout from "../Models/completedWorkout.js";

// Get member workout statistics for progress monitoring
export const getMemberWorkoutStatistics = async (req, res) => {
    try {
        console.log("🎯 getMemberWorkoutStatistics called!");
        
        const trainerId = req.user.id;
        console.log("🎯 Trainer ID:", trainerId);
        
        // Get assigned members
        const assignedMembers = await User.find({ 
            'assignedTrainer.trainer': trainerId,
            role: 'member'
        }).select('_id name email workouts attendance');
        
        console.log("🎯 Found assigned members:", assignedMembers.length);

        const memberStats = await Promise.all(
            assignedMembers.map(async (member) => {
                console.log("🎯 Processing member:", member.name);
                
                try {
                    // Get workout plans assigned to this member
                    const workoutPlans = await Workout.find({ 
                        assignedTo: member._id 
                    }).select('_id name completedBy duration');
                    
                    console.log("🎯 Found workout plans for", member.name, ":", workoutPlans.length);

                    // Calculate workout statistics - count member completions
                    const totalWorkouts = workoutPlans.length;
                    let completedWorkouts = 0;
                    
                    workoutPlans.forEach(plan => {
                        // Check if this member has completed this workout
                        const isCompleted = plan.completedBy.some(
                            comp => comp.member.toString() === member._id.toString()
                        );
                        if (isCompleted) {
                            completedWorkouts++;
                        }
                    });
                    
                    const completionRate = totalWorkouts > 0 ? 
                        ((completedWorkouts / totalWorkouts) * 100).toFixed(1) : 0;

                    // Debug: Log member's workout plan details
                    if (workoutPlans.length > 0) {
                        console.log("🎯 Workout details for", member.name, ":");
                        workoutPlans.forEach((plan, index) => {
                            const completedByThisMember = plan.completedBy.some(
                                comp => comp.member.toString() === member._id.toString()
                            );
                            console.log(`  Plan ${index + 1}:`, {
                                id: plan._id,
                                name: plan.name,
                                completedByThisMember: completedByThisMember,
                                completedByList: plan.completedBy.map(c => c.member.toString()).join(', ') || 'none'
                            });
                        });
                    } else {
                        console.log("🎯 No workout plans found for", member.name);
                    }

                    console.log("🎯 Stats for", member.name, ":", { totalWorkouts, completedWorkouts, completionRate });

                    return {
                        memberId: member._id,
                        name: member.name,
                        email: member.email,
                        totalWorkouts,
                        completedWorkouts,
                        completionRate: parseFloat(completionRate),
                        // Additional stats from user profile
                        attendanceRate: member.attendance?.totalDays > 0 ? 
                            ((member.attendance.present / member.attendance.totalDays) * 100).toFixed(1) : 0
                    };
                } catch (error) {
                    console.error("Error processing member", member.name, ":", error);
                    return {
                        memberId: member._id,
                        name: member.name,
                        email: member.email,
                        totalWorkouts: 0,
                        completedWorkouts: 0,
                        completionRate: 0,
                        attendanceRate: 0
                    };
                }
            })
        );

        console.log("🎯 Final member stats:", memberStats);

        res.status(200).json({
            success: true,
            data: memberStats
        });

    } catch (error) {
        console.error("Error fetching member workout statistics:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error fetching member workout statistics" 
        });
    }
};

// Complete workout and create automatic progress entry
export const completeWorkoutAndCreateProgress = async (req, res) => {
    try {
        console.log("🎯 completeWorkoutAndCreateProgress called!");
        console.log("🎯 Request params:", req.params);
        console.log("🎯 Request body:", req.body);
        
        const { workoutId } = req.params;
        const { memberId, duration, notes, difficulty, trainerNotes } = req.body;

        console.log("🔍 Workout completion attempt:", { workoutId, memberId, userRole: req.user.role });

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
                    message: "You can only complete workouts for your assigned members" 
                });
            }
        }

        // Get workout plan details
        console.log("🔍 Looking for workout with ID:", workoutId);
        console.log("🔍 Workout ID type:", typeof workoutId);
        console.log("🔍 Workout ID length:", workoutId.length);
        
        const workoutPlan = await Workout.findById(workoutId);
        console.log("🔍 Found workout plan:", workoutPlan ? "YES" : "NO");
        
        if (!workoutPlan) {
            // Try to find all workouts to see what IDs exist
            const allWorkouts = await Workout.find({}, '_id name');
            console.log("🔍 All workouts in database:");
            allWorkouts.forEach((workout, index) => {
                console.log(`  ${index + 1}. ID: ${workout._id}, Name: ${workout.name}`);
            });
            
            return res.status(404).json({ 
                success: false, 
                message: "Workout plan not found" 
            });
        }

        // Check if member is assigned to this workout
        if (!workoutPlan.assignedTo.includes(memberId)) {
            return res.status(400).json({ 
                success: false, 
                message: "Member is not assigned to this workout" 
            });
        }

        // Check if already completed by this member
        const alreadyCompleted = workoutPlan.completedBy.some(
            completion => completion.member.toString() === memberId
        );
        
        if (alreadyCompleted) {
            return res.status(400).json({ 
                success: false, 
                message: "Workout already completed by this member" 
            });
        }

        // Add completion record to workout
        const completionRecord = {
            member: memberId,
            completedAt: new Date(),
            duration: duration || 45,
            difficulty: difficulty || "moderate",
            notes: notes || "Workout completed successfully",
            trainerNotes: trainerNotes || ""
        };

        workoutPlan.completedBy.push(completionRecord);
        workoutPlan.attendanceMarked = true;

        // Calculate completion rate
        const completionRate = (workoutPlan.completedBy.length / workoutPlan.assignedTo.length) * 100;
        workoutPlan.completionRate = Math.round(completionRate);

        // Update workout status based on completion rate
        if (workoutPlan.completionRate === 100) {
            workoutPlan.status = "completed";
        } else if (workoutPlan.completionRate > 0) {
            workoutPlan.status = "completed"; // Partial completion
        }

        await workoutPlan.save();

        // Update member's workout completion stats
        const updatedMember = await User.findByIdAndUpdate(
            memberId,
            { 
                $inc: { 
                    'workouts.completed': 1,
                    'attendance.present': 1,
                    'attendance.totalDays': 1
                }
            },
            { new: true }
        );

        // Create automatic progress entry
        const progressEntry = await Progress.create({
            memberId,
            workoutPlanId: workoutId,
            status: "completed",
            workoutCompleted: true,
            duration: duration || 45,
            difficulty: difficulty || "moderate",
            notes: notes || "Workout completed successfully",
            date: new Date()
        });

        // Copy workout to completedWorkouts collection
        const completedWorkout = await CompletedWorkout.create({
            originalWorkoutId: workoutId,
            name: workoutPlan.name,
            description: workoutPlan.description,
            createdBy: workoutPlan.createdBy,
            exercises: workoutPlan.exercises,
            memberId: memberId,
            completedAt: new Date(),
            scheduledDate: workoutPlan.date,
            duration: duration || 45,
            difficulty: difficulty || "moderate",
            notes: notes || "Workout completed successfully",
            trainerNotes: trainerNotes || "",
            markedBy: req.user.id,
            markedAt: new Date()
        });

        res.status(201).json({
            success: true,
            message: "Workout completed and progress tracked successfully",
            data: {
                workout: workoutPlan,
                progressEntry,
                completedWorkout,
                memberStats: {
                    workoutsCompleted: updatedMember.workouts.completed,
                    attendanceRate: (updatedMember.attendance.present / updatedMember.attendance.totalDays * 100).toFixed(1)
                },
                completionStats: {
                    completionRate: workoutPlan.completionRate,
                    totalAssigned: workoutPlan.assignedTo.length,
                    totalCompleted: workoutPlan.completedBy.length
                }
            }
        });

    } catch (error) {
        console.error("Error completing workout:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error completing workout" 
        });
    }
};

// Mark attendance and create progress entry
export const markAttendanceAndCreateProgress = async (req, res) => {
    try {
        const { memberId } = req.params;
        const { notes, checkInType } = req.body; // checkInType: 'gym', 'class', etc.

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
                    message: "You can only mark attendance for your assigned members" 
                });
            }
        }

        // Update member's attendance stats
        const updatedMember = await User.findByIdAndUpdate(
            memberId,
            { 
                $inc: { 
                    'attendance.present': 1,
                    'attendance.totalDays': 1
                }
            },
            { new: true }
        );

        // Create attendance progress entry
        const progressEntry = await Progress.create({
            memberId,
            workoutPlanId: null, // No specific workout for general attendance
            status: "completed",
            workoutCompleted: false, // Not a workout completion
            duration: 0,
            difficulty: "easy",
            notes: notes || `Attendance marked: ${checkInType || 'gym check-in'}`,
            date: new Date()
        });

        res.status(201).json({
            success: true,
            message: "Attendance marked successfully",
            data: {
                progressEntry,
                memberStats: {
                    attendanceRate: (updatedMember.attendance.present / updatedMember.attendance.totalDays * 100).toFixed(1),
                    totalDays: updatedMember.attendance.totalDays,
                    daysPresent: updatedMember.attendance.present
                }
            }
        });

    } catch (error) {
        console.error("Error marking attendance:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error marking attendance" 
        });
    }
};

// Get workout completion history for a trainer
export const getWorkoutCompletionHistory = async (req, res) => {
    try {
        const { startDate, endDate, memberId } = req.query;
        
        // Build query
        let query = { createdBy: req.user.id };
        
        if (startDate || endDate) {
            query.date = {};
            if (startDate) query.date.$gte = new Date(startDate);
            if (endDate) query.date.$lte = new Date(endDate);
        }
        
        if (memberId) {
            query.assignedTo = memberId;
        }
        
        const workouts = await Workout.find(query)
            .populate('assignedTo', 'name email')
            .populate('completedBy.member', 'name email')
            .sort({ date: -1 });
        
        // Calculate statistics
        const totalWorkouts = workouts.length;
        const completedWorkouts = workouts.filter(w => w.status === 'completed').length;
        const totalCompletions = workouts.reduce((sum, w) => sum + w.completedBy.length, 0);
        const totalAssigned = workouts.reduce((sum, w) => sum + w.assignedTo.length, 0);
        
        const overallCompletionRate = totalAssigned > 0 ? Math.round((totalCompletions / totalAssigned) * 100) : 0;
        
        res.status(200).json({
            success: true,
            data: {
                workouts,
                statistics: {
                    totalWorkouts,
                    completedWorkouts,
                    overallCompletionRate,
                    totalCompletions,
                    totalAssigned
                }
            }
        });
        
    } catch (error) {
        console.error("Error fetching completion history:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error fetching completion history" 
        });
    }
};

// Get attendance analytics for trainer's members
export const getAttendanceAnalytics = async (req, res) => {
    try {
        const { period = 'month' } = req.query; // week, month, quarter, year
        
        // Get trainer's assigned members
        const trainerMembers = await User.find({ 
            'assignedTrainer.trainer': req.user.id,
            role: 'member'
        }).select('_id name email attendance workouts');
        
        // For each member, fetch their workout statistics from the Workout collection
        const attendanceData = await Promise.all(
            trainerMembers.map(async (member) => {
                // Get total workouts assigned to this member
                const totalWorkoutsAssigned = await Workout.countDocuments({
                    assignedTo: member._id
                });
                
                // Get workouts completed by this member
                const workoutsCompleted = await Workout.countDocuments({
                    assignedTo: member._id,
                    'completedBy.member': member._id
                });
                
                const attendanceRate = member.attendance.totalDays > 0 
                    ? (member.attendance.present / member.attendance.totalDays * 100).toFixed(1)
                    : '0.0';
                
                return {
                    memberId: member._id,
                    name: member.name,
                    email: member.email,
                    attendanceRate: parseFloat(attendanceRate),
                    totalWorkouts: totalWorkoutsAssigned,
                    workoutsCompleted: workoutsCompleted
                };
            })
        );
        
        // Sort by attendance rate (descending)
        attendanceData.sort((a, b) => b.attendanceRate - a.attendanceRate);
        
        // Calculate overall statistics
        const totalWorkoutsCompletedOverall = attendanceData.reduce((sum, m) => sum + m.workoutsCompleted, 0);
        const totalWorkoutsAssignedOverall = attendanceData.reduce((sum, m) => sum + m.totalWorkouts, 0);
        
        const overallStats = {
            totalMembers: trainerMembers.length,
            averageAttendanceRate: attendanceData.length > 0 
                ? (attendanceData.reduce((sum, m) => sum + m.attendanceRate, 0) / attendanceData.length).toFixed(1)
                : '0.0',
            totalWorkoutsCompleted: totalWorkoutsCompletedOverall,
            totalWorkoutsAssigned: totalWorkoutsAssignedOverall,
            overallCompletionRate: totalWorkoutsAssignedOverall > 0
                ? Math.round((totalWorkoutsCompletedOverall / totalWorkoutsAssignedOverall) * 100)
                : 0,
            highAttendanceMembers: attendanceData.filter(m => m.attendanceRate >= 80).length,
            lowAttendanceMembers: attendanceData.filter(m => m.attendanceRate < 50).length
        };
        
        res.status(200).json({
            success: true,
            data: {
                attendanceData,
                overallStats,
                period
            }
        });
        
    } catch (error) {
        console.error("Error fetching attendance analytics:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error fetching attendance analytics" 
        });
    }
};

// Get today's workouts for trainer (or member's today workout)
export const getTodayWorkouts = async (req, res) => {
    try {
        // Create date range for today using UTC to match how dates are stored in database
        // Get today's date components in UTC
        const today = new Date();
        const utcYear = today.getUTCFullYear();
        const utcMonth = today.getUTCMonth();
        const utcDate = today.getUTCDate();
        
        const todayStart = new Date(Date.UTC(utcYear, utcMonth, utcDate));
        const todayEnd = new Date(Date.UTC(utcYear, utcMonth, utcDate + 1));
        
        console.log("🔍 getTodayWorkouts query:", {
            userId: req.user.id,
            userRole: req.user.role,
            todayStart: todayStart.toISOString(),
            todayEnd: todayEnd.toISOString(),
            todayStartLocal: todayStart.toLocaleDateString(),
            todayEndLocal: todayEnd.toLocaleDateString(),
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
        });
        
        let workouts;
        
        if (req.user.role === 'member') {
            // Members can only see their own today's workout
            workouts = await Workout.find({
                assignedTo: req.user.id,
                date: { 
                    $gte: todayStart, 
                    $lt: todayEnd 
                }
            })
            .populate('createdBy', 'name email')
            .populate('completedBy.member', 'name email')
            .sort({ date: 1 });
        } else {
            // Trainers and admins can see today's workouts for their assigned members
            let query = {
                date: { 
                    $gte: todayStart, 
                    $lt: todayEnd 
                }
            };
            
            if (req.user.role === 'trainer') {
                // Only show workouts for trainer's assigned members
                const trainerMembers = await User.find({ 
                    'assignedTrainer.trainer': req.user.id,
                    role: 'member'
                }).select('_id');
                
                query.assignedTo = { $in: trainerMembers.map(m => m._id) };
            }
            
            workouts = await Workout.find(query)
            .populate('assignedTo', 'name email')
            .populate('createdBy', 'name email')
            .populate('completedBy.member', 'name email')
            .sort({ date: 1 });
        }
        
        console.log("🔍 Today's workouts found:", workouts.length);
        workouts.forEach(workout => {
            console.log(`   - ${workout.name} (${workout._id}) for ${workout.assignedTo?.[0]?.name || 'Unknown'}`);
            console.log(`     Stored date: ${workout.date.toISOString()}, Local date: ${workout.date.toLocaleDateString()}`);
            console.log(`     Date in range: ${workout.date >= todayStart && workout.date < todayEnd}`);
        });
        
        // Categorize workouts
        const scheduledWorkouts = workouts.filter(w => w.status === 'scheduled');
        const completedWorkouts = workouts.filter(w => w.status === 'completed');
        const inProgressWorkouts = workouts.filter(w => 
            w.status === 'scheduled' && w.completedBy.length > 0 && w.completedBy.length < w.assignedTo.length
        );
        
        // For members, check if they have completed today's workout
        let memberCompletedToday = false;
        if (req.user.role === 'member') {
            memberCompletedToday = workouts.some(workout => 
                workout.completedBy.some(completion => 
                    completion.member.toString() === req.user.id
                )
            );
        }
        
        res.status(200).json({
            success: true,
            data: {
                allWorkouts: workouts,
                scheduledWorkouts,
                completedWorkouts,
                inProgressWorkouts,
                summary: {
                    total: workouts.length,
                    scheduled: scheduledWorkouts.length,
                    completed: completedWorkouts.length,
                    inProgress: inProgressWorkouts.length
                },
                memberCompletedToday,
                date: today.toISOString().split('T')[0] // YYYY-MM-DD format
            }
        });
        
    } catch (error) {
        console.error("Error fetching today's workouts:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error fetching today's workouts" 
        });
    }
};

// Get completed workouts for a member
export const getCompletedWorkouts = async (req, res) => {
    try {
        const { memberId } = req.params;
        const { startDate, endDate, limit = 50, page = 1 } = req.query;
        
        // Build query
        let query = { memberId };
        
        if (startDate || endDate) {
            query.completedAt = {};
            if (startDate) query.completedAt.$gte = new Date(startDate);
            if (endDate) query.completedAt.$lte = new Date(endDate);
        }
        
        const skip = (page - 1) * limit;
        
        const completedWorkouts = await CompletedWorkout.find(query)
            .populate('memberId', 'name email')
            .populate('createdBy', 'name email')
            .populate('markedBy', 'name email')
            .sort({ completedAt: -1 })
            .limit(parseInt(limit))
            .skip(skip);
        
        const total = await CompletedWorkout.countDocuments(query);
        
        res.status(200).json({
            success: true,
            data: {
                completedWorkouts,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total,
                    pages: Math.ceil(total / limit)
                }
            }
        });
        
    } catch (error) {
        console.error("Error fetching completed workouts:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error fetching completed workouts" 
        });
    }
};

// Get completed workouts statistics for a member
export const getCompletedWorkoutStats = async (req, res) => {
    try {
        const { memberId } = req.params;
        const { period = 'all' } = req.query; // week, month, quarter, year, all
        
        // Build date filter
        let dateFilter = {};
        if (period !== 'all') {
            const now = new Date();
            let startDate;
            
            switch (period) {
                case 'week':
                    startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                    break;
                case 'month':
                    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
                    break;
                case 'quarter':
                    const quarter = Math.floor(now.getMonth() / 3);
                    startDate = new Date(now.getFullYear(), quarter * 3, 1);
                    break;
                case 'year':
                    startDate = new Date(now.getFullYear(), 0, 1);
                    break;
            }
            
            if (startDate) {
                dateFilter.completedAt = { $gte: startDate };
            }
        }
        
        const query = { memberId, ...dateFilter };
        
        // Get basic stats
        const totalCompleted = await CompletedWorkout.countDocuments(query);
        
        // Get workouts by difficulty
        const difficultyStats = await CompletedWorkout.aggregate([
            { $match: query },
            { $group: { _id: '$difficulty', count: { $sum: 1 } } },
            { $sort: { count: -1 } }
        ]);
        
        // Get average duration
        const durationStats = await CompletedWorkout.aggregate([
            { $match: query },
            { $group: { _id: null, avgDuration: { $avg: '$duration' } } }
        ]);
        
        // Get completion trend (last 30 days)
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const completionTrend = await CompletedWorkout.aggregate([
            { 
                $match: { 
                    memberId: new mongoose.Types.ObjectId(memberId),
                    completedAt: { $gte: thirtyDaysAgo }
                }
            },
            {
                $group: {
                    _id: { $dateToString: { format: "%Y-%m-%d", date: "$completedAt" } },
                    count: { $sum: 1 }
                },
            },
            { $sort: { _id: 1 } }
        ]);
        
        res.status(200).json({
            success: true,
            data: {
                totalCompleted,
                averageDuration: durationStats[0]?.avgDuration || 0,
                difficultyBreakdown: difficultyStats,
                completionTrend,
                period
            }
        });
        
    } catch (error) {
        console.error("Error fetching completed workout stats:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error fetching completed workout stats" 
        });
    }
};

// Get all completed workouts for trainer/admin
export const getAllCompletedWorkouts = async (req, res) => {
    try {
        const { startDate, endDate, memberId, limit = 50, page = 1 } = req.query;
        
        // Build query
        let query = {};
        
        // If trainer, only show their assigned members
        if (req.user.role === 'trainer') {
            const trainerMembers = await User.find({ 
                'assignedTrainer.trainer': req.user.id,
                role: 'member'
            }).select('_id');
            
            query.memberId = { $in: trainerMembers.map(m => m._id) };
        }
        
        if (memberId) {
            query.memberId = memberId;
        }
        
        if (startDate || endDate) {
            query.completedAt = {};
            if (startDate) query.completedAt.$gte = new Date(startDate);
            if (endDate) query.completedAt.$lte = new Date(endDate);
        }
        
        const skip = (page - 1) * limit;
        
        const completedWorkouts = await CompletedWorkout.find(query)
            .populate('memberId', 'name email')
            .populate('createdBy', 'name email')
            .populate('markedBy', 'name email')
            .sort({ completedAt: -1 })
            .limit(parseInt(limit))
            .skip(skip);
        
        const total = await CompletedWorkout.countDocuments(query);
        
        res.status(200).json({
            success: true,
            data: {
                completedWorkouts,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total,
                    pages: Math.ceil(total / limit)
                }
            }
        });
        
    } catch (error) {
        console.error("Error fetching all completed workouts:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error fetching completed workouts" 
        });
    }
};

// Get uncompleted workouts past scheduled date
export const getUncompletedWorkouts = async (req, res) => {
    try {
        const { memberId } = req.params;
        const { includePast = true } = req.query;
        
        // Build query
        let query = { assignedTo: memberId, status: 'scheduled' };
        
        // If includePast, add date filter for past workouts using UTC
        if (includePast === 'true') {
            const now = new Date();
            const todayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
            query.date = { $lt: todayStart }; // Only past scheduled workouts
        }
        
        const uncompletedWorkouts = await Workout.find(query)
            .populate('createdBy', 'name email')
            .sort({ date: 1 });
        
        // Count by member
        const uncompletedCount = uncompletedWorkouts.length;
        
        // Categorize by how overdue they are
        const now = new Date();
        const overdueCategories = {
            lessThanWeek: 0,
            oneToTwoWeeks: 0,
            moreThanTwoWeeks: 0
        };
        
        uncompletedWorkouts.forEach(workout => {
            const daysOverdue = Math.floor((now - workout.date) / (1000 * 60 * 60 * 24));
            
            if (daysOverdue < 7) {
                overdueCategories.lessThanWeek++;
            } else if (daysOverdue < 14) {
                overdueCategories.oneToTwoWeeks++;
            } else {
                overdueCategories.moreThanTwoWeeks++;
            }
        });
        
        res.status(200).json({
            success: true,
            data: {
                uncompletedWorkouts,
                uncompletedCount,
                overdueCategories,
                summary: {
                    totalUncompleted: uncompletedCount,
                    percentageOverdue: uncompletedCount > 0 ? 
                        Math.round((uncompletedCount / (uncompletedCount + (await CompletedWorkout.countDocuments({ memberId})))) * 100) : 0
                }
            }
        });
        
    } catch (error) {
        console.error("Error fetching uncompleted workouts:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error fetching uncompleted workouts" 
        });
    }
};

// Get comprehensive workout statistics for a member
export const getComprehensiveWorkoutStats = async (req, res) => {
    try {
        const { memberId } = req.params;
        
        // Get completed workouts count
        const completedCount = await CompletedWorkout.countDocuments({ memberId });
        
        // Get uncompleted past workouts count using UTC
        const now = new Date();
        const todayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
        const uncompletedCount = await Workout.countDocuments({
            assignedTo: memberId,
            status: 'scheduled',
            date: { $lt: todayStart }
        });
        
        // Get upcoming scheduled workouts count
        const upcomingCount = await Workout.countDocuments({
            assignedTo: memberId,
            status: 'scheduled',
            date: { $gte: todayStart }
        });
        
        // Get total assigned workouts
        const totalAssigned = await Workout.countDocuments({ assignedTo: memberId });
        
        // Calculate completion rate
        const completionRate = totalAssigned > 0 ? Math.round((completedCount / totalAssigned) * 100) : 0;
        
        // Get recent activity (last 30 days)
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const recentCompleted = await CompletedWorkout.countDocuments({
            memberId,
            completedAt: { $gte: thirtyDaysAgo }
        });
        
        res.status(200).json({
            success: true,
            data: {
                completedWorkouts: completedCount,
                uncompletedWorkouts: uncompletedCount,
                upcomingWorkouts: upcomingCount,
                totalAssigned,
                completionRate,
                recentActivity: {
                    last30Days: recentCompleted,
                    averagePerDay: (recentCompleted / 30).toFixed(1)
                },
                overdueBreakdown: {
                    onTrack: uncompletedCount === 0,
                    needsAttention: uncompletedCount > 0 && uncompletedCount <= 3,
                    critical: uncompletedCount > 3
                }
            }
        });
        
    } catch (error) {
        console.error("Error fetching comprehensive workout stats:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error fetching comprehensive workout stats" 
        });
    }
};

// Get member's own workout statistics (for member viewing)
export const getMemberOwnStatistics = async (req, res) => {
    try {
        const memberId = req.user.id; // Member can only view their own statistics
        
        // Get member info
        const member = await User.findById(memberId).select('name email workouts attendance');
        
        if (!member) {
            return res.status(404).json({ 
                success: false, 
                message: "Member not found" 
            });
        }

        // Get workout plans assigned to this member
        const workoutPlans = await Workout.find({ 
            assignedTo: memberId 
        }).select('_id name completedBy duration difficulty targetMuscleGroups scheduledDate');

        // Calculate workout statistics
        const totalWorkouts = workoutPlans.length;
        let completedWorkouts = 0;
        let upcomingWorkouts = 0;
        let overdueWorkouts = 0;
        const recentCompleted = [];
        const upcomingList = [];
        const overdueList = [];

        workoutPlans.forEach(plan => {
            // Check if this member has completed this workout
            const isCompleted = plan.completedBy.some(
                comp => comp.member.toString() === memberId.toString()
            );
            
            if (isCompleted) {
                completedWorkouts++;
                // Get completion details
                const completion = plan.completedBy.find(
                    comp => comp.member.toString() === memberId.toString()
                );
                if (completion && completion.completedAt) {
                    const completedDate = new Date(completion.completedAt);
                    const daysSinceCompletion = Math.floor((new Date() - completedDate) / (1000 * 60 * 60 * 24));
                    if (daysSinceCompletion <= 30) {
                        recentCompleted.push({
                            workoutName: plan.name,
                            completedAt: completion.completedAt,
                            duration: completion.duration || plan.duration
                        });
                    }
                }
            } else {
                // Not completed, check if upcoming or overdue using UTC
                if (plan.scheduledDate) {
                    const scheduledDate = new Date(plan.scheduledDate);
                    const now = new Date();
                    const todayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
                    
                    if (scheduledDate >= todayStart) {
                        upcomingWorkouts++;
                        upcomingList.push({
                            workoutName: plan.name,
                            scheduledDate: plan.scheduledDate,
                            difficulty: plan.difficulty,
                            targetMuscleGroups: plan.targetMuscleGroups
                        });
                    } else if (scheduledDate < todayStart) {
                        overdueWorkouts++;
                        overdueList.push({
                            workoutName: plan.name,
                            scheduledDate: plan.scheduledDate,
                            difficulty: plan.difficulty,
                            daysOverdue: Math.floor((now - scheduledDate) / (1000 * 60 * 60 * 24))
                        });
                    }
                } else {
                    // No scheduled date, consider as upcoming
                    upcomingWorkouts++;
                    upcomingList.push({
                        workoutName: plan.name,
                        difficulty: plan.difficulty,
                        targetMuscleGroups: plan.targetMuscleGroups
                    });
                }
            }
        });

        const completionRate = totalWorkouts > 0 ? 
            ((completedWorkouts / totalWorkouts) * 100).toFixed(1) : 0;

        // Sort recent completed by date (most recent first)
        recentCompleted.sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));
        
        // Sort upcoming by scheduled date
        upcomingList.sort((a, b) => new Date(a.scheduledDate) - new Date(b.scheduledDate));
        
        // Sort overdue by days overdue (most overdue first)
        overdueList.sort((a, b) => b.daysOverdue - a.daysOverdue);

        res.status(200).json({
            success: true,
            data: {
                member: {
                    memberId: member._id,
                    name: member.name,
                    email: member.email
                },
                statistics: {
                    totalWorkouts,
                    completedWorkouts,
                    upcomingWorkouts,
                    overdueWorkouts,
                    completionRate: parseFloat(completionRate),
                    attendanceRate: member.attendance?.totalDays > 0 ? 
                        ((member.attendance.present / member.attendance.totalDays) * 100).toFixed(1) : 0
                },
                recentActivity: {
                    last30Days: recentCompleted.length,
                    recentCompleted: recentCompleted.slice(0, 5) // Show last 5 recent workouts
                },
                upcomingWorkouts: upcomingList.slice(0, 5), // Show next 5 upcoming workouts
                overdueWorkouts: overdueList.slice(0, 5), // Show first 5 overdue workouts
                summary: {
                    onTrack: overdueWorkouts === 0,
                    needsAttention: overdueWorkouts > 0 && overdueWorkouts <= 3,
                    critical: overdueWorkouts > 3
                }
            }
        });
        
    } catch (error) {
        console.error("Error fetching member's own statistics:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error fetching workout statistics" 
        });
    }
};
