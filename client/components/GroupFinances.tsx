"use client";

import {
  useEffect,
  useState,
} from "react";

import { useRouter } from "next/navigation";
import axios from "axios";
import ExpenseDrawer from "@/components/ExpenseDrawer";
import SettlementDrawer from "@/components/SettlementDrawer";
import SettlementHistory from "@/components/SettlementHistory";
import type { SuggestedSettlement } from "@/types/expenses";
import ExpenseDetailsDrawer from "@/components/ExpenseDetailsDrawer";
import type { Person } from "@/types/dashboard";

import {
  Wallet,
  ArrowUpDown,
  ArrowRight,
  ReceiptText,
  RefreshCw,
  Loader2,
  Plus,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
} from "lucide-react";

import { getGroupBalances } from "@/api/balances";
import { getGroupExpenses } from "@/api/expenses";

import {
  formatMoney,
  formatSignedMoney,
} from "@/lib/currency";

import type {
  GroupFinancialData,
  GroupExpense,
} from "@/types/expenses";

interface Props {
  groupId: string;
  userId: string;
  memberCount: number;
}

const PAGE_SIZE = 20;

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function initials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0])
      .join("")
      .toUpperCase() || "?"
  );
}

export default function GroupFinances({
  groupId,
  userId,
  memberCount,
}: Props) {
  const router = useRouter();

  const [data, setData] =
    useState<GroupFinancialData | null>(null);

  const [expenses, setExpenses] =
    useState<GroupExpense[]>([]);

  const [page, setPage] = useState(1);

  const [selectedSettlement, setSelectedSettlement] =
    useState<SuggestedSettlement | null>(null);

  const [settlementRevision, setSettlementRevision] =
    useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedExpenseId, setSelectedExpenseId] =
    useState<string | null>(null);
  const [financeRevision, setFinanceRevision] = useState(0);

  const [requestState, setRequestState] = useState<{
    key: string;
    error: string;
  } | null>(null);

  const requestKey = JSON.stringify([
    groupId, page, memberCount, financeRevision,
  ]);

  const loading = requestState?.key !== requestKey;

  const error =
    requestState?.key === requestKey ? requestState.error : "";

  useEffect(() => {
    let active = true;

    void Promise.all([
      getGroupBalances(groupId),
      getGroupExpenses(groupId, page, PAGE_SIZE),
    ])
      .then(([balances, expenseResult]) => {
        if (!active) return;

        setData(balances);
        setExpenses(expenseResult.expenses ?? []);
        setRequestState({ key: requestKey, error: "" });
      })
      .catch((err) => {
        if (!active) return;

        if (
          axios.isAxiosError(err) &&
          err.response?.status === 401
        ) {
          localStorage.removeItem("splitzy_token");
          setData(null);
          setExpenses([]);
          router.replace("/login");
          return;
        }

        setRequestState({
          key: requestKey,
          error: "Unable to load group finances.",
        });
      });

    return () => {
      active = false;
    };
  }, [groupId, page, router, requestKey]);

  function loadFinances() {
    setFinanceRevision((value) => value + 1);
  }

  function refreshSettlements() {
    setSettlementRevision((value) => value + 1);
    void loadFinances();
  }

  function handleSettlementSaved() {
    setSelectedSettlement(null);
    refreshSettlements();
  }

  const members = (data?.balances ?? [])
    .map((balance) => balance.user)
    .filter((user): user is Person => user !== null);

  function handleExpenseSaved() {
    setDrawerOpen(false);

    if (page !== 1) {
      setPage(1);
    } else {
      void loadFinances();
    }
  }

  const yourBalance =
    data?.yourBalance?.netBalancePaise ?? 0;

  const totalPages = Math.max(
    1,
    Math.ceil((data?.expenseCount ?? 0) / PAGE_SIZE)
  );

  return (
    <div className="group-finances">
      {selectedSettlement && data && (
        <SettlementDrawer
          groupId={groupId}
          groupName={data.groupName}
          settlement={selectedSettlement}
          onClose={() => setSelectedSettlement(null)}
          onSaved={handleSettlementSaved}
        />
      )}
      {selectedExpenseId && (
        <ExpenseDetailsDrawer
          key={selectedExpenseId}
          expenseId={selectedExpenseId}
          onClose={() => setSelectedExpenseId(null)}
          onSaved={() => {
            setSelectedExpenseId(null);
            void loadFinances();
          }}
        />
      )}
      {drawerOpen && data && (
        <ExpenseDrawer
          groupId={groupId}
          groupName={data.groupName}
          members={members}
          userId={userId}
          onClose={() => setDrawerOpen(false)}
          onSaved={handleExpenseSaved}
        />
      )}
      <div className="group-finance-toolbar">
        <h2>Group finances</h2>

        <button
          type="button"
          className="dashboard-refresh-button"
          onClick={refreshSettlements}
          disabled={loading}
          aria-label="Refresh group finances"
          title="Refresh finances"
        >
          <RefreshCw
            size={18}
            className={loading ? "dashboard-spin" : ""}
          />
        </button>
      </div>

      {error && (
        <div className="dashboard-error" role="alert">
          <div>
            <strong>{error}</strong>
            <p>
              {data
                ? "Showing last loaded financial data."
                : "Please check your connection."}
            </p>
          </div>

          <button
            onClick={refreshSettlements}
            disabled={loading}
          >
            Retry
          </button>
        </div>
      )}

      {loading && !data ? (
        <div className="dashboard-loading" role="status">
          <Loader2
            size={24}
            className="dashboard-spin"
          />
          Loading group finances...
        </div>
      ) : data ? (
        <>
          <div className="group-detail-stats">
            <div className="group-detail-stat border-beam">
              <div>
                <span>Total expenses</span>
                <Wallet size={21} />
              </div>

              <strong>
                {formatMoney(data.totalExpensesPaise)}
              </strong>

              <p>
                {data.expenseCount}{" "}
                {data.expenseCount === 1
                  ? "expense"
                  : "expenses"}
              </p>
            </div>

            <div className="group-detail-stat sand border-beam">
              <div>
                <span>Your balance</span>
                <ArrowUpDown size={21} />
              </div>

              <strong>
                {formatSignedMoney(yourBalance)}
              </strong>

              <p>
                {yourBalance < 0
                  ? "You owe"
                  : yourBalance > 0
                    ? "You are owed"
                    : "All balanced"}
              </p>
            </div>
          </div>

          <div className="group-finance-grid">
            <section className="group-detail-panel border-beam">
              <div className="group-panel-heading">
                <h2>Member balances</h2>
                <span className="dashboard-count">
                  {data.balances.length}
                </span>
              </div>

              <div className="dashboard-record-list">
                {data.balances.map((balance, index) => {
                  const name =
                    balance.user?.fullname ??
                    "Unknown member";

                  return (
                    <div
                      className="dashboard-record-row"
                      key={balance.userId}
                    >
                      <div
                        className="dashboard-person-avatar"
                        style={{
                          background:
                            index % 2 === 0
                              ? "#D5DFC7"
                              : "#E8D9C1",
                        }}
                      >
                        {initials(name)}
                      </div>

                      <div className="dashboard-record-info">
                        <h3>
                          {name}
                          {balance.userId === userId
                            ? " (you)"
                            : ""}
                        </h3>

                        <p>
                          Paid{" "}
                          {formatMoney(
                            balance.totalPaidPaise
                          )}
                        </p>

                        <p>
                          Share{" "}
                          {formatMoney(
                            balance.totalSharePaise
                          )}
                        </p>

                        {balance.settlementSentPaise > 0 && (
                          <p className="member-settlement-label">
                            Settled out{" "}
                            {formatMoney(
                              balance.settlementSentPaise
                            )}
                          </p>
                        )}

                        {balance.settlementReceivedPaise > 0 && (
                          <p className="member-settlement-label">
                            Received{" "}
                            {formatMoney(
                              balance.settlementReceivedPaise
                            )}
                          </p>
                        )}
                      </div>

                      <div
                        className={`dashboard-record-amount ${
                          balance.netBalancePaise < 0
                            ? "dashboard-debt"
                            : "dashboard-credit"
                        }`}
                      >
                        <strong>
                          {formatSignedMoney(
                            balance.netBalancePaise
                          )}
                        </strong>

                        <span>
                          {balance.netBalancePaise < 0
                            ? "Owes"
                            : balance.netBalancePaise > 0
                              ? "Gets back"
                              : "Settled"}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="group-detail-panel border-beam">
              <div className="group-panel-heading">
                <h2>Suggested settlements</h2>
              </div>

              {data.settlements.length === 0 ? (
                <div className="group-expenses-empty">
                  <div className="group-expenses-icon">
                    <CheckCircle2 size={28} />
                  </div>

                  <h3>All caught up!</h3>
                  <p>No outstanding group balances.</p>
                </div>
              ) : (
                <div className="group-settlement-list">
                  {data.settlements.map((settlement) => (
                    <div
                      className="group-settlement-card"
                      key={`${settlement.fromUserId}-${settlement.toUserId}`}
                    >
                      <div className="group-settlement-flow">
                        <div className="group-settlement-person">
                          <div className="dashboard-person-avatar">
                            {initials(
                              settlement.fromUser?.fullname ??
                                "Unknown"
                            )}
                          </div>

                          <span>
                            {settlement.fromUserId === userId
                              ? "You"
                              : settlement.fromUser?.fullname ??
                                "Unknown member"}
                          </span>
                        </div>

                        <div className="group-settlement-value">
                          <strong>
                            {formatMoney(
                              settlement.amountPaise
                            )}
                          </strong>

                          <ArrowRight size={22} />
                        </div>

                        <div className="group-settlement-person">
                          <div className="dashboard-person-avatar">
                            {initials(
                              settlement.toUser?.fullname ??
                                "Unknown"
                            )}
                          </div>

                          <span>
                            {settlement.toUserId === userId
                              ? "You"
                              : settlement.toUser?.fullname ??
                                "Unknown member"}
                          </span>
                        </div>
                      </div>

                      <p>Suggested payment - not yet recorded</p>

                      {settlement.fromUserId === userId && (
                        <button
                          type="button"
                          className="group-record-settlement"
                          disabled={loading || Boolean(error)}
                          onClick={() =>
                            setSelectedSettlement(settlement)
                          }
                        >
                          Record settlement
                          <ArrowRight size={16} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <SettlementHistory
            key={groupId}
            groupId={groupId}
            userId={userId}
            totalSettledPaise={data.totalSettledPaise}
            settlementCount={data.settlementCount}
            revision={settlementRevision}
            onChanged={refreshSettlements}
          />

          <section
            className="group-detail-panel border-beam"
            aria-busy={loading}
          >
            <div className="group-panel-heading">
              <h2>Group expenses</h2>

              <button
                className="group-secondary-button"
                disabled={loading || members.length === 0 || members.length !== memberCount} onClick={() => setDrawerOpen(true)}
              >
                <Plus size={16} />
                Add expense
              </button>
            </div>

            {loading ? (
              <div className="dashboard-loading">
                <Loader2
                  size={22}
                  className="dashboard-spin"
                />
                Loading expenses...
              </div>
            ) : expenses.length === 0 ? (
              <div className="group-expenses-empty">
                <div className="group-expenses-icon">
                  <ReceiptText size={30} />
                </div>

                <h3>Nothing to split yet.</h3>
                <p>Group expenses will appear here.</p>
              </div>
            ) : (
              <div className="dashboard-record-list">
                {expenses.map((expense) => {
                  const yourShare =
                    expense.splits.find((split) => {
                      const id =
                        typeof split.userId === "string"
                          ? split.userId
                          : split.userId?._id;

                      return id === userId;
                    })?.amountPaise ?? 0;

                  return (
                    <div
                      className="dashboard-record-row"
                      key={expense._id}
                    >
                      <div className="dashboard-record-icon">
                        <ReceiptText size={21} />
                      </div>

                      <div className="dashboard-record-info">
                        <h3>
  <button
    type="button"
    className="expense-title-button"
    onClick={() => setSelectedExpenseId(expense._id)}
  >
    {expense.title}
  </button>
</h3>

                        <p>
                          Paid by{" "}
                          {expense.paidBy?._id === userId
                            ? "you"
                            : expense.paidBy?.fullname ??
                              "Unknown member"}
                        </p>

                        <span>
                          {dateFormatter.format(
                            new Date(expense.expenseDate)
                          )}
                          {" \u00b7 "}
                          {expense.splitType} split
                        </span>
                      </div>

                      <div className="dashboard-record-amount">
                        <strong>
                          {formatMoney(expense.amountPaise)}
                        </strong>

                        <span>
                          Your share:{" "}
                          {formatMoney(yourShare)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {totalPages > 1 && (
              <div className="group-expense-pagination">
                <button
                  className="group-secondary-button"
                  disabled={loading || page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  <ChevronLeft size={16} />
                  Previous
                </button>

                <span>
                  Page {page} of {totalPages}
                </span>

                <button
                  className="group-secondary-button"
                  disabled={loading || page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}




