import Link from "next/link";

import {
  ReceiptText,
  ArrowUpRight,
} from "lucide-react";

import { formatMoney } from "@/lib/currency";

import type { RecentExpense } from "@/types/dashboard";

interface Props {
  expenses: RecentExpense[];
}

const dateFormatter = new Intl.DateTimeFormat(
  "en-IN",
  {
    day: "numeric",
    month: "short",
  }
);

export default function RecentTransactions({
  expenses,
}: Props) {
  return (
    <section className="dashboard-panel border-beam">
      <div className="dashboard-panel-heading">
        <h2>Recent expenses</h2>

        <span className="dashboard-count">
          {expenses.length}
        </span>
      </div>

      {expenses.length === 0 ? (
        <div className="dashboard-empty">
          <div className="empty-icon">
            <ReceiptText
              size={26}
              strokeWidth={1.5}
            />
          </div>

          <h3>Nothing to show yet</h3>
          <p>Your expenses will appear here.</p>
        </div>
      ) : (
        <div className="dashboard-record-list">
          {expenses.map((expense) => (
            <Link
              key={expense._id}
              href={`/groups/${expense.groupId}`}
              className="dashboard-record-row"
            >
              <div className="dashboard-record-icon">
                <ReceiptText
                  size={20}
                  strokeWidth={1.6}
                />
              </div>

              <div className="dashboard-record-info">
                <h3>{expense.title}</h3>

                <p>
                  {expense.groupName}
                  {" \u00b7 "}
                  {dateFormatter.format(
                    new Date(expense.expenseDate)
                  )}
                </p>

                <span>
                  Paid by{" "}
                  {expense.paidBy?.fullname ??
                    "Unknown member"}
                </span>
              </div>

              <div className="dashboard-record-amount">
                <strong>
                  {formatMoney(expense.amountPaise)}
                </strong>

                <span>
                  Your share:{" "}
                  {formatMoney(expense.yourSharePaise)}
                </span>
              </div>

              <ArrowUpRight
                size={15}
                className="dashboard-record-arrow"
              />
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}