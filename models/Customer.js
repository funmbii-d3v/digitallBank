const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const customerSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: [true, "First name is required"], trim: true },
    lastName: { type: String, required: [true, "Last name is required"], trim: true },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Please enter a valid email"],
    },
    phone: { type: String, required: [true, "Phone number is required"], unique: true },
    password: { type: String, required: [true, "Password is required"], minlength: 6, select: false },
    dateOfBirth: { type: Date, required: [true, "Date of birth is required"] },
    address: { type: String, required: [true, "Address is required"] },

    // Verification
    verificationType: { type: String, enum: ["BVN", "NIN"], default: null },
    verificationNumber: { type: String, default: null },
    isVerified: { type: Boolean, default: false },
    verificationData: { type: Object, default: null }, // raw NIBSS response

    // Onboarding status
    isOnboarded: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Hash password before save
customerSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

customerSchema.methods.matchPassword = async function (entered) {
  return await bcrypt.compare(entered, this.password);
};

customerSchema.methods.getSignedToken = function () {
  return jwt.sign({ id: this._id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE,
  });
};

module.exports = mongoose.model("Customer", customerSchema);
