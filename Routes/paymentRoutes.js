import { Router } from "express";

import { addPayment, getPayments, getMemberPayments, exportPaymentsCSV, exportPaymentsPDF, getOutstandingBalanceController } from "../Controllers/paymentController.js";

import { authMiddleware } from "../Middlewares/auth.js";

import { roleMiddleware } from "../Middlewares/role.js";


const router = Router();


// Add payment

router.post("/add", authMiddleware, roleMiddleware(["admin"]), addPayment);


// Get all payments

router.get("/", authMiddleware, roleMiddleware(["admin"]), getPayments);


// Export payments

router.get("/export-csv", authMiddleware,  exportPaymentsCSV);

router.get("/export-pdf", authMiddleware,  exportPaymentsPDF);


// Get outstanding balance for a member (must come before /:memberId)

router.get("/outstanding-balance/:memberId", authMiddleware, roleMiddleware(["admin"]), getOutstandingBalanceController);


// Get member payments
router.get("/:memberId", authMiddleware, getMemberPayments);


export default router;
