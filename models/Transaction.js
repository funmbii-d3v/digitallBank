const mongoose = require("mongoose");
const { v4: uuidv4 } = require("uuid");

const transactionSchema = new mongoose.Schema(
  {
    reference: {
      type: String,
      unique: true,
      default: () => `TXN-${uuidv4().replace(/-/g, "").toUpperCase().slice(0, 16)}`,
    },
    type: {
      type: String,
      enum: ["CREDIT", "DEBIT"],
      required: true,
    },
    category: {
      type: String,
      enum: ["INTRA_TRANSFER", "INTER_TRANSFER", "INITIAL_DEPOSIT"],
      required: true,
    },
    // The account this transaction belongs to (for privacy filtering)
    account: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Account",
      required: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },
    amount: { type: Number, required: true },
    balanceBefore: { type: Number, required: true },
    balanceAfter: { type: Number, required: true },
    currency: { type: String, default: "NGN" },

    // Counterparty details
    counterpartyName: { type: String },
    counterpartyAccount: { type: String },
    counterpartyBank: { type: String },
    counterpartyBankCode: { type: String },

    description: { type: String },
    status: {
      type: String,
      enum: ["PENDING", "SUCCESS", "FAILED"],
      default: "PENDING",
    },
    nibssReference: { type: String, default: null }, // reference from NIBSS
    nibssResponse: { type: Object, default: null },  // raw NIBSS response
  },
  { timestamps: true }
);

module.exports = mongoose.model("Transaction", transactionSchema);
