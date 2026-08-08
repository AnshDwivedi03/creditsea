# CreditSea LMS — Loan Management System

A full-stack lending platform where borrowers apply for loans and internal executives manage loans through their lifecycle.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 15 (App Router) + TypeScript + Tailwind CSS |
| Backend | Node.js + Express.js + TypeScript |
| Database | MongoDB Atlas + Mongoose |
| Auth | JWT + bcrypt |
| File Storage | Cloudinary |

## Architecture

```
creditsea/
├── client/          # Next.js frontend (port 3000)
├── server/          # Express.js backend API (port 3001)
└── README.md
```

## Setup Instructions

### Prerequisites
- Node.js 18+
- MongoDB Atlas account (or local MongoDB)
- Cloudinary account

### 1. Clone and Install

```bash
# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

### 2. Environment Variables

**Backend** — Create `server/.env`:
```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/creditsea-lms?retryWrites=true&w=majority
JWT_SECRET=your-super-secret-jwt-key
PORT=3001
CLIENT_URL=http://localhost:3000

CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

**Frontend** — Create `client/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

### 3. Seed the Database

```bash
cd server
npm run seed
```

This creates one account per role with the following credentials:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@creditsea.com | Admin@123 |
| Sales | sales@creditsea.com | Sales@123 |
| Sanction | sanction@creditsea.com | Sanction@123 |
| Disbursement | disbursement@creditsea.com | Disbursement@123 |
| Collection | collection@creditsea.com | Collection@123 |
| Borrower | borrower@creditsea.com | Borrower@123 |

### 4. Run the Application

```bash
# Terminal 1 — Backend
cd server
npm run dev

# Terminal 2 — Frontend
cd client
npm run dev
```

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001/api

## Features

### Borrower Portal
- Multi-step loan application form
- Business Rule Engine (BRE) eligibility check
- Salary slip upload (PDF/JPG/PNG, max 5MB via Cloudinary)
- Live loan calculator with Simple Interest
- Loan application tracking

### Operations Dashboard (4 Modules)
1. **Sales** — Lead tracking (registered borrowers)
2. **Sanction** — Review & approve/reject applied loans
3. **Disbursement** — Release funds for sanctioned loans
4. **Collection** — Record payments with unique UTR numbers, auto-close on full repayment

### Role-Based Access Control (RBAC)
- 6 roles: Admin, Sales, Sanction, Disbursement, Collection, Borrower
- Frontend: Role-filtered sidebar navigation
- Backend: Middleware enforces access on every API endpoint (returns 403 for unauthorized)
- Admin has access to all modules

### Business Rule Engine (BRE)
Runs on **both** client (instant UX feedback) and **server** (authoritative):

| Rule | Rejection Condition |
|------|-------------------|
| Age | Not between 23 and 50 |
| Salary | Below ₹25,000/month |
| PAN | Doesn't match `^[A-Z]{5}[0-9]{4}[A-Z]{1}$` |
| Employment | Applicant is Unemployed |

### Loan Status Lifecycle
```
[Registered] → (BRE passes + apply) → [APPLIED]
[APPLIED] → (sanction approves) → [SANCTIONED]
[APPLIED] → (sanction rejects) → [REJECTED]
[SANCTIONED] → (disbursement releases) → [DISBURSED]
[DISBURSED] → (totalPaid ≥ totalRepayment) → [CLOSED]
```

### Loan Math
```
Simple Interest = (P × R × T) / (365 × 100)
Total Repayment = Principal + Simple Interest

Where:
  P = Loan Amount (₹50,000 – ₹5,00,000)
  R = 12% p.a. (fixed)
  T = Tenure in days (30 – 365)
```

## API Endpoints

| Method | Endpoint | Role(s) | Description |
|--------|----------|---------|-------------|
| POST | `/api/auth/register` | Public | Register borrower |
| POST | `/api/auth/login` | Public | Login |
| GET | `/api/auth/me` | Any | Get current user |
| POST | `/api/borrower/bre-check` | Borrower | Run BRE check |
| POST | `/api/borrower/upload-slip` | Borrower | Upload salary slip |
| POST | `/api/borrower/apply` | Borrower | Submit loan application |
| GET | `/api/borrower/my-loans` | Borrower | Get borrower's loans |
| GET | `/api/dashboard/sales` | Sales, Admin | Get leads |
| GET | `/api/dashboard/sanction` | Sanction, Admin | Get applied loans |
| PATCH | `/api/dashboard/sanction/:id` | Sanction, Admin | Approve/reject |
| GET | `/api/dashboard/disbursement` | Disbursement, Admin | Get sanctioned loans |
| PATCH | `/api/dashboard/disbursement/:id` | Disbursement, Admin | Disburse |
| GET | `/api/dashboard/collection` | Collection, Admin | Get active loans |
| POST | `/api/dashboard/collection/:id/payment` | Collection, Admin | Record payment |
