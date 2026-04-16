// routes/userRoutes.js
import express from "express";
import { 
  getProgress, 
  attendanceCheckin, 
  completeWorkout 
} from "../Controllers/progressController.js";

const router = express.Router();

router.get("/:id/progress", getProgress);
router.post("/:id/attendance/checkin", attendanceCheckin);
router.post("/:id/workouts/complete", completeWorkout);

export default router;