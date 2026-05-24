const Transaction = require("../models/Transaction");
const Account = require("../models/Account");

// GET /transactions — own transaction history only
exports.getMyTransactions = async (req, res) => {
  try {
    const customer = req.customer;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    const { type, status, category } = req.query;

    // Build filter — ALWAYS scoped to this customer
    const filter = { customer: customer._id };
    if (type) filter.type = type.toUpperCase();
    if (status) filter.status = status.toUpperCase();
    if (category) filter.category = category.toUpperCase();

    const total = await Transaction.countDocuments(filter);
    const transactions = await Transaction.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select("-nibssResponse -__v");

    res.status(200).json({
      success: true,
      count: transactions.length,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      data: transactions,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
