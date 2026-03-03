"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { adminApi, getErrorMessage } from "@/lib/api";
import { getAdminToken } from "@/lib/auth";
import type { FileType, Package } from "@/lib/types";
import { useUI } from "@/components/ui/UIProvider";

const ALL_TYPES: FileType[] = ["IMAGE", "VIDEO", "PDF", "AUDIO"];

function defaultForm(): Omit<Package, "id"> {
  return {
    name: "",
    maxFolders: 10,
    maxNestingLevel: 2,
    allowedTypes: ["IMAGE", "PDF"],
    maxFileSizeMB: 5,
    totalFileLimit: 20,
    filesPerFolder: 5,
    isActive: true
  };
}

export default function AdminPackagesPage() {
  const router = useRouter();
  const ui = useUI();

  const [items, setItems] = useState<Package[]>([]);
  const [selected, setSelected] = useState<Package | null>(null);
  const [form, setForm] = useState(defaultForm());
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const mode = useMemo(() => (selected ? "edit" : "create"), [selected]);

  useEffect(() => {
    if (!getAdminToken()) router.push("/admin/login");
  }, [router]);

  async function load() {
    const res = await adminApi.get("/api/admin/packages");
    setItems(res.data.data);
  }

  useEffect(() => {
    (async () => {
      setErr(null);
      try {
        await load();
      } catch (e: any) {
        const msg = getErrorMessage(e);
        setErr(msg);
        ui.toast({ type: "error", title: "Load failed", message: msg });
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function setField<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm((p) => ({ ...p, [k]: v }));
  }

  function toggleType(t: FileType) {
    setForm((p) => {
      const has = p.allowedTypes.includes(t);
      const next = has ? p.allowedTypes.filter((x) => x !== t) : [...p.allowedTypes, t];
      return { ...p, allowedTypes: next };
    });
  }

  async function submit() {
    if (!form.name.trim()) {
      ui.toast({ type: "warning", message: "Package name is required" });
      return;
    }
    if (!form.allowedTypes.length) {
      ui.toast({ type: "warning", message: "Select at least one allowed file type" });
      return;
    }

    setLoading(true);
    setErr(null);

    try {
      if (mode === "create") {
        await adminApi.post("/api/admin/packages", form);
        ui.toast({ type: "success", message: "Package created" });
      } else {
        await adminApi.patch(`/api/admin/packages/${selected!.id}`, form);
        ui.toast({ type: "success", message: "Package updated" });
      }

      setSelected(null);
      setForm(defaultForm());
      await load();
    } catch (e: any) {
      const msg = getErrorMessage(e);
      setErr(msg);
      ui.toast({ type: "error", title: "Save failed", message: msg });
    } finally {
      setLoading(false);
    }
  }

  async function remove(id: string) {
    const ok = await ui.confirm({
      title: "Delete package",
      message: "Delete this package? (Deletion is blocked if users currently have it active.)",
      confirmText: "Delete",
      cancelText: "Cancel",
      danger: true
    });
    if (!ok) return;

    setLoading(true);
    setErr(null);

    try {
      await adminApi.delete(`/api/admin/packages/${id}`);
      ui.toast({ type: "success", message: "Package deleted" });

      if (selected?.id === id) {
        setSelected(null);
        setForm(defaultForm());
      }

      await load();
    } catch (e: any) {
      const msg = getErrorMessage(e);
      setErr(msg);
      ui.toast({ type: "error", title: "Delete failed", message: msg });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      {/* LEFT: list */}
      <div className="lg:col-span-7 space-y-3">
        <div className="rounded-3xl border bg-white p-5 shadow-sm">
          <div className="text-lg font-semibold">Admin: Packages</div>
          <div className="text-sm text-neutral-600">
            Create/update package limits. These rules are enforced on every user action.
          </div>
          {err ? <div className="mt-2 text-sm text-red-600">{err}</div> : null}
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {items.map((p) => (
            <div key={p.id} className="rounded-3xl border bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-lg font-semibold">{p.name}</div>
                  <div className="text-sm text-neutral-600">Allowed: {p.allowedTypes.join(", ")}</div>
                </div>

                <span
                  className={`rounded-full border px-2 py-1 text-xs ${
                    p.isActive ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-neutral-50 text-neutral-600"
                  }`}
                >
                  {p.isActive ? "Active" : "Disabled"}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <div className="rounded-xl border p-2">Folders: {p.maxFolders}</div>
                <div className="rounded-xl border p-2">Depth: {p.maxNestingLevel}</div>
                <div className="rounded-xl border p-2">Max MB: {p.maxFileSizeMB}</div>
                <div className="rounded-xl border p-2">Total files: {p.totalFileLimit}</div>
                <div className="rounded-xl border p-2 col-span-2">Files/folder: {p.filesPerFolder}</div>
              </div>

              <div className="mt-3 flex gap-2">
                <button
                  className="rounded-xl border px-3 py-2 text-sm hover:bg-black/5 disabled:opacity-50"
                  disabled={loading}
                  onClick={() => {
                    setSelected(p);
                    setForm({
                      name: p.name,
                      maxFolders: p.maxFolders,
                      maxNestingLevel: p.maxNestingLevel,
                      allowedTypes: p.allowedTypes,
                      maxFileSizeMB: p.maxFileSizeMB,
                      totalFileLimit: p.totalFileLimit,
                      filesPerFolder: p.filesPerFolder,
                      isActive: p.isActive
                    });
                  }}
                >
                  Edit
                </button>

                <button
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                  disabled={loading}
                  onClick={() => remove(p.id)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* RIGHT: form */}
      <div className="lg:col-span-5 space-y-3">
        <div className="rounded-3xl border bg-white p-5 shadow-sm">
          <div className="text-lg font-semibold">{mode === "create" ? "Create Package" : "Edit Package"}</div>

          <div className="mt-4 space-y-3">
            <div>
              <label className="text-sm text-neutral-600">Name</label>
              <input
                className="mt-1 w-full rounded-xl border px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-100"
                value={form.name}
                onChange={(e) => setField("name", e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-sm text-neutral-600">Max folders</label>
                <input
                  className="mt-1 w-full rounded-xl border px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-100"
                  type="number"
                  value={form.maxFolders}
                  onChange={(e) => setField("maxFolders", Number(e.target.value))}
                />
              </div>

              <div>
                <label className="text-sm text-neutral-600">Max nesting level</label>
                <input
                  className="mt-1 w-full rounded-xl border px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-100"
                  type="number"
                  value={form.maxNestingLevel}
                  onChange={(e) => setField("maxNestingLevel", Number(e.target.value))}
                />
              </div>

              <div>
                <label className="text-sm text-neutral-600">Max file size (MB)</label>
                <input
                  className="mt-1 w-full rounded-xl border px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-100"
                  type="number"
                  value={form.maxFileSizeMB}
                  onChange={(e) => setField("maxFileSizeMB", Number(e.target.value))}
                />
              </div>

              <div>
                <label className="text-sm text-neutral-600">Total file limit</label>
                <input
                  className="mt-1 w-full rounded-xl border px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-100"
                  type="number"
                  value={form.totalFileLimit}
                  onChange={(e) => setField("totalFileLimit", Number(e.target.value))}
                />
              </div>

              <div className="col-span-2">
                <label className="text-sm text-neutral-600">Files per folder</label>
                <input
                  className="mt-1 w-full rounded-xl border px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-100"
                  type="number"
                  value={form.filesPerFolder}
                  onChange={(e) => setField("filesPerFolder", Number(e.target.value))}
                />
              </div>
            </div>

            <div>
              <div className="text-sm text-neutral-600">Allowed file types</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {ALL_TYPES.map((t) => {
                  const on = form.allowedTypes.includes(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      className={`rounded-full border px-3 py-1 text-sm ${
                        on
                          ? "bg-black text-white"
                          : "hover:bg-black/5"
                      }`}
                      onClick={() => toggleType(t)}
                      disabled={loading}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setField("isActive", e.target.checked)}
                disabled={loading}
              />
              Active
            </label>

            <div className="flex gap-2">
              <button
                className="rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 px-4 py-2 text-white shadow-sm hover:opacity-95 disabled:opacity-50"
                disabled={loading}
                onClick={submit}
              >
                {loading ? "Saving..." : mode === "create" ? "Create" : "Update"}
              </button>

              <button
                className="rounded-xl border px-4 py-2 hover:bg-black/5 disabled:opacity-50"
                disabled={loading}
                onClick={() => {
                  setSelected(null);
                  setForm(defaultForm());
                }}
              >
                Reset
              </button>
            </div>

            <p className="text-xs text-neutral-500">
              Tip: if deletion is blocked, disable the package instead (isActive=false).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}