// ---------------------------------------------------------------------------
// Mock Vendor Adapters
// ---------------------------------------------------------------------------
// In production each of these functions would be an HTTPS call to a real
// third-party (Karza, Posidex, Hunter, Razorpay, Leegality, Netcore...).
// Here we simulate them deterministically so the whole journey runs locally.
//
// Determinism trick: outcomes are derived from the applicant's PAN, so the
// same input always produces the same result — great for demos and tests.
// See README for the "magic" test PANs that force rejections.
// ---------------------------------------------------------------------------

export interface VendorResult {
  vendor: string;
  pass: boolean;
  message: string;
  data: Record<string, unknown>;
}

function hash(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

// Simulate network latency so the UI feels like real integrations.
const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

// -------------------- Stage 1: Eligibility (BRE fan-out) --------------------

// Posidex — identity de-duplication / PAN demographic match
export async function posidexIdentity(pan: string, name: string): Promise<VendorResult> {
  await delay(120);
  const valid = PAN_REGEX.test(pan);
  return {
    vendor: "Posidex",
    pass: valid,
    message: valid ? "Identity matched" : "Invalid PAN format",
    data: { pan, name, ucic: valid ? `UCIC${hash(pan) % 1000000}` : null },
  };
}

// Karza — PAN validation with NSDL
export async function panValidation(pan: string): Promise<VendorResult> {
  await delay(100);
  const valid = PAN_REGEX.test(pan);
  return {
    vendor: "Karza",
    pass: valid,
    message: valid ? "PAN active & valid" : "PAN not found / invalid",
    data: { pan, status: valid ? "VALID" : "INVALID" },
  };
}

// Karza — Credit Bureau (CIBIL) score fetch
export async function creditBureau(pan: string): Promise<VendorResult> {
  await delay(180);
  // Deterministic score in the 600-899 band.
  const score = 600 + (hash(pan) % 300);
  return {
    vendor: "Karza (Bureau)",
    pass: true,
    message: `Bureau score fetched: ${score}`,
    data: { creditScore: score, enquiries: hash(pan) % 5 },
  };
}

// Hunter — fraud database check.
// Magic rule: any PAN starting with "BLOCK" is flagged as fraud.
export async function fraudCheck(pan: string): Promise<VendorResult> {
  await delay(140);
  const flagged = pan.toUpperCase().startsWith("BLOCK");
  return {
    vendor: "Hunter",
    pass: !flagged,
    message: flagged ? "Match found in fraud database" : "No fraud match",
    data: { flagged },
  };
}

// Karza — UNSCR / sanctions + PEP screening.
// Magic rule: names containing "PEP" or "SANCTION" are flagged.
export async function sanctionsPepCheck(name: string): Promise<VendorResult> {
  await delay(130);
  const upper = name.toUpperCase();
  const flagged = upper.includes("PEP") || upper.includes("SANCTION");
  return {
    vendor: "Karza (AML)",
    pass: !flagged,
    message: flagged ? "Adverse media / watchlist hit" : "Clear of sanctions & PEP",
    data: { pepMatch: flagged, sanctionsMatch: false },
  };
}

// -------------------- Stage 2: Employment Verification ----------------------

export async function epfoVerify(pan: string, employer?: string): Promise<VendorResult> {
  await delay(160);
  return {
    vendor: "Karza (EPFO)",
    pass: true,
    message: "Employment history verified via EPFO",
    data: {
      employer: employer ?? "Verified Employer Pvt Ltd",
      lastContribution: "2026-06",
      tenureMonths: 12 + (hash(pan) % 60),
    },
  };
}

export async function udyamVerify(pan: string): Promise<VendorResult> {
  await delay(160);
  return {
    vendor: "Karza (Udyam)",
    pass: true,
    message: "Udyam / business registration verified",
    data: { udyamId: `UDYAM-XX-00-${hash(pan) % 10000000}`, entityType: "Proprietorship" },
  };
}

// -------------------- Stage 3: KYC ------------------------------------------

export async function kycFetch(aadhaarLast4?: string): Promise<VendorResult> {
  await delay(150);
  return {
    vendor: "DigiLocker / CERSAI",
    pass: true,
    message: "KYC record fetched",
    data: { source: "DigiLocker", aadhaarLast4: aadhaarLast4 ?? "0000" },
  };
}

export async function faceAndAddressMatch(pan: string): Promise<VendorResult> {
  await delay(170);
  const faceScore = 85 + (hash(pan) % 15); // 85-99
  return {
    vendor: "Karza (Liveness)",
    pass: faceScore >= 80,
    message: `Face match ${faceScore}%, address matched`,
    data: { faceMatchScore: faceScore, addressMatch: true },
  };
}

// -------------------- Stage 4: Penny Drop -----------------------------------

export async function pennyDrop(name: string): Promise<VendorResult> {
  await delay(150);
  const account = `${9000000000 + (hash(name) % 999999999)}`;
  return {
    vendor: "Karza (Penny Drop)",
    pass: true,
    message: "₹1 credited, beneficiary name matched",
    data: { accountNumber: account, ifsc: "HDFC0000123", nameMatch: "EXACT", beneficiaryName: name },
  };
}

// -------------------- Stage 5: eMandate -------------------------------------

export async function registerEmandate(pan: string): Promise<VendorResult> {
  await delay(150);
  return {
    vendor: "Razorpay",
    pass: true,
    message: "eNACH mandate registered for EMI auto-debit",
    data: { mandateId: `MND${hash(pan) % 1000000}`, maxAmount: 100000, frequency: "MONTHLY" },
  };
}

// -------------------- Stage 6: Digital Docs + eSign -------------------------

export async function generateAndEsign(pan: string): Promise<VendorResult> {
  await delay(160);
  return {
    vendor: "Leegality",
    pass: true,
    message: "Loan agreement generated & e-signed (Aadhaar OTP)",
    data: {
      documentId: `DOC${hash(pan) % 1000000}`,
      signType: "AADHAAR_OTP_ESIGN",
      signedAt: "2026-07-28T00:00:00Z",
    },
  };
}

// -------------------- Stage 7: Disbursement + Notification ------------------

export async function coreBankingDisburse(pan: string, amount: number): Promise<VendorResult> {
  await delay(200);
  return {
    vendor: "Core Banking",
    pass: true,
    message: `₹${amount.toLocaleString("en-IN")} disbursed to customer account`,
    data: { utr: `UTR${Date.now()}${hash(pan) % 1000}`, amount },
  };
}

export async function sendNotification(mobile: string): Promise<VendorResult> {
  await delay(80);
  return {
    vendor: "Netcore",
    pass: true,
    message: "Welcome SMS & email dispatched",
    data: { channel: ["SMS", "EMAIL"], mobile },
  };
}
