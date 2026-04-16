import Payment from "../Models/payment.js";

import { sanitizeInput } from "../Utils/sanitizeInput.js";

import User from "../Models/user.js";

import { sendEmail } from "../Utils/email.js";

import PDFDocument from "pdfkit";

import { Parser as Json2CsvParser } from "json2csv";

// Helper function to get outstanding balance for a member
export const getOutstandingBalance = async (memberId) => {
  // Find the most recent initial payment (regardless of balance)
  const initialPayment = await Payment.findOne({
    memberId,
    paymentType: "initial"
  }).sort({ createdAt: -1 });
  
  if (!initialPayment) {
    return 0;
  }
  
  // Return the current balance from the initial payment record
  return initialPayment.balance || 0;
};

// Controller function for getting outstanding balance
export const getOutstandingBalanceController = async (req, res) => {
  try {
    const { memberId } = req.params;
    
    if (!memberId) {
      return res.status(400).json({ message: "Member ID is required" });
    }

    const balance = await getOutstandingBalance(memberId);
    res.status(200).json({ balance });
  } catch (error) {
    console.error("Error fetching outstanding balance:", error);
    res.status(500).json({ message: "Error fetching outstanding balance" });
  }
};

// ✅ Helper to Map payments for export

const mapPaymentsForExport = (payments) =>
  payments.map((payment) => ({
    memberName: payment.memberId?.name ?? "Unknown",
    memberEmail: payment.memberId?.email ?? "",
    plan: payment.plan,
    amountPaid: payment.amountPaid,
    expectedAmount: payment.expectedAmount,
    balance: payment.paymentType === "initial" ? payment.balance : 0,
    status: payment.status,
    startDate: payment.startDate?.toISOString().split("T")[0] ?? "",
    endDate: payment.endDate?.toISOString().split("T")[0] ?? "",
    paymentDate:
      payment.paymentDate?.toISOString().split("T")[0] ??
      payment.createdAt?.toISOString().split("T")[0] ??
      "",
    paymentType: payment.paymentType,
  }));

// Add payment

export const addPayment = async (req, res) => {
  try {
    const sanitizeBody = sanitizeInput(req.body);

    const { memberId, plan, amountPaid, startDate, endDate, paymentType = "initial" } = sanitizeBody;



    // Validate required fields

    if (!memberId || !amountPaid || !paymentType) {
      return res.status(400).json({ message: "Missing required payment fields" });
    }

    // Additional validation based on payment type
    if (paymentType === "initial" && !plan) {
      console.log("Plan is required for initial payments");
      return res.status(400).json({ message: "Plan is required for initial payments" });
    }



    // Find the member
    console.log("Looking for member with ID:", memberId);
    const member = await User.findById(memberId);
    console.log("Found member:", member ? { id: member._id, name: member.name, email: member.email } : "Not found");

    if (!member) {
      return res.status(404).json({ message: "Member not found" });
    }



    let payment, balance, status;
    
    if (paymentType === "initial") {
      // Plan rates
      const planRates = {
        daily: 300,
        monthly: 6000,
        "3months": 16000,
        quarterly: 16000,
      };

      const expectedAmount = planRates[plan];
      if (!expectedAmount) {
        return res.status(400).json({ message: "Invalid plan type" });
      }

      // Initial payment logic
      balance = expectedAmount - amountPaid;
      status = balance === 0 ? "Paid" : balance < 0 ? "Overpaid" : "Pending";

      payment = await Payment.create({
        memberId,
        plan,
        amountPaid,
        expectedAmount,
        balance,
        status,
        startDate,
        endDate,
        paymentType: "initial",
        totalPaid: amountPaid
      });

    } else if (paymentType === "balance") {
      // Balance payment logic - find existing initial payment with balance

      const initialPayment = await Payment.findOne({
        memberId,
        paymentType: "initial",
        balance: { $gt: 0 }
      }).sort({ createdAt: -1 });



      if (!initialPayment) {
        return res.status(400).json({ message: "No outstanding balance found for this member" });
      }



      // Update totals

      const newTotalPaid = initialPayment.totalPaid + amountPaid;

      const newBalance = initialPayment.expectedAmount - newTotalPaid;

      const newStatus = newBalance === 0 ? "Paid" : newBalance < 0 ? "Overpaid" : "Pending";

      // Store the outstanding balance amount for receipt
      const outstandingBalance = initialPayment.balance;



      // Create balance payment record

      payment = await Payment.create({
        memberId,
        plan: initialPayment.plan,
        amountPaid,
        expectedAmount: outstandingBalance, // Store outstanding balance as expected amount
        balance: 0, // Balance payments should not display balance
        status: newStatus,
        startDate: initialPayment.startDate,
        endDate: initialPayment.endDate,
        paymentType: "balance",
        parentPaymentId: initialPayment._id,
        totalPaid: newTotalPaid
      });



      // Update the initial payment record

      await Payment.findByIdAndUpdate(initialPayment._id, {
        totalPaid: newTotalPaid,
        balance: newBalance,
        status: newStatus
      });



      balance = newBalance;

      status = newStatus;



    } else {
      return res.status(400).json({ message: "Invalid payment type" });
    }



    // Update user's membership payment info
    member.membership.paymentStatus = status.toLowerCase();
    member.membership.status = balance <= 0 ? "active" : "inactive";
    
    // For balance payments, use the plan from the initial payment
    const planForMembership = paymentType === "initial" ? plan : payment.plan;
    member.membership.plan = planForMembership;
    member.membership.startDate = startDate || payment.startDate;
    member.membership.endDate = endDate || payment.endDate;
    await member.save();

    // Create a receipt
    const receiptHTML = `
      <h2>Payment Receipt</h2>
      <p><strong>Name:</strong> ${member.name}</p>
      <p><strong>Email:</strong> ${member.email}</p>
      <p><strong>Plan:</strong> ${payment.plan}</p>
      <p><strong>Payment Type:</strong> ${paymentType.charAt(0).toUpperCase() + paymentType.slice(1)}</p>
      <p><strong>Expected Amount:</strong> Ksh ${paymentType === "balance" ? amountPaid : payment.expectedAmount}</p>
      <p><strong>Amount Paid:</strong> Ksh ${amountPaid}</p>
      <p><strong>Total Paid to Date:</strong> Ksh ${payment.totalPaid}</p>
      <p><strong>Status:</strong> ${status}</p>
      <p><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
      <p><strong>Balance:</strong> Ksh ${balance > 0 ? balance : 0}</p>
      <hr>
      <p>Thank you for your payment!</p>
    `;

    // Send receipt email
    console.log("Sending email to:", member.email);
    console.log("Receipt content for:", member.name);
    await sendEmail(member.email, "FitTrack Payment Receipt", receiptHTML);
    console.log("Email sent successfully to:", member.email);

    res.status(201).json({
      message: `${paymentType.charAt(0).toUpperCase() + paymentType.slice(1)} payment added successfully and receipt sent`,
      payment: formatPaymentResponse(payment),
      membership: member.membership,
    });
  } catch (error) {
    console.error("Error adding payment:", error.message);
    res.status(500).json({ message: "Error adding payment" });
  }
};

// Helper function to format payment response
const formatPaymentResponse = (payment) => {
  const paymentObj = payment.toObject();
  if (paymentObj.paymentType === "balance") {
    paymentObj.balance = 0; // Hide balance for balance payments
  }
  return paymentObj;
};

// Get all payments

export const getPayments = async (req, res) => {

    try {

        const payments = await Payment.find().populate("memberId", "name email");

        const formattedPayments = payments.map(formatPaymentResponse);

        res.status(200).json(formattedPayments);

    } catch (error) {

        res.status(500).json({ message: "Error fetching payments" });

    }

};



// Get member payments

export const getMemberPayments = async (req, res) => {

  try {

    const { memberId } = req.params;

    // Authorization check: Allow users to access their own payments or admins to access any
    const requestingUserId = req.user?.id;
    const requestingUserRole = req.user?.role;

    if (requestingUserRole !== 'admin' && requestingUserId !== memberId) {
      return res.status(403).json({ message: "Access denied: You can only view your own payment history" });
    }

    const payments = await Payment.find({ memberId }).sort({ createdAt: -1 });

    const formattedPayments = payments.map(formatPaymentResponse);

    res.status(200).json(formattedPayments);

  } catch (error) {

    console.error("Fetch payments error:", error);

    res.status(500).json({ message: "Error fetching payments" });

  }

};



// ✅ Export payments to CSV

export const exportPaymentsCSV = async (req, res) => {

  try {

    const payments = await Payment.find().populate("memberId", "name email");

    const rows = mapPaymentsForExport(payments);

    const parser = new Json2CsvParser();

    const csv = parser.parse(rows);



    res.setHeader("Content-Type", "text/csv");

    res.setHeader("Content-Disposition", "attachment; filename=payments.csv");

    res.status(200).send(csv);

  } catch (error) {

    console.error("Export CSV error:", error);

    res.status(500).json({ message: "Error exporting payments as CSV" });

  }

};



// ✅ Export payments to PDF

export const exportPaymentsPDF = async (req, res) => {

  try {

    const payments = await Payment.find().populate("memberId", "name email");

    const rows = mapPaymentsForExport(payments);



    res.setHeader("Content-Type", "application/pdf");

    res.setHeader("Content-Disposition", "attachment; filename=payments.pdf");



    const doc = new PDFDocument({ margin: 40, size: "A4" });

    doc.pipe(res);



    doc.fontSize(18).text("FitTrack Payments Report", { align: "center" });

    doc.moveDown();



    doc.fontSize(12);

    rows.forEach((row, index) => {

      doc.text(`${index + 1}. ${row.memberName} (${row.memberEmail})`);

      doc.text(

        `Plan: ${row.plan} | Paid: ${row.amountPaid} | Expected: ${row.expectedAmount}`

      );

      doc.text(`Balance: ${row.balance} | Status: ${row.status}`);

      doc.text(

        `Start: ${row.startDate} | End: ${row.endDate} | Payment Date: ${row.paymentDate}`

      );

      doc.moveDown();

    });



    doc.end();

  } catch (error) {

    console.error("Export PDF error:", error);

    res.status(500).json({ message: "Error exporting payments as PDF" });

  }

};