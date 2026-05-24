const express = require("express");
const dotenv = require("dotenv");
const connectDB = require("./config/db");

dotenv.config();
connectDB();

const app = express();
app.use(express.json());

app.use("/auth", require("./routes/authRoutes"));
app.use("/accounts", require("./routes/accountRoutes"));
app.use("/banking", require("./routes/bankingRoutes"));
app.use("/transactions", require("./routes/transactionRoutes"));

app.get("/", (req, res) => {
  res.json({ message: `${process.env.BANK_NAME || "Digital Bank"} API is running 🏦` });
});

app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: "Internal server error" });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🏦 ${process.env.BANK_NAME || "Digital Bank"} running on port ${PORT}`));
