import { useEffect, useState } from "react";
import { api } from "../api";
import type { Application } from "../types";
import { AuditTrail } from "./AuditTrail";

const currency = (n?: number | null) => (n == null ? "-" : `₹${n.toLocaleString("en-IN")}`);

export function OpsDashboard() {
  const [apps, setApps] = useState<Application[]>([]);
  const [selected, setSelected] = useState<Application | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    setApps(await api.listApplications());
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const open = async (id: string) => {
    setSelected(await api.getApplication(id));
  };

  return (
    <div className="two-col">
      <div className="panel">
        <div className="panel-head">
          <h2>All Applications</h2>
          <button className="btn ghost" onClick={load}>Refresh</button>
        </div>
        {loading ? (
          <p className="hint">Loading…</p>
        ) : apps.length === 0 ? (
          <p className="hint">No applications yet. Create one from “New Application”, or run <code>npm run db:seed</code>.</p>
        ) : (
          <table className="table">
            <thead>
              <tr><th>Name</th><th>PAN</th><th>Offer</th><th>Status</th></tr>
            </thead>
            <tbody>
              {apps.map((a) => (
                <tr key={a.id} onClick={() => open(a.id)} className={selected?.id === a.id ? "row-active" : ""}>
                  <td>{a.fullName}</td>
                  <td className="mono">{a.pan}</td>
                  <td>{currency(a.offerAmount)}</td>
                  <td><span className={`badge s-${a.status}`}>{a.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="panel">
        <h2>Details</h2>
        {!selected ? (
          <p className="hint">Select an application to view its audit trail.</p>
        ) : (
          <>
            <dl className="detail">
              <div><dt>Name</dt><dd>{selected.fullName}</dd></div>
              <div><dt>Status</dt><dd><span className={`badge s-${selected.status}`}>{selected.status}</span></dd></div>
              <div><dt>Credit score</dt><dd>{selected.creditScore ?? "-"} ({selected.riskCategory ?? "-"})</dd></div>
              <div><dt>Offer</dt><dd>{currency(selected.offerAmount)} @ {selected.offerInterestRate ?? "-"}%</dd></div>
              <div><dt>EMI</dt><dd>{currency(selected.offerEmi)}</dd></div>
              {selected.disbursalUtr && <div><dt>UTR</dt><dd className="mono">{selected.disbursalUtr}</dd></div>}
              {selected.rejectionReason && <div><dt>Rejection</dt><dd>{selected.rejectionReason}</dd></div>}
            </dl>
            <h3>Audit Trail</h3>
            <AuditTrail logs={selected.auditLogs ?? []} />
          </>
        )}
      </div>
    </div>
  );
}
