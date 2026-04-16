import { Router } from "express";
import { addUser, login, assignMemberToTrainer, changePassword } from "../Controllers/authController.js";
import { authMiddleware } from "../Middlewares/auth.js";
import { roleMiddleware } from "../Middlewares/role.js";

const router = Router();

// Admin adds user
router.post("/add-user", authMiddleware, roleMiddleware(["admin"]), addUser);
router.post('/assign-member', authMiddleware, roleMiddleware(["admin"]), assignMemberToTrainer);
router.post("/login", login);

// Change password (any authenticated user)
router.put("/change-password", authMiddleware, changePassword);

export default router;