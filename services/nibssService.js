const axios = require("axios");

const BASE_URL = process.env.NIBSS_BASE_URL;

const nibssClient = () =>
  axios.create({
    baseURL: BASE_URL,
    headers: {
      "Content-Type": "application/json",
      "api-key": process.env.NIBSS_API_KEY,
      "secret-key": process.env.NIBSS_SECRET_KEY,
    },
  });

/**
 * Register your bank with NibssByPhoenix to get credentials.
 * Call this ONCE manually from Postman or a script.
 */
exports.registerBank = async (email, companyName) => {
  const res = await axios.post(`${BASE_URL}/onboard`, { email, companyName });
  return res.data;
};

/**
 * Verify a customer's BVN via NibssByPhoenix.
 */
exports.verifyBVN = async (bvn) => {
  const res = await nibssClient().post("/verify/bvn", { bvn });
  return res.data;
};

/**
 * Verify a customer's NIN via NibssByPhoenix.
 */
exports.verifyNIN = async (nin) => {
  const res = await nibssClient().post("/verify/nin", { nin });
  return res.data;
};

/**
 * Name enquiry — resolve an account number to owner details.
 */
exports.nameEnquiry = async ({ accountNumber, bankCode }) => {
  const res = await nibssClient().post("/enquiry/name", { accountNumber, bankCode });
  return res.data;
};

/**
 * Intra-bank transfer (within this bank — handled internally,
 * but reported to NibssByPhoenix if required).
 */
exports.intraBankTransfer = async (payload) => {
  const res = await nibssClient().post("/transfer/intra", payload);
  return res.data;
};

/**
 * Inter-bank transfer (to accounts in other banks).
 */
exports.interBankTransfer = async (payload) => {
  const res = await nibssClient().post("/transfer/inter", payload);
  return res.data;
};

/**
 * Check the status of a transaction by reference.
 */
exports.checkTransactionStatus = async (reference) => {
  const res = await nibssClient().get(`/transaction/status/${reference}`);
  return res.data;
};
