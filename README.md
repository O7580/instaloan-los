# InstaLoan — Core Banking Integrated Loan Origination System (LOS)

A full-stack demo of a **10-minute instant personal loan** platform, built from a real Business
Analyst walkthrough. It reproduces the complete digital lending journey — eligibility → offer →
verification → e-sign → disbursement — with **straight-through processing** and a full **audit
trail**, using **mock adapters** for the regulated third-party vendors (Karza, Posidex, Hunter,
Razorpay, Leegality, Netcore).

> The real vendor APIs are paid and KYC-restricted, so each is replaced by a deterministic mock
> that returns the same shaped response. This is exactly how these systems are built and tested
> before go-live — and it makes the whole thing runnable on a laptop.

---

## Architecture

```
React + Vite (wizard + ops dashboard)
        │  /api
        ▼
Express + TypeScript  ──►  BRE / orchestrator  ──►  Prisma ──► SQLite
        │                                             (application + audit log)
        └── mock vendor adapters:
             Posidex · Karza (PAN/Bureau/AML/EPFO/KYC/PennyDrop) · Hunter
             Razorpay (eMandate) · Leegality (eSign) · Core Banking · Netcore
```

**The 7-stage journey (state machine):**

| # | Stage | Endpoint | Mock vendor(s) |
|---|-------|----------|----------------|
| 1 | Eligibility (BRE) | `POST /applications` | Posidex, Karza, Hunter |
| 2 | Accept offer | `.../accept-offer` | — |
| 3 | Employment verify | `.../employment` | Karza EPFO / Udyam |
| 4 | KYC | `.../kyc` | DigiLocker/CERSAI + Karza liveness |
| 5 | Penny drop | `.../penny-drop` | Karza |
| 6 | eMandate | `.../emandate` | Razorpay |
| 7 | eSign | `.../esign` | Leegality |
| 8 | Disburse | `.../disburse` | Core Banking + Netcore |

Every vendor call and decision is written to an immutable **audit trail** — the backbone of a real LOS.

---

## Tech stack

- **Frontend:** React 18, Vite, TypeScript
- **Backend:** Node.js, Express, TypeScript (run via `tsx`)
- **DB / ORM:** SQLite + Prisma
- **Validation:** Zod

---

## Getting started

Requires **Node 18+**.

```bash
# 1. install everything + create the SQLite DB
npm run setup

# 2. (optional) seed sample applications for the ops dashboard
npm run seed

# 3. run backend (:4000) + frontend (:5173) together
npm run dev
```

Open **http://localhost:5173**.

---

## Try it

- **New Application** → the pre-filled form already passes the BRE. Submit to get a priced offer,
  then click through each stage to disbursement.
- **Ops Dashboard** → see every application, its status, and its full audit trail.

**Demo rules to force different outcomes:**

| Input | Result |
|-------|--------|
| PAN starting with `BLOCK` (e.g. `BLOCK1234A`) | Rejected — fraud (Hunter) |
| Name containing `PEP` (e.g. `Raj PEP`) | Rejected — sanctions/PEP (Karza AML) |
| Invalid PAN format | Rejected — identity/PAN |
| Monthly income < ₹15,000 | Rejected — income cutoff |
| Credit score < 650 (derived from PAN) | Rejected — underwriting |

Offer size, interest rate, and EMI are priced by risk band (LOW/MEDIUM/HIGH) from the bureau score.

---

## Project layout

```
LOS/
├── backend/
│   ├── prisma/schema.prisma      # LoanApplication + AuditLog
│   └── src/
│       ├── server.ts             # Express app
│       ├── routes.ts             # REST endpoints + state-machine guards
│       ├── bre.ts                # Business Rule Engine: underwriting + pricing
│       ├── vendors.ts            # mock third-party adapters
│       ├── constants.ts          # statuses, transitions, underwriting rules
│       └── seed.ts
└── frontend/
    └── src/
        ├── App.tsx
        ├── api.ts
        └── components/           # ApplyWizard, JourneyTracker, AuditTrail, OpsDashboard
```

---

## Talking points for interviews

- **BRE as orchestrator** — a single service fans out to eligibility vendors, applies underwriting
  rules, and prices the offer (`bre.ts`).
- **Straight-through processing** — application creation runs eligibility + offer synchronously.
- **State machine** — each stage endpoint is guarded by the required prior status (`STAGE_PRECONDITION`),
  preventing out-of-order processing.
- **Audit trail** — every vendor response and decision is persisted for compliance/debugging.
- **Vendor abstraction** — swapping a mock for a real Karza/Razorpay call is a one-function change.
- **Salaried vs self-employed** branching in employment verification.

## Extending it (next steps)

- Move mock vendors to a separate service and call them over HTTP (retries, timeouts, circuit breaker).
- Add auth (applicant login + ops/underwriter roles).
- Make stages async with a queue (BullMQ) to mirror real event-driven processing.
- Swap SQLite → PostgreSQL (change one line in `schema.prisma`).
- Add document upload (S3) for self-employed Aadhaar/Udyam.
```
