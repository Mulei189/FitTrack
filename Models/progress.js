import mongoose from "mongoose";

const progressSchema = new mongoose.Schema({
    memberId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: [true, "Member ID is required"]
    },
    workoutPlanId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Workout",
        required: false  // Make optional for manual progress entries
    },
    entryType: {
        type: String,
        enum: ["baseline", "progress", "milestone"],
        default: "progress"
    },
    status: { 
        type: String, 
        enum: ["pending", "completed"], 
        default: "completed" 
    },
    date: {
        type: Date,
        default: Date.now
    },
    notes: {
        type: String,
        trim: true
    },
    // Physical measurements for progress tracking
    weight: {
        type: Number,
        min: 0,
        validate: {
            validator: Number.isFinite,
            message: "Weight must be a valid number"
        }
    },
    height: {
        type: Number,
        min: 0,
        default: null
    },
    bmi: {
        type: Number,
        min: 0,
        default: null
    },
    bodyFat: {
        type: Number,
        min: 0,
        max: 100,
        default: null
    },
    muscleMass: {
        type: Number,
        min: 0,
        default: null
    },
    measurements: {
        chest: { type: Number, min: 0, default: null },
        waist: { type: Number, min: 0, default: null },
        arms: { type: Number, min: 0, default: null },
        thighs: { type: Number, min: 0, default: null }
    },
    photos: [{
        url: String,
        caption: String,
        date: { type: Date, default: Date.now }
    }],
    // Workout metrics
    workoutCompleted: {
        type: Boolean,
        default: false
    },
    duration: {
        type: Number,
        min: 0,
        default: 0
    },
    difficulty: {
        type: String,
        enum: ["easy", "moderate", "hard"],
        default: "moderate"
    },
}, { timestamps: true });

// Static methods for progress queries
progressSchema.statics.getBaseline = function(memberId) {
    return this.findOne({ memberId, entryType: 'baseline' }).sort({ date: 1 });
};

progressSchema.statics.getProgressHistory = function(memberId, limit = 50) {
    return this.find({ memberId })
        .sort({ date: 1 })
        .limit(limit);
};

progressSchema.statics.getProgressWithBaseline = function(memberId) {
    return this.find({ memberId })
        .sort({ date: 1 })
        .then(entries => {
            const baseline = entries.find(e => e.entryType === 'baseline');
            const progressEntries = entries.filter(e => e.entryType !== 'baseline');
            return { baseline, progressEntries };
        });
};

export default mongoose.model("Progress", progressSchema);
