import express from "express";
import { getTrainerProgressPage, getTrainerDashboard } from "../Controllers/trainerDashboardController.js";

const router = express.Router();

// Trainer dashboard main page
router.get("/", getTrainerDashboard);

// Progress monitoring page
router.get("/progress", getTrainerProgressPage);

export default router;
