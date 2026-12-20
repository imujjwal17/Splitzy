"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import axios from "axios";

import {
  X,
  Plane,
  House,
  Users,
  Utensils,
  Heart,
  Shapes,
  ChevronRight,
  Loader2,
  Plus,
} from "lucide-react";

import { getGroups } from "@/api/groups";
import { getCurrentUser } from "@/api/auth";
import ExpenseDrawer from "@/components/ExpenseDrawer";
import type { Person } from "@/types/dashboard";

interface Group {
  _id: string;
  name: string;
  category: string;
  members: Person[];
}

interface Props {
  onClose: () => void;
  onSaved: () => void;
}

const categories = {
  travel: { icon: Plane, color: "#D5DFC7" },
  home: { icon: House, color: "#E8D9C1" },
  friends: { icon: Users, color: "#E1E8D7" },
  food: { icon: Utensils, color: "#E9D5C3" },
  couple: { icon: Heart, color: "#E7DCD1" },
  other: { icon: Shapes, color: "#DFE5D5" },
};

export default function QuickExpense({
  onClose,
  onSaved,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [groups, setGroups] = useState<Group[]>([]);
  const [selected, setSelected] = useState<Group | null>(null);
  const [userId, setUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!selected && dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) dialog.close();
    };
  }, [selected]);

  useEffect(() => {
    let active = true;

    async function loadGroups() {
      setLoading(true);
      setError("");

      try {
        const token = localStorage.getItem("splitzy_token");

        if (!token) {
          window.location.replace("/login");
          return;
        }

        const [result, user] = await Promise.all([
          getGroups(),
          getCurrentUser(token),
        ]);

        if (!active) return;

        const id = user._id ?? user.id;

        if (!id) {
          throw new Error("User ID unavailable");
        }

        setGroups(result.groups ?? []);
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

        setError("Unable to load your groups.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadGroups();

    return () => {
      active = false;
    };
  }, [attempt]);

  const filtered = groups.filter((group) =>
    group.name.toLowerCase().includes(
      query.trim().toLowerCase()
    )
  );

  if (selected) {
    return (
      <ExpenseDrawer
        groupId={selected._id}
        groupName={selected.name}
        members={selected.members}
        userId={userId}
        onClose={onClose}
        onSaved={onSaved}
      />
    );
  }

  return (
    <dialog
      ref={dialogRef}
      className="quick-expense-dialog"
      aria-labelledby="quick-expense-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="quick-expense-header">
        <div>
          <h2 id="quick-expense-title">Choose a group</h2>
          <p>Where are we splitting today?</p>
        </div>

        <button
          type="button"
          className="quick-expense-close"
          aria-label="Close group selector"
          onClick={onClose}
        >
          <X size={21} />
        </button>
      </div>

      {loading ? (
        <div className="dashboard-loading" role="status">
          <Loader2 size={24} className="dashboard-spin" />
          Loading your groups...
        </div>
      ) : error ? (
        <div className="quick-expense-empty" role="alert">
          <p>{error}</p>
          <button
            className="dashboard-primary-button"
            onClick={() => setAttempt((value) => value + 1)}
          >
            Try again
          </button>
        </div>
      ) : groups.length === 0 ? (
        <div className="quick-expense-empty">
          <Users size={32} />
          <h3>No groups yet</h3>
          <p>Create a group to start splitting expenses.</p>

          <Link
            href="/create"
            className="dashboard-primary-button"
            onClick={onClose}
          >
            <Plus size={17} />
            Create group
          </Link>
        </div>
      ) : (
        <>
          <input
            className="quick-expense-search"
            placeholder="Search your groups..."
            aria-label="Search groups"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />

          <div className="quick-expense-list">
            {filtered.map((group) => {
              const category =
                categories[
                  group.category as keyof typeof categories
                ] ?? categories.other;

              const Icon = category.icon;

              return (
                <button
                  type="button"
                  key={group._id}
                  className="quick-expense-group"
                  disabled={
                    !userId ||
                    !group.members.some(
                      (member) => member._id === userId
                    )
                  }
                  onClick={() => setSelected(group)}
                >
                  <span
                    className="quick-expense-icon"
                    style={{ background: category.color }}
                  >
                    <Icon size={23} strokeWidth={1.7} />
                  </span>

                  <span className="quick-expense-info">
                    <strong>{group.name}</strong>
                    <small>
                      {group.members.length}{" "}
                      {group.members.length === 1
                        ? "member"
                        : "members"}
                    </small>
                  </span>

                  <ChevronRight size={19} />
                </button>
              );
            })}

            {filtered.length === 0 && (
              <p className="quick-expense-empty">
                No matching groups.
              </p>
            )}
          </div>
        </>
      )}
    </dialog>
  );
}
