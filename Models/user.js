// models/User.js
import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name required'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Email required'],
    trim: true,
    unique: true,
    match: [/^\S+@\S+\.\S+$/, 'Invalid email format']
  },
  password: {
    type: String,
    required: [true, 'Password required']
  },
  role: {
    type: String,
    enum: ["admin", "trainer", "member"],
    default: "member"
  },

  // For members: assigned trainer
  assignedTrainer: {
    trainer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User", // references another user with role: 'trainer'
      default: null
    },
    status: {
      type: String,
      enum: ['assigned', 'unassigned'],
      default: 'unassigned'
    }
  },
  
  // Track workout progress
  workouts: {
    completed: { type: Number, default: 0 },
    total: { type: Number, default: 0 } 
  },

  // Track attendance progress
  attendance: {
    present: { type: Number, default: 0 },
    totalDays: { type: Number, default: 0 }
  },

  // For trainers: list of assigned members
  assignedMembers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User' // references users with role: 'member'
  }],

  // For members: membership info
  membership: {
    plan: {
      type: String,
      enum: ['daily', 'monthly', 'quarterly'],
      default: 'daily'
    },
    startDate: {
      type: Date,
      default: Date.now
    },
    endDate: Date,
    price: {
      type: Number,
      default: 0
    },
    paymentStatus: {
      type: String,
      enum: ['paid', 'unpaid', 'pending', 'overpaid'],
      default: 'pending'
    },
    status: {
      type: String,
      enum: ['active', 'expired', 'inactive'],
      default: 'active'
    }
  },
  membershipHistory: [{
    plan: String,
    startDate: Date,
    endDate: Date,
    price: Number,
    paymentStatus: String,
    renewedOn: { type: Date, default: Date.now }
  }],

  // Soft delete fields
  isDeleted: {
    type: Boolean,
    default: false
  },
  deletedAt: {
    type: Date,
    default: null
  },
  deletedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null
  }


}, { timestamps: true });

export default mongoose.model("User", userSchema);
