"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import axios from "axios";
import { getCurrentUser, logoutUser } from "../api-client/auth";
import Sidebar from "./sidebar";

export type AuthUser = {
  _id?: string;
  id?: string;
  fullname: string;
  username: string;
  email: string;
};

export default function AuthGuard({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();

  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    async function verifySession() {
      setLoading(true);
      setError("");


      try {
        const currentUser = await getCurrentUser();

        if (!active) return;

        if (!currentUser) {
          router.replace("/login");
          return;
        }

        setUser(currentUser);
        setLoading(false);
      } catch (err: unknown) {
        if (!active) return;

        if (
          axios.isAxiosError(err) &&
          [401, 403].includes(err.response?.status ?? 0)
        ) {
          router.replace("/login");
          return;
        }

        setError(
          "We couldn't connect to Splitzy. Please try again."
        );

        setLoading(false);
      }
    }

    verifySession();

    return () => {
      active = false;
    };
  }, [router, attempt]);

  async function handleLogout() {
    setLoading(true);
    setError("");

    try {
      await logoutUser();
    } catch (err) {
      if (
        !axios.isAxiosError(err) ||
        err.response?.status !== 401
      ) {
        setError("Unable to sign out. Please try again.");
        setLoading(false);
        return;
      }
    }

    setUser(null);
    window.location.replace("/login");
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF8F3] flex flex-col items-center justify-center gap-4 text-[#3E4A22]">
        <span className="text-4xl font-bold tracking-tighter">
          splitzy.
        </span>

        <Loader2 size={22} className="animate-spin" />

        <p className="text-sm">
          Loading your workspace...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#FAF8F3] flex flex-col items-center justify-center gap-4 p-6 text-[#3E4A22]">
        <p className="text-sm text-center">{error}</p>

        <button
          onClick={() => setAttempt((value) => value + 1)}
          className="rounded-xl bg-[#3E4A22] px-5 py-3 text-white text-sm"
        >
          Try again
        </button>

        <button
          onClick={handleLogout}
          className="text-sm underline"
        >
          Back to sign in
        </button>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="splitzy-shell">
        <Sidebar user={user} onLogout={handleLogout} />

        <main className="splitzy-main">
            {children}
        </main>
    </div>
  );
}

