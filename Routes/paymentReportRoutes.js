import express from "express";
import {
    getPaymentDashboard,
    generatePaymentReport,
    getMemberPaymentAnalytics
} from "../Controllers/paymentReportController.js";
import { authMiddleware } from "../Middlewares/auth.js";
import { roleMiddleware } from "../Middlewares/role.js";

const router = express.Router();

// Get payment dashboard - admin/manager only
router.get("/dashboard", authMiddleware, roleMiddleware(["admin", "manager"]), getPaymentDashboard);

// Generate payment report - admin/manager only
router.get("/report", authMiddleware, roleMiddleware(["admin", "manager"]), generatePaymentReport);

// Get member payment analytics - admin/manager only
router.get("/analytics/:memberId", authMiddleware, roleMiddleware(["admin", "manager"]), getMemberPaymentAnalytics);

export default router;
