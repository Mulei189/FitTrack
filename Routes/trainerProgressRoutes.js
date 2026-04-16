import express from "express";
import {
    getTrainerProgressOverview,
    getMemberProgressDetails,
    getProgressAnalytics,
    createBaselineEntry,
    updateBaselineEntry,
    getBaselineComparison,
    getMemberOwnProgress
} from "../Controllers/trainerProgressController.js";
import { authMiddleware } from "../Middlewares/auth.js";
import { roleMiddleware } from "../Middlewares/role.js";
import Progress from "../Models/progress.js";

const router = express.Router();

// Apply authentication middleware to all routes
router.use(authMiddleware);

// Get progress overview for all assigned members
router.get("/overview", getTrainerProgressOverview);

// Get detailed progress for a specific member
router.get("/member/:memberId", getMemberProgressDetails);

// Get progress analytics and insights
router.get("/analytics", getProgressAnalytics);

// Create baseline entry for a member
router.post("/baseline/:memberId", createBaselineEntry);

// Update baseline entry for a member
router.put("/baseline/:memberId", updateBaselineEntry);

// Get baseline comparison for a member
router.get("/baseline/:memberId/comparison", getBaselineComparison);

// Get member's own progress data (for members only)
router.get("/progress", roleMiddleware(['member']), getMemberOwnProgress);

// Get member's own progress data by ID (fallback for frontend compatibility)
router.get("/progress/:memberId", roleMiddleware(['member']), (req, res) => {
    // For members, the memberId in URL should match their own ID
    if (req.params.memberId !== req.user.id.toString()) {
        return res.status(403).json({ 
            success: false, 
            message: "Access denied - you can only view your own progress" 
        });
    }
    // Call the same controller function
    return getMemberOwnProgress(req, res);
});

// Create progress entry for a member
router.post("/progress/:memberId", async (req, res) => {
    try {
        const { weight, height, bodyFat, muscleMass, chest, waist, arms, thighs, notes, date, entryType = 'progress' } = req.body;
        const { memberId } = req.params;
        
        // Validate required fields
        if (!memberId || !weight || !height) {
            return res.status(400).json({ 
                success: false, 
                message: 'Member ID, weight, and height are required' 
            });
        }
        
        // Create new progress entry
        // Calculate BMI automatically
        const weightInKg = parseFloat(weight);
        const heightInCm = parseFloat(height);
        const heightInM = heightInCm / 100;
        const calculatedBMI = weightInKg / (heightInM * heightInM);

        const newProgressEntry = new Progress({
            memberId,
            weight: weightInKg,
            height: heightInCm,
            bmi: calculatedBMI.toFixed(1), // Store BMI with 1 decimal place
            bodyFat: bodyFat ? parseFloat(bodyFat) : undefined,
            muscleMass: muscleMass ? parseFloat(muscleMass) : undefined,
            measurements: {
                chest: chest ? parseFloat(chest) : undefined,
                waist: waist ? parseFloat(waist) : undefined,
                arms: arms ? parseFloat(arms) : undefined,
                thighs: thighs ? parseFloat(thighs) : undefined
            },
            notes,
            date: date || new Date(),
            entryType: entryType || 'progress'
        });
        
        const savedEntry = await newProgressEntry.save();
        
        res.status(201).json({
            success: true,
            message: 'Progress entry saved successfully',
            data: savedEntry
        });
        
    } catch (error) {
        console.error('Error creating progress entry:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to save progress entry',
            error: error.message
        });
    }
});

export default router;
