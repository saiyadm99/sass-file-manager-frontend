"use client";

import { useRef, useState } from "react";
import { api, getErrorMessage } from "@/lib/api";

export default function UploadBox({
  folder,
  onUploaded
}: {
  folder: { id: string; name: string } | null;
  onUploaded: () => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  return (
    <div className="rounded-2xl border bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-semibold">Upload</div>
          <div className="mt-0.5 text-xs text-neutral-600">
            {folder ? (
              <>
                Uploading to: <span className="font-semibold">{folder.name}</span>
              </>
            ) : (
              "Select a folder first, then upload."
            )}
          </div>
        </div>

        <button
          className="rounded-xl bg-black px-4 py-2 text-sm text-white disabled:opacity-50"
          disabled={!folder || loading}
          onClick={() => inputRef.current?.click()}
        >
          {loading ? "Uploading..." : "Choose file"}
        </button>
      </div>

      <input
        ref={inputRef}
        type="file"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file || !folder) return;

          setErr(null);
          setLoading(true);
          try {
            const form = new FormData();
            form.append("folderId", folder.id);
            form.append("file", file);

            await api.post("/api/files/upload", form, {
              headers: { "Content-Type": "multipart/form-data" }
            });

            onUploaded();
          } catch (ex: any) {
            setErr(getErrorMessage(ex));
          } finally {
            setLoading(false);
            if (inputRef.current) inputRef.current.value = "";
          }
        }}
      />

      {err ? <p className="mt-2 text-sm text-red-600">{err}</p> : null}

      {!folder ? (
        <div className="mt-3 rounded-xl bg-neutral-50 p-3 text-xs text-neutral-600">
          Tip: create a root folder first (left panel), then click it.
        </div>
      ) : null}
    </div>
  );
}