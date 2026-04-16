import mongoose from "mongoose";



const paymentSchema = new mongoose.Schema(

  {

    memberId: {

      type: mongoose.Schema.Types.ObjectId,

      ref: "User",

      required: [true, "Member ID is required"],

    },

    plan: {

      type: String,

      enum: ["daily", "monthly", "3months", "quarterly", "6 months", "annualy"],

      required: [true, "Payment plan type is required"],

    },

    amountPaid: {

      type: Number,

      required: [true, "Payment amount is required"],

    },

    expectedAmount: {

      type: Number,

      required: true,

    },

    balance: {

      type: Number,

      default: 0,

    },

    status: {

      type: String,

      enum: ["Pending", "Paid", "Overpaid", "Partial"],
      default: "Pending",

    },

    startDate: {

      type: Date,

      default: Date.now,

    },

    endDate: {

      type: Date,

      default: function () {

        return new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

      },

    },

    paymentDate: {

      type: Date,

      default: Date.now,

    },

    paymentType: {
      type: String,
      enum: ["initial", "balance"],
      required: true,
      default: "initial"
    },

    parentPaymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment",
      default: null
    },

    totalPaid: {
      type: Number,
      default: 0
    }

  },

  { timestamps: true }

);



export default mongoose.model("Payment", paymentSchema);

