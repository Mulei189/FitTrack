import Payment from "../Models/payment.js";
import Expense from "../Models/expense.js";
import User from "../Models/user.js";

// Comprehensive financial dashboard data
export const getFinancialDashboard = async (req, res) => {
  try {
    const { period = 'monthly', year = new Date().getFullYear() } = req.query;
    
    // Date range based on period
    let startDate, endDate, groupFormat;
    const currentDate = new Date();
    
    switch (period) {
      case 'daily':
        startDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate());
        endDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate() + 1);
        groupFormat = { $dateToString: { format: "%Y-%m-%d", date: "$paymentDate" } };
        break;
      case 'weekly':
        const weekStart = new Date(currentDate.setDate(currentDate.getDate() - currentDate.getDay()));
        startDate = new Date(weekStart.setHours(0, 0, 0, 0));
        endDate = new Date(weekStart.setDate(weekStart.getDate() + 7));
        groupFormat = { $dateToString: { format: "%Y-%U", date: "$paymentDate" } };
        break;
      case 'monthly':
        startDate = new Date(year, currentDate.getMonth(), 1);
        endDate = new Date(year, currentDate.getMonth() + 1, 0);
        groupFormat = { $dateToString: { format: "%Y-%m", date: "$paymentDate" } };
        break;
      case 'yearly':
        startDate = new Date(year, 0, 1);
        endDate = new Date(year, 11, 31);
        groupFormat = { $dateToString: { format: "%Y", date: "$paymentDate" } };
        break;
      default:
        startDate = new Date(year, currentDate.getMonth(), 1);
        endDate = new Date(year, currentDate.getMonth() + 1, 0);
        groupFormat = { $dateToString: { format: "%Y-%m", date: "$paymentDate" } };
    }

    // Revenue analytics
    const revenueAnalytics = await Payment.aggregate([
      {
        $match: {
          paymentDate: { $gte: startDate, $lte: endDate }
        }
      },
      {
        $group: {
          _id: groupFormat,
          totalRevenue: { $sum: "$amountPaid" },
          expectedRevenue: { $sum: "$expectedAmount" },
          paymentCount: { $sum: 1 },
          initialPayments: {
            $sum: { $cond: [{ $eq: ["$paymentType", "initial"] }, 1, 0] }
          },
          balancePayments: {
            $sum: { $cond: [{ $eq: ["$paymentType", "balance"] }, 1, 0] }
          },
          averagePayment: { $avg: "$amountPaid" }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Payment status breakdown
    const paymentStatusBreakdown = await Payment.aggregate([
      {
        $match: {
          paymentDate: { $gte: startDate, $lte: endDate }
        }
      },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          totalAmount: { $sum: "$amountPaid" }
        }
      }
    ]);

    // Plan popularity analysis
    const planAnalytics = await Payment.aggregate([
      {
        $match: {
          paymentDate: { $gte: startDate, $lte: endDate },
          paymentType: "initial"
        }
      },
      {
        $group: {
          _id: "$plan",
          count: { $sum: 1 },
          totalRevenue: { $sum: "$amountPaid" },
          averageAmount: { $avg: "$amountPaid" }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Member payment trends
    const memberPaymentTrends = await Payment.aggregate([
      {
        $match: {
          paymentDate: { $gte: startDate, $lte: endDate }
        }
      },
      {
        $group: {
          _id: "$memberId",
          totalPaid: { $sum: "$amountPaid" },
          paymentCount: { $sum: 1 },
          lastPaymentDate: { $max: "$paymentDate" },
          plans: { $addToSet: "$plan" }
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
          memberName: "$member.name",
          memberEmail: "$member.email",
          totalPaid: 1,
          paymentCount: 1,
          lastPaymentDate: 1,
          plans: 1
        }
      },
      { $sort: { totalPaid: -1 } },
      { $limit: 20 }
    ]);

    // Outstanding balances analysis
    console.log("Debug: Checking outstanding balances...");
    
    // First, let's see all initial payments and their balances
    const allInitialPayments = await Payment.find({ paymentType: "initial" });
    console.log("All initial payments:", allInitialPayments.map(p => ({
      memberId: p.memberId,
      plan: p.plan,
      balance: p.balance,
      status: p.status
    })));
    
    const outstandingAnalysis = await Payment.aggregate([
      {
        $match: {
          paymentType: "initial"
        }
      },
      {
        $group: {
          _id: null,
          totalOutstanding: { $sum: { $cond: [{ $gt: ["$balance", 0] }, "$balance", 0] } },
          membersWithBalance: { 
            $sum: { $cond: [{ $gt: ["$balance", 0] }, 1, 0] }
          },
          averageOutstanding: { 
            $avg: { 
              $cond: [{ $gt: ["$balance", 0] }, "$balance", null] 
            } 
          }
        }
      }
    ]);
    
    console.log("Outstanding analysis result:", outstandingAnalysis);

    // Expense comparison (if expenses exist)
    let expenseComparison = [];
    try {
      expenseComparison = await Expense.aggregate([
        {
          $match: {
            date: { $gte: startDate, $lte: endDate }
          }
        },
        {
          $group: {
            _id: groupFormat,
            totalExpenses: { $sum: "$amount" }
          }
        },
        { $sort: { _id: 1 } }
      ]);
    } catch (error) {
      console.log("Expenses not available for comparison");
    }

    // Combine revenue and expenses
    const combinedFinancials = revenueAnalytics.map(revenue => {
      const expense = expenseComparison.find(e => e._id === revenue._id);
      return {
        period: revenue._id,
        revenue: revenue.totalRevenue,
        expenses: expense ? expense.totalExpenses : 0,
        profit: revenue.totalRevenue - (expense ? expense.totalExpenses : 0),
        paymentCount: revenue.paymentCount,
        expectedRevenue: revenue.expectedRevenue,
        collectionRate: revenue.expectedRevenue > 0 
          ? (revenue.totalRevenue / revenue.expectedRevenue * 100).toFixed(2)
          : 0
      };
    });

    res.status(200).json({
      period,
      dateRange: { startDate, endDate },
      revenueAnalytics: combinedFinancials,
      paymentStatusBreakdown,
      planAnalytics,
      topPayingMembers: memberPaymentTrends,
      outstandingAnalysis: outstandingAnalysis[0] || {
        totalOutstanding: 0,
        membersWithBalance: 0,
        averageOutstanding: 0
      },
      summary: {
        totalRevenue: combinedFinancials.reduce((sum, f) => sum + f.revenue, 0),
        totalExpenses: combinedFinancials.reduce((sum, f) => sum + f.expenses, 0),
        totalProfit: combinedFinancials.reduce((sum, f) => sum + f.profit, 0),
        totalPayments: combinedFinancials.reduce((sum, f) => sum + f.paymentCount, 0),
        averageCollectionRate: combinedFinancials.length > 0
          ? (combinedFinancials.reduce((sum, f) => sum + parseFloat(f.collectionRate), 0) / combinedFinancials.length).toFixed(2)
          : 0
      }
    });
  } catch (error) {
    console.error("Error generating financial dashboard:", error);
    res.status(500).json({ message: "Error generating financial dashboard" });
  }
};

// Payment trends over time
export const getPaymentTrends = async (req, res) => {
  try {
    const { months = 12 } = req.query;
    
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - parseInt(months));
    
    const trends = await Payment.aggregate([
      {
        $match: {
          paymentDate: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: "$paymentDate" },
            month: { $month: "$paymentDate" },
            paymentType: "$paymentType"
          },
          totalAmount: { $sum: "$amountPaid" },
          count: { $sum: 1 },
          averageAmount: { $avg: "$amountPaid" }
        }
      },
      {
        $group: {
          _id: {
            year: "$_id.year",
            month: "$_id.month"
          },
          payments: {
            $push: {
              paymentType: "$_id.paymentType",
              totalAmount: "$totalAmount",
              count: "$count",
              averageAmount: "$averageAmount"
            }
          },
          totalRevenue: { $sum: "$totalAmount" },
          totalPayments: { $sum: "$count" }
        }
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } }
    ]);

    res.status(200).json(trends);
  } catch (error) {
    console.error("Error fetching payment trends:", error);
    res.status(500).json({ message: "Error fetching payment trends" });
  }
};

// Member lifetime value analysis
export const getMemberLifetimeValue = async (req, res) => {
  try {
    const memberAnalytics = await Payment.aggregate([
      {
        $group: {
          _id: "$memberId",
          totalPaid: { $sum: "$amountPaid" },
          paymentCount: { $sum: 1 },
          firstPayment: { $min: "$paymentDate" },
          lastPayment: { $max: "$paymentDate" },
          plans: { $addToSet: "$plan" },
          averagePayment: { $avg: "$amountPaid" }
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
          memberName: "$member.name",
          memberEmail: "$member.email",
          memberSince: "$member.createdAt",
          totalPaid: 1,
          paymentCount: 1,
          firstPayment: 1,
          lastPayment: 1,
          plans: 1,
          averagePayment: 1,
          lifetimeDays: {
            $dateDiff: {
              startDate: "$firstPayment",
              endDate: "$$NOW",
              unit: "day"
            }
          },
          paymentFrequency: {
            $cond: [
              { $gt: [{ $dateDiff: { startDate: "$firstPayment", endDate: "$lastPayment", unit: "day" } }, 0] },
              { $divide: ["$paymentCount", { $dateDiff: { startDate: "$firstPayment", endDate: "$lastPayment", unit: "day" } }] },
              0
            ]
          }
        }
      },
      { $sort: { totalPaid: -1 } }
    ]);

    // Calculate summary statistics
    const summary = {
      totalMembers: memberAnalytics.length,
      totalRevenue: memberAnalytics.reduce((sum, m) => sum + m.totalPaid, 0),
      averageLifetimeValue: memberAnalytics.length > 0 
        ? memberAnalytics.reduce((sum, m) => sum + m.totalPaid, 0) / memberAnalytics.length 
        : 0,
      averagePaymentsPerMember: memberAnalytics.length > 0
        ? memberAnalytics.reduce((sum, m) => sum + m.paymentCount, 0) / memberAnalytics.length
        : 0
    };

    res.status(200).json({
      summary,
      members: memberAnalytics
    });
  } catch (error) {
    console.error("Error calculating member lifetime value:", error);
    res.status(500).json({ message: "Error calculating member lifetime value" });
  }
};
