import { ReceiptText } from "lucide-react";

export default function RecentTransactions() {
  return (
    <section className="dashboard-panel border-beam">
      <h2>Recent expenses</h2>

      <div className="dashboard-empty">
        <div className="empty-icon">
          <ReceiptText size={26} strokeWidth={1.5} />
        </div>

        <h3>Nothing to show yet</h3>

        <p>Your expenses will appear here.</p>
      </div>
    </section>
  );
}