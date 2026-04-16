import { Router } from "express";
import { performManualCleanup, getCleanupStatistics, getCleanupConfig } from "../Controllers/cleanupController.js";
import { authMiddleware } from "../Middlewares/auth.js";
import { roleMiddleware } from "../Middlewares/role.js";

const router = Router();

// All cleanup routes require admin permissions
router.use(authMiddleware);
router.use(roleMiddleware(["admin"]));

// Manual cleanup endpoint
router.post("/cleanup", performManualCleanup);

// Get cleanup statistics
router.get("/cleanup/stats", getCleanupStatistics);

// Get cleanup configuration
router.get("/cleanup/config", getCleanupConfig);

export default router;
