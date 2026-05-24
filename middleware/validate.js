const { body, validationResult } = require("express-validator");

exports.validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }
  next();
};

exports.registerRules = [
  body("firstName").notEmpty().withMessage("First name is required").trim(),
  body("lastName").notEmpty().withMessage("Last name is required").trim(),
  body("email").isEmail().withMessage("Valid email is required").normalizeEmail(),
  body("phone").notEmpty().withMessage("Phone number is required"),
  body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),
  body("dateOfBirth").isISO8601().withMessage("Valid date of birth required (YYYY-MM-DD)"),
  body("address").notEmpty().withMessage("Address is required"),
];

exports.loginRules = [
  body("email").isEmail().withMessage("Valid email is required").normalizeEmail(),
  body("password").notEmpty().withMessage("Password is required"),
];

exports.verifyRules = [
  body("type")
    .isIn(["BVN", "NIN"])
    .withMessage("Verification type must be BVN or NIN"),
  body("number")
    .notEmpty()
    .withMessage("BVN/NIN number is required")
    .isLength({ min: 11, max: 11 })
    .withMessage("BVN/NIN must be exactly 11 digits")
    .isNumeric()
    .withMessage("BVN/NIN must contain only digits"),
];

exports.transferRules = [
  body("amount")
    .isFloat({ gt: 0 })
    .withMessage("Amount must be greater than 0"),
  body("accountNumber")
    .notEmpty()
    .withMessage("Recipient account number is required"),
  body("description").optional().isString(),
];

exports.interTransferRules = [
  body("amount").isFloat({ gt: 0 }).withMessage("Amount must be greater than 0"),
  body("accountNumber").notEmpty().withMessage("Recipient account number is required"),
  body("bankCode").notEmpty().withMessage("Recipient bank code is required"),
  body("description").optional().isString(),
];
