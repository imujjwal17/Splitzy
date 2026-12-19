"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import axios from "axios";

import {
  ArrowLeft,
  Plane,
  House,
  Users,
  Utensils,
  Heart,
  Shapes,
  Pencil,
  UserPlus,
  Wallet,
  ArrowUpDown,
  ReceiptText,
  Plus,
  Loader2,
  X,
} from "lucide-react";

import {
  getGroupById,
  updateGroup,
  addGroupMembers,
} from "@/api/groups";

import { getFriends } from "@/api/friends";
import { getCurrentUser } from "@/api/auth";

type Person = {
  _id: string;
  fullname: string;
  username: string;
};

type Group = {
  _id: string;
  name: string;
  description: string;
  category: string;
  createdBy: Person;
  members: Person[];
};

const categories = [
  { id: "travel", label: "Travel", icon: Plane },
  { id: "home", label: "Home", icon: House },
  { id: "friends", label: "Friends", icon: Users },
  { id: "food", label: "Food", icon: Utensils },
  { id: "couple", label: "Couple", icon: Heart },
  { id: "other", label: "Other", icon: Shapes },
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

export default function GroupDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const groupId = params.id;

  const [group, setGroup] = useState<Group | null>(null);
  const [userId, setUserId] = useState("");
  const [friends, setFriends] = useState<Person[]>([]);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  const [friendsLoading, setFriendsLoading] = useState(false);
  const [friendsFailed, setFriendsFailed] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("other");
  const [selected, setSelected] = useState<string[]>([]);

  const handleError = useCallback(
    (err: unknown, fallback: string) => {
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 401) {
          localStorage.removeItem("splitzy_token");
          router.replace("/login");
          return;
        }

        setError(err.response?.data?.message || fallback);
      } else {
        setError(fallback);
      }
    },
    [router]
  );

  const loadGroup = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("splitzy_token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const [result, user] = await Promise.all([
        getGroupById(groupId),
        getCurrentUser(token),
      ]);

      setGroup(result.group);
      setUserId(user._id || user.id);
    } catch (err) {
      handleError(err, "Unable to load this group.");
    } finally {
      setLoading(false);
    }
  }, [groupId, router, handleError]);

  useEffect(() => {
    void loadGroup();
  }, [loadGroup]);

  const isCreator = group?.createdBy?._id === userId;

  const theme =
    categories.find((item) => item.id === group?.category) ||
    categories[categories.length - 1];

  const CategoryIcon = theme.icon;

  const availableFriends = friends.filter(
    (friend) =>
      !group?.members.some(
        (member) => member._id === friend._id
      )
  );

  const remainingSlots = Math.max(
    0,
    50 - (group?.members.length ?? 0)
  );

  function openEditor() {
    if (!group || !isCreator) return;

    setName(group.name);
    setDescription(group.description || "");
    setCategory(group.category);
    setError("");
    setMessage("");
    setAdding(false);
    setEditing(true);
  }

  async function openMembers() {
    if (!isCreator) return;

    setAdding(true);
    setEditing(false);
    setSelected([]);
    setError("");
    setMessage("");
    setFriendsLoading(true);
    setFriendsFailed(false);

    try {
      const result = await getFriends();
      setFriends(result.friends ?? []);
    } catch (err) {
      setFriendsFailed(true);
      handleError(err, "Unable to load friends.");
    } finally {
      setFriendsLoading(false);
    }
  }

  async function saveDetails(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!isCreator || busy) return;

    if (name.trim().length < 2) {
      setError("Enter a group name with at least 2 characters.");
      return;
    }

    setBusy(true);
    setError("");
    setMessage("");

    try {
      const result = await updateGroup(groupId, {
        name: name.trim(),
        description: description.trim(),
        category,
      });

      setGroup(result.group);
      setEditing(false);
      setMessage("Group updated successfully.");
    } catch (err) {
      handleError(err, "Unable to update group.");
    } finally {
      setBusy(false);
    }
  }

  async function saveMembers() {
    if (!isCreator || busy || selected.length === 0) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      const result = await addGroupMembers(groupId, selected);

      setGroup(result.group);
      setAdding(false);
      setSelected([]);
      setMessage("Members added successfully.");
    } catch (err) {
      handleError(err, "Unable to add members.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="group-detail-page">
        <div className="groups-state">
          <Loader2 size={28} className="groups-spinner" />
          <p>Loading your group...</p>
        </div>
      </div>
    );
  }

  if (!group) {
    return (
      <div className="group-detail-page">
        <Link href="/groups" className="create-group-back">
          <ArrowLeft size={17} />
          Shared spaces
        </Link>

        <div className="groups-state">
          <p>{error || "Group not found."}</p>

          <button
            className="groups-primary-button"
            onClick={loadGroup}
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="group-detail-page">
      <Link href="/groups" className="create-group-back">
        <ArrowLeft size={17} />
        Shared spaces
      </Link>

      <header className="group-detail-hero border-beam">
        <div className="group-detail-hero-top">
          <div className="group-detail-icon">
            <CategoryIcon size={28} />
          </div>

          {isCreator && (
            <button
              className="group-detail-edit"
              onClick={openEditor}
              disabled={busy}
            >
              <Pencil size={15} />
              Edit group
            </button>
          )}
        </div>

        <h1>{group.name}</h1>

        {group.description && <p>{group.description}</p>}

        <div className="group-detail-meta">
          {theme.label} · {group.members.length}{" "}
          {group.members.length === 1 ? "member" : "members"}
        </div>
      </header>

      {error && (
        <div className="create-group-error" role="alert">
          {error}
        </div>
      )}

      {message && (
        <div className="group-detail-success" role="status">
          {message}
        </div>
      )}

      {editing && isCreator && (
        <form
          className="group-detail-panel group-edit-panel"
          onSubmit={saveDetails}
        >
          <div className="group-panel-heading">
            <h2>Edit group</h2>

            <button
              type="button"
              className="group-close-button"
              disabled={busy}
              onClick={() => setEditing(false)}
              aria-label="Close editor"
            >
              <X size={19} />
            </button>
          </div>

          <fieldset disabled={busy} className="create-group-fields">
            <div className="create-group-field">
              <label htmlFor="edit-group-name">Group name</label>
              <input
                id="edit-group-name"
                className="create-group-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                minLength={2}
                maxLength={60}
                required
              />
            </div>

            <div className="create-group-field">
              <label htmlFor="edit-group-category">Category</label>
              <select
                id="edit-group-category"
                className="create-group-input"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {categories.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="create-group-field">
              <label htmlFor="edit-group-description">
                Description
              </label>

              <textarea
                id="edit-group-description"
                className="create-group-input"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={250}
                rows={3}
              />
            </div>
          </fieldset>

          <button
            className="create-group-submit"
            type="submit"
            disabled={busy || name.trim().length < 2}
          >
            {busy ? "Saving..." : "Save changes"}
          </button>
        </form>
      )}

      <div className="group-detail-stats">
        <div className="group-detail-stat border-beam">
          <div>
            <span>Total expenses</span>
            <Wallet size={21} />
          </div>
          <strong>—</strong>
          <p>Not available yet</p>
        </div>

        <div className="group-detail-stat sand border-beam">
          <div>
            <span>Your balance</span>
            <ArrowUpDown size={21} />
          </div>
          <strong>—</strong>
          <p>Not available yet</p>
        </div>
      </div>

      <div className="group-detail-grid">
        <section className="group-detail-panel border-beam">
          <div className="group-panel-heading">
            <h2>Members</h2>

            {isCreator && (
              <button
                className="group-secondary-button"
                onClick={openMembers}
                disabled={busy || adding || remainingSlots === 0}
              >
                <UserPlus size={16} />
                Add members
              </button>
            )}
          </div>

          <div className="group-detail-members">
            {group.members.map((member, index) => (
              <div className="group-detail-member" key={member._id}>
                <div
                  className="create-member-avatar"
                  style={{
                    background:
                      index % 2 === 0 ? "#D5DFC7" : "#E8D9C1",
                  }}
                >
                  {initials(member.fullname)}
                </div>

                <div className="create-member-info">
                  <strong>
                    {member.fullname}
                    {member._id === userId ? " (you)" : ""}
                  </strong>
                  <span>@{member.username}</span>
                </div>

                <span className="group-member-role">
                  {member._id === group.createdBy?._id
                    ? "Creator"
                    : "Member"}
                </span>
              </div>
            ))}
          </div>

          {adding && isCreator && (
            <div className="group-add-members">
              <div className="group-panel-heading">
                <h3>Add friends</h3>

                <button
                  className="group-close-button"
                  disabled={busy}
                  onClick={() => setAdding(false)}
                  aria-label="Close member picker"
                >
                  <X size={18} />
                </button>
              </div>

              {friendsLoading ? (
                <div className="create-members-state">
                  <Loader2
                    size={22}
                    className="groups-spinner"
                  />
                  Loading friends...
                </div>
              ) : friendsFailed ? (
                <div className="create-members-state">
                  <button
                    className="groups-clear-button"
                    onClick={openMembers}
                  >
                    Try again
                  </button>
                </div>
              ) : availableFriends.length === 0 ? (
                <div className="create-members-state">
                  <Users size={24} />
                  <p>No additional friends to add.</p>

                  <Link
                    href="/friends"
                    className="groups-clear-button"
                  >
                    Find friends
                  </Link>
                </div>
              ) : (
                <>
                  <div className="create-friends-list">
                    {availableFriends.map((friend) => {
                      const checked = selected.includes(friend._id);

                      return (
                        <label
                          key={friend._id}
                          className={`create-member-row ${
                            checked ? "selected" : ""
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
                            checked={checked}
                            disabled={
                              busy ||
                              (!checked &&
                                selected.length >= remainingSlots)
                            }
                            onChange={() =>
                              setSelected((previous) =>
                                checked
                                  ? previous.filter(
                                      (id) => id !== friend._id
                                    )
                                  : [...previous, friend._id]
                              )
                            }
                          />
                        </label>
                      );
                    })}
                  </div>

                  <button
                    className="create-group-submit"
                    disabled={busy || selected.length === 0}
                    onClick={saveMembers}
                  >
                    {busy
                      ? "Adding..."
                      : `Add ${selected.length} ${
                          selected.length === 1
                            ? "member"
                            : "members"
                        }`}
                  </button>
                </>
              )}
            </div>
          )}
        </section>

        <section className="group-detail-panel border-beam">
          <div className="group-panel-heading">
            <h2>Expenses</h2>

            <button
              className="group-secondary-button"
              disabled
              title="Expense management is coming next"
            >
              <Plus size={16} />
              Add expense
            </button>
          </div>

          <div className="group-expenses-empty">
            <div className="group-expenses-icon">
              <ReceiptText size={30} />
            </div>

            <h3>Nothing to split yet.</h3>
            <p>Expense management is coming next.</p>
          </div>
        </section>
      </div>
    </div>
  );
}