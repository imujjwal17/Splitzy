// app/dashboard/layout.tsx
import React from "react";
import Sidebar from "../../components/sidebar";

export const metadata = {
  title: "Dashboard | Splitzy",
  description: "Manage your expenses, groups, and more.",
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen">
      <Sidebar />
      <main className="flex-1 bg-[#0A0A0B] text-white p-6 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}