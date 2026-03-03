"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api, getErrorMessage } from "@/lib/api";
import { setToken } from "@/lib/auth";

function RegisterInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const next = sp.get("next") || "/dashboard";

  const [name, setName] = useState("Test User");
  const [email, setEmail] = useState("user@example.com");
  const [password, setPassword] = useState("user12345");

  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  return (
    <div className="mx-auto max-w-md rounded-2xl border bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold">Register</h2>

      <div className="mt-4 space-y-3">
        <div>
          <label className="text-sm text-neutral-600">Name</label>
          <input
            className="mt-1 w-full rounded-lg border px-3 py-2"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
          />
        </div>

        <div>
          <label className="text-sm text-neutral-600">Email</label>
          <input
            className="mt-1 w-full rounded-lg border px-3 py-2"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </div>

        <div>
          <label className="text-sm text-neutral-600">Password</label>
          <input
            className="mt-1 w-full rounded-lg border px-3 py-2"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
          />
        </div>

        {err ? <p className="text-sm text-red-600">{err}</p> : null}

        <button
          className="w-full rounded-lg bg-black px-4 py-2 text-white disabled:opacity-50"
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

        <div className="pt-1 text-center text-sm text-neutral-600">
          Already have an account?{" "}
          <Link
            className="font-semibold text-black hover:underline"
            href={`/login?next=${encodeURIComponent(next)}`}
          >
            Login
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-md rounded-2xl border bg-white p-6 shadow-sm">Loading...</div>}>
      <RegisterInner />
    </Suspense>
  );
}