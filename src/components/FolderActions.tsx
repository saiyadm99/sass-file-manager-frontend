"use client";

import { useMemo, useRef, useState } from "react";
import { api, getErrorMessage } from "@/lib/api";
import { useUI } from "@/components/ui/UIProvider";

export default function FolderActions({
  activeFolder,
  onChanged
}: {
  activeFolder: { id: string; name: string } | null;
  onChanged: () => Promise<void> | void;
}) {
  const ui = useUI();
  const [name, setName] = useState("");
  const [createInsideSelected, setCreateInsideSelected] = useState(false);
  const [loading, setLoading] = useState(false);

  // ✅ prevents double-trigger (delete/rename/create) even on fast clicks
  const inFlightRef = useRef(false);

  const createParentId = createInsideSelected ? activeFolder?.id ?? null : null;

  const createHint = useMemo(() => {
    if (!createInsideSelected) return "Will be created at root level.";
    if (createInsideSelected && !activeFolder) return "Select a folder first to create inside it.";
    return `Will be created inside: ${activeFolder?.name}`;
  }, [createInsideSelected, activeFolder]);

  async function createFolder() {
    if (inFlightRef.current) return;

    const trimmed = name.trim();
    if (!trimmed) {
      ui.toast({ type: "warning", message: "Folder name is required." });
      return;
    }
    if (createInsideSelected && !activeFolder) {
      ui.toast({ type: "warning", message: "Select a folder first, or uncheck 'Create inside selected'." });
      return;
    }

    inFlightRef.current = true;
    setLoading(true);
    try {
      await api.post("/api/folders", { name: trimmed, parentId: createParentId });
      setName("");
      ui.toast({ type: "success", message: "Folder created" });
      await onChanged();
    } catch (e: any) {
      ui.toast({ type: "error", title: "Create failed", message: getErrorMessage(e) });
    } finally {
      setLoading(false);
      inFlightRef.current = false;
    }
  }

  async function renameFolder() {
    if (inFlightRef.current) return;

    if (!activeFolder) {
      ui.toast({ type: "warning", message: "Select a folder to rename." });
      return;
    }

    inFlightRef.current = true;
    setLoading(true);
    try {
      const value = await ui.prompt({
        title: "Rename folder",
        message: "Enter a new folder name:",
        initialValue: activeFolder.name,
        confirmText: "Rename",
        validate: (v) => (v.trim().length ? null : "Name cannot be empty")
      });

      if (!value) return;

      await api.patch(`/api/folders/${activeFolder.id}`, { name: value });
      ui.toast({ type: "success", message: "Folder renamed" });
      await onChanged();
    } catch (e: any) {
      ui.toast({ type: "error", title: "Rename failed", message: getErrorMessage(e) });
    } finally {
      setLoading(false);
      inFlightRef.current = false;
    }
  }

	async function deleteFolder() {
		if (!activeFolder) {
			ui.toast({ type: "warning", message: "Select a folder to delete." });
			return;
		}

		const ok = await ui.confirm({
			title: "Delete folder",
			message: `Delete "${activeFolder.name}"? Delete is blocked if it contains files/subfolders.`,
			confirmText: "Delete",
			cancelText: "Cancel",
			danger: true
		});
		if (!ok) return;

		setLoading(true);

		// 1) deletion result
		try {
			await api.delete(`/api/folders/${activeFolder.id}`);
			ui.toast({ type: "success", message: "Folder deleted" });
		} catch (e: any) {
			ui.toast({ type: "error", title: "Delete failed", message: getErrorMessage(e) });
			setLoading(false);
			return;
		}

		// 2) refresh result (separate)
		try {
			await onChanged();
		} catch (e: any) {
			ui.toast({
				type: "warning",
				title: "Deleted, but refresh failed",
				message: getErrorMessage(e)
			});
		} finally {
			setLoading(false);
		}
	}

  return (
    <div className="rounded-3xl border bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-sm font-semibold">Folder actions</div>
          <div className="mt-0.5 text-xs text-neutral-600">
            Create, rename, delete folders (limits enforced by your plan).
          </div>
        </div>

        {activeFolder ? (
          <div className="rounded-full bg-gradient-to-r from-indigo-50 to-emerald-50 px-3 py-1 text-xs">
            Selected: <span className="font-semibold">{activeFolder.name}</span>
          </div>
        ) : (
          <div className="rounded-full bg-neutral-100 px-3 py-1 text-xs text-neutral-600">No selection</div>
        )}
      </div>

      <div className="mt-4 space-y-3">
        <div>
          <label className="text-xs text-neutral-600">New folder name</label>
          <input
            className="mt-1 w-full rounded-xl border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-100"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Work"
            onKeyDown={(e) => {
              if (e.key === "Enter") createFolder();
            }}
            disabled={loading}
          />

          <div className="mt-2 flex items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-xs text-neutral-700">
              <input
                type="checkbox"
                checked={createInsideSelected}
                onChange={(e) => setCreateInsideSelected(e.target.checked)}
                disabled={loading}
              />
              Create inside selected
            </label>

            <button
              className="rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 px-4 py-2 text-sm text-white shadow-sm hover:opacity-95 disabled:opacity-50"
              onClick={createFolder}
              disabled={loading || !name.trim() || (createInsideSelected && !activeFolder)}
            >
              {loading ? "Working..." : "Create"}
            </button>
          </div>

          <div className="mt-1 text-xs text-neutral-500">{createHint}</div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            className="rounded-xl border px-3 py-2 text-sm hover:bg-black/5 disabled:opacity-50"
            onClick={renameFolder}
            disabled={loading || !activeFolder}
          >
            Rename
          </button>
          <button
            className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 hover:bg-rose-100 disabled:opacity-50"
            onClick={deleteFolder}
            disabled={loading || !activeFolder}
          >
            Delete
          </button>
        </div>

        <div className="text-xs text-neutral-500">
          Delete is blocked if folder contains subfolders/files (backend rule).
        </div>
      </div>
    </div>
  );
}