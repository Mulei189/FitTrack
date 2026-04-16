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

const completedWorkoutSchema = new mongoose.Schema({
    // Original workout details
    originalWorkoutId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Workout",
        required: true
    },
    name: {
        type: String,
        required: [true, "Workout name is required"]
    },
    description: {
        type: String,
        trim: true
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    exercises: {
        type: [exerciseSchema],
        validate: {
            validator: (arr) => arr.length > 0,
            message: "At least one exercise is required"
        }
    },
    
    // Completion details
    memberId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    completedAt: {
        type: Date,
        default: Date.now,
        required: true
    },
    scheduledDate: {
        type: Date,
        required: true
    },
    duration: {
        type: Number,
        required: [true, "Duration is required"],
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
    },
    
    // Completion metadata
    completionStatus: {
        type: String,
        enum: ["completed", "partially_completed", "missed"],
        default: "completed"
    },
    markedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    markedAt: {
        type: Date,
        default: Date.now
    }
}, { 
    timestamps: true,
    // Add index for efficient queries
    index: { memberId: 1, completedAt: -1 },
    index: { createdBy: 1, completedAt: -1 }
});

export default mongoose.model("CompletedWorkout", completedWorkoutSchema);
