import Payment from "../Models/payment.js";

import Expense from "../Models/expense.js";



// Financial Metrics

export const getFinancialMetrics = async (req, res) => {

  try {

    // 1️⃣ Aggregate payments

    const totalRevenueResult = await Payment.aggregate([

      { $group: { _id: null, totalRevenue: { $sum: "$amountPaid" } } },

    ]);



    const totalExpectedResult = await Payment.aggregate([

      { $group: { _id: null, totalExpected: { $sum: "$expectedAmount" } } },

    ]);



    const totalPendingResult = await Payment.aggregate([

      { $match: { status: "Pending" } },

      { $group: { _id: null, totalPending: { $sum: "$balance" } } },

    ]);



    const totalRevenue = totalRevenueResult[0]?.totalRevenue || 0;

    const totalExpected = totalExpectedResult[0]?.totalExpected || 0;

    const totalPending = totalPendingResult[0]?.totalPending || 0;



    // 2️⃣ Aggregate expenses

    const totalExpensesResult = await Expense.aggregate([

      { $group: { _id: null, totalExpenses: { $sum: "$amount" } } },

    ]);

    const totalExpenses = totalExpensesResult[0]?.totalExpenses || 0;



    // 3️⃣ Calculate net profit

    const netProfit = totalRevenue - totalExpenses;



    // 4️⃣ Monthly Revenue and Expense Trends (for charts)

    const monthlyRevenue = await Payment.aggregate([

      {

        $group: {

          _id: { $month: "$paymentDate" },

          total: { $sum: "$amountPaid" },

        },

      },

      { $sort: { "_id": 1 } },

    ]);



    const monthlyExpenses = await Expense.aggregate([

      {

        $group: {

          _id: { $month: "$date" },

          total: { $sum: "$amount" },

        },

      },

      { $sort: { "_id": 1 } },

    ]);



    res.status(200).json({

      success: true,

      data: {

        totalRevenue,

        totalExpected,

        totalPending,

        totalExpenses,

        netProfit,

        monthlyRevenue,

        monthlyExpenses,

      },

    });

  } catch (error) {

    console.error("Error fetching financial metrics:", error);

    res.status(500).json({

      success: false,

      message: "Server error while fetching financial metrics",

      error: error.message,

    });

  }

};

