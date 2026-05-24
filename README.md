# 🏦 Digital Banking System API

A complete backend banking system integrating with the **NibssByPhoenix API** for BVN/NIN verification and inter-bank transfers.

---

## 🚀 Setup

### 1. Clone and install

```bash
git clone <your-repo-url>
cd digital-bank
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Fill in `.env`:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/digital-bank
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRE=7d

NIBSS_BASE_URL=https://nibssbyphoenix.onrender.com/api
NIBSS_API_KEY=your_nibss_api_key
NIBSS_SECRET_KEY=your_nibss_secret_key

BANK_NAME=YourBankName
BANK_CODE=000
```

### 3. Get NibssByPhoenix Credentials

Call the NIBSS onboarding endpoint **once** to register your bank and receive your API credentials:

```
POST https://nibssbyphoenix.onrender.com/api/onboard
Body: { "email": "your@email.com", "companyName": "YourBankName" }
```

You'll receive `NIBSS_API_KEY` and `NIBSS_SECRET_KEY` via email. Add them to your `.env`.

### 4. Run

```bash
npm run dev   # development
npm start     # production
```

---

## 📋 Customer Journey

```
1. Register         POST /auth/register
2. Login            POST /auth/login          ← get JWT token
3. Verify BVN/NIN   POST /auth/verify         ← completes onboarding
4. Create Account   POST /accounts            ← funded with ₦15,000
5. Bank!            /banking/* and /transactions
```

---

## 📖 API Documentation

All protected routes require:
```
Authorization: Bearer <token>
```

Routes marked 🔐 also require the customer to be **onboarded** (verified BVN/NIN).

---

### 🔐 Auth & Onboarding

#### Register
```
POST /auth/register
```
```json
{
  "firstName": "Emeka",
  "lastName": "Okafor",
  "email": "emeka@example.com",
  "phone": "08012345678",
  "password": "secret123",
  "dateOfBirth": "1995-04-20",
  "address": "12 Lagos Street, Abuja"
}
```

#### Login
```
POST /auth/login
```
```json
{
  "email": "emeka@example.com",
  "password": "secret123"
}
```
Returns: `{ token, data: { id, name, email, isVerified, isOnboarded } }`

#### Get Current User
```
GET /auth/me                   ← Bearer token required
```

#### Verify BVN or NIN (Completes Onboarding)
```
POST /auth/verify              ← Bearer token required
```
```json
{
  "type": "BVN",
  "number": "12345678901"
}
```
> ⚠️ `number` must be exactly 11 digits. No real BVN/NIN — use test numbers from NibssByPhoenix docs.

---

### 🏦 Accounts

#### Create Account
```
POST /accounts                 ← 🔐 (onboarded)
```
> No body needed. One account per customer. Pre-funded with **₦15,000**.

#### Get My Account
```
GET /accounts/me               ← 🔐
```

#### Check Balance
```
GET /accounts/balance          ← 🔐
```

---

### 💸 Banking Operations

#### Name Enquiry
Verify recipient details before transferring.
```
POST /banking/enquiry          ← 🔐
```
```json
{
  "accountNumber": "0001234567",
  "bankCode": "000"             // omit for intra-bank
}
```

#### Intra-Bank Transfer (within your bank)
```
POST /banking/transfer/intra   ← 🔐
```
```json
{
  "accountNumber": "0001234567",
  "amount": 5000,
  "description": "Payment for services"
}
```

#### Inter-Bank Transfer (other banks)
```
POST /banking/transfer/inter   ← 🔐
```
```json
{
  "accountNumber": "0123456789",
  "bankCode": "058",
  "amount": 3000,
  "description": "Rent payment"
}
```

#### Check Transaction Status
```
GET /banking/transaction/:reference   ← 🔐
```
Example: `GET /banking/transaction/TXN-A3F2B19C4D5E6F78`

---

### 📜 Transaction History

```
GET /transactions              ← 🔐
```

**Query parameters:**
| Param | Values | Description |
|-------|--------|-------------|
| `page` | number | Page number (default: 1) |
| `limit` | number | Results per page (default: 20) |
| `type` | `CREDIT`, `DEBIT` | Filter by type |
| `status` | `SUCCESS`, `PENDING`, `FAILED` | Filter by status |
| `category` | `INTRA_TRANSFER`, `INTER_TRANSFER`, `INITIAL_DEPOSIT` | Filter by category |

Example: `GET /transactions?type=DEBIT&status=SUCCESS&page=1&limit=10`

> 🔒 **Data Privacy:** Customers can only view their own transactions. All queries are scoped by the authenticated customer's ID.

---

## 🗂 Project Structure

```
/digital-bank
  /config
    db.js                    ← MongoDB connection
  /controllers
    authController.js        ← Register, login, BVN/NIN verification
    accountController.js     ← Account creation, balance check
    bankingController.js     ← Name enquiry, transfers, tx status
    transactionController.js ← Transaction history (privacy enforced)
  /middleware
    auth.js                  ← JWT protect + requireOnboarded
    validate.js              ← express-validator rules
  /models
    Customer.js              ← Customer + auth methods
    Account.js               ← Bank account (1 per customer, ₦15k funded)
    Transaction.js           ← Full transaction ledger
  /routes
    authRoutes.js
    accountRoutes.js
    bankingRoutes.js
    transactionRoutes.js
  /services
    nibssService.js          ← NibssByPhoenix API wrapper
  server.js
  .env.example
  package.json
  README.md
```

---

## 🔒 Security & Data Privacy

- Passwords are hashed with **bcrypt** before storage
- JWT tokens expire after 7 days
- All banking routes require verified + onboarded status
- Transaction history is **always filtered by the authenticated customer** — no cross-customer data access possible
- No real BVN/NIN numbers are stored beyond what NIBSS returns

---

## 🧪 Testing Flow

1. Register two customers (A and B)
2. Verify both with BVN/NIN test numbers
3. Create accounts for both (each gets ₦15,000)
4. Use customer A's token to do a name enquiry on B's account
5. Transfer from A to B (intra-bank)
6. Check A's transaction history — only A's transactions appear
7. Transfer from B to an external bank (inter-bank)
8. Check transaction status by reference
