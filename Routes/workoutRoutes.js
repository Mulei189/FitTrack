import { Router } from "express";
import { createWorkout, logProgress, viewMemberProgress, getWorkouts, getUpcomingWorkouts , updateWorkout , deleteWorkout } from "../Controllers/trainerWorkoutController.js";
import { completeWorkoutAndCreateProgress, markAttendanceAndCreateProgress, getWorkoutCompletionHistory, getAttendanceAnalytics, getTodayWorkouts, getMemberWorkoutStatistics, getCompletedWorkouts, getCompletedWorkoutStats, getAllCompletedWorkouts, getUncompletedWorkouts, getComprehensiveWorkoutStats, getMemberOwnStatistics } from "../Controllers/workoutController.js";
import { authMiddleware } from "../Middlewares/auth.js";
import { roleMiddleware } from "../Middlewares/role.js";

const router = Router();

// Specific routes first (more specific patterns)
router.post("/:workoutId/complete", authMiddleware, completeWorkoutAndCreateProgress);
router.post("/attendance/:memberId", authMiddleware, markAttendanceAndCreateProgress);
router.get("/progress/:memberId", authMiddleware, viewMemberProgress);
router.get("/completion-history", authMiddleware, roleMiddleware(["trainer", "admin"]), getWorkoutCompletionHistory);
router.get("/attendance-analytics", authMiddleware, roleMiddleware(["trainer", "admin"]), getAttendanceAnalytics);
router.get("/today", authMiddleware, roleMiddleware(["trainer", "admin", "member"]), getTodayWorkouts);
router.get("/member-statistics", authMiddleware, roleMiddleware(["trainer", "admin"]), getMemberWorkoutStatistics);
router.get("/member-statistics/:memberId", authMiddleware, roleMiddleware(["member"]), (req, res) => {
    // For members, the memberId in URL should match their own ID
    if (req.params.memberId !== req.user.id.toString()) {
        return res.status(403).json({ 
            success: false, 
            message: "Access denied - you can only view your own statistics" 
        });
    }
    // Call the member's own statistics function
    return getMemberOwnStatistics(req, res);
});
router.get("/my-statistics", authMiddleware, roleMiddleware(["member"]), getMemberOwnStatistics);
router.get('/upcoming', authMiddleware, getUpcomingWorkouts);

// Completed workouts routes
router.get("/completed/:memberId", authMiddleware, getCompletedWorkouts);
router.get("/completed/:memberId/stats", authMiddleware, getCompletedWorkoutStats);
router.get("/completed", authMiddleware, roleMiddleware(["trainer", "admin"]), getAllCompletedWorkouts);

// Uncompleted and comprehensive stats routes
router.get("/uncompleted/:memberId", authMiddleware, roleMiddleware(["trainer", "admin"]), getUncompletedWorkouts);
router.get("/stats/:memberId/comprehensive", authMiddleware, getComprehensiveWorkoutStats);

// Generic routes last (less specific patterns)
router.get("/", authMiddleware, getWorkouts);
router.post("/create", authMiddleware ,roleMiddleware(["trainer"]), createWorkout);
router.post("/progress", authMiddleware, logProgress);
router.put("/:id", authMiddleware, roleMiddleware(["trainer"]), updateWorkout);
router.delete('/:id', authMiddleware, roleMiddleware(["admin"]), deleteWorkout);

export default router;
