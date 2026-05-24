const Account = require("../models/Account");
const Transaction = require("../models/Transaction");
const nibss = require("../services/nibssService");

// POST /banking/enquiry — name enquiry
exports.nameEnquiry = async (req, res) => {
  try {
    const { accountNumber, bankCode } = req.body;

    if (!accountNumber) {
      return res.status(400).json({ success: false, message: "accountNumber is required." });
    }

    const myBankCode = process.env.BANK_CODE || "000";

    // If it's an intra-bank enquiry, resolve locally
    if (!bankCode || bankCode === myBankCode) {
      const account = await Account.findOne({ accountNumber }).populate("customer", "firstName lastName");
      if (!account) {
        return res.status(404).json({ success: false, message: "Account not found in our bank." });
      }
      return res.status(200).json({
        success: true,
        data: {
          accountNumber: account.accountNumber,
          accountName: account.accountName,
          bankCode: myBankCode,
          bankName: process.env.BANK_NAME,
        },
      });
    }

    // Inter-bank name enquiry via NIBSS
    let nibssResult;
    try {
      nibssResult = await nibss.nameEnquiry({ accountNumber, bankCode });
    } catch (nibssErr) {
      const msg = nibssErr.response?.data?.message || "Name enquiry failed.";
      return res.status(400).json({ success: false, message: msg });
    }

    res.status(200).json({ success: true, data: nibssResult });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /banking/transfer/intra — intra-bank transfer
exports.intraBankTransfer = async (req, res) => {
  try {
    const { accountNumber, amount, description } = req.body;
    const customer = req.customer;

    // Get sender's account
    const senderAccount = await Account.findOne({ customer: customer._id });
    if (!senderAccount) {
      return res.status(404).json({ success: false, message: "You do not have an account." });
    }
    if (!senderAccount.isActive) {
      return res.status(403).json({ success: false, message: "Your account is inactive." });
    }

    // Prevent self-transfer
    if (senderAccount.accountNumber === accountNumber) {
      return res.status(400).json({ success: false, message: "You cannot transfer to your own account." });
    }

    // Get recipient account
    const recipientAccount = await Account.findOne({ accountNumber });
    if (!recipientAccount) {
      return res.status(404).json({ success: false, message: "Recipient account not found." });
    }

    // Check balance
    if (senderAccount.balance < amount) {
      return res.status(400).json({ success: false, message: "Insufficient funds." });
    }

    // Notify NIBSS of intra-bank transfer (optional, depending on their API)
    let nibssRef = null;
    try {
      const nibssRes = await nibss.intraBankTransfer({
        senderAccount: senderAccount.accountNumber,
        recipientAccount: accountNumber,
        amount,
        description,
        bankCode: process.env.BANK_CODE,
      });
      nibssRef = nibssRes?.reference || null;
    } catch (_) {
      // NIBSS notification failure shouldn't block intra-bank transfer
    }

    // Debit sender
    const senderBalBefore = senderAccount.balance;
    senderAccount.balance -= amount;
    await senderAccount.save();

    // Credit recipient
    const recipientBalBefore = recipientAccount.balance;
    recipientAccount.balance += amount;
    await recipientAccount.save();

    // Record debit transaction (for sender)
    const debitTx = await Transaction.create({
      type: "DEBIT",
      category: "INTRA_TRANSFER",
      account: senderAccount._id,
      customer: customer._id,
      amount,
      balanceBefore: senderBalBefore,
      balanceAfter: senderAccount.balance,
      counterpartyName: recipientAccount.accountName,
      counterpartyAccount: recipientAccount.accountNumber,
      counterpartyBank: process.env.BANK_NAME,
      counterpartyBankCode: process.env.BANK_CODE,
      description: description || "Intra-bank transfer",
      status: "SUCCESS",
      nibssReference: nibssRef,
    });

    // Record credit transaction (for recipient)
    await Transaction.create({
      type: "CREDIT",
      category: "INTRA_TRANSFER",
      account: recipientAccount._id,
      customer: recipientAccount.customer,
      amount,
      balanceBefore: recipientBalBefore,
      balanceAfter: recipientAccount.balance,
      counterpartyName: senderAccount.accountName,
      counterpartyAccount: senderAccount.accountNumber,
      counterpartyBank: process.env.BANK_NAME,
      counterpartyBankCode: process.env.BANK_CODE,
      description: description || "Intra-bank transfer",
      status: "SUCCESS",
      nibssReference: nibssRef,
    });

    res.status(200).json({
      success: true,
      message: "Transfer successful.",
      data: {
        reference: debitTx.reference,
        amount,
        recipient: recipientAccount.accountName,
        recipientAccount: accountNumber,
        newBalance: senderAccount.balance,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /banking/transfer/inter — inter-bank transfer
exports.interBankTransfer = async (req, res) => {
  try {
    const { accountNumber, bankCode, amount, description } = req.body;
    const customer = req.customer;

    const senderAccount = await Account.findOne({ customer: customer._id });
    if (!senderAccount) {
      return res.status(404).json({ success: false, message: "You do not have an account." });
    }
    if (!senderAccount.isActive) {
      return res.status(403).json({ success: false, message: "Your account is inactive." });
    }
    if (senderAccount.balance < amount) {
      return res.status(400).json({ success: false, message: "Insufficient funds." });
    }

    // Name enquiry first to validate recipient
    let recipientName = "Unknown";
    try {
      const enquiry = await nibss.nameEnquiry({ accountNumber, bankCode });
      recipientName = enquiry?.accountName || enquiry?.name || "Unknown";
    } catch (_) {
      // proceed even if name enquiry partially fails
    }

    // Create a PENDING transaction first
    const tx = await Transaction.create({
      type: "DEBIT",
      category: "INTER_TRANSFER",
      account: senderAccount._id,
      customer: customer._id,
      amount,
      balanceBefore: senderAccount.balance,
      balanceAfter: senderAccount.balance - amount,
      counterpartyName: recipientName,
      counterpartyAccount: accountNumber,
      counterpartyBankCode: bankCode,
      description: description || "Inter-bank transfer",
      status: "PENDING",
    });

    // Call NIBSS inter-bank transfer
    let nibssRes;
    try {
      nibssRes = await nibss.interBankTransfer({
        senderAccount: senderAccount.accountNumber,
        senderName: senderAccount.accountName,
        recipientAccount: accountNumber,
        recipientBankCode: bankCode,
        amount,
        reference: tx.reference,
        description: description || "Inter-bank transfer",
        narration: description || "Inter-bank transfer",
      });
    } catch (nibssErr) {
      // Mark transaction as failed
      tx.status = "FAILED";
      tx.nibssResponse = nibssErr.response?.data || null;
      await tx.save();
      const msg = nibssErr.response?.data?.message || "Transfer failed at NIBSS.";
      return res.status(400).json({ success: false, message: msg });
    }

    // Debit sender account
    senderAccount.balance -= amount;
    await senderAccount.save();

    // Update transaction to SUCCESS
    tx.status = "SUCCESS";
    tx.nibssReference = nibssRes?.reference || nibssRes?.transactionRef || null;
    tx.nibssResponse = nibssRes;
    tx.balanceAfter = senderAccount.balance;
    await tx.save();

    res.status(200).json({
      success: true,
      message: "Inter-bank transfer successful.",
      data: {
        reference: tx.reference,
        nibssReference: tx.nibssReference,
        amount,
        recipient: recipientName,
        recipientAccount: accountNumber,
        recipientBankCode: bankCode,
        newBalance: senderAccount.balance,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /banking/transaction/:reference — transaction status check
exports.getTransactionStatus = async (req, res) => {
  try {
    const { reference } = req.params;
    const customer = req.customer;

    // Only return transactions belonging to this customer (data privacy)
    const tx = await Transaction.findOne({ reference, customer: customer._id });

    if (!tx) {
      return res.status(404).json({
        success: false,
        message: "Transaction not found or does not belong to your account.",
      });
    }

    // Optionally re-check status from NIBSS for inter-bank PENDING txns
    if (tx.status === "PENDING" && tx.category === "INTER_TRANSFER") {
      try {
        const nibssStatus = await nibss.checkTransactionStatus(tx.nibssReference || tx.reference);
        if (nibssStatus?.status) {
          tx.status = nibssStatus.status === "successful" ? "SUCCESS" : nibssStatus.status.toUpperCase();
          tx.nibssResponse = nibssStatus;
          await tx.save();
        }
      } catch (_) {
        // Silently ignore NIBSS re-check failure
      }
    }

    res.status(200).json({
      success: true,
      data: {
        reference: tx.reference,
        type: tx.type,
        category: tx.category,
        amount: tx.amount,
        status: tx.status,
        description: tx.description,
        counterpartyName: tx.counterpartyName,
        counterpartyAccount: tx.counterpartyAccount,
        counterpartyBank: tx.counterpartyBank || tx.counterpartyBankCode,
        createdAt: tx.createdAt,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
