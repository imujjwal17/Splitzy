import { Users, ArrowRight } from "lucide-react";
import Link from "next/link";

export default function FriendBalances() {
  return (
    <section className="dashboard-panel">
      <h2>Friend balances</h2>

      <div className="dashboard-empty">
        <div className="empty-icon">
          <Users size={26} strokeWidth={1.5} />
        </div>

        <h3>Nothing to show yet</h3>

        <p>Manage balances with your friends.</p>

        <Link href="/friends" className="dashboard-text-link">
          View friends
          <ArrowRight size={15} />
        </Link>
      </div>
    </section>
  );
}