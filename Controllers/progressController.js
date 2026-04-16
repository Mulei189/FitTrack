// controllers/progressController.js
import User from "../Models/user.js";
import Workout from "../Models/workoutPlan.js";

// GET /api/users/:id/progress
export const getProgress = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) return res.status(404).json({ error: "User not found" });

    const stats = [];

    // Count total workouts created by trainer for this member
    const totalWorkouts = await Workout.countDocuments({
      assignedTo: user._id
    });

    // Workouts Completed
    stats.push({
      label: "Workouts Completed",
      value: user.workouts.completed,
      total: totalWorkouts,
      color: "primary"
    });

    // Attendance Rate
    stats.push({
      label: "Attendance Rate",
      value: user.attendance.present,
      total: user.attendance.totalDays || 0,
      color: "success"
    });

    // BMI
    let bmiScore = null;
    let bmiLabel = "Unknown";

    if (user.height && user.weight) {
      const heightM = user.height / 100;
      bmiScore = user.weight / (heightM * heightM);

      if (bmiScore < 18.5) bmiLabel = "Underweight";
      else if (bmiScore < 25) bmiLabel = "Healthy";
      else if (bmiScore < 30) bmiLabel = "Overweight";
      else bmiLabel = "Obese";
    }

    res.json({
      progressStats: stats,
      bmi: bmiScore ? bmiScore.toFixed(1) : null,
      bmiLabel
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST /api/users/:id/attendance/checkin
export const attendanceCheckin = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) return res.status(404).json({ error: "User not found" });

    user.attendance.present += 1;
    user.attendance.totalDays += 1; // optional, depends on your logic

    await user.save();

    res.json({ message: "Attendance updated", attendance: user.attendance });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST /api/users/:id/workouts/complete
export const completeWorkout = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) return res.status(404).json({ error: "User not found" });

    // Update workout completion
    user.workouts.completed += 1;

    // Update attendance automatically
    user.attendance.present += 1;

    // Increase total attendance days (optional)
    // You may run this only if user didn't check in earlier today.
    user.attendance.totalDays += 1;

    await user.save();

    res.json({
      message: "Workout completed + attendance updated",
      workouts: user.workouts,
      attendance: user.attendance
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};