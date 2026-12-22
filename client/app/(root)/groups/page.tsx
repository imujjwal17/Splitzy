"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";

import {
  Plane,
  House,
  Users,
  Utensils,
  Heart,
  Shapes,
  Plus,
  ArrowUpRight,
  Search,
  RefreshCw,
  Loader2,
  FolderOpen,
} from "lucide-react";

import { getGroups } from "@/api/groups";

type Person = {
  _id: string;
  fullname: string;
  username: string;
  avatar?: string;
};

type Category =
  | "travel"
  | "home"
  | "friends"
  | "food"
  | "couple"
  | "other";

type Group = {
  _id: string;
  name: string;
  description: string;
  category: Category;
  createdBy: Person;
  members: Person[];
  createdAt: string;
  updatedAt: string;
};

const categories = {
  travel: {
    label: "Travel",
    icon: Plane,
    background: "#D5DFC7",
    color: "#3E4A22",
  },
  home: {
    label: "Home",
    icon: House,
    background: "#E8D9C1",
    color: "#765238",
  },
  friends: {
    label: "Friends",
    icon: Users,
    background: "#E1E8D7",
    color: "#53623A",
  },
  food: {
    label: "Food",
    icon: Utensils,
    background: "#E9D5C3",
    color: "#8B5E3C",
  },
  couple: {
    label: "Couple",
    icon: Heart,
    background: "#E7DCD1",
    color: "#805F50",
  },
  other: {
    label: "Other",
    icon: Shapes,
    background: "#DFE5D5",
    color: "#53623A",
  },
};

const avatarColors = [
  "#FAF8F3",
  "#B5C5A3",
  "#D6BFA3",
  "#E1E8D7",
  "#E8D9C1",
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

export default function GroupsPage() {
  const router = useRouter();

  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] =
    useState<Category | "all">("all");

  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;

    void getGroups()
      .then((result) => {
        if (active) setGroups(result.groups ?? []);
      })
      .catch((err) => {
        if (!active) return;

        if (
          axios.isAxiosError(err) &&
          err.response?.status === 401
        ) {
          localStorage.removeItem("splitzy_token");
          router.replace("/login");
          return;
        }

        setError("Unable to load groups. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [router, revision]);

  function loadGroups() {
    setLoading(true);
    setError("");
    setRevision((value) => value + 1);
  }

  const filteredGroups = groups.filter((group) => {
    const query = search.trim().toLowerCase();

    const matchesSearch =
      group.name.toLowerCase().includes(query) ||
      (group.description || "")
        .toLowerCase()
        .includes(query);

    const matchesCategory =
      category === "all" ||
      group.category === category;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="groups-page">
      <header className="groups-heading">
        <div>
          <h1>Shared spaces.</h1>

          <p>
            {loading || error
              ? "Your groups"
              : `${groups.length} ${
                  groups.length === 1 ? "group" : "groups"
                }`}
          </p>
        </div>

        <div className="groups-heading-actions">
          <button
            type="button"
            className="groups-refresh"
            onClick={loadGroups}
            disabled={loading}
            aria-label="Refresh groups"
            title="Refresh groups"
          >
            <RefreshCw size={17} />
          </button>

          <Link
            href="/create"
            className="groups-primary-button"
          >
            <Plus size={18} />
            New group
          </Link>
        </div>
      </header>

      <div className="groups-toolbar">
        <div className="groups-search">
          <Search size={17} />

          <input
            type="search"
            placeholder="Find a group"
            aria-label="Find a group"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="groups-filters">
          <button
            type="button"
            className={category === "all" ? "active" : ""}
            onClick={() => setCategory("all")}
            aria-pressed={category === "all"}
          >
            All
          </button>

          {Object.entries(categories).map(([key, item]) => (
            <button
              type="button"
              key={key}
              className={category === key ? "active" : ""}
              onClick={() => setCategory(key as Category)}
              aria-pressed={category === key}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="groups-state">
          <Loader2 className="groups-spinner" size={28} />
          <p>Loading your groups...</p>
        </div>
      ) : error ? (
        <div className="groups-state" role="alert">
          <FolderOpen size={32} />
          <p>{error}</p>

          <button
            className="groups-primary-button"
            onClick={loadGroups}
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          {filteredGroups.length === 0 &&
            (search.trim() || category !== "all") && (
              <div className="groups-state">
                <Search size={30} />
                <h3>No matching groups</h3>

                <button
                  className="groups-clear-button"
                  onClick={() => {
                    setSearch("");
                    setCategory("all");
                  }}
                >
                  Clear filters
                </button>
              </div>
            )}

          <div className="groups-grid">
            {filteredGroups.map((group) => {
              const theme =
                categories[group.category] ||
                categories.other;

              const CategoryIcon = theme.icon;

              return (
                <Link
                  href={`/groups/${group._id}`}
                  key={group._id}
                  className="group-tile group-tile-link border-beam"
                  style={{
                    background: theme.background,
                    color: theme.color,
                  }}
                >
                  <div className="group-tile-top">
                    <div className="group-category-icon">
                      <CategoryIcon size={24} />
                    </div>

                    <span className="group-category-label">
                      {theme.label}
                    </span>
                  </div>

                  <div className="group-tile-content">
                    <h2>{group.name}</h2>

                    <p>
                      {group.description ||
                        "No description added"}
                    </p>
                  </div>

                  <div className="group-tile-footer">
                    <div className="group-avatar-stack">
                      {group.members
                        .slice(0, 4)
                        .map((member, index) => (
                          <div
                            key={member._id}
                            className="group-member-avatar"
                            title={member.fullname}
                            style={{
                              background:
                                avatarColors[
                                  index % avatarColors.length
                                ],
                            }}
                          >
                            {initials(member.fullname)}
                          </div>
                        ))}

                      {group.members.length > 4 && (
                        <div className="group-member-avatar group-extra-avatar">
                          +{group.members.length - 4}
                        </div>
                      )}
                    </div>

                    <span className="group-member-count">
                      {group.members.length}{" "}
                      {group.members.length === 1
                        ? "member"
                        : "members"}
                    </span>
                  </div>

                  <div className="group-tile-bottom">
                    <span>
                      Created by{" "}
                      {group.createdBy?.fullname ||
                        "Unknown user"}
                    </span>
                    <span className="group-view-arrow">
                      <ArrowUpRight size={17} />
                    </span>
                  </div>
                </Link>
              );
            })}

            <Link
              href="/create"
              className="group-create-tile"
            >
              <div className="group-create-icon">
                <Plus size={28} />
              </div>

              <h2>Create a group</h2>
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
