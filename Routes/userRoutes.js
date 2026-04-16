// In userRoutes.js
import { Router } from "express";
import { getUsers, getUserByName, updateUser, getMemberWithTrainer , getMyTrainer , deleteUser } from "../Controllers/userController.js";
import { authMiddleware } from "../Middlewares/auth.js";
import { roleMiddleware } from "../Middlewares/role.js";
import { viewAssignedMembers, unassignMember } from "../Controllers/trainerController.js";

const router = Router();

// Admin-only routes
router.get("/", authMiddleware, roleMiddleware(["admin", "trainer"]), getUsers);
// Specific routes
router.get("/my-trainer", authMiddleware, getMyTrainer);
router.get("/members", authMiddleware, roleMiddleware(["trainer"]), viewAssignedMembers);
router.put("/unassign/:memberId", authMiddleware, roleMiddleware(["trainer"]), unassignMember);
// More specific routes
router.get("/search", authMiddleware, roleMiddleware(["admin", "trainer"]), getUserByName);
// Parameterized routes
router.get("/:name", authMiddleware, roleMiddleware(["admin", "trainer"]), getUserByName);
router.put("/:id", authMiddleware, roleMiddleware(["admin"]), updateUser);
router.delete("/:id", authMiddleware, roleMiddleware(["admin"]), deleteUser);
router.get("/members/:id/trainer", authMiddleware , getMemberWithTrainer);

export default router;