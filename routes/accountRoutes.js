const express = require("express");
const router = express.Router();
const { createAccount, getMyAccount, getBalance } = require("../controllers/accountController");
const { protect, requireOnboarded } = require("../middleware/auth");

router.post("/", protect, requireOnboarded, createAccount);
router.get("/me", protect, requireOnboarded, getMyAccount);
router.get("/balance", protect, requireOnboarded, getBalance);

module.exports = router;
