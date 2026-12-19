import type { Metadata } from "next";
import type { ReactNode } from "react";
import AuthGuard from "../../components/AuthGuard";

export const metadata: Metadata = {
  title: "Dashboard | Splitzy",
  description: "Manage your expenses, groups, and more.",
};

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <AuthGuard>{children}</AuthGuard>;
}