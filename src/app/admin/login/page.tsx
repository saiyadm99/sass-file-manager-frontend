"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { adminApi, getErrorMessage } from "@/lib/api";
import { setAdminToken } from "@/lib/auth";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@example.com");
  const [password, setPassword] = useState("admin12345");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  return (
    <div className="mx-auto max-w-md rounded-2xl border bg-white p-6 shadow-sm">
      <h1 className="text-xl font-semibold">Admin Login</h1>

      <div className="mt-4 space-y-3">
        <div>
          <label className="text-sm text-neutral-600">Email</label>
          <input
            className="mt-1 w-full rounded-lg border px-3 py-2"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div>
          <label className="text-sm text-neutral-600">Password</label>
          <input
            className="mt-1 w-full rounded-lg border px-3 py-2"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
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
              const res = await adminApi.post("/api/admin/login", { email, password });
              setAdminToken(res.data.data.token);
              router.push("/admin/packages");
            } catch (e: any) {
              setErr(getErrorMessage(e));
            } finally {
              setLoading(false);
            }
          }}
        >
          {loading ? "Logging in..." : "Login"}
        </button>
      </div>
    </div>
  );
}