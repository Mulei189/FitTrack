import User from "../Models/user.js";
import Payment from "../Models/payment.js";

// Get user's current membership status
export const getUserMembershipStatus = async (req, res) => {
    try {
        const { userId } = req.params;
        
        // Find user with membership data
        const user = await User.findById(userId).select('name email membership');
        
        if (!user) {
            return res.status(404).json({ 
                success: false, 
                message: "User not found" 
            });
        }

        // Calculate end date if it doesn't exist but start date exists
        if (user.membership?.startDate && !user.membership?.endDate) {
            const start = new Date(user.membership.startDate);
            let calculatedEndDate;
            
            switch (user.membership.plan) {
                case 'daily':
                    calculatedEndDate = new Date(start.getTime() + 24 * 60 * 60 * 1000); // +1 day
                    break;
                case 'monthly':
                    calculatedEndDate = new Date(start.getFullYear(), start.getMonth() + 1, start.getDate()); // +1 month
                    break;
                case '3months':
                case 'quarterly':
                    calculatedEndDate = new Date(start.getFullYear(), start.getMonth() + 3, start.getDate()); // +3 months
                    break;
                default:
                    calculatedEndDate = new Date(start.getTime() + 24 * 60 * 60 * 1000); // Default to +1 day
            }
            
            // Update user with calculated end date
            user.membership.endDate = calculatedEndDate;
            await user.save();
        }

        // Get latest payment for this user to calculate current balance
        const latestPayment = await Payment.findOne({ memberId: userId })
            .sort({ createdAt: -1 });

        // Calculate current balance from latest payment
        let currentBalance = 0;
        if (latestPayment) {
            currentBalance = latestPayment.balance || 0;
        }

        // Prepare membership status data
        const membershipStatus = {
            user: {
                _id: user._id,
                name: user.name,
                email: user.email
            },
            membership: {
                plan: user.membership?.plan || 'N/A',
                status: user.membership?.status || 'unknown',
                startDate: user.membership?.startDate || null,
                endDate: user.membership?.endDate || null,
                balance: currentBalance,
                paymentStatus: user.membership?.paymentStatus || 'unknown'
            },
            latestPayment: latestPayment ? {
                amountPaid: latestPayment.amountPaid,
                expectedAmount: latestPayment.expectedAmount,
                status: latestPayment.status,
                paymentDate: latestPayment.paymentDate || latestPayment.createdAt
            } : null
        };

        res.status(200).json({
            success: true,
            data: membershipStatus
        });

    } catch (error) {
        console.error("Error fetching membership status:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error fetching membership status" 
        });
    }
};

// Get all users with their membership status (for admin view)
export const getAllMembershipStatuses = async (req, res) => {
    try {
        const { status, plan } = req.query;
        
        // Build query
        const query = {};
        if (status) query['membership.status'] = status;
        if (plan) query['membership.plan'] = plan;

        // Get all users with their latest payments
        const users = await User.find(query)
            .select('name email membership')
            .sort({ createdAt: -1 });

        // Get latest payment for each user
        const membershipStatuses = await Promise.all(
            users.map(async (user) => {
                const latestPayment = await Payment.findOne({ memberId: user._id })
                    .sort({ createdAt: -1 });

                return {
                    user: {
                        _id: user._id,
                        name: user.name,
                        email: user.email
                    },
                    membership: {
                        plan: user.membership?.plan || 'N/A',
                        status: user.membership?.status || 'unknown',
                        startDate: user.membership?.startDate || null,
                        endDate: user.membership?.endDate || null,
                        balance: latestPayment?.balance || 0,
                        paymentStatus: user.membership?.paymentStatus || 'unknown'
                    },
                    latestPayment: latestPayment ? {
                        amountPaid: latestPayment.amountPaid,
                        expectedAmount: latestPayment.expectedAmount,
                        status: latestPayment.status,
                        paymentDate: latestPayment.paymentDate || latestPayment.createdAt
                    } : null
                };
            })
        );

        res.status(200).json({
            success: true,
            data: membershipStatuses
        });

    } catch (error) {
        console.error("Error fetching all membership statuses:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error fetching membership statuses" 
        });
    }
};

// Update membership status
export const updateMembershipStatus = async (req, res) => {
    try {
        const { userId } = req.params;
        const { plan, status, startDate, endDate } = req.body;

        const user = await User.findById(userId);
        
        if (!user) {
            return res.status(404).json({ 
                success: false, 
                message: "User not found" 
            });
        }

        // Update membership information
        if (plan) user.membership.plan = plan;
        if (status) user.membership.status = status;
        if (startDate) user.membership.startDate = startDate;
        if (endDate) user.membership.endDate = endDate;

        await user.save();

        res.status(200).json({
            success: true,
            message: "Membership status updated successfully",
            data: {
                membership: user.membership
            }
        });

    } catch (error) {
        console.error("Error updating membership status:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error updating membership status" 
        });
    }
};
