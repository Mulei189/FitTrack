import express from "express";
import {
    getMemberWorkouts,
    completeWorkout,
    markAttendance
} from "../Controllers/memberWorkoutController.js";
import { authMiddleware } from "../Middlewares/auth.js";
import { roleMiddleware } from "../Middlewares/role.js";

const router = express.Router();

// Apply authentication middleware to all routes
router.use(authMiddleware);

// Get member's assigned workouts (member only)
router.get("/", roleMiddleware(["member"]), getMemberWorkouts);

// Complete workout (member only)
router.post("/:workoutId/complete", roleMiddleware(["member"]), completeWorkout);

// Mark attendance (member only)
router.post("/attendance", roleMiddleware(["member"]), markAttendance);

export default router;
