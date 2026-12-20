"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import {
  X,
  ReceiptText,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import axios from "axios";

import { createExpense, updateExpense } from "@/api/expenses";
import { formatMoney } from "@/lib/currency";

import {
  parseMoney,
  parsePercentage,
  equalShares,
  percentageShares,
  type SplitType,
} from "@/lib/expenseCalculator";

import type { Person } from "@/types/dashboard";
import type { GroupExpense } from "@/types/expenses";

interface Props {
  initialExpense?: GroupExpense;
  groupId: string;
  groupName: string;
  members: Person[];
  userId: string;
  onClose: () => void;
  onSaved: () => void;
}

function today(value?: string) {
  const date = value ? new Date(value) : new Date();

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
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

function splitUserId(
  value: GroupExpense["splits"][number]["userId"]
) {
  return typeof value === "string"
    ? value
    : value?._id ?? "";
}

export default function ExpenseDrawer({
  initialExpense,
  groupId,
  groupName,
  members,
  userId,
  onClose,
  onSaved,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const savingRef = useRef(false);

  const [title, setTitle] = useState(
    initialExpense?.title ?? ""
  );

  const [amount, setAmount] = useState(
    initialExpense
      ? (initialExpense.amountPaise / 100).toFixed(2)
      : ""
  );

  const [description, setDescription] = useState(
    initialExpense?.description ?? ""
  );

  const [date, setDate] = useState(
    () => today(initialExpense?.expenseDate)
  );

  const [paidBy, setPaidBy] = useState(
    initialExpense?.paidBy?._id ?? userId
  );

  const [splitType, setSplitType] =
    useState<SplitType>(
      initialExpense?.splitType ?? "equal"
    );

  const [selected, setSelected] = useState<string[]>(
    initialExpense
      ? initialExpense.splits.map(
          (split) => splitUserId(split.userId)
        )
      : members.map((member) => member._id)
  );

  const [exactValues, setExactValues] =
    useState<Record<string, string>>(
      Object.fromEntries(
        (initialExpense?.splits ?? []).map((split) => [
          splitUserId(split.userId),
          (split.amountPaise / 100).toFixed(2),
        ])
      )
    );

  const [percentValues, setPercentValues] =
    useState<Record<string, string>>(
      Object.fromEntries(
        (initialExpense?.splits ?? []).map((split) => [
          splitUserId(split.userId),
          ((split.percentageBps ?? 0) / 100).toFixed(2),
        ])
      )
    );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  const participants = selected
    .map((id) => members.find((member) => member._id === id))
    .filter((member): member is Person => member !== undefined);

  const total = parseMoney(amount);

  const exactAmounts = participants.map((member) =>
    parseMoney(exactValues[member._id] ?? "")
  );

  const percentages = participants.map((member) =>
    parsePercentage(percentValues[member._id] ?? "")
  );

  const percentageTotal = percentages.reduce<number>(
    (sum, value) => sum + (value ?? 0),
    0
  );

  let shares: number[] = [];

  if (total !== null && participants.length > 0) {
    if (splitType === "equal") {
      shares = equalShares(total, participants.length);
    }

    if (splitType === "exact") {
      shares = exactAmounts.map((value) => value ?? 0);
    }

    if (
      splitType === "percentage" &&
      percentages.every((value) => value !== null)
    ) {
      shares = percentageShares(
        total,
        percentages.map((value) => value ?? 0)
      );
    }
  }

  const allocated = shares.reduce(
    (sum, value) => sum + value,
    0
  );

  const remaining = (total ?? 0) - allocated;

  const validSplit =
    participants.length > 0 &&
    total !== null &&
    total > 0 &&
    shares.length === participants.length &&
    remaining === 0 &&
    (
      splitType !== "exact" ||
      exactAmounts.every((value) => value !== null)
    ) &&
    (
      splitType !== "percentage" ||
      (
        percentages.every((value) => value !== null) &&
        percentageTotal === 10000
      )
    );

  const valid =
    title.trim().length >= 2 &&
    title.trim().length <= 100 &&
    members.some((member) => member._id === paidBy) &&
    Boolean(date) &&
    validSplit;

  function toggleMember(id: string) {
    setSelected((previous) =>
      previous.includes(id)
        ? previous.filter((value) => value !== id)
        : [...previous, id]
    );
  }

  function requestClose() {
    if (!savingRef.current) {
      onClose();
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    if (!valid || total === null || savingRef.current) {
      return;
    }

    savingRef.current = true;
    setSaving(true);
    setError("");

    try {
      const payload = {
        groupId,
        title: title.trim(),
        description: description.trim(),
        amountPaise: total,
        paidBy,
        expenseDate: new Date(
          `${date}T12:00:00`
        ).toISOString(),
        splitType,
        participants: participants.map((member, index) => ({
          userId: member._id,

          ...(splitType === "exact"
            ? { amountPaise: shares[index] }
            : {}),

          ...(splitType === "percentage"
            ? { percentageBps: percentages[index] }
            : {}),
        })),
      };

      if (initialExpense) {
        await updateExpense(initialExpense._id, payload);
      } else {
        await createExpense(payload);
      }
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
              "Unable to save expense. Check your connection."
          : "Unable to save expense."
      );

      savingRef.current = false;
      setSaving(false);
      return;
    }

    savingRef.current = false;
    setSaving(false);

    onSaved();
    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className="expense-drawer"
      aria-labelledby="expense-drawer-title"
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
    >
      <form
        className="expense-drawer-form"
        onSubmit={handleSubmit}
      >
        <header className="expense-drawer-header">
          <div className="expense-drawer-heading">
            <div className="expense-drawer-icon">
              <ReceiptText size={23} strokeWidth={1.6} />
            </div>

            <div>
              <h2 id="expense-drawer-title">{initialExpense ? "Edit expense" : "Add expense"}</h2>

              <p>{groupName}</p>
            </div>
          </div>

          <button
            type="button"
            className="expense-close-button"
            onClick={requestClose}
            disabled={saving}
            aria-label="Close expense drawer"
          >
            <X size={21} />
          </button>
        </header>

        <div className="expense-drawer-body">
          <fieldset disabled={saving}>
            <div className="expense-amount-card">
              <label htmlFor="expense-amount">
                Total amount
              </label>

              <div className="expense-amount-input">
                <span>{"\u20b9"}</span>

                <input
                  id="expense-amount"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={amount}
                  maxLength={10}
                  onChange={(event) =>
                    setAmount(event.target.value)
                  }
                  autoFocus
                  required
                />
              </div>

              {amount && (total === null || total === 0) && (
                <small className="expense-invalid">
                  Enter an amount between 0.01 and 10 lakh.
                </small>
              )}
            </div>

            <div className="expense-field">
              <label htmlFor="expense-title">
                What was it for?
              </label>

              <input
                id="expense-title"
                placeholder="e.g. Dinner, hotel, cab ride"
                value={title}
                maxLength={100}
                minLength={2}
                onChange={(event) =>
                  setTitle(event.target.value)
                }
                required
              />
            </div>

            <div className="expense-field-grid">
              <div className="expense-field">
                <label htmlFor="expense-payer">
                  Paid by
                </label>

                <select
                  id="expense-payer"
                  value={paidBy}
                  onChange={(event) =>
                    setPaidBy(event.target.value)
                  }
                  required
                >
                  {members.map((member) => (
                    <option
                      key={member._id}
                      value={member._id}
                    >
                      {member.fullname}
                      {member._id === userId ? " (you)" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="expense-field">
                <label htmlFor="expense-date">Date</label>

                <input
                  id="expense-date"
                  type="date"
                  value={date}
                  onChange={(event) =>
                    setDate(event.target.value)
                  }
                  required
                />
              </div>
            </div>

            <div className="expense-field">
              <label htmlFor="expense-description">
                Description <span>(optional)</span>
              </label>

              <textarea
                id="expense-description"
                placeholder="Add a little detail..."
                value={description}
                maxLength={500}
                rows={2}
                onChange={(event) =>
                  setDescription(event.target.value)
                }
              />
            </div>

            <section className="expense-split-section">
              <div className="expense-split-heading">
                <h3>Split between</h3>

                <span>
                  {participants.length} selected
                </span>
              </div>

              <div
                className="expense-split-tabs"
                role="group"
                aria-label="Split method"
              >
                {(
                  [
                    ["equal", "Equal"],
                    ["exact", "Exact"],
                    ["percentage", "Percentage"],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={splitType === value}
                    className={
                      splitType === value ? "active" : ""
                    }
                    onClick={() => setSplitType(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="expense-member-list">
                {members.map((member) => {
                  const checked = selected.includes(
                    member._id
                  );

                  const index = participants.findIndex(
                    (person) => person._id === member._id
                  );

                  return (
                    <div
                      key={member._id}
                      className={`expense-member ${
                        checked ? "selected" : ""
                      }`}
                    >
                      <div className="expense-member-top">
                        <input
                          type="checkbox"
                          checked={checked}
                          aria-label={`Include ${member.fullname}`}
                          onChange={() =>
                            toggleMember(member._id)
                          }
                        />

                        <div className="expense-member-avatar">
                          {initials(member.fullname)}
                        </div>

                        <div className="expense-member-info">
                          <strong>{member.fullname}</strong>

                          <span>
                            {member._id === userId
                              ? "You"
                              : `@${member.username}`}
                          </span>
                        </div>

                        <strong className="expense-member-share">
                          {checked && shares[index] !== undefined
                            ? formatMoney(shares[index])
                            : "\u2014"}
                        </strong>
                      </div>

                      {checked && splitType !== "equal" && (
                        <div className="expense-custom-share">
                          <span>
                            {splitType === "exact"
                              ? "\u20b9"
                              : "%"}
                          </span>

                          <input
                            inputMode="decimal"
                            aria-label={`${member.fullname} ${
                              splitType === "exact"
                                ? "amount"
                                : "percentage"
                            }`}
                            placeholder="0.00"
                            maxLength={10}
                            value={
                              splitType === "exact"
                                ? exactValues[member._id] ?? ""
                                : percentValues[member._id] ?? ""
                            }
                            onChange={(event) => {
                              const value = event.target.value;

                              if (splitType === "exact") {
                                setExactValues((previous) => ({
                                  ...previous,
                                  [member._id]: value,
                                }));
                              } else {
                                setPercentValues((previous) => ({
                                  ...previous,
                                  [member._id]: value,
                                }));
                              }
                            }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            <div className="expense-allocation">
              {splitType === "percentage" && (
                <div className="expense-allocation-row">
                  <span>Percentage allocated</span>

                  <strong>
                    {(percentageTotal / 100).toFixed(2)}%
                  </strong>
                </div>
              )}

              <div className="expense-allocation-row">
                <span>Total allocated</span>
                <strong>{formatMoney(allocated)}</strong>
              </div>

              <div className="expense-allocation-row">
                <span>Remaining</span>

                <strong>
                  {formatMoney(remaining)}
                </strong>
              </div>

              <div className="expense-progress">
                <div
                  style={{
                    width: `${
                      total
                        ? Math.min(
                            100,
                            Math.max(0, allocated / total * 100)
                          )
                        : 0
                    }%`,
                  }}
                />
              </div>

              <div
                className={`expense-validation ${
                  validSplit ? "valid" : ""
                }`}
                aria-live="polite"
              >
                {validSplit ? (
                  <>
                    <CheckCircle2 size={16} />
                    Everything adds up.
                  </>
                ) : (
                  <>
                    <AlertCircle size={16} />
                    Check the amount and split allocation.
                  </>
                )}
              </div>
            </div>
          </fieldset>

          {error && (
            <div className="expense-error" role="alert">
              <AlertCircle size={18} />
              {error}
            </div>
          )}
        </div>

        <footer className="expense-drawer-footer">
          <button
            type="button"
            className="expense-cancel-button"
            disabled={saving}
            onClick={requestClose}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="expense-save-button"
            disabled={!valid || saving}
          >
            {saving ? (
              <>
                <Loader2
                  size={18}
                  className="dashboard-spin"
                />
                Saving...
              </>
            ) : (
              initialExpense ? "Save changes" : "Save expense"
            )}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
