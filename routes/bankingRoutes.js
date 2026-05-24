const express = require("express");
const router = express.Router();
const {
  nameEnquiry,
  intraBankTransfer,
  interBankTransfer,
  getTransactionStatus,
} = require("../controllers/bankingController");
const { protect, requireOnboarded } = require("../middleware/auth");
const { transferRules, interTransferRules, validate } = require("../middleware/validate");
const { body } = require("express-validator");

const nameEnquiryRules = [
  body("accountNumber").notEmpty().withMessage("accountNumber is required"),
];

router.post("/enquiry", protect, requireOnboarded, nameEnquiryRules, validate, nameEnquiry);
router.post("/transfer/intra", protect, requireOnboarded, transferRules, validate, intraBankTransfer);
router.post("/transfer/inter", protect, requireOnboarded, interTransferRules, validate, interBankTransfer);
router.get("/transaction/:reference", protect, requireOnboarded, getTransactionStatus);

module.exports = router;
