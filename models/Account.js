const mongoose = require("mongoose");

// Generate a 10-digit NUBAN-style account number
function generateAccountNumber() {
  const prefix = process.env.BANK_CODE || "000";
  const random = Math.floor(Math.random() * 9999999)
    .toString()
    .padStart(7, "0");
  return `${prefix}${random}`;
}

const accountSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
      unique: true, // one account per customer
    },
    accountNumber: {
      type: String,
      unique: true,
      default: generateAccountNumber,
    },
    accountName: { type: String, required: true },
    balance: { type: Number, default: 15000 }, // pre-funded with ₦15,000
    currency: { type: String, default: "NGN" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Account", accountSchema);
