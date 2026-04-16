// models/Trainer.js
import mongoose from "mongoose";

const trainerSchema = new mongoose.Schema({
  name: {
        type: String,
        required: [true, 'Name required'],
        trim: true
    },
    email: {
        type: String,
        required: [true, 'Email required'],
        trim: true,
        unique: true
    },
    password: {
        type: String,
        required: [true, 'Password required']
    },
    role: {
        type: String,
        enum: ["admin", "trainer", "member"],
        default: "trainer"
    },
  assignedMembers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
});
export default mongoose.model('Trainer', trainerSchema);