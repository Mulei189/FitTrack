import mongoose from "mongoose";

const exerciseSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, "Exercise name is required"]
    },
    sets: {
        type: Number,
        required: [true, "Number of sets is required"],
        min: 1
    },
    reps: {
        type: Number,
        required: [true, "Number of reps is required"],
        min: 1
    }
});

const workoutSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, "Workout name is required"]
    },
    description: {
        type: String,
        default: ""
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    assignedTo: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    }],
    exercises: {
        type: [exerciseSchema],
        validate: {
            validator: (arr) => arr.length > 0,
            message: "At least one exercise is required"
        }
    },
    date: {
        type: Date,
        required: true
    },
    // New fields for completion tracking
    status: {
        type: String,
        enum: ["scheduled", "completed", "cancelled", "missed"],
        default: "scheduled"
    },
    completedBy: [{
        member: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        },
        completedAt: {
            type: Date
        },
        duration: {
            type: Number,
            min: 0
        },
        difficulty: {
            type: String,
            enum: ["easy", "moderate", "hard"],
            default: "moderate"
        },
        notes: {
            type: String,
            trim: true
        },
        trainerNotes: {
            type: String,
            trim: true
        }
    }],
    attendanceMarked: {
        type: Boolean,
        default: false
    },
    completionRate: {
        type: Number,
        default: 0,
        min: 0,
        max: 100
    }
}, { timestamps: true });

// TTL index removed - keep workouts for completion tracking and analytics
// workoutSchema.index({ date: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model("Workout", workoutSchema);
