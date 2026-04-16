import { Router } from "express";
import {
  getFinancialDashboard,
  getPaymentTrends,
  getMemberLifetimeValue,
} from "../Controllers/enhancedFinancialController.js";
import { authMiddleware } from "../Middlewares/auth.js";
import { roleMiddleware } from "../Middlewares/role.js";

const router = Router();

// Get comprehensive financial dashboard
router.get("/dashboard", authMiddleware, roleMiddleware(["admin", "manager"]), getFinancialDashboard);

// Get payment trends over time
router.get("/trends", authMiddleware, roleMiddleware(["admin", "manager"]), getPaymentTrends);

// Get member lifetime value analysis
router.get("/lifetime-value", authMiddleware, roleMiddleware(["admin", "manager"]), getMemberLifetimeValue);

export default router;
