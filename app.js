import express from "express";
import connectDB from "./Config/db.js";
import { NODE_ENV, PORT } from "./Config/env.js";
import { errorMiddleware } from "./Middlewares/error.js";
import authRoutes from "./Routes/authRoutes.js";
import userRoutes from "./Routes/userRoutes.js";
import trainerRoutes from "./Routes/trainerRoutes.js";
import memberProgressRoutes from "./Routes/memberProgressRoutes.js";
import workoutRoutes from "./Routes/workoutRoutes.js";
import paymentRoutes from "./Routes/paymentRoutes.js";
import financeRoutes from "./Routes/financeRoutes.js";
import expenseRoutes from "./Routes/expenseRoutes.js";
import membershipRoutes from "./Routes/membershipRoutes.js";
import progressRoutes from './Routes/progressRoutes.js';
import trainerProgressRoutes from './Routes/trainerProgressRoutes.js';
import trainerDashboardRoutes from './Routes/trainerDashboardRoutes.js';
import paymentReportRoutes from "./Routes/paymentReportRoutes.js";
import membershipStatusRoutes from "./Routes/membershipStatusRoutes.js";
import paymentReminderRoutes from "./Routes/paymentReminderRoutes.js";
import enhancedFinancialRoutes from "./Routes/enhancedFinancialRoutes.js";
import { initializeCleanupService } from "./Utils/workoutCleanup.js";
import cleanupRoutes from "./Routes/cleanupRoutes.js";
import { migrateWorkouts } from "./Utils/workoutMigration.js";
import { schedulePaymentUpdates, schedulePaymentReminders } from "./Utils/paymentScheduler.js";
import cors from "cors";

const app = express();

// Connect database
connectDB()
  .then(() => {
    console.log("✅ Database connected successfully");
    
    // Wait a moment for connection to fully stabilize
    setTimeout(() => {
      // Run workout migration to update existing workouts
      migrateWorkouts().catch(err => {
        console.error("❌ Workout migration failed:", err);
      });
    }, 1000); // 1 second delay
  })
  .catch(err => {
    console.error("❌ Database connection failed:", err);
  });

// CORS configuration
app.use(
  cors({
    origin: ["http://localhost:5173", "http://localhost:3000", "http://localhost:5500"],
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Routes placeholder
app.get("/", (req, res) => {
  res.json({ message: "Welcome to FitTrack API" });
});

console.log("JWT_SECRET:", process.env.JWT_SECRET);

// Routes
console.log("Mounting routes...");
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
console.log("Mounting trainer routes...");
app.use("/api/trainers", trainerRoutes);
app.use("/api/member-progress", memberProgressRoutes);
app.use("/api/workouts", workoutRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/finance", financeRoutes);
app.use("/api/expenses", expenseRoutes);
app.use("/api/memberships", membershipRoutes);
app.use("/api/users", progressRoutes);
app.use("/api/trainer-progress", trainerProgressRoutes);
app.use("/trainer", trainerDashboardRoutes);
app.use("/api/payment-reports", paymentReportRoutes);
app.use("/api/membership-status", membershipStatusRoutes);
app.use("/api/payment-reminders", paymentReminderRoutes);
app.use("/api/enhanced-financial", enhancedFinancialRoutes);
app.use("/api/admin", cleanupRoutes);
console.log("All routes mounted");

// Initialize scheduled tasks
schedulePaymentUpdates();
schedulePaymentReminders();

// Initialize workout cleanup service
initializeCleanupService();

// Error handler (must be last)
app.use(errorMiddleware);

// Start server
app.listen(PORT, () => {
  console.log(`Server running in ${NODE_ENV} mode on port ${PORT}`);
});
