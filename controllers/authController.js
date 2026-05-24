const Customer = require("../models/Customer");
const Account = require("../models/Account");
const nibss = require("../services/nibssService");

// POST /auth/register
exports.register = async (req, res) => {
  try {
    const { firstName, lastName, email, phone, password, dateOfBirth, address } = req.body;

    const exists = await Customer.findOne({ $or: [{ email }, { phone }] });
    if (exists) {
      return res.status(400).json({
        success: false,
        message: "A customer with this email or phone already exists.",
      });
    }

    const customer = await Customer.create({
      firstName, lastName, email, phone, password, dateOfBirth, address,
    });

    res.status(201).json({
      success: true,
      message: "Registration successful. Please verify your BVN or NIN to complete onboarding.",
      data: { id: customer._id, email: customer.email, isVerified: false, isOnboarded: false },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /auth/login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const customer = await Customer.findOne({ email }).select("+password");
    if (!customer) {
      return res.status(401).json({ success: false, message: "Invalid email or password." });
    }

    const match = await customer.matchPassword(password);
    if (!match) {
      return res.status(401).json({ success: false, message: "Invalid email or password." });
    }

    const token = customer.getSignedToken();

    res.status(200).json({
      success: true,
      token,
      data: {
        id: customer._id,
        name: `${customer.firstName} ${customer.lastName}`,
        email: customer.email,
        isVerified: customer.isVerified,
        isOnboarded: customer.isOnboarded,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /auth/me
exports.getMe = async (req, res) => {
  const customer = req.customer;
  res.status(200).json({
    success: true,
    data: {
      id: customer._id,
      name: `${customer.firstName} ${customer.lastName}`,
      email: customer.email,
      phone: customer.phone,
      isVerified: customer.isVerified,
      isOnboarded: customer.isOnboarded,
      verificationType: customer.verificationType,
    },
  });
};

// POST /onboarding/verify
// Verifies BVN or NIN via NibssByPhoenix, then marks customer as verified
exports.verifyIdentity = async (req, res) => {
  try {
    const { type, number } = req.body; // type: "BVN" | "NIN"
    const customer = req.customer;

    if (customer.isVerified) {
      return res.status(400).json({ success: false, message: "Customer is already verified." });
    }

    let nibssResult;
    try {
      if (type === "BVN") {
        nibssResult = await nibss.verifyBVN(number);
      } else {
        nibssResult = await nibss.verifyNIN(number);
      }
    } catch (nibssErr) {
      const msg = nibssErr.response?.data?.message || "Verification failed with NIBSS.";
      return res.status(400).json({ success: false, message: msg });
    }

    // Mark as verified
    customer.isVerified = true;
    customer.isOnboarded = true;
    customer.verificationType = type;
    customer.verificationNumber = number;
    customer.verificationData = nibssResult;
    await customer.save();

    res.status(200).json({
      success: true,
      message: `${type} verification successful. Onboarding complete.`,
      data: nibssResult,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
