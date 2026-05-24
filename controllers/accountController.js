const Account = require("../models/Account");
const Transaction = require("../models/Transaction");

// POST /accounts — create account (one per customer)
exports.createAccount = async (req, res) => {
  try {
    const customer = req.customer;

    // Enforce one account per customer
    const existing = await Account.findOne({ customer: customer._id });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: "You already have a bank account. Only one account is allowed per customer.",
      });
    }

    const account = await Account.create({
      customer: customer._id,
      accountName: `${customer.firstName} ${customer.lastName}`,
    });

    // Record the initial ₦15,000 deposit as a transaction
    await Transaction.create({
      type: "CREDIT",
      category: "INITIAL_DEPOSIT",
      account: account._id,
      customer: customer._id,
      amount: 15000,
      balanceBefore: 0,
      balanceAfter: 15000,
      description: "Initial account funding",
      status: "SUCCESS",
    });

    res.status(201).json({
      success: true,
      message: "Account created and funded with ₦15,000.",
      data: {
        accountNumber: account.accountNumber,
        accountName: account.accountName,
        balance: account.balance,
        currency: account.currency,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /accounts/me — get own account details
exports.getMyAccount = async (req, res) => {
  try {
    const account = await Account.findOne({ customer: req.customer._id });
    if (!account) {
      return res.status(404).json({ success: false, message: "No account found. Please create one." });
    }

    res.status(200).json({
      success: true,
      data: {
        accountNumber: account.accountNumber,
        accountName: account.accountName,
        balance: account.balance,
        currency: account.currency,
        isActive: account.isActive,
        createdAt: account.createdAt,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /accounts/balance — account balance check
exports.getBalance = async (req, res) => {
  try {
    const account = await Account.findOne({ customer: req.customer._id });
    if (!account) {
      return res.status(404).json({ success: false, message: "No account found." });
    }

    res.status(200).json({
      success: true,
      data: {
        accountNumber: account.accountNumber,
        accountName: account.accountName,
        balance: account.balance,
        currency: account.currency,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
