import { useState } from "react";
import { api } from "../api";
import type { Application } from "../types";
import { JourneyTracker } from "./JourneyTracker";
import { AuditTrail } from "./AuditTrail";

const defaults = {
  fullName: "Amit Verma",
  dateOfBirth: "1990-06-12",
  mobile: "9876500000",
  email: "amit@example.com",
  pan: "ABCPV0002A",
  aadhaarLast4: "9012",
  employmentType: "SALARIED",
  employerName: "TCS Ltd",
  monthlyIncome: "90000",
  requestedAmount: "600000",
  requestedTenureMonths: "24",
};

export function ApplyWizard() {
  const [form, setForm] = useState(defaults);
  const [app, setApp] = useState<Application | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const created = await api.createApplication({
        ...form,
        pan: form.pan.toUpperCase(),
        monthlyIncome: Number(form.monthlyIncome),
        requestedAmount: Number(form.requestedAmount),
        requestedTenureMonths: Number(form.requestedTenureMonths),
      });
      // fetch full record incl. audit trail
      const full = await api.getApplication(created.id);
      setApp(full);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const refresh = async (updated: Application) => {
    const full = await api.getApplication(updated.id);
    setApp(full);
  };

  const reset = () => {
    setApp(null);
    setForm(defaults);
    setError(null);
  };

  if (app) {
    return (
      <div className="two-col">
        <div className="panel">
          <div className="panel-head">
            <h2>Application · {app.fullName}</h2>
            <button className="btn ghost" onClick={reset}>New application</button>
          </div>

          {app.status === "REJECTED" ? (
            <div className="alert error">
              ❌ Application rejected.<br />
              <strong>Reason:</strong> {app.rejectionReason}
            </div>
          ) : (
            <JourneyTracker app={app} onUpdate={refresh} />
          )}
        </div>
        <div className="panel">
          <h2>Audit Trail</h2>
          <AuditTrail logs={app.auditLogs ?? []} />
        </div>
      </div>
    );
  }

  return (
    <form className="panel form" onSubmit={submit}>
      <h2>Apply for an Instant Personal Loan</h2>
      <p className="hint">
        Tip: PAN starting with <code>BLOCK</code> triggers a fraud rejection; a name containing
        <code> PEP</code> fails AML screening. Otherwise the BRE prices an offer.
      </p>

      <div className="grid">
        <label>Full name<input value={form.fullName} onChange={(e) => set("fullName", e.target.value)} required /></label>
        <label>Date of birth<input type="date" value={form.dateOfBirth} onChange={(e) => set("dateOfBirth", e.target.value)} required /></label>
        <label>Mobile<input value={form.mobile} maxLength={10} onChange={(e) => set("mobile", e.target.value)} required /></label>
        <label>Email<input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} required /></label>
        <label>PAN<input value={form.pan} maxLength={10} onChange={(e) => set("pan", e.target.value.toUpperCase())} required /></label>
        <label>Aadhaar (last 4)<input value={form.aadhaarLast4} maxLength={4} onChange={(e) => set("aadhaarLast4", e.target.value)} /></label>
        <label>Employment
          <select value={form.employmentType} onChange={(e) => set("employmentType", e.target.value)}>
            <option value="SALARIED">Salaried</option>
            <option value="SELF_EMPLOYED">Self-employed</option>
          </select>
        </label>
        <label>Employer<input value={form.employerName} onChange={(e) => set("employerName", e.target.value)} /></label>
        <label>Monthly income (₹)<input type="number" value={form.monthlyIncome} onChange={(e) => set("monthlyIncome", e.target.value)} required /></label>
        <label>Requested amount (₹)<input type="number" value={form.requestedAmount} onChange={(e) => set("requestedAmount", e.target.value)} required /></label>
        <label>Tenure (months)<input type="number" value={form.requestedTenureMonths} onChange={(e) => set("requestedTenureMonths", e.target.value)} required /></label>
      </div>

      {error && <div className="alert error">{error}</div>}

      <button className="btn primary large" disabled={busy}>
        {busy ? "Running BRE checks…" : "Check eligibility & get offer"}
      </button>
    </form>
  );
}
