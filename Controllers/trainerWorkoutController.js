import Workout from "../Models/workoutPlan.js";
import Progress from "../Models/progress.js";
import User from "../Models/user.js";
import mongoose from "mongoose";
import { populate } from "dotenv";

// Create Workout Plan
export const createWorkout = async (req, res) => {
  try {
    console.log("🔍 CREATE WORKOUT REQUEST RECEIVED");
    console.log("Request body:", JSON.stringify(req.body, null, 2));
    console.log("User info:", req.user);
    
    if (req.user.role !== "trainer") {
      console.error("❌ User is not a trainer. Role:", req.user.role);
      return res.status(403).json({ message: "Only trainers can create workouts" });
    }

    console.log("✓ User is a trainer");
    console.log("Logged-in trainer:", req.user);

    const { name, description, assignedTo, exercises, date } = req.body;
    const memberId = assignedTo;

    console.log("Extracted data:", { name, description, memberId, exercisesCount: exercises?.length, date });

    // Validate required fields
    if (!name || !date || !Array.isArray(exercises) || exercises.length === 0) {
      console.error("❌ Validation failed:", { 
        name: !!name, 
        date: !!date, 
        isArray: Array.isArray(exercises), 
        length: exercises?.length 
      });
      return res.status(400).json({ message: "Missing required workout fields" });
    }

    console.log("✓ Validation passed");

    // Check if member exists
    const member = await User.findById(memberId);
    console.log("Member lookup result:", member ? `Found member: ${member.name}` : "Member not found");
    console.log("Member document:", member);

    if (!member) {
      console.error("❌ Member not found with ID:", memberId);
      return res.status(404).json({ message: "Member not found" });
    }

    // Warn if trainer doesn't manage this member, but allow creation anyway
    if (member.assignedTrainer?.trainer.toString() !== req.user.id) {
      console.warn("⚠️ Member not assigned to this trainer, but allowing workout creation");
    }

    // Handle date properly to avoid timezone issues
    // Parse date string (YYYY-MM-DD) using UTC to ensure consistent storage and querying
    let workoutDate;
    if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      // For date strings like "2026-03-16", create as UTC midnight
      // This ensures dates are stored consistently regardless of server timezone
      const [year, month, day] = date.split('-');
      workoutDate = new Date(Date.UTC(parseInt(year), parseInt(month) - 1, parseInt(day)));
    } else if (typeof date === 'string' && date.includes('T')) {
      // For ISO strings, use as-is
      workoutDate = new Date(date);
    } else {
      // Fallback
      workoutDate = new Date(date);
    }
    
    console.log("🔍 Processing workout date:", {
      inputDate: date,
      inputType: typeof date,
      parsedDate: workoutDate,
      parsedISO: workoutDate.toISOString(),
      parsedLocal: workoutDate.toLocaleDateString(),
      year: workoutDate.getUTCFullYear(),
      month: workoutDate.getUTCMonth() + 1,
      day: workoutDate.getUTCDate()
    });
    
    const workoutPayload = {
      name,
      description,
      createdBy: req.user.id,
      assignedTo: [memberId], 
      exercises,
      date: workoutDate,
      status: "scheduled",
      completedBy: [],
      attendanceMarked: false,
      completionRate: 0
    };

    console.log("🔍 Saving workout with payload:", {
      name: workoutPayload.name,
      assignedTo: workoutPayload.assignedTo,
      date: workoutPayload.date.toISOString(),
      exercisesCount: workoutPayload.exercises.length
    });

    // Create and save workout to database
    const workout = await Workout.create(workoutPayload);
    
    console.log("✅ Workout saved successfully:", {
      _id: workout._id,
      name: workout.name,
      date: workout.date.toISOString()
    });

    res.status(201).json({ 
      success: true,
      message: "Workout plan created successfully", 
      data: {
        _id: workout._id,
        name: workout.name,
        description: workout.description,
        date: workout.date,
        assignedTo: workout.assignedTo,
        exercises: workout.exercises,
        status: workout.status
      }
    });

  } catch (error) {
    console.error("❌ Error creating workout:", error.message);
    res.status(500).json({
      success: false,
      message: "Error creating workout",
      error: error.message
    });
  }
};

// Get all workouts for the logged-in trainer
export const getWorkouts = async (req, res) => {
    try {
        if (req.user.role !== "trainer") {
            return res.status(403).json({ message: "Only trainers can view workouts" });
        }

        // Fetch workouts created by this trainer
        const workouts = await Workout.find({ createdBy: req.user.id }).populate('assignedTo', 'name email');

        res.status(200).json({ workouts });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error fetching workouts" });
    }
};

// Member workouts
export const getUpcomingWorkouts = async (req, res) => {
    try {
        const userId = req.user.id; //because of auth middleware
        const today = new Date();
        const tomorrowStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + 1));

        // Fetch workouts assigned to member where:
        // 1. date >= tomorrow (future workouts)
        // 2. Member has NOT completed this workout yet
        const upcomingWorkouts = await Workout.find({
            assignedTo: userId,
            date: { $gte: tomorrowStart },
            // Use $not with $elemMatch to check if member is NOT in completedBy array
            'completedBy': { $not: { $elemMatch: { member: userId } } }
        }).populate('createdBy','name email');

        res.status(200).json({success: true, data: upcomingWorkouts});
    } catch (error) {
        console.error('Error fetching upcoming workouts:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

// Log Progress
export const logProgress = async (req, res) => {
    try {
        if (req.user.role !== "trainer") {
            return res.status(403).json({ message: "Only trainers can log progress" });
        }

        const { memberId, workoutId, status, notes } = req.body;

        const progress = await Progress.create({
            memberId,
            workoutId,
            status,
            notes
        });

        res.status(201).json({ message: "Progress logged", progress });
    } catch (error) {
        res.status(500).json({ message: "Error logging progress" });
    }
};

// View Progress of a Member
export const viewMemberProgress = async (req, res) => {
    try {
        if (req.user.role !== "trainer") {
            return res.status(403).json({ message: "Only trainers can view progress" });
        }

        const { memberId } = req.params;

        const progress = await Progress.find({ memberId })
            .populate("workoutId", "name description")
            .sort({ createdAt: -1 });

        res.status(200).json(progress);
    } catch (error) {
        res.status(500).json({ message: "Error fetching progress" });
    }
};

// Update Workout
export const updateWorkout = async (req, res) => {
  try {
    if (req.user.role !== "trainer") {
      return res.status(403).json({ message: "Only trainers can update workouts" });
    }

    const { id } = req.params;
    const { name, description, exercises, date, assignedTo } = req.body;

    const workout = await Workout.findById(id);
    if (!workout) {
      return res.status(404).json({ message: "Workout not found" });
    }

    // Ensure trainer owns this workout  
    if (workout.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ message: "You can only update your own workouts" });
    }

    // Update fields only if they were sent
    if (name) workout.name = name;
    if (description) workout.description = description;
    if (exercises) workout.exercises = exercises;
    if (date) workout.date = date;
    
    // assignedTo must remain an array
    if (assignedTo) workout.assignedTo = Array.isArray(assignedTo) ? assignedTo : [assignedTo];

    await workout.save();

    res.status(200).json({
      message: "Workout updated successfully",
      workout
    });

  } catch (error) {
    console.error("❌ Error updating workout:", error);
    res.status(500).json({
      message: "Error updating workout",
      error: error.message
    });
  }
};

// Delete a workout by ID (Admin only)
export const deleteWorkout = async (req, res) => {
  const { id } = req.params;

  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ 
        success: false,
        message: 'Only admins can delete workouts' 
      });
    }

    const workout = await Workout.findById(id);
    if (!workout) {
      return res.status(404).json({ 
        success: false,
        message: 'Workout not found' 
      });
    }

    // Check if workout has completions
    if (workout.completedBy && workout.completedBy.length > 0) {
      return res.status(400).json({ 
        success: false,
        message: 'Cannot delete workout with completions. Archive instead.' 
      });
    }

    await Workout.findByIdAndDelete(id);
    res.status(200).json({ 
      success: true,
      message: 'Workout deleted successfully' 
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ 
      success: false,
      message: 'Server error' 
    });
  }
};
