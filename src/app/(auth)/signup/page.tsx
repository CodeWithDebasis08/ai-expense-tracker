"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export default function SignupPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const name = formData.get("name") as string;
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    const confirm = formData.get("confirm") as string;

    if (password !== confirm) {
      setError("Passwords do not match");
      setLoading(false);
      return;
    }

    const res = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error || "Something went wrong");
      setLoading(false);
      return;
    }

    const signInResult = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    setLoading(false);

    if (signInResult?.error) {
      setError("Account created but sign-in failed. Please try logging in.");
    } else {
      router.push("/");
      router.refresh();
    }
  }

  return (
    <div className="w-full max-w-sm animate-fade-in-up">
      <div className="text-center mb-8">
        <h1 className="font-heading text-2xl font-bold text-text-primary">
          Create your account
        </h1>
        <p className="text-sm text-text-secondary mt-2">
          Start tracking your expenses with AI
        </p>
      </div>

      <div className="rounded-xl border border-navy-border bg-navy-light p-6 shadow-lg shadow-black/20">
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-lg bg-alert/10 border border-alert/20 px-4 py-3 text-sm text-alert">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="name" className="text-text-secondary text-xs font-medium">
              Name
            </Label>
            <Input
              id="name"
              name="name"
              type="text"
              placeholder="Your name (optional)"
              className="bg-navy border-navy-border text-text-primary placeholder:text-text-secondary/50 focus-visible:ring-emerald/50 focus-visible:border-emerald/50 h-10"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email" className="text-text-secondary text-xs font-medium">
              Email
            </Label>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="you@example.com"
              required
              className="bg-navy border-navy-border text-text-primary placeholder:text-text-secondary/50 focus-visible:ring-emerald/50 focus-visible:border-emerald/50 h-10"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password" className="text-text-secondary text-xs font-medium">
              Password
            </Label>
            <Input
              id="password"
              name="password"
              type="password"
              placeholder="At least 8 characters"
              required
              minLength={8}
              className="bg-navy border-navy-border text-text-primary placeholder:text-text-secondary/50 focus-visible:ring-emerald/50 focus-visible:border-emerald/50 h-10"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirm" className="text-text-secondary text-xs font-medium">
              Confirm password
            </Label>
            <Input
              id="confirm"
              name="confirm"
              type="password"
              placeholder="Repeat your password"
              required
              minLength={8}
              className="bg-navy border-navy-border text-text-primary placeholder:text-text-secondary/50 focus-visible:ring-emerald/50 focus-visible:border-emerald/50 h-10"
            />
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald hover:bg-emerald/90 active:bg-emerald/80 text-navy font-semibold h-10 transition-all duration-150 active:scale-[0.97]"
          >
            {loading ? "Creating account..." : "Create account"}
          </Button>
        </form>
      </div>

      <p className="text-center text-sm text-text-secondary mt-6">
        Already have an account?{" "}
        <Link
          href="/login"
          className="text-emerald-bright hover:text-emerald font-medium transition-colors duration-150"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
