"use client";

import { useMemo, useState } from "react";
import { FileItem } from "@/lib/types";

function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  const kb = n / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(1)} MB`;
  const gb = mb / 1024;
  return `${gb.toFixed(1)} GB`;
}

function typeStyles(type: string) {
  const base = "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium";
  switch (type) {
    case "IMAGE":
      return `${base} border-sky-200 bg-sky-50 text-sky-700`;
    case "VIDEO":
      return `${base} border-violet-200 bg-violet-50 text-violet-700`;
    case "AUDIO":
      return `${base} border-emerald-200 bg-emerald-50 text-emerald-700`;
    case "PDF":
      return `${base} border-amber-200 bg-amber-50 text-amber-700`;
    default:
      return `${base} border-neutral-200 bg-neutral-50 text-neutral-700`;
  }
}

function fileIcon(type: string) {
  if (type === "IMAGE") return "🖼️";
  if (type === "VIDEO") return "🎬";
  if (type === "AUDIO") return "🎧";
  if (type === "PDF") return "📄";
  return "📎";
}

function Btn({
  variant,
  children,
  onClick,
  disabled
}: {
  variant: "ghost" | "danger" | "primary";
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  const cls =
    variant === "primary"
      ? "bg-black text-white hover:bg-neutral-800"
      : variant === "danger"
      ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
      : "border-neutral-200 bg-white hover:bg-neutral-50 text-neutral-800";

  return (
    <button
      type="button"
      disabled={disabled}
      className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition disabled:opacity-50 ${cls}`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export default function FileList({
  files,
  onDownload,
  onDelete,
  onRename
}: {
  files: FileItem[];
  onDownload: (id: string, filename?: string) => void;
  onDelete: (id: string) => void;

  // ✅ changed: inline rename needs the new name
  onRename: (id: string, newName: string) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");

  const editingFile = useMemo(
    () => files.find((f) => f.id === editingId) ?? null,
    [editingId, files]
  );

  if (!files.length) {
    return (
      <div className="rounded-2xl bg-neutral-50 p-4 text-sm text-neutral-600">
        No files in this folder.
      </div>
    );
  }

  return (
    <div className="rounded-3xl border bg-white shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between border-b px-5 py-4">
        <div>
          <div className="text-sm font-semibold">Uploaded files</div>
          <div className="text-xs text-neutral-500">{files.length} item(s)</div>
        </div>
        <div className="text-xs text-neutral-500">Tip: long names are truncated</div>
      </div>

      {/* Rows */}
      <div className="divide-y">
        {files.map((f) => {
          const isEditing = editingId === f.id;

          return (
            <div
              key={f.id}
              className="px-5 py-4 hover:bg-neutral-50/60"
            >
              {/* Row layout: left grows, right fixed */}
              <div className="flex items-center gap-3">
                {/* Left block: icon + names */}
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-50 to-emerald-50 ring-1 ring-black/5">
                    <span className="text-lg">{fileIcon(f.fileType)}</span>
                  </div>

                  <div className="min-w-0 flex-1">
                    {!isEditing ? (
                      <>
                        {/* ✅ Truncated with ... */}
                        <div
                          className="truncate font-medium text-neutral-900"
                          title={f.name}
                        >
                          {f.name}
                        </div>
                        <div
                          className="truncate text-xs text-neutral-500"
                          title={f.originalName}
                        >
                          {f.originalName}
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="text-xs font-semibold text-neutral-700">
                          Rename file
                        </div>
                        <input
                          className="mt-1 w-full rounded-xl border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-100"
                          value={draftName}
                          onChange={(e) => setDraftName(e.target.value)}
                          placeholder="Enter new file name"
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              const v = draftName.trim();
                              if (!v) return;
                              onRename(f.id, v);
                              setEditingId(null);
                            }
                            if (e.key === "Escape") {
                              setEditingId(null);
                            }
                          }}
                        />
                        <div className="mt-1 text-xs text-neutral-500">
                          Press Enter to save, Esc to cancel
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Right block: fixed meta + actions (never moves) */}
                <div className="flex shrink-0 items-center gap-2">
                  {/* Meta chips */}
                  <span className={typeStyles(f.fileType)}>{f.fileType}</span>
                  <span className="inline-flex items-center rounded-full border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-xs text-neutral-700">
                    {formatBytes(f.sizeBytes)}
                  </span>

                  {/* Actions */}
                  {!isEditing ? (
                    <div className="ml-2 flex items-center gap-2">
                      <Btn variant="ghost" onClick={() => onDownload(f.id, f.originalName)}>
                        Download
                      </Btn>

                      <Btn
                        variant="ghost"
                        onClick={() => {
                          setEditingId(f.id);
                          setDraftName(f.name || f.originalName || "");
                        }}
                      >
                        Rename
                      </Btn>

                      <Btn variant="danger" onClick={() => onDelete(f.id)}>
                        Delete
                      </Btn>
                    </div>
                  ) : (
                    <div className="ml-2 flex items-center gap-2">
                      <Btn
                        variant="primary"
                        disabled={!draftName.trim()}
                        onClick={() => {
                          const v = draftName.trim();
                          if (!v) return;
                          onRename(f.id, v);
                          setEditingId(null);
                        }}
                      >
                        Save
                      </Btn>

                      <Btn
                        variant="ghost"
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </Btn>
                    </div>
                  )}
                </div>
              </div>

              {/* Optional: show small hint if multiple rows editing attempt */}
              {editingId && editingFile && editingFile.id !== f.id ? null : null}
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div className="border-t px-5 py-3 text-xs text-neutral-500">
        Tip: long names are truncated — hover to see full text.
      </div>
    </div>
  );
}