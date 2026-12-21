"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import { useRouter } from "next/navigation";
import axios from "axios";

import {
  ArrowRight,
  X,
  Loader2,
  Info,
  CheckCircle2,
} from "lucide-react";

import { createSettlement } from "@/api/settlements";
import { formatMoney } from "@/lib/currency";
import type { SuggestedSettlement } from "@/types/expenses";
import type { CreateSettlementPayload } from "@/types/settlements";

interface Props {
  groupId: string;
  groupName: string;
  settlement: SuggestedSettlement;
  onClose: () => void;
  onSaved: () => void;
}

function today() {
  const date = new Date();

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function parseAmount(value: string) {
  const clean = value.trim();

  if (!/^\d{1,7}(\.\d{1,2})?$/.test(clean)) {
    return null;
  }

  const [whole, fraction = ""] = clean.split(".");

  const paise =
    Number(whole) * 100 +
    Number(fraction.padEnd(2, "0"));

  return Number.isSafeInteger(paise) && paise > 0
    ? paise
    : null;
}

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

export default function SettlementDrawer({
  groupId,
  groupName,
  settlement,
  onClose,
  onSaved,
}: Props) {
  const router = useRouter();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const savingRef = useRef(false);

  const requestRef = useRef<{
    fingerprint: string;
    key: string;
  } | null>(null);

  const outstanding = settlement.amountPaise;

  const recipientName =
    settlement.toUser?.fullname ?? "Group member";

  const senderName =
    settlement.fromUser?.fullname ?? "You";

  const [amount, setAmount] = useState(
    (outstanding / 100).toFixed(2)
  );

  const [paymentDate, setPaymentDate] = useState(today);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const [error, setError] = useState("");

  const amountPaise = parseAmount(amount);

  const validAmount =
    amountPaise !== null &&
    amountPaise <= outstanding;

  const remaining =
    outstanding - (validAmount ? amountPaise : 0);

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

  function closeDrawer() {
    if (savingRef.current || uncertain) return;
    onClose();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (savingRef.current) return;

    setError("");

    if (!validAmount || amountPaise === null) {
      setError("Enter a valid amount within the outstanding balance.");
      return;
    }

    if (!paymentDate || paymentDate > today()) {
      setError("Choose a valid payment date.");
      return;
    }

    if (note.trim().length > 250) {
      setError("Keep your note within 250 characters.");
      return;
    }

    const date = new Date(`${paymentDate}T12:00:00`);

    if (Number.isNaN(date.getTime())) {
      setError("Choose a valid payment date.");
      return;
    }

    const details = {
      groupId,
      toUserId: settlement.toUserId,
      amountPaise,
      paymentDate: date.toISOString(),
      note: note.trim(),
    };

    const fingerprint = JSON.stringify(details);

    if (requestRef.current?.fingerprint !== fingerprint) {
      requestRef.current = {
        fingerprint,
        key: crypto.randomUUID(),
      };
    }

    const payload: CreateSettlementPayload = {
      ...details,
      idempotencyKey: requestRef.current.key,
    };

    savingRef.current = true;
    setSaving(true);

    try {
      await createSettlement(payload);

      setUncertain(false);
      onSaved();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 401) {
          localStorage.removeItem("splitzy_token");
          router.replace("/login");
          return;
        }

        const status = err.response?.status;

        if (!status || status >= 500) {
          setUncertain(true);
          setError(
            "Payment status could not be confirmed. Retry the same payment safely."
          );
        } else {
          setUncertain(false);
          setError(
            err.response?.data?.message ??
              "Unable to record settlement."
          );
        }
      } else {
        setUncertain(true);
        setError("Unable to confirm payment. Please retry.");
      }
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="settlement-drawer"
      aria-labelledby="settlement-title"
      onCancel={(event) => {
        event.preventDefault();
        closeDrawer();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          closeDrawer();
        }
      }}
    >
      <form
        className="settlement-drawer-content"
        onSubmit={handleSubmit}
      >
        <header className="settlement-drawer-header">
          <div>
            <h2 id="settlement-title">Settle up.</h2>
            <p>{groupName}</p>
          </div>

          <button
            type="button"
            className="settlement-close"
            aria-label="Close settlement drawer"
            disabled={saving || uncertain}
            onClick={closeDrawer}
          >
            <X size={21} />
          </button>
        </header>

        <div className="settlement-drawer-body">
          <div className="settlement-preview border-beam">
            <div className="settlement-preview-flow">
              <div className="settlement-preview-person">
                <div className="settlement-avatar sender">
                  {initials(senderName)}
                </div>
                <strong>You</strong>
                <span>Paying</span>
              </div>

              <ArrowRight size={23} />

              <div className="settlement-preview-person">
                <div className="settlement-avatar recipient">
                  {initials(recipientName)}
                </div>
                <strong>{recipientName}</strong>
                <span>Receiving</span>
              </div>
            </div>

            <div className="settlement-outstanding">
              <span>Outstanding payment</span>
              <strong>{formatMoney(outstanding)}</strong>
            </div>
          </div>

          <div className="settlement-field">
            <label htmlFor="settlement-amount">
              Payment amount
            </label>

            <div className="settlement-amount-input">
              <span>INR</span>
              <input
                id="settlement-amount"
                type="text"
                inputMode="decimal"
                value={amount}
                disabled={saving || uncertain}
                onChange={(event) => {
                  setAmount(event.target.value);
                  setError("");
                }}
                required
              />
            </div>

            <div className="settlement-presets">
              <button
                type="button"
                disabled={saving || uncertain || outstanding < 2}
                onClick={() =>
                  setAmount(
                    (Math.floor(outstanding / 2) / 100).toFixed(2)
                  )
                }
              >
                Pay half
              </button>

              <button
                type="button"
                disabled={saving || uncertain}
                onClick={() =>
                  setAmount((outstanding / 100).toFixed(2))
                }
              >
                Pay in full
              </button>
            </div>
          </div>

          <div className="settlement-remaining">
            <span>Remaining balance</span>

            <strong>
              {validAmount ? formatMoney(remaining) : "--"}
            </strong>

            {validAmount && remaining === 0 && (
              <CheckCircle2 size={19} />
            )}
          </div>

          <div className="settlement-field">
            <label htmlFor="settlement-date">
              Payment date
            </label>

            <input
              id="settlement-date"
              type="date"
              value={paymentDate}
              max={today()}
              disabled={saving || uncertain}
              onChange={(event) =>
                setPaymentDate(event.target.value)
              }
              required
            />
          </div>

          <div className="settlement-field">
            <label htmlFor="settlement-note">
              Note <span>(optional)</span>
            </label>

            <textarea
              id="settlement-note"
              rows={3}
              maxLength={250}
              value={note}
              disabled={saving || uncertain}
              placeholder="Add a little context..."
              onChange={(event) =>
                setNote(event.target.value)
              }
            />

            <small>{note.length}/250</small>
          </div>

          {error && (
            <div className="settlement-error" role="alert">
              {error}
            </div>
          )}

          {uncertain && (
            <button
              type="button"
              className="settlement-check-status"
              disabled={saving}
              onClick={onSaved}
            >
              Close and refresh payment history
            </button>
          )}
        </div>

        <footer className="settlement-drawer-footer">
          <button
            type="submit"
            className="settlement-submit"
            disabled={saving || !validAmount}
          >
            {saving ? (
              <>
                <Loader2 size={18} className="dashboard-spin" />
                Recording...
              </>
            ) : uncertain ? (
              "Retry payment"
            ) : (
              <>
                Record settlement
                <ArrowRight size={18} />
              </>
            )}
          </button>

          <div className="settlement-disclaimer">
            <Info size={16} />
            <span>
              Record a payment already made outside Splitzy.
              No money is transferred here.
            </span>
          </div>
        </footer>
      </form>
    </dialog>
  );
}
