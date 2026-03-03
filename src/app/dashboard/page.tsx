"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { api, getErrorMessage } from "@/lib/api";
import { getToken } from "@/lib/auth";
import { FileItem, FolderNode, UsageSnapshot } from "@/lib/types";

import FolderTree from "@/components/FolderTree";
import FolderActions from "@/components/FolderActions";
import FileList from "@/components/FileList";
import UploadBox from "@/components/UploadBox";
import UsageBar from "@/components/UsageBar";
import { downloadFileWithAuth } from "@/lib/download";
import { useUI } from "@/components/ui/UIProvider";

type FolderCrumb = { id: string; name: string };

function findFolder(nodes: FolderNode[], id: string): FolderCrumb | null {
  for (const n of nodes) {
    if (n.id === id) return { id: n.id, name: n.name };
    const child = n.children?.length ? findFolder(n.children, id) : null;
    if (child) return child;
  }
  return null;
}

function findFolderPath(nodes: FolderNode[], id: string): FolderCrumb[] {
  function dfs(list: FolderNode[], target: string, path: FolderCrumb[]): FolderCrumb[] | null {
    for (const n of list) {
      const next = [...path, { id: n.id, name: n.name }];
      if (n.id === target) return next;
      const hit = n.children?.length ? dfs(n.children, target, next) : null;
      if (hit) return hit;
    }
    return null;
  }

  return dfs(nodes, id, []) ?? [];
}

export default function DashboardPage() {
  const router = useRouter();
  const ui = useUI();

  const [tree, setTree] = useState<FolderNode[]>([]);
  const [selected, setSelected] = useState<FolderCrumb | null>(null);

  const [files, setFiles] = useState<FileItem[]>([]);
  const [usage, setUsage] = useState<UsageSnapshot | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const selectedId = selected?.id ?? null;

  const breadcrumbs = useMemo(() => {
    if (!selectedId) return [] as FolderCrumb[];
    return findFolderPath(tree, selectedId);
  }, [tree, selectedId]);

	async function loadTree(keepSelection = true): Promise<string | null> {
		// capture selection at the moment refresh starts
		const prevSelectedId = selected?.id ?? null;

		const res = await api.get("/api/folders/tree");
		const newTree = res.data.data as FolderNode[];
		setTree(newTree);

		// decide what selection should be AFTER refresh
		let nextSelectedId: string | null = prevSelectedId;

		if (keepSelection && prevSelectedId) {
			const still = findFolder(newTree, prevSelectedId);
			if (!still) {
				nextSelectedId = null;
				setSelected(null);
				setFiles([]);
			} else {
				nextSelectedId = still.id;
				setSelected(still);
			}
		}

		return nextSelectedId;
	}

  async function loadFiles(folderId: string) {
    const res = await api.get(`/api/files/folder/${folderId}`);
    setFiles(res.data.data);
  }

  async function loadUsage(folderId?: string) {
    const q = folderId ? `?folderId=${encodeURIComponent(folderId)}` : "";
    const res = await api.get(`/api/usage/me${q}`);
    setUsage(res.data.data);
  }

	async function refreshAll() {
		const nextId = await loadTree(true);

		if (nextId) {
			await Promise.all([loadFiles(nextId), loadUsage(nextId)]);
		} else {
			await loadUsage();
		}
	}

  async function selectFolder(folderId: string) {
    const found = findFolder(tree, folderId);
    setSelected(found);
  }

  async function goHome() {
    setSelected(null);
    setFiles([]);
    await loadUsage();
  }

  // Auth guard
  useEffect(() => {
    if (!getToken()) router.push(`/login?next=${encodeURIComponent("/dashboard")}`);
  }, [router]);

  // Initial load
  useEffect(() => {
    (async () => {
      setErr(null);
      try {
        await refreshAll();
      } catch (e: any) {
        setErr(getErrorMessage(e));
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // When selection changes, load files + usage for that folder
  useEffect(() => {
    if (!selectedId) return;
    (async () => {
      setErr(null);
      try {
        await Promise.all([loadFiles(selectedId), loadUsage(selectedId)]);
      } catch (e: any) {
        setErr(getErrorMessage(e));
      }
    })();
  }, [selectedId]);

  return (
    <div className="space-y-4">
      {/* Header card */}
      <div className="rounded-3xl border bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-xl font-semibold">Dashboard</div>
            <div className="mt-1 text-sm text-neutral-600">
              Manage folders & files. All actions are enforced by your active plan.
            </div>

            {/* Breadcrumb */}
            <nav className="mt-3" aria-label="Breadcrumb">
              <ol className="flex flex-wrap items-center gap-2 text-sm">
                <li>
                  <button
                    type="button"
                    onClick={async () => {
                      setErr(null);
                      try {
                        await goHome();
                      } catch (e: any) {
                        setErr(getErrorMessage(e));
                      }
                    }}
                    className={[
                      "rounded-lg px-2 py-1 transition",
                      !selectedId ? "bg-neutral-900 text-white" : "hover:bg-neutral-100"
                    ].join(" ")}
                  >
                    Home
                  </button>
                </li>

                {breadcrumbs.map((c, idx) => {
                  const isLast = idx === breadcrumbs.length - 1;
                  return (
                    <li key={c.id} className="flex items-center gap-2">
                      <span className="text-neutral-400">/</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (isLast) return;
                          selectFolder(c.id);
                        }}
                        className={[
                          "max-w-[220px] truncate rounded-lg px-2 py-1 transition",
                          isLast
                            ? "bg-neutral-900 text-white"
                            : "hover:bg-neutral-100 text-neutral-800"
                        ].join(" ")}
                        title={c.name}
                      >
                        {c.name}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>
          </div>

          <button
            className="rounded-xl border px-4 py-2 text-sm hover:bg-neutral-50"
            onClick={async () => {
              setErr(null);
              try {
                await refreshAll();
              } catch (e: any) {
                setErr(getErrorMessage(e));
              }
            }}
          >
            Refresh
          </button>
        </div>

        {err ? (
          <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {err}
          </div>
        ) : null}

        {/* Usage */}
        {usage ? (
          <div className="mt-4 grid gap-3 lg:grid-cols-3">
            <div className="rounded-2xl border p-4">
              <div className="text-sm font-semibold">Active plan</div>
              <div className="mt-1 text-sm text-neutral-700">{usage.package.name}</div>
              <div className="mt-2 text-xs text-neutral-600">
                Allowed: {usage.package.limits.allowedTypes.join(", ")} <br />
                Max file size: {usage.package.limits.maxFileSizeMB}MB
              </div>
            </div>

            <div className="rounded-2xl border p-4 space-y-3 lg:col-span-2">
              <UsageBar label="Folders" value={usage.usage.folderCount} max={usage.package.limits.maxFolders} />
              <UsageBar label="Total files" value={usage.usage.totalFileCount} max={usage.package.limits.totalFileLimit} />
              {usage.usage.filesInFolder !== null ? (
                <UsageBar
                  label="Files in selected folder"
                  value={usage.usage.filesInFolder}
                  max={usage.package.limits.filesPerFolder}
                />
              ) : null}
            </div>
          </div>
        ) : (
          <div className="mt-4 text-sm text-neutral-600">Loading usage...</div>
        )}
      </div>

      {/* Main grid */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-3xl border bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold">Folders</div>
              <div className="text-xs text-neutral-500">Click to select</div>
            </div>

            <div className="mt-3">
              {tree.length ? (
                <FolderTree
                  tree={tree}
                  activeId={selectedId}
                  onSelect={(id) => {
                    selectFolder(id);
                  }}
                />
              ) : (
                <div className="rounded-2xl bg-neutral-50 p-4 text-sm text-neutral-600">
                  No folders yet. Create one below.
                </div>
              )}
            </div>
          </div>

          <FolderActions
            activeFolder={selected}
            onChanged={async () => {
              await refreshAll();
            }}
          />
        </div>

        {/* Right */}
        <div className="lg:col-span-8 space-y-4">
          <UploadBox
            folder={selected}
            onUploaded={async () => {
              if (!selectedId) return;
              await Promise.all([loadFiles(selectedId), loadUsage(selectedId)]);
            }}
          />

          <div className="rounded-3xl border bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold">Files</div>
              <div className="text-xs text-neutral-500">
                {selected ? `In: ${selected.name}` : "Select a folder"}
              </div>
            </div>

            <div className="mt-3">
              {!selected ? (
                <div className="rounded-2xl bg-neutral-50 p-4 text-sm text-neutral-600">
                  Select a folder from the left to view its files.
                </div>
              ) : (
                <FileList
                  files={files}
                  onDownload={async (id, filename) => {
                    try {
                      await downloadFileWithAuth(id, filename || "download");
                    } catch (e: any) {
                      ui.toast({ type: "error", title: "Download failed", message: getErrorMessage(e) });
                    }
                  }}
                  onRename={async (id, newName) => {
                    try {
                      await api.patch(`/api/files/${id}`, { name: newName });
                      ui.toast({ type: "success", message: "File renamed" });
                      if (selectedId) await loadFiles(selectedId);
                    } catch (e: any) {
                      ui.toast({ type: "error", title: "Rename failed", message: getErrorMessage(e) });
                    }
                  }}
                  onDelete={async (id) => {
                    const ok = await ui.confirm({
                      title: "Delete file",
                      message: "Delete this file?",
                      confirmText: "Delete",
                      cancelText: "Cancel",
                      danger: true
                    });
                    if (!ok) return;

                    try {
                      await api.delete(`/api/files/${id}`);
                      ui.toast({ type: "success", message: "File deleted" });
                      if (selectedId) await Promise.all([loadFiles(selectedId), loadUsage(selectedId)]);
                    } catch (e: any) {
                      ui.toast({ type: "error", title: "Delete failed", message: getErrorMessage(e) });
                    }
                  }}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}