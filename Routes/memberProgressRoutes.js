import express from "express";
import {
    addProgressEntry,
    getMemberProgressHistory,
    updateProgressEntry,
    deleteProgressEntry
} from "../Controllers/memberProgressController.js";
import { authMiddleware } from "../Middlewares/auth.js";
import { roleMiddleware } from "../Middlewares/role.js";

const router = express.Router();

// Add progress entry - trainer/admin only
router.post("/:memberId/progress", authMiddleware, roleMiddleware(["trainer", "admin"]), addProgressEntry);

// Get progress history - trainer/admin only
router.get("/:memberId/progress/history", authMiddleware, roleMiddleware(["trainer", "admin"]), getMemberProgressHistory);

// Update progress entry - trainer/admin only
router.put("/:memberId/progress/:progressId", authMiddleware, roleMiddleware(["trainer", "admin"]), updateProgressEntry);

// Delete progress entry - trainer/admin only
router.delete("/:memberId/progress/:progressId", authMiddleware, roleMiddleware(["trainer", "admin"]), deleteProgressEntry);

export default router;
