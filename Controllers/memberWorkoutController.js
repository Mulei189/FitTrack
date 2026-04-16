import Workout from "../Models/workoutPlan.js";
import Progress from "../Models/progress.js";
import User from "../Models/user.js";

// Get member's assigned workouts
export const getMemberWorkouts = async (req, res) => {
    try {
        if (req.user.role !== "member") {
            return res.status(403).json({ message: "Only members can view their workouts" });
        }

        const memberId = req.user.id;
        const today = new Date();

        // Get all assigned workouts (both upcoming and past)
        const workouts = await Workout.find({
            assignedTo: memberId
        })
        .populate('createdBy', 'name email')
        .sort({ date: 1 }); // Sort by date ascending

        // Separate into upcoming and completed
        const upcomingWorkouts = workouts.filter(w => new Date(w.date) > today);
        const pastWorkouts = workouts.filter(w => new Date(w.date) <= today);

        res.status(200).json({
            success: true,
            data: {
                upcomingWorkouts,
                pastWorkouts,
                allWorkouts: workouts
            }
        });
    } catch (error) {
        console.error('Error fetching member workouts:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

// Member marks workout as complete
export const completeWorkout = async (req, res) => {
    try {
        if (req.user.role !== "member") {
            return res.status(403).json({ message: "Only members can complete workouts" });
        }

        const { workoutId } = req.params;
        const { duration, notes, difficulty, exercisesCompleted } = req.body;

        // Get workout details
        const workout = await Workout.findById(workoutId);
        if (!workout) {
            return res.status(404).json({ success: false, message: "Workout not found" });
        }

        // Check if workout is assigned to this member
        if (!workout.assignedTo.includes(req.user.id)) {
            return res.status(403).json({ success: false, message: "Workout not assigned to you" });
        }

        // Check if already completed
        const existingProgress = await Progress.findOne({
            memberId: req.user.id,
            workoutPlanId: workoutId,
            status: "completed"
        });

        if (existingProgress) {
            return res.status(400).json({ success: false, message: "Workout already completed" });
        }

        // Create progress entry for workout completion
        const progressEntry = await Progress.create({
            memberId: req.user.id,
            workoutPlanId: workoutId,
            status: "completed",
            workoutCompleted: true,
            duration: duration || 45,
            difficulty: difficulty || "moderate",
            notes: notes || "Workout completed by member",
            exercisesCompleted: exercisesCompleted || workout.exercises.length,
            date: new Date()
        });

        // Update member's workout completion stats
        const updatedMember = await User.findByIdAndUpdate(
            req.user.id,
            { 
                $inc: { 
                    'workouts.completed': 1,
                    'attendance.present': 1,
                    'attendance.totalDays': 1
                }
            },
            { new: true }
        );

        // Update workout status
        workout.status = "completed";
        await workout.save();

        res.status(201).json({
            success: true,
            message: "Workout completed successfully",
            data: {
                progressEntry,
                memberStats: {
                    workoutsCompleted: updatedMember.workouts.completed,
                    attendanceRate: (updatedMember.attendance.present / updatedMember.attendance.totalDays * 100).toFixed(1)
                },
                workout: workout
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

// Member marks attendance (without workout)
export const markAttendance = async (req, res) => {
    try {
        if (req.user.role !== "member") {
            return res.status(403).json({ message: "Only members can mark attendance" });
        }

        const { notes, checkInType } = req.body; // checkInType: 'gym', 'class', 'personal'

        // Create attendance progress entry
        const progressEntry = await Progress.create({
            memberId: req.user.id,
            workoutPlanId: null, // No specific workout for general attendance
            status: "completed",
            workoutCompleted: false,
            duration: 0,
            difficulty: "easy",
            notes: notes || `Attendance marked: ${checkInType || 'gym check-in'}`,
            date: new Date()
        });

        // Update member's attendance stats
        const updatedMember = await User.findByIdAndUpdate(
            req.user.id,
            { 
                $inc: { 
                    'attendance.present': 1,
                    'attendance.totalDays': 1
                }
            },
            { new: true }
        );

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
