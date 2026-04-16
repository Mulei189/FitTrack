import Payment from "../Models/payment.js";
import User from "../Models/user.js";
import { sanitizeInput } from "../Utils/sanitizeInput.js";
import PDFDocument from "pdfkit";
import { Parser as Json2CsvParser } from "json2csv";

// Get payment dashboard data with analytics
export const getPaymentDashboard = async (req, res) => {
    try {
        const { startDate, endDate, memberId, status } = req.query;
        
        // Build query filters
        const query = {};
        if (startDate || endDate) {
            query.createdAt = {};
            if (startDate) query.createdAt.$gte = new Date(startDate);
            if (endDate) query.createdAt.$lte = new Date(endDate);
        }
        if (memberId) query.memberId = memberId;
        if (status) query.status = status;
        
        // Get payments with member data
        const payments = await Payment.find(query)
            .populate("memberId", "name email")
            .sort({ createdAt: -1 });
        
        // Calculate analytics
        const totalRevenue = payments.reduce((sum, p) => sum + (p.amountPaid || 0), 0);
        const averagePayment = payments.length > 0 ? totalRevenue / payments.length : 0;
        const overdueAmount = payments
            .filter(p => p.status.toLowerCase() === 'pending')
            .reduce((sum, p) => sum + (p.balance || 0), 0);
        
        // Group by month for chart data
        const monthlyData = payments.reduce((months, payment) => {
            const month = new Date(payment.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
            if (!months[month]) {
                months[month] = { revenue: 0, count: 0 };
            }
            months[month].revenue += payment.amountPaid || 0;
            months[month].count += 1;
            return months;
        }, {});
        
        // Payment status distribution
        const statusDistribution = payments.reduce((dist, p) => {
            dist[p.status] = (dist[p.status] || 0) + 1;
            return dist;
        }, {});
        
        res.status(200).json({
            success: true,
            data: {
                summary: {
                    totalRevenue,
                    averagePayment,
                    totalPayments: payments.length,
                    overdueAmount
                },
                chartData: {
                    monthly: Object.entries(monthlyData).map(([month, data]) => ({
                        month,
                        revenue: data.revenue,
                        count: data.count
                    })),
                    statusDistribution: Object.entries(statusDistribution).map(([status, count]) => ({
                        status,
                        count
                    }))
                },
                payments
            }
        });
    } catch (error) {
        console.error("Error getting payment dashboard:", error);
        res.status(500).json({ success: false, message: "Error fetching payment dashboard" });
    }
};

// Generate comprehensive payment report
export const generatePaymentReport = async (req, res) => {
    try {
        const { startDate, endDate, memberId, format = 'pdf' } = req.query;
        
        // Build query
        const query = {};
        if (startDate || endDate) {
            query.createdAt = {};
            if (startDate) query.createdAt.$gte = new Date(startDate);
            if (endDate) query.createdAt.$lte = new Date(endDate);
        }
        if (memberId) query.memberId = memberId;
        
        // Get payments
        const payments = await Payment.find(query)
            .populate("memberId", "name email")
            .sort({ createdAt: -1 });
        
        if (format === 'csv') {
            return exportCSV(payments, res);
        } else {
            return exportPDF(payments, req.query, res);
        }
    } catch (error) {
        console.error("Error generating payment report:", error);
        res.status(500).json({ success: false, message: "Error generating payment report" });
    }
};

// Export payments as CSV
const exportCSV = async (payments, res) => {
    const rows = payments.map(payment => ({
        memberName: payment.memberId?.name || "Unknown",
        memberEmail: payment.memberId?.email || "",
        plan: payment.plan,
        amountPaid: payment.amountPaid,
        expectedAmount: payment.expectedAmount,
        balance: payment.balance,
        status: payment.status,
        startDate: payment.startDate?.toISOString().split("T")[0] || "",
        endDate: payment.endDate?.toISOString().split("T")[0] || "",
        paymentDate: payment.paymentDate?.toISOString().split("T")[0] || payment.createdAt?.toISOString().split("T")[0] || ""
    }));

    const parser = new Json2CsvParser();
    const csv = parser.parse(rows);

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename=payment-report-${new Date().toISOString().split('T')[0]}.csv`);
    res.status(200).send(csv);
};

// Export payments as PDF with enhanced formatting
const exportPDF = async (payments, query, res) => {
    const doc = new PDFDocument({ margin: 40, size: "A4" });
    
    // Header
    doc.fontSize(20).text("FitTrack Payment Report", { align: "center" });
    doc.moveDown();
    
    // Report metadata
    doc.fontSize(12).text(`Generated: ${new Date().toLocaleDateString()}`, { align: "right" });
    if (query.startDate || query.endDate) {
        doc.text(`Period: ${query.startDate || 'All'} to ${query.endDate || 'Present'}`, { align: "right" });
    }
    doc.moveDown();
    
    // Summary section
    const totalRevenue = payments.reduce((sum, p) => sum + (p.amountPaid || 0), 0);
    const totalPayments = payments.length;
    const averagePayment = totalPayments > 0 ? totalRevenue / totalPayments : 0;
    
    doc.fontSize(14).text("Summary", { underline: true });
    doc.fontSize(12);
    doc.text(`Total Revenue: Ksh ${totalRevenue.toLocaleString()}`);
    doc.text(`Total Payments: ${totalPayments}`);
    doc.text(`Average Payment: Ksh ${averagePayment.toFixed(2)}`);
    doc.moveDown();
    
    // Payments table
    doc.fontSize(14).text("Payment Details", { underline: true });
    doc.moveDown();
    doc.fontSize(10);
    
    payments.forEach((payment, index) => {
        doc.text(`${index + 1}. ${payment.memberId?.name || 'Unknown'} (${payment.memberId?.email || 'No email'})`);
        doc.text(`   Plan: ${payment.plan} | Status: ${payment.status}`);
        doc.text(`   Paid: Ksh ${payment.amountPaid || 0} | Expected: Ksh ${payment.expectedAmount || 0}`);
        doc.text(`   Balance: Ksh ${payment.balance || 0}`);
        doc.text(`   Date: ${new Date(payment.createdAt).toLocaleDateString()}`);
        doc.moveDown();
    });
    
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename=payment-report-${new Date().toISOString().split('T')[0]}.pdf`);
    doc.pipe(res);
    doc.end();
};

// Get member-specific payment analytics
export const getMemberPaymentAnalytics = async (req, res) => {
    try {
        const { memberId } = req.params;
        
        const payments = await Payment.find({ memberId })
            .populate("memberId", "name email")
            .sort({ createdAt: -1 });
        
        // Calculate member-specific metrics
        const totalPaid = payments.reduce((sum, p) => sum + (p.amountPaid || 0), 0);
        const totalExpected = payments.reduce((sum, p) => sum + (p.expectedAmount || 0), 0);
        const currentBalance = payments.length > 0 ? payments[payments.length - 1].balance : 0;
        
        // Payment timeline data
        const timeline = payments.map(p => ({
            date: new Date(p.createdAt).toLocaleDateString(),
            amount: p.amountPaid,
            status: p.status,
            runningBalance: p.balance
        }));
        
        res.status(200).json({
            success: true,
            data: {
                member: payments[0]?.memberId,
                summary: {
                    totalPaid,
                    totalExpected,
                    currentBalance,
                    paymentCount: payments.length
                },
                timeline
            }
        });
    } catch (error) {
        console.error("Error getting member analytics:", error);
        res.status(500).json({ success: false, message: "Error fetching member analytics" });
    }
};
