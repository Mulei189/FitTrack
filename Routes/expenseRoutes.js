import { Router } from "express";
import { 
  addExpense, 
  getExpenses, 
  getExpenseById,
  updateExpense, 
  deleteExpense 
} from "../Controllers/expenseController.js";
import { authMiddleware } from "../Middlewares/auth.js";
import { roleMiddleware } from "../Middlewares/role.js";

const router = Router();

// Only admin can manage expenses
router.post("/", authMiddleware, roleMiddleware(["admin"]), addExpense);
router.get("/", authMiddleware, roleMiddleware(["admin"]), getExpenses);
router.get("/:id", authMiddleware, roleMiddleware(["admin"]), getExpenseById);
router.put("/:id", authMiddleware, roleMiddleware(["admin"]), updateExpense);
router.delete("/:id", authMiddleware, roleMiddleware(["admin"]), deleteExpense);

export default router;