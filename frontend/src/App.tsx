import { useState } from "react";
import { ApplyWizard } from "./components/ApplyWizard";
import { OpsDashboard } from "./components/OpsDashboard";

type Tab = "apply" | "ops";

export function App() {
  const [tab, setTab] = useState<Tab>("apply");

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo">🏦</span>
          <div>
            <h1>InstaLoan</h1>
            <p>10-minute instant personal loan · Loan Origination System</p>
          </div>
        </div>
        <nav className="tabs">
          <button className={tab === "apply" ? "active" : ""} onClick={() => setTab("apply")}>
            New Application
          </button>
          <button className={tab === "ops" ? "active" : ""} onClick={() => setTab("ops")}>
            Ops Dashboard
          </button>
        </nav>
      </header>

      <main className="content">
        {tab === "apply" ? <ApplyWizard /> : <OpsDashboard />}
      </main>

      <footer className="footer">
        Demo LOS · mock vendor integrations (Karza, Posidex, Hunter, Razorpay, Leegality, Netcore)
      </footer>
    </div>
  );
}
