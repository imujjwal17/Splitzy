"use client";
import React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  BookUser,
  LayoutDashboard,
  Clock,
  NotebookText,
  Users,
  UserPlus,
  Settings,
} from "lucide-react";

const mainLinks = [
  { name: "Dashboard", icon: LayoutDashboard, href: "/dashboard" },
  { name: "Friends", icon: BookUser, href: "/friends" },
  { name: "Activity", icon: Clock, href: "/activity" },
  { name: "Ledgers", icon: NotebookText, href: "/ledgers" },
];

const groupLinks = [
  { name: "My Groups", icon: Users, href: "/groups" },
  { name: "Create Groups", icon: UserPlus, href: "/create" },
];

const Sidebar = () => {
  return (
    <aside className="w-[250px] h-screen bg-[#121217] flex flex-col justify-between text-white">
      <div>
        {/* Logo Section */}
        <div className="flex items-center px-4 py-6 space-x-1.5">
          <Image src="/logo_.png" width={60} height={60} alt="Splitzy Logo" />
          <h1 className="text-3xl font-semibold bg-gradient-to-r from-[#facc15] to-[#10b981] bg-clip-text text-transparent">
            Splitzy
          </h1>
        </div>

        {/* Navigation */}
        <div className="px-4 font-rubik">
          <p className="text-gray-500 mb-2">Main</p>
          <ul className="space-y-4">
            {mainLinks.map(({ name, icon: Icon, href }) => (
              <li key={name}>
                <Link href={href} className="flex items-center gap-2  hover:text-[#10b981] transition-colors">
                  <Icon size={18} />
                  <span>{name}</span>
                </Link>
              </li>
            ))}
          </ul>

          <p className="text-gray-500 mt-6 mb-2">Groups</p>
          <ul className="space-y-4">
            {groupLinks.map(({ name, icon: Icon, href }) => (
              <li key={name}>
                <Link href={href} className="flex items-center gap-2 hover:text-[#10b981] transition-colors">
                  <Icon size={18} />
                  <span>{name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Footer */}
      <div className="px-5 py-6">
        <div className="flex items-center space-x-2 mb-3  hover:bg-stone-800 py-2 px-2 rounded-2xl">
          <div className="w-7 h-7 rounded-full bg-gray-300" />
          <span className="text-xl">Profile</span>
        </div>
        <Link href="/settings" className="flex items-center space-x-2   hover:bg-stone-800 py-2 px-2 rounded-2xl">
          <Settings size={25} />
          <span className="text-xl">Settings</span>
        </Link>
      </div>
    </aside>
  );
};

export default Sidebar;
