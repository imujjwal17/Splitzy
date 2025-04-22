"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();

  const goToLogin = () => {
    router.push("/login"); // Replace with "/signup" for signup
  };
  return (
    <main className="p-4 flex items-center min-h-screen justify-center flex-col">
      <h1 className="text-3xl text-center font-serif mb-4">This is a Landing Page.</h1>
      <Link
      href="/signup"
      className="mt-4 px-4 py-2 my-4 bg-blue-500 text-white rounded hover:bg-blue-600"
      >
        Go to Login
      </Link>
    </main>
  );
}


