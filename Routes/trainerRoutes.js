import { Router } from "express";
import { viewAssignedMembers, unassignMember } from "../Controllers/trainerController.js";
import { authMiddleware } from "../Middlewares/auth.js";
import { getTrainerByName } from "../Controllers/userController.js";
import { roleMiddleware } from "../Middlewares/role.js";

const router = Router();

router.get("/:name", authMiddleware, roleMiddleware(["admin", "trainer"]), getTrainerByName);
router.get("/members", authMiddleware, roleMiddleware(["trainer"]),viewAssignedMembers);
router.put("/unassign/:memberId", authMiddleware, roleMiddleware(["trainer"]),unassignMember);

export default router;
