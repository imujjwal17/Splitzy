"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  Wallet,
  ArrowUpRight,
  ReceiptText,
  Plus,
  Search,
  RefreshCw,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ArrowUpRightFromSquare,
  AlertCircle,
  SlidersHorizontal,
} from "lucide-react";

import QuickExpense from "@/components/QuickExpense";
import ExpenseDetailsDrawer from "@/components/ExpenseDetailsDrawer";
import { getAllExpenses } from "@/api/expenses";
import { formatMoney } from "@/lib/currency";
import type { ExpenseHistoryData } from "@/types/expenseHistory";

const PAGE_SIZE = 10;

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export default function ExpensesPage() {
  const router = useRouter();

  const [data, setData] =
    useState<ExpenseHistoryData | null>(null);

  const [requestState, setRequestState] = useState<{
    key: string;
    error: string;
  } | null>(null);
  const [query, setQuery] = useState("");
  const [groupId, setGroupId] = useState("");
  const [splitType, setSplitType] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [selectedExpenseId, setSelectedExpenseId] =
    useState<string | null>(null);

  const invalidDates = Boolean(from && to && from > to);

  const requestKey = JSON.stringify([
    query, groupId, splitType, from, to, page, revision,
  ]);

  const loading =
    !invalidDates && requestState?.key !== requestKey;

  const error =
    requestState?.key === requestKey ? requestState.error : "";

  useEffect(() => {
    if (invalidDates) return;

    let active = true;

    const timer = window.setTimeout(async () => {
      try {
        const result = await getAllExpenses({
          page,
          limit: PAGE_SIZE,
          q: query.trim() || undefined,
          groupId: groupId || undefined,
          splitType: splitType || undefined,
          from: from
            ? new Date(`${from}T00:00:00`).toISOString()
            : undefined,
          to: to
            ? new Date(`${to}T23:59:59.999`).toISOString()
            : undefined,
        });

        if (!active) return;

        if (page > Math.max(1, result.totalPages)) {
          setPage(Math.max(1, result.totalPages));
          return;
        }

        setData(result);
        setRequestState({ key: requestKey, error: "" });
      } catch (err) {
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

        setRequestState({
          key: requestKey,
          error: "Unable to load your expenses.",
        });
      }
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [
    query,
    groupId,
    splitType,
    from,
    to,
    page,
    router,
    invalidDates,
    requestKey,
  ]);

  function refresh() {
    setRevision((value) => value + 1);
  }

  function clearFilters() {
    setQuery("");
    setGroupId("");
    setSplitType("");
    setFrom("");
    setTo("");
    setPage(1);
  }

  const hasFilters = Boolean(
    query || groupId || splitType || from || to
  );

  const cards = [
    {
      label: "Group spending",
      value: data?.summary.totalExpensesPaise,
      icon: Wallet,
      background: "#E1E8D7",
      color: "#3E4A22",
    },
    {
      label: "You paid",
      value: data?.summary.totalPaidPaise,
      icon: ArrowUpRight,
      background: "#F0E2D2",
      color: "#8B5E3C",
    },
    {
      label: "Your share",
      value: data?.summary.totalSharePaise,
      icon: ReceiptText,
      background: "#E9EDE2",
      color: "#3E4A22",
    },
  ];

  return (
    <div className="expense-history-page">
      {selectedExpenseId && (
        <ExpenseDetailsDrawer
          key={selectedExpenseId}
          expenseId={selectedExpenseId}
          onClose={() => setSelectedExpenseId(null)}
          onSaved={() => {
            setSelectedExpenseId(null);
            refresh();
          }}
        />
      )}
      {expenseOpen && (
        <QuickExpense
          onClose={() => setExpenseOpen(false)}
          onSaved={() => {
            setExpenseOpen(false);
            setPage(1);
            refresh();
          }}
        />
      )}

      <header className="dashboard-header">
        <div>
          <h1>Your expenses.</h1>
          <p className="expense-history-subtitle">
            Every little thing adds up.
          </p>
        </div>

        <div className="dashboard-header-actions">
          <button
            type="button"
            className="dashboard-refresh-button"
            onClick={refresh}
            disabled={loading || invalidDates}
            aria-label="Refresh expenses"
          >
            <RefreshCw
              size={18}
              className={loading ? "dashboard-spin" : ""}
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

      <div
        className="expense-history-stats"
        aria-busy={loading}
      >
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <article
              key={card.label}
              className="overview-card border-beam"
              style={{
                background: card.background,
                color: card.color,
              }}
            >
              <div className="overview-card-top">
                <span>{card.label}</span>
                <Icon size={21} strokeWidth={1.6} />
              </div>

              <div className="overview-amount">
                {loading && !data ? (
                  <span className="dashboard-skeleton" />
                ) : card.value === undefined ? (
                  "\u2014"
                ) : (
                  formatMoney(card.value)
                )}
              </div>

              <p>
                {loading || error || invalidDates
                  ? "Last loaded totals"
                  : hasFilters
                    ? "Matching expenses"
                    : "Across your groups"}
              </p>
            </article>
          );
        })}
      </div>

      <section className="expense-history-panel border-beam">
        <div className="expense-history-heading">
          <div>
            <h2>Expense history</h2>
            <p>Keep track of every shared expense.</p>
          </div>

          <span className="dashboard-count">
            {loading ? "Loading..." : `${data?.count ?? 0} expenses`}
          </span>
        </div>

        <div className="expense-history-search">
          <Search size={19} />

          <input
            type="search"
            value={query}
            maxLength={100}
            placeholder="Search expenses..."
            aria-label="Search expenses"
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
          />
        </div>

        <div className="expense-history-filter-heading">
          <SlidersHorizontal size={15} />
          Filters

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="expense-history-clear"
            >
              Clear all
            </button>
          )}
        </div>

        <div className="expense-history-filters">
          <label>
            Group
            <select
              value={groupId}
              onChange={(event) => {
                setGroupId(event.target.value);
                setPage(1);
              }}
            >
              <option value="">All groups</option>

              {data?.groups.map((group) => (
                <option key={group._id} value={group._id}>
                  {group.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            Split method
            <select
              value={splitType}
              onChange={(event) => {
                setSplitType(event.target.value);
                setPage(1);
              }}
            >
              <option value="">All split types</option>
              <option value="equal">Equal</option>
              <option value="exact">Exact</option>
              <option value="percentage">Percentage</option>
            </select>
          </label>

          <label>
            From
            <input
              type="date"
              value={from}
              onChange={(event) => {
                setFrom(event.target.value);
                setPage(1);
              }}
            />
          </label>

          <label>
            To
            <input
              type="date"
              value={to}
              onChange={(event) => {
                setTo(event.target.value);
                setPage(1);
              }}
            />
          </label>
        </div>

        {invalidDates ? (
          <div className="expense-history-empty" role="alert">
            <AlertCircle size={30} />
            <h3>Invalid date range</h3>
            <p>The end date must be after or equal to the start date.</p>
          </div>
        ) : error ? (
          <div className="expense-history-empty" role="alert">
            <AlertCircle size={30} />
            <h3>{error}</h3>

            <button
              className="dashboard-primary-button"
              onClick={refresh}
            >
              Try again
            </button>
          </div>
        ) : loading ? (
          <div className="dashboard-loading" role="status">
            <Loader2 size={24} className="dashboard-spin" />
            Loading expenses...
          </div>
        ) : !data?.expenses.length ? (
          <div className="expense-history-empty">
            <ReceiptText size={34} strokeWidth={1.5} />
            <h3>
              {hasFilters
                ? "No matching expenses"
                : "Nothing to split yet"}
            </h3>

            <p>
              {hasFilters
                ? "Try changing your filters."
                : "Add your first shared expense."}
            </p>

            <button
              className="dashboard-primary-button"
              onClick={
                hasFilters
                  ? clearFilters
                  : () => setExpenseOpen(true)
              }
            >
              {hasFilters ? "Clear filters" : "Add expense"}
            </button>
          </div>
        ) : (
          <>
            <div className="expense-history-list">
              {data.expenses.map((expense) => (
                <article
                  key={expense._id}
                  className="expense-history-row"
                >
                  <div className="expense-history-icon">
                    <ReceiptText size={21} strokeWidth={1.6} />
                  </div>

                  <div className="expense-history-info">
                    <h3>
                      <button
                        type="button"
                        className="expense-title-button"
                        onClick={() =>
                          setSelectedExpenseId(expense._id)
                        }
                      >
                        {expense.title}
                      </button>
                    </h3>

                    <p>
                      {expense.groupName} &middot;{" "}
                      {dateFormatter.format(
                        new Date(expense.expenseDate)
                      )}
                    </p>

                    <small>
                      Paid by {expense.paidBy?.fullname ?? "Unknown"}
                    </small>
                  </div>

                  <span
                    className={`expense-split-tag ${expense.splitType}`}
                  >
                    {expense.splitType}
                  </span>

                  <div className="expense-history-amount">
                    <strong>
                      {formatMoney(expense.amountPaise)}
                    </strong>

                    <small>
                      Your share:{" "}
                      {formatMoney(expense.yourSharePaise)}
                    </small>
                  </div>

                  <Link
                    href={`/groups/${expense.groupId}`}
                    className="expense-history-link"
                    title="Open group"
                    aria-label={`Open ${expense.groupName}`}
                  >
                    <ArrowUpRightFromSquare size={17} />
                  </Link>
                </article>
              ))}
            </div>

            <div className="expense-history-pagination">
              <span>
                Showing {(page - 1) * PAGE_SIZE + 1}
                {" - "}
                {Math.min(page * PAGE_SIZE, data.count)}
                {" of "}
                {data.count}
              </span>

              <div>
                <button
                  type="button"
                  disabled={page <= 1}
                  aria-label="Previous page"
                  onClick={() => setPage((value) => value - 1)}
                >
                  <ChevronLeft size={18} />
                </button>

                <span>
                  {page} / {Math.max(1, data.totalPages)}
                </span>

                <button
                  type="button"
                  disabled={page >= data.totalPages}
                  aria-label="Next page"
                  onClick={() => setPage((value) => value + 1)}
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}


