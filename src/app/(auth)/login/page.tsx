"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const formData = new FormData(e.currentTarget);

    const result = await signIn("credentials", {
      email: formData.get("email") as string,
      password: formData.get("password") as string,
      redirect: false,
    });

    setLoading(false);

    if (result?.error) {
      setError("Invalid email or password");
    } else {
      router.push("/");
      router.refresh();
    }
  }

  return (
    <div className="w-full max-w-sm animate-fade-in-up">
      <div className="text-center mb-8">
        <h1 className="font-heading text-2xl font-bold text-text-primary">
          Welcome back
        </h1>
        <p className="text-sm text-text-secondary mt-2">
          Sign in to your account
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

          <Button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald hover:bg-emerald/90 active:bg-emerald/80 text-navy font-semibold h-10 transition-all duration-150 active:scale-[0.97]"
          >
            {loading ? "Signing in..." : "Sign in"}
          </Button>
        </form>
      </div>

      <p className="text-center text-sm text-text-secondary mt-6">
        Don&apos;t have an account?{" "}
        <Link
          href="/signup"
          className="text-emerald-bright hover:text-emerald font-medium transition-colors duration-150"
        >
          Create one
        </Link>
      </p>
    </div>
  );
}
