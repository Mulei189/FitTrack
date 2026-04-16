import { Router } from "express";
import {
  sendPaymentReminders,
  getOutstandingBalanceReport,
  updatePaymentStatuses,
} from "../Controllers/paymentReminderController.js";
import { authMiddleware } from "../Middlewares/auth.js";
import { roleMiddleware } from "../Middlewares/role.js";

const router = Router();

// Send payment reminders (admin only)
router.post("/send-reminders", authMiddleware, roleMiddleware(["admin"]), sendPaymentReminders);

// Get outstanding balance report (admin only)
router.get("/outstanding-report", authMiddleware, roleMiddleware(["admin"]), getOutstandingBalanceReport);

// Trigger automated payment status update (admin only)
router.post("/update-statuses", authMiddleware, roleMiddleware(["admin"]), updatePaymentStatuses);

export default router;
