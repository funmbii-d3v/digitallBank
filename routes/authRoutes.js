const express = require("express");
const router = express.Router();
const { register, login, getMe, verifyIdentity } = require("../controllers/authController");
const { protect } = require("../middleware/auth");
const { registerRules, loginRules, verifyRules, validate } = require("../middleware/validate");

router.post("/register", registerRules, validate, register);
router.post("/login", loginRules, validate, login);
router.get("/me", protect, getMe);
router.post("/verify", protect, verifyRules, validate, verifyIdentity);

module.exports = router;
