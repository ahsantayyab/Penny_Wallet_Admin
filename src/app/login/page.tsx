"use client";

import { FormEvent, useState } from "react";
import { Button, INPUT, Notice } from "@/components/ui";
import { send } from "@/lib/api";

export default function LoginPage() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setError("");
    setBusy(true);
    try {
      const { user } = await send<{ user: { role: string } }>("/api/auth/login", "POST", { email: form.get("email"), password: form.get("password") });
      if (user.role !== "admin") {
        await send("/api/auth/logout", "POST");
        throw new Error("This page is for administrators only.");
      }
      window.location.assign("/");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-deep p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-3xl bg-surface p-8 shadow-2xl">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-[#d9834f] font-extrabold text-[#3f1d08]" aria-hidden>PW</span>
        <h1 className="text-2xl font-bold">Penny Wallet Admin</h1>
        {error && <Notice>{error}</Notice>}
        <label className="block text-sm font-medium">
          Email
          <input name="email" type="email" required autoComplete="username" className={`${INPUT} mt-1`} />
        </label>
        <label className="block text-sm font-medium">
          Password
          <input name="password" type="password" required autoComplete="current-password" className={`${INPUT} mt-1`} />
        </label>
        <Button type="submit" kind="main" disabled={busy} className="w-full">{busy ? "Signing in…" : "Log in"}</Button>
      </form>
    </main>
  );
}
