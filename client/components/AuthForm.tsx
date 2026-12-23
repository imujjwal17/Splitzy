"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";
import axios from "axios";
import { loginUser, registerUser } from "../api-client/auth";

type AuthFormProps = {
  mode: "login" | "signup";
};

export default function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const isSignup = mode === "signup";

  const [fullname, setFullname] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading) return;

    if (
      isSignup &&
      (
        Array.from(password).length < 15 ||
        new TextEncoder().encode(password).length > 72
      )
    ) {
      setError(
        "Password must be at least 15 characters and at most 72 bytes."
      );
      return;
    }

    setError("");
    setLoading(true);

    let accountCreated = false;

    try {
      if (isSignup) {
        await registerUser({
          fullname: fullname.trim(),
          username: username.trim(),
          email: email.trim(),
          password,
        });

        accountCreated = true;
      }

      const result = await loginUser({
        email: email.trim(),
        password,
      });

      if (!result.user) {
        throw new Error("Authentication session missing");
      }


      router.replace("/dashboard");
    } catch (err: unknown) {
      if (accountCreated) {
        setError(
          "Your account was created successfully. Please sign in."
        );
        return;
      }

      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message ||
            "Unable to connect. Please try again."
        );
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      {/* Animated background */}

      <div
        className="auth-glow auth-glow-one"
        aria-hidden="true"
      />

      <div
        className="auth-glow auth-glow-two"
        aria-hidden="true"
      />

      {/* Brand */}

      <Link href="/" className="auth-logo">
        splitzy.
      </Link>

      {/* Frosted glass card */}

      <section
        className="auth-card border-beam"
        aria-labelledby="auth-heading"
      >
          <h1 id="auth-heading" className="auth-heading">
            {isSignup ? "Create an account." : "Welcome back."}
          </h1>

        <form onSubmit={handleSubmit} className="auth-form">

          {isSignup && (
            <>
              <div>
                <label htmlFor="fullname" className="auth-label">
                  Full name
                </label>

                <input
                  id="fullname"
                  name="fullname"
                  className="auth-input"
                  placeholder="Your full name"
                  value={fullname}
                  onChange={(e) => setFullname(e.target.value)}
                  autoComplete="name"
                  maxLength={100}
                  required
                />
              </div>

              <div>
                <label htmlFor="username" className="auth-label">
                  Username
                </label>

                <input
                  id="username"
                  name="username"
                  className="auth-input"
                  placeholder="your_username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  pattern="[a-zA-Z0-9_]{3,30}"
                  title="Use 3–30 letters, numbers or underscores"
                  minLength={3}
                  maxLength={30}
                  required
                />
              </div>
            </>
          )}

          {/* Email */}

          <div>
            <label htmlFor="email" className="auth-label">
              Email address
            </label>

            <input
              id="email"
              name="email"
              type="email"
              className="auth-input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          {/* Password */}

          <div>
            <label htmlFor="password" className="auth-label">
              Password
            </label>

            <div className="auth-password">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                className="auth-input"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={
                  isSignup ? "new-password" : "current-password"
                }
                minLength={isSignup ? 15 : undefined}
                required
              />

              <button
                type="button"
                className="auth-password-toggle"
                aria-label={
                  showPassword ? "Hide password" : "Show password"
                }
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? (
                  <EyeOff size={17} strokeWidth={1.7} />
                ) : (
                  <Eye size={17} strokeWidth={1.7} />
                )}
              </button>
            </div>

            {isSignup && (
              <p className="auth-hint">
                Use at least 15 characters. Passphrases work well.
              </p>
            )}
          </div>

          {/* Error message */}

          {error && (
            <div className="auth-error" role="alert">
              {error}
            </div>
          )}

          {/* Submit */}

          <button
            type="submit"
            className="auth-submit"
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                {isSignup ? "Creating account..." : "Signing in..."}
              </>
            ) : (
              <>
                {isSignup ? "Create account" : "Sign in"}
                <ArrowRight size={17} strokeWidth={1.8} />
              </>
            )}
          </button>
        </form>

        {/* Switch authentication mode */}

        <p className="auth-switch">
          {isSignup
            ? "Already a member?"
            : "New here?"}{" "}

          <Link href={isSignup ? "/login" : "/signup"}>
            {isSignup ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </section>

      <footer className="auth-footer">
        Split expenses, not friendships.
      </footer>
    </main>
  );
}

