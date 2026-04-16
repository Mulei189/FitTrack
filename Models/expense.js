import mongoose from "mongoose";

const expenseSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true
    },
    amount: {
        type: Number,
        required: true
    },
    date: {
        type: Date,
        default: Date.now
    },
    category: {
        type: String,
        enum: ["Rent", "Equipment", "Salaries", "Utilities", "Misc"],
        default: "Misc"
    },
    notes: String
});

export default mongoose.model("Expense", expenseSchema);
