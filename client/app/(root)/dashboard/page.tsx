"use client";

import {
  useEffect,
  useState,
} from "react";

import { useRouter } from "next/navigation";
import axios from "axios";

import {
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  ReceiptText,
  Plus,
  RefreshCw,
  Loader2,
  AlertCircle,
} from "lucide-react";

import RecentTransactions from "@/components/recentTransactions";
import FriendBalances from "@/components/FriendBalances";
import QuickExpense from "@/components/QuickExpense";

import { getDashboardBalances } from "@/api/balances";

import {
  formatMoney,
  formatSignedMoney,
} from "@/lib/currency";

import type { DashboardData } from "@/types/dashboard";

export default function DashboardPage() {
  const router = useRouter();

  const [data, setData] =
    useState<DashboardData | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expenseOpen, setExpenseOpen] = useState(false);

  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;

    void getDashboardBalances()
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err) => {
        if (!active) return;

        if (
          axios.isAxiosError(err) &&
          err.response?.status === 401
        ) {
          localStorage.removeItem("splitzy_token");
          setData(null);
          router.replace("/login");
          return;
        }

        setError("Unable to load your dashboard.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [router, revision]);

  function refreshDashboard() {
    setLoading(true);
    setError("");
    setRevision((value) => value + 1);
  }

  const overview = [
    {
      title: "Total balance",
      amount: data
        ? formatSignedMoney(data.totalBalancePaise)
        : "\u2014",
      icon: Wallet,
      background: "#E1E8D7",
      color: "#3E4A22",
      description: data
        ? `Across ${data.groupCount} ${
            data.groupCount === 1 ? "group" : "groups"
          }`
        : "Net balance",
    },
    {
      title: "You owe",
      amount: data
        ? formatMoney(data.youOwePaise)
        : "\u2014",
      icon: ArrowUpRight,
      background: "#F0E2D2",
      color: "#8B5E3C",
      description: "Outstanding payments",
    },
    {
      title: "You're owed",
      amount: data
        ? formatMoney(data.youAreOwedPaise)
        : "\u2014",
      icon: ArrowDownLeft,
      background: "#E9EDE2",
      color: "#3E4A22",
      description: "To receive",
    },
    {
      title: "Expenses",
      amount: data
        ? data.expenseCount.toLocaleString("en-IN")
        : "\u2014",
      icon: ReceiptText,
      background: "#F4EFE5",
      color: "#75654D",
      description: "Expenses involving you",
    },
  ];

  return (
    <div className="splitzy-dashboard">
      {expenseOpen && (
        <QuickExpense
          onClose={() => setExpenseOpen(false)}
          onSaved={() => {
            setExpenseOpen(false);
            refreshDashboard();
          }}
        />
      )}
      <header className="dashboard-header">
        <h1>Overview</h1>

        <div className="dashboard-header-actions">
          <button
            type="button"
            className="dashboard-refresh-button"
            onClick={refreshDashboard}
            disabled={loading}
            title="Refresh dashboard"
            aria-label="Refresh dashboard"
          >
            <RefreshCw
              size={18}
              className={
                loading ? "dashboard-spin" : ""
              }
            />
          </button>

          <button
            type="button"
            className="dashboard-primary-button"
            onClick={() => setExpenseOpen(true)}
          >
            <Plus size={18} />
            Add expense
          </button>
        </div>
      </header>

      {error && (
        <div className="dashboard-error" role="alert">
          <AlertCircle size={20} />

          <div>
            <strong>{error}</strong>

            <p>
              {data
                ? "Showing your last loaded balances."
                : "Check your connection and try again."}
            </p>
          </div>

          <button
            type="button"
            onClick={refreshDashboard}
            disabled={loading}
          >
            Retry
          </button>
        </div>
      )}

      <div
        className="dashboard-overview"
        aria-busy={loading}
      >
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
                {loading && !data ? (
                  <span className="dashboard-skeleton" />
                ) : (
                  item.amount
                )}
              </div>

              <p>{item.description}</p>
            </article>
          );
        })}
      </div>

      {loading && !data ? (
        <div
          className="dashboard-loading"
          role="status"
        >
          <Loader2
            size={24}
            className="dashboard-spin"
          />
          Loading your expenses...
        </div>
      ) : data ? (
        <div className="dashboard-panels">
          <RecentTransactions
            expenses={data.recentExpenses}
          />

          <FriendBalances
            balances={data.counterpartyBalances}
          />
        </div>
      ) : null}
    </div>
  );
}


