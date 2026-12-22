"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";
import {
  Activity,
  ReceiptText,
  Wallet,
  Users,
  UserPlus,
  UserCheck,
  UserMinus,
  UserX,
  Plus,
  Pencil,
  Trash2,
  Undo2,
  FolderPlus,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  Loader2,
  History,
} from "lucide-react";

import { getActivity } from "@/api/activity";
import { getCurrentUser } from "@/api/auth";
import { formatMoney } from "@/lib/currency";

import type {
  ActivityAction,
  ActivityFilter,
  ActivityRecord,
  ActivityResponse,
} from "@/types/activity";

const PAGE_SIZE = 20;

const categories = [
  { id: "expenses", label: "Expenses", icon: ReceiptText },
  { id: "payments", label: "Payments", icon: Wallet },
  { id: "groups", label: "Groups", icon: Users },
  { id: "friends", label: "Friends", icon: UserCheck },
] as const;

const filters: { id: ActivityFilter; label: string }[] = [
  { id: "all", label: "All activity" },
  ...categories,
];

const eventIcons = {
  expense_added: Plus,
  expense_edited: Pencil,
  expense_deleted: Trash2,
  payment_settled: Wallet,
  payment_reversed: Undo2,
  group_created: FolderPlus,
  group_updated: Pencil,
  members_added: Users,
  friend_request_sent: UserPlus,
  friend_request_accepted: UserCheck,
  friend_request_declined: UserX,
  friend_request_cancelled: UserMinus,
} satisfies Record<ActivityAction, typeof Activity>;

function describeEvent(event: ActivityRecord, userId: string) {
  const isYou = event.actor?._id === userId;

  const actor = isYou
    ? "You"
    : event.actor?.fullname || "A member";

  const targets = (event.targetUsers || []).filter(Boolean);

  const targetNames = targets
    .map((person) =>
      person._id === userId
        ? "you"
        : person.fullname || person.username
    )
    .join(", ");

  const target = targetNames || "a member";

  const expense = event.entityTitle || "an expense";

  switch (event.actionType) {
    case "expense_added":
      return `${actor} added ${expense}`;

    case "expense_edited":
      return `${actor} edited ${expense}`;

    case "expense_deleted":
      return `${actor} deleted ${expense}`;

    case "payment_settled":
      return `${actor} recorded a payment to ${target}`;

    case "payment_reversed":
      return `${actor} reversed a payment to ${target}`;

    case "group_created":
      return `${actor} created a group`;

    case "group_updated":
      return `${actor} updated a group`;

    case "members_added":
      return `${actor} added ${target}`;

    case "friend_request_sent":
      return `${actor} sent a friend request to ${target}`;

    case "friend_request_accepted":
      return target === "you"
        ? `${actor} accepted your friend request`
        : `${actor} accepted a friend request from ${target}`;

    case "friend_request_declined":
      return target === "you"
        ? `${actor} declined your friend request`
        : `${actor} declined a friend request from ${target}`;

    case "friend_request_cancelled":
      return `${actor} cancelled a friend request to ${target}`;

    default:
      return `${actor} shared an update`;
  }
}

function dateLabel(value: string) {
  const date = new Date(value);
  const today = new Date();
  const yesterday = new Date();

  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) {
    return "Today";
  }

  if (date.toDateString() === yesterday.toDateString()) {
    return "Yesterday";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function timeLabel(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(value));
}

function groupActivities(activities: ActivityRecord[]) {
  const groups: {
    label: string;
    events: ActivityRecord[];
  }[] = [];

  for (const event of activities) {
    const label = dateLabel(event.createdAt);
    const previous = groups[groups.length - 1];

    if (previous?.label === label) {
      previous.events.push(event);
    } else {
      groups.push({ label, events: [event] });
    }
  }

  return groups;
}

export default function ActivityPage() {
  const router = useRouter();
  const requestId = useRef(0);

  const [userId, setUserId] = useState("");
  const [filter, setFilter] = useState<ActivityFilter>("all");
  const [page, setPage] = useState(1);

  const [data, setData] = useState<ActivityResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const currentRequest = ++requestId.current;
    const token = localStorage.getItem("splitzy_token");

    if (!token) {
      router.replace("/login");
      return;
    }

    void Promise.all([
      getCurrentUser(token),
      getActivity({
        category: filter,
        page,
        limit: PAGE_SIZE,
      }),
    ])
      .then(([user, result]) => {
        if (currentRequest !== requestId.current) return;

        setUserId(user._id);
        setData(result);
      })
      .catch((err) => {
        if (currentRequest !== requestId.current) return;

        if (
          axios.isAxiosError(err) &&
          [401, 403].includes(err.response?.status || 0)
        ) {
          localStorage.removeItem("splitzy_token");
          router.replace("/login");
          return;
        }

        setError("We couldn't load your activity. Please try again.");
      })
      .finally(() => {
        if (currentRequest === requestId.current) {
          setLoading(false);
        }
      });

    return () => {
      requestId.current += 1;
    };
  }, [filter, page, router, revision]);

  function refreshActivity() {
    requestId.current += 1;
    setLoading(true);
    setError("");
    setRevision((value) => value + 1);
  }

  function changeFilter(nextFilter: ActivityFilter) {
    if (nextFilter === filter) return;
    requestId.current += 1;
    setError("");

    setLoading(true);
    setFilter(nextFilter);
    setPage(1);
  }

  function changePage(nextPage: number) {
    if (nextPage === page) return;
    requestId.current += 1;
    setError("");
    setLoading(true);
    setPage(nextPage);
  }

  const grouped = groupActivities(data?.activities || []);

  return (
    <div className="activity-page">

      <header className="activity-header">
        <div>
          <span className="activity-eyebrow">
            <Activity size={14} />
            YOUR ACTIVITY
          </span>

          <h1>What&apos;s happening.</h1>

          <p>A little of everything you&apos;ve shared.</p>
        </div>

        <button
          type="button"
          className="activity-refresh"
          onClick={refreshActivity}
          disabled={loading}
          aria-label="Refresh activity"
        >
          <RefreshCw
            size={17}
            className={loading ? "activity-spin" : ""}
          />
          <span>Refresh</span>
        </button>
      </header>

      <section
        className="activity-summary-grid"
        aria-label="Activity summary"
      >
        {categories.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            className={`activity-summary-card activity-tone-${id} border-beam`}
            onClick={() => changeFilter(id)}
            aria-pressed={filter === id}
          >
            <div className="activity-summary-top">
              <span className="activity-summary-icon">
                <Icon size={21} />
              </span>

              <ArrowUpRight size={16} />
            </div>

            <strong>
              {data
                ? String(data.summary[id]).padStart(2, "0")
                : "--"}
            </strong>

            <span className="activity-summary-label">
              {label}
            </span>
          </button>
        ))}
      </section>

      <section
        className="activity-feed border-beam"
        aria-busy={loading}
      >
        <div className="activity-feed-heading">
          <div>
            <h2>Your timeline</h2>
            <p>All the little things, in one place.</p>
          </div>

          <span className="activity-total">
            {data ? data.summary.all : "--"} updates
          </span>
        </div>

        <div
          className="activity-filters"
          role="group"
          aria-label="Filter activity"
        >
          {filters.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              className={`activity-filter ${
                filter === id ? "activity-filter-active" : ""
              }`}
              onClick={() => changeFilter(id)}
              aria-pressed={filter === id}
            >
              {label}
            </button>
          ))}
        </div>

        {error ? (
          <div className="activity-empty" role="alert">
            <History size={28} />
            <h3>Something went wrong</h3>
            <p>{error}</p>
            <button
              className="activity-refresh"
              onClick={refreshActivity}
            >
              Try again
            </button>
          </div>
        ) : loading ? (
          <div className="activity-loading" role="status">
            <Loader2 size={24} className="activity-spin" />
            <p>Loading your activity...</p>
          </div>
        ) : !data?.activities.length ? (
          <div className="activity-empty">
            <span className="activity-empty-icon">
              <History size={28} />
            </span>

            <h3>Nothing here just yet.</h3>

            <p>
              {filter === "all"
                ? "Your shared moments will appear here as they happen."
                : "No activity in this category yet."}
            </p>

            {filter !== "all" && (
              <button
                className="activity-refresh"
                onClick={() => changeFilter("all")}
              >
                View all activity
              </button>
            )}
          </div>
        ) : (
          <div className="activity-timeline">
            {grouped.map((group) => (
              <div className="activity-date-group" key={group.label}>
                <div className="activity-date-heading">
                  <span>{group.label}</span>
                  <span className="activity-date-line" />
                </div>

                {group.events.map((event) => {
                  const Icon = eventIcons[event.actionType] || Activity;

                  return (
                    <article
                      className="activity-event"
                      key={event._id}
                    >
                      <span
                        className={`activity-event-icon activity-tone-${event.category}`}
                      >
                        <Icon size={19} />
                      </span>

                      <div className="activity-event-content">
                        <h3>{describeEvent(event, userId)}</h3>

                        <div className="activity-event-meta">
                          {event.group ? (
                            <Link
                              href={`/groups/${event.group}`}
                              className="activity-group-link"
                            >
                              {event.groupName || "View group"}
                              <ArrowUpRight size={12} />
                            </Link>
                          ) : (
                            <Link
                              href="/friends"
                              className="activity-group-link"
                            >
                              Friends
                            </Link>
                          )}

                          <span aria-hidden="true">·</span>

                          <time dateTime={event.createdAt}>
                            {timeLabel(event.createdAt)}
                          </time>
                        </div>
                      </div>

                      {event.amountPaise !== null && (
                        <strong className="activity-event-amount">
                          {formatMoney(event.amountPaise)}
                        </strong>
                      )}
                    </article>
                  );
                })}
              </div>
            ))}
          </div>
        )}

        {!loading && !error && data && data.totalPages > 1 && (
          <footer className="activity-pagination">
            <span>
              Page {page} of {data.totalPages}
            </span>

            <div>
              <button
                type="button"
                aria-label="Previous page"
                disabled={page <= 1}
                onClick={() => changePage(page - 1)}
              >
                <ChevronLeft size={18} />
              </button>

              <button
                type="button"
                aria-label="Next page"
                disabled={page >= data.totalPages}
                onClick={() => changePage(page + 1)}
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </footer>
        )}
      </section>

      <p className="activity-footnote">
        A little less money math, a little more peace of mind.
      </p>
    </div>
  );
}




