"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api, getErrorMessage } from "@/lib/api";
import { setToken } from "@/lib/auth";

export default function RegisterPage() {
  const router = useRouter();
  const sp = useSearchParams();

  const next = sp.get("next") || "/dashboard";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const loginHref = `/login?next=${encodeURIComponent(next)}`;

  return (
    <div className="mx-auto max-w-md rounded-3xl border bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold">Create account</h2>
      <p className="mt-1 text-sm text-neutral-600">Create your account to start uploading files.</p>

      <div className="mt-5 space-y-4">
        <div>
          <label className="text-sm text-neutral-600">Name</label>
          <input
            className="mt-1 w-full rounded-xl border px-3 py-2 outline-none focus:ring-2 focus:ring-neutral-200"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            autoComplete="name"
          />
        </div>

        <div>
          <label className="text-sm text-neutral-600">Email</label>
          <input
            className="mt-1 w-full rounded-xl border px-3 py-2 outline-none focus:ring-2 focus:ring-neutral-200"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
          />
        </div>

        <div>
          <label className="text-sm text-neutral-600">Password</label>
          <input
            className="mt-1 w-full rounded-xl border px-3 py-2 outline-none focus:ring-2 focus:ring-neutral-200"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type="password"
            placeholder="Create a password"
            autoComplete="new-password"
          />
        </div>

        {err ? (
          <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {err}
          </p>
        ) : null}

        <button
          className="w-full rounded-xl bg-neutral-900 px-4 py-2.5 text-white shadow-sm transition hover:bg-neutral-800 disabled:opacity-50"
          disabled={loading}
          onClick={async () => {
            setErr(null);
            setLoading(true);
            try {
              const res = await api.post("/api/auth/register", { name, email, password });
              setToken(res.data.data.token);
              router.push(next);
            } catch (e: any) {
              setErr(getErrorMessage(e));
            } finally {
              setLoading(false);
            }
          }}
        >
          {loading ? "Creating..." : "Register"}
        </button>

        <div className="text-center text-sm text-neutral-600">
          Already have an account?{" "}
          <Link href={loginHref} className="font-semibold text-neutral-900 hover:underline">
            Login
          </Link>
        </div>
      </div>
    </div>
  );
}