import { useState } from "react";
import { api } from "../api";
import { JOURNEY, type Application } from "../types";

const currency = (n?: number | null) =>
  n == null ? "-" : `₹${n.toLocaleString("en-IN")}`;

// Given the current status, how far along the journey are we?
function stageIndex(status: string): number {
  const idx = JOURNEY.findIndex((s) => s.status === status);
  return idx;
}

export function JourneyTracker({
  app,
  onUpdate,
}: {
  app: Application;
  onUpdate: (a: Application) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const current = stageIndex(app.status);
  const currentStage = JOURNEY[current];

  const advance = async () => {
    if (!currentStage?.endpoint) return;
    setBusy(true);
    setError(null);
    try {
      const updated = await api.runStage(app.id, currentStage.endpoint);
      onUpdate(updated);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="tracker">
      <div className="offer-card">
        <h3>Sanctioned Offer</h3>
        <div className="offer-grid">
          <div><span>Amount</span><strong>{currency(app.offerAmount)}</strong></div>
          <div><span>Tenure</span><strong>{app.offerTenureMonths} mo</strong></div>
          <div><span>Interest</span><strong>{app.offerInterestRate}% p.a.</strong></div>
          <div><span>EMI</span><strong>{currency(app.offerEmi)}</strong></div>
          <div><span>Credit score</span><strong>{app.creditScore}</strong></div>
          <div><span>Risk</span><strong className={`risk risk-${app.riskCategory}`}>{app.riskCategory}</strong></div>
        </div>
      </div>

      <ol className="steps">
        {JOURNEY.map((s, i) => {
          const state = i < current ? "done" : i === current ? "current" : "todo";
          return (
            <li key={s.status} className={`step ${state}`}>
              <span className="dot">{state === "done" ? "✓" : i + 1}</span>
              <span className="step-label">{s.label}</span>
            </li>
          );
        })}
      </ol>

      {error && <div className="alert error">{error}</div>}

      {app.status === "DISBURSED" ? (
        <div className="alert success">
          ✅ Loan disbursed. UTR: <code>{app.disbursalUtr}</code>
        </div>
      ) : (
        currentStage?.action && (
          <button className="btn primary" disabled={busy} onClick={advance}>
            {busy ? "Processing…" : currentStage.action}
          </button>
        )
      )}
    </div>
  );
}
