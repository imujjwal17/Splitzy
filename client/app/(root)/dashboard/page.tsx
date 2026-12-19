"use client";

import {
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  ReceiptText,
  Plus,
} from "lucide-react";

import RecentTransactions from "@/components/recentTransactions";
import FriendBalances from "@/components/FriendBalances";

const overview = [
  {
    title: "Total balance",
    amount: "—",
    icon: Wallet,
    background: "#E1E8D7",
    color: "#3E4A22",
  },
  {
    title: "You owe",
    amount: "—",
    icon: ArrowUpRight,
    background: "#F0E2D2",
    color: "#8B5E3C",
  },
  {
    title: "You're owed",
    amount: "—",
    icon: ArrowDownLeft,
    background: "#E9EDE2",
    color: "#3E4A22",
  },
  {
    title: "Expenses",
    amount: "—",
    icon: ReceiptText,
    background: "#F4EFE5",
    color: "#75654D",
  },
];

export default function DashboardPage() {
  return (
    <div className="splitzy-dashboard">
      <header className="dashboard-header">
        <h1>Overview</h1>

        <button
          type="button"
          className="dashboard-primary-button"
          disabled
          title="Expense management is coming soon"
        >
          <Plus size={18} />
          Add expense
        </button>
      </header>

      <div className="dashboard-overview">
        {overview.map((item) => {
          const Icon = item.icon;

          return (
            <article
              key={item.title}
              className="overview-card border-beam"
              style={{
                background: item.background,
                color: item.color,
              }}
            >
              <div className="overview-card-top">
                <span>{item.title}</span>
                <Icon size={20} strokeWidth={1.6} />
              </div>

              <div className="overview-amount">
                {item.amount}
              </div>

              <p>Not available yet</p>
            </article>
          );
        })}
      </div>

      <div className="dashboard-panels">
        <RecentTransactions />
        <FriendBalances />
      </div>
    </div>
  );
}