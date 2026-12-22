"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";

import {
  Users,
  UserPlus,
  Search,
  Inbox,
  ArrowUpRight,
  Check,
  X,
  Loader2,
  RefreshCw,
} from "lucide-react";

import {
  getFriends,
  getFriendRequests,
  searchUsers,
  sendFriendRequest,
  acceptFriendRequest,
  declineFriendRequest,
  cancelFriendRequest,
} from "@/api/friends";

type Person = {
  _id: string;
  fullname: string;
  username: string;
  avatar?: string;
  friendshipStatus?:
    | "none"
    | "friends"
    | "sent"
    | "received"
    | "declined";
};

type ReceivedRequest = {
  _id: string;
  requester: Person;
};

type SentRequest = {
  _id: string;
  recipient: Person;
};

type Tab = "friends" | "received" | "sent";

const avatarColors = [
  "#D5DFC7",
  "#E8D9C1",
  "#DFE5D5",
  "#E9D5C3",
  "#D1DCC5",
];

function Avatar({
  person,
  index = 0,
}: {
  person: Person;
  index?: number;
}) {
  const initials = person.fullname
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  return (
    <span
      className="friends-avatar"
      style={{
        backgroundColor:
          avatarColors[index % avatarColors.length],
      }}
      aria-hidden="true"
    >
      {initials || "?"}
    </span>
  );
}

export default function FriendsPage() {
  const router = useRouter();

  const [friends, setFriends] = useState<Person[]>([]);
  const [received, setReceived] = useState<ReceivedRequest[]>([]);
  const [sent, setSent] = useState<SentRequest[]>([]);

  const [tab, setTab] = useState<Tab>("friends");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");

  const [results, setResults] = useState<Person[]>([]);
  const [hasSearched, setHasSearched] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [searching, setSearching] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleError = useCallback(
    (err: unknown) => {
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 401) {
          localStorage.removeItem("splitzy_token");
          router.replace("/login");
          return;
        }

        setError(
          err.response?.data?.message ||
            "Unable to connect. Please try again."
        );
      } else {
        setError("Something went wrong. Please try again.");
      }
    },
    [router]
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    setError("");

    try {
      const [friendData, requestData] = await Promise.all([
        getFriends(),
        getFriendRequests(),
      ]);

      setFriends(friendData.friends || []);
      setReceived(requestData.received || []);
      setSent(requestData.sent || []);
    } catch (err) {
      setLoadFailed(true);
      handleError(err);
    } finally {
      setLoading(false);
    }
  }, [handleError]);

  useEffect(() => {
    let active = true;

    void Promise.all([
      getFriends(),
      getFriendRequests(),
    ])
      .then(([friendData, requestData]) => {
        if (!active) return;

        setFriends(friendData.friends || []);
        setReceived(requestData.received || []);
        setSent(requestData.sent || []);
      })
      .catch((err) => {
        if (!active) return;

        setLoadFailed(true);
        handleError(err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [handleError]);

  async function handleSearch(event: FormEvent) {
    event.preventDefault();

    const username = query.trim().replace(/^@/, "");

    if (!/^[a-zA-Z0-9_]{2,30}$/.test(username)) {
      setError("Enter a valid username of at least 2 characters.");
      return;
    }

    setSearching(true);
    setError("");
    setMessage("");
    setResults([]);
    setHasSearched(false);

    try {
      const data = await searchUsers(username);

      setResults(data.users || []);
      setHasSearched(true);
    } catch (err) {
      handleError(err);
    } finally {
      setSearching(false);
    }
  }

  async function performAction(
    id: string,
    action: () => Promise<{ message: string }>
  ) {
    if (busy) return;

    setBusy(id);
    setError("");
    setMessage("");

    try {
      const response = await action();

      setMessage(response.message);
      setResults([]);
      setHasSearched(false);

      await loadData();
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(null);
    }
  }

  const filteredFriends = friends.filter((person) =>
    `${person.fullname} ${person.username}`
      .toLowerCase()
      .includes(filter.toLowerCase())
  );

  const statusLabels: Record<string, string> = {
    friends: "Friends",
    sent: "Request sent",
    received: "Request received",
    declined: "Declined",
  };

  return (
    <div className="friends-page">
      <header className="friends-heading">
        <h1>Your people.</h1>

        <button
          type="button"
          className="friends-icon-button"
          onClick={loadData}
          disabled={loading || !!busy}
          aria-label="Refresh friends"
          title="Refresh friends"
        >
          <RefreshCw
            size={19}
            className={loading ? "animate-spin" : ""}
          />
        </button>
      </header>

      <div className="friends-bento">
        <section className="friends-hero border-beam">
          <div className="friends-hero-top">
            <Users size={25} strokeWidth={1.5} />
            <ArrowUpRight size={20} strokeWidth={1.5} />
          </div>

          <div>
            <div className="friends-count">
              {loading || loadFailed
                ? "—"
                : String(friends.length).padStart(2, "0")}
            </div>

            <p>Your friends</p>
          </div>

          <div className="friends-avatar-stack">
            {friends.slice(0, 5).map((person, index) => (
              <Avatar
                key={person._id}
                person={person}
                index={index}
              />
            ))}

            {friends.length > 5 && (
              <span className="friends-avatar friends-extra">
                +{friends.length - 5}
              </span>
            )}

            {!loading &&
              !loadFailed &&
              friends.length === 0 && (
                <span className="friends-hero-empty">
                  Your circle starts here.
                </span>
              )}
          </div>
        </section>

        <div className="friends-bento-side">
          <section className="friends-add-card border-beam">
            <div className="friends-card-top">
              <UserPlus size={23} strokeWidth={1.6} />
              <ArrowUpRight size={19} strokeWidth={1.6} />
            </div>

            <h2>Add a friend</h2>

            <form
              className="friends-search"
              onSubmit={handleSearch}
            >
              <Search size={17} />

              <input
                value={query}
                onChange={(event) =>
                  setQuery(event.target.value)
                }
                placeholder="@username"
                aria-label="Search users by username"
                maxLength={31}
                autoComplete="off"
                disabled={searching || !!busy}
              />

              <button
                type="submit"
                disabled={
                  searching ||
                  !!busy ||
                  query.trim().length < 2
                }
                aria-label="Search users"
              >
                {searching ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <ArrowUpRight size={19} />
                )}
              </button>
            </form>
          </section>

          <button
            type="button"
            className="friends-request-card border-beam"
            onClick={() => setTab("received")}
          >
            <span className="friends-request-icon">
              <Inbox size={23} strokeWidth={1.6} />
            </span>

            <span className="friends-request-label">
              Requests
              <small>Received</small>
            </span>

            <strong>
              {loading || loadFailed ? "—" : received.length}
            </strong>
          </button>
        </div>
      </div>

      {error && (
        <div className="friends-alert error" role="alert">
          {error}
          <button
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {message && (
        <div className="friends-alert success" role="status">
          <Check size={18} />
          {message}
          <button
            onClick={() => setMessage("")}
            aria-label="Dismiss message"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {hasSearched && (
        <section className="friends-results border-beam">
          <div className="friends-section-heading">
            <h2>Search results</h2>

            <button
              className="friends-icon-button"
              onClick={() => {
                setHasSearched(false);
                setResults([]);
              }}
              aria-label="Close search results"
            >
              <X size={18} />
            </button>
          </div>

          {results.length === 0 ? (
            <p className="friends-empty-text">
              No matching users found.
            </p>
          ) : (
            results.map((person, index) => (
              <div className="friends-row" key={person._id}>
                <Avatar person={person} index={index} />

                <div className="friends-person">
                  <strong>{person.fullname}</strong>
                  <span>@{person.username}</span>
                </div>

                {person.friendshipStatus === "none" ? (
                  <button
                    className="friends-primary-button"
                    disabled={!!busy}
                    onClick={() =>
                      performAction(person._id, () =>
                        sendFriendRequest(person._id)
                      )
                    }
                  >
                    {busy === person._id ? (
                      <Loader2
                        size={16}
                        className="animate-spin"
                      />
                    ) : (
                      <UserPlus size={16} />
                    )}
                    Add
                  </button>
                ) : (
                  <span className="friends-status">
                    {statusLabels[
                      person.friendshipStatus || ""
                    ] || "Unavailable"}
                  </span>
                )}
              </div>
            ))
          )}
        </section>
      )}

      <section className="friends-directory">
        <div className="friends-section-heading">
          <h2>Your circle</h2>

          {tab === "friends" && (
            <div className="friends-filter">
              <Search size={16} />
              <input
                placeholder="Find a friend"
                aria-label="Filter friends"
                value={filter}
                onChange={(event) =>
                  setFilter(event.target.value)
                }
              />
            </div>
          )}
        </div>

        <div className="friends-tabs" aria-label="Friend lists">
          {(
            [
              ["friends", "Friends", friends.length],
              ["received", "Received", received.length],
              ["sent", "Sent", sent.length],
            ] as const
          ).map(([value, label, count]) => (
            <button
              key={value}
              className={tab === value ? "active" : ""}
              aria-pressed={tab === value}
              onClick={() => setTab(value)}
            >
              {label}
              <span>
                {loading || loadFailed ? "—" : count}
              </span>
            </button>
          ))}
        </div>

        <div className="friends-list">
          {loading ? (
            <div className="friends-empty">
              <Loader2 size={25} className="animate-spin" />
              <p>Loading your circle...</p>
            </div>
          ) : loadFailed ? (
            <div className="friends-empty">
              <p>Unable to load your circle.</p>
              <button
                className="friends-primary-button"
                onClick={loadData}
              >
                Try again
              </button>
            </div>
          ) : (
            <>
              {tab === "friends" &&
                (filteredFriends.length ? (
                  filteredFriends.map((person, index) => (
                    <div
                      className="friends-row"
                      key={person._id}
                    >
                      <Avatar person={person} index={index} />

                      <div className="friends-person">
                        <strong>{person.fullname}</strong>
                        <span>@{person.username}</span>
                      </div>

                      <span className="friends-status">
                        <Check size={15} />
                        Friends
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="friends-empty">
                    <Users size={30} strokeWidth={1.4} />
                    <h3>
                      {filter
                        ? "No matching friends"
                        : "Your circle is empty"}
                    </h3>
                    <p>
                      {filter
                        ? "Try a different search."
                        : "Find someone by their username."}
                    </p>
                  </div>
                ))}

              {tab === "received" &&
                (received.length ? (
                  received.map((request, index) => (
                    <div
                      className="friends-row"
                      key={request._id}
                    >
                      <Avatar
                        person={request.requester}
                        index={index}
                      />

                      <div className="friends-person">
                        <strong>
                          {request.requester.fullname}
                        </strong>
                        <span>
                          @{request.requester.username}
                        </span>
                      </div>

                      <div className="friends-actions">
                        <button
                          className="friends-primary-button"
                          disabled={!!busy}
                          onClick={() =>
                            performAction(request._id, () =>
                              acceptFriendRequest(request._id)
                            )
                          }
                        >
                          <Check size={16} />
                          Accept
                        </button>

                        <button
                          className="friends-secondary-button"
                          disabled={!!busy}
                          onClick={() =>
                            performAction(request._id, () =>
                              declineFriendRequest(request._id)
                            )
                          }
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="friends-empty">
                    <Inbox size={30} strokeWidth={1.4} />
                    <h3>No incoming requests</h3>
                  </div>
                ))}

              {tab === "sent" &&
                (sent.length ? (
                  sent.map((request, index) => (
                    <div
                      className="friends-row"
                      key={request._id}
                    >
                      <Avatar
                        person={request.recipient}
                        index={index}
                      />

                      <div className="friends-person">
                        <strong>
                          {request.recipient.fullname}
                        </strong>
                        <span>
                          @{request.recipient.username}
                        </span>
                      </div>

                      <button
                        className="friends-secondary-button"
                        disabled={!!busy}
                        onClick={() =>
                          performAction(request._id, () =>
                            cancelFriendRequest(request._id)
                          )
                        }
                      >
                        Cancel
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="friends-empty">
                    <UserPlus size={30} strokeWidth={1.4} />
                    <h3>No pending sent requests</h3>
                  </div>
                ))}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
