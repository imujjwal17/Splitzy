"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { useRouter } from "next/navigation";
import axios from "axios";

import {
  ArrowRight,
  History,
  Undo2,
  Loader2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from "lucide-react";

import {
  getGroupSettlements,
  reverseSettlement,
} from "@/api/settlements";

import { formatMoney } from "@/lib/currency";

import type {
  SettlementHistoryData,
} from "@/types/settlements";

interface Props {
  groupId: string;
  userId: string;
  totalSettledPaise: number;
  settlementCount: number;
  revision: number;
  onChanged: () => void;
}

const PAGE_SIZE = 10;

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export default function SettlementHistory({
  groupId,
  userId,
  totalSettledPaise,
  settlementCount,
  revision,
  onChanged,
}: Props) {
  const router = useRouter();

  const [data, setData] =
    useState<SettlementHistoryData | null>(null);

  const [page, setPage] = useState(1);
  const [actionError, setError] = useState("");

  const [requestState, setRequestState] = useState<{
    key: string;
    error: string;
  } | null>(null);

  const requestKey = JSON.stringify([
    groupId, page, revision,
  ]);

  const loading = requestState?.key !== requestKey;

  const error = loading
    ? ""
    : requestState?.error || actionError;

  const [confirmId, setConfirmId] =
    useState<string | null>(null);

  const [busyId, setBusyId] =
    useState<string | null>(null);

  const busyRef = useRef(false);
  const requestRef = useRef(0);

  const handleError = useCallback(
    (err: unknown, fallback: string) => {
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 401) {
          localStorage.removeItem("splitzy_token");
          setData(null);
          router.replace("/login");
          return;
        }

        setError(
          err.response?.data?.message ?? fallback
        );
      } else {
        setError(fallback);
      }
    },
    [router]
  );

  useEffect(() => {
    const requestId = ++requestRef.current;

    void getGroupSettlements(
      groupId,
      page,
      PAGE_SIZE
    )
      .then((result: SettlementHistoryData) => {
        if (requestId !== requestRef.current) return;

        setData(result);
        setError("");
        setRequestState({ key: requestKey, error: "" });
      })
      .catch((err) => {
        if (requestId !== requestRef.current) return;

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
          error: axios.isAxiosError(err)
            ? err.response?.data?.message ??
              "Unable to load settlement history."
            : "Unable to load settlement history.",
        });
      });

    return () => {
      requestRef.current += 1;
    };
  }, [groupId, page, router, requestKey]);

  async function handleReverse(id: string) {
    if (busyRef.current) return;

    busyRef.current = true;
    setBusyId(id);
    setError("");

    try {
      await reverseSettlement(id);

      setConfirmId(null);

      onChanged();
    } catch (err) {
      handleError(
        err,
        "Unable to reverse payment. Refresh and try again."
      );
    } finally {
      busyRef.current = false;
      setBusyId(null);
    }
  }

  const totalPages = Math.max(
    1,
    data?.totalPages ?? 1
  );

  return (
    <section
      className="group-detail-panel border-beam settlement-history"
      aria-busy={loading}
    >
      <div className="group-panel-heading">
        <h2>Settlement history</h2>

        <button
          type="button"
          className="dashboard-refresh-button"
          aria-label="Refresh settlement history"
          disabled={loading || busyId !== null}
          onClick={() => {
            setConfirmId(null);
            onChanged();
          }}
        >
          <RefreshCw
            size={17}
            className={loading ? "dashboard-spin" : ""}
          />
        </button>
      </div>

      <div className="settlement-history-summary">
        <div>
          <span>Total settled</span>
          <strong>{formatMoney(totalSettledPaise)}</strong>
          <p>
            {settlementCount} recorded{" "}
            {settlementCount === 1
              ? "payment"
              : "payments"}
          </p>
        </div>

        <History size={25} />
      </div>

      {error && (
        <div className="settlement-error" role="alert">
          {error}

          <button
            type="button"
            className="settlement-check-status"
            disabled={loading || busyId !== null}
            onClick={onChanged}
          >
            Refresh
          </button>
        </div>
      )}

      {loading ? (
        <div className="dashboard-loading" role="status">
          <Loader2
            size={22}
            className="dashboard-spin"
          />
          Loading payments...
        </div>
      ) : !data ? null : data.settlements.length === 0 ? (
        <div className="group-expenses-empty">
          <div className="group-expenses-icon">
            <History size={28} />
          </div>

          <h3>No payments yet.</h3>
          <p>Recorded settlements will appear here.</p>
        </div>
      ) : (
        <div className="settlement-history-list">
          {data.settlements.map((record) => {
            const reversed =
              record.status === "reversed";

            const canReverse =
              !reversed &&
              record.createdBy?._id === userId;

            const sender =
              record.fromUserId?._id === userId
                ? "You"
                : record.fromUserId?.fullname ??
                  "Unknown member";

            const recipient =
              record.toUserId?._id === userId
                ? "You"
                : record.toUserId?.fullname ??
                  "Unknown member";

            return (
              <article
                key={record._id}
                className={`settlement-history-card ${
                  reversed ? "is-reversed" : ""
                }`}
              >
                <div className="settlement-history-row">
                  <div className="settlement-history-icon">
                    {reversed ? (
                      <Undo2 size={20} />
                    ) : (
                      <ArrowRight size={20} />
                    )}
                  </div>

                  <div className="settlement-history-person">
                    <h3>
                      {sender}
                      <ArrowRight size={14} />
                      {recipient}
                    </h3>

                    <p>
                      {dateFormatter.format(
                        new Date(record.paymentDate)
                      )}
                    </p>
                  </div>

                  <div className="settlement-history-amount">
                    <strong>
                      {formatMoney(record.amountPaise)}
                    </strong>

                    <span
                      className={`settlement-status ${
                        reversed ? "reversed" : "recorded"
                      }`}
                    >
                      {reversed ? "Reversed" : "Recorded"}
                    </span>
                  </div>
                </div>

                {record.note && (
                  <p className="settlement-history-note">
                    {record.note}
                  </p>
                )}

                {reversed && record.reversedAt && (
                  <p className="settlement-reversed-date">
                    Reversed on{" "}
                    {dateFormatter.format(
                      new Date(record.reversedAt)
                    )}
                  </p>
                )}

                {canReverse && (
                  confirmId === record._id ? (
                    <div className="settlement-reverse-confirm">
                      <strong>Reverse this payment?</strong>

                      <p>
                        This will undo the balance adjustment
                        of {formatMoney(record.amountPaise)}.
                        The payment record will be preserved.
                      </p>

                      <div className="settlement-reverse-actions">
                        <button
                          type="button"
                          className="group-secondary-button"
                          disabled={busyId !== null}
                          onClick={() => setConfirmId(null)}
                        >
                          Cancel
                        </button>

                        <button
                          type="button"
                          className="settlement-reverse-button"
                          disabled={busyId !== null}
                          onClick={() =>
                            handleReverse(record._id)
                          }
                        >
                          {busyId === record._id ? (
                            <>
                              <Loader2
                                size={15}
                                className="dashboard-spin"
                              />
                              Reversing...
                            </>
                          ) : (
                            "Confirm reversal"
                          )}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="settlement-history-actions">
                      <button
                        type="button"
                        disabled={busyId !== null}
                        onClick={() =>
                          setConfirmId(record._id)
                        }
                      >
                        <Undo2 size={14} />
                        Reverse payment
                      </button>
                    </div>
                  )
                )}
              </article>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div className="group-expense-pagination">
          <button
            type="button"
            className="group-secondary-button"
            disabled={
              loading || busyId !== null || page <= 1
            }
            onClick={() => {
              setConfirmId(null);
              setPage((p) => p - 1);
            }}
          >
            <ChevronLeft size={16} />
            Previous
          </button>

          <span>Page {page} of {totalPages}</span>

          <button
            type="button"
            className="group-secondary-button"
            disabled={
              loading ||
              busyId !== null ||
              page >= totalPages
            }
            onClick={() => {
              setConfirmId(null);
              setPage((p) => p + 1);
            }}
          >
            Next
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </section>
  );
}

