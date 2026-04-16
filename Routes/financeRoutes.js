import { Router } from "express";
import { getFinancialMetrics } from "../Controllers/financialController.js";
import { authMiddleware } from "../Middlewares/auth.js";
import { roleMiddleware } from "../Middlewares/role.js";

const router = Router();

// Only admin can manage finance
router.get("/metrics", authMiddleware, roleMiddleware(["admin"]), getFinancialMetrics);

export default router;
