"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";

import {
  ArrowLeft,
  ArrowRight,
  Plane,
  House,
  Users,
  Utensils,
  Heart,
  Shapes,
  Lock,
  Check,
  Loader2,
  Search,
} from "lucide-react";

import { getFriends } from "@/api/friends";
import { createGroup } from "@/api/groups";
import { getCurrentUser } from "@/api/auth";

type Person = {
  _id: string;
  fullname: string;
  username: string;
};

const categories = [
  { id: "travel", label: "Travel", icon: Plane, color: "#D5DFC7" },
  { id: "home", label: "Home", icon: House, color: "#E8D9C1" },
  { id: "friends", label: "Friends", icon: Users, color: "#E1E8D7" },
  { id: "food", label: "Food", icon: Utensils, color: "#E9D5C3" },
  { id: "couple", label: "Couple", icon: Heart, color: "#E7DCD1" },
  { id: "other", label: "Other", icon: Shapes, color: "#DFE5D5" },
];

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

export default function CreateGroupPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("other");

  const [user, setUser] = useState<Person | null>(null);
  const [friends, setFriends] = useState<Person[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadData() {
      setLoading(true);
      setLoadFailed(false);
      setError("");

      const token = localStorage.getItem("splitzy_token");

      if (!token) {
        router.replace("/login");
        return;
      }

      try {
        const [currentUser, result] = await Promise.all([
          getCurrentUser(token),
          getFriends(),
        ]);

        if (!active) return;

        setUser(currentUser);
        setFriends(result.friends ?? []);
      } catch (err) {
        if (!active) return;

        if (
          axios.isAxiosError(err) &&
          err.response?.status === 401
        ) {
          localStorage.removeItem("splitzy_token");
          router.replace("/login");
          return;
        }

        setLoadFailed(true);
        setError("Unable to load your friends. Please try again.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadData();

    return () => {
      active = false;
    };
  }, [router, retry]);

  function toggleFriend(id: string) {
    setSelected((previous) => {
      if (previous.includes(id)) {
        return previous.filter((item) => item !== id);
      }

      if (previous.length >= 49) return previous;

      return [...previous, id];
    });
  }

  const filteredFriends = friends.filter((friend) =>
    `${friend.fullname} ${friend.username}`
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting || loading || loadFailed || !user) return;

    setError("");

    if (name.trim().length < 2 || name.trim().length > 60) {
      setError("Group name must contain 2 to 60 characters.");
      return;
    }

    if (description.trim().length > 250) {
      setError("Description cannot exceed 250 characters.");
      return;
    }

    setSubmitting(true);

    try {
      await createGroup({
        name: name.trim(),
        description: description.trim(),
        category,
        memberIds: selected,
      });

      router.replace("/groups");
    } catch (err) {
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 401) {
          localStorage.removeItem("splitzy_token");
          router.replace("/login");
          return;
        }

        setError(
          err.response?.data?.message ||
          "Unable to create group. Please try again."
        );
      } else {
        setError("Something went wrong. Please try again.");
      }

      setSubmitting(false);
    }
  }

  return (
    <div className="create-group-page">
      <Link href="/groups" className="create-group-back">
        <ArrowLeft size={17} />
        Shared spaces
      </Link>

      <header className="create-group-heading">
        <h1>Create a group.</h1>
      </header>

      <form
        className="create-group-card border-beam"
        onSubmit={handleSubmit}
      >
        <fieldset disabled={submitting} className="create-group-fields">
          <div className="create-group-field">
            <label htmlFor="group-name">Group name</label>

            <input
              id="group-name"
              className="create-group-input"
              placeholder="e.g. Weekend getaway"
              value={name}
              onChange={(e) => setName(e.target.value)}
              minLength={2}
              maxLength={60}
              required
            />
          </div>

          <div className="create-group-field">
            <span className="create-group-label">Category</span>

            <div
              className="create-category-grid"
              role="group"
              aria-label="Group category"
            >
              {categories.map((item) => {
                const Icon = item.icon;
                const active = category === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    className={`create-category ${
                      active ? "selected" : ""
                    }`}
                    style={{
                      background: active ? item.color : undefined,
                    }}
                    onClick={() => setCategory(item.id)}
                  >
                    <Icon size={23} />
                    <span>{item.label}</span>

                    {active && (
                      <Check
                        size={14}
                        className="create-category-check"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="create-group-field">
            <div className="create-label-row">
              <label htmlFor="group-description">
                Description
              </label>

              <span>Optional</span>
            </div>

            <textarea
              id="group-description"
              className="create-group-input"
              placeholder="What's this group about?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={250}
              rows={3}
            />

            <span className="create-character-count">
              {description.length}/250
            </span>
          </div>

          <section className="create-members-section">
            <div className="create-members-heading">
              <h2>Who&apos;s joining?</h2>

              {!loading && !loadFailed && (
                <span>{selected.length + 1} members</span>
              )}
            </div>

            {loading ? (
              <div className="create-members-state">
                <Loader2
                  size={22}
                  className="groups-spinner"
                />
                Loading your friends...
              </div>
            ) : loadFailed ? (
              <div className="create-members-state">
                <button
                  type="button"
                  className="groups-clear-button"
                  onClick={() => setRetry((value) => value + 1)}
                >
                  Try again
                </button>
              </div>
            ) : (
              <>
                {user && (
                  <div className="create-member-row creator">
                    <div className="create-member-avatar">
                      {initials(user.fullname)}
                    </div>

                    <div className="create-member-info">
                      <strong>{user.fullname} (you)</strong>
                      <span>Group creator</span>
                    </div>

                    <Lock size={16} />
                  </div>
                )}

                {friends.length > 0 && (
                  <div className="create-friend-search">
                    <Search size={17} />

                    <input
                      type="search"
                      aria-label="Find a friend"
                      placeholder="Find a friend"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>
                )}

                <div className="create-friends-list">
                  {filteredFriends.map((friend) => {
                    const isSelected = selected.includes(friend._id);

                    return (
                      <label
                        key={friend._id}
                        className={`create-member-row ${
                          isSelected ? "selected" : ""
                        }`}
                      >
                        <div className="create-member-avatar friend">
                          {initials(friend.fullname)}
                        </div>

                        <div className="create-member-info">
                          <strong>{friend.fullname}</strong>
                          <span>@{friend.username}</span>
                        </div>

                        <input
                          type="checkbox"
                          checked={isSelected}
                          disabled={
                            !isSelected && selected.length >= 49
                          }
                          onChange={() => toggleFriend(friend._id)}
                        />
                      </label>
                    );
                  })}
                </div>

                {friends.length === 0 && (
                  <div className="create-members-state">
                    <Users size={24} />

                    <p>
                      No friends yet. You can still create a group.
                    </p>

                    <Link
                      href="/friends"
                      className="groups-clear-button"
                    >
                      Find friends
                    </Link>
                  </div>
                )}

                {friends.length > 0 &&
                  filteredFriends.length === 0 && (
                    <p className="create-members-state">
                      No matching friends.
                    </p>
                  )}

                <p className="create-member-note">
                  You can add more friends later. Maximum 50 members.
                </p>
              </>
            )}
          </section>
        </fieldset>

        {error && (
          <div className="create-group-error" role="alert">
            {error}
          </div>
        )}

        <button
          type="submit"
          className="create-group-submit"
          disabled={
            loading ||
            loadFailed ||
            submitting ||
            !user ||
            name.trim().length < 2
          }
        >
          {submitting ? (
            <>
              <Loader2
                size={18}
                className="groups-spinner"
              />
              Creating group...
            </>
          ) : (
            <>
              Create group
              <ArrowRight size={18} />
            </>
          )}
        </button>
      </form>
    </div>
  );
}
