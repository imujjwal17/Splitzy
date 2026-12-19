"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { AuthUser } from "./AuthGuard";

import {
  LayoutDashboard,
  Users,
  Clock,
  ReceiptText,
  FolderOpen,
  Plus,
  LogOut,
} from "lucide-react";

const mainLinks = [
  {
    name: "Dashboard",
    icon: LayoutDashboard,
    href: "/dashboard",
  },
  {
    name: "Friends",
    icon: Users,
    href: "/friends",
  },
  {
    name: "Activity",
    icon: Clock,
    href: "/activity",
  },
  {
    name: "Expenses",
    icon: ReceiptText,
    href: "/ledgers",
  },
];

const groupLinks = [
  {
    name: "My groups",
    icon: FolderOpen,
    href: "/groups",
  },
  {
    name: "Create group",
    icon: Plus,
    href: "/create",
  },
];

type SidebarProps = {
  user: AuthUser;
  onLogout: () => void;
};

export default function Sidebar({
  user,
  onLogout,
}: SidebarProps) {
  const pathname = usePathname();

  const displayName =
    user.fullname || user.username || "Splitzy User";

  const initials = displayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((name) => name.charAt(0))
    .join("")
    .toUpperCase();

  function renderLinks(links: typeof mainLinks) {
    return links.map(({ name, icon: Icon, href }) => {
      const active =
        pathname === href ||
        pathname.startsWith(`${href}/`);

      return (
        <li key={href}>
          <Link
            href={href}
            title={name}
            aria-label={name}
            aria-current={active ? "page" : undefined}
            className={`splitzy-nav-link ${
              active ? "active" : ""
            }`}
          >
            <Icon size={19} strokeWidth={1.7} />
            <span>{name}</span>
          </Link>
        </li>
      );
    });
  }

  return (
    <aside className="splitzy-sidebar">
      <Link href="/dashboard" className="sidebar-brand">
        splitzy.
      </Link>

      <nav className="sidebar-navigation">
        <p className="sidebar-label">Workspace</p>

        <ul>{renderLinks(mainLinks)}</ul>

        <p className="sidebar-label sidebar-group-label">
          Groups
        </p>

        <ul>{renderLinks(groupLinks)}</ul>
      </nav>

      <div className="sidebar-account">
        <div className="sidebar-profile">
          <div className="sidebar-avatar">
            {initials}
          </div>

          <div className="sidebar-user-info">
            <p>{displayName}</p>
            <span>@{user.username}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="splitzy-nav-link sidebar-logout"
          aria-label="Sign out"
          title="Sign out"
        >
          <LogOut size={19} strokeWidth={1.7} />
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  );
}