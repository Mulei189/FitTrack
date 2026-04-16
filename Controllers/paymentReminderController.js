import Payment from "../Models/payment.js";
import User from "../Models/user.js";
import { sendEmail } from "../Utils/email.js";

// Helper function to get members with outstanding balances
export const getMembersWithOutstandingBalances = async () => {
  try {
    const outstandingPayments = await Payment.aggregate([
      {
        $match: {
          paymentType: "initial",
          balance: { $gt: 0 }
        }
      },
      {
        $group: {
          _id: "$memberId",
          totalBalance: { $sum: "$balance" },
          lastPaymentDate: { $max: "$paymentDate" },
          plan: { $first: "$plan" },
          expectedAmount: { $first: "$expectedAmount" },
          totalPaid: { $first: "$totalPaid" }
        }
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "member"
        }
      },
      {
        $unwind: "$member"
      },
      {
        $project: {
          memberId: "$_id",
          name: "$member.name",
          email: "$member.email",
          totalBalance: 1,
          lastPaymentDate: 1,
          plan: 1,
          expectedAmount: 1,
          totalPaid: 1,
          daysSinceLastPayment: {
            $dateDiff: {
              startDate: "$lastPaymentDate",
              endDate: "$$NOW",
              unit: "day"
            }
          }
        }
      },
      {
        $sort: { daysSinceLastPayment: -1 }
      }
    ]);

    return outstandingPayments;
  } catch (error) {
    console.error("Error fetching members with outstanding balances:", error);
    throw error;
  }
};

// Send payment reminders to members with outstanding balances
export const sendPaymentReminders = async (req, res) => {
  try {
    const { daysThreshold = 7 } = req.body; // Default to 7 days

    const membersWithBalances = await getMembersWithOutstandingBalances();
    
    // Filter members who haven't paid in X days
    const membersToRemind = membersWithBalances.filter(
      member => member.daysSinceLastPayment >= daysThreshold
    );

    let remindersSent = 0;
    const failedReminders = [];

    for (const member of membersToRemind) {
      try {
        const reminderHTML = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #1976d2;">Payment Reminder - FitTrack</h2>
            <p>Dear ${member.name},</p>
            <p>This is a friendly reminder that you have an outstanding balance for your ${member.plan} membership.</p>
            
            <div style="background-color: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3>Payment Summary:</h3>
              <p><strong>Plan:</strong> ${member.plan}</p>
              <p><strong>Expected Amount:</strong> Ksh ${member.expectedAmount.toLocaleString()}</p>
              <p><strong>Total Paid:</strong> Ksh ${member.totalPaid.toLocaleString()}</p>
              <p><strong>Outstanding Balance:</strong> Ksh ${member.totalBalance.toLocaleString()}</p>
              <p><strong>Last Payment:</strong> ${new Date(member.lastPaymentDate).toLocaleDateString()}</p>
              <p><strong>Days Since Last Payment:</strong> ${member.daysSinceLastPayment} days</p>
            </div>
            
            <p>Please complete your payment to continue enjoying our fitness services without interruption.</p>
            <p>You can make payments through our member portal or contact our administration team.</p>
            
            <div style="background-color: #e3f2fd; padding: 15px; border-radius: 8px; margin: 20px 0;">
              <p><strong>Payment Methods:</strong></p>
              <ul>
                <li>Online payment through member portal</li>
                <li>Cash at reception</li>
                <li>Mobile money transfer</li>
                <li>Bank deposit</li>
              </ul>
            </div>
            
            <p>If you have already made this payment, please disregard this reminder.</p>
            
            <hr style="margin: 30px 0;">
            <p style="color: #666; font-size: 14px;">
              Thank you for choosing FitTrack for your fitness journey!<br>
              For any questions, contact us at support@fittrack.com or call +254 XXX XXX XXX
            </p>
          </div>
        `;

        await sendEmail(
          member.email,
          `Payment Reminder - Outstanding Balance of Ksh ${member.totalBalance.toLocaleString()}`,
          reminderHTML
        );

        remindersSent++;
      } catch (emailError) {
        console.error(`Failed to send reminder to ${member.email}:`, emailError);
        failedReminders.push({
          email: member.email,
          name: member.name,
          error: emailError.message
        });
      }
    }

    res.status(200).json({
      message: "Payment reminders processed",
      totalMembersWithBalances: membersWithBalances.length,
      membersReminded: remindersSent,
      failedReminders: failedReminders.length,
      failedDetails: failedReminders,
    });
  } catch (error) {
    console.error("Error sending payment reminders:", error);
    res.status(500).json({ message: "Error sending payment reminders" });
  }
};

// Get outstanding balance report for admin
export const getOutstandingBalanceReport = async (req, res) => {
  try {
    const membersWithBalances = await getMembersWithOutstandingBalances();
    
    const summary = {
      totalMembers: membersWithBalances.length,
      totalOutstandingBalance: membersWithBalances.reduce((sum, m) => sum + m.totalBalance, 0),
      averageBalance: membersWithBalances.length > 0 
        ? membersWithBalances.reduce((sum, m) => sum + m.totalBalance, 0) / membersWithBalances.length 
        : 0,
      oldestOutstandingPayment: membersWithBalances.length > 0 
        ? Math.max(...membersWithBalances.map(m => m.daysSinceLastPayment))
        : 0,
    };

    res.status(200).json({
      summary,
      members: membersWithBalances,
    });
  } catch (error) {
    console.error("Error generating outstanding balance report:", error);
    res.status(500).json({ message: "Error generating report" });
  }
};

// Automated daily check for payment status updates
export const updatePaymentStatuses = async () => {
  try {
    console.log("Running automated payment status updates...");
    
    // Find all pending payments older than 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const oldPendingPayments = await Payment.find({
      status: "Pending",
      paymentDate: { $lt: thirtyDaysAgo }
    }).populate("memberId");

    let updatedCount = 0;
    
    for (const payment of oldPendingPayments) {
      try {
        // Check if member has made any recent payments
        const recentPayments = await Payment.find({
          memberId: payment.memberId._id,
          paymentDate: { $gte: thirtyDaysAgo }
        });
        
        if (recentPayments.length > 0) {
          // Member has made recent payments, update status
          const totalPaid = recentPayments.reduce((sum, p) => sum + p.amountPaid, 0);
          const newBalance = payment.expectedAmount - totalPaid;
          const newStatus = newBalance === 0 ? "Paid" : newBalance < 0 ? "Overpaid" : "Pending";
          
          await Payment.findByIdAndUpdate(payment._id, {
            status: newStatus,
            balance: newBalance,
            totalPaid: totalPaid
          });
          
          updatedCount++;
          console.log(`Updated payment status for ${payment.memberId.name}: ${newStatus}`);
        }
      } catch (updateError) {
        console.error(`Error updating payment for ${payment.memberId._id}:`, updateError);
      }
    }
    
    console.log(`Payment status update completed. Updated ${updatedCount} payments.`);
    return updatedCount;
  } catch (error) {
    console.error("Error in automated payment status update:", error);
    throw error;
  }
};
