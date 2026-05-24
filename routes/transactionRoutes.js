const express = require("express");
const router = express.Router();
const { getMyTransactions } = require("../controllers/transactionController");
const { protect, requireOnboarded } = require("../middleware/auth");

router.get("/", protect, requireOnboarded, getMyTransactions);

module.exports = router;
