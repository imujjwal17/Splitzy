"use client";

import { useEffect, useRef, useState } from "react";
import axios from "axios";

import {
  X,
  ReceiptText,
  Pencil,
  Trash2,
  Loader2,
  AlertCircle,
} from "lucide-react";

import ExpenseDrawer from "@/components/ExpenseDrawer";

import {
  getExpenseById,
  deleteExpense,
} from "@/api/expenses";

import { getGroups } from "@/api/groups";
import { getCurrentUser } from "@/api/auth";
import { formatMoney } from "@/lib/currency";

import type { Person } from "@/types/dashboard";
import type { GroupExpense } from "@/types/expenses";

interface Props {
  expenseId: string;
  onClose: () => void;
  onSaved: () => void;
}

interface Group {
  _id: string;
  name: string;
  members: Person[];
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export default function ExpenseDetailsDrawer({
  expenseId,
  onClose,
  onSaved,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const deletingRef = useRef(false);

  const [expense, setExpense] =
    useState<GroupExpense | null>(null);

  const [group, setGroup] =
    useState<Group | null>(null);

  const [userId, setUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!editing && dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) dialog.close();
    };
  }, [editing]);

  useEffect(() => {
    let active = true;

    async function loadDetails() {
      setLoading(true);
      setError("");

      try {
        const token = localStorage.getItem("splitzy_token");

        if (!token) {
          window.location.replace("/login");
          return;
        }

        const [result, groupResult, user] =
          await Promise.all([
            getExpenseById(expenseId),
            getGroups(),
            getCurrentUser(token),
          ]);

        if (!active) return;

        const record = result.expense ?? result;

        const selectedGroup = groupResult.groups.find(
          (item: Group) => item._id === record.groupId
        );

        if (!selectedGroup) {
          throw new Error("Group unavailable");
        }

        const id = user._id ?? user.id;

        if (!id) {
          throw new Error("User unavailable");
        }

        setExpense(record);
        setGroup(selectedGroup);
        setUserId(id);
      } catch (err) {
        if (!active) return;

        if (
          axios.isAxiosError(err) &&
          err.response?.status === 401
        ) {
          localStorage.removeItem("splitzy_token");
          window.location.replace("/login");
          return;
        }

        setError("Unable to load expense details.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadDetails();

    return () => {
      active = false;
    };
  }, [expenseId, attempt]);

  const canEdit = Boolean(
    userId && expense?.createdBy?._id === userId
  );

  const yourShare = expense?.splits.find((split) => {
    const id =
      typeof split.userId === "string"
        ? split.userId
        : split.userId?._id;

    return id === userId;
  })?.amountPaise ?? 0;

  function requestClose() {
    if (!deletingRef.current) {
      onClose();
    }
  }

  async function handleDelete() {
    if (
      !expense ||
      !canEdit ||
      !confirmDelete ||
      deletingRef.current
    ) {
      return;
    }

    deletingRef.current = true;
    setDeleting(true);
    setError("");

    try {
      await deleteExpense(expense._id);
    } catch (err) {
      if (
        axios.isAxiosError(err) &&
        err.response?.status === 401
      ) {
        localStorage.removeItem("splitzy_token");
        window.location.replace("/login");
        return;
      }

      setError(
        axios.isAxiosError(err)
          ? err.response?.data?.message ||
              "Unable to delete expense."
          : "Unable to delete expense."
      );

      deletingRef.current = false;
      setDeleting(false);
      return;
    }

    deletingRef.current = false;
    setDeleting(false);

    onSaved();
    onClose();
  }

  if (editing && expense && group && canEdit) {
    return (
      <ExpenseDrawer
        initialExpense={expense}
        groupId={group._id}
        groupName={group.name}
        members={group.members}
        userId={userId}
        onClose={onClose}
        onSaved={onSaved}
      />
    );
  }

  return (
    <dialog
      ref={dialogRef}
      className="expense-drawer"
      aria-labelledby="expense-details-title"
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
    >
      <div className="expense-drawer-form">
        <header className="expense-drawer-header">
          <div className="expense-drawer-heading">
            <div className="expense-drawer-icon">
              <ReceiptText size={23} strokeWidth={1.6} />
            </div>

            <div>
              <h2 id="expense-details-title">
                {expense?.title ?? "Expense details"}
              </h2>

              <p>
                {group?.name ?? "Shared expense"}
              </p>
            </div>
          </div>

          <button
            type="button"
            className="expense-close-button"
            onClick={requestClose}
            disabled={deleting}
            aria-label="Close expense details"
          >
            <X size={21} />
          </button>
        </header>

        <div className="expense-drawer-body expense-details-body">
          {error && (
            <div className="expense-details-error" role="alert">
              <AlertCircle size={19} />
              <span>{error}</span>

              {!expense && (
                <button
                  type="button"
                  onClick={() => setAttempt((value) => value + 1)}
                >
                  Retry
                </button>
              )}
            </div>
          )}

          {loading ? (
            <div className="dashboard-loading" role="status">
              <Loader2 size={24} className="dashboard-spin" />
              Loading expense...
            </div>
          ) : expense ? (
            <>
              <section className="expense-details-total">
                <span>Total expense</span>

                <strong>
                  {formatMoney(expense.amountPaise)}
                </strong>

                <p>
                  Paid by{" "}
                  {expense.paidBy?._id === userId
                    ? "you"
                    : expense.paidBy?.fullname ?? "Unknown"}
                </p>

                <small>
                  {dateFormatter.format(
                    new Date(expense.expenseDate)
                  )}
                </small>
              </section>

              <div className="expense-details-stats">
                <article>
                  <span>Your share</span>
                  <strong>{formatMoney(yourShare)}</strong>
                </article>

                <article>
                  <span>Split method</span>
                  <strong className="expense-details-method">
                    {expense.splitType}
                  </strong>
                </article>
              </div>

              {expense.description && (
                <section className="expense-details-description">
                  <h3>Description</h3>
                  <p>{expense.description}</p>
                </section>
              )}

              <section className="expense-details-breakdown">
                <div className="expense-details-section-heading">
                  <h3>Split breakdown</h3>

                  <span className="dashboard-count">
                    {expense.splits.length} participants
                  </span>
                </div>

                {expense.splits.map((split, index) => {
                  const id =
                    typeof split.userId === "string"
                      ? split.userId
                      : split.userId?._id;

                  const person =
                    group?.members.find(
                      (member) => member._id === id
                    ) ??
                    (
                      typeof split.userId === "object"
                        ? split.userId
                        : null
                    );

                  const name = person?.fullname ?? "Unknown member";

                  const percentage =
                    expense.amountPaise > 0
                      ? (split.amountPaise / expense.amountPaise) * 100
                      : 0;

                  return (
                    <article
                      key={id ?? index}
                      className="expense-details-person"
                    >
                      <div className="expense-details-person-row">
                        <div className="expense-details-avatar">
                          {initials(name)}
                        </div>

                        <div className="expense-details-person-info">
                          <strong>
                            {name}
                            {id === userId ? " (you)" : ""}
                          </strong>

                          <small>
                            {expense.splitType === "percentage"
                              ? `${(split.percentageBps ?? 0) / 100}% split`
                              : `${Number(percentage.toFixed(2))}% of total`}
                          </small>
                        </div>

                        <strong>
                          {formatMoney(split.amountPaise)}
                        </strong>
                      </div>

                      <div className="expense-details-progress">
                        <div
                          style={{
                            width: `${Math.min(100, percentage)}%`,
                          }}
                        />
                      </div>
                    </article>
                  );
                })}
              </section>

              <p className="expense-details-creator">
                Created by{" "}
                {expense.createdBy?.fullname ?? "Unknown"}
              </p>

              {confirmDelete && canEdit && (
                <section
                  className="expense-delete-confirmation"
                  role="alert"
                >
                  <Trash2 size={23} />

                  <h3>Delete this expense?</h3>

                  <p>
                    This will permanently remove the expense
                    and recalculate all group balances.
                  </p>

                  <div>
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => setConfirmDelete(false)}
                    >
                      Keep expense
                    </button>

                    <button
                      type="button"
                      className="expense-delete-confirm-button"
                      disabled={deleting}
                      onClick={handleDelete}
                    >
                      {deleting ? "Deleting..." : "Yes, delete"}
                    </button>
                  </div>
                </section>
              )}
            </>
          ) : null}
        </div>

        <footer className="expense-drawer-footer">
          {canEdit && !loading ? (
            <>
              <button
                type="button"
                className="expense-details-delete"
                disabled={deleting || confirmDelete}
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 size={17} />
                Delete expense
              </button>

              <button
                type="button"
                className="dashboard-primary-button"
                disabled={deleting || confirmDelete}
                onClick={() => setEditing(true)}
              >
                <Pencil size={17} />
                Edit expense
              </button>
            </>
          ) : (
            <button
              type="button"
              className="dashboard-primary-button"
              onClick={requestClose}
            >
              Close
            </button>
          )}
        </footer>
      </div>
    </dialog>
  );
}
