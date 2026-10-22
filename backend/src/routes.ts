import { Router } from "express";
import { z } from "zod";
import { prisma } from "./db.js";
import { Status, STAGE_PRECONDITION, EmploymentType } from "./constants.js";
import { audit, runEligibilityAndOffer } from "./bre.js";
import {
  epfoVerify,
  udyamVerify,
  kycFetch,
  faceAndAddressMatch,
  pennyDrop,
  registerEmandate,
  generateAndEsign,
  coreBankingDisburse,
  sendNotification,
} from "./vendors.js";

export const router = Router();

const applicationSchema = z.object({
  fullName: z.string().min(2),
  dateOfBirth: z.string().min(4),
  mobile: z.string().min(10).max(10),
  email: z.string().email(),
  pan: z.string().min(10).max(10),
  aadhaarLast4: z.string().length(4).optional(),
  employmentType: z.enum([EmploymentType.SALARIED, EmploymentType.SELF_EMPLOYED]),
  employerName: z.string().optional(),
  monthlyIncome: z.number().positive(),
  requestedAmount: z.number().positive(),
  requestedTenureMonths: z.number().int().positive(),
});

// Helper: load an application or throw a 404-style error.
async function getAppOr404(id: string, res: any) {
  const app = await prisma.loanApplication.findUnique({ where: { id } });
  if (!app) {
    res.status(404).json({ error: "Application not found" });
    return null;
  }
  return app;
}

// Guard a stage endpoint against the state machine.
function checkPrecondition(stageKey: string, currentStatus: string, res: any): boolean {
  const required = STAGE_PRECONDITION[stageKey];
  if (currentStatus !== required) {
    res.status(409).json({
      error: `Cannot run '${stageKey}'. Application status is '${currentStatus}', expected '${required}'.`,
    });
    return false;
  }
  return true;
}

// ---- Create application -> straight-through eligibility + offer ----
router.post("/applications", async (req, res) => {
  const parsed = applicationSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid input", details: parsed.error.flatten() });
  }
  const data = parsed.data;
  const pan = data.pan.toUpperCase();

  const app = await prisma.loanApplication.create({
    data: { ...data, pan, status: Status.INITIATED },
  });
  await audit(app.id, "INTAKE", { pass: true, message: "Application submitted", data: { pan } });

  const updated = await runEligibilityAndOffer({
    id: app.id,
    pan,
    fullName: data.fullName,
    monthlyIncome: data.monthlyIncome,
    requestedAmount: data.requestedAmount,
    requestedTenureMonths: data.requestedTenureMonths,
  });

  res.status(201).json(updated);
});

// ---- List (ops dashboard) ----
router.get("/applications", async (_req, res) => {
  const apps = await prisma.loanApplication.findMany({ orderBy: { createdAt: "desc" } });
  res.json(apps);
});

// ---- Get one + audit trail ----
router.get("/applications/:id", async (req, res) => {
  const app = await getAppOr404(req.params.id, res);
  if (!app) return;
  const auditLogs = await prisma.auditLog.findMany({
    where: { applicationId: app.id },
    orderBy: { createdAt: "asc" },
  });
  res.json({ ...app, auditLogs });
});

// ---- Stage: accept offer ----
router.post("/applications/:id/accept-offer", async (req, res) => {
  const app = await getAppOr404(req.params.id, res);
  if (!app) return;
  if (!checkPrecondition("accept-offer", app.status, res)) return;

  await audit(app.id, "OFFER", { pass: true, message: "Customer accepted the offer" });
  const updated = await prisma.loanApplication.update({
    where: { id: app.id },
    data: { status: Status.OFFER_ACCEPTED, offerAccepted: true },
  });
  res.json(updated);
});

// ---- Stage: employment verification ----
router.post("/applications/:id/employment", async (req, res) => {
  const app = await getAppOr404(req.params.id, res);
  if (!app) return;
  if (!checkPrecondition("employment", app.status, res)) return;

  const result =
    app.employmentType === EmploymentType.SALARIED
      ? await epfoVerify(app.pan, app.employerName ?? undefined)
      : await udyamVerify(app.pan);
  await audit(app.id, "EMPLOYMENT", result);
  if (!result.pass) return res.status(422).json({ error: result.message });

  const updated = await prisma.loanApplication.update({
    where: { id: app.id },
    data: { status: Status.EMPLOYMENT_VERIFIED },
  });
  res.json(updated);
});

// ---- Stage: KYC ----
router.post("/applications/:id/kyc", async (req, res) => {
  const app = await getAppOr404(req.params.id, res);
  if (!app) return;
  if (!checkPrecondition("kyc", app.status, res)) return;

  const fetchRes = await kycFetch(app.aadhaarLast4 ?? undefined);
  await audit(app.id, "KYC", fetchRes);
  const matchRes = await faceAndAddressMatch(app.pan);
  await audit(app.id, "KYC", matchRes);
  if (!matchRes.pass) return res.status(422).json({ error: matchRes.message });

  const updated = await prisma.loanApplication.update({
    where: { id: app.id },
    data: { status: Status.KYC_VERIFIED },
  });
  res.json(updated);
});

// ---- Stage: penny drop / bank account validation ----
router.post("/applications/:id/penny-drop", async (req, res) => {
  const app = await getAppOr404(req.params.id, res);
  if (!app) return;
  if (!checkPrecondition("penny-drop", app.status, res)) return;

  const result = await pennyDrop(app.fullName);
  await audit(app.id, "BANK", result);
  if (!result.pass) return res.status(422).json({ error: result.message });

  const updated = await prisma.loanApplication.update({
    where: { id: app.id },
    data: { status: Status.BANK_VERIFIED },
  });
  res.json(updated);
});

// ---- Stage: eMandate ----
router.post("/applications/:id/emandate", async (req, res) => {
  const app = await getAppOr404(req.params.id, res);
  if (!app) return;
  if (!checkPrecondition("emandate", app.status, res)) return;

  const result = await registerEmandate(app.pan);
  await audit(app.id, "EMANDATE", result);

  const updated = await prisma.loanApplication.update({
    where: { id: app.id },
    data: { status: Status.EMANDATE_REGISTERED },
  });
  res.json(updated);
});

// ---- Stage: digital docs + eSign ----
router.post("/applications/:id/esign", async (req, res) => {
  const app = await getAppOr404(req.params.id, res);
  if (!app) return;
  if (!checkPrecondition("esign", app.status, res)) return;

  const result = await generateAndEsign(app.pan);
  await audit(app.id, "ESIGN", result);

  const updated = await prisma.loanApplication.update({
    where: { id: app.id },
    data: { status: Status.ESIGN_COMPLETED },
  });
  res.json(updated);
});

// ---- Stage: disbursement + notification ----
router.post("/applications/:id/disburse", async (req, res) => {
  const app = await getAppOr404(req.params.id, res);
  if (!app) return;
  if (!checkPrecondition("disburse", app.status, res)) return;

  const amount = app.offerAmount ?? 0;
  const result = await coreBankingDisburse(app.pan, amount);
  await audit(app.id, "DISBURSAL", result);
  const notify = await sendNotification(app.mobile);
  await audit(app.id, "NOTIFICATION", notify);

  const updated = await prisma.loanApplication.update({
    where: { id: app.id },
    data: { status: Status.DISBURSED, disbursalUtr: result.data.utr as string },
  });
  res.json(updated);
});
