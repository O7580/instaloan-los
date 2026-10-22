import type { AuditLog } from "../types";

export function AuditTrail({ logs }: { logs: AuditLog[] }) {
  if (!logs.length) return <p className="hint">No events yet.</p>;
  return (
    <ul className="audit">
      {logs.map((log) => (
        <li key={log.id} className={`audit-item ${log.status === "FAIL" ? "fail" : "pass"}`}>
          <div className="audit-head">
            <span className="stage-tag">{log.stage}</span>
            {log.vendor && <span className="vendor-tag">{log.vendor}</span>}
            <span className={`status-tag ${log.status.toLowerCase()}`}>{log.status}</span>
          </div>
          <div className="audit-msg">{log.message}</div>
        </li>
      ))}
    </ul>
  );
}
