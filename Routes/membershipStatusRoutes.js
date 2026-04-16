import express from "express";
import {
    getUserMembershipStatus,
    getAllMembershipStatuses,
    updateMembershipStatus
} from "../Controllers/membershipStatusController.js";
import { authMiddleware } from "../Middlewares/auth.js";
import { roleMiddleware } from "../Middlewares/role.js";

const router = express.Router();

// Get user's membership status - authenticated users (own data) or admin/manager (any user)
router.get("/user/:userId", authMiddleware, getUserMembershipStatus);

// Get all membership statuses - admin/manager only
router.get("/all", authMiddleware, roleMiddleware(["admin", "manager"]), getAllMembershipStatuses);

// Update membership status - admin/manager only
router.put("/user/:userId", authMiddleware, roleMiddleware(["admin", "manager"]), updateMembershipStatus);

export default router;
