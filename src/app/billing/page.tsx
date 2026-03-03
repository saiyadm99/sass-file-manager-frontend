"use client";

import { useEffect, useState } from "react";
import { api, getErrorMessage } from "@/lib/api";
import { Package } from "@/lib/types";
import { getToken } from "@/lib/auth";
import { useRouter } from "next/navigation";
import { useUI } from "@/components/ui/UIProvider";

export default function BillingPage() {
  const router = useRouter();
  const ui = useUI();

  const [packages, setPackages] = useState<Package[]>([]);
  const [activeName, setActiveName] = useState<string | null>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!getToken()) router.push("/login");
  }, [router]);

  async function loadAll() {
    const [p, me, h] = await Promise.all([
      api.get("/api/subscriptions/packages"),
      api.get("/api/subscriptions/me"),
      api.get("/api/subscriptions/history")
    ]);

    setPackages(p.data.data);
    setActiveName(me.data.data?.package?.name ?? null);
    setHistory(h.data.data);
  }

  useEffect(() => {
    (async () => {
      setErr(null);
      try {
        await loadAll();
      } catch (e: any) {
        setErr(getErrorMessage(e));
      }
    })();
  }, []);

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border bg-white p-5 shadow-sm">
        <div className="text-lg font-semibold">Billing</div>
        <div className="text-sm text-neutral-600">
          Select a package. Limits are enforced by backend on every action.
        </div>
        <div className="mt-2 text-sm">
          Active: <span className="font-semibold">{activeName ?? "None selected"}</span>
        </div>
        {err ? <div className="mt-2 text-sm text-red-600">{err}</div> : null}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {packages.map((pkg) => {
          const isActive = activeName === pkg.name;

          return (
            <div
              key={pkg.id}
              className={[
                "rounded-3xl border bg-white p-5 shadow-sm transition",
                isActive
                  ? "ring-2 ring-indigo-300 border-indigo-200 bg-gradient-to-br from-indigo-50 to-emerald-50"
                  : "hover:bg-neutral-50/60"
              ].join(" ")}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="text-lg font-semibold">{pkg.name}</div>

                    {isActive ? (
                      <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                        Active
                      </span>
                    ) : null}
                  </div>

                  <div className="text-sm text-neutral-600">
                    Allowed: {pkg.allowedTypes.join(", ")}
                  </div>
                </div>

                <button
                  className={[
                    "rounded-xl px-3 py-2 text-sm text-white transition disabled:opacity-60",
                    isActive ? "bg-neutral-400" : "bg-black hover:bg-neutral-800"
                  ].join(" ")}
                  disabled={isActive}
                  onClick={async () => {
                    try {
                      await api.post("/api/subscriptions/select", { packageId: pkg.id });
                      ui.toast({ type: "success", message: `Switched to ${pkg.name}` });
                      await loadAll();
                    } catch (e: any) {
                      ui.toast({ type: "error", message: getErrorMessage(e) });
                    }
                  }}
                >
                  {isActive ? "Selected" : "Select"}
                </button>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                <div className="rounded-xl border bg-white/70 p-2">Max folders: {pkg.maxFolders}</div>
                <div className="rounded-xl border bg-white/70 p-2">Max depth: {pkg.maxNestingLevel}</div>
                <div className="rounded-xl border bg-white/70 p-2">Max size: {pkg.maxFileSizeMB}MB</div>
                <div className="rounded-xl border bg-white/70 p-2">Total files: {pkg.totalFileLimit}</div>
                <div className="rounded-xl border bg-white/70 p-2 col-span-2">
                  Files/folder: {pkg.filesPerFolder}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-3xl border bg-white p-5 shadow-sm">
        <div className="font-semibold">Subscription History</div>

        <div className="mt-3 space-y-2 text-sm">
          {!history.length ? (
            <p className="text-neutral-600">No history yet.</p>
          ) : (
            history.map((h) => {
              const active = !h.endAt;
              return (
                <div
                  key={h.id}
                  className={[
                    "rounded-2xl border p-4 transition",
                    active ? "border-emerald-200 bg-emerald-50" : "bg-white"
                  ].join(" ")}
                >
                  <div className="flex items-center justify-between">
                    <div className="font-medium">{h.package.name}</div>
                    {active ? (
                      <span className="text-xs font-medium text-emerald-700">Current</span>
                    ) : null}
                  </div>

                  <div className="mt-1 text-neutral-600">
                    {new Date(h.startAt).toLocaleString()} →{" "}
                    {h.endAt ? new Date(h.endAt).toLocaleString() : "Present"}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}