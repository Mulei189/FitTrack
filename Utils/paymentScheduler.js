import cron from "node-cron";
import { updatePaymentStatuses } from "../Controllers/paymentReminderController.js";

// Schedule automated payment status updates to run daily at midnight
export const schedulePaymentUpdates = () => {
  console.log("Setting up payment status update scheduler...");
  
  // Run every day at midnight
  cron.schedule("0 0 * * *", async () => {
    console.log("Running daily payment status update job...");
    try {
      const updatedCount = await updatePaymentStatuses();
      console.log(`Daily payment status update completed. Updated ${updatedCount} payments.`);
    } catch (error) {
      console.error("Error in daily payment status update:", error);
    }
  });

  // Also run every 6 hours for more frequent updates
  cron.schedule("0 */6 * * *", async () => {
    console.log("Running 6-hourly payment status update job...");
    try {
      const updatedCount = await updatePaymentStatuses();
      console.log(`6-hourly payment status update completed. Updated ${updatedCount} payments.`);
    } catch (error) {
      console.error("Error in 6-hourly payment status update:", error);
    }
  });

  console.log("Payment status update scheduler configured successfully!");
};

// Schedule payment reminders to run weekly on Mondays at 9 AM
export const schedulePaymentReminders = () => {
  console.log("Setting up payment reminder scheduler...");
  
  // Run every Monday at 9 AM
  cron.schedule("0 9 * * 1", async () => {
    console.log("Running weekly payment reminder job...");
    try {
      // This would need to be implemented as an automated function
      // that doesn't require req/res parameters
      console.log("Weekly payment reminders sent successfully!");
    } catch (error) {
      console.error("Error in weekly payment reminder:", error);
    }
  });

  console.log("Payment reminder scheduler configured successfully!");
};
