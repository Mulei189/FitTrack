import User from "../Models/user.js";
import mongoose from "mongoose";

// 1. New Memberships (within last 5 days)
export const getNewMemberships = async (req, res) => {
    try {
        const today = new Date();
        const fiveDaysAgo = new Date();
        fiveDaysAgo.setDate(today.getDate() - 5);
        
        const memberships = await User.find({
            role: "member",
            "membership.startDate": { $gte: fiveDaysAgo, $lte: today }
        }).select("name email membership.startDate membership.plan");
        
        res.json({ 
            count: memberships.length, 
            memberships,
            dateRange: {
                from: fiveDaysAgo,
                to: today
            }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// 2. Memberships Expiring Soon (within next 10 days)
export const getExpiringMemberships = async (req, res) => {
    try {
        const today = new Date();
        const tenDaysFromNow = new Date();
        tenDaysFromNow.setDate(today.getDate() + 10);
        
        const expiring = await User.find({
            role: "member",
            "membership.endDate": { $gte: today, $lte: tenDaysFromNow },
            "membership.status": "active"
        }).select("name email membership.endDate membership.plan");
        
        // Calculate days remaining for each member
        const expiringWithDaysLeft = expiring.map(member => {
            const daysLeft = Math.ceil((member.membership.endDate - today) / (1000 * 60 * 60 * 24));
            return {
                ...member.toObject(),
                daysLeft,
                urgencyLevel: daysLeft <= 3 ? 'critical' : daysLeft <= 7 ? 'warning' : 'normal'
            };
        });
        
        res.json({ 
            count: expiring.length, 
            expiring: expiringWithDaysLeft,
            dateRange: {
                from: today,
                to: tenDaysFromNow
            }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// 3. Membership Type Statistics
export const getMembershipTypeStats = async (req, res) => {
    try {
        const stats = await User.aggregate([
            { $match: { role: "member" } },
            { $group: { _id: "$membership.plan", count: { $sum: 1 } } }
        ]);
        res.json(stats);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
